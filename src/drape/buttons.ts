import { CATCH } from './buttonFly';
import { shoulderStrap } from './greatcoatBackDetails';
import { greatcoatBelt, isRafGreatcoat } from '../draft/cpg/uniforms/backPleat';
import { unmirrored } from '../draft/sewingPlan';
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
  corded: { name: 'Corded knot', colour: '#20222a', button: 'corded' },
} as const;
export type ButtonChoice = keyof typeof BUTTONS | 'auto' | 'none';

/** The magyaros zakó fastens with round knots in the cord of its frogs. */
const ZAKO = 'szaboszaklap-magyaros-zako';

const bodyCoat = (key: string) => /^cpg-(corpulent-)?(morning|dress)-coat$/.test(key) || key === 'mtoc-evening-dress-coat';

export function defaultButtons(key: string, fabric: string): keyof typeof BUTTONS {
  if (key === 'muller-basic-shirt') return 'ivory';
  if (key === ZAKO) return 'corded';
  if (key === 'mtoc2-no1-dress-jacket' || key === 'cpg-army-no1-jacket' || key === 'cpg-naval-reefer-jacket' || key === 'cpg-army-greatcoat'
    || key === 'cpg-raf-service-jacket' || isRafGreatcoat(key)) return 'brass';
  if (bodyCoat(key) || key === 'cpg-clerical-frock-coat' || key.includes('dinner-jacket') || fabric === 'dinner') return 'covered';
  if (key.includes('blazer') || key === 'cpg-hunt-tail-coat' || key === 'cpg-hunt-frock-coat') return 'brass';
  return fabric === 'flannel' || fabric === 'camel' ? 'brown' : 'black';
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
 * the moving front. Boolean true opens the draft, false keeps the original
 * fastenings. A saved bit per pair overrides these defaults (1 = closed),
 * with a single bit applying to the entire front. */
export function frontButtons(g: DrapeGarment, m: DrapeMesh, state: boolean | string = false, includeSleeves = true) {
  const fly = m.seams.find(s => s.join === 'fastening' && s.b === CATCH);
  const fastening = fly ?? m.seams.find((s) => s.join === 'fastening' && s.a !== 'collar');
  if ((!fly && g.family !== 'torso') || (!fastening && !g.buttonMarks?.length)) return;
  const piece = fastening?.a ?? 'forepart';
  const front = m.panels.indexOf(piece), mirror = m.panels.indexOf(fastening?.b ?? piece + ' mirrored');
  const scale = g.plan.units === 'cm' ? 1 / CM_PER_IN : 1;
  const { rest, faces } = m;
  // Keep the authored tie order for saved states. A normally loose lower
  // button has a mark but no mesh tie, so use the closest cloth vertices
  // for its optional constraint and retain the exact marks for rendering.
  const pairs = fly ? [...fly.pairs] : m.seams.filter(s => s.join === 'fastening').flatMap(s => s.pairs);
  const original = pairs.length;
  const nearest = (panel: number, x: number, y: number) => {
    let best = -1, distance = 0.75;
    m.panelOf.forEach((id, v) => {
      if (id !== panel) return;
      const d = Math.hypot(rest[2*v]! - x, rest[2*v+1]! - y);
      if (d < distance) { best = v; distance = d; }
    });
    return best;
  };
  const holes: number[] = [], holePairs: number[] = [];
  const marks = g.buttonMarks?.map(({ x, y, mirrored, buttonhole }) =>
    ({ x: x * scale, y: y * scale, mirrored, buttonhole }))
    ?? (fastening?.pairs ?? []).map(([v]) => ({ x: rest[2*v]!, y: rest[2*v+1]!, mirrored: false, buttonhole: true }));
  const working = marks.map(({ x, y, mirrored, buttonhole }) => {
    if (fly) return fly.pairs.findIndex(([v]) => rest[2*v] === x && rest[2*v+1] === y);
    if (!fastening || (mirrored && !buttonhole)) return -1;
    // The reverse tie on a double-breasted front is internal.
    let id = pairs.findIndex(([a,b]) => m.panelOf[a] === front &&
      Math.hypot(rest[2*a]! - x, rest[2*a+1]! - y) < 1e-4 && Math.abs(rest[2*b]!) <= Math.abs(x) + 1e-4);
    if (id < 0 && mirrored && buttonhole) {
      const a = nearest(front, x, y), b = nearest(mirror, -x, y);
      if (a >= 0 && b >= 0) id = pairs.push([a,b]) - 1;
    }
    if (id >= 0 || buttonhole) {
      holes.push(x, y);
      holePairs.push(id);
    }
    return id;
  });
  const closed = pairs.map((_, i) => {
    if (typeof state === 'boolean') return !state && i < original;
    const bit = state.length === 1 ? state : state[i];
    return bit === undefined ? i < original : bit === '1';
  });
  // The jigger is the reverse of a working tie across the same row.
  // Keep its saved slot, but operate both ends from the visible button.
  // Multi-row overcoats can undo one row while keeping the inside tied.
  const reflected = (a: number, b: number) => m.panelOf[a] === front && m.panelOf[b] === mirror &&
    Math.hypot(rest[2*a]! + rest[2*b]!, rest[2*a+1]! - rest[2*b+1]!) < 1e-4;
  const jigger = original - 1;
  const linked = original === 2 || g.key === 'cpg-hunt-tail-coat' || g.key === 'cpg-naval-reefer-jacket'
    ? pairs.findIndex(([a, b], i) => working.includes(i) && !working.includes(jigger) &&
        reflected(a, pairs[jigger]![1]) && reflected(pairs[jigger]![0], b))
    : -1;
  if (linked >= 0) closed[jigger] = closed[linked]!;
  const buttons = marks.map(({ x, y, mirrored }, index) => {
    const id = working[index]!;
    if (id < 0) return [mirrored ? mirror : front, mirrored ? -x : x, y] as const;
    if (!fly && closed[id]) return [front, x, y] as const;
    if (id >= original) return [mirror, -x, y] as const;
    const b = pairs[id]![1];
    return [mirror, rest[2*b]!, rest[2*b+1]!] as const;
  });
  // Estimate the back buttons just inside the head of each tail seam.
  const backMarks: (readonly [number, number, number])[] = [];
  if (bodyCoat(g.key) || g.key === 'cpg-hunt-tail-coat') for (const suffix of ['', ' mirrored']) {
    const seam = m.seams.find(s => s.a === 'back' + suffix && s.b === 'skirt' + suffix);
    const v = seam?.pairs[0]?.[0];
    if (v !== undefined) backMarks.push([m.panelOf[v]!, rest[2*v]! + (suffix ? 0.25 : -0.25), rest[2*v+1]!]);
  }
  // The magazine's back view draws one at the head of each vent, where the blade seam ends.
  if (g.key === ZAKO) for (const suffix of ['', ' mirrored']) {
    const v = m.seams.find(s => s.a === 'back' && s.b === 'sidebody' + suffix)!.pairs.at(-1)![0];
    backMarks.push([m.panelOf[v]!, rest[2*v]! + (suffix ? 0.08 : -0.08), rest[2*v+1]!]);
  }
  const belt = greatcoatBelt(g.key);
  if (belt) {
    for (const hand of [1, -1]) {
      const panel = m.panels.indexOf(hand === 1 ? 'back' : 'back mirrored');
      backMarks.push([panel, hand * belt.button, g.waist!]);
    }
  }
  const pocket = g.pockets?.patrol?.button;
  const pocketMarks: (readonly [number, number, number])[] = pocket
    ? [[front, pocket.x, pocket.y], [mirror, -pocket.x, pocket.y]] : [];
  for (const { x, y } of g.pockets?.flapButtons ?? []) pocketMarks.push([front, x, y], [mirror, -x, y]);
  if (g.key === 'cpg-army-greatcoat') for (const side of [1, -1]) {
    const strap = shoulderStrap(m, side);
    if (strap) pocketMarks.push([strap.panel, side * strap.button.x, strap.button.y]);
  }
  const sleeveMarks: (readonly [number, number, number])[] = [];
  // The panel jacket, No. 1 Dress and the magyaros zakó have buttonless cuffs.
  const cuffButtons = g.key === 'cpg-army-greatcoat' || g.key === 'cpg-raf-service-jacket' || g.key === 'mtoc2-sb-panel-jacket' || g.key === 'mtoc2-no1-dress-jacket' || g.key === 'cpg-army-no1-jacket' || g.key === ZAKO
    ? 0 : g.key === 'cpg-hunt-tail-coat' ? 2 : 4;
  if (g.canvas && cuffButtons && includeSleeves) for (const label of ['topsleeve', 'topsleeve mirrored']) {
    const panel = m.panels.indexOf(label);
    if (panel < 0) continue;
    const vertices = Array.from(m.panelOf.keys()).filter(v => m.panelOf[v] === panel);
    // Place the row just inside the hindarm seam, following its lower end.
    const seam = m.seams.find(s => /hindarm/i.test(s.join) && (s.a === label || s.b === label));
    const edge = seam?.pairs.map(pair => pair[seam.a === label ? 0 : 1]!) ?? [];
    // Measure from the hindarm end of the cuff. On a sloping cuff
    // the lowest vertex can be well below the cloth at the button row.
    const bottom = Math.min(...edge.map(v => rest[2 * v + 1]!));
    for (let i = 0; i < cuffButtons; i++) {
      const y = bottom + 0.8 + i * 0.65;
      const near = edge.reduce<number | undefined>((best, v) => best === undefined || Math.abs(rest[2*v+1]! - y) < Math.abs(rest[2*best+1]! - y) ? v : best, undefined);
      const row = vertices.filter(v => Math.abs(rest[2*v+1]! - y) < 1);
      if (near === undefined || !row.length) continue;
      const centre = row.reduce((sum, v) => sum + rest[2*v]!, 0) / row.length;
      sleeveMarks.push([panel, rest[2*near]! * 0.8 + centre * 0.2, y]);
    }
  }
  const anchors = [...buttons, ...backMarks, ...pocketMarks, ...sleeveMarks].flatMap(([panel, x, y], index) => {
    if (g.buttonMarks?.[index]?.holeOnly) return [];
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i]!, b = faces[i + 1]!, c = faces[i + 2]!;
      if (m.panelOf[a] !== panel) continue;
      const dx = (v: number) => rest[2 * v]! - rest[2 * a]!;
      const dy = (v: number) => rest[2 * v + 1]! - rest[2 * a + 1]!;
      const det = dx(b) * dy(c) - dy(b) * dx(c);
      if (!det) continue;
      const u = ((x - rest[2 * a]!) * dy(c) - (y - rest[2 * a + 1]!) * dx(c)) / det;
      const v = ((y - rest[2 * a + 1]!) * dx(b) - (x - rest[2 * a]!) * dy(b)) / det;
      if (Math.min(u, v, 1 - u - v) >= -1e-6) return [{ a, b, c, u, v, panel, x, y, closure: index < marks.length, pair: working[index] ?? -1 }];
    }
    return [];
  });
  const radius = fly ? .25 : g.key === ZAKO ? 0.7 / CM_PER_IN : g.key === 'muller-basic-shirt' ? 0.6 / CM_PER_IN
    : g.key.includes('waistcoat') ? 0.27 : (g.frontButtonDiameter ?? BUTTON_DIAMETER) / 2;
  const slitLength = g.frontButtonDiameter ? g.frontButtonDiameter + 0.125 : 0.82;
  // The solver leaves only a cloth thickness between fronts. Give the
  // undone button the depth of the underlap so the outer front can cover
  // any part of it. Clip the patch to a circle in the button shader.
  const patches = new Map<typeof anchors[number], number[]>();
  for (const loose of anchors) {
    // The high DB show button stays proud of its own chest even when
    // the working buttons below it need to slip under the overlap.
    if (!loose.closure || loose.panel !== mirror || loose.pair < 0) continue;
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
  const starts: { vertex: number; pair: number }[] = [];
  let visibility = '';
  let geometry: Pick<Surface, 'flat' | 'faces' | 'colours'> | undefined;
  return {
    piece,
    closed,
    toggle(id: number) {
      const next = [...closed];
      next[id] = !closed[id];
      if (linked >= 0 && id === linked) next[jigger] = next[id]!;
      return next.map(Number).join('');
    },
    ties: [...pairs.filter((_, i) => closed[i]), ...(fly ? m.seams
      .filter(s => s.join === 'fastening' && s !== fly).flatMap(s => s.pairs) : [])],
    buttonAt(vertex: number) {
      for (let i = starts.length - 1; i >= 0; i--) {
        if (starts[i]!.vertex <= vertex) return starts[i]!.pair;
      }
      return -1;
    },
    holeAt(x: number, y: number) {
      return holePairs.find((id, i) => {
        const dx = x - holes[2*i]!;
        return id >= 0 && Math.hypot(dx - Math.max(-slitLength, Math.min(0, dx)), y - holes[2*i+1]!) <= 0.2;
      }) ?? -1;
    },
    count: anchors.filter(a => a.closure).length,
    // Pattern coordinates stay fixed as the cloth deforms. Exclude the
    // underlap and all other panels sharing this area of the draft.
    buttonholes(source: readonly number[], size: number) {
      // A frog's loop does the work of a buttonhole.
      if (!holes.length || g.key === ZAKO) return;
      const pattern = new Float32Array(3 * size);
      source.forEach((v, i) => {
        if (m.panelOf[v] === front) pattern.set([rest[2 * v]!, rest[2 * v + 1]!, 1], 3 * i);
      });
      return { pattern, centres: Float32Array.from(holes), slitLength };
    },
    surface(p: Float32Array, hidden?: ReadonlySet<string>): Surface {
      const visible = hidden?.size ? anchors.filter(a => !hidden.has(unmirrored(m.panels[a.panel]!))) : anchors;
      const key = visible.map(a => a.panel).join(',');
      if (visibility !== key) {
        starts.length = 0;
        geometry = undefined;
        visibility = key;
      }
      const positions: number[] = [], flat: number[] = [], indices: number[] = [];
      const segments = 24;
      const normals = vertexNormals(p, faces);
      for (const anchor of visible) {
        if (!geometry) starts.push({ vertex: positions.length / 3, pair: anchor.pair });
        const { a, b, c, u, v } = anchor;
        const delta = (i: number): Vec => [p[3 * i]! - p[3 * a]!, p[3 * i + 1]! - p[3 * a + 1]!, p[3 * i + 2]! - p[3 * a + 2]!];
        const ab = delta(b), ac = delta(c);
        // A stitch can pucker the triangle it lands on. Average the
        // neighbouring normals to keep the button resting across the fold.
        const normal = (k: number) => (1 - u - v) * normals[3 * a + k]! + u * normals[3 * b + k]! + v * normals[3 * c + k]!;
        const n = unit([normal(0), normal(1), normal(2)]);
        const strap = g.key === 'cpg-army-greatcoat' && !anchor.closure && m.panels[anchor.panel]!.startsWith('forepart');
        if (strap) {
          if (n[1] < 0) n.forEach((d, k) => { n[k] = -d; });
        } else if (anchor.panel === front || anchor.panel === mirror) {
          if (n[2] < 0) n.forEach((d, k) => { n[k] = -d; });
        } else if (m.panels[anchor.panel]!.startsWith('back')) {
          if (n[2] > 0) n.forEach((d, k) => { n[k] = -d; });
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
        const right = unit(cross(strap ? [0, 0, 1] : [0, 1, 0], n)), up = cross(n, right);
        // Turned rim and a gently domed centre. Flat coordinates are
        // local radii, shared by the satin highlight and the four holes.
        const profile = g.key === ZAKO ? [[0.6, -0.05], [0.88, 0.2], [1, 0.5], [0.9, 0.8], [0.66, 1.02], [0.36, 1.14], [0, 1.18]] as const
          : [[0.8, -0.04], [1, 0.15], [0.97, 0.33], [0.81, 0.4], [0.65, 0.38], [0, 0.45]] as const;
        const buttonRadius = strap ? 0.35 : m.panels[anchor.panel]!.includes('sleeve') ? 0.27 : radius;
        profile.forEach(([r, h], j) => {
          const first = positions.length / 3;
          for (let i = 0; i < segments; i++) {
            const phi = 2 * Math.PI * i / segments;
            const x = r * Math.cos(phi), y = r * Math.sin(phi);
            for (let k = 0; k < 3; k++) {
              const centre = p[3 * a + k]! + u * ab[k]! + v * ac[k]!;
              positions.push(centre + (strap ? 0.13 * n[k]! : belt && m.panels[anchor.panel]!.startsWith('back') ? 0.18 * n[k]! : 0)
                + buttonRadius * (x * right[k]! + y * up[k]! + (h + 0.07) * n[k]!));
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
