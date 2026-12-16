/**
 * **The one edge of this coat that is lifted off the engraving itself** — the bottom of
 * the forepart, F along the hem and round to the top button at 41.
 *
 * The machinery is `src/draft/plateTrace.ts` and its header says when to reach for it:
 * last of four, for a run the book draws and does not describe. This is that case.
 * p. 109 gives the front edge four words — *"Shape the lapel and front edge as
 * indicated"* — and says of the bottom only that C and F sit a little above the line
 * squared from 4, *"which gives a certain rounded contour to the bottom edge."* Where
 * the round starts, how tight it is and how the hem runs into it are in the drawing and
 * nowhere else.
 *
 * The trace comes from `scripts/plate-follow.py` over the plate's landmark file:
 *
 *     python3 scripts/plate-follow.py docs/sources/mtoc/hacking-jacket/landmarks.json \
 *         --through F,M,41 --window 8 \
 *         --out docs/sources/mtoc/hacking-jacket/hem-front-edge-trace.json \
 *         --name "the drawn bottom edge and front edge, F through M and round to 41"
 *
 * **`--window 8` is the whole of it.** The walker predicts from a straight-line fit to its
 * last `window` samples, and the default 24 fits eight inches of dead-straight hem. At the
 * round the drawn edge turns up and the thin F–35 construction line carries straight on, so
 * the long fit keeps the construction line and the front edge is never walked at all — the
 * run then reaches 41 as a near-plumb line an inch inside where the engraving draws it. A
 * fit over eight samples turns with the round.
 *
 * **Three anchors, and the middle one earns its place**: M is where 36's vertical meets
 * the bottom edge, so the pocket hangs off it, and the walker snapped it 0.008in onto
 * its own drawn line — the dot and the ink agree to a hundredth.
 *
 * **The lounge's trace is not reused, and that is the point.** Diagram 15 draws a
 * cutaway front rolling to a button 3in below the chest line; this one draws a
 * moderately skirty front rolling to a button at the waist. Same construction, wholly
 * different line.
 *
 * ---------------------------------------------------------------------------
 * WHY THE HEM IS TRACED HERE AND CONSTRUCTED ON THE LOUNGE
 * ---------------------------------------------------------------------------
 * The lounge's hem is the book's own straight line, F to 35, and its traced front edge is
 * *clipped* where it leaves that line. Here the drawn bottom edge is **not** that straight
 * line: it hangs below F–35 the whole way, bottoms out about 3.9in short of 35 and rounds
 * up from there, so 35 is a corner the engraving cuts off by a long way. Tracing it whole
 * is what carries that.
 *
 * So the bottom-and-front is one run and there is no RD: the point where the round starts
 * is a place on this curve, not a knot the draft has to name.
 *
 * **What the run has to show**, the tailor's three readings off Diagram 19, and what the
 * deformed curve gives on the book's own measures:
 *
 * | | drawn | here |
 * | --- | --- | --- |
 * | crosses the centre line above 31 | 4″ | 4.15″ |
 * | inside 31 on the bottom line | 2″ | 2.14″ |
 * | the round starts, from 35 | 4″ | 4.08″ |
 */

import hemFrontTrace from '../../../docs/sources/mtoc/hacking-jacket/hem-front-edge-trace.json';
import type { Segment } from '../../geom/types';
import { onDraft, plateTrace, spline } from '../plateTrace';
import type { PointsAt } from '../plateTrace';
import type { HackingPointId } from './hackingJacket';

export type At = PointsAt<HackingPointId>;

const HEM_AND_FRONT = plateTrace<HackingPointId>(hemFrontTrace, ['F', 'M', '41']);

/** The drawn bottom edge and front edge, deformed onto the draft: F → M → the round → 41. */
export function hemAndFrontEdgeFromPlate(at: At): Segment[] {
  return spline(onDraft(HEM_AND_FRONT, at));
}
