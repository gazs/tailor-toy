/**
 * **A sheet of paper for a draft that has no plate to be framed against.**
 *
 * Drafts declare `source.plateUnframed` — LAB's lounge and its sleeves, SRJM's sleeve —
 * because their only drawing is a photograph of hand-worked paper taken at an angle,
 * and a perspective distortion is not a scale and an offset. They have points and pieces all
 * the same, and both the shaper and the tracer are worth having on them: those are exactly the
 * drafts where every shape figure is a guess with nothing to judge it against, so a shaper laid
 * by hand or a line drawn by hand is the only evidence there could be.
 *
 * What comes back is **not a claim about any drawing**. There is none under it. It is the
 * draft's own extent at a hundred pixels to the unit with a few units of margin, y flipped
 * once because pixels count downwards — so that everything downstream can ask the frame what
 * an inch is worth and get the same kind of answer a committed frame gives.
 *
 * `plate: ''` is deliberate: a `PlateFrame` names the image it was fitted to, and this was
 * fitted to nothing.
 */

import type { DraftModule } from '../draft/registry';
import type { PlateFrame } from '../view/plateFrame';

/** How big a made sheet draws the draft, and how much paper is left round it. */
const PX_PER_UNIT = 100;
const MARGIN = 3;

/** The draft's own extent, in its own units, with the origin always inside it. */
function bounds(m: DraftModule<unknown>): { x0: number; x1: number; y0: number; y1: number } {
  const pts = m.points(m.exampleMeasures);
  const xs = pts.map((p) => p.at.x);
  const ys = pts.map((p) => p.at.y);
  return { x0: Math.min(...xs, 0), x1: Math.max(...xs, 0), y0: Math.min(...ys, 0), y1: Math.max(...ys, 0) };
}

export function madeFrame(m: DraftModule<unknown>): PlateFrame {
  const b = bounds(m);
  return {
    plate: '',
    sx: PX_PER_UNIT,
    bx: (MARGIN - b.x0) * PX_PER_UNIT,
    sy: -PX_PER_UNIT,
    by: (MARGIN + b.y1) * PX_PER_UNIT,
    from: 'no plate can be laid under this draft — a sheet of paper at its own size, not a fit',
  };
}

/** How big that sheet is, for a view to fit to when there is no image to measure. */
export function madeExtent(m: DraftModule<unknown>): readonly [number, number] {
  const b = bounds(m);
  return [(b.x1 - b.x0 + 2 * MARGIN) * PX_PER_UNIT, (b.y1 - b.y0 + 2 * MARGIN) * PX_PER_UNIT];
}
