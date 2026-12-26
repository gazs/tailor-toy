/**
 * Point / vector arithmetic in world space (inches, y down).
 *
 * A `Point` doubles as a vector — there is no separate `Vec` type — so these
 * functions read as either "point arithmetic" or "vector arithmetic"
 * depending on the caller's intent. Every function is pure: inputs are never
 * mutated and a fresh object is always returned.
 *
 * Because the y-axis points **down**, a positive angle rotates +x toward +y,
 * which reads as *clockwise* on screen. Keep that in mind when reasoning about
 * signs from `cross`.
 */

import type { Point } from './types';
import { EPS } from './eps';

export function add(a: Point, b: Point): Point {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y };
}

/**
 * The vector **from `a` to `b`** — `sub(b, a)` with the arguments the way a
 * sentence says them, because the subtraction reads backwards.
 */
export function dir(a: Point, b: Point): Point {
  return sub(b, a);
}

/** A fresh `{x, y}` — for building new geometry out of points someone else owns. */
export function copy(p: Point): Point {
  return { x: p.x, y: p.y };
}

export function scale(a: Point, k: number): Point {
  return { x: a.x * k, y: a.y * k };
}

export function dot(a: Point, b: Point): number {
  return a.x * b.x + a.y * b.y;
}

/**
 * 2D cross product — the z component of the 3D cross product, i.e. the signed
 * area of the parallelogram spanned by `a` and `b`. Positive when `b` is
 * counter-clockwise from `a` in a y-up frame, which is clockwise on screen
 * here. Used for orientation and collinearity tests.
 */
export function cross(a: Point, b: Point): number {
  return a.x * b.y - a.y * b.x;
}

export function lenSq(a: Point): number {
  return a.x * a.x + a.y * a.y;
}

export function len(a: Point): number {
  return Math.hypot(a.x, a.y);
}

export function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Unit vector in the direction of `a`.
 *
 * A zero-length vector has no direction, so rather than returning NaNs that
 * silently poison downstream arithmetic this returns the zero vector. Callers
 * that care must check the length themselves.
 */
export function normalize(a: Point): Point {
  const l = len(a);
  if (l < EPS) return { x: 0, y: 0 };
  return { x: a.x / l, y: a.y / l };
}

/** Direction from a to b, with the same short-vector policy as normalize. */
export function unitDirection(a: Point, b: Point): Point {
  return normalize(sub(b, a));
}

/** Linear interpolation; `t === 0` gives `a`, `t === 1` gives `b`. Not clamped. */
export function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Rotate `p` about the origin by `angleRad` (positive = +x toward +y). */
export function rotate(p: Point, angleRad: number): Point {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}

/**
 * True when `a` and `b` are within `eps` of each other, measured as an actual
 * distance rather than component-wise, so the tolerance region is a disc and
 * does not depend on the axis alignment of the difference.
 */
export function nearlyEqual(a: Point, b: Point, eps: number = EPS): boolean {
  return dist(a, b) <= eps;
}

/** `t` clamped to `[0, 1]`. Throws on a non-finite `t`, which clamping would hide. */
export function clamp01(t: number): number {
  if (!Number.isFinite(t)) throw new RangeError(`parameter t must be finite, got ${t}`);
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

/** An angle in radians brought into `[-π, π]`. */
export function wrapAngle(a: number): number {
  let x = a;
  while (x > Math.PI) x -= 2 * Math.PI;
  while (x < -Math.PI) x += 2 * Math.PI;
  return x;
}
