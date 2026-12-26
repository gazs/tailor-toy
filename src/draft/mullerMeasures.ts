/**
 * The measurements a **Müller** (M. Müller & Sohn / Rundschau) draft is built
 * from.
 *
 * A third measures type, after the trousers' (`measures.ts`, seat scale) and the
 * waistcoat's (`waistcoatMeasures.ts`, chest scales) — the registry being generic
 * over the measures type is what lets a German draft in without the English
 * drafts carrying fields they must ignore.
 *
 * **Everything is in centimeters.** That is not a display nicety: the Müller
 * book states every figure in cm and the drafts are checked against a chart in
 * cm, so a Müller draft's drafting space is cm and its world coordinates are cm.
 * The geometry layer is unitless and does not care; the places that print
 * lengths for a human do, and they take the unit from the module
 * (`DraftModule.units`).
 *
 * There is deliberately **no scale** here. The English system derives most of a
 * draft from one number (half the seat); Müller instead derives a set of named
 * auxiliary measures, each with its own calculation and its own adjustment
 * range, and the book is explicit that this is the system's signature: *"The
 * most important feature of the M.Mueller & Son menswear cutting system is that
 * each pattern has its own measurement calculations, which have been set up to
 * match the design"* (p. 7). The auxiliary measures therefore live with each
 * draft (`muller/onePleatTrousers.ts` derives its own), not here — a second
 * Müller draft would derive different ones from these same body measures.
 *
 * Müller drafts are **net**: no seam allowance is drawn into the pattern. The
 * ease the pattern carries is verified against the body measure instead ("Verify
 * the Hip Measurement", p. 19), which is the opposite bookkeeping from CPG/MTOC,
 * where the drafted lines are cut lines with ¼″ already in them.
 */

import { positiveMeasureProblems } from './measures';

/** The five measures the **trouser** charts take, book pp. 7–8 and 15. */
export interface MullerMeasures {
  /**
   * Wbg, waistband girth: *"horizontally around 3 cm above the hipbone or
   * measure the finished waistband over well fitting trousers"* (p. 8).
   * Not the waist girth — Müller keeps the two distinct.
   */
  readonly waistband: number;
  /** Hg, hip girth: *"horizontally over the widest part of the hip"* (p. 7). */
  readonly hip: number;
  /** Hw, hem width: the finished hem, *"depending on style and preference"* (p. 8). */
  readonly hem: number;
  /** Sl, side length: *"vertically from the bottom of the waistband to the top of the sole"* (p. 8). */
  readonly sideLength: number;
  /** Is, inseam: *"from the crotch to the top of the sole"* (p. 8). */
  readonly inseam: number;
}

/**
 * Sanity checks, held to the same standard as the other two validators: each
 * catches an input that would draft happily and be nonsense.
 */
export function validateMuller(m: MullerMeasures): string[] {
  const problems = positiveMeasureProblems(m);
  if (problems.length > 0) return problems;

  if (m.sideLength <= m.inseam) {
    problems.push(
      `side length (${m.sideLength} cm) must exceed the inseam (${m.inseam} cm) — their difference is the body rise`,
    );
  }
  return problems;
}

// ---------------------------------------------------------------------------
// THE WAISTCOAT'S OWN THREE — a different chart in the same book
// ---------------------------------------------------------------------------

/**
 * The **three** body measures the waistcoat chart takes, book p. 62.
 *
 * A second Müller measures type rather than fields bolted onto the trousers',
 * for the reason `waistcoatMeasures.ts` gives on the English side: a waistcoat
 * and a trouser share no measure at all here — not even a name. The trouser
 * chart takes a waistband girth, a hip girth, a hem width and two lengths; this
 * one takes a height and two girths, and derives eight auxiliaries from them.
 *
 * **Everything is in centimeters**, and the draft is **net**, as everywhere in
 * this book.
 *
 * The auxiliaries (Nw, Sd, Bwl, Ad, Bw, Sw, Cw, Abw) live with the draft, not
 * here — same rule as the trousers': *"each pattern has its own measurement
 * calculations"* (p. 7), and a second waistcoat chapter (the stocky and belly
 * figures, pp. 68–75) computes several of them differently from these same
 * three body measures.
 */
export interface MullerWaistcoatMeasures {
  /** Bh, body height: the whole man, standing. The back waist length comes off it. */
  readonly bodyHeight: number;
  /** Cg, chest girth: *"horizontally over the fullest part of the chest"* (p. 7). Six of the eight auxiliaries come off it. */
  readonly chest: number;
  /** Wg, waist girth. Only the abdomen width and the waist tape use it. */
  readonly waist: number;
  /** Measured nape to waist (p. 9). The p. 62 chart supplies the fallback. */
  readonly backWaistLength?: number;
}

/** Size 50 uses the midpoint of the 1.5–2 cm range on p. 62. */
export const BWL_ADD = 1.75;

export function waistcoatDepths(m: MullerWaistcoatMeasures) {
  return {
    backWaistLength: m.backWaistLength ?? m.bodyHeight / 4 + BWL_ADD,
    scyeDepth: m.chest / 8 + 12.5,
  };
}

/**
 * Sanity checks, to the same standard as the trousers' — each catches an input
 * that would draft happily and be nonsense.
 *
 * **There is deliberately no chest-must-exceed-waist check.** The English
 * waistcoat validator does not have one either, and for the same reason: this
 * very book's next two chapters draft a *stocky* figure (size 25: 95 chest, 100
 * waist) and a *belly* figure (size 51: 102 chest, 106 waist). A validator that
 * rejected those would reject the book. `docs/mistakes.md` §10.
 */
export function validateMullerWaistcoat(m: MullerWaistcoatMeasures): string[] {
  const { backWaistLength, ...taken } = m;
  const problems = positiveMeasureProblems<string>(backWaistLength === undefined ? taken : { ...taken, backWaistLength });
  if (problems.length > 0) return problems;

  const depths = waistcoatDepths(m);
  if (depths.backWaistLength <= depths.scyeDepth) {
    problems.push(
      `back waist length (${depths.backWaistLength} cm) must exceed scye depth (${depths.scyeDepth} cm)`,
    );
  }

  // The back width formula the draft implements is stated "up to 112 cm chest"; above
  // that the book switches to another (1/10 Cg + 10 to 10.5 — `basicWaistcoat.ts`)
  // which is not implemented. Refusing beats quietly drafting a large chest on the
  // small-size back width.
  if (m.chest > 112) {
    problems.push(
      `chest girth (${m.chest} cm) is past 112 cm, where the book switches its back width formula — ` +
        'the large-size Bw is not implemented',
    );
  }
  return problems;
}

// ---------------------------------------------------------------------------
// THE SUIT JACKET'S FIVE — the waistcoat's three, plus the hip and the sleeve
// ---------------------------------------------------------------------------

/**
 * The **five** body measures the suit jacket chart takes, book p. 80.
 *
 * A third Müller measures type. It is the waistcoat's three with two added
 * rather than a fresh set — the jacket covers the hip, so it takes the hip
 * girth, and it has a sleeve, so it takes the sleeve length — and the two
 * charts share the names for the three they have in common. They do **not**
 * share the auxiliary calculations: the jacket's neck width is 1/10 of ½ Cg +
 * 3 cm as the waistcoat's is, but its back waist length is ¼ Bh flat where the
 * waistcoat adds 1.5–2 cm, its scye width is ⅛ Cg + 2.5–3.5 where the
 * waistcoat's is ⅛ Cg + 0–0.5, and its chest width is 2/10 Cg + 1–1.5 where the
 * waistcoat deducts from ¼ Cg. So the auxiliaries live with the draft, as
 * everywhere in this book.
 *
 * **Centimeters, and net**, like every draft from it.
 */
export interface MullerJacketMeasures {
  /** Bh, body height. The back waist length, the hip depth and the jacket's length all come off it. */
  readonly bodyHeight: number;
  /** Cg, chest girth: *"horizontally over the fullest part of the chest"* (p. 7). Six auxiliaries come off it. */
  readonly chest: number;
  /** Wg, waist girth. The abdomen width, and nothing else. */
  readonly waist: number;
  /** Hg, hip girth: *"horizontally over the widest part of the hip"* (p. 7). The hip verification in step 8. */
  readonly hip: number;
  /** Slg, sleeve length. Unused by the body block; the two-piece sleeve is drafted on it. */
  readonly sleeveLength: number;
}

/**
 * Sanity checks, to the same standard as the other three validators.
 *
 * **No chest-must-exceed-waist check, and no chest-must-exceed-hip check** —
 * for the reason `validateMullerWaistcoat` gives, and because this very chapter
 * is followed by *"Basic Suit Jacket Block for a Stocky Figure"* (p. 105) and
 * *"…for a Belly Figure"* (p. 111), whose figures both fail such a rule.
 */
export function validateMullerJacket(m: MullerJacketMeasures): string[] {
  const problems = positiveMeasureProblems(m);
  if (problems.length > 0) return problems;

  // Lg = ½ Bh − 11 to 13 has to reach past the waist, or the jacket has no skirt at
  // all; ¼ Bh is the waist, so this is Bh/4 > 11 to 13, i.e. a body about a metre
  // tall. Arithmetic nonsense rather than an unusual figure.
  if (m.bodyHeight / 2 - 13 <= m.bodyHeight / 4) {
    problems.push(
      `body height (${m.bodyHeight} cm) is too short — the jacket length (½ Bh minus 11 to 13 cm) ` +
        'would land above the waistline (¼ Bh)',
    );
  }

  // Bw = 2/10 Cg + 0.5 to 1 is stated "up to 100 Cg"; above it the book switches to
  // 1/10 Cg + 10.5 to 11, which IS implemented here (`deriveMullerJacket`), so this
  // is not a refusal — only the two Bw formulas' own crossover is worth stating, and
  // it is stated at the constant.
  return problems;
}
