/**
 * Parallel curves — a run of segments moved sideways by a fixed distance: the
 * sewing line, a seam allowance inside the cut edge.
 *
 * Each segment's ends move along their own normals and the control arms are
 * rescaled by `1 - by * curvature`, the parallel curve's own speed factor. So an
 * offset is **exact at both ends**, adds under 0.001in of error over a seam
 * allowance, and keeps **a line a line** exactly (the drafts' dead-straight
 * stretches stay straight). Offsetting inside a corner further than its radius
 * turns the curve inside out (the factor goes negative).
 *
 * The side is by direction of travel, not by landmark: `insetRing` takes it once
 * from the ring's winding and applies it to every stretch.
 */

import { cubicCurvature, tangentAt } from './bezier';
import { EPS } from './eps';
import { endTangent, signedArea, startTangent } from './path';
import type { Path, Point, Segment } from './types';
import { dist } from './vec';

/**
 * Which side of the direction of travel to move toward.
 *
 * Defined by the arithmetic, not by a hand, because "left" is a different side
 * of the screen once y points down: `'left'` is the tangent turned (x, y) ->
 * (-y, x), which with this project's y-down world **appears** as a clockwise
 * quarter turn. Nothing outside this file should need to think about it —
 * `insetRing` works the side out from the ring's own winding.
 */
type OffsetSide = 'left' | 'right';

/**
 * One stretch of an outline and how far in its own sewing line sits — a seam
 * allowance for a seam, zero for an edge that is cut net.
 */
export interface OffsetStretch {
  /** A net step folded into the preceding seam end shares its stitch. */
  readonly foldStep?: boolean;
  readonly segments: readonly Segment[];
  readonly by: number;
}

/**
 * An open run, moved `by` to the named side.
 *
 * Returns the moved run; `by` of zero returns the run itself, which is the
 * common case for a net edge and worth not perturbing.
 *
 * A corner **inside** the run is mitred exactly as `insetRing` mitres the
 * junction between two stretches, and for the same reason: each segment is
 * moved along its own normals, so at a corner the two moved ends stand apart,
 * and chaining them as drawn would cut across the corner. Where the mitre has no useful crossing (the two sides
 * near parallel, or the crossing out of reach), a straight join is inserted
 * instead, which is the same fallback the ring junctions use.
 */
export function offsetRun(
  start: Point,
  segments: readonly Segment[],
  by: number,
  side: OffsetSide,
): { start: Point; segments: Segment[] } {
  const sign = side === 'left' ? 1 : -1;
  const d = by * sign;
  if (Math.abs(d) < EPS) return { start: { x: start.x, y: start.y }, segments: [...segments] };

  // Each segment moved on its own normals, kept as its own little run so the
  // junctions can be looked at afterwards.
  const runs: { start: Point; segments: Segment[] }[] = [];
  let from = start;
  for (const seg of segments) {
    if (seg.kind === 'line') {
      const n = normalOf({ x: seg.to.x - from.x, y: seg.to.y - from.y });
      // A zero-length line names no direction, so it cannot be moved. Keep it
      // where it is rather than dropping it: the ring's point count is part of
      // how the caller matches stretches up.
      runs.push(
        n === null
          ? { start: { x: from.x, y: from.y }, segments: [{ kind: 'line', to: { x: seg.to.x, y: seg.to.y } }] }
          : { start: at(from, n, d), segments: [{ kind: 'line', to: at(seg.to, n, d) }] },
      );
    } else {
      const c = { p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to };
      const n0 = normalOf(tangentAt(c, 0));
      const n1 = normalOf(tangentAt(c, 1));
      if (n0 === null || n1 === null) {
        runs.push({
          start: { x: from.x, y: from.y },
          segments: [{ kind: 'cubic', c1: { ...seg.c1 }, c2: { ...seg.c2 }, to: { ...seg.to } }],
        });
      } else {
        // The parallel curve runs `1 - d * curvature` times as fast, so the
        // control arms scale by that and the offset is exact for a circle.
        const s0 = 1 - d * cubicCurvature(c, 0);
        const s1 = 1 - d * cubicCurvature(c, 1);
        const p0 = at(c.p0, n0, d);
        const p3 = at(c.p3, n1, d);
        runs.push({
          start: p0,
          segments: [
            {
              kind: 'cubic',
              c1: { x: p0.x + (c.c1.x - c.p0.x) * s0, y: p0.y + (c.c1.y - c.p0.y) * s0 },
              c2: { x: p3.x + (c.c2.x - c.p3.x) * s1, y: p3.y + (c.c2.y - c.p3.y) * s1 },
              to: p3,
            },
          ],
        });
      }
    }
    from = seg.to;
  }

  const first = runs[0]!;
  const joined = { start: first.start, segments: [...first.segments] };
  for (let i = 1; i < runs.length; i++) {
    const b = runs[i]!;
    const end = joined.segments[joined.segments.length - 1]!.to;
    if (dist(end, b.start) >= EPS) {
      const m = mitre(end, endTangent(joined.start, joined.segments), b.start, startTangent(b.start, b.segments), 4 * Math.abs(d) + EPS);
      if (m === null) joined.segments.push({ kind: 'line', to: { x: b.start.x, y: b.start.y } });
      else {
        nudgeEnd(joined, m);
        nudgeStart(b, m);
      }
    }
    joined.segments.push(...b.segments);
  }
  return joined;
}

/**
 * A closed outline moved inward stretch by stretch, each by its own amount.
 *
 * Three things can happen where two stretches meet, and all three are real:
 *
 *  - **they already meet** — same allowance, smooth junction — and nothing is
 *    inserted;
 *  - **they turn a corner**, and the two offsets are trimmed back to where they
 *    cross (`mitre`). Offsetting inward makes them overlap, so butting them end
 *    to end would leave an ear out at the old corner, a whole allowance across;
 *  - **the allowance changes** along a smooth edge, and the sewing line
 *    genuinely **steps**. The straight join put in there is that step, not a
 *    fudge: a net inseam running into a seat seam that carries a quarter inch
 *    really does jog by a quarter inch.
 */
export function insetRing(start: Point, stretches: readonly OffsetStretch[]): Path {
  const inset = insetStretches(start, stretches);
  return { start: inset.start, segments: inset.stretches.flatMap((s) => [...s.segments]) };
}

/**
 * `insetRing`, kept stretch by stretch: one stretch out for each in, `by` zero, an empty
 * stretch left empty. A step where the allowance changes belongs to the stretch it ends.
 */
export function insetStretches(start: Point, stretches: readonly OffsetStretch[]): { start: Point; stretches: OffsetStretch[] } {
  // Which side is inward follows from the winding, so callers never have to
  // say — and cannot say it wrong, which is the kind of sign this project keeps
  // out of call sites everywhere else too.
  const ring: Segment[] = stretches.flatMap((s) => [...s.segments]);
  const side: OffsetSide = signedArea({ start, segments: ring }) > 0 ? 'left' : 'right';

  const moved: { start: Point; segments: Segment[] }[] = [];
  let from = start;
  for (const stretch of stretches) {
    moved.push(offsetRun(from, stretch.segments, stretch.by, side));
    from = stretch.segments.length === 0 ? from : stretch.segments[stretch.segments.length - 1]!.to;
  }
  const live = moved.flatMap((r, k) => (r.segments.length > 0 ? [k] : []));
  if (live.length === 0) return { start: { x: start.x, y: start.y }, stretches: stretches.map(() => ({ segments: [], by: 0 })) };

  // Every junction, taken round the ring including the closing one.
  for (let i = 0; i < live.length; i++) {
    const a = moved[live[i]!]!;
    const b = moved[live[(i + 1) % live.length]!]!;
    const end = a.segments[a.segments.length - 1]!.to;
    if (dist(end, b.start) < EPS) continue;

    const reach = 4 * Math.max(stretches[live[i]!]!.by, stretches[live[(i + 1) % live.length]!]!.by) + EPS;
    const m = mitre(end, endTangent(a.start, a.segments), b.start, startTangent(b.start, b.segments), reach);
    if (m === null) a.segments.push({ kind: 'line', to: { x: b.start.x, y: b.start.y } });
    else {
      nudgeEnd(a, m);
      nudgeStart(b, m);
    }
  }
  // At a square step the neighbouring seams can run parallel, so there
  // is no crossing to trim. Fold the step away without losing its index.
  for (const [i, k] of live.entries()) {
    if (!stretches[k]!.foldStep) continue;
    const next = moved[live[(i + 1) % live.length]!]!;
    nudgeStart(next, moved[k]!.start);
    moved[k]!.segments = [];
  }
  return { start: moved[live[0]!]!.start, stretches: moved.map((r) => ({ segments: r.segments, by: 0 })) };
}

/**
 * Where two offset stretches should meet: the crossing of the line each is
 * travelling on as it arrives and leaves.
 *
 * Offsetting a corner inward makes the two stretches **overlap**, so they are
 * trimmed back to this point rather than joined end to end — joining them would
 * leave an ear sticking out to where the original corner was, a whole allowance
 * across.
 *
 * Null when the two are near enough parallel to have no useful crossing, or when
 * the crossing is further off than `reach`. Both mean the same thing in
 * practice: the two stretches do not turn a corner, they carry different
 * allowances and the sewing line genuinely steps between them.
 */
function mitre(a: Point, ta: Point, b: Point, tb: Point, reach: number): Point | null {
  const denom = ta.x * tb.y - ta.y * tb.x;
  if (Math.abs(denom) < 1e-9) return null;
  const s = ((b.x - a.x) * tb.y - (b.y - a.y) * tb.x) / denom;
  const m = { x: a.x + ta.x * s, y: a.y + ta.y * s };
  if (dist(m, a) > reach || dist(m, b) > reach) return null;
  return m;
}

/**
 * Move a run's last anchor to `to`, carrying the control point in front of it by
 * the same amount — so the direction the run arrives in is untouched and only
 * the last stretch's length changes.
 */
function nudgeEnd(run: { start: Point; segments: Segment[] }, to: Point): void {
  const i = run.segments.length - 1;
  const seg = run.segments[i]!;
  const d = { x: to.x - seg.to.x, y: to.y - seg.to.y };
  run.segments[i] =
    seg.kind === 'line'
      ? { kind: 'line', to }
      : { kind: 'cubic', c1: seg.c1, c2: { x: seg.c2.x + d.x, y: seg.c2.y + d.y }, to };
}

/** `nudgeEnd`'s mirror, for the anchor a run starts from. */
function nudgeStart(run: { start: Point; segments: Segment[] }, to: Point): void {
  const seg = run.segments[0]!;
  const d = { x: to.x - run.start.x, y: to.y - run.start.y };
  if (seg.kind === 'cubic') {
    run.segments[0] = { kind: 'cubic', c1: { x: seg.c1.x + d.x, y: seg.c1.y + d.y }, c2: seg.c2, to: seg.to };
  }
  run.start = to;
}

/** The unit normal to the left of `t`, or null if `t` names no direction. */
function normalOf(t: Point): Point | null {
  const len = Math.hypot(t.x, t.y);
  if (len < EPS) return null;
  return { x: -t.y / len, y: t.x / len };
}

function at(p: Point, n: Point, d: number): Point {
  return { x: p.x + n.x * d, y: p.y + n.y * d };
}
