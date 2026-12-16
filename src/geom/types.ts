/**
 * Core geometry types.
 *
 * Conventions used everywhere in this codebase:
 *  - World units are **inches**.
 *  - The y-axis points **down** (screen convention), matching SVG/canvas, so the
 *    view layer never has to flip coordinates.
 *  - Angles are in **radians** unless a name says otherwise (e.g. a UI readout
 *    in degrees), and follow the mathematical positive-angle direction *in this
 *    y-down frame* — i.e. a positive angle rotates from +x toward +y, which
 *    looks clockwise on screen.
 *
 * This file contains types only. No functions, no classes, no constants.
 */

/** World-space point, inches, y down. */
export interface Point {
  x: number;
  y: number;
}

/**
 * Affine 2x3 matrix, in the same column-vector convention as SVG/canvas:
 *
 *   [ a  c  e ]   [x]
 *   [ b  d  f ] * [y]
 *   [ 0  0  1 ]   [1]
 *
 * i.e. `x' = a*x + c*y + e`, `y' = b*x + d*y + f`. This is the layout SVG's
 * `matrix(a, b, c, d, e, f)` transform attribute and canvas's `setTransform`
 * both expect directly, so a `Mat` can be written straight into either without
 * transposing.
 */
export interface Mat {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

/**
 * One drawing command, ending at `to`. The starting point of a segment is
 * implicit: it is the previous segment's `to`, or the path's `start` for the
 * first segment.
 * `cubic` is a cubic Bézier with control points `c1`, `c2`.
 */
export type Segment =
  | { kind: 'line'; to: Point }
  | { kind: 'cubic'; c1: Point; c2: Point; to: Point };

/**
 * A closed subpath. `start` is the first vertex; each segment ends at `to`,
 * so segment `i`'s starting point is segment `i - 1`'s `to` (or `start` when
 * `i === 0`).
 *
 * Closure is **explicit**: every path `geom/` produces ends with a segment
 * whose `to` equals `start`, so every point on the boundary has a
 * `PathLocation`. Readers tolerate a path that omits it — `path.ts#ensureClosed`
 * closes it with a straight line — see the closure rule in `path.ts`.
 *
 * A `Path`'s data (`start`, `segments`) is in whatever coordinate space its
 * owner declares (see `Piece.path` in `model/types.ts`, which is local
 * space); `Path` itself is coordinate-space agnostic.
 */
export interface Path {
  readonly start: Point;
  readonly segments: readonly Segment[];
}

/**
 * A position along a path: the index of a segment in `Path.segments`, and a
 * parameter `t` in `[0, 1]` along that segment (0 = the segment's start
 * point, 1 = the segment's `to`). For a `line` segment this is a simple
 * linear interpolation parameter; for `cubic` it is the Bézier parameter.
 */
export interface PathLocation {
  segIndex: number;
  t: number;
}

/** Winding direction of a closed path, e.g. from a signed-area computation. */
export type Winding = 'cw' | 'ccw';
