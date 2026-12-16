import type { Path, Point, Segment } from '../../geom/types';
import { add, dist, lerp, scale, sub } from '../../geom/vec';
import type { SewingPlan, SewnSeam } from '../sewingPlan';
import type { WaistcoatBlock } from './waistcoatAlteration';
import { dartEdges, isHem, isSewn, mouthAt, type DartRun } from './waistcoatEdges';
import type { AddedDart } from './waistcoatNotch';

const zero = { x: 0, y: 0 };
type Mouth = ReturnType<typeof mouthAt> & { dart: AddedDart };

/** At a join, separate the two banks of each slash instead of trimming
 * away any of the stitched edge. Each span is translated rigidly, so every
 * stitch stays at the same distance along the closed seam. Centre multiple
 * spreads together and true each mouth about its own tip. */
export function edgeMouths(run: DartRun, darts: readonly AddedDart[]) {
  const cuts = darts.filter(d => d.side === run.side).sort((a,b) => a.fraction - b.fraction);
  const mouths: Mouth[] = cuts.map(dart => ({ ...mouthAt(run, dart), dart }));
  if (isSewn(run.side) && cuts.length > 1) {
    for (let pass = 0; pass < 12; pass++) {
      const gaps = mouths.map(m => sub(m.b, m.a));
      let offset = scale(gaps.reduce(add, zero), -.5);
      cuts.forEach((dart, i) => {
        const centre = add(run.at(dart.fraction), add(offset, scale(gaps[i]!, .5)));
        mouths[i] = { ...mouthAt(run, dart, centre), dart };
        offset = add(offset, gaps[i]!);
      });
    }
  }
  return mouths;
}

function offset(run: DartRun, m: Mouth, end: 'a' | 'b') {
  return sub(m[end], run.at(m.dart.fraction));
}

/** Emit a continuous walk, retaining the original sampling of each sewn
 * edge in the plan. Free curves are sampled more finely for the SVG. */
function edgeWalk(block: WaistcoatBlock, darts: readonly AddedDart[], original?: readonly Point[]) {
  const edges = { ...dartEdges(block) };
  const points: Point[] = [];
  const indices = new Map<number, number>();
  const notches: { from: number; apex: number; to: number; length: number }[] = [];
  const index = (point: Point) => {
    const i = original?.findIndex(p => dist(p, point) < 1e-6) ?? -1;
    if (original && i < 0) throw new Error('Cannot locate waistcoat edge in sewing plan');
    return i;
  };
  function push(p: Point) {
    if (!points.length || dist(points.at(-1)!, p) > 1e-7) points.push(p);
    return points.length - 1;
  }
  function notch(m: Mouth) {
    const from = push(m.a);
    const length = dist(m.a, m.tip);
    const count = original ? 3 * Math.ceil(length / 1.905) : 1;
    for (let i = 1; i < count; i++) push(lerp(m.a, m.tip, i / count));
    const apex = push(m.tip);
    for (let i = 1; i < count; i++) push(lerp(m.tip, m.b, i / count));
    const to = push(m.b);
    notches.push({ from, apex, to, length });
  }
  // On the sampled plan split the actual stitch interval. Interpolating
  // the analytic curve here can leave tiny extra edges at coincident stitches.
  if (original) {
    for (const key of ['shoulder', 'side'] as const) {
      const run = edges[key], lo = index(run.start), hi = index(run.end);
      edges[key] = { ...run, at(fraction) {
        const t = fraction * (hi - lo), i = Math.min(hi - lo - 1, Math.floor(t));
        return lerp(original[lo + i]!, original[lo + i + 1]!, t - i);
      } };
    }
  }
  const shoulder = edgeMouths(edges.shoulder, darts), side = edgeMouths(edges.side, darts);
  function sewn(run: DartRun, cuts: Mouth[]) {
    const lo = index(run.start), hi = index(run.end);
    const n = original ? hi - lo : run.points.length - 1;
    let delta = cuts.length ? offset(run, cuts[0]!, 'a') : zero;
    let j = 0;
    for (let k = 0; k <= n; k++) {
      const station = original ? k / n : run.stations[k]! / run.length;
      while (j < cuts.length && cuts[j]!.dart.fraction <= station) {
        const cut = cuts[j++]!;
        notch(cut);
        delta = offset(run, cut, 'b');
      }
      const p = original ? original[lo + k]! : run.points[k]!;
      indices.set(lo + k, push(add(p, delta)));
    }
  }
  function free(run: DartRun, start = zero, end = zero) {
    const cuts = edgeMouths(run, darts);
    const n = Math.ceil(run.length / (original ? .635 : .12));
    const margin = original ? .25 : .06;
    let i = 0;
    for (let k = 0; k <= n; k++) {
      const s = run.length * k / n;
      while (i < cuts.length && cuts[i]!.dart.fraction * run.length <= s) notch(cuts[i++]!);
      if (cuts.some(m => Math.abs(s - run.length * m.dart.fraction) < m.dart.intake / 20 + margin)) continue;
      const blend = (d: number) => Math.max(0, 1 - d / 6) ** 2;
      const delta = add(scale(start, blend(s)), scale(end, blend(run.length - s)));
      push(add(run.at(k / n), delta));
    }
  }
  sewn(edges.shoulder, shoulder);
  if (original && !shoulder.length && !side.length && !darts.some(d => d.side === 'armhole')) {
    for (let i = index(edges.armhole.start) + 1; i < index(edges.armhole.end); i++) indices.set(i, push(original[i]!));
  } else free(edges.armhole, shoulder.length ? offset(edges.shoulder, shoulder.at(-1)!, 'b') : zero,
    side.length ? offset(edges.side, side[0]!, 'a') : zero);
  sewn(edges.side, side);
  const upper = points.length;
  const hemStart = index(edges.side.end), hemEnd = index(edges.point.start);
  if (original) {
    // Blend the displaced side corner to the first hem dart, leaving its legs fixed.
    const first = original.findIndex((_, i) => i > hemStart && i <= hemEnd &&
      (dist(original[i]!, edges[0].end) < 1e-6 || darts.some(d => d.side === 0 && dist(original[i]!, mouthAt(edges[0], d).a) < 1e-6)));
    const delta = sub(points.at(-1)!, edges.side.end);
    for (let i = hemStart + 1; i <= hemEnd; i++) {
      const p = i < first ? add(original[i]!, scale(delta, (first - i) / (first - hemStart))) : original[i]!;
      indices.set(i, push(p));
    }
  }
  const lower = points.length;
  if (original && !changesOpening(darts)) {
    for (let i = hemEnd + 1; i < original.length; i++) indices.set(i, push(original[i]!));
    push(points[0]!);
  } else {
    free(edges.point);
    free(edges.front);
    free(edges.neckline, zero, shoulder.length ? offset(edges.shoulder, shoulder[0]!, 'a') : zero);
  }
  return { points, indices, notches, upper, lower };
}

function changesOpening(darts: readonly AddedDart[]) {
  return darts.some(d => d.side === 'shoulder' || d.side === 'neckline' || d.side === 'point' || d.side === 'front');
}

export function edgeFront(block: WaistcoatBlock, front: Path, darts: readonly AddedDart[]): Path {
  if (!darts.some(d => !isHem(d.side))) return front;
  const { points, upper, lower } = edgeWalk(block, darts);
  const edges = dartEdges(block);
  const lo = front.segments.findIndex(s => dist(s.to, edges.side.end) < 1e-6);
  const hi = front.segments.findIndex(s => dist(s.to, edges.point.start) < 1e-6);
  // Keep straight runs editable as single lines in the downloaded pattern.
  function lines(points: Point[]): Segment[] {
    const result = [points[0]!];
    for (let i = 1; i < points.length - 1; i++) {
      const p = result.at(-1)!, q = points[i]!, r = points[i + 1]!;
      if (dist(p, q) + dist(q, r) - dist(p, r) > 1e-10) result.push(q);
    }
    result.push(points.at(-1)!);
    return result.slice(1).map(to => ({ kind: 'line', to }));
  }
  const replaceUpper = darts.some(d => isSewn(d.side) || d.side === 'armhole');
  const replaceOpening = changesOpening(darts);
  return {
    start: points[0]!,
    segments: [
      ...(replaceUpper ? lines(points.slice(0, upper)) : front.segments.slice(0, lo + 1)),
      ...front.segments.slice(lo + 1, hi + 1),
      ...(replaceOpening ? lines(points.slice(lower)) : front.segments.slice(hi + 1)),
    ],
  };
}

export function edgePlan(plan: SewingPlan, block: WaistcoatBlock, darts: readonly AddedDart[]): SewingPlan {
  if (!darts.some(d => !isHem(d.side))) return plan;
  const front = plan.panels.find(p => p.label === 'front')!;
  const { points, indices, notches } = edgeWalk(block, darts, front.points);
  points.pop(); // The sewing ring closes implicitly.
  const isFront = (label: string) => label === 'front' || label === 'front mirrored';
  function remap(i: number) {
    const mapped = indices.get(i);
    if (mapped === undefined) throw new Error('Lost a waistcoat stitch');
    return mapped;
  }
  const seams: SewnSeam[] = plan.seams.map(s => ({
    ...s, pairs: s.pairs.map(([a,b]) => [isFront(s.a) ? remap(a) : a, isFront(s.b) ? remap(b) : b] as const),
  }));
  const panels = plan.panels.map(panel => {
    if (!isFront(panel.label)) return panel;
    const saved = panel.darts.map(d => ({ from: remap(d.from), to: remap(d.to),
      ...(d.apex !== undefined && { apex: remap(d.apex) }) }));
    for (const { from, to, apex, length } of notches) {
      const pairs = Array.from({ length: apex - from - 2 }, (_, k) => [from + k, to - k] as const);
      seams.push({ join: 'dart', a: panel.label, b: panel.label, pairs, lengthA: length, lengthB: length });
      saved.push({ from, to, apex });
    }
    const drafted = panel.drafted?.filter(d => indices.has(d.index)).map(d => ({ ...d, index: remap(d.index) }));
    return { ...panel, ...(drafted && { drafted }), darts: saved,
      points: panel.label === 'front' ? points : points.map(p => ({ x: -p.x, y: p.y })) };
  });
  return { ...plan, seams, panels };
}
