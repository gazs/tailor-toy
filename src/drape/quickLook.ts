import { clothChoices, LINING_RGB } from './fabrics';
import { fabricPNG, SWATCH_INCHES } from './fabricTile';
import { strToU8, zipSync, type Zippable } from 'fflate';
import { rgb, vertexNormals, type Surface, type Fabric } from './glView';

export interface SnapshotLayer {
  surface: Surface;
  fabric?: Fabric | undefined;
}

// The first layer and every PNG must start on a 64-byte boundary.
// A local ZIP header is 30 bytes plus its ASCII name and a 4-byte extra field header.
function pack(scene: Uint8Array, images: Map<string, Uint8Array>) {
  const files: Zippable = {};
  let offset = 0;
  for (const [name, bytes] of new Map([['drape.usda', scene], ...images])) {
    const start = offset + 34 + name.length;
    const padding = (64 - start % 64) % 64;
    files[name] = [bytes, { extra: { 0x1986: new Uint8Array(padding) } }];
    offset = start + padding + bytes.length;
  }
  return zipSync(files, { level: 0 });
}

function clothMaterial(name: string) {
  return `
    def Material "${name}" {
        token outputs:surface.connect = </Drape/${name}/Shader.outputs:surface>
        def Shader "Shader" {
            uniform token info:id = "UsdPreviewSurface"
            color3f inputs:diffuseColor.connect = </Drape/${name}/Cloth.outputs:rgb>
            float inputs:roughness = 0.78
            token outputs:surface
        }
        def Shader "UV" {
            uniform token info:id = "UsdPrimvarReader_float2"
            string inputs:varname = "st"
            float2 outputs:result
        }
        def Shader "Cloth" {
            uniform token info:id = "UsdUVTexture"
            asset inputs:file = @${name}.png@
            token inputs:sourceColorSpace = "sRGB"
            token inputs:wrapS = "repeat"
            token inputs:wrapT = "repeat"
            float2 inputs:st.connect = </Drape/${name}/UV.outputs:result>
            float3 outputs:rgb
        }
    }`;
}

// Local bindings take precedence over variant opinions. Bind selectable
// meshes only inside root variant sets so Quick Look can switch them.
function configurations(garments: { part: number; selected: string }[]) {
  if (!garments.length) return '{';
  const names = garments.map((_, i) => garments.length === 1 ? 'Fabric' : `Fabric${i+1}`);
  return `(
    prepend variantSets = ${JSON.stringify(names)}
    variants = {
${garments.map(({ selected }, i) => `        string ${names[i]} = "${selected}"`).join('\n')}
    }
) {
${garments.map(({ part }, i) => `    variantSet "${names[i]}" = {
${clothChoices.map(([name]) => `        "${name}" {
            over "Part${part}" {
                rel material:binding = </Drape/${name}>
            }
        }`).join('\n')}
    }`).join('\n')}`;
}

// Solid diffuse inputs are linear. PNG samples are already encoded as sRGB.
function linear(c: number) {
  return (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).toFixed(5);
}

export function drapeUSDZ(layers: SnapshotLayer[]): Blob {
  const parts: string[] = [];
  const images = new Map<string, Uint8Array>();
  const garments: { part: number; selected: string }[] = [];
  for (const { surface, fabric } of layers) {
    const { positions, colours, faces, extraFaces, insideOut } = surface;
    const normals = vertexNormals(positions, faces);
    const solid = fabric && rgb(fabric.colour).join(',');
    const groups = new Map<string, number[]>();
    for (const triangles of [faces, extraFaces]) {
      if (!triangles) continue;
      for (let i = 0; i < triangles.length; i += 3) {
        const a = triangles[i]!, b = triangles[i+1]!, c = triangles[i+2]!;
        const colour = surface.tailoring?.[a] === 2 ? 'lining' : solid ?? colours.subarray(3*a, 3*a+3).join(',');
        let group = groups.get(colour);
        if (!group) groups.set(colour, group = []);
        // The viewer treats the back face as the outside of an unturned
        // cloth panel. USD uses the front face. Form and buttons are already
        // outward wound and have no panel flags.
        if (insideOut?.[a] === 0) group.push(a, c, b);
        else group.push(a, b, c);
      }
    }
    // Remap only vertices referenced by visible faces. Hidden pieces must
    // neither travel in the file nor affect the bounds Quick Look uses.
    for (const [colour, triangles] of groups) {
      const { flat } = surface;
      const isLining = colour === 'lining';
      const selected = !isLining && flat && fabric && clothChoices.find(([, cloth]) => cloth === fabric)?.[0];
      if (selected) garments.push({ part: parts.length, selected });
      const uv: string[] = [];
      const indices = new Map<number, number>();
      const points: string[] = [], directions: string[] = [], lining: string[] = [];
      const faces = triangles.map(v => {
        if (!indices.has(v)) {
          indices.set(v, points.length);
          if (selected && flat) {
            const u = flat[2*v]! / SWATCH_INCHES, w = flat[2*v+1]! / SWATCH_INCHES;
            uv.push(`(${u.toFixed(6)},${w.toFixed(6)})`);
          }
          const i = 3*v;
          const x = positions[i]!, y = positions[i+1]!, z = positions[i+2]!;
          if (!Number.isFinite(x+y+z)) throw new Error('Reset the drape before exporting.');
          points.push(`(${x.toFixed(5)},${y.toFixed(5)},${z.toFixed(5)})`);
          const nx = normals[i]!, ny = normals[i+1]!, nz = normals[i+2]!;
          const length = Math.hypot(nx, ny, nz);
          const scale = (insideOut?.[v] === 0 ? -1 : 1) / length;
          const direction = (s: number) => `(${(nx*s).toFixed(5)},${(ny*s).toFixed(5)},${(nz*s).toFixed(5)})`;
          directions.push(length ? direction(scale) : '(0,1,0)');
          if (insideOut) lining.push(length ? direction(-scale) : '(0,-1,0)');
        }
        return indices.get(v)!;
      });
      // Quick Look may cull back faces even with doubleSided set. Give
      // open cloth an explicit lining so cuffs and turned folds stay visible.
      if (insideOut) {
        const count = points.length;
        for (let i = 0; i < count; i++) {
          points.push(points[i]!);
          if (selected) uv.push(uv[i]!);
          directions.push(lining[i]!);
        }
        const end = faces.length;
        for (let i = 0; i < end; i += 3) {
          faces.push(count + faces[i]!, count + faces[i+2]!, count + faces[i+1]!);
        }
      }
      const id = parts.length;
      const gloss = isLining ? 0.55 : surface.gloss?.[triangles[0]!] ?? 0;
      const solidMaterial = selected ? '' : `
    def Material "Material${id}" {
        token outputs:surface.connect = </Drape/Material${id}/Shader.outputs:surface>
        def Shader "Shader" {
            uniform token info:id = "UsdPreviewSurface"
            color3f inputs:diffuseColor = (${(isLining ? LINING_RGB : colour.split(',').map(Number)).map(linear)})
            float inputs:roughness = ${gloss ? (1 - gloss).toFixed(2) : 0.78}
            token outputs:surface
        }
    }`;
      parts.push(`${solidMaterial}
    def Mesh "Part${id}" (
        prepend apiSchemas = ["MaterialBindingAPI"]
    ) {${selected ? '' : `
        rel material:binding = </Drape/Material${id}>`}
        uniform bool doubleSided = ${insideOut ? 'false' : 'true'}
        uniform token subdivisionScheme = "none"
        point3f[] points = [${points}]${selected ? `
        texCoord2f[] primvars:st = [${uv}] (interpolation = "vertex")` : ''}
        normal3f[] normals = [${directions}] (interpolation = "vertex")
        int[] faceVertexCounts = [${Array(faces.length / 3).fill(3)}]
        int[] faceVertexIndices = [${faces}]
    }`);
    }
  }
  if (!parts.length) throw new Error('Show a garment or the figure first.');
  if (garments.length) {
    for (const [name, fabric] of clothChoices) {
      images.set(`${name}.png`, fabricPNG(fabric));
      parts.push(clothMaterial(name));
    }
  }
  const scene = strToU8(`#usda 1.0
(
    defaultPrim = "Drape"
    metersPerUnit = 0.0254
    upAxis = "Y"
)
def Xform "Drape" ${configurations(garments)}
${parts.join('\n')}
}
`);
  const bytes = pack(scene, images);
  return new Blob([bytes], { type: 'model/vnd.usdz+zip' });
}

export function quickLookButton(button: HTMLButtonElement, snapshot: () => SnapshotLayer[]) {
  button.title = 'Export the original figure’s visible layers with the selected fabrics';
  const link = document.createElement('a');
  const ar = link.relList.supports?.('ar');
  if (ar) {
    link.rel = 'ar';
    link.append(new Image());
    button.textContent = 'View in AR';
  } else link.download = 'drape.usdz';
  button.onclick = () => {
    // Keep the link click synchronous with the tap for Safari.
    try {
      const url = URL.createObjectURL(drapeUSDZ(snapshot()));
      link.href = url;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Could not export this drape.');
    }
  };
}
