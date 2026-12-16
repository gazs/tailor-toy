/**
 * The measurements a **waistcoat** draft is built from, and the values derived
 * from them.
 *
 * A separate type from `measures.ts` on purpose. A waistcoat and a trouser share
 * *no* measure at all except the waist girth — this one has a chest and no seat,
 * lengths rather than a leg, and no knee or bottom — so making them one interface
 * would mean every draft carrying fields it must ignore. `registry.ts` is generic
 * over the measures type precisely so this can be its own thing.
 *
 * Everything is in inches.
 *
 * ---------------------------------------------------------------------------
 * THE TWO SCALES, AND THE TRAP IN THEM
 * ---------------------------------------------------------------------------
 * Trousers take one scale, half the seat. MTOC's coat-and-waistcoat section takes
 * **two**, both off the chest, and says so on its first page (p. 78):
 *
 * > Two scales are used in the working of the system for coats and vests—they will
 * > be referred to as Chest Scale and Working Scale. […] In sizes below 36″, only
 * > the Chest Scale need be used.
 * >
 * > *Chest Scale is ½ Chest—18″.*
 * > *Working Scale is ⅓ Chest plus 6″—18″.*
 *
 * **On the 36″ chest the book works, the two are both 18″** — so every instruction
 * in the printed example gives the same answer either way, and the worked draft
 * cannot tell them apart. Code that used one scale throughout would agree with the
 * book at every single point and be wrong at every other size. They diverge at
 * once, and in both directions:
 *
 * | chest | chest scale | working scale |
 * | --- | --- | --- |
 * | 32″ | 16″ | 16⅔″ |
 * | **36″** | **18″** | **18″** |
 * | 44″ | 22″ | 20⅔″ |
 * | 48″ | 24″ | 22″ |
 *
 * The working scale grows more slowly than the chest, which is the whole point of
 * it — the neck, the shoulder and the scye do not grow in proportion to the chest,
 * and "the advantages of this arrangement will be seen … noticeably in the larger
 * sizes" is the book saying exactly that.
 *
 * So **every instruction has to be read for which scale it names**, and each
 * `reading:` in the point table says which. Nine do: the working scale at 1, 5, 14,
 * 19 and 29, the chest scale at 8, 12 and 15.
 *
 * `test/draft/waistcoat.test.ts`'s *the two scales* pins the divergence, so a draft
 * that silently used one scale for both fails at 48″ even though it passes at 36″.
 */

/** The five measures MTOC's waistcoat drafts take, p. 78. */
import { positiveMeasureProblems } from './measures';

export interface WaistcoatMeasures {
  /** Chest girth. Both scales come off this. */
  readonly chest: number;
  /** Waist girth. */
  readonly waist: number;
  /** **A length, not a girth**: nape to the natural waist. The book's "16½″ natural waist". */
  readonly naturalWaist: number;
  /** How far down the front the garment is left open. */
  readonly opening: number;
  /** Front length. */
  readonly length: number;
}

export interface WaistcoatDerived {
  /** ½ chest. The book's "full chest scale". */
  readonly chestScale: number;
  /** ⅓ chest + 6″. Equal to the chest scale at a 36″ chest and at no other size. */
  readonly workingScale: number;
}

export function deriveWaistcoat(m: WaistcoatMeasures): WaistcoatDerived {
  return { chestScale: m.chest / 2, workingScale: m.chest / 3 + 6 };
}

/**
 * ¼in, as MTOC states for the coat half of its book.
 *
 * p. 77, closing the Basis of Construction: *"In all the drafts shown throughout
 * this section allowance is made for ¼″ seams, except where otherwise stated.
 * Additional seams (that is, non-standard ones) will be specially noted."*
 *
 * The same rule CPG states for its trousers and MTOC p. 52 for its plain-top
 * trousers, here for every waistcoat, jacket, coat and overcoat in the book. The drafted lines are cut lines with the
 * quarter already in them; anything beyond is added at cutting time.
 */
export const WAISTCOAT_SEAM_ALLOWANCE = 0.25;

/** The book's own worked example, p. 78. Kept as the regression fixture. */
export const WAISTCOAT_EXAMPLE_MEASURES: WaistcoatMeasures = {
  naturalWaist: 16.5,
  opening: 12,
  length: 26,
  chest: 36,
  waist: 32,
};

/**
 * Sanity checks. Each one catches an input that would otherwise draft happily and
 * be nonsense, which is the standard the trouser validators are held to.
 *
 * Note there is deliberately **no** "chest must exceed waist" check. MTOC's own
 * corpulent chapter works a 48″ chest against a 52″ waist (p. 169), so a waist over
 * the chest is a figure the trade drafts for, not an input error — it is the
 * mistake `docs/mistakes.md` §10 records against the trouser validator, and it is
 * not worth making twice.
 */
export function validateWaistcoat(m: WaistcoatMeasures): string[] {
  const problems = positiveMeasureProblems(m);
  if (problems.length > 0) return problems;

  if (m.length <= m.naturalWaist) {
    problems.push(
      `length (${m.length}") must exceed the natural waist (${m.naturalWaist}") — the front hangs below the waist`,
    );
  }
  if (m.opening >= m.length) {
    problems.push(`opening (${m.opening}") must be shorter than the length (${m.length}") — the garment has to close somewhere`);
  }
  return problems;
}
