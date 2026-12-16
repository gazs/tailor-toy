/**
 * Two figures this book's leg-wear drafts need and none of the three chapters
 * implemented here states. Both are stated in **other chapters of the same book**: the
 * knee line is settled there, and the small is not — those chapters give three answers
 * half an inch apart, and the one taken is a guess on MTOC's ruling.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS IS A FILE AND NOT A CONSTANT IN EACH DRAFT
 * ---------------------------------------------------------------------------
 * `trouserPieces.ts`'s rule for where code goes is: *if correcting a misreading of
 * one book page would change it, it belongs in that draft's file.* Neither of these
 * comes off a drafting page at all. They come off the anatomy chapter and the
 * breeches chapters, and correcting one would change **every** leg-wear draft read
 * from this book at once. So they sit in a file of the book's own, with their
 * citations written down once instead of three times.
 *
 * That is also the difference between these and a borrowed MTOC figure. One author,
 * one book, one page-run — precedence rule 3 in `docs/sources/first-course/README.md`.
 * A figure taken from *another* book is a guess and is filed as one, wherever it
 * lives.
 */

/**
 * How far below the fork line the knee line goes — **½ leg less 2in**. **READ.**
 *
 * Neither trouser chapter says. p. 12: *"Square down from 3 to locate 13 and 14"*;
 * p. 14: *"Square down from 3 to locate 10 and 11"*. No height either time, and the
 * knee width is then measured either side of a line whose position the reader is
 * left to know.
 *
 * The book states the rule three times over, in the chapters that follow:
 *
 * > "11 from 10 is half leg measure less 2in." — Walking Breeches, p. 38
 * > "13 from 12 is ½ leg less 2in." — Riding Breeches, p. 40
 * > "6 from 5 is the length from fork to knee (or half leg measure less 2in.)" — Jodhpurs, p. 42
 *
 * — and its own anatomy chapter corroborates from the figure's side: the small is
 * half the leg below the fork (p. 5, guide 9) and the breeches drafts put the small
 * 2¼in below the knee, which puts the knee at ½ leg − 2¼. Near enough to be the same
 * statement; the drafting rule is the one taken, being a rule for drafting.
 *
 * CPG, MTOC and this book agree: CPG's "half 4 to 10 less 2ins." and
 * MTOC's "½ leg less 2in." are the same line.
 */
export const kneeBelowFork = (leg: number): number => leg / 2 - 2;

/**
 * How far below the fork line the **small** — the garter position — goes.
 * **A GUESS**, at half the leg, and the loosest figure in this file.
 *
 * The plus-fours chapter promises it and does not deliver: *"location of the small
 * position is effected during the drafting"* (p. 32), and then *"Square down from 1
 * to 8 and 9"* with no height for 8. 8 is the line the garter buttons on, so the
 * whole leg below the waist hangs off it.
 *
 * **The book states it three times and gets three answers, spread half an inch:**
 *
 * | | | fork → small |
 * | --- | --- | --- |
 * | Anatomy, p. 5, guide (9) | "From the crutch (or fork) to the small (the hollow part just under the knee position) is half the length of leg." | **½ leg** |
 * | Jodhpurs, p. 42 | "6 from 5 is the length from fork to knee (or half leg measure less 2in.); 7 from 5 is the length from fork to small (or **2¼in.** from 6)." | **½ leg + ¼** |
 * | Walking Breeches, p. 38 | "10 from 1 is 1in. for the little extra length required in these garments. 11 from 10 is half leg measure less 2in. 12 from 11 is **2½in.**" | **½ leg + ½** |
 *
 * Two things to be careful of in that table, the second of them easy to miss
 * (`docs/mistakes.md` §23):
 *
 * - **The step from knee to small is not the same figure in the two breeches
 *   chapters** — 2¼in in one and 2½in in the other.
 * - **Walking Breeches does not measure its knee from the fork.** 10 is an inch
 *   below 1 *"for the little extra length required in these garments"*, and the knee
 *   is measured from 10. So its chain is fork → +1 → ½ leg − 2 → +2½, and the inch
 *   is a breeches allowance rather than a body distance. Reading "11 from 10 is half
 *   leg measure less 2in." without reading what 10 is gives ½ leg + ¼ and is wrong by
 *   the inch. Jodhpurs does the same thing with 1½in at its own 5.
 *
 * **It is not a seam allowance** — the question was put and it does not survive the
 * Jodhpurs page. That chapter takes fork-to-knee and fork-to-small as **measures off
 * the body** (*"A measure should be taken, from fork to knee and one from fork to
 * small. These measures should be taken with the utmost care"*) and prints them for
 * its worked figure: **29½in inside leg, 13in fork to knee, 15in fork to small**.
 * There is no seam in a tape measure, and 15 is ½ × 29½ + ¼ exactly, so the quarter
 * separates two statements *about the body* rather than a body from a draft.
 *
 * That worked figure is also the one hard datum in the whole question, and it favours
 * **½ leg + ¼** over the anatomy chapter's round ½ leg — its proportional chain
 * (12¾ then + 2¼) lands on 15.0, the measured value, to the digit.
 *
 * **Half the leg is nevertheless what is implemented**, for one reason that is not
 * about this book: MTOC's plus-fours faced the same spread — its Ch IV gives *"small,
 * 2″ to 2½″ below knee"* with the knee at ½ leg − 2, i.e. exactly this ½ leg to
 * ½ leg + ½ range — and its Diagram 8 resolves it to **½ leg** (*"8 from 1 is ½ leg
 * measure"*). One book choosing the bottom of its own range for this same garment is
 * the closest thing to a ruling either book gives.
 *
 * The plate cannot separate them: the plus-fours plate is the least consistent in the
 * book (99.3 px/in vertically from the stated 2→4 = 11in, 108.0 from the stated
 * 8→9 = 9½in, a 9 % spread on one axis), so the drawn fork-to-small reads anywhere
 * from 14.1 to 15.3in and straddles all three candidates.
 *
 * **For the tailor**: ½ leg, ½ leg + ¼ or ½ leg + ½ — and does a plus-four's garter
 * sit where a breech's does at all? Changing this one line moves the whole leg.
 */
export const smallBelowFork = (leg: number): number => leg / 2;
