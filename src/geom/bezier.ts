/**
 * Cubic Bézier maths.
 *
 * A `Segment` of kind `cubic` carries only its two control points and its end
 * point, because its start is implicit (the previous segment's `to`). Every
 * function here therefore takes an explicit `Cubic` — all four points — so the
 * maths never has to reach back into a `Path` to know where it begins.
 *
 * Pure and DOM-free, like the rest of `geom/`.
 */

import { EPS } from './eps';
import type { Point } from './types';
import { lerp } from './vec';

/** A cubic in full: start, two controls, end. */
export interface Cubic {
  readonly p0: Point;
  readonly c1: Point;
  readonly c2: Point;
  readonly p3: Point;
}

/**
 * Deepest allowed subdivision when flattening.
 *
 * Each level halves the parameter interval, so 20 levels is a millionth of the
 * curve — far past the point where any real tolerance is met. The cap exists
 * only to bound a pathological input (a cusp, or a tolerance of zero) rather
 * than to be reached in normal use.
 */
const MAX_FLATTEN_DEPTH = 20;

/** Coarse samples taken before refining, when searching for the closest point. */
const CLOSEST_SAMPLES = 40;

/** Point on the curve at `t`, by the Bernstein form. */
export function evalCubic(c: Cubic, t: number): Point {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  const a = uu * u;
  const b = 3 * uu * t;
  const d = 3 * u * tt;
  const e = tt * t;
  return {
    x: a * c.p0.x + b * c.c1.x + d * c.c2.x + e * c.p3.x,
    y: a * c.p0.y + b * c.c1.y + d * c.c2.y + e * c.p3.y,
  };
}

/**
 * The derivative at `t` — a direction, not a unit vector.
 *
 * At a degenerate end (a control point sitting exactly on its anchor) the
 * derivative vanishes and the direction is genuinely undefined there; callers
 * that need a tangent should fall back to the chord. `tangentAt` does that.
 */
export function cubicDerivative(c: Cubic, t: number): Point {
  const u = 1 - t;
  const a = 3 * u * u;
  const b = 6 * u * t;
  const d = 3 * t * t;
  return {
    x: a * (c.c1.x - c.p0.x) + b * (c.c2.x - c.c1.x) + d * (c.p3.x - c.c2.x),
    y: a * (c.c1.y - c.p0.y) + b * (c.c2.y - c.c1.y) + d * (c.p3.y - c.c2.y),
  };
}

/**
 * A usable tangent direction at `t`, falling back through the degenerate cases.
 *
 * A curve whose first control point coincides with its start has a zero
 * derivative at t=0 even though the curve plainly has a direction there. The
 * fallbacks recover it: try the second-order term, then the chord.
 */
export function tangentAt(c: Cubic, t: number): Point {
  const d = cubicDerivative(c, t);
  if (Math.hypot(d.x, d.y) > EPS) return d;

  // Second-order fallback: the direction the control net leaves in.
  const alt =
    t < 0.5
      ? { x: c.c2.x - c.p0.x, y: c.c2.y - c.p0.y }
      : { x: c.p3.x - c.c1.x, y: c.p3.y - c.c1.y };
  if (Math.hypot(alt.x, alt.y) > EPS) return alt;

  return { x: c.p3.x - c.p0.x, y: c.p3.y - c.p0.y };
}

/** Second derivative at `t`. Needed for curvature. */
function cubicSecondDerivative(c: Cubic, t: number): Point {
  const a = 6 * (1 - t);
  const b = 6 * t;
  return {
    x: a * (c.p0.x - 2 * c.c1.x + c.c2.x) + b * (c.c1.x - 2 * c.c2.x + c.p3.x),
    y: a * (c.p0.y - 2 * c.c1.y + c.c2.y) + b * (c.c1.y - 2 * c.c2.y + c.p3.y),
  };
}

/**
 * Signed curvature at `t`, in units of 1/inch. Positive turns one way,
 * negative the other; the reciprocal is the radius the seam is bending on.
 *
 * How a seam is judged: a curve can pass through every named point and still
 * look wrong because its curvature is lumpy, and that is invisible in the
 * outline. It is also the only way to tell a clothoid from a circular arc.
 *
 * Returns 0 where the derivative vanishes rather than dividing by nothing. A
 * degenerate end has no defined curvature, and callers comparing seams want a
 * number rather than a NaN that poisons every comparison downstream.
 */
export function cubicCurvature(c: Cubic, t: number): number {
  const d1 = cubicDerivative(c, t);
  const speed = Math.hypot(d1.x, d1.y);
  if (speed < EPS) return 0;
  const d2 = cubicSecondDerivative(c, t);
  return (d1.x * d2.y - d1.y * d2.x) / (speed * speed * speed);
}

/**
 * Split at `t` by de Casteljau, exactly.
 *
 * The two halves reproduce the original curve between them: evaluating the
 * left at `s` equals evaluating the original at `s * t`. That exactness is why
 * cutting a curved piece does not deform it.
 */
export function splitCubic(c: Cubic, t: number): [Cubic, Cubic] {
  const a = lerp(c.p0, c.c1, t);
  const b = lerp(c.c1, c.c2, t);
  const d = lerp(c.c2, c.p3, t);
  const e = lerp(a, b, t);
  const f = lerp(b, d, t);
  const mid = lerp(e, f, t);
  return [
    { p0: c.p0, c1: a, c2: e, p3: mid },
    { p0: mid, c1: f, c2: d, p3: c.p3 },
  ];
}

/**
 * Approximate the curve as a polyline, to within `tol` inches.
 *
 * Returns the points **after** `p0`, ending exactly on `p3`, so flattening a
 * whole path is a concatenation with no duplicate joins to clean up.
 *
 * Subdivision is adaptive: a nearly straight stretch costs two points, a tight
 * bend costs as many as it needs. A fixed sample count would either waste
 * points on the straight parts or under-resolve the bends.
 */
export function flattenCubic(c: Cubic, tol: number): Point[] {
  const out: Point[] = [];
  const limit = Math.max(tol, EPS);
  subdivide(c, limit, 0, out);
  out.push({ x: c.p3.x, y: c.p3.y });
  return out;
}

/**
 * The point on the curve closest to `p`.
 *
 * Distance to a cubic can have several local minima, so a single hill-climb
 * from one seed can settle on the wrong one — visibly wrong when a curve
 * doubles back near itself. This samples coarsely, refines *every* local
 * minimum by golden-section search, and keeps the best.
 */
export function closestOnCubic(c: Cubic, p: Point): { t: number; point: Point; dist: number } {
  const d2 = (t: number): number => {
    const q = evalCubic(c, t);
    return (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
  };

  const samples: number[] = [];
  for (let i = 0; i <= CLOSEST_SAMPLES; i++) samples.push(d2(i / CLOSEST_SAMPLES));

  let bestT = 0;
  let bestD2 = Infinity;
  for (let i = 0; i <= CLOSEST_SAMPLES; i++) {
    const here = samples[i]!;
    const prev = i === 0 ? Infinity : samples[i - 1]!;
    const next = i === CLOSEST_SAMPLES ? Infinity : samples[i + 1]!;
    // A local minimum of the sampled distance, including both endpoints.
    if (here > prev || here > next) continue;

    const lo = Math.max(0, (i - 1) / CLOSEST_SAMPLES);
    const hi = Math.min(1, (i + 1) / CLOSEST_SAMPLES);
    const t = goldenSection(d2, lo, hi);
    const v = d2(t);
    if (v < bestD2) {
      bestD2 = v;
      bestT = t;
    }
  }

  return { t: bestT, point: evalCubic(c, bestT), dist: Math.sqrt(bestD2) };
}

// -- internals ---------------------------------------------------------------

function subdivide(c: Cubic, tol: number, depth: number, out: Point[]): void {
  if (depth >= MAX_FLATTEN_DEPTH || isFlat(c, tol)) return;
  const [left, right] = splitCubic(c, 0.5);
  subdivide(left, tol, depth + 1, out);
  out.push({ x: left.p3.x, y: left.p3.y });
  subdivide(right, tol, depth + 1, out);
}

/**
 * True when the chord `p0..p3` approximates the curve to within `tol`.
 *
 * Measured as the furthest either control point strays from the chord: a cubic
 * is contained in the convex hull of its control points, so bounding the
 * controls bounds the curve.
 */
function isFlat(c: Cubic, tol: number): boolean {
  const dx = c.p3.x - c.p0.x;
  const dy = c.p3.y - c.p0.y;
  const chord = Math.hypot(dx, dy);

  if (chord < EPS) {
    // Degenerate chord: fall back to how far the controls sit from the start.
    return (
      Math.hypot(c.c1.x - c.p0.x, c.c1.y - c.p0.y) <= tol &&
      Math.hypot(c.c2.x - c.p0.x, c.c2.y - c.p0.y) <= tol
    );
  }

  const d1 = Math.abs((c.c1.x - c.p0.x) * dy - (c.c1.y - c.p0.y) * dx) / chord;
  const d2 = Math.abs((c.c2.x - c.p0.x) * dy - (c.c2.y - c.p0.y) * dx) / chord;
  return Math.max(d1, d2) <= tol;
}

/** Golden-section minimisation of a unimodal function on `[lo, hi]`. */
function goldenSection(f: (t: number) => number, lo: number, hi: number): number {
  const phi = (Math.sqrt(5) - 1) / 2;
  let a = lo;
  let b = hi;
  let c = b - phi * (b - a);
  let d = a + phi * (b - a);
  let fc = f(c);
  let fd = f(d);

  // ~60 iterations would hit float precision; 50 is comfortably past our
  // flattening tolerance and still cheap enough to run on every pointer move.
  for (let i = 0; i < 50 && b - a > 1e-12; i++) {
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - phi * (b - a);
      fc = f(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + phi * (b - a);
      fd = f(d);
    }
  }
  return (a + b) / 2;
}
