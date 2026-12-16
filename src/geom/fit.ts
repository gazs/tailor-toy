/**
 * Fitting a smooth curve through a run of points.
 *
 * Pattern drafting names points and then fairs a curve through them with a
 * French curve — the points are given, the curve between them is judgement.
 * `fitThrough` is the code equivalent: an interpolating Catmull-Rom spline,
 * converted to cubic Béziers so the result is an ordinary `Segment[]`.
 *
 * Interpolating (passing exactly through every point) rather than
 * approximating is the whole requirement here. A drafted point is a
 * measurement, not a suggestion: a curve that merely passes near point 20 is a
 * pattern that does not fit.
 */

import type { Point, Segment } from './types';
import { copy, scale as scaled, sub } from './vec';
import { EPS } from './eps';

export interface FitOptions {
  /**
   * How much the curve bows between points, 0 to ~1. At 0 the run is a
   * polyline; 0.5 is the usual Catmull-Rom, and what a fair seam wants.
   */
  readonly tension?: number;
  /**
   * Direction the curve leaves the first point in. Supply this to make a seam
   * meet its neighbour smoothly; omit it and the end is shaped from the first
   * span alone.
   */
  readonly startTangent?: Point;
  /** Direction the curve arrives at the last point in. */
  readonly endTangent?: Point;
}

const DEFAULT_TENSION = 0.5;

/**
 * Cubic segments running through every point in order.
 *
 * Returns `points.length - 1` segments, one per span, so a caller that knows
 * which point it cares about (a seam that must be split at the fork, say) can
 * find it at a segment boundary rather than having to subdivide.
 *
 * A span between two coincident points collapses to a `line`, because a cubic
 * there has no defined direction and would only introduce a cusp.
 */
export function fitThrough(points: readonly Point[], opts: FitOptions = {}): Segment[] {
  if (points.length < 2) {
    throw new Error('fitThrough: need at least 2 points to make a curve');
  }

  const tension = opts.tension ?? DEFAULT_TENSION;
  const tangents = tangentsFor(points, tension, opts);
  const out: Segment[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i]!;
    const p3 = points[i + 1]!;
    const t0 = tangents[i]!;
    const t1 = tangents[i + 1]!;

    if (Math.hypot(p3.x - p0.x, p3.y - p0.y) < EPS) {
      out.push({ kind: 'line', to: copy(p3) });
      continue;
    }

    // The Hermite-to-Bézier identity: control points sit one third of the
    // tangent away from each end.
    out.push({
      kind: 'cubic',
      c1: { x: p0.x + t0.x / 3, y: p0.y + t0.y / 3 },
      c2: { x: p3.x - t1.x / 3, y: p3.y - t1.y / 3 },
      to: copy(p3),
    });
  }

  return out;
}

/**
 * The tangent the curve should carry at each point.
 *
 * Interior points use the centred difference of their neighbours, which is
 * what makes the run fair rather than kinked. The ends use the one-sided
 * difference unless the caller pins them — pinning is how two separately
 * drafted seams are made to meet without a corner.
 */
function tangentsFor(points: readonly Point[], tension: number, opts: FitOptions): Point[] {
  const n = points.length;
  const tangents: Point[] = [];

  for (let i = 0; i < n; i++) {
    if (i === 0) {
      tangents.push(
        opts.startTangent !== undefined
          ? copy(opts.startTangent)
          : scaled(sub(points[1]!, points[0]!), 2 * tension),
      );
    } else if (i === n - 1) {
      tangents.push(
        opts.endTangent !== undefined
          ? copy(opts.endTangent)
          : scaled(sub(points[n - 1]!, points[n - 2]!), 2 * tension),
      );
    } else {
      tangents.push(scaled(sub(points[i + 1]!, points[i - 1]!), tension));
    }
  }

  return tangents;
}
