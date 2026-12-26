/**
 * The measurements a trouser draft is built from, and the values derived from
 * them.
 *
 * Everything is in inches. The English system this follows takes a handful of
 * direct measures off the body and derives the rest from a **scale** — here,
 * half the seat — so most of the draft is fractions of one number rather than
 * a long list of measurements.
 */

/** Diagram 2, CPG 17th–19th editions. Knee and bottom vary by edition. */
export const CPG_CORPULENT_BODY = { waist: 48, seat: 48, sideseam: 43, leg: 30 } as const;

/** The six measures the trouser draft needs, in inches. */
export interface Measures {
  readonly waist: number;
  readonly seat: number;
  /** Outside leg, waist to floor. */
  readonly sideseam: number;
  /** Inside leg, crotch to floor. */
  readonly leg: number;
  /** Finished knee width. */
  readonly knee: number;
  /** Finished bottom width. */
  readonly bottom: number;
}

/** Values the draft computes rather than measures. */
export interface Derived {
  /**
   * The scale everything proportional is taken from: **half the seat**.
   * "Scale equals half seat 19" in the book's worked example.
   */
  readonly scale: number;
  /**
   * Waist to crotch, as **sideseam − leg**. The book quotes "the bodyrise
   * 13ins" for a 44 sideseam and 31 leg, so it is derived, not measured.
   */
  readonly bodyrise: number;
}

/**
 * The seam this draft works to: **¼in throughout.**
 *
 * The book says "leg length plus a seam" without giving a figure. It is a
 * quarter inch. *Which* edges carry it is the part worth stating, because it
 * differs seam by seam and there is no "the seam is added to the underside" rule
 * to fall back on:
 *
 * - **The inseam carries it on both pieces** (tailor-confirmed). The underside's inseam
 *   *is* further out — the topside's 14–15 spans exactly half the knee width
 *   while the underside's 17 is a full inch outside 14 — but that inch is the
 *   "1in. for seams" at 17/18, not this ¼in: the tailor has settled it as width,
 *   all four ¼in seams drafted onto the underside.
 * - **The side seam carries it on both pieces** (tailor-confirmed: "there is
 *   also a ¼ seam allowance at 7, the same as 8"). So the two drafted edges
 *   butted together leave the sewing lines ½in apart, and the pieces have to
 *   overlap by that much for the seam they are actually joined along to
 *   coincide. See `waistline.ts`.
 * - **The seat seam is not net**, easy as it is to assume. The waist
 *   arithmetic settles it: Diagram 3 itemises its own total as "half the waist
 *   measure … plus 2ins. for seams and waist dart", and 2in − 1in of dart leaves
 *   1in, which is four ¼in seams — exactly the number of cut ends the waist edge
 *   of a half has. See §6 step 7 of `docs/reading-tailoring-drafts.md`.
 */
export const SEAM_ALLOWANCE = 0.25;

/** The book's worked example, kept as the regression fixture for the draft. */
export const EXAMPLE_MEASURES: Measures = {
  waist: 32,
  seat: 38,
  sideseam: 44,
  leg: 31,
  knee: 23,
  bottom: 19,
};

/**
 * Takes the three fields it actually reads rather than the whole `Measures`, so a
 * draft with a measure set of its own can still derive the scale and the bodyrise
 * from the one definition of each. MTOC's plus-fours takes neither the knee nor
 * the bottom and so cannot supply a `Measures` at all.
 */
export function derive(m: Pick<Measures, 'seat' | 'sideseam' | 'leg'>): Derived {
  return { scale: m.seat / 2, bodyrise: m.sideseam - m.leg };
}

export function isPositiveMeasure(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/** Pass the example's keys when a missing required measure must also fail. */
export function invalidMeasureKeys(m: object, keys = Object.keys(m)): string[] {
  return keys.filter(key => !isPositiveMeasure((m as Record<string, unknown>)[key]));
}

export function positiveMeasureProblems<K extends string>(m: Readonly<Record<K, number>>): string[] {
  return invalidMeasureKeys(m).map(name => `${name} must be a positive measurement`);
}

/**
 * The checks **every** trouser draft shares, whatever figure it is cut for.
 *
 * These are not arbitrary validations: each one catches an input that would
 * otherwise produce a draft that renders happily but is nonsense — a negative
 * bodyrise folds the pattern over itself.
 *
 * A knee narrower than the bottom is not among them: that is a **bell bottom**.
 * The knee and bottom lines each take their own half-width, and `sideSeamRun`
 * settles onto the knee with its end tangent aimed at the bottom, so the leg
 * flares as happily as it tapers.
 *
 * Split out from `validate` because the seat-against-waist check below is *not*
 * shared: a corpulent draft exists precisely for the figures it rejects.
 */
export function validateCommon(m: Pick<Measures, 'sideseam' | 'leg'>): string[] {
  const problems = positiveMeasureProblems(m);
  return problems.length ? problems : bodyriseProblems(m);
}

export function bodyriseProblems(m: Pick<Measures, 'sideseam' | 'leg'>): string[] {
  const problems: string[] = [];
  if (m.sideseam <= m.leg) {
    problems.push(`sideseam (${m.sideseam}") must exceed the leg (${m.leg}") — their difference is the bodyrise`);
  }
  return problems;
}

/**
 * Sanity-check a set of measures for a draft cut to a **proportional** figure —
 * Normal Trousers and Pleated Trousers.
 *
 * The extra check over `validateCommon` is that the seat exceeds the waist. A
 * figure whose waist has caught up with its seat is disproportionate, and the
 * book has a separate draft for it, so this points at that rather than drafting
 * something that would fit nobody.
 */
export function validate(m: Measures): string[] {
  const problems = validateCommon(m);
  if (problems.length > 0) return problems;

  if (m.seat <= m.waist) {
    problems.push(
      `seat (${m.seat}") should exceed the waist (${m.waist}") — for a waist at or above the seat, use the Corpulent Trousers draft`,
    );
  }
  return problems;
}
