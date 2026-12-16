import { draftShirt, shirtExample } from '../draft/muller/shirt';
import { garmentSewingPlan, type PieceRun, type GarmentJoins } from '../draft/sewingPlan';
import type { SeamTuning } from '../draft/figures';
import type { AllowedRing } from '../draft/allowances';
import { splitCubic } from '../geom/bezier';
import type { PleatFold } from './mesh';
import { edgeLength, trimRun } from '../geom/arclen';
import { applyToPath, fromScale } from '../geom/mat';
import { reverseRun } from '../geom/path';
import type { Point } from '../geom/types';
import { HIS_FIGURE } from './body';

/** The book lays the back to the left of N. The draper wants that half on +x. */
export function shirtOnForm(t?: SeamTuning) {
  const { sheet, block } = draftShirt(shirtExample, t);
  const outlines = sheet.outlines;
  // The block stops at CF. Continue it to the stand's overlap so the buttons
  // sit on cloth. Treat the slit finishing as part of the closed sleeve.
  const front = outlines.front!;
  const hem = front.segments.at(-2)!.to;
  const lap = (p: Point) => ({ kind: 'line' as const, to: { x: p.x - 1.75, y: p.y } });
  outlines.front = {
    start: front.start,
    segments: [...front.segments.slice(0, -1), lap(hem), lap(front.start), { kind: 'line', to: front.start }],
  };
  const points = Object.fromEntries(sheet.points.map((p) => [p.id, p.at]));
  // The fold marks are on the back half of the curved hem. Both mouths
  // and the return must be actual vertices, including on the coarse mesh.
  function sleeveFolds(sign: number): PleatFold[] {
    const world = (p: Point) => ({ x: sign * p.x, y: -p.y });
    return sheet.folds.flatMap((q) => {
      if (q.kind !== 'pleat') return [];
      const under = world(points[q.from]!);
      const ridge = world(points[q.to]!);
      return [{ under, ridge, end: { x: ridge.x, y: ridge.y + q.depth }, depth: -q.depth, side: -1 }];
    });
  }
  const pleatFolds = { sleeve: sleeveFolds(-1), 'sleeve mirrored': sleeveFolds(1) };
  const rings: Record<string, AllowedRing> = {};
  for (const [name, outline] of Object.entries(outlines)) {
    if (name.startsWith('slit ')) continue;
    const world = applyToPath(fromScale(-1, -1), outline);
    const segments = [...world.segments];
    if (name === 'sleeve') {
      // Sample the whole stack at 5 mm, including the 15 mm between
      // pleats. Otherwise rounding to two stitches merges their returns.
      const splitHem = (index: number, cuts: number[]) => {
        const edge = segments[index]!;
        if (edge.kind !== 'cubic') throw new Error('Expected a curved sleeve hem');
        let arc = { p0: segments[index - 1]!.to, c1: edge.c1, c2: edge.c2, p3: edge.to };
        const parts = [];
        for (const x of cuts) {
          // Both hem spans have linear x in the Bézier parameter.
          const [first, rest] = splitCubic(arc, (x - arc.p0.x) / (arc.p3.x - arc.p0.x));
          parts.push({ kind: 'cubic' as const, c1: first.c1, c2: first.c2, to: first.p3 });
          arc = rest;
        }
        segments.splice(index, 1, ...parts, { kind: 'cubic', c1: arc.c1, c2: arc.c2, to: arc.p3 });
      };
      const centre = segments[6]!.to.x;
      const far = Math.min(...pleatFolds.sleeve.map((q) => q.ridge.x));
      const cuts = [];
      for (let x = far - 1; x < centre; x += 0.5) cuts.push(x);
      splitHem(7, [centre + 0.5, centre + 1]);
      splitHem(6, cuts);
    }
    if (name === 'cuff') {
      // The two 2 cm intakes leave 1.5 cm between ridge stitches.
      // Match the whole folded region at its sewn width, easing the
      // open stretches on either side into the cuff.
      const end = segments[0]!.to;
      const centre = (world.start.x + end.x) / 2 - 2;
      const steps = Array.from({ length: 8 }, (_, i) => ({
        kind: 'line' as const,
        to: { x: centre + 1 - 0.5 * i, y: end.y },
      }));
      segments.unshift(...steps);
    }
    rings[name] = { start: world.start, stretches: segments.map((segment) => ({ by: 0, segments: [segment] })) };
  }

  // Walk in the direction the cutter drew each outline, before winding normalisation.
  function edge(piece: string, first: number, count = 1, reverse = false): PieceRun {
    const p = outlines[piece]!;
    const start = first === 0 ? p.start : p.segments[first - 1]!.to;
    const path = applyToPath(fromScale(-1, 1), { start, segments: p.segments.slice(first, first + count) });
    return { piece, run: reverse ? reverseRun(path) : path };
  }
  const split = ({ piece, run }: PieceRun, fraction: number): [PieceRun, PieceRun] => {
    const len = edgeLength(run);
    const part = (a: number, b: number) => ({ piece, run: trimRun(run.start, run.segments, a, b), within: 0.4 });
    return [part(0, len * (1 - fraction)), part(len * fraction, 0)];
  };
  const length = (s: PieceRun) => edgeLength(s.run);
  const backNeck = edge('yoke', 0, 2);
  const frontNeck = edge('front', 0, 2, true);
  const [backBand, frontBand] = split(edge('collar stand', 0, 2), length(backNeck) / block.neckline);
  const frontArm = edge('front', 3, 2, true);
  const yokeArm = edge('yoke', 3);
  const backArm = edge('back', 1, 2);
  const [frontCap, rest] = split(edge('sleeve', 0, 5), length(frontArm) / block.armhole);
  const [shoulderCap, backCap] = split(rest, length(yokeArm) / (length(yokeArm) + length(backArm)));
  const seams: GarmentJoins['seams'] = [
    { join: 'yoke', onto: edge('back', 0), moving: edge('yoke', 4, 1, true) },
    { join: 'shoulderSeam', onto: edge('yoke', 2, 1, true), moving: edge('front', 2, 1, true) },
    { join: 'sideSeam', construction: { kind: 'flatFelled' }, onto: edge('back', 3, 2), moving: edge('front', 5, 2) },
    { join: 'armhole', onto: frontArm, moving: frontCap },
    { join: 'armhole', onto: yokeArm, moving: shoulderCap },
    { join: 'armhole', onto: backArm, moving: backCap },
    { join: 'forearmSeam', construction: { kind: 'flatFelled' }, onto: edge('sleeve', 5), moving: edge('sleeve', 8, 1, true) },
    { join: 'wrist', onto: edge('sleeve', 6, 2, true), moving: edge('cuff', 0) },
    { join: 'cuff', onto: edge('cuff', 1), moving: edge('cuff', 5, 1, true) },
    { join: 'collar', onto: backNeck, moving: backBand },
    { join: 'collar', onto: frontNeck, moving: frontBand },
    { join: 'collar', onto: edge('front', 11), moving: edge('collar stand', 2, 1, true) },
    { join: 'collarStand', onto: edge('collar stand', 4), moving: edge('collar', 3, 1, true) },
  ];
  const button = points.standButton!;
  const plan = garmentSewingPlan(
    rings,
    {
      seams,
      mirrors: [edge('back', 7), edge('yoke', 5), edge('collar stand', 5), edge('collar', 2)].map((edge) => ({
        join: 'centreBackSeam',
        construction: { kind: edge.piece === 'back' ? 'pressedOpen' : 'shaped' },
        edge,
      })),
      ties: [
        { piece: 'front', at: Array.from({ length: 7 }, (_, i) => ({ x: block.width, y: front.start.y - 3 - 9 * i })) },
        { piece: 'collar stand', at: [{ x: -button.x, y: button.y }] },
      ],
    },
    'cm',
  );
  // Walk from front to back. Each 2 cm intake goes 1 cm back along
  // the cuff and forward again, so both mouths share a cuff stitch.
  const stitched = plan.seams.map((seam) => {
    if (seam.join !== 'wrist') return seam;
    const sleeve = plan.panels.find((p) => p.label === seam.a)!;
    const from = seam.pairs[0]![0],
      to = seam.pairs.at(-1)![0];
    const x = (v: number) => Math.abs(sleeve.points[v]!.x);
    const along = (v: number) => {
      let d = x(v) - x(from);
      for (const { ridge, under } of pleatFolds.sleeve) {
        const width = Math.abs(ridge.x - under.x);
        d -= Math.min(width, Math.max(0, 2 * (x(v) - Math.abs(under.x))));
      }
      return d;
    };
    const first = seam.pairs[0]![1],
      last = seam.pairs.at(-1)![1];
    const cuff = plan.panels.find((p) => p.label === seam.b)!;
    const distance = (i: number) => Math.abs(cuff.points[i]!.x - cuff.points[first]!.x);
    const extra = distance(last) - along(to);
    const centre = along(to) / 2 + 2;
    const pairs = [];
    for (let v = from; ; v = (v + sleeve.points.length - 1) % sleeve.points.length) {
      const d = along(v);
      const ease =
        d < centre - 1 ? d / (centre - 1) : d > centre + 2.5 ? 1 + (d - centre - 2.5) / (along(to) - centre - 2.5) : 1;
      const target = d + (extra * ease) / 2;
      let at = first;
      while (at < last && distance(at) + distance(at + 1) < 2 * target) at++;
      pairs.push([v, at] as const);
      if (v === to) break;
    }
    return { ...seam, pairs };
  });
  return {
    plan: { ...plan, seams: stitched },
    pleatFolds,
    waist: -HIS_FIGURE.naturalWaist,
    fine: ['collar', 'collar stand', 'cuff'],
  };
}
