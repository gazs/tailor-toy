/**
 * The measurements the **Savile Row Jacket Masterclass** (Lee Marsh) jacket is built from.
 *
 * **Nine**, taken straight from the handout's own list, in its order and under its
 * names. This source runs no scale at all: the chest is divided where a chest is wanted
 * (*"6th of chest minus 1 inch"*), the neck size where a neck is wanted, and every other
 * figure is a measure. Where LAB computes four of its figures from a table and MTOC runs
 * two scales, this one just asks.
 *
 * The three eases are stated in red at the head of the page and are used as written:
 * *"Full chest ease 6"* is the *"½ chest plus 3 inch"* at 25. The waist and hip eases
 * are stated and then the two checks do not obviously use them — see the module's open
 * list.
 *
 * Everything is in inches.
 */

import { positiveMeasureProblems } from './../measures';

export interface SrjmJacketMeasures {
  /** *"Chest 39 inches"* — chest girth. */
  readonly chest: number;
  /** *"Dept of "scye"armhole 9.1/2 inches"* — the depth of scye, a taken measure here. */
  readonly scyeDepth: number;
  /** *"Back neck to waist 17.5 inches"*. */
  readonly backNeckToWaist: number;
  /** *"Neck size 15 inches"* — a quarter of it, less ⅜, is the back neck width. */
  readonly neckSize: number;
  /** *"Half back 8.5 inches"* — half the across-back. */
  readonly halfBack: number;
  /** *"Half Waist 17.5 inches"* — used once, in the waist check. */
  readonly halfWaist: number;
  /** *"Hip 41 inches"* — used once, in the hip check. */
  readonly hip: number;
  /** *"Shoulder 6 inches"* — the shoulder length, laid off on the front and eased ⅝ on the back. */
  readonly shoulder: number;
  /** *"Jacket length 29 inches"* — 0→6. The step says 30; see the open list. */
  readonly jacketLength: number;
}

export interface SrjmJacketDerived {
  /** 0→1: the scye depth plus ⅜in — the chest line. */
  readonly chestLine: number;
  /** *"½ chest plus 3 inch ½ chest ease"* — 1→25. */
  readonly halfChestWithEase: number;
}

export function srjmJacketDerived(m: SrjmJacketMeasures): SrjmJacketDerived {
  return {
    chestLine: m.scyeDepth + SRJM_SEAM_ALLOWANCE,
    halfChestWithEase: m.chest / 2 + 3,
  };
}

/** The handout's own worked example, which is what the photograph was drawn to. */
export const SRJM_JACKET_EXAMPLE_MEASURES: SrjmJacketMeasures = {
  chest: 39,
  scyeDepth: 9.5,
  backNeckToWaist: 17.5,
  neckSize: 15,
  halfBack: 8.5,
  halfWaist: 17.5,
  hip: 41,
  shoulder: 6,
  jacketLength: 29,
};

/** Positive, and nothing else — `docs/mistakes.md` §10. */
export function validateSrjmJacket(m: SrjmJacketMeasures): string[] {
  return positiveMeasureProblems(m);
}

/**
 * *"A 3/8 seam allowance is included in the block / Except for the front edge,hem,neck &
 * back seam."* — the whole allowance rule, and the one figure that sets this source apart
 * from every other English draft here, which run ¼in.
 */
export const SRJM_SEAM_ALLOWANCE = 0.375;
