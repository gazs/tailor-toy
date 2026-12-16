/**
 * The measurements MTOC Vol. II's ladies' jackets are built from — Chapter XV, F.
 * Whitworth Green, pp. 129–144.
 *
 * **Four**, and no waist or hip girth among them, which is the character of this chapter:
 * every width below the bust line is a stated number of inches — *"12 from 3x = 4″; 13
 * from 4 = 4½″ … (These amounts are variable according to the seam placement desired.)"*
 * — so the waist and the flare are the cutter's style figures and not measures. The bust
 * is applied **net** (p. 130: *"the half-bust measure net — applied without allowance for
 * ease"*), the two lengths are taken, and the across-back is a measure the page names
 * without printing a figure for.
 *
 * ---------------------------------------------------------------------------
 * ONE SCALE, VOL. I's WORKING SCALE UNDER ANOTHER NAME
 * ---------------------------------------------------------------------------
 * *"Working scale is ⅓ Bust plus 6″"* — Vol. I's working scale (⅓ chest + 6) with "bust"
 * for "chest", so a 36in bust runs the same 18in scale the men's 36in chest does, and the
 * chapter's ¹⁄₁₂, ⅛, ⅙, ¼ and ⅓ scale are 1½, 2¼, 3, 4½ and 6in. There is no second scale.
 *
 * Everything is in inches.
 */

import { positiveMeasureProblems } from './../measures';

export interface LadiesJacketMeasures {
  /** *"The draft is based on a 36″ bust figure."* Applied net at the bust line. */
  readonly bust: number;
  /** *"The waist length in this case is 15½″"* — 0→3, straight down the back. */
  readonly waistLength: number;
  /** *"…and the full length 26½″"* — 0→5. */
  readonly fullLength: number;
  /**
   * *"8 from the back-seam at 2 is the across-back measure."* Half the across-back, as the
   * men's book takes it — the chapter's full-figure draft on p. 137 calls the same thing
   * *"half back"*. **No figure is printed for the 36in body**; the plate draws 8 about
   * 6.6in in front of the seam, and the example takes 6¾.
   */
  readonly halfBack: number;
}

export interface LadiesJacketDerived {
  /** ⅓ bust + 6 — the working scale. */
  readonly scale: number;
}

export function ladiesJacketDerived(m: LadiesJacketMeasures): LadiesJacketDerived {
  return { scale: m.bust / 3 + 6 };
}

/**
 * The page's own worked figure: 36in bust, 15½in to the waist, 26½in long. The across-back
 * is the one figure the page does not print — see `halfBack`.
 */
export const LADIES_JACKET_EXAMPLE_MEASURES: LadiesJacketMeasures = {
  bust: 36,
  waistLength: 15.5,
  fullLength: 26.5,
  halfBack: 6.75,
};

/** Positive, and nothing else — `docs/mistakes.md` §10. */
export function validateLadiesJacket(m: LadiesJacketMeasures): string[] {
  return positiveMeasureProblems(m);
}

/**
 * *"NOTE: All the following drafts are constructed net — seams must be allowed for when
 * cutting."* (p. 130). So every drafted line of the JACKET is read as the sewing line and
 * its pieces carry no allowance. **The sleeve on the same page does not follow this**: its
 * plate draws a notch at UT, and the tailor's rule is that a notch means the seam is in the
 * construction — `sleeve.ts#SLEEVE_SEAM_ALLOWANCE`, ¼in. The jacket's own text makes a ¼in
 * step at 8x, so the same argument reaches it; it is left as read until the tailor says so.
 */
export const LADIES_SEAM_ALLOWANCE = 0;
