/**
 * The measurements the **Tailor & Cutter's 1938 D.B. reefer** is built from.
 *
 * **Three**, and two of them are lengths. The page's whole line of measures is:
 *
 * > Breast Size 36    Scale 18
 *
 * — and that is one measure and the scale off it. Everything across the coat is a
 * formula: the back side line is `⅙ Breast + 2″`, the front construction line
 * `½ Breast + 2¾`, the front edge `⅔ Breast + ¾`, the depth of scye `½ SC`, the
 * shoulder line `⅛ SC`. **No waist girth is taken, no seat, and no across-back.** The
 * waist is not measured at all — it is what the two darts, the centre back seam and the
 * side seam leave, and the page states each of those as a fixed amount rather than as a
 * share of a surplus.
 *
 * So the only two things the page needs told that are not on that line are the two
 * **lengths** it marks on the back's construction line with a leader and no figure:
 * `Waist Length` and `Full Length`.
 *
 * Everything is in inches.
 *
 * ---------------------------------------------------------------------------
 * THREE RULERS, AND THE PAGE NEVER SAYS WHICH IS WHICH
 * ---------------------------------------------------------------------------
 * `Breast`, `SC` and `SCYE` all appear in its formulas and they are three different
 * numbers — 36, 18 and 18½ on this page. Reading `Breast` as the half puts the front
 * line at 11¾in; reading `SC` as the whole puts the breast line at 18in below the neck.
 * Neither survives the plate, which measures true to 0.02in.
 *
 * What pins them is the front edge, twice over: `⅔ Breast + ¾` = 24.75 is the same point
 * as `½ Breast + 2¾` = 20.75 plus the drawn `4″`. Only Breast = 36 makes both true.
 *
 * `SCYE` is the armhole this draft itself produces — *"Scye Circumference 18½″ For
 * Sleeve"*, written inside the drafted armhole — so it is an output here and an input to
 * the sleeve on the lower half of the page. It is not a measure and does not appear
 * below.
 *
 * ---------------------------------------------------------------------------
 * WHY ITS OWN TYPE, AND NOT `jacketMeasures.ts`
 * ---------------------------------------------------------------------------
 * `jacketMeasures.ts` is a measures type two books share — MTOC's coat line and
 * First Course's, eight figures in the same order. This page asks for three of them and
 * would leave five on the panel that it never reads: the waist, the seat, the across-back
 * and both sleeve lengths. Its scale is also one, not two: `SC` is used nine times and
 * `½ Breast` is written out in full whenever the whole measure is meant, so the chest
 * scale / working scale trap that governs the MTOC line does not exist here.
 */

import { positiveMeasureProblems } from '../measures';

/** The three the page needs told. */
export interface ReeferMeasures {
  /** Breast girth — the page's *"Breast Size 36"*. The scale is half of it. */
  readonly breast: number;
  /** **A length, not a girth**: nape to the natural waist. The page's `Waist Length` leader. */
  readonly waistLength: number;
  /** Nape to the bottom of the coat. The page's `Full Length` leader. */
  readonly fullLength: number;
}

export interface ReeferDerived {
  /** `SC` — the page's *"Scale 18"* at a 36in breast, and half the breast at any other. */
  readonly scale: number;
}

export function reeferDerived(m: ReeferMeasures): ReeferDerived {
  return { scale: m.breast / 2 };
}

/**
 * The body the page is drawn on: **36in breast**, and the two lengths measured off its
 * own construction line through the committed frame — 16.45in to the waist, 28.50in to
 * the hem.
 *
 * Taken as 16½ and 28½. The breast is the repo's standard coat body, so this reefer
 * lands on the same figure as MTOC's Diagram 15, its Diagram 16 reefer, First Course's
 * lounge and LAB's, and the six can be compared. The waist length is MTOC's own 16½
 * exactly; the full length is half an inch shorter than MTOC's 29.
 */
export const REEFER_EXAMPLE_MEASURES: ReeferMeasures = {
  breast: 36,
  waistLength: 16.5,
  fullLength: 28.5,
};

/** Positive, and nothing else — `docs/mistakes.md` §10. */
export function validateReefer(m: ReeferMeasures): string[] {
  return positiveMeasureProblems(m);
}

/**
 * ¼in. **Not stated on the page**, which states nothing at all in prose, and carried
 * from the two Tailor & Cutter books this magazine is the house organ of: MTOC Ch X p. 94
 * and First Course both put every coat draft in the trade's standard quarter inch. On the
 * tailor's list, with the rest of what a diagram-only page cannot settle.
 */
export const REEFER_SEAM_ALLOWANCE = 0.25;
