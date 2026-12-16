/**
 * Measure tool: drag a line and read off its length.
 *
 * The most-used tool in a drafting application and the only one here that
 * changes nothing — `ToolContext` gives a tool no way to touch the scene, and
 * a measurement is a look, not an edit.
 *
 * The measurement stays on screen after the drag ends so it can be read at
 * leisure; the next drag replaces it, and Escape clears it.
 *
 * No DOM here: the tool is handed events, it does not listen for them.
 */

import { screenToWorld } from '../view/viewport';
import type { Point } from '../geom/types';
import { measurementLabel } from '../view/render';
import type { Tool, ToolContext } from './types';

interface DragState {
  readonly from: Point;
  /** The last point measured to, so pointerup can leave the line where it ended. */
  to: Point;
}

export function createMeasureTool(): Tool {
  let drag: DragState | null = null;

  function show(from: Point, to: Point, ctx: ToolContext): void {
    ctx.setOverlay({ kind: 'measure', a: from, b: to });
    ctx.setStatus(measurementLabel(from, to));
  }

  return {

    onPointerDown(p, ctx) {
      const from = screenToWorld(ctx.viewport, p);
      // A fresh drag replaces whatever was left on screen.
      drag = { from, to: from };
      show(from, from, ctx);
    },

    onPointerMove(p, ctx) {
      const d = drag;
      if (d === null) return;
      d.to = screenToWorld(ctx.viewport, p);
      show(d.from, d.to, ctx);
    },

    onPointerUp(p, ctx) {
      const d = drag;
      drag = null;
      if (d === null) return;
      // Keep it up rather than clearing: a measurement you cannot still read
      // after letting go is not much use. Nothing clears the overlay until the
      // next drag, a tool switch, or Escape.
      show(d.from, screenToWorld(ctx.viewport, p), ctx);
    },

    onCancel(ctx) {
      drag = null;
      ctx.setOverlay(null);
      ctx.setStatus(null);
    },
  };
}
