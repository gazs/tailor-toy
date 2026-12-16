import { edgeFront } from './waistcoatEdgeCut';
import { dartEdges, isHem, mouthAt, type DartEdge } from './waistcoatEdges';
import { closestOnSegment, segmentIntersect } from '../../geom/intersect';
import { flatten } from '../../geom/path';
import { distanceToPolygon, insidePolygon } from '../../geom/triangulate';
import { add, dist, dot, lerp, normalize, scale, sub } from '../../geom/vec';
import type { Path, Point, Segment } from '../../geom/types';
import type { WaistcoatBlock } from './waistcoatAlteration';
import { dartStations } from './waistcoatDart';

/** All stations are on the original net front. Intake is in mm per front. */
export interface AddedDart {
  side: DartEdge;
  fraction: number;
  /** Reference mouth position for Reset shift. */
  home?: number;
  tip: Point;
  intake: number;
  /** Percentage of the fitted original dart added on top of intake. */
  transfer?: number;
}

export function hemRuns(block: WaistcoatBlock) {
  const [left, right] = dartStations(block);
  return [{ start: left.corner, end: left.mouth }, { start: right.mouth, end: right.corner }] as const;
}

/** True the mouth perpendicular to the dart axis so both sewing lines are
 * the same length even when the tip is off centre. Blend back to the two
 * existing hem corners without changing the neighbouring seams. */
export function addedDart(block: WaistcoatBlock, dart: AddedDart) {
  return mouthAt(dartEdges(block)[dart.side], dart);
}

export function dartProblem(block: WaistcoatBlock, dart: AddedDart, neighbours: readonly AddedDart[] = []): string | undefined {
  const run = dartEdges(block)[dart.side];
  const { centre, a, b, tip } = addedDart(block, dart);
  if (!(dart.intake >= 6 && dart.intake <= 20)) return 'Choose an intake from 6 to 20 mm.';
  if (Math.min(dart.fraction, 1 - dart.fraction) * run.length < dart.intake / 20 + 1)
    return 'Move the mouth farther from the corner.';
  const axis = sub(centre, tip);
  const start = run.at(dart.fraction - .25 / run.length), end = run.at(dart.fraction + .25 / run.length);
  const normal = normalize({ x: start.y - end.y, y: end.x - start.x });
  if (dist(centre, tip) < 4 || dot(axis, normal) < .5 * dist(centre, tip))
    return 'Place the tip at least 40 mm into the front, pointing away from the edge.';
  for (const other of neighbours) {
    const q = addedDart(block, other);
    if (other.side === dart.side && dist(centre, q.centre) < (dart.intake + other.intake) / 20 + 1)
      return 'Leave at least 10 mm between dart mouths.';
    for (const m of [a, b]) for (const n of [q.a, q.b]) {
      if (segmentIntersect(m, tip, n, q.tip) || Math.min(
        closestOnSegment(m, tip, n).dist, closestOnSegment(m, tip, q.tip).dist,
        closestOnSegment(n, q.tip, m).dist, closestOnSegment(n, q.tip, tip).dist,
      ) < .6) return 'Keep the legs of neighbouring darts at least 6 mm apart.';
    }
  }
  const outline = flatten(block.front, .02);
  for (const mouth of [a, b]) {
    const n = Math.ceil(dist(mouth, tip) * 4);
    for (let i = 1; i <= n; i++) {
      const p = lerp(mouth, tip, i / n);
      if (block.buttons.some(q => dist(p, q) < 1.2)) return 'Keep the dart clear of the buttons.';
      if (dist(p, mouth) < 1.8) continue;
      if (!insidePolygon(outline, p) || distanceToPolygon(outline, p) < .6)
        return 'Keep both legs inside the front and clear of the first dart.';
    }
  }
}

/** Walk each hem in material order. Each new notch starts on the free
 * edge left by the preceding one, independent of the order of drawing. */
export function hemNotches(block: WaistcoatBlock, darts: readonly AddedDart[]) {
  const ordered = darts.filter(d => isHem(d.side)).sort((a, b) => Number(a.side) - Number(b.side) || a.fraction - b.fraction);
  let previous: ReturnType<typeof addedDart> | undefined;
  return ordered.map((dart, i) => {
    const notch = addedDart(block, dart);
    const start = previous && ordered[i - 1]!.side === dart.side ? previous.b : notch.start;
    previous = notch;
    return { ...notch, start, dart };
  });
}

export function notchedFront(block: WaistcoatBlock, dart: AddedDart | readonly AddedDart[]): Path {
  const segments = block.front.segments.slice();
  for (const { start, end, a, tip, b } of hemNotches(block, 'side' in dart ? [dart] : dart)) {
    const i = segments.findIndex((s, k) => k > 0 && dist(segments[k - 1]!.to, start) < 1e-6 && dist(s.to, end) < 1e-6);
    if (i < 0) throw new Error('Cannot locate the waistcoat hem');
    segments.splice(i, 0, ...[a, tip, b].map((to): Segment => ({ kind: 'line', to })));
  }
  return edgeFront(block, { start: block.front.start, segments }, 'side' in dart ? [dart] : dart);
}

/** Fill the original notch, matching the slope of the hem on either side.
 * Both the editable outline and the sewing plan use this same cubic. */
export function releasedHem(block: WaistcoatBlock) {
  const [left, right] = hemRuns(block);
  const p0 = left.end, p3 = right.start;
  const handle = dist(p0, p3) / 3;
  const c1 = add(p0, scale(normalize(sub(p0, left.start)), handle));
  const c2 = sub(p3, scale(normalize(sub(right.end, p3)), handle));
  return { p0, c1, c2, p3 };
}

export function releaseOriginalFront(block: WaistcoatBlock, outline: Path): Path {
  const { p0, c1, c2, p3 } = releasedHem(block);
  const segments = outline.segments.slice();
  const lo = segments.findIndex(s => dist(s.to, p0) < 1e-6);
  const hi = segments.findIndex(s => dist(s.to, p3) < 1e-6);
  if (lo < 0 || hi <= lo) throw new Error('Cannot locate the original front dart');
  segments.splice(lo + 1, hi - lo, { kind: 'cubic', c1, c2, to: p3 });
  return { start: outline.start, segments };
}
