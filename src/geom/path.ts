/**
 * Closed-path construction, iteration and measurement.
 *
 * CLOSURE RULE: every path-producing function in `geom/` (`fromPoints`,
 * `reverse`, `mat.applyToPath`) emits an explicit final segment whose
 * `to` equals `start`, so `segments` covers the whole ring and every boundary
 * point has a `PathLocation`. Readers stay tolerant: each normalises its input
 * through `ensureClosed`, which appends a straight closing line where one is
 * missing. So a square is 4 segments; `vertices()` returns 4 points (no
 * duplicate closing vertex); `edges()[i].segIndex === i` on a polygon but not
 * once cubics are present (read the tag); `toSvgD()` drops the final `L` and
 * relies on `Z`.
 *
 * Coordinates are whatever space the path's owner declares. Every function is
 * pure.
 */

import type { Path, PathLocation, Point, Segment, Winding } from './types';
import { clamp01, copy, len, lerp, nearlyEqual, sub } from './vec';
import { FLATTEN_TOL } from './eps';
import { evalCubic, flattenCubic, tangentAt } from './bezier';

/**
 * True when the path already ends with an explicit `line` back to `start`,
 * i.e. it is in the canonical form described at the top of this file.
 */
export function isExplicitlyClosed(path: Path): boolean {
  const last = path.segments[path.segments.length - 1];
  if (last === undefined) return false;
  return nearlyEqual(last.to, path.start);
}

/**
 * Canonical form: the same ring, guaranteed to end with a segment whose `to`
 * is `start`. Returns the input unchanged when it already does, so this is
 * cheap to call defensively.
 *
 * If the ring already ends at `start` via a *cubic* segment, that counts — the
 * curve closes the ring on its own and no straight segment is appended.
 */
export function ensureClosed(path: Path): Path {
  if (path.segments.length === 0) return path;
  if (isExplicitlyClosed(path)) return path;
  return { start: path.start, segments: [...path.segments, { kind: 'line', to: path.start }] };
}

/**
 * Line segments through `pts`, **open** — the segments of a polyline stretch, with
 * `pts[0]` as the implied start.
 *
 * The open counterpart of `fromPoints`, which appends the closing edge — right
 * for an outline, wrong for a stretch of one: a stretch built with `fromPoints`
 * doubles back on itself when spliced.
 */
export function lineRun(pts: readonly Point[]): Segment[] {
  return pts.slice(1).map((q) => ({ kind: 'line', to: { x: q.x, y: q.y } }) as Segment);
}

/**
 * Build a closed polygon from its corners. `pts[0]` becomes `start`, the rest
 * become line segments, and a final line segment closes the ring back to
 * `pts[0]` per the closure rule above.
 *
 * A trailing point equal to `pts[0]` is treated as the caller having written
 * the closing vertex out longhand and is dropped, so `fromPoints([a,b,c])` and
 * `fromPoints([a,b,c,a])` produce the same path.
 */
export function fromPoints(pts: readonly Point[]): Path {
  let corners = pts;
  const first = corners[0];
  const last = corners[corners.length - 1];
  if (first !== undefined && last !== undefined && corners.length > 1 && nearlyEqual(first, last)) {
    corners = corners.slice(0, -1);
  }
  const start = corners[0];
  if (start === undefined || corners.length < 2) {
    throw new Error('fromPoints: need at least 2 distinct points to make a path');
  }
  const segments: Segment[] = [];
  for (let i = 1; i < corners.length; i++) {
    segments.push({ kind: 'line', to: copy(corners[i]!) });
  }
  segments.push({ kind: 'line', to: copy(start) });
  return { start: copy(start), segments };
}

/**
 * Start point of `segments[i]`: the previous segment's `to`, or `start` for
 * `i === 0`.
 *
 * Indices are into the *closed* ring, so on a path that omits its closing
 * segment `i === segments.length` legally names the implicit closing edge.
 */
export function segmentStart(path: Path, i: number): Point {
  const closed = ensureClosed(path);
  if (!Number.isInteger(i) || i < 0 || i >= closed.segments.length) {
    throw new RangeError(`segmentStart: segment index ${i} out of range (0..${closed.segments.length - 1})`);
  }
  if (i === 0) return copy(closed.start);
  return copy(closed.segments[i - 1]!.to);
}

/**
 * The ring's corner points, in order, with no duplicate closing vertex: a
 * square gives 4 points regardless of whether the input carried its explicit
 * closing segment.
 *
 * These are **anchor** points — the ends of segments — not a polyline
 * approximation. A cubic contributes only its endpoint, so `vertices` is what
 * callers want: the ring's corners, once each.
 * Anything that needs the *shape* of a curve wants `flatten` instead.
 */
export function vertices(path: Path): Point[] {
  const closed = ensureClosed(path);
  const out: Point[] = [copy(closed.start)];
  for (const seg of closed.segments) {
    // Both kinds end at `to`; a cubic's control points are not anchors.
    out.push(copy(seg.to));
  }
  // Drop the closing vertex: it is the same point as `start`, and every
  // consumer (shoelace, ray cast, bbox) wraps around on its own.
  const last = out[out.length - 1];
  if (out.length > 1 && last !== undefined && nearlyEqual(last, out[0]!)) out.pop();
  return out;
}

/**
 * The ring as straight edges, in order, each tagged with the segment it came
 * from.
 *
 * For a path of lines this is one edge per segment and
 * `edges(path)[i].segIndex === i`. A cubic contributes **several** edges — its
 * flattened chords — all carrying the same `segIndex`, so that identity does
 * not hold once curves are present: read the index from the tag.
 *
 * The closing edge is included, because the closure rule makes it a real
 * segment.
 */
export function edges(
  path: Path,
  tol: number = FLATTEN_TOL,
): { a: Point; b: Point; segIndex: number }[] {
  const closed = ensureClosed(path);
  const out: { a: Point; b: Point; segIndex: number }[] = [];
  let from = closed.start;
  for (let i = 0; i < closed.segments.length; i++) {
    const seg = closed.segments[i]!;
    switch (seg.kind) {
      case 'line':
        out.push({ a: copy(from), b: copy(seg.to), segIndex: i });
        break;
      case 'cubic': {
        let prev = from;
        for (const pt of flattenCubic({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to }, tol)) {
          out.push({ a: copy(prev), b: copy(pt), segIndex: i });
          prev = pt;
        }
        break;
      }
    }
    from = seg.to;
  }
  return out;
}

/**
 * The point at `loc`. `t` is clamped to `[0, 1]`: a projection or a rounding
 * step can hand back `1 + 1e-16`, and a float ulp must not extrapolate off the
 * end of a segment.
 */
export function pointAt(path: Path, loc: PathLocation): Point {
  const closed = ensureClosed(path);
  const seg = closed.segments[loc.segIndex];
  if (seg === undefined) {
    throw new RangeError(`pointAt: segment index ${loc.segIndex} out of range (0..${closed.segments.length - 1})`);
  }
  const t = clamp01(loc.t);
  const from = segmentStart(closed, loc.segIndex);
  switch (seg.kind) {
    case 'line':
      return lerp(from, seg.to, t);
    case 'cubic':
      return evalCubic({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to }, t);
  }
}

/**
 * The ring as a polyline, accurate to `tol` inches.
 *
 * This is the workhorse behind every *measurement* of a path — area, bounding
 * box, containment. `vertices` cannot serve that purpose once curves exist,
 * because chording a curve would under-report its area and miss the parts of
 * it that bulge outside its anchors.
 *
 * Like `vertices`, the closing point is dropped: consumers wrap around on
 * their own.
 */
export function flatten(path: Path, tol: number = FLATTEN_TOL): Point[] {
  const closed = ensureClosed(path);
  const out: Point[] = [copy(closed.start)];
  let from = closed.start;
  for (const seg of closed.segments) {
    switch (seg.kind) {
      case 'line':
        out.push(copy(seg.to));
        break;
      case 'cubic':
        out.push(...flattenCubic({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to }, tol));
        break;
    }
    from = seg.to;
  }
  const last = out[out.length - 1];
  if (out.length > 1 && last !== undefined && nearlyEqual(last, out[0]!)) out.pop();
  return out;
}

/**
 * The same walk, but with the ring closed — the first point repeated at the end.
 *
 * What anything **drawing** a piece wants, as against measuring one. `flatten` drops the
 * closing point because area and containment want each vertex once; handed straight to a
 * polyline, it leaves the last edge of every piece undrawn — a gap that reads as a draft
 * error rather than a drawing one.
 */
export function ring(path: Path, tol: number = FLATTEN_TOL): Point[] {
  const out = flatten(path, tol);
  const first = out[0];
  if (first !== undefined) out.push(copy(first));
  return out;
}

// -- open runs of segments -----------------------------------------------------
//
// The functions below measure a bare `Segment[]` run rather than a closed
// `Path` — the shape a seam is built up in one stretch at a time, before it is
// stitched into a piece's ring.

/**
 * The direction a run of segments is travelling when it arrives.
 *
 * Taken from the curve itself rather than from the chord, so a stretch asking
 * to continue smoothly really does continue: matching the chord would leave a
 * corner of exactly the amount the last segment curved.
 */
export function endTangent(start: Point, segments: readonly Segment[]): Point {
  let from = start;
  let dir: Point = { x: 0, y: 0 };
  for (const seg of segments) {
    dir = seg.kind === 'line' ? sub(seg.to, from) : tangentAt({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to }, 1);
    from = seg.to;
  }
  return dir;
}

/** The direction a run of segments leaves in. The mirror of `endTangent`. */
export function startTangent(start: Point, segments: readonly Segment[]): Point {
  const first = segments[0];
  if (first === undefined) return { x: 0, y: 0 };
  if (first.kind === 'line') return sub(first.to, start);
  return tangentAt({ p0: start, c1: first.c1, c2: first.c2, p3: first.to }, 0);
}

/**
 * How far a stretch strays from the straight line between its ends, in inches.
 *
 * The number a tailor would read off a seam laid against a rule, and the one
 * that says whether a run meant to be straight really is.
 */
export function deviationFromChord(start: Point, segments: readonly Segment[]): number {
  const last = segments[segments.length - 1];
  if (last === undefined) return 0;
  const chord = sub(last.to, start);
  const span = len(chord);
  if (span < 1e-12) return 0;

  let worst = 0;
  let from = start;
  for (const seg of segments) {
    for (let i = 0; i <= 32; i++) {
      const q =
        seg.kind === 'line'
          ? lerp(from, seg.to, i / 32)
          : evalCubic({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to }, i / 32);
      const off = Math.abs((q.x - start.x) * chord.y - (q.y - start.y) * chord.x) / span;
      if (off > worst) worst = off;
    }
    from = seg.to;
  }
  return worst;
}

/** Axis-aligned bounding box of the flattened ring. */
export function bbox(path: Path): { min: Point; max: Point } {
  const vs = flatten(path);
  const first = vs[0];
  if (first === undefined) throw new Error('bbox: path has no vertices');
  let minX = first.x;
  let minY = first.y;
  let maxX = first.x;
  let maxY = first.y;
  for (const v of vs) {
    if (v.x < minX) minX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.x > maxX) maxX = v.x;
    if (v.y > maxY) maxY = v.y;
  }
  return { min: { x: minX, y: minY }, max: { x: maxX, y: maxY } };
}

/**
 * Shoelace area of the flattened ring.
 *
 * Sign convention, which matters because the y-axis points down: the formula
 * `sum(x_i * y_{i+1} - x_{i+1} * y_i) / 2` is positive for counter-clockwise
 * rings in a y-up frame. Flipping y flips the sign, so **here a positive
 * signed area means the ring is clockwise as drawn on screen** — see
 * `winding()`. A mirror transform negates this, so a mirrored piece needs its
 * winding re-normalised or tracked — point-in-path inverts otherwise.
 */
export function signedArea(path: Path): number {
  const vs = flatten(path);
  let sum = 0;
  for (let i = 0; i < vs.length; i++) {
    const a = vs[i]!;
    const b = vs[(i + 1) % vs.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
}

/**
 * Winding direction as it appears on screen. See `signedArea` for why
 * positive area is clockwise in this y-down frame.
 *
 * A degenerate (zero-area, self-cancelling) ring has no meaningful winding;
 * it is reported as `'cw'` rather than throwing, because callers use this to
 * compare two paths, not to validate one.
 */
export function winding(path: Path): Winding {
  return signedArea(path) >= 0 ? 'cw' : 'ccw';
}

/**
 * Same geometry, opposite direction — so `signedArea` negates and `winding`
 * flips, while `bbox` and `pointInPath` are unchanged.
 *
 * Works on the closed ring, and the result is closed too: reversing
 * `start -> p1 -> ... -> pn -> start` gives `start -> pn -> ... -> p1 ->
 * start`, whose final segment again ends at `start`.
 */
export function reverse(path: Path): Path {
  const closed = ensureClosed(path);
  const n = closed.segments.length;
  if (n === 0) return { start: copy(closed.start), segments: [] };

  // Endpoint of segment i, indexed so points[i] is the *start* of segment i.
  const points: Point[] = [closed.start];
  for (const seg of closed.segments) points.push(seg.to);

  const segments: Segment[] = [];
  for (let j = 0; j < n; j++) {
    const src = closed.segments[n - 1 - j]!;
    const to = copy(points[n - 1 - j]!);
    switch (src.kind) {
      case 'line':
        segments.push({ kind: 'line', to });
        break;
      case 'cubic':
        // Reversing a cubic is exact: walk the control net backwards.
        segments.push({ kind: 'cubic', c1: copy(src.c2), c2: copy(src.c1), to });
        break;
    }
  }
  return { start: copy(points[n]!), segments };
}

/**
 * Same, for an **open** run: reversed, and left open.
 *
 * `reverse` is for closed rings and re-closes what it is given, which is wrong
 * for a seam that has to be walked backwards to close a ring around it, and
 * wrong for a stretch of edge cut out of a longer run. Cubic control points
 * swap, exactly as they do there.
 */
export function reverseRun(path: Path): Path {
  const anchors: Point[] = [path.start, ...path.segments.map((s) => s.to)];
  const segments: Segment[] = [];
  for (let i = path.segments.length - 1; i >= 0; i--) {
    const seg = path.segments[i]!;
    const to = copy(anchors[i]!);
    segments.push(
      seg.kind === 'line' ? { kind: 'line', to } : { kind: 'cubic', c1: copy(seg.c2), c2: copy(seg.c1), to },
    );
  }
  return { start: copy(anchors[anchors.length - 1]!), segments };
}

/**
 * Even-odd ray cast against the flattened ring.
 *
 * Casts a ray in +x from `p` and counts crossings. The half-open comparison
 * `(a.y > p.y) !== (b.y > p.y)` is what makes this robust: each edge owns its
 * lower endpoint and not its upper one, so a ray passing exactly through a
 * vertex is counted once, not twice or zero times.
 *
 * Points lying exactly *on* the boundary are undefined — the answer depends on
 * float rounding. Callers that need "on the edge" should use
 * `intersect.closestOnPath` and compare the distance to a tolerance.
 */
export function pointInPath(path: Path, p: Point): boolean {
  const vs = flatten(path);
  let inside = false;
  for (let i = 0; i < vs.length; i++) {
    const a = vs[i]!;
    const b = vs[(i + 1) % vs.length]!;
    if (a.y > p.y !== b.y > p.y) {
      const xCross = a.x + ((p.y - a.y) / (b.y - a.y)) * (b.x - a.x);
      if (p.x < xCross) inside = !inside;
    }
  }
  return inside;
}

/**
 * SVG path data for the renderer, always terminated with `Z`.
 *
 * The canonical explicit closing segment is skipped when it is a straight line
 * back to `start`, because `Z` already draws it — emitting both would give the
 * renderer a zero-length final segment and a doubled corner join.
 */
export function toSvgD(path: Path): string {
  const closed = ensureClosed(path);
  const parts: string[] = [`M ${svgNum(closed.start.x)} ${svgNum(closed.start.y)}`];
  const n = closed.segments.length;
  for (let i = 0; i < n; i++) {
    const seg = closed.segments[i]!;
    const isRedundantClosingLine = i === n - 1 && seg.kind === 'line' && nearlyEqual(seg.to, closed.start);
    if (isRedundantClosingLine) break;
    switch (seg.kind) {
      case 'line':
        parts.push(`L ${svgNum(seg.to.x)} ${svgNum(seg.to.y)}`);
        break;
      case 'cubic':
        parts.push(
          `C ${svgNum(seg.c1.x)} ${svgNum(seg.c1.y)} ${svgNum(seg.c2.x)} ${svgNum(seg.c2.y)} ${svgNum(seg.to.x)} ${svgNum(seg.to.y)}`,
        );
        break;
    }
  }
  parts.push('Z');
  return parts.join(' ');
}

/** Trim float noise out of emitted SVG: rounded to 1e-6, far below any pixel, and -0 read as 0. */
export function svgNum(v: number): number {
  const r = Math.round(v * 1e6) / 1e6;
  return Object.is(r, -0) ? 0 : r;
}
