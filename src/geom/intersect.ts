/**
 * Proximity and intersection queries.
 *
 * Everything here is in **world units (inches)** and pure. In particular
 * `closestOnPath` deliberately does *no* vertex snapping: snapping is measured
 * in screen pixels (`SNAP_PX`), which depends on the viewport, so it belongs
 * to the view layer's hit-test. This module answers the geometric question only.
 */

import type { Path, PathLocation, Point } from './types';
import { EPS } from './eps';
import { cross, dist, lenSq, lerp, sub } from './vec';
import { ensureClosed } from './path';
import { closestOnCubic } from './bezier';

/**
 * Closest point to `p` on the finite segment `a`->`b`.
 *
 * `t` is the clamped projection parameter, so `t === 0` and `t === 1` mean the
 * foot of the perpendicular fell outside the segment and the nearest point is
 * an endpoint. A degenerate (zero-length) segment reports `t === 0` and the
 * shared endpoint rather than dividing by zero.
 */
export function closestOnSegment(a: Point, b: Point, p: Point): { t: number; point: Point; dist: number } {
  const d = sub(b, a);
  const dd = lenSq(d);
  if (dd <= EPS * EPS) {
    return { t: 0, point: { x: a.x, y: a.y }, dist: dist(a, p) };
  }
  const ap = sub(p, a);
  let t = (ap.x * d.x + ap.y * d.y) / dd;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const point = lerp(a, b, t);
  return { t, point, dist: dist(point, p) };
}

/**
 * Closest point to `p` on an open polyline, and whether the foot ran off an end.
 *
 * Written once because the mistake it invites is always the same one: measuring to
 * the nearest *vertex* instead, which is wrong by most of a segment exactly where the
 * geometry is simplest and the polyline coarsest.
 *
 * `offTheEnd` says the nearest point is the polyline's first or last vertex with the
 * perpendicular falling outside it — a caller comparing two runs that only partly overlap
 * wants to leave those out rather than score a run on a stretch it does not claim.
 *
 * A polyline of one point answers that point, at `offTheEnd`; of none, `Infinity`.
 */
export function closestOnPolyline(pts: readonly Point[], p: Point): { dist: number; point: Point; offTheEnd: boolean } {
  const first = pts[0];
  if (first === undefined) return { dist: Infinity, point: p, offTheEnd: true };
  if (pts.length === 1) return { dist: dist(first, p), point: first, offTheEnd: true };
  let best = { dist: Infinity, point: first, offTheEnd: true };
  for (let i = 0; i + 1 < pts.length; i++) {
    const on = closestOnSegment(pts[i]!, pts[i + 1]!, p);
    if (on.dist >= best.dist) continue;
    // Only the run's own two ends are ends. A foot landing on an interior vertex is `t === 1`
    // of one segment and `t === 0` of the next, and is squarely on the line.
    best = {
      dist: on.dist,
      point: on.point,
      offTheEnd: (i === 0 && on.t === 0) || (i + 2 === pts.length && on.t === 1),
    };
  }
  return best;
}

/**
 * Closest point on a path's boundary, as a `PathLocation` plus the point
 * itself and the distance to it.
 *
 * The path is normalised with `ensureClosed` first, so the returned
 * `segIndex` always indexes a real segment of the closed ring, the closing
 * edge included.
 *
 * Ties (a click equidistant from two edges, i.e. near a vertex) resolve to the
 * earlier segment. Callers wanting "snap to the vertex" should compare
 * `dist` against a screen-derived tolerance themselves.
 */
export function closestOnPath(path: Path, p: Point): { loc: PathLocation; point: Point; dist: number } {
  const closed = ensureClosed(path);
  if (closed.segments.length === 0) {
    throw new Error('closestOnPath: path has no segments');
  }
  let best: { loc: PathLocation; point: Point; dist: number } | null = null;
  let from = closed.start;
  for (let i = 0; i < closed.segments.length; i++) {
    const seg = closed.segments[i]!;
    switch (seg.kind) {
      case 'line': {
        const r = closestOnSegment(from, seg.to, p);
        if (best === null || r.dist < best.dist) {
          best = { loc: { segIndex: i, t: r.t }, point: r.point, dist: r.dist };
        }
        break;
      }
      case 'cubic': {
        const r = closestOnCubic({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to }, p);
        if (best === null || r.dist < best.dist) {
          best = { loc: { segIndex: i, t: r.t }, point: r.point, dist: r.dist };
        }
        break;
      }
    }
    from = seg.to;
  }
  return best!;
}

/**
 * Intersection of the two finite segments `a1`->`a2` and `b1`->`b2`, or
 * `null` if they are parallel/collinear or the lines only meet outside either
 * segment's `[0, 1]` range. Endpoint contact counts as an intersection.
 *
 * The parallel test compares the cross product against `EPS * |a| * |b|`
 * rather than against `EPS` directly: the cross product scales with the
 * product of the two lengths, so an absolute threshold would call two long
 * near-parallel segments "crossing" and two short genuinely-crossing segments
 * "parallel". The relative form makes the tolerance mean "the sine of the
 * angle between them is below EPS", which is what we actually want.
 */
export function segmentIntersect(a1: Point, a2: Point, b1: Point, b2: Point): Point | null {
  const r = sub(a2, a1);
  const s = sub(b2, b1);
  const denom = cross(r, s);
  const scaleRef = Math.sqrt(lenSq(r) * lenSq(s));
  if (Math.abs(denom) <= EPS * scaleRef) return null;

  const qp = sub(b1, a1);
  const t = cross(qp, s) / denom;
  const u = cross(qp, r) / denom;
  // A hair of slack on each end so an intersection that lands exactly on an
  // endpoint is not lost to a single ulp of rounding.
  if (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS) return null;
  return lerp(a1, a2, t);
}

/**
 * Where a polyline crosses the vertical at `x`, or `null` if it never reaches it.
 *
 * The x-counterpart of `split.ts#crossingY`, but over a flattened polyline rather
 * than a `Path` — the caller has usually flattened already to answer several
 * questions about the same run. First crossing in walk order wins.
 */
export function polylineCrossesX(pts: readonly Point[], x: number): Point | null {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) {
      const t = (x - a.x) / (b.x - a.x);
      return { x, y: a.y + (b.y - a.y) * t };
    }
  }
  return null;
}

/**
 * Where a ray from `from` along `dir` first crosses a polyline, or `null` if it
 * never does. "First" is nearest along the ray, not first in the polyline's own
 * walk order.
 */
export function rayMeetsPolyline(from: Point, dir: Point, pts: readonly Point[]): Point | null {
  let best: Point | null = null;
  let bestT = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const denom = dir.x * ey - dir.y * ex;
    if (Math.abs(denom) < 1e-12) continue;
    const t = ((a.x - from.x) * ey - (a.y - from.y) * ex) / denom;
    const u = Math.abs(ex) > Math.abs(ey)
      ? (from.x + dir.x * t - a.x) / ex
      : (from.y + dir.y * t - a.y) / ey;
    if (t > 0 && u >= 0 && u <= 1 && t < bestT) {
      bestT = t;
      best = { x: from.x + dir.x * t, y: from.y + dir.y * t };
    }
  }
  return best;
}
