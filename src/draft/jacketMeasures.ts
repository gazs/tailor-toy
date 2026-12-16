/**
 * The measurements a **lounge jacket** draft is built from, and the values derived
 * from them.
 *
 * MTOC Vol. I, p. 95, prints them as one line:
 *
 * > MEASURES: 16½″ natural waist; 29″ full length; 7¾″ x-back; 21″ to elbow; 32″ to
 * > cuff; 36″ chest; 32″ waist; 38½″ seat.
 * >
 * > *Chest Scale is ½ Chest—18″.*
 * > *Working Scale is ⅓ Chest plus 6″—18″.*
 *
 * A separate type from `waistcoatMeasures.ts`, and not because of the scales — those
 * are the same two, off the same chest, and Ch X says so outright (*"the two scales
 * already described will be applied"*). It is separate because the **body measures
 * differ**: a jacket takes a seat and two sleeve lengths that no waistcoat here asks
 * for, and takes a full length and an x-back where the waistcoat takes an opening and
 * a front length. Three of the eight are shared; five are not.
 *
 * Everything is in inches.
 *
 * ---------------------------------------------------------------------------
 * THE TWO SCALES, AND THE TRAP IN THEM — THE SAME ONE AS THE WAISTCOAT'S
 * ---------------------------------------------------------------------------
 * **They are both 18″ at the 36″ chest the book works**, so every printed figure in
 * this draft comes out the same either way and the worked example cannot tell them
 * apart. Code using one scale throughout would agree with the book at every one of
 * its forty-one points and be wrong at every other size.
 *
 * | chest | chest scale | working scale |
 * | --- | --- | --- |
 * | 32″ | 16″ | 16⅔″ |
 * | **36″** | **18″** | **18″** |
 * | 44″ | 22″ | 20⅔″ |
 * | 48″ | 24″ | 22″ |
 *
 * This draft is better placed than the waistcoat was: its instructions **name the
 * scale nine times out of nine**, and they alternate — the working scale at 1, 7, 17,
 * 23 and 40, the chest scale at 11 and 20 — so there is no instruction here where the
 * choice had to be argued from theory. Every `reading` below says which it names.
 *
 * `test/draft/loungeJacket.test.ts`'s *the two scales* pins the divergence at 44″, so a draft that
 * silently used one scale for both fails there even though it passes at 36″.
 */

import { positiveMeasureProblems } from './measures';

/** The eight measures MTOC's jacket and coat drafts take, p. 95. */
export interface JacketMeasures {
  /** Chest girth. Both scales come off this. */
  readonly chest: number;
  /** Waist girth. Applied once across both pieces, from 5 to 32. */
  readonly waist: number;
  /**
   * Seat girth. Used **once**, at 34: *"the difference between the ½ chest and ½ seat
   * measures"* — so the seat enters this draft only as how much wider the body is at
   * the seat than at the chest, and a seat equal to the chest would leave the forepart's
   * side seam squared down from 19.
   */
  readonly seat: number;
  /** **A length, not a girth**: nape to the natural waist. The book's "16½″ natural waist". */
  readonly naturalWaist: number;
  /** Nape to the bottom of the coat. The book's "29″ full length". */
  readonly fullLength: number;
  /** Across the back, half. Used at 12, plus one seam. */
  readonly xBack: number;
  /**
   * Nape over the shoulder to the elbow. **Diagram 15 does not use it** — it is the
   * sleeve's, and the sleeve is a later draft in the same chapter. Carried here because
   * the book prints it in this draft's measure line and a jacket is ordered with it.
   */
  readonly toElbow: number;
  /** And on to the cuff. **Diagram 15 does not use it either.** */
  readonly toCuff: number;
  /**
   * MTOC Ch. XIV, Section A: how far the neck points stand above (plus, long neck or
   * sloping shoulders) or below (minus, short neck or square shoulders) the block's.
   * Nought, or absent, for the proportionate figure. Only drafts that list the field
   * offer it (`mtoc/figureVariations.ts`).
   */
  readonly neck?: number;
  /**
   * MTOC Ch. XIV, Section C: the erect figure, in inches, nought or absent for the
   * proportionate figure. The back is shortened and the front shoulder raised by it.
   */
  readonly erect?: number;
  /** MTOC Ch. XIV, Section B: the stooping figure, in inches, nought or absent for the proportionate. */
  readonly stoop?: number;
  /** MTOC Ch. XIV, Section D: the short stocky figure, the scye's advance in inches (the book says "say ½″"). */
  readonly stocky?: number;
}

export interface JacketDerived {
  /** ½ chest. */
  readonly chestScale: number;
  /** ⅓ chest + 6″. Equal to the chest scale at a 36″ chest and at no other size. */
  readonly workingScale: number;
}

export function deriveJacket(m: JacketMeasures): JacketDerived {
  return { chestScale: m.chest / 2, workingScale: m.chest / 3 + 6 };
}

/**
 * ¼in, stated for this chapter on its own first page.
 *
 * Ch X, p. 94: *"In all the drafts shown throughout this section allowance is made for
 * ¼″ seams, except where otherwise stated. Additional seams (that is, non-standard
 * ones) will be specially noted."* Word for word what Ch IX says for the waistcoats, so
 * the coat half of the book is governed by the same sentence as the waistcoat half.
 *
 * The draft then leans on it once, in a way no other draft here does: *"12 from 1 is the
 * x-back measure plus **one seam** (the centre back seam is sewn in the mark)"*. The
 * across-back is a body measure taken over the back; the drafted back is one seam wider
 * than the body because the centre back seam eats a quarter inch of it.
 */
export const JACKET_SEAM_ALLOWANCE = 0.25;

/** The book's own worked example, p. 95. Kept as the regression fixture. */
export const JACKET_EXAMPLE_MEASURES: JacketMeasures = {
  naturalWaist: 16.5,
  fullLength: 29,
  xBack: 7.75,
  toElbow: 21,
  toCuff: 32,
  chest: 36,
  waist: 32,
  seat: 38.5,
};

/**
 * *A First Course in Gentlemen's Garment Cutting*'s own worked example, p. 69, for the
 * lounge jacket on pp. 69–72 — **the same eight measures in the same order**, which is
 * what let that draft take this type unchanged:
 *
 * > MEASURES: 16½in. natural waist; 29½in. full length; 7¾in. across back; 21in. to
 * > elbow; 32in. to cuff; 36in. chest; 32in. waist; 39in. seat.
 *
 * Two differ from MTOC's: half an inch longer in the body, half an inch bigger in the
 * seat. Everything else is the same figure on the same body, which is why the two coats
 * can be laid over each other.
 */
export const FC_JACKET_EXAMPLE_MEASURES: JacketMeasures = {
  naturalWaist: 16.5,
  fullLength: 29.5,
  xBack: 7.75,
  toElbow: 21,
  toCuff: 32,
  chest: 36,
  waist: 32,
  seat: 39,
};

/**
 * Sanity checks. Each one catches an input that would otherwise draft happily and be
 * nonsense.
 *
 * As in `waistcoatMeasures.ts` there is deliberately **no** "chest must exceed waist"
 * check: MTOC's own corpulent chapter works a 48″ chest against a 52″ waist (p. 169).
 * That is `docs/mistakes.md` §10 and it is not worth making a third time.
 *
 * There is no "seat must exceed chest" check either, and for the same reason — 34 is a
 * *difference*, and a figure with a smaller seat than chest simply squares the forepart's
 * side seam the other way. The book's Ch V table has seat under chest from the 44″
 * column up.
 */
export function validateJacket(m: JacketMeasures): string[] {
  const { neck, erect, stoop, stocky, ...girths } = m;
  const problems = positiveMeasureProblems(girths);
  if (neck !== undefined && !Number.isFinite(neck)) problems.push('neck must be a number of inches, plus or minus');
  for (const [name, v] of [['erect', erect], ['stoop', stoop], ['stocky', stocky]] as const) {
    if (v !== undefined && !(Number.isFinite(v) && v >= 0)) problems.push(`${name} must be nought or more inches`);
  }
  if (problems.length > 0) return problems;

  if (m.fullLength <= m.naturalWaist) {
    problems.push(
      `full length (${m.fullLength}") must exceed the natural waist (${m.naturalWaist}") — the coat hangs below the waist`,
    );
  }
  // 3 is 8in below the waist line and 4 is the bottom: a coat shorter than that has its
  // seat line below its own hem, and 34 would be drafted onto thin air.
  if (m.fullLength + 0.5 <= m.naturalWaist + 0.25 + 8) {
    problems.push(
      `full length (${m.fullLength}") leaves the seat line at or below the bottom — ` +
        'the seat line is drafted 8in under the waist and 34 sits on it',
    );
  }
  if (m.xBack * 2 >= m.chest) {
    problems.push(`x-back (${m.xBack}") is half the chest or more — the back would reach round the front`);
  }
  return problems;
}
