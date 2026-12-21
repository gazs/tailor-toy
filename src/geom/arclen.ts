/**
 * Arc length along cubic Béziers and paths.
 *
 * Needed because a tailor's ruler is used by arc length: "which part of the
 * curve am I on" is a question about distance travelled along it, not about
 * the Bézier parameter `t`. The two are not proportional — a cubic can cover
 * half its length in the first quarter of its parameter — so anything that
 * places fullness *a third of the way along a seam* has to work in arc length.
 *
 * A cubic's arc length has no closed form: it is the integral of the
 * derivative's magnitude, and that square root is not integrable in
 * elementary terms. So this is numerical.
 *
 * **Method: adaptive Gauss–Legendre.** A fixed 8-point rule is exact for
 * polynomials up to degree 15 and near-exact for the smooth curves a pattern
 * is made of; where a span disagrees with the sum of its halves, it is split
 * and both halves recomputed. That converges far faster than summing the
 * chords of a flattened polyline, which is what `flattenCubic` would give and
 * which errs low by O(h²) on every chord — fine for drawing, too coarse to
 * invert.
 *
 * Pure and DOM-free, like the rest of `geom/`.
 */

import { cubicDerivative, evalCubic, splitCubic } from './bezier';
import type { Cubic } from './bezier';
import { EPS } from './eps';
import { reverseRun } from './path';
import type { Path, Point, Segment } from './types';
import { clamp01, dist } from './vec';

/**
 * Default tolerance, in inches.
 *
 * A millionth of an inch, deliberately far finer than the 1/64in a draft is
 * marked to. Two reasons: lengths get summed round whole rings, so error
 * accumulates; and `cubicTAtLength` stops on a *length* residual, so the
 * parameter it returns is only as good as this is. At 1e-6 the inverse is
 * good to about 1e-7 in `t`, which is what a template placed by arc length
 * needs. The adaptive splitting still bottoms out in one or two levels.
 */
const LENGTH_TOL = 1e-6;

/** Guard against a pathological curve subdividing forever. */
const MAX_DEPTH = 20;

/**
 * 8-point Gauss–Legendre nodes and weights on [-1, 1].
 *
 * Symmetric, so only the positive half is stored and each is used twice.
 */
const GL_NODES = [
  0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363,
] as const;
const GL_WEIGHTS = [
  0.362683783378362, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763,
] as const;

/** Speed |dP/dt| at `t`. The integrand of arc length. */
function speed(c: Cubic, t: number): number {
  const d = cubicDerivative(c, t);
  return Math.hypot(d.x, d.y);
}

/** One 8-point Gauss–Legendre estimate of the length over `[t0, t1]`. */
function gauss(c: Cubic, t0: number, t1: number): number {
  const half = (t1 - t0) / 2;
  const mid = (t0 + t1) / 2;
  let sum = 0;
  for (let i = 0; i < GL_NODES.length; i++) {
    const dt = half * GL_NODES[i]!;
    sum += GL_WEIGHTS[i]! * (speed(c, mid - dt) + speed(c, mid + dt));
  }
  return sum * half;
}

/** Length over `[t0, t1]`, refining until the estimate stops moving. */
function adaptive(c: Cubic, t0: number, t1: number, whole: number, tol: number, depth: number): number {
  const mid = (t0 + t1) / 2;
  const left = gauss(c, t0, mid);
  const right = gauss(c, mid, t1);
  const split = left + right;

  if (depth >= MAX_DEPTH || Math.abs(split - whole) <= tol) return split;
  return (
    adaptive(c, t0, mid, left, tol / 2, depth + 1) + adaptive(c, mid, t1, right, tol / 2, depth + 1)
  );
}

/** Arc length of the whole cubic. */
export function cubicLength(c: Cubic, tol: number = LENGTH_TOL): number {
  return cubicLengthTo(c, 1, tol);
}

/** Arc length from the start of the cubic to parameter `t`. */
export function cubicLengthTo(c: Cubic, t: number, tol: number = LENGTH_TOL): number {
  const end = clamp01(t);
  if (end <= 0) return 0;
  return adaptive(c, 0, end, gauss(c, 0, end), Math.max(tol, 1e-12), 0);
}

/**
 * The parameter `t` at which the cubic has covered arc length `s`.
 *
 * The inverse of `cubicLengthTo`. Newton's method on `length(t) - s`, whose
 * derivative is just the speed — so each step is one evaluation and it
 * converges quadratically. Bisection brackets it, because speed can vanish at
 * a cusp and Newton alone would stall there.
 *
 * `s` is clamped to `[0, length]`, so asking for a distance beyond the end
 * returns the end rather than extrapolating off it.
 */
export function cubicTAtLength(c: Cubic, s: number, tol: number = LENGTH_TOL): number {
  const total = cubicLength(c, tol);
  if (total <= 0) return 0;
  if (s <= 0) return 0;
  if (s >= total) return 1;

  let lo = 0;
  let hi = 1;
  // Proportional first guess: exact for a constant-speed curve, close for most.
  let t = s / total;

  for (let i = 0; i < 60; i++) {
    const err = cubicLengthTo(c, t, tol) - s;
    if (Math.abs(err) <= tol) return t;

    if (err > 0) hi = t;
    else lo = t;

    const v = speed(c, t);
    const next = v > 1e-12 ? t - err / v : (lo + hi) / 2;
    // Keep Newton inside the bracket; fall back to bisection when it escapes.
    t = next > lo && next < hi ? next : (lo + hi) / 2;
  }
  return t;
}

/** The point at arc length `s` along the cubic. */
export function cubicPointAtLength(c: Cubic, s: number, tol: number = LENGTH_TOL): Point {
  return evalCubic(c, cubicTAtLength(c, s, tol));
}

/**
 * Total arc length of an **open** run of segments — a seam, not a ring.
 * A closed ring's closing segment must be passed explicitly if it is wanted.
 */
export function runLength(start: Point, segments: readonly Segment[], tol: number = LENGTH_TOL): number {
  let from = start;
  let total = 0;
  for (const seg of segments) {
    total += segmentLength(from, seg, tol);
    from = seg.to;
  }
  return total;
}

/** Arc length of a path read as an open edge: its segments from `start`, no closing chord. */
export function edgeLength(path: Path): number {
  return runLength(path.start, path.segments);
}

/**
 * The point `s` inches along an open run, measured from `start`.
 *
 * Clamped at both ends rather than extrapolated: asking for a point past the
 * end of a seam should give you its end, not a point off the cloth. Callers
 * that care whether the run was long enough should ask `runLength` first.
 */
export function runPointAtLength(
  start: Point,
  segments: readonly Segment[],
  s: number,
  tol: number = LENGTH_TOL,
): Point {
  if (s <= 0) return { x: start.x, y: start.y };
  let from = start;
  let left = s;
  for (const seg of segments) {
    const len = segmentLength(from, seg, tol);
    if (left <= len) {
      if (seg.kind === 'line') {
        const t = len < tol ? 0 : left / len;
        return { x: from.x + (seg.to.x - from.x) * t, y: from.y + (seg.to.y - from.y) * t };
      }
      return cubicPointAtLength({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to }, left, tol);
    }
    left -= len;
    from = seg.to;
  }
  return { x: from.x, y: from.y };
}

function segmentLength(from: Point, seg: Segment, tol: number): number {
  return seg.kind === 'line'
    ? Math.hypot(seg.to.x - from.x, seg.to.y - from.y)
    : cubicLength({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to }, tol);
}

/**
 * Split a cubic at a given arc length, rather than at a parameter.
 *
 * How a template is trimmed to the stretch actually wanted: "use the first
 * 3½in of this curve" is an arc-length statement.
 */
export function splitCubicAtLength(c: Cubic, s: number, tol: number = LENGTH_TOL): [Cubic, Cubic] {
  return splitCubic(c, cubicTAtLength(c, s, tol));
}

/**
 * The run with `head` inches taken off its start and `tail` off its end.
 *
 * Both amounts are arc length, because that is what a trim is asked for in: "take a
 * quarter inch off each side of this corner". The straddling segment is subdivided
 * exactly — de Casteljau for a cubic, a lerp for a line — so the ends of what comes back
 * lie on the original curve rather than near it.
 *
 * A trim that would leave nothing throws: a run of no length has no direction, and every
 * caller here wants a tangent off the result.
 */
export function trimRun(
  start: Point,
  segments: readonly Segment[],
  head: number,
  tail: number,
  tol: number = LENGTH_TOL,
): Path {
  const total = runLength(start, segments, tol);
  if (head + tail >= total - EPS) {
    throw new Error(`trimRun: ${head} + ${tail} takes the whole of a ${total.toFixed(4)} run`);
  }
  // One head cut, done twice with the run turned round between — a tail cut is a head cut
  // walked backwards, and `reverseRun` already swaps a cubic's handles correctly.
  return reverseRun(cutHead(reverseRun(cutHead({ start, segments: [...segments] }, head, tol)), tail, tol));
}

/** The run with `s` inches taken off its start. */
function cutHead(run: Path, s: number, tol: number): Path {
  if (s <= EPS) return run;
  let from = run.start;
  for (let i = 0; i < run.segments.length; i++) {
    const seg = run.segments[i]!;
    const len = segmentLength(from, seg, tol);
    if (s < len - EPS) {
      const rest = run.segments.slice(i + 1);
      if (seg.kind === 'line') {
        const t = s / len;
        return {
          start: { x: from.x + (seg.to.x - from.x) * t, y: from.y + (seg.to.y - from.y) * t },
          segments: [seg, ...rest],
        };
      }
      const [, after] = splitCubicAtLength({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to }, s, tol);
      return { start: after.p0, segments: [{ kind: 'cubic', c1: after.c1, c2: after.c2, to: after.p3 }, ...rest] };
    }
    s -= len;
    from = seg.to;
  }
  throw new Error('trimRun: nothing left of the run');
}

/** Arc length along a run to the point on it nearest `to`: a coarse sweep, then halving steps round the best. */
export function lengthTo(run: Path, to: Point): number {
  const total = runLength(run.start, run.segments);
  const off = (s: number): number => dist(runPointAtLength(run.start, run.segments, Math.min(total, Math.max(0, s))), to);
  let step = 0.1;
  let best = 0;
  for (let s = 0; s <= total; s += step) if (off(s) < off(best)) best = s;
  while (step > 1e-7) {
    step /= 2;
    if (off(best - step) < off(best)) best -= step;
    else if (off(best + step) < off(best)) best += step;
  }
  return Math.min(total, Math.max(0, best));
}
