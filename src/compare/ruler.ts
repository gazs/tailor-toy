/**
 * The tailor's ruler for a seat seam: Müller's own drawn crotch seam, off book p. 19.
 *
 * "Blend the Seam Transitions" joins the front and back patterns at the inseam and draws
 * the crotch seam across the join as one run — the same object `seatSeam.ts` builds, and
 * the only place in any book here where a seat seam is *printed* whole. Traced by
 * `scripts/muller-trace-seam.py` and committed at
 * `docs/sources/muller/one-pleat-trousers/blend-seam.json`, in centimeters, fork at the
 * origin, fly waist at +x — this repo's own registration, so nothing has to be turned.
 *
 * **What it is worth, stated before it is used.** That page's figures are 200-ppi JPEGs
 * (`pdfimages -list`), and the figure belongs to the stale-artwork cohort: it draws the
 * hipline 7.0 cm above the crotch line where the book's text computes 8.1. The Müller
 * seat seam in the code is built on the *vector* figures of pp. 22–23, which are exact.
 * So this ruler is evidence about a shape, not an authority over one.
 *
 * **A German curve does have a vote on an English one**, and the tailor's reason is the
 * one that settles it: every book wraps the same anatomy, and the run between the legs
 * is set by that body before it is set by anybody's system. `docs/sources/muller/README.md`
 * already says as much — where two systems arrive at the same construction independently,
 * that is corroboration of trouser-ness. What the precedence rule forbids is narrower and
 * is about *provenance*, not about anatomy: a figure from one book must not be written
 * into another book's draft, because every point here carries its own book's instruction
 * verbatim and a CPG point sourced from Müller would no longer be a reading of CPG.
 *
 * So laying this over a CPG seam is a legitimate check on whether that seam fits a body,
 * and a disagreement is a finding. Where the finding may land in code is the same place
 * any other of this repo's judgements lands: on a figure the **draft itself decided** —
 * a `SeamFigure`, filed as guessed — never on one its book printed. CPG normal's
 * `SEAT_LINE_DROP` is exactly such a figure, and Diagram 1 says nothing about it.
 *
 * It is placed by hand — scaled and swung about the fork — and never fitted. That is the
 * tailor's own account of how a shaper is used, and the reason the scye viewer has
 * handles rather than a least-squares button.
 */

import blendSeam from '../../docs/sources/muller/one-pleat-trousers/blend-seam.json';
import { fromRotate, fromScale, multiply, applyToPath } from '../geom/mat';
import { lineRun } from '../geom/path';
import type { Path } from '../geom/types';
import { CM_PER_IN } from '../units';

/** Where the ruler came from, for the panel to print rather than the reader to look up. */
export const RULER_SOURCE = blendSeam.source;
export const RULER_CAVEAT = blendSeam.caveat;
/** The drawn seam's own length, in the centimeters it was traced in. */
export const RULER_LENGTH_CM = blendSeam.length_cm;

/**
 * The ruler in **inches**, fork at the origin, at its drawn size.
 *
 * A polyline and not a fitted curve: it is a trace at 0.5 cm spacing, and fairing it
 * would put this repo's idea of a fair curve into the middle of the evidence it is
 * supposed to be checking.
 */
export const TRACED = (blendSeam.points as [number, number][]).map(([x, y]) => ({
  x: x / CM_PER_IN,
  y: y / CM_PER_IN,
}));
// `lineRun` and not `fromPoints`: a seam is an open run, and `fromPoints` would close the
// ring with a chord from the fly waist back to the back waist.
const AT_DRAWN_SIZE: Path = { start: TRACED[0]!, segments: lineRun(TRACED) };

/**
 * The ruler as placed: scaled about the fork and swung about it.
 *
 * Scale because an English rise is a third longer than the German one this was drawn at,
 * so a ruler at drawn size can only be laid on part of the run; swing because a shaper is
 * turned until the stretch being judged lies along it.
 */
export function placedRuler(scale: number, swingDeg: number): Path {
  return applyToPath(multiply(fromRotate((swingDeg * Math.PI) / 180), fromScale(scale, scale)), AT_DRAWN_SIZE);
}
