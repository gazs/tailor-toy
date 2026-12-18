import { CLOTH_INCHES } from './clothThickness';
import { vertexNormals, type Surface } from './glView';
import type { DrapeMesh } from './mesh';
import type { DrapeGarment } from './garments';
import type { Point } from '../geom/types';

type LegMesh = Pick<DrapeMesh, 'panels' | 'rest' | 'faces' | 'panelOf'>;
type Bands = NonNullable<DrapeGarment['turnUp']>;

// The cut repeats the tapered leg by reflection at each fold. Once
// pressed and secured, all plies can share the same displacement field.
// Measure from each leg's own fold in the flat pattern, never world y.
function hemHeights(m: LegMesh) {
  const hem = m.panels.map(() => Infinity);
  m.panelOf.forEach((p, i) => {
    if (/^(topside|underside)( mirrored)?$/.test(m.panels[p]!)) hem[p] = Math.min(hem[p]!, m.rest[2 * i + 1]!);
  });
  return Float64Array.from(m.panelOf, (p, v) => m.rest[2 * v + 1]! - hem[p]!);
}

// Similar triangles give the exact area fraction below a fold. This
// avoids a mesh-dependent cuff weight, especially on the coarse mesh.
export function turnUpPlies(m: LegMesh, bands: Bands) {
  const h = hemHeights(m);
  const extra = new Float32Array(m.faces.length / 3);
  for (let t = 0; t < extra.length; t++) {
    const a = h[m.faces[3 * t]!]!,
      b = h[m.faces[3 * t + 1]!]!,
      c = h[m.faces[3 * t + 2]!]!;
    const lo = Math.min(a, b, c),
      hi = Math.max(a, b, c);
    if (lo < 0 || lo >= bands[0]) continue;
    const mid = a + b + c - lo - hi;
    const fraction = (y: number) =>
      y <= lo
        ? 0
        : y >= hi
          ? 1
          : y < mid
            ? (y - lo) ** 2 / ((mid - lo) * (hi - lo))
            : 1 - (hi - y) ** 2 / ((hi - lo) * (hi - mid));
    extra[t] = 2 * fraction(bands[0]) + fraction(bands[2]);
  }
  return extra;
}

type Sample = { a: number; b: number; t: number; height: number; ply: number };
type Shell = Surface & { flat: Float32Array; insideOut: Uint8Array };

// Clip the moving leg triangles at the cuff and inlay edges. The first
// band goes up, the visible second band returns to the bottom and the
// final inch turns up between them. Keep the UVs on the unbroken cut.
export function withTurnUps(
  shell: Shell,
  m: LegMesh,
  source: readonly number[],
  bands: Bands,
  clothPoint: (panel: number, p: Point) => readonly number[],
  thickness = CLOTH_INCHES,
) {
  const [height, returnDepth, inlay] = bands;
  const h = hemHeights(m);
  const n = source.length;
  const samples: Sample[] = [];
  const ids = new Map<string, number>();
  const faces: number[] = [],
    strips: number[] = [];
  const level = (v: number) => h[source[v]!]!;
  function sample(ply: number, a: number, b = a) {
    if (a > b) [a, b] = [b, a];
    const top = ply === 2 ? inlay : height;
    if (level(a) === top) b = a;
    else if (level(b) === top) a = b;
    const key = ply + '/' + a + '/' + b;
    const known = ids.get(key);
    if (known !== undefined) return known;
    const i = n + samples.length;
    ids.set(key, i);
    samples.push({
      a,
      b,
      ply,
      height: a === b ? level(a) : top,
      t: a === b ? 0 : (top - level(a)) / (level(b) - level(a)),
    });
    return i;
  }
  function clip(triangles: Uint32Array, out: number[]) {
    for (let i = 0; i < triangles.length; i += 3) {
      const tri = [triangles[i]!, triangles[i + 1]!, triangles[i + 2]!];
      const low = Math.min(...tri.map(level));
      if (low < 0 || low >= height) continue;
      for (const ply of [0, 1, 2]) {
        const top = ply === 2 ? inlay : height;
        if (low >= top) continue;
        const poly: number[] = [];
        for (let k = 0; k < 3; k++) {
          const a = tri[k]!,
            b = tri[(k + 1) % 3]!;
          if (level(a) <= top) poly.push(sample(ply, a));
          if ((level(a) - top) * (level(b) - top) < 0) poly.push(sample(ply, a, b));
        }
        // Both turned-up bands show the reverse of the cloth.
        if (ply !== 1) poly.reverse();
        for (let j = 2; j < poly.length; j++) out.push(poly[0]!, poly[j - 1]!, poly[j]!);
        // Bridge successive bands only at the actual fold lines.
        const fold = ply === 1 ? height : 0;
        for (let j = 0; j < poly.length; j++) {
          const a = poly[j]!,
            b = poly[(j + 1) % poly.length]!;
          const u = samples[a - n]!,
            v = samples[b - n]!;
          if (u.height !== fold || v.height !== fold) continue;
          const prev = (s: Sample) => (ply === 0 ? s.a : sample(ply - 1, s.a, s.b));
          const c = prev(u),
            d = prev(v);
          strips.push(b, a, c, b, c, d);
        }
      }
    }
  }
  clip(shell.faces, faces);
  if (shell.extraFaces) clip(shell.extraFaces, strips);
  const size = n + samples.length;
  const positions = new Float32Array(3 * size);
  positions.set(shell.positions);
  const flat = new Float32Array(2 * size);
  flat.set(shell.flat);
  const colours = new Float32Array(3 * size);
  colours.set(shell.colours);
  const insideOut = new Uint8Array(size);
  insideOut.set(shell.insideOut);
  const outseam = new Float32Array(size);
  if (shell.outseam) outseam.set(shell.outseam);
  const facingId = new Float32Array(size);
  const attached = new Uint32Array(size);
  attached.set(source);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  samples.forEach(({ a, b, t, height: y, ply }, i) => {
    const v = n + i,
      u = source[a]!,
      w = source[b]!;
    attached[v] = t < 0.5 ? u : w;
    insideOut[v] = shell.insideOut[a]!;
    facingId[v] = 4;
    colours.set(shell.colours.subarray(3 * a, 3 * a + 3), 3 * v);
    outseam[v] = mix(outseam[a]!, outseam[b]!, t);
    const depth = ply === 0 ? y : height + returnDepth + (ply === 1 ? -y : y);
    const x = mix(m.rest[2 * u]!, m.rest[2 * w]!, t);
    flat.set(clothPoint(m.panelOf[u]!, { x, y: m.rest[2 * u + 1]! - h[u]! - depth }), 2 * v);
  });
  // Use unsplit normals for displacement so a sharp pressed leg crease
  // doesn't open a crack. The drawing keeps its split shading normals.
  const normals = new Float32Array(m.panelOf.length * 3);
  function deform(p: Float32Array) {
    vertexNormals(p.subarray(0, normals.length), m.faces, normals);
    samples.forEach(({ a, b, t, ply }, i) => {
      const u = 3 * source[a]!,
        w = 3 * source[b]!;
      const normal = (k: number) => mix(normals[u + k]!, normals[w + k]!, t);
      const layer = ply === 0 ? 1 : ply === 1 ? 3 : 2;
      const offset =
        ((shell.insideOut[a] ? 1 : -1) * layer * thickness) /
        (Math.hypot(normal(0), normal(1), normal(2)) || 1);
      for (let k = 0; k < 3; k++) p[3 * (n + i) + k] = mix(p[3 * a + k]!, p[3 * b + k]!, t) + offset * normal(k);
    });
  }
  deform(positions);
  return {
    positions,
    colours,
    insideOut,
    flat,
    outseam,
    facingId,
    attached,
    deform,
    draftAtlas: shell.draftAtlas,
    faces: Uint32Array.from([...shell.faces, ...faces]),
    extraFaces: Uint32Array.from([...(shell.extraFaces ?? []), ...strips]),
  };
}
