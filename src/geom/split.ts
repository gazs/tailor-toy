/**
 * Splitting an open run at a location, and finding a run's crossing of a
 * horizontal (`crossingY`, `runBetweenY`). Those exist for folded cloth — see
 * `draft/foldBack.ts` — where a fold line is a height and the cloth either side
 * of it has to be taken off the parent edge exactly.
 */

import type { Path, PathLocation, Point, Segment } from './types';
import { EPS } from './eps';
import { pointAt, reverseRun, segmentStart } from './path';
import { evalCubic, splitCubic, type Cubic } from './bezier';
import { clamp01, copy } from './vec';

/**
 * Split a run at `loc`, returning the segments before and after the split
 * point. The run is taken as given — **not** closed first; a closed ring must
 * be `ensureClosed` before splitting, so the closing segment is real.
 *
 * `before` runs from the start up to the split point; `after` runs from the
 * split point to the end. Concatenating them reproduces the original.
 *
 * Splitting exactly at a vertex (`t` at either end) needs no subdivision and
 * simply partitions the existing segment list — which is why that case works
 * for cubics too. Subdividing a cubic *between* its endpoints is de Casteljau.
 */
export function splitRunAt(
  closed: Path,
  loc: PathLocation,
): { before: Segment[]; after: Segment[]; point: Point } {
  const n = closed.segments.length;
  const i = loc.segIndex;
  if (!Number.isInteger(i) || i < 0 || i >= n) {
    throw new RangeError(`splitAt: segment index ${i} out of range (0..${n - 1})`);
  }
  const seg = closed.segments[i]!;
  const t = clamp01(loc.t);

  if (t <= EPS) {
    return {
      before: closed.segments.slice(0, i).map(cloneSegment),
      after: closed.segments.slice(i).map(cloneSegment),
      point: segmentStart(closed, i),
    };
  }
  if (t >= 1 - EPS) {
    return {
      before: closed.segments.slice(0, i + 1).map(cloneSegment),
      after: closed.segments.slice(i + 1).map(cloneSegment),
      point: copy(seg.to),
    };
  }

  switch (seg.kind) {
    case 'line': {
      const point = pointAt(closed, { segIndex: i, t });
      return {
        before: [...closed.segments.slice(0, i).map(cloneSegment), { kind: 'line', to: copy(point) }],
        after: [
          { kind: 'line', to: copy(seg.to) },
          ...closed.segments.slice(i + 1).map(cloneSegment),
        ],
        point,
      };
    }
    case 'cubic': {
      // De Casteljau: the two halves reproduce the original exactly, so
      // cutting a curved piece never deforms the curve it cut through.
      const from = segmentStart(closed, i);
      const [left, right] = splitCubic({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to }, t);
      return {
        before: [
          ...closed.segments.slice(0, i).map(cloneSegment),
          { kind: 'cubic', c1: copy(left.c1), c2: copy(left.c2), to: copy(left.p3) },
        ],
        after: [
          { kind: 'cubic', c1: copy(right.c1), c2: copy(right.c2), to: copy(right.p3) },
          ...closed.segments.slice(i + 1).map(cloneSegment),
        ],
        point: copy(left.p3),
      };
    }
  }
}

/**
 * Where an open run **first** reaches height `y`, walking from its start.
 *
 * Null when it never does. That is a legitimate answer rather than a fault —
 * asking a 3in run where it crosses 10in is a question with an answer — so the
 * domain message belongs to the caller, who knows what the height meant.
 *
 * Three things worth knowing:
 *
 *  - **A run starting exactly on `y` reports `{0, 0}`.** The alternative, only
 *    counting crossings strictly after the start, would miss the common case of
 *    a fold line through the point the edge is measured from.
 *  - **A vertex is owned once, by the segment arriving at it.** Each segment
 *    claims `t` in the half-open `(0, 1]`, so a height landing exactly on a
 *    shared vertex is found by one of the two segments and not by both, and a
 *    height at the very end of the run is still found. Drafts put points at
 *    round figures, so this case is likely rather than exotic; getting it wrong
 *    means a fold line either misses or lands twice.
 *  - **A run that doubles back has more than one crossing, and this returns the
 *    first.** Well defined, and all any caller here has wanted; a caller needing
 *    the rest can split and ask again.
 */
export function crossingY(run: Path, y: number): PathLocation | null {
  if (Math.abs(run.start.y - y) < EPS) return { segIndex: 0, t: 0 };

  let from = run.start;
  for (let i = 0; i < run.segments.length; i++) {
    const seg = run.segments[i]!;
    const t = seg.kind === 'line' ? lineCrossesY(from, seg.to, y) : cubicCrossesY(cubicOf(from, seg), y);
    if (t !== null) return { segIndex: i, t };
    from = seg.to;
  }
  return null;
}

/**
 * The stretch of an open run between two heights, **in the order given**.
 *
 * Asking for a descending pair returns the stretch already reversed, which is
 * the point: cloth folded back on itself travels up its parent edge and then
 * down it again, and a caller that has to remember which bands come out
 * backwards is a caller with a sign to get wrong.
 *
 * Throws if either height is off the end of the run. Unlike `crossingY` this
 * one has been told both heights are meant to be there, so a miss is a fault.
 */
export function runBetweenY(run: Path, from: number, to: number): Path {
  const forward = from <= to;
  const lo = forward ? from : to;
  const hi = forward ? to : from;

  const stretch = trimAbove(trimBelow(run, lo), hi);
  return forward ? stretch : reverseRun(stretch);
}

/** The part of `run` from where it first reaches `y` onward. */
function trimBelow(run: Path, y: number): Path {
  const loc = reach(run, y);
  const { after, point } = splitRunAt(run, loc);
  return { start: point, segments: after };
}

/** The part of `run` up to where it first reaches `y`. */
function trimAbove(run: Path, y: number): Path {
  const loc = reach(run, y);
  const { before } = splitRunAt(run, loc);
  return { start: copy(run.start), segments: before };
}

function reach(run: Path, y: number): PathLocation {
  const loc = crossingY(run, y);
  if (loc === null) throw new RangeError(`runBetweenY: the run never reaches y = ${y}`);
  return loc;
}

/**
 * Where a straight segment crosses `y`, or null.
 *
 * A horizontal segment is skipped: it either never reaches `y` or lies along it,
 * and neither names one crossing.
 */
function lineCrossesY(from: Point, to: Point, y: number): number | null {
  if (Math.abs(to.y - from.y) < EPS) return null;
  const t = (y - from.y) / (to.y - from.y);
  return t > EPS && t <= 1 + EPS ? Math.min(t, 1) : null;
}

/**
 * Where a cubic first crosses `y`, or null.
 *
 * Bisection over y-monotone sub-intervals rather than a closed-form solve. The
 * y-component is a scalar cubic, so its derivative is a **quadratic**: one root
 * solve cuts `[0, 1]` into at most three pieces, each monotone in y, and on a
 * monotone piece a straddle test picks the right one and bisection converges to
 * ~1e-16 in `t` in 60 steps — orders below `EPS` in inches.
 *
 * Chosen over Cardano for the same reason `arclen.cubicTAtLength` keeps its
 * Newton step inside a bisection bracket: no discriminant case analysis, no
 * double-root care, and `evalCubic` reused unchanged.
 */
function cubicCrossesY(c: Cubic, y: number): number | null {
  // y'(t)/3 = A t^2 + B t + C, with the differences of successive control y's.
  const d0 = c.c1.y - c.p0.y;
  const d1 = c.c2.y - c.c1.y;
  const d2 = c.p3.y - c.c2.y;
  const breaks = [0, ...rootsIn01(d0 - 2 * d1 + d2, 2 * (d1 - d0), d0), 1];

  for (let i = 0; i + 1 < breaks.length; i++) {
    const t0 = breaks[i]!;
    const t1 = breaks[i + 1]!;
    const f0 = evalCubic(c, t0).y - y;
    const f1 = evalCubic(c, t1).y - y;
    // t0 === 0 is the segment's own start; a run starting on `y` is handled by
    // `crossingY` before it gets here, and mid-run a shared vertex belongs to
    // the segment that arrives at it, not the one that leaves.
    if (t0 > 0 && Math.abs(f0) < EPS) return t0;
    if (Math.abs(f1) < EPS) return t1;
    if (f0 < 0 !== f1 < 0) {
      let a = t0;
      let b = t1;
      for (let step = 0; step < 60; step++) {
        const m = (a + b) / 2;
        if (evalCubic(c, m).y - y < 0 === f0 < 0) a = m;
        else b = m;
      }
      return (a + b) / 2;
    }
  }
  return null;
}

/** Roots of `A t^2 + B t + C` strictly inside `(0, 1)`, in order. */
function rootsIn01(A: number, B: number, C: number): number[] {
  const all: number[] = [];
  if (Math.abs(A) < EPS) {
    if (Math.abs(B) > EPS) all.push(-C / B);
  } else {
    const disc = B * B - 4 * A * C;
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      all.push((-B - s) / (2 * A), (-B + s) / (2 * A));
    }
  }
  return all.filter((t) => t > EPS && t < 1 - EPS).sort((x, z) => x - z);
}

function cubicOf(from: Point, seg: Segment): Cubic {
  if (seg.kind === 'line') throw new Error('cubicOf: not a cubic');
  return { p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to };
}

function cloneSegment(s: Segment): Segment {
  switch (s.kind) {
    case 'line':
      return { kind: 'line', to: copy(s.to) };
    case 'cubic':
      return { kind: 'cubic', c1: copy(s.c1), c2: copy(s.c2), to: copy(s.to) };
  }
}
