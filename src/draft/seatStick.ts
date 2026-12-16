/**
 * **Müller p. 19's drawn crotch seam as a stick**: the shape laid by hand, in portions,
 * the way the tailor's shapers are.
 *
 * "Blend the Seam Transitions" draws the crotch seam across the inseam join as one run —
 * the only seat seam *printed* whole in any book here. `scripts/muller-trace-seam.py` traced
 * it into `docs/sources/muller/one-pleat-trousers/blend-seam.json` (cm, fork at the origin,
 * fly waist at +x). The despiked trace comes from `seatRuler.ts`, the other instrument off
 * the same drawing, which states why and where it is despiked.
 *
 * **Not a printed template, so scale 1 means something else.** The shapers in
 * `docs/sources/shapers/` are printed 1:1, and for them the realised scale is a check
 * (`curveStick.ts`). This is a line drawn for one German body at one rise, so scale 1 is a
 * reading — "laid at the size p. 19 draws it" — and an English trouser, about a third
 * longer in the rise, may want it larger. Two portions laid at two different sizes are
 * still two different shapes.
 *
 * **Smoothed, then splined.** `compare/ruler.ts` refuses to fair this trace, rightly: there
 * it is evidence. Here it is an instrument, and `plateTrace.ts#spline` interpolates, so raw
 * knots would put every tracer wobble into the edge as a kink. The knots get
 * `SMOOTHING_PASSES` pulls first; no knot moves further than 0.043 cm (mean 0.009), inside
 * the trace's own ~0.03 cm noise, and the run gets 0.07 cm shorter over 63 cm.
 *
 * **What it is worth.** The figure is a 200-ppi JPEG from the stale-artwork cohort — it
 * draws the hipline 7.0 cm above the crotch line where the text computes 8.1 — and there is
 * no second whole seat seam to check it against: evidence about a shape, not an authority.
 * A long portion is the drawn seam; under about an inch and a half, what the stick says is
 * mostly the smoother's idea of a fair curve, because smoothing removes kinks but cannot
 * restore shape the trace never resolved. Nothing enforces that; it is the tailor's call
 * at the shaper page. Despiked, the fork's own knot turns 2.13°, and the fork sits 0.16in
 * from the trace's origin because the dropped vertices were the notch's.
 */

import { placeOnStick, stickFromRun, type Stick } from './curveStick';
import { spline } from './plateTrace';
import { SEAT_TRACE_CM } from './seatRuler';
import { CM_PER_IN } from '../units';
import type { Point, Segment } from '../geom/types';

/**
 * How many times the knots are pulled toward their neighbours before splining.
 *
 * Two. Raw, the heading turns 2.97° per 0.5 cm step on average and 13.96° at the worst,
 * all of it the tracer. One pass takes that to 1.43 and 7.30; the second to 1.30 and 6.13,
 * about the drawing's own tightest bend (the ball of the fly, a 5.5 cm radius, is 5.2° a
 * step). A third buys 0.4° and moves every knot a third again as far; twelve only reach
 * 5.05°, because what is left is the seam.
 */
const SMOOTHING_PASSES = 2;

/**
 * One pull of every knot toward the chord between its two neighbours, half way.
 *
 * The two ends are the two waists and are held: they are where the drawn seam stops, not
 * places it was traced badly.
 *
 * The pull is to the point on that chord at the knot's **own arc fraction** along it, not
 * to the chord's midpoint, so an uneven step does not slide the knot along the run. That
 * matters at exactly one place and it is the one that matters most: despiking drops three
 * vertices at the fork, leaving a 1.29 cm gap where every other step is about 0.47, and a
 * plain three-point average drags the fork 0.21 cm down the seam — five times any other
 * knot moves, and all of it the spacing rather than the shape.
 */
function pulled(points: readonly Point[]): Point[] {
  return points.map((p, i) => {
    const a = points[i - 1];
    const b = points[i + 1];
    if (a === undefined || b === undefined) return p;
    const back = Math.hypot(p.x - a.x, p.y - a.y);
    const on = back + Math.hypot(b.x - p.x, b.y - p.y);
    if (on < 1e-9) return p;
    const t = back / on;
    return {
      x: (p.x + a.x + (b.x - a.x) * t) / 2,
      y: (p.y + a.y + (b.y - a.y) * t) / 2,
    };
  });
}

/** The drawn seam in inches, smoothed, fork at the origin, at the size p. 19 draws it. */
export const SEAT_STICK_KNOTS: readonly Point[] = Array.from({ length: SMOOTHING_PASSES }).reduce<Point[]>(
  (pts) => pulled(pts),
  SEAT_TRACE_CM.map((p) => ({ x: p.x / CM_PER_IN, y: p.y / CM_PER_IN })),
);

/**
 * The seam as an arc-length ruler, back waist first.
 *
 * Open, not a loop: its two ends are the two waists and there is no going round. Its own
 * length is what `stickLength`-style arithmetic reads off it, about 25in — a German rise,
 * which is why an English draft lays it larger than 1.
 */
export const SEAT_STICK: Stick = stickFromRun(SEAT_STICK_KNOTS[0]!, spline(SEAT_STICK_KNOTS));

/**
 * A portion of the drawn seam laid between two drafted points.
 *
 * `placeStick`'s model exactly — slide, swing, one uniform scale, all three fixed by the
 * two points, nothing solved — and the arc positions are inches from the back waist.
 */
export function placeSeatPortion(
  from: number,
  to: number,
  a: Point,
  b: Point,
  flip = false,
): { segments: Segment[]; scale: number } {
  // An open run: an arc position past either end is the end, not a wrap round to the other
  // waist. `placeRulerPortion` clamps for the same reason.
  const clamp = (v: number): number => Math.min(Math.max(v, 0), SEAT_STICK.length - 1e-9);
  return placeOnStick(SEAT_STICK, clamp(from), clamp(to), a, b, flip, 'placeSeatPortion');
}

/** The drawn seam's own length as its cubics measure it, in inches. */
export const SEAT_STICK_LENGTH = SEAT_STICK.length;
