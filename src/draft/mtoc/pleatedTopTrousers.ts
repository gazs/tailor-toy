/**
 * The Pleated-Top Trousers draft — MTOC Vol. I, Diagram 3, pp. 53–56 — as a
 * reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * Same shape as `plainTopTrousers.ts`, which is the draft this one varies: the
 * book's own daily-wear style, being the plain-top construction plus **two
 * pleats** at the topside waist, a **separate waistband** (its own little
 * draft, with its own 0–5), and **permanent turn-ups**. Every `reading` names
 * the plain-top point that plays the same structural role, because the two
 * drafts are the same construction under different numbers and that
 * correspondence is what makes a reading checkable. The full diff is in
 * `docs/sources/mtoc/pleated-top-trousers/README.md`.
 *
 * `npm run draft:table:pleated-top` prints it.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here.
 *
 * The origin is the book's own point **0**, at the foot of the main
 * construction line 0–1–2 — the **side-seam side**, with the fork extending
 * into negative x, exactly as the plain-top. One difference reaches into the
 * coordinates: the pleat allowance pushes the topside's waist and seat past
 * the main line, so **17, 18, 22 and 24 have positive x** — the drawn side
 * seam bulges outside the construction line it hangs from, which no plain-top
 * point does.
 *
 * Heights, for orientation (the *working* lengths — the book deducts 1in from
 * both stated lengths for the turn-up before drafting, and the drafted bottom
 * line is the finished length):
 *
 *     2 . . . . . the top line          working side-seam less 1¼in above 0
 *     7–A . . . . the seat line         ⅙ scale above the fork line
 *     1 . . . . . the fork line         working leg + ¼in above 0
 *     10  . . . . the knee line         ½ working leg less 2in below the fork line
 *     0 . . . . . the bottom line       the origin
 *
 * The waistband is a separate flat piece; its points are drafted in a small
 * frame of their own below the bottom line so they cannot collide with the
 * leg, and carry ids `wb0`–`wb5` for the book's 0–5.
 */

import { derive, type Derived, type Measures } from '../measures';
import {
  along,
  alongBisector,
  at,
  dist,
  down,
  left,
  normalTo,
  onHorizontal,
  onLineAtY,
  right,
  sweep,
  tapeMeetsArc,
  up,
} from '../bookGeometry';
import { resolvePoints } from '../engine';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type PleatedTopTrouserPointId =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | 'A' | '8' | '9'
  | '10' | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18'
  | 'W' | 'C' | 'D' | 'E' | 'F'
  | 'L' | '19' | '20' | '21' | '23' | '22' | '24' | '25' | '26' | 'H'
  | 'wb0' | 'wb1' | 'wb2' | 'wb3' | 'wb4' | 'wb5';

export type DraftCtx = GenericDraftCtx<PleatedTopTrouserPointId, Measures, Derived>;
export type PointDef = GenericPointDef<PleatedTopTrouserPointId, Measures, Derived>;

/** The book's own worked example, p. 53. The side-seam is ½in longer than the plain-top's on the same leg. */
export const PLEATED_TOP_EXAMPLE_MEASURES: Measures = {
  sideseam: 42.5,
  leg: 30,
  waist: 32,
  seat: 38,
  knee: 23,
  bottom: 20,
};

/**
 * The turn-up deduction, p. 53: *"The bottom width given for this draft is 20″; a
 * deduction of 1″ from the lengths mentioned will therefore be made."* Both stated
 * lengths — side-seam and inside leg — lose this inch before drafting, and the
 * drafted bottom line is then *"the actual length of the trousers when the turn-up
 * has been made."* A **read** figure, and the book calls it width-dependent (it is
 * satisfactory "for an average, finished length of leg").
 */
export const DEDUCTION_FOR_PTU = 1;

/**
 * The two pleats, p. 55: *"17 from 16 is the amount required in the two pleats; in
 * this case it is 3″—1¾″ for the front pleat and 1¼″ for the rear one."* **Read**
 * figures, twice over: D is set 1¾in from C and the rear pleat is named 1¼in again
 * at E, and both sit inside the opening paragraph's stated ranges (front 1½–2″,
 * rear 1–1¾″). The pair sums to the 3in the same sentence states.
 */
export const FRONT_PLEAT = 1.75;
export const REAR_PLEAT = 1.25;

/**
 * The turn-up allowance drawn below the bottom line. The plate brackets it **4½**;
 * the text says only that for fraying materials *"about 5″ or 5¼″"* is advisable,
 * which corroborates 4½ as the normal figure. CPG Diagram 1 closes with the same
 * 4½in for its P.T.U. — two books, one allowance. **Read** (from the engraving's
 * own numeral, not scaled off it).
 */
export const TURN_UP_ALLOWANCE = 4.5;

/**
 * The finished waistband, p. 53: *"the latter will be 1¾″ wide when finished"* —
 * stated again by the opening paragraph as the usual width. The band piece is
 * drafted 2¼in deep, *"width of band plus two seams"*, which adds up exactly:
 * 1¾ + 2 × ¼. Both **read**.
 */
export const BAND_FINISHED_WIDTH = 1.75;
export const BAND_DEPTH = 2.25;

/**
 * How far the band's end edge 2–5 leans back from square-to-the-band.
 *
 * The shape is the tailor's: *"the two long sides start out
 * parallel at 4-O. the side at 3 turns gently but keeps going straight after
 * that. the other side bends smoothly into 5. when it reaches 5 it is a right
 * angle to the 5-2 line."* So the near edge is two straights with a gentle
 * turn at 3 (which is 3's whole job — "Connect 2–3–0" is those two lines), and
 * the **right angle is at 5**, where the far edge's smooth bend arrives square
 * on the end. The end's lean is the one figure the book does not state: this
 * is a **judgement call from the plate**, where the drawn end edge tilts about
 * 20° with the 5 corner protruding. Listed with the judgement calls.
 */
export const BAND_END_TILT_DEG = 20;

/**
 * Half an inch taken out of the underside by the dart at H — *"shape a ½″ dart as
 * shown"*. **Read**.
 *
 * Its length is not stated — the book only draws the wedge — and the figure here
 * is **reused from the similar draft**, per the tailor's method: *"if the length
 * of the dart is not stated, check how long the other similar trouser had it.
 * you will find that a lot of these values are going to be reusable between
 * similar drafts."* The similar trouser is CPG's pleated (same style, same
 * separate band, same open V dart), which states its dart outright: *"Shape 1in.
 * out in the waist dart, 4½ins. in length to 25."* The engraved wedge here
 * measures about 3.9in tip to tip through the plate fit — inside the plate's
 * slop of 4½, and ruling out the plain-top fish's 6in.
 */
export const DART_WIDTH = 0.5;
export const DART_LENGTH = 4.5;

/** The working lengths — the book's own 1in deduction applied once, here. */
function workingLeg(m: Measures): number {
  return m.leg - DEDUCTION_FOR_PTU;
}
function workingSideseam(m: Measures): number {
  return m.sideseam - DEDUCTION_FOR_PTU;
}

/**
 * The band end's two directions, both hung off `BAND_END_TILT_DEG`: `toward5`
 * is the end edge's run from 2 down to 5, and `arrivalAt5` is the direction the
 * far edge is travelling when it lands there — square to the end, which is the
 * tailor's right angle at 5. wb5 and the pieces file both read these, so the
 * point and the drawn edges cannot disagree.
 */
export function bandEndGeometry(
  wb0: { x: number; y: number },
  wb1: { x: number; y: number },
): { toward5: { x: number; y: number }; arrivalAt5: { x: number; y: number } } {
  const d = dist(wb0, wb1);
  const a = { x: (wb1.x - wb0.x) / d, y: (wb1.y - wb0.y) / d }; // along the band, 0 -> 1
  const rad = (BAND_END_TILT_DEG * Math.PI) / 180;
  // The rise direction is the way wb2's spring goes: +y in this frame; the
  // depth (toward the 4-edge) is its negation.
  return {
    toward5: { x: a.x * Math.sin(rad), y: -Math.cos(rad) },
    arrivalAt5: { x: a.x * Math.cos(rad), y: Math.sin(rad) },
  };
}

// -- the draft ----------------------------------------------------------------

export const PLEATED_TOP_TROUSER_POINTS: readonly PointDef[] = [
  // -- Section A, the topside ------------------------------------------------

  {
    id: '0',
    part: 'topside',
    book: 'Draw the main construction line, 0–1–2.',
    reading:
      'The origin, at the foot of the main construction line — the **side-seam** side, the fork extending into negative x. The plain-top\'s 0, exactly.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'topside',
    book: '1 from 0 is the leg length plus ¼″.',
    reading:
      'Up from 0 by the **working** leg (the stated 30in less the 1in turn-up deduction) plus ¼in: the **fork line**. The plain-top\'s 1, with the deduction in front of it — its instruction text is identical, but "the leg length" here means the already-deducted 29in, per the paragraph above it.',
    resolve: (c) => up(c.p('0'), workingLeg(c.m) + 0.25),
  },
  {
    id: '2',
    part: 'topside',
    book: '2 from 0 is the side-seam length less 1¼″. (This deduction takes into account the loss in making-up, the waist seam and width of the band; the latter will be 1¾″ wide when finished.)',
    reading:
      'Up from 0 by the working side-seam (42½ less the 1in) **less 1¼in**: the **top line**, where the trouser body stops and the separate band takes over. The plain-top\'s 2 *added* ½in here; the sign flips because the band supplies the topmost 1¾in of the finished rise. The line 6–2 at this height is what the book later calls "the line 6–2", and the pleats hang from it.',
    resolve: (c) => up(c.p('0'), workingSideseam(c.m) - 1.25),
  },
  {
    id: '3',
    part: 'topside',
    book: '3 from 1 is ⅓ scale.',
    reading:
      'Left from 1 along the fork line: the **leg centre**. The plain-top\'s 3, same words. The vertical through it carries the knee at 10 and the bottom at 11, and continues *up* to C at the waist for the front pleat.',
    resolve: (c) => left(c.p('1'), c.d.scale / 3),
  },
  {
    id: '4',
    part: 'topside',
    book: '4 from 3 is ⅙ scale; 5 from 4 is ⅙ scale plus ¼″.',
    reading: 'Left from 3: the foot of the **fly vertical** (4, 7, 8, 6 stand on it). The plain-top\'s 4.',
    resolve: (c) => left(c.p('3'), c.d.scale / 6),
  },
  {
    id: '5',
    part: 'topside',
    book: '4 from 3 is ⅙ scale; 5 from 4 is ⅙ scale plus ¼″.',
    reading: 'Left again: the **topside\'s fork**. The plain-top\'s 5, same figures to the quarter-inch.',
    resolve: (c) => left(c.p('4'), c.d.scale / 6 + 0.25),
  },
  {
    id: '6',
    part: 'topside',
    book: 'Square up from 4 to 6, on the line squared from 2.',
    reading:
      'Up the fly vertical to the top line: the **front waist corner** of the trouser body. The plain-top\'s 6 — but where that draft then dropped 2in to a waist line, this one measures the waist along the 6–2 line itself: the band replaces the drop.',
    resolve: (c) => at(c.p('4').x, c.p('2').y),
  },
  {
    id: '7',
    part: 'topside',
    book: '7 from 4 is ⅙ scale; 8 from 7 is the same.',
    reading: 'Up the fly vertical by ⅙ scale: the **seat line**. The plain-top\'s 7.',
    resolve: (c) => up(c.p('4'), c.d.scale / 6),
  },
  {
    id: 'A',
    part: 'topside',
    book: 'Square out from 7 to A.',
    reading:
      'The seat line squared out to the main construction line: 1\'s x at 7\'s y. The plain-top\'s **8** — the letter replaces the numeral because this draft spends 8 elsewhere. 7→A is the topside\'s seat width, and the underside\'s seat total is measured against it ("*not* to 18, which includes part of the pleat allowances").',
    resolve: (c) => at(c.p('1').x, c.p('7').y),
  },
  {
    id: '8',
    part: 'topside',
    book: '7 from 4 is ⅙ scale; 8 from 7 is the same.',
    reading:
      'A second ⅙ up the fly vertical, so 8 stands ⅓ scale above the fork line: where the fly line **leaves the vertical**. The plain-top\'s 12, and L is measured off it the same way.',
    resolve: (c) => up(c.p('7'), dist(c.p('4'), c.p('7'))),
  },
  {
    id: '9',
    part: 'topside',
    book: 'Halve the angle at 4 and draw a short line to 9. 9 from 4 is half the distance between 4 and 5 plus ¼″.',
    reading:
      'On the **bisector of the right angle at 4** — between the arm up to 6 and the arm out to 5 — at half of 4→5 plus ¼in. The plain-top\'s 13, word for word under a different numeral; the fork curve is faired through it.',
    resolve: (c) => alongBisector(c.p('4'), c.p('6'), c.p('5'), dist(c.p('4'), c.p('5')) / 2 + 0.25),
  },
  {
    id: '10',
    part: 'topside',
    book: '10 from 3 is ½ leg measure less 2″.',
    reading:
      'Down the leg centre by half the **working** leg less 2in: the **knee line**, 12½in below the fork here. The plain-top\'s 17 — though where that draft says "square out both sides of 17", this book never squares this knee line: 14 and 15 are simply measured each way from 10.',
    resolve: (c) => down(c.p('3'), workingLeg(c.m) / 2 - 2),
  },
  {
    id: '11',
    part: 'topside',
    book: 'Square down from 3 to locate 10 and 11. 11 is located on the line squared from 0.',
    reading:
      'The leg centre carried to the bottom line: 3\'s x at 0\'s y. The plain-top\'s 14. The turn-up allowance is drawn below this line — see `TURN_UP_ALLOWANCE`.',
    resolve: (c) => at(c.p('3').x, c.p('0').y),
  },
  {
    id: '12',
    part: 'topside',
    book: '12 from 11 and 13 from 11 are each ¼ bottom measure.',
    reading: 'Left from 11 — the **inseam** side, where the leg-seam is drawn to. The plain-top\'s 15.',
    resolve: (c) => left(c.p('11'), c.m.bottom / 4),
  },
  {
    id: '13',
    part: 'topside',
    book: '12 from 11 and 13 from 11 are each ¼ bottom measure.',
    reading: 'Right from 11 — the **side-seam** side. The plain-top\'s 16.',
    resolve: (c) => right(c.p('11'), c.m.bottom / 4),
  },
  {
    id: '14',
    part: 'topside',
    book: '14 from 10 and 15 from 10 are each ¼ knee measure. (In cases where no specific knee dimension is required, the location of point 15 may be left until the side-seam is drawn through.)',
    reading:
      'Left from 10, on the inseam side. The plain-top\'s 18 — and like it, the **pivot for the underside\'s fork sweep**.',
    resolve: (c) => left(c.p('10'), c.m.knee / 4),
  },
  {
    id: '15',
    part: 'topside',
    book: '14 from 10 and 15 from 10 are each ¼ knee measure. (In cases where no specific knee dimension is required, the location of point 15 may be left until the side-seam is drawn through.)',
    reading:
      'Right from 10, on the side-seam side. The plain-top\'s 19, and like it doing double duty: it is the **pivot the underside\'s seat width is swept about** ("With 15 as a pivot, sweep out from 18 towards 24").',
    resolve: (c) => right(c.p('10'), c.m.knee / 4),
  },
  {
    id: '16',
    part: 'topside',
    book: '16 from 6 is ¼ waist measure, net.',
    reading:
      'Right from 6 along the top line, a quarter of the waist with **nothing added** — the book\'s own italics. The plain-top\'s 10 carried ¼in of making-up allowance and sat 2in lower; here the band absorbs both. 16 is what the underside\'s waist is measured to ("*not* to 17, which includes pleat allowances"). Note 16 lands within a twentieth of an inch of E by construction — two dots the plate cannot keep apart.',
    resolve: (c) => right(c.p('6'), c.m.waist / 4),
  },
  {
    id: '17',
    part: 'topside',
    book: '17 from 16 is the amount required in the two pleats; in this case it is 3″—1¾″ for the front pleat and 1¼″ for the rear one.',
    reading:
      'The pleat allowance added on: 3in past 16, putting 17 **1½in beyond the main construction line** (positive x — no plain-top point crosses it). The top of the side seam, and the point Section B\'s raised top is drawn to. The pleats fold this 3in away, which is why every underside measurement is warned off 17.',
    resolve: (c) => right(c.p('16'), FRONT_PLEAT + REAR_PLEAT),
  },
  {
    id: '18',
    part: 'topside',
    book: '18 from A is 1″.',
    reading:
      'Right from A along the seat line, 1in past the main construction line. The side seam runs 17→18→15→13, so 18 is its seat-level waypoint; the book says the 1in *"includes part of the pleat allowances"*, which is why the underside\'s seat is measured to A and not here. No plain-top counterpart — that side seam needed no seat-level point, because nothing pushed it off the construction line.',
    resolve: (c) => right(c.p('A'), 1),
  },
  {
    id: 'W',
    part: 'topside',
    book: 'Mark back ¾″ from 5 to W, and take out the "dress" as shown by the dash lines—as described in the plain-top trousers draft.',
    reading:
      'Back along the fork line from the fork — toward 4 — by ¾in: the **dress** nick, taken from the right topside only. The plain-top\'s 21, same ¾in, and load-bearing the same way: the seat angle line is drawn from it. (The plain-top\'s second nick, 20 from 13 on the fly curve, has no counterpart here — filed as a question.) Measured on the plate at 0.83in.',
    resolve: (c) => right(c.p('5'), 0.75),
  },
  {
    id: 'C',
    part: 'topside',
    book: 'The pleats are marked by continuing the line from 3 to C, making D 1¾″ from C and F about 1½″ from 3; …',
    reading:
      'The leg centre **continued up past the fork line to the top line**: 3\'s x at 2\'s y. The front pleat\'s crease sits on the leg centre, which is the tailor\'s usual rule for a forward pleat. The engraved C sits on 3\'s vertical to one pixel. No plain-top counterpart — the pleats are this draft\'s own.',
    resolve: (c) => at(c.p('3').x, c.p('2').y),
  },
  {
    id: 'D',
    part: 'topside',
    book: '… making D 1¾″ from C …',
    reading:
      'Right from C along the top line by the front pleat. C→D is the front pleat\'s mouth, drawn as the first hatched band on the plate (1.88in drawn, "about" territory).',
    resolve: (c) => right(c.p('C'), FRONT_PLEAT),
  },
  {
    id: 'E',
    part: 'topside',
    book: '… then measuring from D to E a distance of about half that of D to 17 and dividing the amount of the rear pleat (1¼″) at point E.',
    reading:
      'Halfway from D to 17 along the top line. E is the rear pleat\'s **centre** — the 1¼in is "divided at" it, ⅝in each side — not its edge. On the book\'s figures E lands 0.04in from 16: the two are separate ideas (one is a pleat centre, one is where the waist tape stops) that all but coincide, and the plate cannot keep their dots apart. Flagged so the overlay does not misfile one as the other.',
    resolve: (c) => along(c.p('D'), c.p('17'), dist(c.p('D'), c.p('17')) / 2),
  },
  {
    id: 'F',
    part: 'topside',
    book: '… making D 1¾″ from C and F about 1½″ from 3; …',
    reading:
      'Right from 3 **along the fork line** by about 1½in. The text never says which line F is on; the engraving does — F\'s dot sits on the fork line, 1.44in from 3 by the provisional calibration. So the front pleat\'s fold runs from D at the top toward F at the fork, converging ¼in over the rise, and dies out at the fork line.',
    resolve: (c) => right(c.p('3'), 1.5),
  },

  // -- Section A, the underside ----------------------------------------------
  //
  // Drafted around the cut-out topside like the plain-top's, and mostly by the
  // same moves renumbered: the seat angle line from the dress point through a
  // point up the fly vertical, the fork swept about the topside's knee, both
  // width totals shared with the topside under the "not to 17 / not to 18"
  // cautions that the pleats make necessary.

  {
    id: 'L',
    part: 'underside',
    book: 'L from 8 is 1″; draw a line from W through L to 19.',
    reading:
      'Up the fly vertical from 8 by 1in — the plain-top\'s L, which stood 1¼in above its 12. The lower anchor of the **seat angle line**, and where the seat total is applied from. Confirmed on the plate directly above 8.',
    resolve: (c) => up(c.p('8'), 1),
  },
  {
    id: '19',
    part: 'underside',
    book: 'L from 8 is 1″; draw a line from W through L to 19. On this line 19 is 2¾″ above the line 6–2.',
    reading:
      'The seat angle line — from the dress point W through L, exactly the plain-top\'s "from 21 through L" — extended until it stands 2¾in **vertically** above the top line. The plain-top\'s B stood 3in above its A, measured along the line; here the book names the height against "the line 6–2", so the vertical reading is the stated one, not an inference. The back rise the band then sits on.',
    resolve: (c) => onLineAtY(c.p('W'), c.p('L'), c.p('2').y + 2.75),
  },
  {
    id: '20',
    part: 'underside',
    book: '20 from 19 is ½″.',
    reading:
      '½in square off the seat angle line from 19, **away from the body of the piece** — the spring at the top of the seat seam, which then runs "from 20 through L down to 21". The plain-top\'s C, sprung ¾in from its B; the band-backed top takes the smaller spring. Direction named by a landmark across the piece (15), not a sign.',
    resolve: (c) => {
      const n = normalTo(c.p('W'), c.p('L'), c.p('19'), c.p('15'), true);
      return { x: c.p('19').x + n.x * 0.5, y: c.p('19').y + n.y * 0.5 };
    },
  },
  {
    id: '21',
    part: 'underside',
    book: 'With point 14 as a pivot, sweep out from 5 to 21. 21 from 5 is ¹⁄₁₂ scale plus ½″.',
    reading:
      'Arc centred on the topside\'s knee at 14, through the topside\'s fork at 5, swung **out** by a twelfth of the scale plus ½in: the **underside\'s fork**. The plain-top\'s 23 under the same figures — its pivot was numbered 18, this one 14, both the knee\'s inseam point. Drawn on the plate 1.97in from 5.',
    resolve: (c) => sweep(c.p('14'), c.p('5'), c.d.scale / 12 + 0.5, 1),
  },
  {
    id: '23',
    part: 'underside',
    book: '23 from 20 is 1¼″.',
    reading:
      'Down the seat seam from 20, toward L, by 1¼in: where the **waist total is applied from**, and the back corner of the belt-variant top (the dash line 22→23). The plain-top\'s D, also 1¼in, measured up from its A instead of down from its C — same span of seam, entered from the other end. The plate\'s dot lands on the 20→L line at 1¼in to a couple of pixels.',
    resolve: (c) => along(c.p('20'), c.p('L'), 1.25),
  },
  {
    id: '22',
    part: 'underside',
    book: 'Measure the topside from 6 to 16 (not to 17, which includes pleat allowances), place this amount at 23 and continue to 22, ½ waist measure plus 2″.',
    reading:
      'The **sharing rule**: topside 6→16 and underside 23→22 together make half the waist plus 2in, so the tape carries the remainder from 23. Where 22 lands is **an inference**: the book states no arc (the plain-top swept its 27 about the knee), and the engraved 22 sits dead on the 6–2 level just outside 17 — so the tape is taken to the **top line extended**, which the plate cannot distinguish from the plain-top\'s sweep (they differ by under 0.05in here). The braces top then runs 22→20 straight. Same total as the plain-top, whose ½-waist figure was twice corrected before settling (`docs/mistakes.md` §12d) — read independently here and it agrees.',
    resolve: (c) => {
      const share = c.m.waist / 2 + 2 - dist(c.p('6'), c.p('16'));
      return onHorizontal(c.p('23'), c.p('2').y, share);
    },
  },
  {
    id: '24',
    part: 'underside',
    book: 'With 15 as a pivot, sweep out from 18 towards 24. Measure across the topside from 7 to A (not to 18, which includes part of the pleat allowances), place this amount at L and continue to 24, ½ seat measure plus 2½″.',
    reading:
      'Two instructions meeting, exactly the grammar of the plain-top\'s 27 applied to the **seat** instead of the waist: 24 lies on the arc about the topside\'s knee at 15 through 18 (keeping the side seam\'s upper run a swing of the topside\'s), and at the underside\'s share of the seat from L. The share is the total less topside 7→A — measured to A, the construction point, because 18 carries pleat allowance. The plain-top reached its 26 with a plain tape to the extended seat line; the sweep is this draft\'s refinement, made necessary by the side seam standing off the construction line.',
    resolve: (c) => {
      const share = c.m.seat / 2 + 2.5 - dist(c.p('7'), c.p('A'));
      return tapeMeetsArc(c.p('L'), share, c.p('15'), c.p('18'), c.p('17'));
    },
  },
  {
    id: '25',
    part: 'underside',
    book: '25 from 14 and 26 from 12 are each 1″.',
    reading:
      'Left from the topside\'s knee: the underside\'s knee on the inseam side, the whole inch of the four seams drafted onto the underside as on every draft here. The plain-top\'s 24. The leg-seam runs 21→25→26.',
    resolve: (c) => left(c.p('14'), 1),
  },
  {
    id: '26',
    part: 'underside',
    book: '25 from 14 and 26 from 12 are each 1″.',
    reading: 'The same inch at the bottom line. The plain-top\'s 25.',
    resolve: (c) => left(c.p('12'), 1),
  },
  {
    id: 'H',
    part: 'underside',
    book: 'H from 22 is about 3½″; draw a line ½″ from H to 3 and shape a ½″ dart as shown.',
    reading:
      'About 3½in from 22 **along the braces top toward 20** — the plain-top\'s G, "about 3½″ from 28" along its top edge. The dart is an **open V dart** with its ½in mouth on this edge, closing toward 3 — tailor-confirmed: *"this has a waistband! so it is just a V dart"*, where the plain-top\'s is a fish because its piece runs on past the waist ("grown on waistband with the fishtail back"). The "½″ from H" is read as the mouth\'s far corner, ½in along the edge; the length is unstated and **reused from CPG\'s pleated draft** — the similar trouser, per the tailor\'s rule — whose 4½in the drawn wedge agrees with. See `DART_LENGTH` and `pleatedTopTrouserPieces.ts#dartMouth`.',
    resolve: (c) => along(c.p('22'), c.p('20'), 3.5),
  },

  // -- The waistband ----------------------------------------------------------
  //
  // A separate flat piece with the book's own fresh 0–5, drafted here in a
  // small frame below the bottom line (wb0 sits 3in under the draft's 0) so
  // the two numbering systems cannot collide. The strip runs leftward, like
  // everything else. **The end geometry is partly undetermined** — see the
  // source README's question list — and every guessed direction below says so.

  {
    id: 'wb0',
    part: 'waistband',
    book: 'Draw the line 0—1.',
    reading:
      'The band\'s own origin, placed 3in below the trouser\'s bottom line by this file (the book draws the band on end inside the leg, which is presentation, not geometry). The line 0—1 is the band\'s length line, taken leftward.',
    resolve: (c) => down(c.p('0'), 3),
  },
  {
    id: 'wb1',
    part: 'waistband',
    book: '1 from 0 is ½ waist measure plus ½″.',
    reading:
      'Along the length line by half the waist plus ½in: the band\'s working length to the closure. The ½in matches the making-up allowance the topside\'s waist dropped when it went "net" — the band carries it instead.',
    resolve: (c) => left(c.p('wb0'), c.m.waist / 2 + 0.5),
  },
  {
    id: 'wb2',
    part: 'waistband',
    book: '2 from 1 is ½″; 3 from 1 is about 4½″. 5 from 2 … is "sprung" out ½″ beyond the level of 1.',
    reading:
      'The sprung corner: ½in from 1, standing ½in **out of the 0–1 line** — the two printed ½s used together put 2 square off 1, the spring being "beyond the level of 1", i.e. beyond the line\'s level. The plate agrees to the digit: the drawn 1→2 measures 0.51in out of the line with next to no advance. The near edge reaches it dead straight from the turn at 3 — see wb3.',
    resolve: (c) => up(c.p('wb1'), 0.5),
  },
  {
    id: 'wb3',
    part: 'waistband',
    book: '2 from 1 is ½″; 3 from 1 is about 4½″. Connect 2–3–0.',
    reading:
      'About 4½in from 1 back toward 0, on the line: **the near edge\'s turn**. Tailor-confirmed: *"the side at 3 turns gently but keeps going straight after that"* — so "Connect 2–3–0" is two straight lines meeting here, 0→3 on the line and 3→2 rising the ½in spring over the 4½in to 2, a gentle 6.3° turn. That is 3\'s whole job, and every point of the instruction has one.',
    resolve: (c) => along(c.p('wb1'), c.p('wb0'), 4.5),
  },
  {
    id: 'wb4',
    part: 'waistband',
    book: '4 from 0 is 2¼″ (width of band plus two seams).',
    reading:
      'Square off the length line at 0 by the band\'s drafted depth — 1¾in finished plus two ¼in seams, the arithmetic closing exactly. Drawn downward here; the book\'s parenthesis is the second independent statement of the finished width.',
    resolve: (c) => down(c.p('wb0'), BAND_DEPTH),
  },
  {
    id: 'wb5',
    part: 'waistband',
    book: '5 from 2 is 1¾″ and is "sprung" out ½″ beyond the level of 1. Connect 2–5–4, as indicated.',
    reading:
      'The far corner of the sprung end: 1¾in from 2 down the end edge, which leans `BAND_END_TILT_DEG` with the 5 corner protruding, as drawn. **The right angle is here, not at 2** — tailor-confirmed: *"the other side bends smoothly into 5. when it reaches 5 it is a right angle to the 5-2 line"* — the far edge starts at 4 parallel to the 0-edge and sweeps up into 5, arriving square on the end. At 1¾in the end is *"a bit smaller than O-4"*\'s 2¼, as the tailor expected.',
    resolve: (c) => {
      const { toward5 } = bandEndGeometry(c.p('wb0'), c.p('wb1'));
      return { x: c.p('wb2').x + toward5.x * BAND_FINISHED_WIDTH, y: c.p('wb2').y + toward5.y * BAND_FINISHED_WIDTH };
    },
  },
];

export type PleatedTopTrouserPoints = GenericDraftPoints<PleatedTopTrouserPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftPleatedTopTrousers(m: Measures): { points: PleatedTopTrouserPoints; d: Derived } {
  const d = derive(m);
  const points = resolvePoints(PLEATED_TOP_TROUSER_POINTS, m, d, 'draftPleatedTopTrousers');
  return { points, d };
}
