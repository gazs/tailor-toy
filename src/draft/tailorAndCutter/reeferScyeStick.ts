/**
 * **The 1938 D.B. Reefer's drawn front scye as a stick**: the shape laid by hand, in
 * portions, the way the tailor's shapers are.
 *
 * The Tailor & Cutter's reduced model draws the forepart's armhole whole — FS down through
 * the front pitch to the bottom and round to FA — and the page holds its scale to 0.02in,
 * so the drawn curve is evidence in a way CPG's, MTOC's and First Course's engravings are not.
 * `scripts/tc-reefer-scye-trace.py` reads it off the plate as the boundary of the hole's own
 * interior, and `docs/sources/tailor-and-cutter/db-reefer-1938/front-scye-trace.json` is what
 * it wrote: the smoothed run resampled to a knot about every half inch.
 *
 * Like `seatStick.ts`'s this is a drawn line and not a printed template: scale 1 means
 * "laid at the size the page draws it", on a 36 breast, and a lay at another size is not
 * wrong the way a lay of the armhole shaper at 0.8 is. It is in the drawer beside that
 * shaper so the two can be laid over the same armhole and compared.
 *
 * The stick is **faired through every third knot** of the trace — FS, FP, SZ and FA among
 * them — with `fairThrough`: a clothoid span per gap, the curvature continuous across every
 * knot, leaving FS and arriving at FA on the trace's own first and last chords. The knots
 * are half an inch apart and a spline through all twenty-two draws the tracer's wobble as
 * four curvature bumps round the bottom of the hole, a comb that dips and rises where the
 * ink runs fair; through every third the comb has one maximum, at the front pitch, and the
 * run still sits on the trace's raw samples to 0.031in at the worst station, about one
 * pixel of the scan and well inside the drawn stroke. `test/draft/reeferScyeStick.test.ts`
 * holds both to it.
 */

import { placeOnStick, stickFromRun, type Stick } from '../curveStick';
import { fairThrough } from '../seams';
import trace from '../../../docs/sources/tailor-and-cutter/db-reefer-1938/front-scye-trace.json';
import type { Point, Segment } from '../../geom/types';

/** The drawn front scye in inches, the plate's frame: FS first, FA last. */
export const REEFER_SCYE_KNOTS: readonly Point[] = trace.knots.map(([x, y]) => ({ x: x!, y: y! }));

/** Which of the trace's knots the stick is faired through: every third, which keeps FS, FP, SZ and FA. */
export const REEFER_SCYE_KEPT: readonly Point[] = REEFER_SCYE_KNOTS.filter((_, i) => i % 3 === 0);

const chord = (a: Point, b: Point): Point => ({ x: b.x - a.x, y: b.y - a.y });

/** The drawn front scye as an arc-length ruler, shoulder end first. Open: past FA is the underarm. */
export const REEFER_SCYE_STICK: Stick = stickFromRun(
  REEFER_SCYE_KNOTS[0]!,
  fairThrough(REEFER_SCYE_KEPT, {
    start: chord(REEFER_SCYE_KNOTS[0]!, REEFER_SCYE_KNOTS[1]!),
    end: chord(REEFER_SCYE_KNOTS[REEFER_SCYE_KNOTS.length - 2]!, REEFER_SCYE_KNOTS[REEFER_SCYE_KNOTS.length - 1]!),
  }),
);

/**
 * A portion of the drawn scye laid between two drafted points.
 *
 * `placeSeatPortion`'s model exactly — slide, swing, one uniform scale, all three fixed by
 * the two points, nothing solved — and the arc positions are inches from FS along the drawn
 * line. Open, so an arc position past either end is the end.
 */
export function placeReeferScyePortion(
  from: number,
  to: number,
  a: Point,
  b: Point,
  flip = false,
): { segments: Segment[]; scale: number } {
  const clamp = (v: number): number => Math.min(Math.max(v, 0), REEFER_SCYE_STICK.length - 1e-9);
  return placeOnStick(REEFER_SCYE_STICK, clamp(from), clamp(to), a, b, flip, 'placeReeferScyePortion');
}
