/**
 * What the **Tailor & Cutter's 1938 two-piece sleeve** is built from — the lower half of
 * p. 404, drafted off the reefer above it.
 *
 * The coat's own three measures, and **one more**: the sleeve's length, which the page
 * writes on the base line with a leader in exactly the style it writes the coat's
 * `Waist Length` and `Full Length` in —
 *
 * > Full Length ---- 23½″ ⊙
 *
 * — a leader from the drawn target at the head of the sleeve out to the cuff, with the
 * figure in the middle of it. So this sleeve is `lab-sleeve`'s arrangement rather than
 * MTOC's or Müller's: everything across it is a formula off the scale or the armhole, and
 * the one thing it has to be told is how long the man's arm is.
 *
 * ---------------------------------------------------------------------------
 * `SCYE` IS THE COAT'S ARMHOLE, AND WHICH ARMHOLE IS THE QUESTION THE PAGE OPENS
 * ---------------------------------------------------------------------------
 * Two of the sleeve's figures are struck off `SCYE` — `1/12 SCYE` across the bottom and
 * `¼ SCYE − ¾` to the underarm point — and the page names that ruler once, inside the
 * coat's drawn armhole:
 *
 * > Scye Circumference 18½″ For Sleeve
 *
 * **The drawing does not agree with its own label.** Through the committed frame:
 *
 * | | printed 18½ | the coat as drafted, 17.7 | drawn |
 * | --- | --- | --- | --- |
 * | `1/12 SCYE` | 1.542 | **1.478** | **1.480** |
 * | `¼ SCYE − ¾` | 3.875 | **3.683** | **3.776** |
 *
 * The first of those is a two-thousandth-of-an-inch agreement with the coat's own drafted
 * armhole and six hundredths out against the printed figure; the second splits them. On a
 * page whose frame is right to within 0.02in **a drawn span is evidence** — that is what separates
 * this source from CPG's and MTOC's engravings — so `scye` below is the armhole this
 * repo's own reefer draws, and the printed 18½ is reported against it rather than used.
 * `sleeveModule.ts` prints both, and the disagreement is on the tailor's list at both
 * ends: the coat's `open` already carries it.
 *
 * Taking the coat's armhole also makes the sleeve redraft when the coat does, which is the
 * arrangement every sleeve in this repo has.
 */

import { positiveMeasureProblems } from '../measures';
import { reeferScyeLength } from './reeferPieces';
import { REEFER_EXAMPLE_MEASURES, type ReeferMeasures } from './reeferMeasures';

/** The coat's three, and the sleeve's own length. */
export interface ReeferSleeveMeasures extends ReeferMeasures {
  /** The page's `Full Length ---- 23½″` — the drawn target at the head of the sleeve out to the cuff. */
  readonly sleeveLength: number;
}

export interface ReeferSleeveDerived {
  /** `SC` — the coat's scale, half the breast. */
  readonly scale: number;
  /** `SCYE` — the coat's armhole as this repo drafts it. See the file header. */
  readonly scye: number;
  /** What the page prints for it, for the check that does not agree. */
  readonly scyePrinted: number;
}

/** *"Scye Circumference 18½″ For Sleeve"*, written inside the coat's drawn armhole. */
export const PRINTED_SCYE = 18.5;

export function reeferSleeveDerived(m: ReeferSleeveMeasures): ReeferSleeveDerived {
  return {
    scale: m.breast / 2,
    scye: reeferScyeLength(m).total,
    scyePrinted: PRINTED_SCYE,
  };
}

/**
 * The body the page is drawn on, and the sleeve length it prints: 23½in from the target to
 * the cuff, drawn 23.36 through the committed frame.
 */
export const REEFER_SLEEVE_EXAMPLE_MEASURES: ReeferSleeveMeasures = {
  ...REEFER_EXAMPLE_MEASURES,
  sleeveLength: 23.5,
};

/** Positive, and nothing else — `docs/mistakes.md` §10. */
export function validateReeferSleeve(m: ReeferSleeveMeasures): string[] {
  return positiveMeasureProblems(m);
}
