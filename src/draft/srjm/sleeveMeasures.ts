/**
 * What the **SRJM two-piece sleeve** is built from: the jacket's nine measures, because
 * it is drafted off that coat's own armhole, plus the two the handout uses and never
 * lists — a **sleeve length** (*"4-10 sleeve length minus 3/8 seam"*) and a **cuff**
 * (*"½ cuff size plus 3/8"*).
 *
 * Neither figure is printed anywhere in the handout. The worked values are read off the
 * photograph: the cuff from the *"13¼"* pencilled beside the draft, which is the only
 * loose figure on the sheet and comes out right for 13 → 14; the sleeve length from the
 * drawn 4 → 10, about 24¾in at the photograph's scale. Both are on the open list.
 *
 * The three armhole figures the sleeve is measured with come off the drafted coat:
 * the front armhole from the front pitch up to 34, the back from 13 up to 16, and the
 * whole armhole for *"divided by 3"*.
 */

import { positiveMeasureProblems } from '../measures';
import { SRJM_JACKET_EXAMPLE_MEASURES, type SrjmJacketMeasures } from './srjmMeasures';

export interface SrjmSleeveMeasures extends SrjmJacketMeasures {
  /** *"4-10 sleeve length minus 3/8 seam"* — from the crown top to the cuff. Not listed; read off the photograph. */
  readonly sleeveLength: number;
  /** *"½ cuff size plus 3/8"* — the cuff's round. Not listed; the photograph's "13¼". */
  readonly cuff: number;
}

export const SRJM_SLEEVE_EXAMPLE_MEASURES: SrjmSleeveMeasures = {
  ...SRJM_JACKET_EXAMPLE_MEASURES,
  sleeveLength: 24.75,
  cuff: 13.25,
};

export function validateSrjmSleeve(m: SrjmSleeveMeasures): string[] {
  return positiveMeasureProblems(m);
}
