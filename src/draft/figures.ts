/**
 * A figure a draft's SHAPE hangs off, declared so it can be swept.
 *
 * Only figures the **draft itself decided** belong here — never one the book prints. A
 * ⅜in hollow that Diagram 1 states is not adjustable; where that seam leaves its
 * construction line, which the book never says, is. A draft with nothing to declare is
 * one whose shape is entirely its point table's, which is worth seeing.
 *
 * `basis` carries CLAUDE.md's distinction into the panel rather than leaving it in the
 * comments: a figure filed as **read** does not get re-checked and one filed as
 * **guessed** does, so a slider on a read figure is an argument with the drawing and
 * says so on its face. The `why` is the constant's own case in one line — a figure
 * moved without its reasoning in view is how a reading becomes a preference.
 *
 * ---------------------------------------------------------------------------
 * WHY DECLARED RATHER THAN TUNED
 * ---------------------------------------------------------------------------
 * A shape constant written as a bare literal inside a seam recipe is invisible three
 * ways at once: the tailor cannot move it, the interpretation table does not print it,
 * and nothing records whether it was read off the plate or guessed here. So it gets
 * settled the expensive way — edit, render, crop the plate, look, edit again — by
 * whoever is drafting, on a judgement that is the tailor's to make.
 *
 * Declaring it instead ends the drafting pass at the point where the judgement starts:
 * the figure ships at its first honest value, with its `basis` and its `why`, and the
 * sweep happens in front of the drawing.
 *
 * `SeatSeam`'s figures were the first of these and `seatSeam.ts` re-exports both names,
 * so nothing that already spoke this vocabulary had to move. Nothing here is specific to
 * a seat seam, or to trousers.
 */

export interface SeamFigure {
  /** The key the builder reads its override under. */
  readonly key: string;
  readonly label: string;
  /** What the draft ships with. */
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /**
   * The draft's own unit, so the panel can print the number honestly. A figure that is a
   * multiple rather than a length takes 'x' — the shaper's hump amount is one, and printing
   * it as inches would read as a distance off the seam, which it is not. A figure that is a
   * direction takes 'deg'.
   */
  readonly unit: 'in' | 'cm' | 'x' | 'deg';
  /** Whether the committed value was read off the source or guessed by this repo. */
  readonly basis: 'read' | 'guessed';
  readonly why: string;
}

/** Overrides for a draft's `SeamFigure`s, by key. Absent keys keep their committed value. */
export type SeamTuning = Readonly<Record<string, number>>;

/** A figure's committed value, or the override standing in for it. */
export function tuned(f: SeamFigure, t: SeamTuning | undefined): number {
  return t?.[f.key] ?? f.value;
}

/**
 * The same, for a draft that keeps its figures in a list and names them by key —
 * which every jacket's seam file does.
 *
 * **Throws on an unknown key** rather than falling back to a default: the keys are the
 * seam file's own, and a typo in one would otherwise be a shape silently reverting to a
 * number nobody chose. `docs/mistakes.md` §14's failure mode exactly.
 */
export function figureIn(figures: readonly SeamFigure[], key: string, t: SeamTuning | undefined): number {
  const f = figures.find((x) => x.key === key);
  if (f === undefined) throw new Error(`figureIn: no figure named "${key}"`);
  return tuned(f, t);
}
