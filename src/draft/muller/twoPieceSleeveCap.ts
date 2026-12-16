/**
 * **The Müller sleeve cap, off the book's own vector.**
 *
 * Step 5 ends *"Draw the sleeve cap line and the lower sleeve line as shown in the
 * illustration."* — the case `plateTrace.ts` exists for, and here the illustration is
 * not a scan. `Fundamentals_Menswear.pdf` stores its figures as **stroked paths**, so
 * the drawn cap is a list of exact coordinates, with no ink, no line width and no
 * threshold in the way. `scripts/muller-vector.py` is how it comes out;
 * `docs/sources/muller/two-piece-sleeve/upper-cap-trace.json` is what it wrote.
 *
 * The figure's own frame is proven from its own construction lines on the same page —
 * shoulder line to back sleeve length is 65.50 cm at 4.7253 pt/cm against a true 1:6's
 * 4.7244 — and every other line it draws then lands: the quarter-scye-plus-1 horizontal
 * at 4.928, the squared horizontal at 6.538, the elbow at 38.60, the sleeve length at
 * 63.99.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE VECTOR SETTLED
 * ---------------------------------------------------------------------------
 * Four readings the raster's ink could not settle:
 *
 * - **the cap has a knot at S, at y 0.000.** *"Over S"* is the cap passing *through*
 *   the shoulder point, not standing above it. There is no amount left to guess, which
 *   is why `S` is an anchor here;
 * - **the crown is back of S** — 0.086 above the shoulder line at x 12.568, where S is
 *   at 11.552 — so the cap is still rising as it passes over S and nothing about it is
 *   level. That is the tailor's own reading of the plate: *"the top of the curve is
 *   pretty flat but is between capOverS and backThird"*;
 * - **the cap passes 0.22 below the first third** of the back of the sleeve height
 *   line, which is fig. 5's own *"below 1/3"* label. It is a guideline the run passes
 *   under, not a point it goes through;
 * - **the cap is hollow between the forearm corner and the notch**, by 0.21 cm at its
 *   deepest, which is step 6's *"Copy the lower sleeve line, mirror it and transfer it
 *   outward to the front sleeve seam."*
 *
 * ---------------------------------------------------------------------------
 * THE ANCHORS
 * ---------------------------------------------------------------------------
 * `upperFrontTop`, `FAN`, `slantHalf`, `S`, `capBack` — every point the book names on
 * this run, in the order it is walked, and each one a knot of the drawing rather than
 * only a mark beside it. The figure is drawn from the book's own chart (its S is at
 * 11.552, its sleeve width point at 23.114) and this draft measures the coat's armhole
 * for itself and comes out a little wider, so the run is scaled between the anchors
 * rather than copied: `plateTrace.ts` says why x and y are scaled apart.
 *
 * `S` earns its place twice over. Without it the stretch from `slantHalf` to `capBack`
 * would take its y-scale from two anchors 1.4 cm apart in height while the crown stands
 * 6.5 cm above both, and the drawing's 0.086 over S would be stretched to 0.22.
 */

import type { Path, Point } from '../../geom/types';
import capTrace from '../../../docs/sources/muller/two-piece-sleeve/upper-cap-trace.json';
import lowerTrace from '../../../docs/sources/muller/two-piece-sleeve/lower-sleeve-line-trace.json';
import { onDraft, plateTrace, spline } from '../plateTrace';
import type { MullerSleevePointId } from './twoPieceSleeve';

/** How a point is looked up while the table is still resolving. */
export type At = (id: MullerSleevePointId) => Point;

const CAP = plateTrace<MullerSleevePointId>(capTrace, ['upperFrontTop', 'FAN', 'slantHalf', 'S', 'capBack']);

/**
 * The upper sleeve's cap, forearm corner round to back corner, as fig. 6 draws it.
 *
 * **The notch-to-halfway stretch is drawn as a line and not splined.** The drawing
 * gives it two knots because it is straight — *"along line up to 1/2"* — and a
 * Catmull-Rom through knots that far apart bows it, which put 0.7 cm of length into
 * the cap and a point and a half onto the ease check. So it is cut out, and the runs
 * either side of it are given the guideline's own direction — the hollow arrives at
 * `FAN` on it and the run past `slantHalf` leaves on it — which is what keeps the
 * three stretches meeting without a corner. Left to itself the hollow arrived at
 * `FAN` 6° short of the line.
 *
 * **The hollow below the notch is one cubic, not a spline through its five knots.** It
 * turns 42° in 2.7 cm and the drawing's knots there are 0.4-0.8 cm apart, and a
 * Catmull-Rom through knots that close reads every one as a bend — the last, 0.41 cm
 * long, came out with a 0.45in radius and the comb stepped at each knot. One cubic
 * leaving the forearm corner along the drawing's own first chord and arriving at `FAN`
 * on the guideline passes within 0.043 cm of all five knots — inside the drawn line —
 * with its curvature rising steadily toward the notch, which is the drawing's character.
 */
export function upperCapFromFigure(at: At): Path {
  const k = onDraft(CAP, at);
  const notch = CAP.atKnot[1]!;
  const half = CAP.atKnot[2]!;
  const guide = { x: k[half]!.x - k[notch]!.x, y: k[half]!.y - k[notch]!.y };
  const leaves = { x: k[1]!.x - k[0]!.x, y: k[1]!.y - k[0]!.y };
  return {
    start: k[0]!,
    segments: [
      ...spline([k[0]!, k[notch]!], { start: leaves, end: guide }),
      { kind: 'line', to: k[half]! },
      ...spline(k.slice(half), { start: guide }),
    ],
  };
}

const LOWER = plateTrace<MullerSleevePointId>(lowerTrace, ['underFrontTop', 'underCapBack']);

/**
 * The under sleeve's cap — the book's *"lower sleeve line"* — forearm corner to its
 * own back corner, as fig. 6 draws it.
 *
 * A clothoid between the same two corners is symmetric and the drawing is not: it is
 * deepest at 36 % of the run, not at the middle, and the two differ by up to 0.65 cm.
 * So this is drawn rather than shaped, and carries no dip figure of its own.
 *
 * Its one distortion is in the trace file's own note and on the module's open list:
 * the figure stops the under sleeve's forearm seam 0.23 cm above its own biceps line
 * and this draft takes it to the line, so the drawn dip is stretched 0.24 lower here
 * than the figure has it.
 */
export function lowerSleeveLineFromFigure(at: At): Path {
  const k = onDraft(LOWER, at);
  return { start: k[0]!, segments: spline(k) };
}
