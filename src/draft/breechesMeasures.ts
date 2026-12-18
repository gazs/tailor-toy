/**
 * The measures a **breech** is drafted from — five, not the trouser's six.
 *
 * Both English books here draft plus-fours from the same five, and both say so in
 * nearly the same words:
 *
 * > "MEASURES (as for trousers): 42½″ side; 30½″ leg; 32″ waist; 38″ seat; 12½″
 * > small, or garter." — MTOC Vol. I, Diagram 8, p. 71
 *
 * > "The measures are taken as for trousers; location of the small position is
 * > effected during the drafting. Measures: — 42in. side-seam; 30in. leg; 32in.
 * > waist; 38in. seat; 12½in. small (or garter)." — A First Course, p. 32
 *
 * Neither takes a knee and neither takes a bottom, which is why this cannot be
 * `measures.ts`'s `Measures`: those two fields would have to be filled with numbers
 * the cutter never took. What replaces them is the **small** — the girth of the leg just below
 * the knee, where the garter buckles — and it does both their jobs at once, setting
 * the width of the leg at the bottom and the length of the garter.
 *
 * MTOC's plus-fours and A First Course's take the identical five, which is why the
 * type sits here beside `waistcoatMeasures.ts` and `mullerMeasures.ts`.
 *
 * Sharing a measures *type* across two books is not the vocabulary transfer CLAUDE.md
 * warns about. What must not transfer is a **figure** or the **meaning of a word**
 * inside one system; these two books are the same house and the same trade and define
 * the five identically, down to taking the seat *"fairly loosely"* and adding the
 * breech's extra ease in the cutting. Where they differ — and they do, on where the
 * small falls — each draft keeps its own reading.
 */

import { positiveMeasureProblems } from './measures';

/** The five measures a breech is drafted from, in inches. */
export interface BreechesMeasures {
  readonly waist: number;
  readonly seat: number;
  /** Outside leg, waist to floor. */
  readonly sideseam: number;
  /** Inside leg, crotch to floor. */
  readonly leg: number;
  /** The small, or garter — round the leg below the knee. */
  readonly small: number;
  /** Measured inside leg to the garter when available (MTOC, p. 42). */
  readonly forkToSmall?: number;
  /** Cloth below the small before turning it back, points 8 to 9. */
  readonly overlap?: number;
}

/**
 * Sanity-check a set of breeches measures cut for a **proportional** figure.
 *
 * Two checks past "every measure is a positive number", and both are statements about
 * which figures the draft is *for*: a negative bodyrise folds the pattern over itself,
 * and a waist that has caught up with the seat is the disproportionate figure both
 * books send somewhere else. (MTOC's Diagram 8: *"For the large-waisted figure the
 * construction of the tops will follow that described for the pleated trousers."*)
 *
 * No knee-against-bottom check, because there is no knee and no bottom.
 */
export function validateBreeches(m: BreechesMeasures): string[] {
  const problems = positiveMeasureProblems<'waist' | 'seat' | 'leg' | 'sideseam' | 'small'>(m);
  if (problems.length > 0) return problems;

  if (m.sideseam <= m.leg) {
    problems.push(`sideseam (${m.sideseam}") must exceed the leg (${m.leg}") — their difference is the bodyrise`);
  }
  if (m.seat <= m.waist) {
    problems.push(`seat (${m.seat}") should exceed the waist (${m.waist}") — this draft is cut for a proportional figure`);
  }
  return problems;
}
