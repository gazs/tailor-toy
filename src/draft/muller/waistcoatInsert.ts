import { edgePlan } from './waistcoatEdgeCut';
import { isHem } from './waistcoatEdges';
import { evalCubic } from '../../geom/bezier';
import { dist, lerp } from '../../geom/vec';
import type { Point } from '../../geom/types';
import type { SewingPlan, SewnSeam } from '../sewingPlan';
import { hemNotches, dartProblem, releasedHem, type AddedDart } from './waistcoatNotch';
export { addedDart, dartProblem, hemRuns, notchedFront, releaseOriginalFront, type AddedDart } from './waistcoatNotch';
import { transferPlan } from './waistcoatTransfer';
import { originalFit, addedDarts, frontAlteration, type WaistcoatBlock, type WaistcoatFit } from './waistcoatAlteration';

/** Resample just the chosen free edge. The mirrored panel walks the same
 * outline indices, so the same index map repairs all existing stitch pairs. */
export function addDartToPlan(plan: SewingPlan, block: WaistcoatBlock, dart: AddedDart): SewingPlan {
  return waistcoatPlan(plan, block, { ...originalFit, extra: dart });
}

function insertNotch(plan: SewingPlan, block: WaistcoatBlock, notch: ReturnType<typeof hemNotches>[number], prior: readonly AddedDart[]): SewingPlan {
  const problem = dartProblem(block, notch.dart, prior);
  if (problem) throw new Error(problem);
  const { start, end, a, tip, b } = notch;
  const original = plan.panels.find(p => p.label === 'front')!;
  const lo = original.points.findIndex(p => dist(p, start) < 1e-6);
  const hi = original.points.findIndex(p => dist(p, end) < 1e-6);
  if (lo < 0 || hi <= lo) throw new Error('Cannot locate the free hem in the sewing plan');
  const points = original.points.slice(0, lo + 1);
  function sample(p: Point, q: Point, n = Math.ceil(dist(p, q) / .635)) {
    for (let i = 1; i <= n; i++) points.push(lerp(p, q, i / n));
    return points.length - 1;
  }
  const from = sample(start, a);
  const length = dist(a, tip);
  // Leave a full stitch interval between the last stitch and the shared apex.
  const count = 3 * Math.ceil(length / 1.905);
  const apex = sample(a, tip, count);
  const to = sample(tip, b, count);
  sample(b, end);
  points.push(...original.points.slice(hi + 1));
  const delta = points.length - original.points.length;
  const remap = (i: number) => i >= hi ? i + delta : i;
  const front = (label: string) => label === 'front' || label === 'front mirrored';
  const seams: SewnSeam[] = plan.seams.map(s => ({
    ...s, pairs: s.pairs.map(([u, v]) => [front(s.a) ? remap(u) : u, front(s.b) ? remap(v) : v] as const),
  }));
  const panels = plan.panels.map(panel => {
    if (!front(panel.label)) return panel;
    const pairs = Array.from({ length: count - 2 }, (_, k) => [from + k, to - k] as const);
    seams.push({ join: 'dart', a: panel.label, b: panel.label, pairs, lengthA: length, lengthB: length });
    const darts = panel.darts.map(d => ({ from: remap(d.from), to: remap(d.to),
      ...(d.apex !== undefined && { apex: remap(d.apex) }) }));
    const drafted = panel.drafted?.filter(p => p.index <= lo || p.index >= hi).map(p => ({ ...p, index: remap(p.index) }));
    return { ...panel, ...(drafted && { drafted }), points: panel.label === 'front' ? points : points.map(p => ({ x: -p.x, y: p.y })),
      darts: [...darts, { from, to, apex }] };
  });
  return { ...plan, panels, seams };
}

/** Start from the unedited plan each time. Remove the original dart before
 * inserting any additional one, so neither its stitches nor its apex can
 * be mistaken for the original. Both fronts have the same outline order. */
export function waistcoatPlan(plan: SewingPlan, block: WaistcoatBlock, fit: WaistcoatFit): SewingPlan {
  if (fit.extra?.transfer && !fit.released) return transferPlan(plan, block, fit.extra, frontAlteration(block, fit));
  if (fit.released) {
    const front = plan.panels.find(p => p.label === 'front')!;
    const curve = releasedHem(block);
    const dart = front.darts.find(d => dist(front.points[d.from]!, curve.p0) < 1e-6 &&
      dist(front.points[d.to]!, curve.p3) < 1e-6);
    if (!dart || front.darts.length !== 1) throw new Error('Expected the original waistcoat front');
    const { from, to } = dart;
    const n = Math.ceil(dist(curve.p0, curve.p3) / .635);
    const fill = Array.from({ length: n - 1 }, (_, i) => evalCubic(curve, (i + 1) / n));
    const isFront = (label: string) => label === 'front' || label === 'front mirrored';
    const remap = (i: number) => i >= to ? i - (to - from) + n : i;
    const panels = plan.panels.map(panel => {
      if (!isFront(panel.label)) return panel;
      const points = panel.points.slice();
      const bridge = panel.label === 'front' ? fill : fill.map(p => ({ x: -p.x, y: p.y }));
      points.splice(from + 1, to - from - 1, ...bridge);
      const drafted = panel.drafted?.filter(p => p.index <= from || p.index >= to)
        .map(p => ({ ...p, index: remap(p.index) }));
      return { ...panel, points, darts: [], ...(drafted && { drafted }) };
    });
    const seams = plan.seams.filter(s => !(isFront(s.a) && s.join === 'dart')).map(s => ({
      ...s, pairs: s.pairs.map(([a, b]) => [isFront(s.a) ? remap(a) : a, isFront(s.b) ? remap(b) : b] as const),
    }));
    plan = { ...plan, panels, seams };
  }
  const prior: AddedDart[] = [];
  for (const notch of hemNotches(block, addedDarts(fit))) {
    plan = insertNotch(plan, block, notch, prior);
    prior.push(notch.dart);
  }
  const darts = addedDarts(fit);
  for (const dart of darts) {
    if (isHem(dart.side)) continue;
    const error = dartProblem(block, dart, prior);
    if (error) throw new Error(error);
    prior.push(dart);
  }
  return edgePlan(plan, block, darts);
}
