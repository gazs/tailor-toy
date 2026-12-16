import { flatten } from '../../geom/path';
import type { Path, Point, Segment } from '../../geom/types';
import { add, dist, lerp, normalize, scale, sub } from '../../geom/vec';
import { closestOnSegment, segmentIntersect } from '../../geom/intersect';
import type { SewingPlan, SewnSeam } from '../sewingPlan';
import type { WaistcoatBlock } from './waistcoatAlteration';
import { dartStations } from './waistcoatDart';
import { addedDart, type AddedDart } from './waistcoatNotch';

type Move = (p: Point) => Point;
const middle = (a: Point, b: Point) => lerp(a, b, .5);
const mirror = (p: Point) => ({ x: -p.x, y: p.y });

/** Work on the fitted front so a V correction is included in the intake.
 * Transfer widths separately at waist and hem. The receiving dart's two
 * legs run symmetrically about its axis, including the bend at the waist. */
export function transferGeometry(block: WaistcoatBlock, extra: AddedDart, move: Move) {
  const share = (extra.transfer ?? 0) / 100;
  const [left, right] = dartStations(block);
  const start = move(left.corner), end = move(right.corner);
  const a = move(left.mouth), b = move(right.mouth);
  const u = move(left.waist), v = move(right.waist);
  const old = [lerp(a, b, share / 2), lerp(u, v, share / 2), move(block.tip), lerp(v, u, share / 2), lerp(b, a, share / 2)] as const;
  const dart = addedDart(block, extra);
  const p = move(dart.a), q = move(dart.b), tip = move(dart.tip);
  const centre = middle(p, q);
  const t = (middle(u, v).y - tip.y) / (centre.y - tip.y);
  const waist = lerp(tip, centre, t);
  const normal = normalize({ x: centre.y - tip.y, y: tip.x - centre.x });
  const mouthHalf = scale(normal, (dist(p, q) + share * dist(a, b)) / 2);
  const waistHalf = scale(normal, (t * dist(p, q) + share * dist(u, v)) / 2);
  const added = [sub(centre, mouthHalf), sub(waist, waistHalf), tip, add(waist, waistHalf), add(centre, mouthHalf)] as const;
  const darts = share === 1 ? [added] : extra.side ? [old, added] : [added, old];
  const outline = [start, ...darts.flat(), end];
  function problem() {
    if (!(share >= 0 && share <= 1)) return 'Choose a transfer from 0 to 100%.';
    if (!share) return;
    if (!(t > 0 && t < 1) || waist.y - tip.y < 1.5)
      return 'Move the added tip at least 15 mm above the waist to transfer shaping.';
    let previous = start;
    for (const d of darts) {
      if (d[0].x <= previous.x || dist(d[0], previous) < .5) return 'Leave more space between the dart and its neighbour.';
      previous = d[4];
    }
    if (end.x <= previous.x || dist(end, previous) < .5) return 'Move the added dart farther from the hem corner.';
    // Check the widened legs against the unchanged sides of the front.
    const ring = flatten(block.front, .02);
    const lo = ring.findIndex(p => dist(p, left.corner) < 1e-6);
    const hi = ring.findIndex(p => dist(p, right.corner) < 1e-6);
    const outside = [...ring.slice(hi), ...ring.slice(0, lo + 1)].map(move);
    const buttons = block.buttons.map(move);
    for (let i = 1; i < outline.length; i++) {
      const l = outline[i - 1]!, r = outline[i]!;
      if (buttons.some(button => closestOnSegment(l, r, button).dist < 1.2)) return 'Keep the dart clear of the buttons.';
      if (i > 1 && i < outline.length - 1) {
        for (let j = 1; j < outside.length; j++)
          if (segmentIntersect(l, r, outside[j - 1]!, outside[j]!)) return 'Move the dart farther inside the front.';
      }
      for (let j = 1; j < i - 1; j++)
        if (segmentIntersect(l, r, outline[j - 1]!, outline[j]!)) return 'The dart legs cross. Move the added dart farther away.';
    }
  }
  return { start, end, darts, old, added, outline, problem: problem() };
}

type Transfer = ReturnType<typeof transferGeometry>;

export function transferFront(front: Path, cut: Transfer): Path {
  const segments = front.segments.slice();
  const lo = segments.findIndex(s => dist(s.to, cut.start) < 1e-6);
  const hi = segments.findIndex(s => dist(s.to, cut.end) < 1e-6);
  if (lo < 0 || hi <= lo) throw new Error('Cannot locate the fitted hem');
  segments.splice(lo + 1, hi - lo, ...cut.outline.slice(1).map((to): Segment => ({ kind: 'line', to })));
  return { ...front, segments };
}

/** Sample corresponding sections with equal stitch counts, pinning both
 * waist stations and the apex. Retain all joins outside the free hem. */
export function transferPlan(plan: SewingPlan, block: WaistcoatBlock, extra: AddedDart, move: Move): SewingPlan {
  const cut = transferGeometry(block, extra, move);
  if (cut.problem) throw new Error(cut.problem);
  const original = plan.panels.find(p => p.label === 'front')!;
  const [left, right] = dartStations(block);
  const lo = original.points.findIndex(p => dist(p, left.corner) < 1e-6);
  const hi = original.points.findIndex(p => dist(p, right.corner) < 1e-6);
  if (lo < 0 || hi <= lo) throw new Error('Cannot locate the front hem');
  const points = original.points.slice(0, lo + 1).map(move);
  function sample(end: Point, count: number) {
    const start = points.at(-1)!;
    for (let i = 1; i <= count; i++) points.push(lerp(start, end, i / count));
    return points.length - 1;
  }
  const hem = (end: Point) => sample(end, Math.ceil(dist(points.at(-1)!, end) / .635));
  const stitches = (a: number, b: number) => 3 * Math.ceil(Math.max(a, b) / 1.905);
  const runs = cut.darts.map(([a, u, tip, v, b]) => {
    const lower = stitches(dist(a, u), dist(b, v)), upper = stitches(dist(u, tip), dist(v, tip));
    const from = hem(a);
    sample(u, lower);
    const apex = sample(tip, upper);
    sample(v, upper);
    const to = sample(b, lower);
    const pairs = Array.from({ length: apex - from - 2 }, (_, k) => [from + k, to - k] as const);
    return { dart: { from, apex, to }, pairs, lengthA: dist(a, u) + dist(u, tip), lengthB: dist(b, v) + dist(v, tip) };
  });
  hem(cut.end);
  points.push(...original.points.slice(hi + 1).map(move));
  const isFront = (label: string) => label === 'front' || label === 'front mirrored';
  const remap = (i: number) => i >= hi ? i + points.length - original.points.length : i;
  const seams: SewnSeam[] = plan.seams.filter(s => !(isFront(s.a) && s.join === 'dart')).map(s => ({
    ...s, pairs: s.pairs.map(([a, b]) => [isFront(s.a) ? remap(a) : a, isFront(s.b) ? remap(b) : b] as const),
  }));
  const panels = plan.panels.map(panel => {
    if (!isFront(panel.label)) return panel;
    for (const { pairs, lengthA, lengthB } of runs)
      seams.push({ join: 'dart', a: panel.label, b: panel.label, pairs, lengthA, lengthB });
    const { drafted, ...base } = panel;
    return { ...base, points: panel.label === 'front' ? points : points.map(mirror), darts: runs.map(r => r.dart) };
  });
  const ties = plan.ties.map(tie => tie.a !== 'front' ? tie : { ...tie,
    at: tie.at.map(([p]) => { const at = move(p); return [at, mirror(at)] as const; }) });
  return { ...plan, panels, seams, ties };
}
