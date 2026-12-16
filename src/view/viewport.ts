/**
 * Viewport maths — world (inches, y down) <-> screen (CSS px, y down).
 *
 * A `Viewport` is deliberately **not** a general affine matrix: it is a
 * **quarter turn**, a uniform scale and a translate, so `screenToWorld` can be
 * the exact algebraic inverse of `worldToScreen` rather than a second matrix
 * kept in sync by hand. With `turns` at 0 it reduces to
 *
 *   sx = x * scale + tx        x = (sx - tx) / scale
 *   sy = y * scale + ty        y = (sy - ty) / scale
 *
 * Quarter turns and not arbitrary rotation, for three reasons that all matter
 * here: they are exact in floating point (the matrix is 0s and 1s, so a turn
 * and its inverse compose back to the identity with no drift); a world-axis
 * grid stays a screen-axis grid, so the grid renderer needs no rotated case;
 * and the visible world region stays an axis-aligned rectangle. A general
 * rotation loses all three. Turning the paper 90° to look along a trouser leg
 * is the actual need, and it is exactly what quarter turns give.
 *
 * Every function here is pure and DOM-free: it returns a new `Viewport` and
 * never mutates its input. All of it is unit-tested under Vitest in a node
 * environment, which is why no part of it may touch `document`.
 */

import type { Mat, Point } from '../geom/types';
import type { ScreenPoint, Viewport } from './types';

/**
 * Scale limits, in screen px per **inch**.
 *
 * The lower bound keeps a 16in block at least ~8 px tall so it never vanishes
 * into a dot; the upper bound stops a fast wheel spin from pushing the
 * translate into a range where float precision starts to visibly wobble.
 * Clamping here rather than in the wheel handler means *every* zoom path
 * (wheel, fit, programmatic) is protected by the same rule.
 */
export const MIN_SCALE = 0.5;
export const MAX_SCALE = 2540;

/**
 * **The navigation rule, for every surface here and every one added later: PINCH ZOOMS
 * about the cursor, TWO FINGERS DRAGGED PANS.** The tailor's, and it is not a preference
 * about one page — a surface that answers a pinch differently from the others is one the
 * hand has to relearn, and the hand is on a trackpad all day. A plain wheel is a two-finger
 * drag, so it pans; a browser reports a pinch as a ctrl-wheel, so `ctrlKey` is the test.
 * A press and drag pans as well, where a page has nothing else for a drag to mean.
 *
 * Every wheel handler reads its event through `readWheel` below rather than numbers of its
 * own: `ui/app.ts`, `ui/platePanel.ts`, `compare/main.ts` and `plate/plateView.ts` — the
 * last being what the Plate page and the Shaper page both draw on.
 *
 * Zoom sensitivity is in e-folds of zoom per pixel of pinch travel. Pinch gestures report
 * much smaller deltaY per finger-pixel than a two-finger scroll does, so this sits well
 * above what a scroll-driven zoom would want.
 */
export const ZOOM_PER_WHEEL_PX = 0.008;

/** A line-mode wheel tick (Firefox) is worth about this many pixels. */
export const WHEEL_LINE_PX = 16;

/** One wheel event, read by the rule above. */
export interface Wheel {
  /** A pinch (a ctrl-wheel): zoom by `zoom`. Otherwise a two-finger drag: pan by `x`, `y`. */
  readonly pinch: boolean;
  /** The zoom factor this event is worth, above 1 to magnify. */
  readonly zoom: number;
  /** Pixels scrolled, page scrolling's own sign. */
  readonly x: number;
  readonly y: number;
}

export function readWheel(ev: Pick<WheelEvent, 'deltaMode' | 'deltaX' | 'deltaY' | 'ctrlKey'>): Wheel {
  const x = ev.deltaMode === 1 ? ev.deltaX * WHEEL_LINE_PX : ev.deltaX;
  const y = ev.deltaMode === 1 ? ev.deltaY * WHEEL_LINE_PX : ev.deltaY;
  return { pinch: ev.ctrlKey, zoom: Math.exp(-y * ZOOM_PER_WHEEL_PX), x, y };
}

/**
 * Normalise a quarter-turn count into 0–3.
 *
 * Takes any integer, including negatives, so callers can add or subtract turns
 * freely without each one having to think about wrapping.
 */
function normaliseTurns(turns: number): number {
  if (!Number.isFinite(turns)) return 0;
  return ((Math.round(turns) % 4) + 4) % 4;
}

/**
 * Apply `turns` quarter turns anticlockwise (as seen on screen) to a vector.
 *
 * Screen space is y-down, so "anticlockwise on screen" sends +x to -y. One
 * turn therefore maps (x, y) to (y, -x): world *down* becomes screen *right*,
 * which lays a trouser draft on its side with the waist on the left.
 *
 * Exact: every case is a swap and a negation, so `turn(4 - n, turn(n, p))`
 * returns `p` bit for bit.
 */
export function turnVector(turns: number, p: Point): Point {
  switch (normaliseTurns(turns)) {
    case 1:
      return { x: p.y, y: -p.x };
    case 2:
      return { x: -p.x, y: -p.y };
    case 3:
      return { x: -p.y, y: p.x };
    default:
      return { x: p.x, y: p.y };
  }
}

/** The inverse of `turnVector`, and exactly so. */
export function unturnVector(turns: number, p: Point): Point {
  return turnVector(4 - normaliseTurns(turns), p);
}

/** Clamp a candidate scale into `[MIN_SCALE, MAX_SCALE]`; non-finite input falls back to 1. */
function clampScale(scale: number): number {
  if (!Number.isFinite(scale) || scale <= 0) return 1;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

/**
 * A fresh viewport at 1 px per inch with the world origin at the centre of the
 * canvas. "Centred-ish" rather than top-left because world coordinates in a
 * pattern-drafting app are as happily negative as positive.
 */
export function createViewport(width: number, height: number): Viewport {
  const w = sanitiseExtent(width);
  const h = sanitiseExtent(height);
  return { scale: 1, tx: w / 2, ty: h / 2, width: w, height: h, turns: 0 };
}

export function worldToScreen(vp: Viewport, p: Point): ScreenPoint {
  const t = turnVector(vp.turns, p);
  return { sx: t.x * vp.scale + vp.tx, sy: t.y * vp.scale + vp.ty };
}

export function screenToWorld(vp: Viewport, sp: ScreenPoint): Point {
  return unturnVector(vp.turns, {
    x: (sp.sx - vp.tx) / vp.scale,
    y: (sp.sy - vp.ty) / vp.scale,
  });
}

/**
 * Turn the view by `delta` quarter turns, about the centre of the canvas.
 *
 * About the centre rather than the world origin, so the drawing pivots where
 * it is being looked at instead of swinging off the canvas. The scale is kept:
 * this is turning the paper on the table, not re-fitting it.
 */
export function turnBy(vp: Viewport, delta: number): Viewport {
  const centre: ScreenPoint = { sx: vp.width / 2, sy: vp.height / 2 };
  const held = screenToWorld(vp, centre);
  const turns = normaliseTurns(vp.turns + delta);
  const t = turnVector(turns, held);
  return {
    scale: vp.scale,
    tx: centre.sx - t.x * vp.scale,
    ty: centre.sy - t.y * vp.scale,
    width: vp.width,
    height: vp.height,
    turns,
  };
}

/**
 * A viewport showing the whole bbox, centred, with `paddingPx` of empty space
 * on every side.
 *
 * A degenerate bbox (a single point, or zero extent on one axis) has no
 * meaningful "fit" scale on that axis, so that axis is simply ignored; if both
 * axes are degenerate the scale falls back to 1 rather than infinity.
 */
export function fitToContent(
  bbox: { min: Point; max: Point },
  width: number,
  height: number,
  paddingPx: number = 24,
  turns = 0,
): Viewport {
  const w = sanitiseExtent(width);
  const h = sanitiseExtent(height);
  const pad = Number.isFinite(paddingPx) ? Math.max(0, paddingPx) : 0;

  // Never let padding eat the whole canvas: a 1 px window is degenerate but
  // still invertible, which is all the rest of the view layer needs.
  const availW = Math.max(w - 2 * pad, 1);
  const availH = Math.max(h - 2 * pad, 1);

  // Measure the box as it will be SEEN. Under an odd number of quarter turns
  // its width and height swap, and fitting the unturned box would leave a
  // sideways pattern either overflowing or floating in space.
  const seen = turnBox(bbox, turns);
  const contentW = seen.max.x - seen.min.x;
  const contentH = seen.max.y - seen.min.y;

  const candidates: number[] = [];
  if (Number.isFinite(contentW) && contentW > 0) candidates.push(availW / contentW);
  if (Number.isFinite(contentH) && contentH > 0) candidates.push(availH / contentH);
  const scale = clampScale(candidates.length === 0 ? 1 : Math.min(...candidates));

  const cx = (seen.min.x + seen.max.x) / 2;
  const cy = (seen.min.y + seen.max.y) / 2;
  return {
    scale,
    tx: w / 2 - cx * scale,
    ty: h / 2 - cy * scale,
    width: w,
    height: h,
    turns: normaliseTurns(turns),
  };
}

/**
 * Zoom by `factor` about a fixed screen point.
 *
 * The invariant, and the reason wheel-zoom feels right: the world point under
 * `focus` before the zoom is still under `focus` after it. Solve
 * `focus = world * scale' + t'` for the translate instead of scaling the old
 * translate, so the fixed point survives the scale clamp too — when the zoom
 * is clamped the view simply stops zooming rather than sliding sideways.
 */
export function zoomAt(vp: Viewport, focus: ScreenPoint, factor: number): Viewport {
  if (!Number.isFinite(factor) || factor <= 0) return vp;
  const scale = clampScale(vp.scale * factor);
  const t = turnVector(vp.turns, screenToWorld(vp, focus));
  return {
    scale,
    tx: focus.sx - t.x * scale,
    ty: focus.sy - t.y * scale,
    width: vp.width,
    height: vp.height,
    turns: vp.turns,
  };
}

/** Pan by a screen-pixel delta: the content follows the pointer. */
export function panBy(vp: Viewport, dxPx: number, dyPx: number): Viewport {
  if (!Number.isFinite(dxPx) || !Number.isFinite(dyPx)) return vp;
  return { ...vp, tx: vp.tx + dxPx, ty: vp.ty + dyPx };
}

/**
 * Resize the canvas, keeping the world point at the centre of the old canvas
 * at the centre of the new one. Anchoring on the centre rather than the
 * top-left means a window resize does not appear to shove the drawing around.
 */
export function resize(vp: Viewport, width: number, height: number): Viewport {
  const w = sanitiseExtent(width);
  const h = sanitiseExtent(height);
  const centre = turnVector(vp.turns, screenToWorld(vp, { sx: vp.width / 2, sy: vp.height / 2 }));
  return {
    scale: vp.scale,
    tx: w / 2 - centre.x * vp.scale,
    ty: h / 2 - centre.y * vp.scale,
    width: w,
    height: h,
    turns: vp.turns,
  };
}

/**
 * The world-space rectangle currently visible. Used by the grid renderer.
 *
 * All four corners, not just two: under a quarter turn the top-left of the
 * screen is no longer the minimum in world space, and taking two corners would
 * hand the grid an inside-out rectangle and draw nothing.
 */
export function visibleWorldBounds(vp: Viewport): { min: Point; max: Point } {
  return boundsOfPoints([
    screenToWorld(vp, { sx: 0, sy: 0 }),
    screenToWorld(vp, { sx: vp.width, sy: 0 }),
    screenToWorld(vp, { sx: 0, sy: vp.height }),
    screenToWorld(vp, { sx: vp.width, sy: vp.height }),
  ]);
}

/**
 * The whole world -> screen transform as a matrix, for the renderer's root
 * group. Derived from the same `turnVector` the hit-testing uses, so the two
 * cannot drift apart.
 */
export function viewMatrix(vp: Viewport): Mat {
  const ex = turnVector(vp.turns, { x: 1, y: 0 });
  const ey = turnVector(vp.turns, { x: 0, y: 1 });
  return {
    a: ex.x * vp.scale,
    b: ex.y * vp.scale,
    c: ey.x * vp.scale,
    d: ey.y * vp.scale,
    e: vp.tx,
    f: vp.ty,
  };
}

/** The axis-aligned box a box occupies once turned. */
function turnBox(box: { min: Point; max: Point }, turns: number): { min: Point; max: Point } {
  return boundsOfPoints([
    turnVector(turns, box.min),
    turnVector(turns, { x: box.max.x, y: box.min.y }),
    turnVector(turns, { x: box.min.x, y: box.max.y }),
    turnVector(turns, box.max),
  ]);
}

/** The axis-aligned bounding box of a set of points. */
function boundsOfPoints(points: readonly Point[]): { min: Point; max: Point } {
  return {
    min: { x: Math.min(...points.map((p) => p.x)), y: Math.min(...points.map((p) => p.y)) },
    max: { x: Math.max(...points.map((p) => p.x)), y: Math.max(...points.map((p) => p.y)) },
  };
}

/** Canvas extents must be positive and finite; a zero-width canvas would make the centre maths meaningless. */
function sanitiseExtent(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 1;
}
