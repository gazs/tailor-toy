import { BUTTON_DIAMETER } from '../draft/mtoc/loungeJacket';
import { CM_PER_IN } from '../units';
import type { DrapeGarment } from './garments';
import type { DrapeMesh } from './mesh';
import { vertexNormals, type Surface, type Fabric } from './glView';

export const BUTTONS = {
  covered: { name: 'Covered', colour: '#222328', button: 'covered' },
  black: { name: 'Black horn', colour: '#292627', button: 'horn' },
  brown: { name: 'Brown horn', colour: '#664430', button: 'horn' },
  ivory: { name: 'Ivory', colour: '#ddceaf', button: 'horn' },
  brass: { name: 'Brass', colour: '#bb8940', button: 'metal' },
} as const;
export type ButtonChoice = keyof typeof BUTTONS | 'auto' | 'none';

export function defaultButtons(key: string, fabric: string): keyof typeof BUTTONS {
  if (key === 'muller-basic-shirt') return 'ivory';
  if (key.includes('dinner-jacket') || fabric === 'dinner') return 'covered';
  if (key.includes('blazer')) return 'brass';
  return fabric === 'flannel' ? 'brown' : 'black';
}

export function buttonFabric(key: string, cloth: string, fabric: Fabric | undefined, choice: Exclude<ButtonChoice, 'none'>): Fabric {
  const finish = choice === 'auto' ? defaultButtons(key, cloth) : choice;
  const button = BUTTONS[finish];
  return finish === 'covered' && fabric ? { ...button, colour: fabric.colour } : button;
}

type Vec = [number, number, number];
const unit = (v: Vec): Vec => {
  const length = Math.hypot(...v) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
};
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Attach each mark to its triangle once, so even an undone button follows
 * the moving front without inserting any extra ties into the solver. */
export function frontButtons(g: DrapeGarment, m: DrapeMesh, unbuttoned = false, includeSleeves = true) {
  const fastening = m.seams.find((s) => s.join === 'fastening' && s.a !== 'collar');
  if (g.family !== 'torso' || !fastening) return;
  const front = m.panels.indexOf(fastening.a), mirror = m.panels.indexOf(fastening.b);
  const scale = g.plan.units === 'cm' ? 1 / CM_PER_IN : 1;
  const { rest, faces } = m;
  const holes = g.buttonMarks?.filter((b) => b.buttonhole).flatMap(({ x, y }) => [x * scale, y * scale]);
  const marks = g.buttonMarks?.map(({ x, y, mirrored }) => [mirrored ? mirror : front, (mirrored ? -x : x) * scale, y * scale] as const)
    ?? fastening.pairs.map(([v]) => [front, rest[2 * v]!, rest[2 * v + 1]!] as const);
  const sleeveMarks: (readonly [number, number, number])[] = [];
  // Diagram 39 has no four-button cuff row.
  if (g.canvas && g.key !== 'mtoc2-sb-panel-jacket' && includeSleeves) for (const label of ['topsleeve', 'topsleeve mirrored']) {
    const panel = m.panels.indexOf(label);
    if (panel < 0) continue;
    const vertices = Array.from(m.panelOf.keys()).filter(v => m.panelOf[v] === panel);
    const bottom = Math.min(...vertices.map(v => rest[2 * v + 1]!));
    // Place the row just inside the hindarm seam, following its lower end.
    const seam = m.seams.find(s => /hindarm/i.test(s.join) && (s.a === label || s.b === label));
    const edge = seam?.pairs.map(pair => pair[seam.a === label ? 0 : 1]!) ?? [];
    for (let i = 0; i < 4; i++) {
      const y = bottom + 0.8 + i * 0.65;
      const near = edge.reduce<number | undefined>((best, v) => best === undefined || Math.abs(rest[2*v+1]! - y) < Math.abs(rest[2*best+1]! - y) ? v : best, undefined);
      const row = vertices.filter(v => Math.abs(rest[2*v+1]! - y) < 1);
      if (near === undefined || !row.length) continue;
      const centre = row.reduce((sum, v) => sum + rest[2*v]!, 0) / row.length;
      sleeveMarks.push([panel, rest[2*near]! * 0.8 + centre * 0.2, y]);
    }
  }
  const anchors = [...marks, ...sleeveMarks].flatMap(([panel, x, y]) => {
    // Move the working buttons to their own front, leaving the holes on
    // the overlap. On a double-breasted coat the reverse tie is internal.
    if (unbuttoned && panel === front) {
      const match = fastening.pairs.find(([a,b]) =>
        Math.hypot(rest[2*a]! - x, rest[2*a+1]! - y) < 1e-4 && Math.abs(rest[2*b]!) <= Math.abs(x) + 1e-4);
      if (match) {
        panel = mirror;
        x = rest[2*match[1]]!;
        y = rest[2*match[1]+1]!;
      }
    }
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i]!, b = faces[i + 1]!, c = faces[i + 2]!;
      if (m.panelOf[a] !== panel) continue;
      const dx = (v: number) => rest[2 * v]! - rest[2 * a]!;
      const dy = (v: number) => rest[2 * v + 1]! - rest[2 * a + 1]!;
      const det = dx(b) * dy(c) - dy(b) * dx(c);
      if (!det) continue;
      const u = ((x - rest[2 * a]!) * dy(c) - (y - rest[2 * a + 1]!) * dx(c)) / det;
      const v = ((y - rest[2 * a + 1]!) * dx(b) - (x - rest[2 * a]!) * dy(b)) / det;
      if (Math.min(u, v, 1 - u - v) >= -1e-6) return [{ a, b, c, u, v, panel, x, y }];
    }
    return [];
  });
  const radius = g.key === 'muller-basic-shirt' ? 0.6 / CM_PER_IN : g.key.includes('waistcoat') ? 0.27 : g.key.includes('overcoat') ? 0.5 : BUTTON_DIAMETER / 2;
  // The solver leaves only a cloth thickness between fronts. Give the
  // undone button the depth of the underlap so the outer front can cover
  // any part of it. Clip the patch to a circle in the button shader.
  const patches = new Map<typeof anchors[number], number[]>();
  for (const loose of anchors) {
    // The high DB show button stays proud of its own chest even when
    // the working buttons below it need to slip under the overlap.
    if (loose.panel !== mirror || !holes?.some((y, i) => i % 2 === 1 && Math.abs(y - loose.y) < 1e-4)) continue;
    const patch: number[] = [];
    patches.set(loose, patch);
    for (let i = 0; i < faces.length; i += 3) {
      if (m.panelOf[faces[i]!] !== mirror) continue;
      const tri = [faces[i]!, faces[i + 1]!, faces[i + 2]!];
      const outside = (axis: number, centre: number) =>
        tri.every((v) => rest[2 * v + axis]! < centre - radius) ||
        tri.every((v) => rest[2 * v + axis]! > centre + radius);
      if (!outside(0, loose.x) && !outside(1, loose.y)) patch.push(...tri);
    }
  }
  let geometry: Pick<Surface, 'flat' | 'faces' | 'colours'> | undefined;
  return {
    piece: fastening.a,
    count: anchors.filter(a => a.panel === front || a.panel === mirror).length,
    // Pattern coordinates stay fixed as the cloth deforms. Exclude the
    // underlap and all other panels sharing this area of the draft.
    buttonholes(source: readonly number[], size: number) {
      if (!holes?.length) return;
      const pattern = new Float32Array(3 * size);
      source.forEach((v, i) => {
        if (m.panelOf[v] === front) pattern.set([rest[2 * v]!, rest[2 * v + 1]!, 1], 3 * i);
      });
      return { pattern, centres: Float32Array.from(holes) };
    },
    surface(p: Float32Array): Surface {
      const positions: number[] = [], flat: number[] = [], indices: number[] = [];
      const segments = 24;
      const normals = vertexNormals(p, faces);
      for (const anchor of anchors) {
        const { a, b, c, u, v } = anchor;
        const delta = (i: number): Vec => [p[3 * i]! - p[3 * a]!, p[3 * i + 1]! - p[3 * a + 1]!, p[3 * i + 2]! - p[3 * a + 2]!];
        const ab = delta(b), ac = delta(c);
        // A stitch can pucker the triangle it lands on. Average the
        // neighbouring normals to keep the button resting across the fold.
        const normal = (k: number) => (1 - u - v) * normals[3 * a + k]! + u * normals[3 * b + k]! + v * normals[3 * c + k]!;
        const n = unit([normal(0), normal(1), normal(2)]);
        if (anchor.panel === front || anchor.panel === mirror) {
          if (n[2] < 0) n.forEach((d, k) => { n[k] = -d; });
        } else if (n[0] * p[3 * a]! < 0) n.forEach((d, k) => { n[k] = -d; });
        const patch = patches.get(anchor);
        if (patch) {
          for (const vertex of patch) {
            if (!geometry) indices.push(positions.length / 3);
            for (let k = 0; k < 3; k++) positions.push(p[3 * vertex + k]! + 0.003 * n[k]!);
            if (!geometry) flat.push((rest[2 * vertex]! - anchor.x) / radius, (rest[2 * vertex + 1]! - anchor.y) / radius);
          }
          continue;
        }
        const right = unit(cross([0, 1, 0], n)), up = cross(n, right);
        // Turned rim and a gently domed centre. Flat coordinates are
        // local radii, shared by the satin highlight and the four holes.
        const profile = [[0.8, -0.04], [1, 0.15], [0.97, 0.33], [0.81, 0.4], [0.65, 0.38], [0, 0.45]] as const;
        const buttonRadius = anchor.panel === front || anchor.panel === mirror ? radius : 0.27;
        profile.forEach(([r, h], j) => {
          const first = positions.length / 3;
          for (let i = 0; i < segments; i++) {
            const phi = 2 * Math.PI * i / segments;
            const x = r * Math.cos(phi), y = r * Math.sin(phi);
            for (let k = 0; k < 3; k++) {
              const centre = p[3 * a + k]! + u * ab[k]! + v * ac[k]!;
              positions.push(centre + buttonRadius * (x * right[k]! + y * up[k]! + (h + 0.07) * n[k]!));
            }
            if (!geometry) flat.push(x, y);
            const s = first + i, t = first + (i + 1) % segments;
            if (!geometry && j) indices.push(s - segments, t - segments, s, s, t - segments, t);
          }
        });
      }
      geometry ??= { flat: Float32Array.from(flat), faces: Uint32Array.from(indices), colours: new Float32Array(positions.length) };
      return { positions: Float32Array.from(positions), ...geometry };
    },
  };
}
