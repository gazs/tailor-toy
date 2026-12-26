/**
 * The magyaros zakó's cord work, laid on the cloth as round cord: the frogs down the front, and
 * a doubled cord over each back seam with a trefoil at its head. The front follows the
 * magazine's cover, by eye. The back's is after the braided coats of the trade: the magazine's
 * back view draws none.
 */

import type { Point } from '../geom/types';
import { unmirrored } from '../draft/sewingPlan';
import { CM_PER_IN } from '../units';
import { support } from './flaps';
import { vertexNormals, type Surface } from './glView';
import type { DrapeMesh } from './mesh';
import type { CoatPockets } from './pockets';

/** Centimetres: the cord's radius, and half the distance between two laid side by side. */
const RADIUS = 0.17, HALF = 0.2;
const STEP = 0.14, SIDES = 7;
const COLOUR = [0.075, 0.078, 0.095] as const;

/** A place on a motif: along the cord, across it, and how far it is lifted over other cord. */
type Mark = readonly [along: number, across: number, lift?: number];
interface Laid { readonly panel: number; readonly at: Point; readonly lift: number }

const straight = (a: Mark, b: Mark): Mark[] => {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP));
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
};

/** One loop of a trefoil, out from its centre and back. */
const petal = (centre: number, degrees: number, length: number): Mark[] => {
  const c = Math.cos(degrees * Math.PI / 180), s = Math.sin(degrees * Math.PI / 180);
  return Array.from({ length: 33 }, (_, i) => {
    const t = i / 32, along = length * Math.sin(Math.PI * t), across = 0.27 * length * Math.sin(2 * Math.PI * t);
    return [centre + along * c - across * s, along * s + across * c];
  });
};

/** Three turns of cord bound over the pair. */
const binding = (centre: number): Mark[][] => [-0.3, 0, 0.3].map((d) => Array.from({ length: 9 }, (_, i) => {
  const a = (Math.PI * i) / 8;
  return [centre + d, 0.46 * Math.cos(a), 0.34 * Math.sin(a)];
}));

/** A doubled cord from `from` to `to`, ending in a trefoil whose loops point as given. */
const cord = (from: number, to: number, loops: readonly (readonly [number, number])[]): Mark[][] => [
  [...straight([from, HALF], [to - 0.3, HALF]), ...loops.flatMap(([a, l]) => petal(to, a, l)), ...straight([to - 0.3, -HALF], [from, -HALF])],
  ...binding(to),
];

export function frogging(mesh: DrapeMesh, braid: NonNullable<CoatPockets['braid']>, hidden: ReadonlySet<string>) {
  const { rest, panels, panelOf } = mesh;
  const strokes: Laid[][] = [];
  const lay = (marks: readonly Mark[][], place: (along: number, across: number) => Omit<Laid, 'lift'>) => {
    for (const run of marks) strokes.push(run.map(([along, across, lift = 0]) => ({ ...place(along, across), lift })));
  };

  for (const [label, hand] of [['forepart', 1], ['forepart mirrored', -1]] as const) {
    const panel = panels.indexOf(label);
    for (const { at, reach } of braid) {
      const place = (along: number, across: number) => ({ panel, at: { x: hand * (at.x - along), y: at.y + across } });
      // The upper front carries the loop round the button. The under front's cord starts clear of its edge.
      const loop = 0.95, from = hand > 0 ? loop : 1.8;
      lay([...cord(from, reach, [[-15, 1.6], [-75, 2.3], [-135, 1.6]]), ...binding(3)], place);
      if (hand > 0) lay([Array.from({ length: 49 }, (_, i) => [loop * Math.cos((i * Math.PI) / 24), loop * Math.sin((i * Math.PI) / 24)])], place);
    }
  }

  for (const suffix of ['', ' mirrored']) {
    const seam = mesh.seams.find((s) => s.a === 'back' && s.b === 'sidebody' + suffix);
    if (!seam) continue;
    // Both edges of the seam from its foot at the vent up to the armhole, in cm.
    const sides = ([0, 1] as const).map((k) => {
      const points = seam.pairs.map((pair) => ({ x: rest[2 * pair[k]!]! * CM_PER_IN, y: rest[2 * pair[k]! + 1]! * CM_PER_IN })).reverse();
      const lengths = [0];
      for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1]! + Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y));
      const panel = panelOf[seam.pairs[0]![k]!]!;
      const own = Array.from(panelOf.keys()).filter((v) => panelOf[v] === panel);
      const middle = k === 0 ? 0 : own.reduce((sum, v) => sum + rest[2 * v]!, 0) / own.length * CM_PER_IN;
      const at = (s: number): Point => {
        const i = Math.max(1, Math.min(points.length - 1, lengths.findIndex((l) => l >= s)));
        const f = (s - lengths[i - 1]!) / (lengths[i]! - lengths[i - 1]!), a = points[i - 1]!, b = points[i]!;
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
      };
      return { panel, length: lengths.at(-1)!, at, frame(s: number) {
        const o = at(s), a = at(Math.max(0, s - 1)), b = at(Math.min(lengths.at(-1)!, s + 1)), d = Math.hypot(b.x - a.x, b.y - a.y);
        const up = { x: (b.x - a.x) / d, y: (b.y - a.y) / d }, side = Math.sign((middle - o.x) * up.y) || 1;
        return { o, up, into: { x: side * up.y, y: -side * up.x } };
      } };
    });
    const head = sides[0]!.length - 4.2;
    lay([...cord(0.4, head, [[62, 1.7], [0, 2.1], [-62, 1.7]]), ...binding(2.4)], (along, across) => {
      const side = sides[across >= 0 ? 0 : 1]!;
      // The trefoil keeps its shape: it is set out square to the seam at its centre.
      const s = Math.min(along, head - 0.3), { o, up, into } = side.frame(s * side.length / sides[0]!.length);
      return { panel: side.panel, at: { x: o.x + (along - s) * up.x + Math.abs(across) * into.x, y: o.y + (along - s) * up.y + Math.abs(across) * into.y } };
    });
  }

  const shown = strokes.filter((run) => run.every(({ panel }) => panel >= 0 && !hidden.has(unmirrored(panels[panel]!))));
  const points = shown.flat();
  if (!points.length) return;
  const anchors = new Array<NonNullable<ReturnType<typeof support>>[number]>(points.length);
  for (const panel of new Set(points.map((q) => q.panel))) {
    const coords = new Float32Array(3 * panelOf.length);
    panelOf.forEach((id, v) => { if (id === panel) coords.set([rest[2 * v]!, rest[2 * v + 1]!, 1], 3 * v); });
    const mine = points.flatMap((q, i) => (q.panel === panel ? [i] : []));
    const found = support(mesh, coords, 1, mine.map((i) => ({ x: points[i]!.at.x / CM_PER_IN, y: points[i]!.at.y / CM_PER_IN })));
    if (!found) return;
    mine.forEach((i, j) => { anchors[i] = found[j]!; });
  }

  const faces: number[] = [], colours: number[] = [], runs: (readonly [number, number])[] = [];
  let first = 0;
  for (const run of shown) {
    runs.push([first, first + run.length]);
    run.forEach((_, i) => {
      for (let k = 0; k < SIDES; k++) {
        // Two strands twisted together catch the light in turn.
        const light = 0.6 + 1.5 * Math.abs(Math.sin((Math.PI * k) / SIDES + i * 0.55)) ** 3;
        colours.push(...COLOUR.map((c) => c * light));
        if (!i) continue;
        const a = (first + i - 1) * SIDES + k, b = (first + i - 1) * SIDES + (k + 1) % SIDES;
        faces.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    });
    first += run.length;
  }
  const shape = { faces: Uint32Array.from(faces), colours: Float32Array.from(colours), gloss: new Float32Array(points.length * SIDES).fill(0.3) };

  return (P: Float32Array): Surface => {
    const N = vertexNormals(P, mesh.faces), count = points.length;
    const centre = new Float64Array(3 * count), normal = new Float64Array(3 * count);
    // The panels are wound either way, so each is turned to face away from the body.
    const outward = new Float64Array(panels.length);
    let depth = 0;
    for (let i = 2; i < 3 * panelOf.length; i += 3) depth += P[i]! / panelOf.length;
    anchors.forEach(({ a, b, c, u, v }, i) => {
      for (let k = 0; k < 3; k++) {
        centre[3 * i + k] = (1 - u - v) * P[3 * a + k]! + u * P[3 * b + k]! + v * P[3 * c + k]!;
        normal[3 * i + k] = (1 - u - v) * N[3 * a + k]! + u * N[3 * b + k]! + v * N[3 * c + k]!;
      }
      const l = Math.hypot(normal[3 * i]!, normal[3 * i + 1]!, normal[3 * i + 2]!) || 1;
      for (let k = 0; k < 3; k++) normal[3 * i + k]! /= l;
      outward[points[i]!.panel]! += normal[3 * i]! * centre[3 * i]! + normal[3 * i + 2]! * (centre[3 * i + 2]! - depth);
    });
    points.forEach(({ panel }, i) => { if (outward[panel]! < 0) for (let k = 0; k < 3; k++) normal[3 * i + k]! *= -1; });

    const positions = new Float32Array(3 * SIDES * count);
    const r = RADIUS / CM_PER_IN;
    for (const [from, to] of runs) for (let i = from; i < to; i++) {
      // A stiff cord bridges the mesh's facets and the ditch of a seam.
      const mean = (of: Float64Array, k: number, j: number) => {
        const reach = Math.min(3, j - from, to - 1 - j);
        let sum = 0;
        for (let q = j - reach; q <= j + reach; q++) sum += of[3 * q + k]!;
        return sum / (2 * reach + 1);
      };
      const at = (j: number) => [0, 1, 2].map((k) => mean(centre, k, j)) as [number, number, number];
      const o = at(i), a = at(Math.max(from, i - 1)), b = at(Math.min(to - 1, i + 1));
      const n = [0, 1, 2].map((k) => mean(normal, k, i));
      const t = b.map((x, k) => x - a[k]!);
      const w = [t[1]! * n[2]! - t[2]! * n[1]!, t[2]! * n[0]! - t[0]! * n[2]!, t[0]! * n[1]! - t[1]! * n[0]!];
      const l = Math.hypot(...w) || 1, h = Math.hypot(...n) || 1;
      const lift = points[i]!.lift / CM_PER_IN + 0.8 * r;
      for (let q = 0; q < SIDES; q++) {
        const phi = (2 * Math.PI * q) / SIDES, x = (r * Math.cos(phi)) / l, y = (lift + r * Math.sin(phi)) / h;
        for (let k = 0; k < 3; k++) positions[3 * (i * SIDES + q) + k] = o[k]! + x * w[k]! + y * n[k]!;
      }
    }
    return { positions, ...shape };
  };
}
