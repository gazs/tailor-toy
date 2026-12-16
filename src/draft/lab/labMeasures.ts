/**
 * The measurements the **London Academy of Bespoke** lounge jacket is built from.
 *
 * **Three**, where MTOC's coat takes eight — and that is the whole character of this
 * source. Its `table of measurements` tab is not a survey of a standard figure; every
 * column of it is a closed form, exact at every one of its rows, so four of the eight
 * figures the English books ask for are *computed* here rather than taken:
 *
 * | printed column | formula | check |
 * | --- | --- | --- |
 * | depth of scye | **chest / 4** | 30 → 7½, 36 → 9, 52 → 13 |
 * | x-back (half) | **chest / 8 + 3½in** | 30 → 7¼, 36 → 8, 52 → 10 |
 * | waist length | **height / 4** | 60 → 15, 64 → 16, 72 → 18 |
 * | full length | **height / 2 − 4in** | 60 → 26, 64 → 28, 72 → 32 |
 *
 * The first two are keyed on the chest, the last two on the height, and the two halves
 * of the table are independent lookups printed side by side. So what is left to take on
 * the customer is the **chest**, the **height** and the **waist** — the waist has no
 * column at all and the draft plainly needs it, the check at the foot of the `jacket`
 * tab being *"waist: ½ W + 2½in ease & make-up"*.
 *
 * Everything is in inches.
 *
 * ---------------------------------------------------------------------------
 * ONE SCALE, AND THE TABLE IS WHAT PROVES IT
 * ---------------------------------------------------------------------------
 * Written on the plate in the tailor's hand, with a leader to the frame:
 *
 * > working scale = ½ chest
 *
 * There is no second scale — MTOC's and First Course's trap (a chest scale and a working
 * scale that are equal at 36in and nowhere else) does not exist here. And the figure is
 * settled by arithmetic rather than by the handwriting: step 1 gives 0→1 **both ways at
 * once**, as *"HALF WS"* and, in the sheet's comment column, as *"depth of scye"*, and the
 * table's depth of scye is chest/4. Half of ½ chest is chest/4; half of anything else is
 * not. The sheet corroborates it twice more, glossing 0→5 (*"half of 0-1"*) as
 * *"1/4 scale"* and 0→6 (*"half of 0-5"*) as *"1/8 scale"*.
 *
 * So, at a 36in chest: ⅙ scale is 3in, ¼ scale 4½in, 1/12 scale 1½in.
 *
 * ---------------------------------------------------------------------------
 * WHY ITS OWN TYPE, AND NOT `jacketMeasures.ts`
 * ---------------------------------------------------------------------------
 * `jacketMeasures.ts` is a measures type two books share — MTOC's coat line and First
 * Course's are the same eight figures in the same order. This is another house and it
 * asks for a different thing: a **height**, which no other draft here takes,
 * and it declines to be told the scye depth, the across-back, the waist length or the
 * full length. Sharing the eight and ignoring five of them would put four numbers on the
 * measures panel that this draft does not read, which is exactly the kind of quiet
 * untruth the panel exists to prevent.
 */

import { positiveMeasureProblems } from './../measures';

/** The three measures LAB's jacket takes. */
export interface LabJacketMeasures {
  /** Chest girth. The working scale and three of the four table columns come off this. */
  readonly chest: number;
  /** Waist girth. Used once, in the check: ½ waist + 2½in of ease and make-up. */
  readonly waist: number;
  /**
   * **A height, not a girth**: the customer's own height, and the key to the second half
   * of the table. The waist length and the full length are both read off it. No other
   * draft in this repo takes one.
   */
  readonly height: number;
}

export interface LabJacketDerived {
  /** The working scale: ½ chest. The only scale this system runs. */
  readonly scale: number;
  /** ¼ chest — *"half working scale"*, and the table's depth of scye. 0→1. */
  readonly depthOfScye: number;
  /** ⅛ chest + 3½in — half the across-back, off the table. Used once, at 9. */
  readonly xBack: number;
  /** ¼ height — the natural waist length, off the table. 0→2. */
  readonly waistLength: number;
  /** ½ height − 4in — the coat's length, off the table. 0→4. */
  readonly fullLength: number;
}

export function labJacketDerived(m: LabJacketMeasures): LabJacketDerived {
  return {
    scale: m.chest / 2,
    depthOfScye: m.chest / 4,
    xBack: m.chest / 8 + 3.5,
    waistLength: m.height / 4,
    fullLength: m.height / 2 - 4,
  };
}

/**
 * The body this draft is worked on here: **36in chest, 32in waist, 66in height**.
 *
 * The chest and waist are the repo's standard coat body, so LAB's lounge lands on the
 * same figure as MTOC's Diagram 15 and First Course's pp. 69–72 and the three can be
 * compared. The height is chosen, and it is worth saying what choosing it buys: at 66in
 * the table gives a **16½in waist length and a 29in full length**, which are MTOC's own
 * two printed figures exactly. So the three coats share four measures rather than two,
 * and every difference between them is a difference of construction.
 *
 * The x-back does not come out the same — the table gives 8in against MTOC's 7¾ — and
 * that is the table's, not a choice.
 */
export const LAB_JACKET_EXAMPLE_MEASURES: LabJacketMeasures = {
  chest: 36,
  waist: 32,
  height: 66,
};

/**
 * What makes a set of measures undraftable.
 *
 * Positive, and nothing else. **No chest-must-exceed-waist rule**, for the reason
 * `docs/mistakes.md` §10 gives: MTOC's own corpulent chapter works a 48in chest against
 * a 52in waist, and a validator that refuses it is a statement about which figures the
 * system is for that no book here makes.
 */
export function validateLabJacket(m: LabJacketMeasures): string[] {
  return positiveMeasureProblems(m);
}

/** ¼in, *"in the usual places"* — the sheet's own first line, and the whole rule. */
export const LAB_SEAM_ALLOWANCE = 0.25;
