/**
 * The measures Vincent and Iley's lounge is drafted from — a **direct-measure** system.
 *
 * p. 30: *"The measures: 36 breast, 32 waist, 9 depth of scye, 17 natural waist, 32 full
 * length, 7 across back, 21½ elbow, 32½ full length of sleeve, 12½ front shoulder, 17
 * over-shoulder, 8 across chest."*
 *
 * Its own type, because three of the eleven are measures no other coat here takes: the
 * **front shoulder** and **over-shoulder** sweeps that place the neck and shoulder points,
 * and the **across chest** that places the front of scye. The depth of scye is measured,
 * not divided from the breast, and there is no seat. Defined in the vest lessons, pp.
 * 13–14, and taken over the coat, so the lounge deducts nothing from them (p. 26).
 *
 * Everything is in inches.
 */

import { positiveMeasureProblems } from '../measures';

export interface VincentLoungeMeasures {
  /** Breast girth. */
  readonly breast: number;
  /** Waist girth. Applied once across the back and forepart, plus 2½in. */
  readonly waist: number;
  /** Nape to a mark on the back seam level with the bottom of the armpits — measured. */
  readonly scyeDepth: number;
  /** Nape to the natural waist. A length. */
  readonly naturalWaist: number;
  /** Nape to the bottom of the coat. */
  readonly fullLength: number;
  /** Across the back, half. */
  readonly xBack: number;
  /** Nape over the half back and down the arm to the elbow. The sleeve's. */
  readonly toElbow: number;
  /** ...and on to the wrist. The sleeve's. */
  readonly toCuff: number;
  /** Nape, over the front of the shoulder, down to the bottom of the front of the armhole. */
  readonly frontShoulder: number;
  /** From the depth-of-scye mark at centre back, up over the shoulder, down to the level of the bottom of the scye in front. */
  readonly overShoulder: number;
  /** Across the chest, half: from the front of scye to the centre line. */
  readonly xChest: number;
}

/** p. 30's, which p. 31's plate is drafted on. p. 25 gives the same body with a 21in elbow and a 32in sleeve. */
export const VINCENT_LOUNGE_EXAMPLE_MEASURES: VincentLoungeMeasures = {
  breast: 36,
  waist: 32,
  scyeDepth: 9,
  naturalWaist: 17,
  fullLength: 32,
  xBack: 7,
  toElbow: 21.5,
  toCuff: 32.5,
  frontShoulder: 12.5,
  overShoulder: 17,
  xChest: 8,
};

/**
 * Sanity checks: inputs that would draft and be nonsense. No chest-over-waist rule — p. 28
 * names the disproportionate figure as one the system takes "special treatment" for, not
 * one it refuses (`docs/mistakes.md` §10).
 */
export function validateVincentLounge(m: VincentLoungeMeasures): string[] {
  const problems = positiveMeasureProblems(m);
  if (problems.length > 0) return problems;
  if (m.naturalWaist <= m.scyeDepth) {
    problems.push(`natural waist (${m.naturalWaist}") must be longer than the depth of scye (${m.scyeDepth}")`);
  }
  // The underarm cut ends up to 3½in below the waist line, and the pocket 12in below the scye.
  if (m.fullLength <= m.naturalWaist + 4) {
    problems.push(`full length (${m.fullLength}") leaves no room below the waist for the underarm cut and the pocket`);
  }
  if (m.xBack * 2 >= m.breast) {
    problems.push(`across back (${m.xBack}") is half the breast or more — the back would reach round the front`);
  }
  if (m.xChest >= m.breast / 2 + 2.5) {
    problems.push(`across chest (${m.xChest}") puts the front of scye behind the back seam`);
  }
  if (m.toCuff <= m.toElbow) {
    problems.push(`length to cuff (${m.toCuff}") must exceed the length to elbow (${m.toElbow}")`);
  }
  return problems;
}
