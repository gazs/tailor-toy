/**
 * Overlay types.
 *
 * An `Overlay` is transient tool feedback drawn above all pieces: a measure
 * line, an inspect ring. It is never part of the `Scene` — see
 * `ToolContext.setOverlay` in `tools/types.ts`.
 *
 * This file contains types only. No functions, no classes, no constants.
 * `view/render.ts` renders overlays; `tools/*.ts` produce them.
 */

import type { Point } from '../geom/types';

/**
 * Discriminated union of all tool-feedback overlays.
 *
 * **All coordinates here are world space (inches)**, never screen space — the
 * renderer applies the viewport transform, exactly as it does for pieces, so
 * an overlay stays glued to the geometry while panning and zooming.
 *
 * Extend with a new `kind` if a tool needs feedback that does not fit — do
 * not repurpose an existing one.
 */
export type Overlay =
  /**
   * Measure tool: a line from where the drag began to where the pointer is,
   * with its length written alongside. The renderer computes the length from
   * the two points, so the number on screen can never disagree with the line
   * that is drawn.
   */
  | { kind: 'measure'; a: Point; b: Point }
  /**
   * Inspect tool: a ring round the drafted point whose instruction is being read, with
   * its id beside it.
   *
   * The id is drawn on the canvas as well as shown in the panel, because the panel
   * scrolls and the whole point of the mode is knowing *which* dot you are reading.
   */
  | { kind: 'inspectPick'; at: Point; label: string };
