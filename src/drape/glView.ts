/**
 * The Drape page's view in WebGL: the form and the cloth as lit surfaces with a depth buffer,
 * normals averaged at each vertex so the cloth shades smoothly. Orthographic or perspective, the camera as
 * the page's own: turned about the vertical, tipped, zoomed and panned. Inches throughout.
 */

import { CLOTH_INCHES } from './clothThickness';
import { LINING_RGB } from './fabrics';
import { footprint, sampleSoles, type RoomEye } from './fittingRoom';
import type { DrapeMesh } from './mesh';

export interface Camera {
  /** Eye distance in inches, omitted for orthographic fitting. */
  readonly distance?: number;
  readonly azimuth: number;
  readonly elevation: number;
  /** Pixels per inch. */
  readonly scale: number;
  readonly panX: number;
  readonly panY: number;
  /** The height the view turns about. */
  readonly midY: number;
}

export interface Surface {
  readonly sockTop?: number;
  readonly stirrups?: Surface | undefined;
  readonly belt?: Surface | undefined;
  readonly buckles?: Surface | undefined;
  /** Per-vertex specular gloss, zero for matte surfaces. */
  readonly gloss?: Float32Array;
  /** Negative for inner lining, 1 for felt undercollar, 2 for a lining back. */
  readonly tailoring?: Float32Array;
  readonly buttonholes?: { pattern: Float32Array; centres: Float32Array; slitLength: number } | undefined;
  /** Per vertex, 0 for shell, 1 and 2 for the lapels, 3 for the topcollar, 4 for permanent turn-ups. */
  readonly facingId?: Float32Array;
  /** Distance in inches from the trouser side seam, for the dinner suit braid. */
  readonly outseam?: Float32Array | undefined;
  readonly positions: Float32Array;
  readonly faces: Uint32Array;
  /** RGB per vertex, 0–1. */
  readonly colours: Float32Array;
  /** Faces drawn but left out of the normals (a seam strip joins two panels edge on). */
  readonly extraFaces?: Uint32Array;
  /** A continuous facing encloses the cut edges along this shell seam. */
  readonly coveredSeam?: ReadonlySet<number>;
  /** Each vertex's place on the pattern, x,y inches, y up the draft: where a fabric's stripes fall. */
  readonly flat?: Float32Array;
  readonly backDetails?: Surface | undefined;
  readonly cords?: Surface | undefined;
  readonly flaps?: Surface | undefined;
  readonly pockets?: { atlas: HTMLCanvasElement; uv: Float32Array } | undefined;
  readonly draftAtlas?: HTMLCanvasElement | undefined;
  /** 1 at each vertex of a piece drawn the other way out (`onTheCloth.ts#insideOut`). */
  readonly insideOut?: Uint8Array;
  /** Offset from the pleat ridge in inches, plus layer (0 outside, 1 ridge, 2 underneath). */
  readonly lip?: Float32Array | undefined;
}

/**
 * A cloth's look: its colour, and lines woven in, to scale on the pattern. Stripes run up the
 * draft (its y), checks add lines across.
 */
export interface Fabric {
  readonly colour: string;
  readonly button?: 'covered' | 'horn' | 'metal' | 'corded';
  readonly finish?: 'tweed' | 'barathea' | 'flannel' | 'linen' | 'velvet' | 'poplin' | 'draft';
  readonly lines?: { readonly colour: string; readonly every: number; readonly width: number; readonly across?: boolean; readonly centre?: { readonly colour: string; readonly width: number } };
}

const VERTEX = `#version 300 es
uniform float perspective;
uniform int plyVertices;
uniform float halfPly;
in vec3 position;
in vec3 normal;
in vec3 colour;
in float tailoring;
out float vTailoring;
in float gloss;
out float vGloss;
in vec2 draft;
in vec3 pocket;
out vec3 vPocket;
in vec3 pattern;
out vec3 vPattern;
in float turned;
in vec4 lip;
uniform vec4 turn;   // cos, sin azimuth; cos, sin elevation
uniform vec4 frame;  // scale, midY, 2/width, 2/height
uniform vec2 pan;
uniform vec4 pane; // centre xz, inward normal xz
uniform bool glass;
uniform bool backdrop;
uniform float halfGlass;
uniform int gripCount;
uniform vec3 gripCentre[2];
uniform vec3 gripDelta[2];
out vec2 glassPoint;
uniform vec4 mirrorEye; // eye position or direction, w is zero for direct view
out vec3 reflected;
in float facingId;
in float outseam;
out float vOutseam;
flat out float vFacing;
out vec3 vPosition;
out float vHeight;
out vec3 vNormal;
out vec3 vColour;
out vec2 vFlat;
out float vTurned;
out vec4 vLip;
vec3 toView(vec3 p) {
  float rx = turn.x * p.x + turn.y * p.z;
  float rz = -turn.y * p.x + turn.x * p.z;
  return vec3(rx, turn.z * p.y - turn.w * rz, turn.w * p.y + turn.z * rz);
}
void main() {
  if (backdrop) {
    // Undo the camera projection at the pivot depth. Interpolate a world
    // point across the screen for both perspective and parallel rays.
    vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
    vec2 q = (corner / frame.zw - vec2(pan.x, -pan.y)) / frame.x;
    reflected = vec3(turn.x * q.x + turn.y * turn.w * q.y,
                     frame.y + turn.z * q.y,
                     turn.y * q.x - turn.x * turn.w * q.y);
    gl_Position = vec4(corner, 0.0, 1.0);
    return;
  }
  vec3 point = position;
  vec3 shadedNormal = normal;
  for (int i = 0; i < 2; i++) {
    if (i >= gripCount) break;
    vec3 offset = position - gripCentre[i];
    float distance = length(offset);
    // Spread larger pulls over a wider patch to avoid folding the preview.
    float radius = max(3.0, 4.0 * length(gripDelta[i]));
    float t = clamp(1.0 - distance / radius, 0.0, 1.0);
    float weight = t * t * (3.0 - 2.0 * t);
    point += gripDelta[i] * weight;
    if (distance > 0.00001 && distance < radius) {
      vec3 gradient = offset / distance * (-6.0 * t * (1.0 - t) / radius);
      float denominator = 1.0 + dot(gradient, gripDelta[i]);
      if (abs(denominator) > 0.1) shadedNormal -= gradient * dot(gripDelta[i], shadedNormal) / denominator;
    }
  }
  if (halfPly > 0.0 && dot(shadedNormal, shadedNormal) > 0.0) {
    vec3 unitNormal = normalize(shadedNormal);
    // A subpixel ply follows the nearer face. Ease through edge-on
    // normals so a rotating silhouette doesn't jump between skins.
    float side = plyVertices == 0 ? clamp(toView(unitNormal).z * 8.0, -1.0, 1.0)
                                 : (gl_VertexID < plyVertices ? 1.0 : -1.0);
    point += side * halfPly * unitNormal;
  }
  vec3 axis = vec3(pane.z, 0.0, pane.w);
  reflected = point - 2.0 * dot(point.xz - pane.xy, pane.zw) * axis;
  if (mirrorEye.w > 0.0) {
    if (glass) {
      // The frame spans the full pane, including the wooden border.
      vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
      glassPoint = corner * vec2(halfGlass + 1.5, 42.0);
      reflected.xz = pane.xy + glassPoint.x * vec2(pane.w, -pane.z);
      reflected.y = 42.0 + glassPoint.y;
    }
  }
  // One projection for the figure, glass and reflected geometry.
  vec3 v = toView((mirrorEye.w > 0.0 ? reflected : point) - vec3(0.0, frame.y, 0.0));
  float projection = 1.0 - perspective * v.z;
  gl_Position = vec4(frame.zw * (v.xy * frame.x + vec2(pan.x, -pan.y) * projection), -v.z / 200.0, projection);
  vPosition = v;
  vHeight = point.y;
  vFacing = facingId;
  vOutseam = outseam;
  vNormal = toView(mirrorEye.w > 0.0 ? reflect(shadedNormal, axis) : shadedNormal);
  vColour = colour;
  vGloss = gloss;
  vTailoring = tailoring;
  vFlat = draft;
  vPocket = pocket;
  vPattern = pattern;
  vTurned = turned;
  vLip = lip;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
const vec3 keyDirection = normalize(vec3(-0.55, 0.72, 0.68));
uniform float perspective;
uniform float nap;
uniform bool velvet;
uniform bool linen;
uniform bool cutEdge;
flat in float vFacing;
in float vTailoring;
in float vOutseam;
in vec3 vPosition;
in float vHeight;
uniform vec3 formFade; // direction, lower and upper heights in inches
in vec3 reflected;
uniform vec4 pane; // centre xz, inward normal xz
uniform bool glass;
uniform bool backdrop;
uniform vec2 roomSize;
in vec2 glassPoint;
uniform float halfGlass;
uniform sampler2D roomAtlas;
uniform sampler2D soleMap;
uniform vec4 footprint;
uniform vec4 mirrorEye;
in vec3 vNormal;
uniform bool barathea;
uniform bool tweed;
uniform float rake;
uniform float sockTop;
uniform vec4 button; // colour and finish, zero for cloth
uniform bool recordLayers;
uniform float pixelsPerInch;
uniform highp sampler2D layers;
uniform sampler2D draftSheet;
uniform bool printed;
uniform vec2 weave;  // yarns per inch and contrast, zero on untextured surfaces
in vec3 vColour;
in float vGloss;
in vec2 vFlat;
in vec3 vPocket;
in vec3 vPattern;
uniform int holeCount;
uniform float slitLength;
uniform vec2 holes[32];
in float vTurned;
in vec4 vLip;
uniform float inner;
uniform vec3 lineColour;
uniform vec4 lineCentre; // RGB and width in inches, zero for a single-colour stripe
uniform vec3 lines;  // every, width, inches (every 0: none); across, 0 or 1
out vec4 outColour;
/** How much of this pixel a line of the weave covers, across one coordinate of the pattern. */
float covered(float u, float width) {
  float d = abs(fract(u / lines.x + 0.5) - 0.5) * lines.x;
  float w = max(fwidth(u), 1e-4);
  // Lines finer than a pixel fade to their share of the cloth rather than flicker.
  return clamp((0.5 * width - d) / w + 0.5, 0.0, 1.0) * min(1.0, width / w);
}
float woolTone(vec2 cell) {
  vec3 p = fract(cell.xyx * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z) - 0.5;
}
// Each yarn floats over two and under two. Advancing one yarn per
// row gives the diagonal wale. Fade the yarns and the wider ribs
// separately so the cloth retains its grain without distant moiré.
float twill(vec2 yarn) {
  vec2 footprint = fwidth(yarn);
  float wale = (yarn.x - yarn.y) * 0.25;
  float ridge = sin(6.283185 * wale);
  vec2 grooves = cos(6.283185 * yarn) * (1.0 - smoothstep(vec2(0.18), vec2(0.48), footprint));
  float relief = ridge * (1.0 - smoothstep(0.16, 0.48, fwidth(wale)));
  // Small variations in the wool persist a little beyond the point
  // where individual yarns disappear. Keep them fixed to the cloth.
  vec2 fleck = yarn / 4.0;
  vec2 cell = floor(fleck);
  vec2 t = smoothstep(vec2(0.0), vec2(1.0), fract(fleck));
  float tone = mix(mix(woolTone(cell), woolTone(cell + vec2(1, 0)), t.x),
                   mix(woolTone(cell + vec2(0, 1)), woolTone(cell + vec2(1, 1)), t.x), t.y);
  tone *= 1.0 - smoothstep(0.35, 1.2, max(footprint.x, footprint.y) / 4.0);
  float rib = 0.065 * relief + 0.13 * mix(grooves.y, grooves.x, 0.5 + 0.5 * ridge);
  return weave.y * rib + (0.13 - 0.08 * weave.y) * tone;
}
float satin(vec3 n, vec3 warp, vec3 light) {
  vec3 h = normalize(light + vec3(0.0, 0.0, 1.0));
  float along = dot(h, warp);
  float across = dot(h, cross(n, warp));
  return exp(-4.0 * along * along - 16.0 * across * across) * max(dot(n, h), 0.0);
}
// Look for the edge of a visible facing close to this fragment. The
// short samples catch the turned edge, the wider ones soften its shadow.
float edgeLight(vec3 n) {
  vec2 size = vec2(textureSize(layers, 0));
  float radius = max(2.5, pixelsPerInch * 0.22);
  float shadow = 0.0, edge = 0.0, contact = 0.0;
  vec2 dir = vec2(1.0, 0.0);
  for (int i = 0; i < 16; ++i) {
    dir = mat2(-0.73737, 0.67549, -0.67549, -0.73737) * dir;
    float t = (float(i) + 0.5) / 16.0;
    vec2 offset = dir * (0.8 + radius * t);
    vec2 uv = (gl_FragCoord.xy + offset) / size;
    if (any(lessThan(uv, vec2(0))) || any(greaterThan(uv, vec2(1)))) continue;
    vec4 sampleLayer = textureLod(layers, uv, 0.0);
    if (sampleLayer.a == 0.0) continue;
    float id = round(sampleLayer.r * 4.0);

    float dz = (gl_FragCoord.z - sampleLayer.g - sampleLayer.b / 255.0) * 400.0;
    // Only neighbours above the local tangent plane occlude ambient light.
    vec3 delta = vec3(offset / pixelsPerInch, dz);
    contact += max(0.0, dot(n,delta) - 0.018) / max(0.04,length(delta))
      * (1.0 - smoothstep(0.15,0.9,length(delta)));
    if (id == vFacing) continue;
    if (id > 0.0 && dz > -0.015) {
      shadow += (1.0 - t * t) * (1.0 - smoothstep(0.45, 1.6, dz));
    } else if (vFacing > 0.0) {
      edge += (1.0 - t) * (1.0 - t) * (0.65 + 0.35 * dot(dir, vec2(-0.55, 0.83)));
    }
  }
  return 1.0 - min(0.38, shadow * 0.055 + contact * 0.038) + min(0.14, edge * 0.07);
}
// Both views see the far intersection of the sight line with the room.
vec3 roomColour(vec3 point) {
  vec3 ray = perspective > 0.0 ? normalize(point - mirrorEye.xyz) : -mirrorEye.xyz;
  if (glass) ray = reflect(ray, vec3(pane.z, 0.0, pane.w));
  vec3 extent = roomSize.xyx;
  vec3 origin = point - vec3(0.0, extent.y, 0.0);
  vec3 times = (extent - sign(ray) * origin) / max(abs(ray), vec3(1e-6));
  float t = min(times.x, min(times.y, times.z));
  vec3 p = (origin + t * ray) / extent;
  // Differentiate before switching atlas tiles or wrapping the carpet.
  vec3 dx = dFdx(p), dy = dFdy(p);
  vec2 tile = vec2(0);
  vec2 uv;
  if (any(greaterThan(abs(p), vec3(1.0001)))) return vec3(0.216, 0.133, 0.082);
  if (t == times.y) {
    if (ray.y > 0.0) return mix(vec3(0.86, 0.80, 0.70), vec3(0.71, 0.61, 0.47), length(p.xz) * 0.707);
    uv = fract((p.xz + 1.0) * 2.0);
    tile = vec2(1);
  } else if (t == times.x) {
    uv = 0.5 + 0.5 * vec2(sign(ray.x) * p.z, -p.y);
    if (ray.x < 0.0) tile.x = 1.0;
  } else {
    uv = 0.5 + 0.5 * vec2(-sign(ray.z) * p.x, -p.y);
    if (ray.z > 0.0) tile.y = 1.0;
  }
  vec3 tint = vec3(0.59, 0.62, 0.57);
  vec2 gx = t == times.y ? dx.xz : 0.25 * (t == times.x ? dx.zy : dx.xy);
  vec2 gy = t == times.y ? dy.xz : 0.25 * (t == times.x ? dy.zy : dy.xy);
  vec3 sampleRGB = textureGrad(roomAtlas, (tile + 0.004 + 0.992 * uv) * 0.5, gx, gy).rgb;
  if (t == times.y) {
    vec3 carpet = mix(vec3(0.59, 0.55, 0.49), vec3(0.32, 0.26, 0.21), length(p.xz) * 0.707);
    sampleRGB = mix(carpet, sampleRGB, 0.48);
  }
  vec2 face = t == times.y ? p.xz : (t == times.x ? p.zy : p.xy);
  sampleRGB *= 1.0 - 0.32 * smoothstep(0.76, 1.0, max(abs(face.x), abs(face.y)));
  vec3 colour = glass ? mix(sampleRGB, tint, 0.22) : sampleRGB;
  if (t == times.y && footprint.z > 0.0) {
    vec2 sole = (p.xz * extent.xz - footprint.xy) * footprint.zw;
    colour *= 1.0 - textureLod(soleMap, sole, 0.0).r;
  }
  return colour;
}
vec3 studioLight(vec3 base, vec3 n) {
  vec3 view = normalize(vec3(-perspective * vPosition.xy, 1.0 - perspective * vPosition.z));
  vec3 warp = dFdy(vPosition) * dFdx(vFlat.x) - dFdx(vPosition) * dFdy(vFlat.x);
  warp -= n * dot(n, warp);
  warp /= max(length(warp), 1e-10);

  // Filter diagonal yarn relief before it falls below one pixel.
  vec2 yarn = vFlat * weave.x;
  float focus = 1.0 - smoothstep(0.35,1.4,max(fwidth(yarn.x),fwidth(yarn.y)));
  // Retain the direction of increasing pattern y on mirrored pieces.
  warp *= sign(dFdx(vFlat.x)*dFdy(vFlat.y) - dFdy(vFlat.x)*dFdx(vFlat.y));
  vec3 weft = cross(n,warp);
  float pitch = tweed ? sign(mod(yarn.x,24.0)-12.0) : 1.0;
  float rib = (tweed ? abs(mod(yarn.x,24.0)-12.0) : yarn.x) - yarn.y;
  n = normalize(n + focus * 0.075 * cos(1.5708 * rib) * (pitch * weft - warp));
  float key = dot(n,keyDirection);
  float soft = 0.5 * (key + sqrt(key*key + 0.055));
  float fill = max(0.0,dot(n,normalize(vec3(0.9,0.25,0.35))));
  float back = max(0.0,dot(n,normalize(vec3(0.75,0.6,-0.5))));
  vec3 irradiance = vec3(0.19,0.20,0.22) * (1.0 + 0.46*n.y)
    + vec3(0.20,0.22,0.25) * fill + vec3(1.06,1.025,0.98) * soft
    + vec3(0.58,0.56,0.54) * back * back;
  vec3 linear = pow(max(base,vec3(0)),vec3(2.2)) * irradiance;
  if (nap > 0.0 && vTailoring < 0.5) {
    // Broad reflections from the fabric surface keep folds visible even
    // when the dye absorbs most of the diffuse light.
    float dark = 1.0 - smoothstep(0.15, 0.45, dot(base, vec3(0.2126, 0.7152, 0.0722)));
    linear += dark * (0.003 + 0.028 * soft * soft + 0.014 * fill * fill * fill);
    float grazing = pow(1.0 - clamp(dot(n,view),0.0,1.0), 3.0);
    vec3 h = normalize(keyDirection + view);
    float along = dot(h,warp), across = dot(h,weft);
    float lobe = exp(-9.0*along*along - 23.0*across*across);
    if (velvet) {
      float pile = clamp(0.5 + 0.5 * dot(warp,view),0.0,1.0);
      linear *= 0.36 + 0.88 * pile;
      linear += base * pow(pile,4.0) * 0.23;
    }
    linear += (0.15 + base) * (nap * grazing * (0.022 + 0.10 * soft)
      + 0.026 * lobe * soft / (0.65 + nap));
  }
  vec3 bright = max(linear - 0.78,vec3(0));
  return pow(min(linear,vec3(0.78)) + bright/(1.0 + bright/0.22), vec3(1.0/2.2));
}
void main() {
  if (backdrop) {
    outColour = vec4(roomColour(reflected), 1.0);
    return;
  }
  if (formFade.x != 0.0) {
    float visible = smoothstep(formFade.y, formFade.z, vHeight);
    if (formFade.x < 0.0) visible = 1.0 - visible;
    // Screen-door transparency keeps the depth buffer correct for cloth and mirrors.
    float threshold = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (visible <= threshold) discard;
  }
  if (glass) {
    vec2 edge = vec2(halfGlass, 40.0) - abs(glassPoint);
    float rim = min(edge.x, edge.y);
    vec3 colour = roomColour(reflected);
    if (rim < 0.0) {
      float bevel = smoothstep(0.02, 0.18, -rim) - smoothstep(0.35, 0.48, -rim);
      colour = mix(vec3(0.30, 0.18, 0.10), vec3(0.63, 0.43, 0.25), bevel);
    }
    outColour = vec4(colour, 1.0);
    return;
  }
  if (mirrorEye.w > 0.0) {
    // The stencil owns the entire frame. Keep the timber rim clear of the mesh.
    vec3 ray = perspective > 0.0 ? mirrorEye.xyz - reflected : mirrorEye.xyz;
    float t = dot(pane.xy - reflected.xz, pane.zw) / dot(ray.xz, pane.zw);
    vec3 hit = reflected + t * ray;
    float x = dot(hit.xz - pane.xy, vec2(pane.w, -pane.z));
    if (abs(x) > halfGlass || hit.y < 2.0 || hit.y > 82.0) discard;
  }
  if (recordLayers) {
    // Store the visible piece and depth with two bytes of precision.
    float z = gl_FragCoord.z * 255.0;
    outColour = vec4(vFacing / 4.0, floor(z) / 255.0, fract(z), 1.0);
    return;
  }
  vec3 base = printed ? texture(draftSheet, vFlat).rgb : vColour;
  if (lines.x > 0.0 && vTailoring < 0.5) {
    float c = covered(vFlat.x, lines.y);
    if (lines.z > 0.5) c = max(c, covered(vFlat.y, lines.y));
    base = mix(base, lineColour, c);
    if (lineCentre.w > 0.0) base += (lineCentre.rgb - lineColour) * covered(vFlat.x, lineCentre.w);
  }
  if (sockTop > 0.0 && vHeight < sockTop && dot(vFlat,vFlat) > 0.1) {
    // Shooting hose, with a folded ribbed top and two contrasting welts.
    float down = sockTop - vHeight;
    float a = atan(vFlat.y, vFlat.x);
    float wale = a * 44.0;
    float aa = max(fwidth(down), 0.006);
    float rib = cos(wale) * (1.0 - smoothstep(0.8, 3.0, fwidth(wale)));
    float cuff = 1.0 - smoothstep(4.95-aa, 4.95+aa, down);
    float claret = 1.0 - smoothstep(0.115-aa, 0.115+aa, abs(down-4.4));
    float gold = 1.0 - smoothstep(0.045-aa, 0.045+aa, abs(abs(down-4.4)-0.23));
    base = mix(vec3(0.265,0.284,0.18), vec3(0.36,0.386,0.245), cuff);
    base = mix(base, vec3(0.41,0.122,0.105), claret);
    base = mix(base, vec3(0.78,0.59,0.32), gold);
    base *= 1.0 + (0.13 + 0.13*cuff)*rib - 0.3*exp(-14.0*abs(down-5.0));
  }
  if (cutEdge) {
    // Light the narrow cut independently of the broad cloth faces.
    vec3 edgeNormal = normalize(cross(dFdx(vPosition), dFdy(vPosition)));
    float light = max(0.0, dot(edgeNormal, normalize(vec3(-0.4, 0.6, 0.7))));
    outColour = vec4(base * (0.34 + 0.52 * light), 1.0);
    return;
  }
  bool inside = gl_FrontFacing != (vTurned > 0.5);
  vec3 lining = vec3(${LINING_RGB.join(', ')});
  if (vTailoring > 0.5 && vTailoring < 1.5) base = vec3(0.25, 0.035, 0.075);
  if (inside && vTailoring < 0.0) base = mix(base, lining, -vTailoring);
  if (vTailoring >= 1.5) base = lining;
  vec3 n = normalize(vNormal);
  if (n.z < 0.0) n = -n;
  vec3 light = keyDirection;
  float diffuse = max(dot(n, light), 0.0);
  if (button.w > 0.0 && length(vFlat) > 1.0) discard;
  if (printed) {
    if (button.w > 0.0) base = button.rgb;
    outColour = vec4(base * (0.68 + 0.32 * diffuse), 1.0);
    return;
  }
  if (button.w > 0.0) {
    vec3 h = normalize(light + vec3(0.0, 0.0, 1.0));
    float spec = max(dot(n, h), 0.0);
    float r = length(vFlat);

    vec3 face = button.rgb * (0.45 + 0.65 * diffuse);
    if (button.w < 1.5) {
      vec3 warp = normalize(dFdy(vPosition) * dFdx(vFlat.x) - dFdx(vPosition) * dFdy(vFlat.x));
      face += vec3(0.91, 0.94, 1.0) * (0.045 + 0.35 * satin(n, warp, light));
    } else if (button.w > 3.5) {
      // A knot of plaited cord: two sets of strands wound opposite ways, passing over and under.
      float a = atan(vFlat.y, vFlat.x), wind = 3.6 * r;
      float p = 2.5 * a + 2.0 * wind, q = 2.5 * a - 2.0 * wind;
      float over = step(0.0, sin(p) * sin(q));
      float strand = mix(abs(cos(p)), abs(cos(q)), over);
      face *= 0.3 + 1.15 * pow(strand, 0.7);
      face += vec3(0.16) * pow(spec, 9.0) * strand;
    } else {
      float metal = step(2.5, button.w);
      face += mix(vec3(0.36), vec3(1.0, 0.88, 0.56), metal) * pow(spec, 26.0);
      if (metal < 0.5) {
        float hole = length(abs(vFlat) - 0.205);
        float aa = clamp(fwidth(hole), 0.01, 0.2);
        face *= 0.19 + 0.81 * smoothstep(0.105 - aa, 0.105 + aa, hole);
        face *= 0.83 + 0.17 * smoothstep(0.63, 0.78, r);
      }
    }
    outColour = vec4(face, 1.0);
    return;
  }
  // The cloth's inside darker, so a lapel or a collar's fall turned back shows.
  float side = gl_FrontFacing != (vTurned > 0.5) ? inner : 1.0;
  // The rounded edge catches a sliver of light. The layer underneath
  // loses ambient light in the fold, fading with actual 3D separation.
  float strength = clamp(vLip.w, 0.0, 1.0);
  if (vLip.w < -0.5) {
    // Rolled cloth edge.
    float edge = min(vLip.x, min(vLip.y, vLip.z));
    float pixel = clamp(fwidth(edge), 0.001, 0.1);
    side *= 0.36 + 0.64 * smoothstep(0.0, 0.075 + pixel, edge);
  }
  float d = length(vLip.xyz) / max(strength, 0.01);
  float px = clamp(fwidth(d), 0.001, 0.12);
  float roll = 1.0 - smoothstep(0.0, 0.085 + px, d);
  float rim = 1.0 - smoothstep(0.0, 0.04 + 0.7 * px, d);
  float shade = exp(-8.0 * d);
  // At a tight return, light both faces as the same fabric. Switching to
  // the dark lining on a single exposed triangle breaks the folded edge.
  side = mix(side, 1.0, strength * (1.0 - smoothstep(0.75, 1.0, d)));
  side *= 1.0 + strength * mix(0.26 * roll - 0.81 * rim, -0.84 * shade, smoothstep(1.0, 2.0, vLip.w));
  vec3 lit = studioLight(base, n);
  if (rake != 0.0) {
    // A grazing key and a narrow highlight make small normal changes visible.
    vec3 key = normalize(vec3(rake, 0.68, 0.32));
    float angular = dot(n, key);
    float diffuseKey = max(0.0, angular);
    float fill = 0.24 + 0.16 * n.z + 0.12 * angular;
    float highlight = pow(max(0.0, dot(n, normalize(key + vec3(0,0,1)))), 38.0);
    lit = base * (fill + 0.91 * diffuseKey) + vec3(0.14 * highlight);
  }
  if (vGloss > 0.0) {
    // Broad leather sheen and a pair of reflected studio lights on patent uppers.
    vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
    float patent = smoothstep(0.55, 0.9, vGloss);
    float key = max(dot(r, light), 0.0);
    float fill = max(dot(r, normalize(vec3(0.85, 0.45, 0.3))), 0.0);
    float rimLight = pow(1.0 - n.z, 3.0);
    float shine = 0.14 * pow(key, 6.0) + 0.09 * pow(fill, 8.0) + 0.12 * rimLight;
    shine += patent * (0.76 * pow(key, 65.0) + 0.42 * pow(fill, 42.0) + 0.18 * rimLight);
    lit += vec3(0.94, 0.96, 1.0) * shine * vGloss;
  }
  if (weave.x > 0.0 && vTailoring < 0.5) {
    // Use the same cut coordinates for the weave and the coloured yarns.
    vec2 yarn = vFlat * weave.x;
    if (linen) {
      // Sparse thickened yarns, long along the grain, filtered at distance.
      vec2 cell = vec2(yarn.x, yarn.y / 16.0);
      float slub = smoothstep(0.32,0.48,woolTone(floor(cell))) * sin(3.14159*fract(cell.y));
      lit *= 1.0 + (0.19 * slub - 0.01) * (1.0 - smoothstep(0.5,1.4,fwidth(cell.x)))
        + 0.55 * twill(yarn);
    } else if (tweed) {
      // Reverse the twill every twelve ends. Keep the mottling in cloth
      // coordinates so the wool follows the moving pleats.
      float chevron = abs(mod(yarn.x, 24.0) - 12.0);
      float fleck = woolTone(floor(yarn * 0.35));
      float focus = 1.0 - smoothstep(1.0, 4.0, max(fwidth(yarn.x), fwidth(yarn.y)));
      lit *= 1.0 + twill(vec2(chevron, yarn.y));
      lit += focus * (vec3(0.085,0.073,0.04) * fleck +
        vec3(0.055,-0.018,-0.03) * woolTone(floor(yarn / 6.0)));
    } else {
      lit *= 1.0 + twill(yarn);
    }
  }
  if ((barathea && vTailoring < 0.5) || vTailoring >= 1.5) {
    // A broken rib in the wool, filtered out once the weave is subpixel.
    vec2 ribUV = vFlat * vec2(32.0, 24.0);
    vec2 footprint = fwidth(ribUV);
    float rib = sin(6.283185 * ribUV.y + 1.6 * sin(6.283185 * ribUV.x));
    float grain = rib * (1.0 - smoothstep(0.2, 0.6, max(footprint.x, footprint.y)));
    float grazing = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
    vec3 wool = lit * (1.0 + 0.11 * grain) + vec3(0.036 * grazing);

    // Satin reflects a broad highlight along the yarns and a tighter
    // one across them. Derive the warp from the cut in view space.
    vec3 warp = dFdy(vPosition) * dFdx(vFlat.x) - dFdx(vPosition) * dFdy(vFlat.x);
    warp -= n * dot(n, warp);
    warp /= max(length(warp), 1e-10);
    vec3 fill = normalize(vec3(0.75, -0.25, 0.6));
    float shine = satin(n, warp, light) + 0.78 * satin(n, warp, fill);
    vec3 silk = lit * 0.66 + vec3(0.91, 0.94, 1.0) * (0.055 + 0.26 * shine + 0.18 * grazing);
    // Half an inch wide, centred on the seam. Filter the two edges
    // in screen space so the braid stays visible at full-figure scale.
    float aa = max(0.5 * fwidth(vOutseam), 0.001);
    float braid = 1.0 - smoothstep(0.25 - aa, 0.25 + aa, vOutseam);
    // Only the two lapel facings get satin. The topcollar (3) and
    // trouser turn-ups (4) use the same barathea as the shell.
    bool lapel = vFacing == 1.0 || vFacing == 2.0;
    lit = vTailoring >= 1.5 || lapel ? silk : mix(wool, silk, braid);
  }
  if (!inside && abs(vPocket.z) > 0.99) {
    vec2 uv = clamp(vPocket.xy, 0.0, 1.0);
    uv.x = 0.5 * (uv.x + (vPocket.z < 0.0 ? 1.0 : 0.0));
    lit *= texture(draftSheet, uv).r * (255.0 / 128.0);
  }
  // The eye sits at the button shank. The slit runs inward from
  // the front edge, with a raised lip of closely spaced purl stitches.
  if (holeCount > 0 && vPattern.z > 0.99) {
    vec2 pixel = fwidth(vPattern.xy);
    for (int i = 0; i < holeCount; ++i) {
      vec2 p = vPattern.xy - holes[i];
      float aa = clamp(0.5 * max(pixel.x, pixel.y), 0.002, 0.09);
      float slit = length(vec2(p.x - clamp(p.x, -slitLength, 0.0), p.y)) - 0.022;
      float cut = min(slit, length(p) - 0.055);
      float rim = 1.0 - smoothstep(0.046 - aa, 0.046 + aa, cut);
      float thread = cos(150.0 * p.x) * (1.0 - smoothstep(0.012, 0.04, pixel.x));
      vec3 silk = vColour * (0.88 + 0.24 * thread + 0.32 * diffuse);
      lit = mix(lit, silk, rim);
      lit *= 0.12 + 0.88 * smoothstep(-aa, aa, cut);
    }
  }
  if (pixelsPerInch > 0.0) lit *= edgeLight(n);
  vec3 colour = side * lit;
  if (mirrorEye.w > 0.0) colour = mix(colour, vec3(0.45, 0.41, 0.29), 0.2);
  outColour = vec4(colour, 1.0);
}`;

/**
 * Give the two sides of a pressed line independent lighting normals.
 * Only the drawing indices split. Positions, cloth coordinates and panel
 * labels on both copies still come from one simulated vertex.
 */
export function splitPresses(rest: Float64Array, faces: Uint32Array, edges: readonly (readonly [number, number])[]) {
  const n = rest.length / 2;
  const source = Array.from({ length: n }, (_, v) => v);
  if (edges.length === 0) return { source, faces };
  // Presses are ordered polylines. At each interior vertex use the
  // chord between its neighbours. Leave the free ends smoothly shaded.
  const next = new Map(edges);
  const duplicate = new Map<number, { copy: number; dx: number; dy: number }>();
  for (const [a, v] of edges) {
    const b = next.get(v);
    if (b === undefined) continue;
    const dx = rest[2 * b]! - rest[2 * a]!;
    const dy = rest[2 * b + 1]! - rest[2 * a + 1]!;
    duplicate.set(v, { copy: source.length, dx, dy });
    source.push(v);
  }
  const split = faces.slice();
  for (let i = 0; i < faces.length; i += 1) {
    const v = faces[i]!;
    const line = duplicate.get(v);
    if (line === undefined) continue;
    const t = i - i % 3;
    const a = faces[t + (i + 1) % 3]!, b = faces[t + (i + 2) % 3]!;
    const x = rest[2 * a]! + rest[2 * b]! - 2 * rest[2 * v]!;
    const y = rest[2 * a + 1]! + rest[2 * b + 1]! - 2 * rest[2 * v + 1]!;
    if (line.dx * y > line.dy * x) split[i] = line.copy;
  }
  return { source, faces: split };
}

/**
 * Match the cloth to the visible ridge at the same height on the pattern.
 * Interpolate the offset vector across each triangle before measuring its
 * length, so a shadow narrower than one mesh cell can follow a moving fold.
 */
export function pleatLighting(mesh: Pick<DrapeMesh, 'rest' | 'panels' | 'panelOf' | 'pleats' | 'foldEdges' | 'foldSides' | 'vents'>, source: readonly number[]) {
  const { rest, panels, panelOf, pleats, foldEdges, foldSides } = mesh;
  if (!Object.keys(pleats).length && !mesh.vents?.length) return;
  const samples: { i: number; a: number; b: number; t: number; weight: number }[] = [];
  const next = new Map(foldEdges);
  const best = new Float64Array(source.length).fill(Infinity);
  let offsets = new Float32Array(4 * source.length);
  // As on a pleat, shade the turned edge and the cloth tucked under
  // it by their current separation. Stop at the tack, even if the
  // diagonal top of the underlap extends above it.
  for (const { edge, underlap } of mesh.vents ?? []) {
    const tack = edge[0]!, inner = underlap[0]!;
    const y = (v: number) => rest[2 * v + 1]!;
    const x = (v: number) => rest[2 * v]!;
    const drop = y(tack) - y(edge.at(-1)!);
    source.forEach((v, i) => {
      const outer = panelOf[v] === panelOf[tack];
      // On a whole back each vent shades its own half.
      if (outer && mesh.vents!.length > 1 && x(v) * x(tack) < 0) return;
      if (!outer && panelOf[v] !== panelOf[inner]) return;
      const start = outer ? tack : inner;
      const down = y(start) - y(v);
      if (down < -0.5 || Math.abs(x(v) - x(start)) > Math.abs(x(edge.at(-1)!) - x(tack)) + 6) return;
      const along = outer ? down : down * drop / (y(inner) - y(underlap[3]!));
      let j = 1;
      while (j < edge.length - 1 && y(tack) - y(edge[j]!) < along) j++;
      const a = edge[j - 1]!, b = edge[j]!;
      const t = Math.min(1, Math.max(0, (along - y(tack) + y(a)) / (y(a) - y(b) || 1)));
      const weight = Math.min(1, (down + 0.5) * 2) * (outer ? 1 : 2);
      samples.push({ i, a, b, t, weight });
    });
  }
  for (const [label, folds] of Object.entries(pleats)) {
    const panel = panels.indexOf(label);
    for (const { ridge, under, depth, side, end } of folds) {
      const direction = Math.sign(end.y - ridge.y);
      // The ridge can continue all the way to the hem as a pressed crease.
      // Only shade the overlapping cloth along the marked length.
      let first = -1, nearest = Infinity;
      foldEdges.forEach(([v], k) => {
        if (panelOf[v] !== panel || foldSides[k] !== side) return;
        const d = Math.hypot(rest[2 * v]! - ridge.x, rest[2 * v + 1]! - ridge.y);
        if (d < nearest) { first = v; nearest = d; }
      });
      if (first < 0) continue;
      const width = Math.abs(ridge.x - under.x);
      source.forEach((v, i) => {
        if (panelOf[v] !== panel) return;
        const y = rest[2 * v + 1]!, down = direction * (y - ridge.y);
        if (down > depth || down < -0.5) return;
        let a = first, b = next.get(a);
        while (b !== undefined && direction * (y - rest[2 * b + 1]!) > 0 && next.has(b)) {
          a = b;
          b = next.get(a);
        }
        if (b === undefined) return;
        const dy = rest[2 * a + 1]! - rest[2 * b + 1]!;
        const t = dy !== 0 ? Math.max(0, Math.min(1, (rest[2 * a + 1]! - y) / dy)) : 0;
        const x = (1 - t) * rest[2 * a]! + t * rest[2 * b]!;
        const across = (x - rest[2 * v]!) * Math.sign(ridge.x - under.x);
        const distance = Math.abs(across - width / 2);
        if (distance > width / 2 + 1 || distance >= best[i]!) return;
        best[i] = distance;
        const fade = Math.min(1, (depth - down) / 0.8);
        samples.push({ i, a, b, t, weight: across < width / 2 ? fade : 2 * fade });
      });
    }
  }
  return (positions: Float32Array) => {
    // Facings append drawing vertices after the shell.
    const size = 4 * (positions.length / 3);
    if (offsets.length !== size) offsets = new Float32Array(size);
    for (const { i, a, b, t, weight } of samples) {
      const strength = Math.min(1, weight);
      for (let k = 0; k < 3; k += 1) {
        const edge = (1 - t) * positions[3 * a + k]! + t * positions[3 * b + k]!;
        offsets[4 * i + k] = strength * (positions[3 * i + k]! - edge);
      }
      offsets[4 * i + 3] = weight;
    }
    return offsets;
  };
}

/** Area-weighted normals at each vertex, from `faces` only. */
export function vertexNormals(P: Float32Array, faces: Uint32Array, N = new Float32Array(P.length)): Float32Array {
  N.fill(0);
  for (let f = 0; f < faces.length; f += 3) {
    const [a, b, c] = [3 * faces[f]!, 3 * faces[f + 1]!, 3 * faces[f + 2]!];
    const [ux, uy, uz] = [P[b]! - P[a]!, P[b + 1]! - P[a + 1]!, P[b + 2]! - P[a + 2]!];
    const [wx, wy, wz] = [P[c]! - P[a]!, P[c + 1]! - P[a + 1]!, P[c + 2]! - P[a + 2]!];
    const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k += 1) N[v + k] = N[v + k]! + n[k]!;
  }
  return N;
}

/** Join the two skins only along panel boundaries. Seam strips and turned
 * rims are overlays and do not define the panel topology. */
export function clothEdges(faces: Uint32Array, size: number, coveredSeam?: ReadonlySet<number>): Uint32Array {
  const boundary = new Map<number, number>();
  for (let i = 0; i < faces.length; i++) {
    const a = faces[i]!, b = faces[i % 3 === 2 ? i - 2 : i + 1]!;
    const key = Math.min(a, b) * size + Math.max(a, b);
    if (!boundary.delete(key)) boundary.set(key, i);
  }
  if (coveredSeam) for (const [key, i] of boundary) {
    const a = faces[i]!, b = faces[i % 3 === 2 ? i - 2 : i + 1]!;
    if (coveredSeam.has(a) && coveredSeam.has(b)) boundary.delete(key);
  }
  const edges = new Uint32Array(6 * boundary.size);
  let j = 0;
  for (const i of boundary.values()) {
    const a = faces[i]!, b = faces[i % 3 === 2 ? i - 2 : i + 1]!;
    edges.set([a, a + size, b, b, a + size, b + size], j);
    j += 6;
  }
  return edges;
}

/** The direct view is orthographic. Mirrors use perspective, so the
 * projected width of a ply can vary across a single piece. */
export function clothDetail(fabric: Fabric | undefined, thickness: number, pixelsPerInch: number, mirrors: boolean) {
  if (!fabric || fabric.button || fabric.finish === 'draft' || thickness <= 0) return 'flat';
  return mirrors || thickness * pixelsPerInch >= 1 ? 'solid' : 'single';
}

export function createGlView(canvas: HTMLCanvasElement, redraw: () => void) {
  const gl = canvas.getContext('webgl2', { antialias: true, stencil: true });
  if (gl === null) throw new Error('This browser has no WebGL2.');
  const shader = (type: number, source: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    return s;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'program');
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uVelvet = uniform('velvet'), uLinen = uniform('linen');
  const uNap = uniform('nap'), uPerspective = uniform('perspective');
  const uHalfPly = uniform('halfPly');
  const uPlyVertices = uniform('plyVertices');
  const uCutEdge = uniform('cutEdge');
  const uGlass = uniform('glass'), uBackdrop = uniform('backdrop');
  const uGripCount = uniform('gripCount');
  const uGripCentre = uniform('gripCentre[0]');
  const uGripDelta = uniform('gripDelta[0]');
  const uRoomSize = uniform('roomSize');
  const uAtlas = uniform('roomAtlas');
  const atlas = gl.createTexture();
  const soleMap = gl.createTexture();
  const uSole = uniform('soleMap');
  const uFootprint = uniform('footprint');
  let sampledForm: RoomEye['form'];
  let sampledBarefoot = false;
  const image = new Image();
  let ready = false;
  image.onload = () => {
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE0);
    ready = true;
    redraw();
  };
  const uFormFade = uniform('formFade');
  const uPane = uniform('pane');
  const uHalfGlass = uniform('halfGlass');
  const uEye = uniform('mirrorEye');
  const uPrinted = uniform('printed');
  const uDraftSheet = uniform('draftSheet');
  const uRake = uniform('rake');
  const uWeave = uniform('weave');
  const uBarathea = uniform('barathea');
  const uTweed = uniform('tweed'), uSockTop = uniform('sockTop');
  const uButton = uniform('button');
  const uHoles = uniform('holes[0]');
  const uHoleCount = uniform('holeCount');
  const uSlitLength = uniform('slitLength');
  const uRecord = uniform('recordLayers');
  const uScale = uniform('pixelsPerInch');
  // Reuse the same geometry and projection for a cloth visibility pass.
  const layerMap = gl.createTexture();
  const depth = gl.createRenderbuffer();
  const target = gl.createFramebuffer();
  let mapWidth = 0, mapHeight = 0;
  const uLineCentre = uniform('lineCentre');
  const [uTurn, uFrame, uPan, uInner, uLineColour, uLines] = [uniform('turn'), uniform('frame'), uniform('pan'), uniform('inner'), uniform('lineColour'), uniform('lines')];

  /** One surface's buffers, refilled on `set`. */
  const mesh = () => {
    const vao = gl.createVertexArray()!;
    const buffers = (['position', 'normal', 'colour', 'draft', 'turned', 'lip', 'facingId', 'outseam', 'pattern', 'gloss', 'tailoring', 'pocket'] as const).map((name) => {
      const buffer = gl.createBuffer()!;
      const at = gl.getAttribLocation(program, name);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(at, name === 'lip' ? 4 : name === 'draft' ? 2 : name === 'turned' || name === 'facingId' || name === 'outseam' || name === 'gloss' || name === 'tailoring' ? 1 : 3, gl.FLOAT, false, 0, 0);
      return { buffer, at, name, bytes: 0, source: undefined as Float32Array | Uint8Array | undefined };
    });
    const index = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bindVertexArray(null);
    let count = 0, edgeCount = 0, plyVertices = 0;
    let previous: Surface | undefined;
    let detail: ReturnType<typeof clothDetail> = 'flat';
    let print: WebGLTexture | null = null;
    let normals = new Float32Array(0);
    return {
      set(s: Surface, next: ReturnType<typeof clothDetail> = 'flat') {
        if (previous === s && detail === next) return;
        detail = next;
        const cloth = detail === 'solid';
        const size = cloth ? s.positions.length / 3 : 0;
        const resized = size !== plyVertices;
        plyVertices = size;
        const atlas = s.draftAtlas ?? s.pockets?.atlas;
        if (atlas !== (previous?.draftAtlas ?? previous?.pockets?.atlas)) {
          if (print) gl.deleteTexture(print);
          print = null;
          if (atlas) {
            print = gl.createTexture();
            gl.activeTexture(gl.TEXTURE3);
            gl.bindTexture(gl.TEXTURE_2D, print);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
            if (s.pockets) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.activeTexture(gl.TEXTURE0);
          }
        }
        if (normals.length !== s.positions.length) normals = new Float32Array(s.positions.length);
        vertexNormals(s.positions, s.faces, normals);
        // Only positions, normals and pleat offsets change during deformation.
        // Static arrays are replaced on edits to the pattern, visibility or material.
        const data = [s.positions, normals, s.colours, s.flat, s.insideOut, s.lip, s.facingId, s.outseam, s.buttonholes?.pattern, s.gloss, s.tailoring, s.pockets?.uv];
        gl.bindVertexArray(vao);
        buffers.forEach((slot, k) => {
          const { buffer, at, name } = slot;
          const values = data[k];
          const dynamic = name === 'position' || name === 'normal' || name === 'lip';
          if (!resized && !dynamic && previous && values === slot.source) return;
          slot.source = values;
          if (values === undefined) {
            gl.disableVertexAttribArray(at);
            gl.vertexAttrib4f(at, name === 'outseam' ? 100 : 0, 0, 0, 0);
            return;
          }
          const floats = values instanceof Uint8Array ? Float32Array.from(values) : values;
          gl.enableVertexAttribArray(at);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          // Both skins share attributes and winding (the shader uses
          // gl_FrontFacing to distinguish lining from the face cloth).
          const bytes = floats.byteLength * (cloth ? 2 : 1);
          // A single skin replaces the entire stream each frame. Give WebGL
          // the new store in one call so an in-flight draw can keep the old
          // positions and normals. This also covers the moving buttons.
          if (dynamic && !cloth) {
            gl.bufferData(gl.ARRAY_BUFFER, floats, gl.STREAM_DRAW);
            slot.bytes = bytes;
            return;
          }
          if (slot.bytes !== bytes || !slot.bytes) {
            gl.bufferData(gl.ARRAY_BUFFER, bytes, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
            slot.bytes = bytes;
          }
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, floats);
          if (cloth) gl.bufferSubData(gl.ARRAY_BUFFER, floats.byteLength, floats);
        });
        if (resized || previous?.faces !== s.faces || previous.extraFaces !== s.extraFaces || previous.coveredSeam !== s.coveredSeam) {
          const single = s.faces.length + (s.extraFaces?.length ?? 0);
          const edges = cloth ? clothEdges(s.faces, size, s.coveredSeam) : undefined;
          edgeCount = edges?.length ?? 0;
          count = single * (cloth ? 2 : 1);
          const all = new Uint32Array(count + edgeCount);
          all.set(s.faces);
          if (s.extraFaces) all.set(s.extraFaces, s.faces.length);
          if (edges) {
            for (let i = 0; i < single; i++) all[single + i] = all[i]! + size;
            all.set(edges, count);
          }
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, all, gl.STATIC_DRAW);
        }
        gl.bindVertexArray(null);
        previous = s;
      },
      dispose() {
        for (const { buffer } of buffers) gl.deleteBuffer(buffer);
        gl.deleteBuffer(index);
        if (print) gl.deleteTexture(print);
        gl.deleteVertexArray(vao);
      },
      draw(thickness = CLOTH_INCHES) {
        if (count === 0) return;
        gl.uniform1f(uHalfPly, detail === 'flat' ? 0 : thickness / 2);
        gl.uniform1i(uPrinted, previous?.draftAtlas ? 1 : 0);
        if (print) {
          gl.uniform1i(uDraftSheet, 3);
          gl.activeTexture(gl.TEXTURE3);
          gl.bindTexture(gl.TEXTURE_2D, print);
          gl.activeTexture(gl.TEXTURE0);
        }
        gl.bindVertexArray(vao);
        gl.uniform1i(uPlyVertices, plyVertices);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
        if (edgeCount) {
          gl.uniform1i(uCutEdge, 1);
          gl.drawElements(gl.TRIANGLES, edgeCount, gl.UNSIGNED_INT, count * 4);
          gl.uniform1i(uCutEdge, 0);
        }
      },
    };
  };
  const form = mesh();
  let figure: Surface | null = null;
  const clothes: { surface: Surface; fabric: Fabric | undefined; thickness: number; opacity: number; rake: number; gpu: ReturnType<typeof mesh> }[] = [];
  let formVisible = true;
  let formFade: [number, number, number] = [0, 0, 0];
  let gripPreview: { surfaces: readonly Surface[]; centres: Float32Array; deltas: Float32Array } | undefined;
  const useGrip = (surface?: Surface) => {
    const active = surface && gripPreview?.surfaces.includes(surface) ? gripPreview : undefined;
    gl.uniform1i(uGripCount, active ? active.centres.length / 3 : 0);
    if (active) {
      gl.uniform3fv(uGripCentre, active.centres);
      gl.uniform3fv(uGripDelta, active.deltas);
    }
  };

  function pickLine(camera: Camera, start: ScreenPoint, end?: ScreenPoint) {
    const layers = [{ surface: formVisible ? figure : null, fabric: undefined }, ...clothes];
    const steps = end ? Math.max(1, Math.min(2048, Math.ceil(12 * Math.hypot(end[0]-start[0], end[1]-start[1]) / camera.scale))) : 0;
    const viewport = { clientWidth: canvas.clientWidth, clientHeight: canvas.clientHeight };
    const hits = Array<SurfaceHit | null>(steps + 1).fill(null);
    for (const {surface, fabric} of layers) {
      if (!surface || (end && fabric?.button)) continue;
      const on = surface === figure ? 'form' : 'cloth';
      const q = new Float32Array(surface.positions.length);
      const V = surface.positions;
      for (let v = 0; v < V.length; v += 3) q.set(onScreen(camera, viewport, V[v]!, V[v+1]!, V[v+2]!), v);
      const project = (faces: Uint32Array) => pickTriangles(hits, start, end ?? start, camera.distance,
        surface, faces, q, on, formFade, !!fabric?.button);
      project(surface.faces);
      if (end && surface.extraFaces) project(surface.extraFaces);
    }
    return hits;
  }

  return {
    setForm: (s: Surface) => {
      figure = s;
      form.set(s);
    },
    /** Draw the form, and let a click land on it, or neither. */
    showForm: (on: boolean) => {
      formVisible = on;
    },
    fadeForm: (fade: [number, number, number]) => { formFade = fade; },
    setGripPreview: (preview: typeof gripPreview) => { gripPreview = preview; },
    setClothes(layers: { surface: Surface; fabric: Fabric | undefined; thickness?: number; opacity?: number; rake?: number }[]) {
      while (clothes.length > layers.length) clothes.pop()!.gpu.dispose();
      layers.forEach(({ surface, fabric, thickness = CLOTH_INCHES, opacity = 1, rake = 0 }, i) => {
        const gpu = clothes[i]?.gpu ?? mesh();
        clothes[i] = { surface, fabric, thickness, opacity, rake, gpu };
      });
    },
    pick(camera: Camera, x: number, y: number) {
      return pickLine(camera, [x,y])[0]!;
    },
    pickLine,
    draw(camera: Camera, eye: RoomEye | null = null) {
      const dpr = window.devicePixelRatio || 1;
      const [w, h] = [canvas.clientWidth, canvas.clientHeight];
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(program);
      gl.uniform4f(uTurn, Math.cos(camera.azimuth), Math.sin(camera.azimuth), Math.cos(camera.elevation), Math.sin(camera.elevation));
      gl.uniform4f(uFrame, camera.scale, camera.midY, 2 / w, 2 / h);
      gl.uniform2f(uPan, camera.panX, camera.panY);
      gl.uniform1f(uPerspective, camera.distance ? 1 / camera.distance : 0);
      // Resolve detail once for both the visibility and colour passes.
      // Zoom and display density can change without a new simulation pose.
      for (const { gpu, surface, fabric, thickness } of clothes) {
        const detail = clothDetail(fabric, thickness, camera.scale * dpr, !!eye);
        gpu.set(surface, detail);
      }
      const relief = clothes.some(({ fabric }) => fabric && !fabric.button && fabric.finish !== 'draft');
      if (relief) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        if (mapWidth !== canvas.width || mapHeight !== canvas.height) {
          mapWidth = canvas.width;
          mapHeight = canvas.height;
          gl.bindTexture(gl.TEXTURE_2D, layerMap);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, mapWidth, mapHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, layerMap, 0);
          gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
          gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, mapWidth, mapHeight);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
        }
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.uniform1i(uRecord, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        for (const { gpu, fabric, surface, thickness } of clothes) if (!fabric?.button) { useGrip(surface); gpu.draw(thickness); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, layerMap);
        gl.uniform1i(uRecord, 0);
      }
      const drawSurfaces = (reflected: boolean) => {
        gl.uniform1f(uScale, 0);
        gl.uniform1f(uNap, 0);
        gl.uniform1i(uVelvet, 0);
        gl.uniform1i(uLinen, 0);
        gl.uniform1f(uInner, 1);
        gl.uniform3f(uLines, 0, 0, 0);
        gl.uniform2f(uWeave, 0, 0);
        gl.uniform1i(uBarathea, 0);
        gl.uniform4f(uButton, 0, 0, 0, 0);
        gl.uniform1i(uHoleCount, 0);
        gl.uniform3f(uFormFade, ...formFade);
        useGrip();
        gl.uniform1i(uTweed, 0);
        gl.uniform1f(uSockTop, figure?.sockTop ?? 0);
        gl.uniform1f(uRake, 0);
        if (formVisible) form.draw();
        gl.uniform1f(uSockTop, 0);
        gl.uniform3f(uFormFade, 0, 0, 0);
        for (const { gpu, fabric, surface, thickness, opacity, rake } of clothes) {
          gl.uniform1f(uRake, rake);
          gl.uniform3f(uLines, 0, 0, 0);
          gl.uniform2f(uWeave, 0, 0);
          const finish = fabric?.finish;
          gl.uniform1i(uVelvet, finish === 'velvet' ? 1 : 0);
          gl.uniform1i(uLinen, finish === 'linen' ? 1 : 0);
          gl.uniform1f(uNap, !fabric || fabric.button ? 0 : finish === 'flannel' ? 1.35 :
            finish === 'velvet' ? 2 : finish === 'tweed' ? 1 : finish === 'linen' || finish === 'poplin' ? 0.15 : 0.55);
          gl.uniform1i(uTweed, fabric?.finish === 'tweed' ? 1 : 0);
          if (fabric?.finish === 'tweed') gl.uniform2f(uWeave, 24, 1.65);
          else if (fabric?.finish === 'flannel') gl.uniform2f(uWeave, 42, 0.48);
          else if (finish === 'linen') gl.uniform2f(uWeave, 32, 0.72);
          else if (finish === 'poplin') gl.uniform2f(uWeave, 80, 0.32);
          else if (fabric && !surface.draftAtlas && finish !== 'barathea' && finish !== 'velvet') gl.uniform2f(uWeave, 56, 1);
          gl.uniform1i(uBarathea, fabric?.finish === 'barathea' ? 1 : 0);
          const centres = surface.buttonholes?.centres;
          gl.uniform1i(uHoleCount, centres ? centres.length / 2 : 0);
          if (centres) {
            gl.uniform2fv(uHoles, centres);
            gl.uniform1f(uSlitLength, surface.buttonholes!.slitLength);
          }
          if (fabric?.button) gl.uniform4f(uButton, ...rgb(fabric.colour), fabric.button === 'covered' ? 1 : fabric.button === 'horn' ? 2 : fabric.button === 'metal' ? 3 : 4);
          else gl.uniform4f(uButton, 0, 0, 0, 0);
          gl.uniform1f(uScale, !reflected && relief && fabric && !fabric.button ? camera.scale * dpr : 0);
          gl.uniform1f(uInner, 0.6);
          const l = fabric?.lines;
          if (l !== undefined) {
            if (l.centre) gl.uniform4f(uLineCentre, ...rgb(l.centre.colour), l.centre.width);
            else gl.uniform4f(uLineCentre, 0, 0, 0, 0);
            gl.uniform3f(uLineColour, ...rgb(l.colour));
            gl.uniform3f(uLines, l.every, l.width, l.across === true ? 1 : 0);
          }
          useGrip(surface);
          if (opacity < 1) {
            // Draw the nearest translucent skin once, after opaque cloth.
            // A depth prepass keeps overlapping folds from accumulating opacity.
            gl.colorMask(false, false, false, false);
            gpu.draw(thickness);
            gl.colorMask(true, true, true, true);
            gl.depthFunc(gl.EQUAL);
            gl.enable(gl.BLEND);
            gl.blendColor(0, 0, 0, opacity);
            gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
            gpu.draw(thickness);
            gl.disable(gl.BLEND);
            gl.depthFunc(gl.LESS);
          } else gpu.draw(thickness);
        }
        useGrip();
      };
      if (eye && !image.src) image.src = new URL('./savile-room.jpg', import.meta.url).href;
      if (eye && ready) {
        gl.uniform4f(uEye, eye.x, eye.y, eye.z, eye.distance);
        gl.uniform2f(uRoomSize, eye.halfWidth, eye.halfHeight);
        gl.uniform1i(uAtlas, 1);
        gl.uniform1i(uSole, 2);
        if (eye.form) {
          const { left, back, inches, size } = footprint;
          if (sampledForm !== eye.form || sampledBarefoot !== eye.barefoot) {
            gl.activeTexture(gl.TEXTURE2);
            gl.bindTexture(gl.TEXTURE_2D, soleMap);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, size, size, 0, gl.RED, gl.UNSIGNED_BYTE,
              sampleSoles(eye.form, eye.barefoot));
            gl.activeTexture(gl.TEXTURE0);
            sampledForm = eye.form;
            sampledBarefoot = eye.barefoot;
          }
          gl.uniform4f(uFootprint, left, back, 1 / inches, 1 / inches);
        } else gl.uniform4f(uFootprint, 0, 0, 0, 0);
        // Fill the background without occluding the mirrors or the figure.
        gl.bindVertexArray(null);
        gl.depthMask(false);
        gl.uniform1i(uBackdrop, 1);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.uniform1i(uBackdrop, 0);
        gl.depthMask(true);
        // Record the nearest visible pane at each pixel before drawing any
        // reflected mesh. A farther pane cannot paint over the nearer one.
        gl.clear(gl.STENCIL_BUFFER_BIT);
        gl.enable(gl.STENCIL_TEST);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.uniform1i(uGlass, 1);
        const setPane = (pane: RoomEye['panes'][number]) => {
          gl.uniform4f(uPane, pane.x, pane.z, Math.sin(pane.angle), Math.cos(pane.angle));
          gl.uniform1f(uHalfGlass, pane.width / 2 - 1.5);
        };
        eye.panes.forEach((pane, i) => {
          setPane(pane);
          gl.stencilFunc(gl.ALWAYS, i + 1, 255);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
        gl.uniform1i(uGlass, 0);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        gl.frontFace(gl.CW);
        eye.panes.forEach((pane, i) => {
          setPane(pane);
          gl.stencilFunc(gl.EQUAL, i + 1, 255);
          drawSurfaces(true);
        });
        gl.disable(gl.STENCIL_TEST);
        gl.frontFace(gl.CCW);
        gl.uniform4f(uEye, 0, 0, 0, 0);
        gl.clear(gl.DEPTH_BUFFER_BIT);
      }
      drawSurfaces(false);
    },
  };
}

/** A hex colour as RGB, 0–1. */
export function rgb(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

/** A point, inches, on the canvas in CSS pixels from its top left, and its nearness (larger is nearer): the vertex shader's sums. */
export function onScreen(camera: Camera, canvas: Pick<HTMLCanvasElement, 'clientWidth' | 'clientHeight'>, x: number, y: number, z: number): [number, number, number] {
  const [ca, sa, ce, se] = [Math.cos(camera.azimuth), Math.sin(camera.azimuth), Math.cos(camera.elevation), Math.sin(camera.elevation)];
  const py = y - camera.midY;
  const rx = ca * x + sa * z;
  const rz = -sa * x + ca * z;
  const [vx, vy, vz] = [rx, ce * py - se * rz, se * py + ce * rz];
  const scale = camera.scale / (camera.distance ? 1 - vz / camera.distance : 1);
  return [canvas.clientWidth / 2 + vx * scale + camera.panX, canvas.clientHeight / 2 - (vy * scale - camera.panY), vz];
}

export type ScreenPoint = readonly [number, number];
export interface SurfaceHit {
  depth: number;
  point: [number, number, number];
  on: 'form' | 'cloth';
  surface: Surface;
  vertex: number;
  pattern?: [number, number];
  triangle: [number, number, number];
  u: number;
  w: number;
}

/** Project once per mesh for a whole measuring tape, or one sample for a click. */
export function pickTriangles(hits: (SurfaceHit | null)[], start: ScreenPoint, end: ScreenPoint,
  distance: number | undefined, s: Surface, faces: Uint32Array, q: Float32Array,
  on: SurfaceHit['on'], formFade: [number, number, number], button: boolean) {
  const n = hits.length - 1;
  const dx = (end[0]-start[0]) / (n || 1), dy = (end[1]-start[1]) / (n || 1);
  const axis = Math.abs(dx) > Math.abs(dy) ? 0 : 1;
  const step = axis ? dy : dx;
  const V = s.positions;
  for (let f = 0; f < faces.length; f += 3) {
    const a = 3*faces[f]!, b = 3*faces[f+1]!, c = 3*faces[f+2]!;
    const d = (q[b]! - q[a]!) * (q[c + 1]! - q[a + 1]!) - (q[c]! - q[a]!) * (q[b + 1]! - q[a + 1]!);
    if (d === 0) continue;
    // Restrict the samples to this triangle's projected bounds.
    const lo = Math.min(q[a+axis]!, q[b+axis]!, q[c+axis]!);
    const hi = Math.max(q[a+axis]!, q[b+axis]!, q[c+axis]!);
    const first = step ? Math.max(0, Math.ceil(((step > 0 ? lo : hi) - start[axis]) / step)) : 0;
    const last = step ? Math.min(n, Math.floor(((step > 0 ? hi : lo) - start[axis]) / step)) : n;
    for (let i = first; i <= last; i++) {
      const px = start[0] + dx*i, py = start[1] + dy*i;
      const best = hits[i]!;
      let u = ((px - q[a]!) * (q[c + 1]! - q[a + 1]!) - (q[c]! - q[a]!) * (py - q[a + 1]!)) / d;
      let w = ((q[b]! - q[a]!) * (py - q[a + 1]!) - (px - q[a]!) * (q[b + 1]! - q[a + 1]!)) / d;
      if (u < -1e-7 || w < -1e-7 || u + w > 1 + 1e-7) continue;
      if (distance) {
        const weight = (1 - u - w) / (distance - q[a + 2]!);
        u /= distance - q[b + 2]!;
        w /= distance - q[c + 2]!;
        const total = weight + u + w;
        u /= total;
        w /= total;
      }
      const depth = (1 - u - w) * q[a + 2]! + u * q[b + 2]! + w * q[c + 2]!;
      if (best !== null && depth <= best.depth) continue;
      const at = (k: number) => (1 - u - w) * V[a + k]! + u * V[b + k]! + w * V[c + k]!;
      const point: [number, number, number] = [at(0), at(1), at(2)];
      if (on === 'form' && ((formFade[0] > 0 && point[1] <= formFade[1]) ||
          (formFade[0] < 0 && point[1] >= formFade[2]))) continue;
      const vertex = (1 - u - w >= Math.max(u, w) ? a : u >= w ? b : c) / 3;
      // Loose buttons use cloth triangles clipped to a disc in the shader.
      const interpolate = (data: Float32Array, stride: number, k: number) =>
        (1-u-w)*data[a/3*stride+k]! + u*data[b/3*stride+k]! + w*data[c/3*stride+k]!;
      if (button && s.flat && Math.hypot(interpolate(s.flat, 2, 0), interpolate(s.flat, 2, 1)) > 1) continue;
      const hit: SurfaceHit = { depth, point, on, surface: s, vertex, triangle: [a/3,b/3,c/3], u, w };
      const pattern = s.buttonholes?.pattern;
      if (pattern && interpolate(pattern, 3, 2) > 0.99) {
        hit.pattern = [interpolate(pattern, 3, 0), interpolate(pattern, 3, 1)];
      }
      hits[i] = hit;
    }
  }
}
