/**
 * View-layer types.
 *
 * Screen space is device-independent CSS pixels, origin top-left, y down —
 * the same y-down convention as world space, so there is never a flip
 * between the two, only a scale and a translate.
 *
 * This file contains types only. No functions, no classes, no constants.
 */

/** Screen-space point, CSS pixels, y down. Distinct type from world `Point` so the two are never mixed up by accident. */
export interface ScreenPoint {
  sx: number;
  sy: number;
}

/**
 * World -> screen is: quarter turn, then scale, then translate. With `turns`
 * at 0 — the usual case — that is just
 *
 *   sx = x * scale + tx
 *   sy = y * scale + ty
 *
 * Keep it invertible and explicit — `screenToWorld` is just the algebraic
 * inverse of this, never a separately-maintained matrix.
 */
export interface Viewport {
  readonly scale: number; // screen px per inch
  readonly tx: number; // screen px
  readonly ty: number;
  readonly width: number; // canvas size in px
  readonly height: number;
  /**
   * Quarter turns anticlockwise on screen, 0–3. Turning the paper on the
   * table: a view setting, never a change to the pattern.
   *
   * Restricted to quarter turns on purpose. They map axes to axes with 0s and
   * 1s, so `screenToWorld` stays the *exact* algebraic inverse of
   * `worldToScreen` — no accumulated float drift, no second matrix to keep in
   * sync, and a world-axis grid stays a screen-axis grid.
   */
  readonly turns: number;
}
