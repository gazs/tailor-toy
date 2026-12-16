/**
 * 2x3 affine matrices, in the SVG/canvas column-vector layout documented on
 * `Mat` in `types.ts`:
 *
 *   [ a  c  e ]   [x]
 *   [ b  d  f ] * [y]      x' = a*x + c*y + e
 *   [ 0  0  1 ]   [1]      y' = b*x + d*y + f
 *
 * Every function is pure. Because the y-axis points down, a positive rotation
 * angle turns +x toward +y, which looks clockwise on screen.
 */

import type { Mat, Path, Point, Segment } from './types';
import { EPS } from './eps';
import { svgNum as n } from './path';

export const IDENTITY: Mat = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/**
 * Matrix product `outer · inner`.
 *
 * **Argument order is load-bearing: `inner` is applied FIRST, then `outer`.**
 * That is, for every point `p`:
 *
 *   apply(multiply(outer, inner), p) === apply(outer, apply(inner, p))
 *
 * So composing "scale then translate" is `multiply(translate, scale)` — the
 * transforms read right-to-left, exactly as in the matrix algebra and exactly
 * as nested SVG `transform` attributes compose. Putting a new transform on the
 * *world* side of an existing one means `multiply(newWorldSide, piece.transform)`.
 */
export function multiply(outer: Mat, inner: Mat): Mat {
  return {
    a: outer.a * inner.a + outer.c * inner.b,
    b: outer.b * inner.a + outer.d * inner.b,
    c: outer.a * inner.c + outer.c * inner.d,
    d: outer.b * inner.c + outer.d * inner.d,
    e: outer.a * inner.e + outer.c * inner.f + outer.e,
    f: outer.b * inner.e + outer.d * inner.f + outer.f,
  };
}

/** Determinant of the linear (2x2) part. Negative means the transform mirrors. */
export function determinant(m: Mat): number {
  return m.a * m.d - m.b * m.c;
}

/**
 * Inverse transform, or `null` when the matrix is singular (`|det| < EPS`) and
 * therefore has no inverse — a collapsed scale, for instance. Callers must
 * handle the null rather than assume invertibility.
 */
export function invert(m: Mat): Mat | null {
  const det = determinant(m);
  if (Math.abs(det) < EPS) return null;
  return {
    a: m.d / det,
    b: -m.b / det,
    c: -m.c / det,
    d: m.a / det,
    // The inverse translation is -(linear^-1) applied to (e, f), expanded.
    e: (m.c * m.f - m.d * m.e) / det,
    f: (m.b * m.e - m.a * m.f) / det,
  };
}

export function apply(m: Mat, p: Point): Point {
  return {
    x: m.a * p.x + m.c * p.y + m.e,
    y: m.b * p.x + m.d * p.y + m.f,
  };
}

/**
 * Transform a **direction**: the linear part only, with the translation left
 * out.
 *
 * A tangent is a difference of two points, so translating it would be wrong —
 * `apply` to a tangent gives a vector that has been slid across the plane. The
 * distinction matters wherever two pieces are compared after one has been moved
 * onto the other: see `draft/joins.ts`, which measures the angle between two
 * seams' tangents at a join.
 */
export function applyToVector(m: Mat, v: Point): Point {
  return { x: m.a * v.x + m.c * v.y, y: m.b * v.x + m.d * v.y };
}

/**
 * Transform every point of a path: the start point, each segment's endpoint,
 * and both control points of any cubic. Affine maps commute with Bézier
 * evaluation, so transforming the control net transforms the curve exactly.
 *
 * Closure is preserved: if the input's last segment ends at `start`, so does
 * the output's, because both endpoints go through the same map.
 */
export function applyToPath(m: Mat, path: Path): Path {
  const segments: Segment[] = path.segments.map((seg): Segment => {
    switch (seg.kind) {
      case 'line':
        return { kind: 'line', to: apply(m, seg.to) };
      case 'cubic':
        return {
          kind: 'cubic',
          c1: apply(m, seg.c1),
          c2: apply(m, seg.c2),
          to: apply(m, seg.to),
        };
    }
  });
  return { start: apply(m, path.start), segments };
}

export function fromTranslate(dx: number, dy: number): Mat {
  return { a: 1, b: 0, c: 0, d: 1, e: dx, f: dy };
}

/** Rotation about the origin by `angleRad` (positive = +x toward +y). */
export function fromRotate(angleRad: number): Mat {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return { a: c, b: s, c: -s, d: c, e: 0, f: 0 };
}

/** Rotation about `centre`: `translate(c) · rotate(angle) · translate(-c)`. */
export function fromRotateAbout(centre: Point, angleRad: number): Mat {
  return multiply(
    fromTranslate(centre.x, centre.y),
    multiply(fromRotate(angleRad), fromTranslate(-centre.x, -centre.y)),
  );
}

export function fromScale(sx: number, sy: number): Mat {
  return { a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 };
}

/**
 * Reflection in the infinite line through `p` and `q`. Determinant is -1, so
 * this flips winding — bake it into a piece and `signedArea` changes sign.
 *
 * Built as `translate(p) · R · translate(-p)` where `R` reflects in the line
 * through the origin with unit direction `(ux, uy)`:
 *
 *   R = [ ux^2 - uy^2      2*ux*uy   ]
 *       [   2*ux*uy      uy^2 - ux^2 ]
 *
 * Throws if `p` and `q` coincide: two identical points do not define a line,
 * and returning the identity there would silently produce a non-mirroring
 * "mirror".
 */
export function reflectAcross(p: Point, q: Point): Mat {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const l = Math.hypot(dx, dy);
  if (l < EPS) {
    throw new Error('reflectAcross: p and q are the same point, so they do not define a line');
  }
  const ux = dx / l;
  const uy = dy / l;
  const a = ux * ux - uy * uy;
  const b = 2 * ux * uy;
  const linear: Mat = { a, b, c: b, d: -a, e: 0, f: 0 };
  return multiply(fromTranslate(p.x, p.y), multiply(linear, fromTranslate(-p.x, -p.y)));
}

/**
 * Serialise for an SVG `transform` attribute. Values are rounded to 1e-6
 * (well under a micrometre in world units, and far finer than any screen
 * pixel) purely to keep the emitted DOM readable and free of `1e-17` noise
 * from composed rotations.
 */
export function toSvgMatrix(m: Mat): string {
  return `matrix(${n(m.a)},${n(m.b)},${n(m.c)},${n(m.d)},${n(m.e)},${n(m.f)})`;
}
