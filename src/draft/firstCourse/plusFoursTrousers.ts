/**
 * The Plus Fours — Moderate Style draft — A First Course in Gentlemen's Garment
 * Cutting, pp. 32–35 — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * Same three fields as everywhere here. This is a **breech, not a trouser**, so
 * every `reading` names the point of this book's own `pleatedTrousers.ts` that plays
 * the same role above the fork line — the two are the same garment up there, both
 * banded and both pleated — and says where the plus-four departs below it. Where a
 * reading has no trouser counterpart at all, it says so, and those are the three
 * places the garment really differs.
 *
 * `npm run draft:table:fc-plus-fours` prints it, and
 * `docs/sources/first-course/plus-fours/README.md` has the transcription.
 *
 * ---------------------------------------------------------------------------
 * WHAT MAKES IT A PLUS-FOUR
 * ---------------------------------------------------------------------------
 * Three things, and the book states the reason for all three in its own preamble:
 * *"The former are much fuller in the legs; the seat is more ample. This factor has
 * to be taken into account when drafting and it will be seen that the 'angle' is
 * rather straight as compared with trousers."*
 *
 * - **The leg is cut open**, `FULLNESS` outside the main construction line at the
 *   fork line (14) and again at the small (13), with the underside `UNDERSIDE_FULLNESS`
 *   wider still at 20 and 21. No trouser draft in this repo has anything outside that
 *   line at all.
 * - **The seat angle is set by a right angle**, not by a dress point through a
 *   station on the fly vertical: *"Place the angle of the square at 15, the short arm
 *   resting on the line 15-P, and draw the seat line from 15 through 16 to 17."* P is
 *   ½in above O, so 15–P leans a little and squaring to it is what produces the
 *   book's own "rather straight" angle. The seat line is defined by a right angle
 *   rather than by two points.
 * - **The leg does not end at the leg measure.** 8 is the *small*, where the garter
 *   buckles, and 9 hangs `OVERLAP` below it. The cloth below the small is the
 *   fall-over, and the width at 9 is a **gathering** width, not a finished one.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, and the frame is **not** the two trousers'. Those hang
 * on a vertical at the side seam with 0 at its foot; this draft's **O is on the fork
 * line at the side-seam end**, and everything is squared out and down from it. So
 * **y = 0 is the fork line**, the waist is above it and the leg below, and x is
 * negative over most of the draft — the only things to the right of the origin being
 * the fullness struck out for the leg.
 *
 * Left to right on the fork line: `3X · 3 · M · 2 · 1 · O · 14 · 20`.
 *
 * The book writes both `0` and `O` for the starting point, in the same paragraph
 * ("0 is the starting point"; "X is on the line squared down from O"). One point, two
 * glyphs; it is `O` here.
 *
 * Heights, for orientation:
 *
 *     17  . . . . the top of the seat line   3in along it from 16
 *     4–7 . . . . the waist line             the rise less the band, above the fork
 *     5 . . . . . where the fall leaves the vertical   ⅓ scale above the fork
 *     15  . . . . the seat line's foot       ⅙ scale above the fork
 *     O . . . . . the fork line              y = 0
 *     8 . . . . . the small, the garter line  ½ leg below the fork
 *     9 . . . . . the bottom line            `OVERLAP` below the small
 */

import type { Point } from '../../geom/types';
import { derive, type Derived } from '../measures';
import { type BreechesMeasures, validateBreeches } from '../breechesMeasures';
import {
  along,
  alongBisector,
  at,
  dist,
  down,
  halfway,
  left,
  normalTo,
  onHorizontal,
  onLineAtY,
  right,
  sweep,
  up,
} from '../bookGeometry';
import { resolvePoints } from '../engine';
import { smallBelowFork } from './bookRules';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type FcPlusFoursPointId =
  // the topside
  | 'O' | '1' | '2' | '3' | '4' | '5' | '6' | 'A' | 'B' | 'C' | 'D' | '7'
  | '8' | '9' | '10' | '11' | 'X' | '13' | '14' | 'E' | '12' | 'M' | 'hemT'
  // the underside
  | '3X' | '12X' | '10X' | '15' | 'P' | '16' | '17' | '18' | '19' | '20' | '21' | '22' | '23' | 'hemU'
  // Section A, the waistband — the book's own 0–9
  | 'wb0' | 'wb1' | 'wb2' | 'wb3' | 'wb4' | 'wb5' | 'wb6' | 'wb7' | 'wb8' | 'wb9'
  // Section B, the garter — the book's own 0–5
  | 'g0' | 'g1' | 'g2' | 'g3' | 'g4' | 'g5';

export type FcPlusFoursMeasures = BreechesMeasures;
export type DraftCtx = GenericDraftCtx<FcPlusFoursPointId, FcPlusFoursMeasures, Derived>;
export type PointDef = GenericPointDef<FcPlusFoursPointId, FcPlusFoursMeasures, Derived>;

/**
 * The book's own worked example, p. 32.
 *
 * Worth setting beside MTOC's Diagram 8 — 42½ / 30½ / 32 / 38 / 12½ — because the
 * two books' worked plus-fours are the **same figure to within half an inch of leg
 * and side**, and take the identical waist, seat and small. Two houses, twenty
 * years apart, drafting for the same man.
 */
export const FC_PLUS_FOURS_EXAMPLE_MEASURES: FcPlusFoursMeasures = {
  sideseam: 42,
  leg: 30,
  waist: 32,
  seat: 38,
  small: 12.5,
};

/** The finished width of the waistband — "less the amount of the band width (1½in. in this case)". */
export const BAND_WIDTH = 1.5;

/** The band's drafted depth: "2 from 0 and 3 from 1 are each 2in." — as on the pleated trousers, band plus two seams. */
export const BAND_DEPTH = 2;
export const BAND_EXTENSION = 4;

/**
 * The front pleat, B from A. **A CHOICE from a stated range**, at 1¼in.
 *
 * > "Square up from 1 to A and make B from A 1¼in. or 2in. for the front pleat."
 *
 * The first of the two, as on the pleated trousers. It is not a free choice: the
 * waist span at 7 is *"¼ waist measure plus the allowance for the pleats, **as
 * already stated**"* — the book referencing this figure by name — so the two uses
 * have to agree or the waist stops closing.
 */
export const FRONT_PLEAT = 1.25;

/** The gap from the front pleat's back fold to the rear pleat — "C from B is 2½in." */
export const PLEAT_GAP = 2.5;

/**
 * The rear pleat, D from C. **A CHOICE from a stated range**, at 1¼in —
 * "D from C is 1¼in. or 1½in. for the rear pleat."
 *
 * Note this draft's pleats take out less between them than the trousers': those are 1¾
 * and 1, these 1¼ and 1¼. The book explains it in the preamble — *"the latter sometimes being made
 * a little deeper than those of trousers, especially when thick materials are being
 * used"* — which is about the *fold*, not the width taken out; the widths here are
 * simply this garment's.
 */
export const REAR_PLEAT = 1.25;

/** How far down the pleats' creases are marked. Read off the p. 33 plate, as on the trousers. */
export const PLEAT_DEPTH = 3.75;

/**
 * How far the fall-over hangs below the small — **stated**, at 9½in.
 *
 * > "The distance between 8 and 9 will be determined by the amount of overlap
 * > wanted. In this case it is 9½in. — a good average for moderate style plus-fours
 * > of this size."
 *
 * **p. 34 says 8½in of the same span**, describing the same drawn garment from the
 * inlay diagram: *"an overlap below A to B of 8½in. is indicated; the ½in. round
 * below B will make this 9in."* — and it puts the round at ½in where p. 33 puts it at
 * ⅝. The drafting text wins on both, being the instruction; the commentary is
 * recorded in the source README so the discrepancy does not read as a misreading
 * later.
 */
export const OVERLAP = 9.5;

/** How far the leg is cut open outside the construction line — "13 from X is 1½in.; 14 from O is the same". */
export const FULLNESS = 1.5;

/** And how much wider again the underside is — "20 from 14 is ¾in.; 21 from 13 is ¾in." */
export const UNDERSIDE_FULLNESS = 0.75;

/**
 * The topside's leg-seam width at the small — "12 from 8 is 6in."
 *
 * The book flags it as taste: *"(The width of the leg from 12 to 13 may be decided
 * according to taste; the amount given here is about right for plus-fours of this
 * size.)"* — so it is a stated figure that the reader is invited to change, which is
 * a third category and worth keeping distinct from a guess. Left at the book's own.
 */
export const LEG_AT_SMALL = 6;

/** How far the topside's bottom is rounded below the line — "dropping ⅝in. below the line at 9". */
export const BOTTOM_ROUND = 0.625;

/** And how far the underside's is hollowed above it — "hollowed ¼in. above the line at point 9". */
export const BOTTOM_HOLLOW = 0.25;

/** Half an inch taken out at the dart — "On this line take out ½in. dart, as shown." **Read.** */
export const DART_WIDTH = 0.5;

/**
 * How long the dart is. **A GUESS**, at 4½in, and the same guess the other two
 * banded drafts in this repo carry.
 *
 * The book draws the wedge and gives no length. 4½in is CPG Diagram 3's stated figure
 * for the same feature, borrowed per the tailor's method — *"if the length of the
 * dart is not stated, check how long the other similar trouser had it"* — and it
 * agrees with the drawn wedge here.
 */
export const DART_LENGTH = 4.5;

/**
 * The unit direction **up the seat line**, which on this draft is defined by a right
 * angle rather than by two points.
 *
 * > "Place the angle of the square at 15, the short arm resting on the line 15-P, and
 * > draw the seat line from 15 through 16 (on the top of topside) to 17."
 *
 * So the line is square to 15–P at 15, and 15–P is the one construction this draft
 * has that no other does. 15 stands ⅙ scale above the fork line and P only ½in above
 * O, so the short arm falls about 2.7in over ½ scale of run and leans about 16° off
 * horizontal and the seat line leans the same off vertical — which is the book's own
 * *"the 'angle' is rather straight as compared with trousers"*, stated as geometry.
 *
 * "Up" is named by a **landmark**: away from 8, the small, which is the length of the
 * leg below. A sign would invert the moment the line were built the other way round.
 */
function seatLineUp(c: DraftCtx): Point {
  const n = normalTo(c.p('15'), c.p('P'), c.p('15'), c.p('8'), true);
  return n;
}

// -- the draft ----------------------------------------------------------------

export const FC_PLUS_FOURS_POINTS: readonly PointDef[] = [
  // -- The topside -----------------------------------------------------------

  {
    id: 'O',
    part: 'topside',
    book: '0 is the starting point; square both ways.',
    reading:
      'The origin, on the **fork line at the side-seam end** — not at the foot of a vertical, which is where the two trouser drafts in this book put theirs. So y = 0 is the fork line here and the leg runs into negative y. The book writes this point both `0` and `O`; it is `O` throughout this file. It corresponds to the pleated trousers\' 1 — the fork line at the main construction line.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'topside',
    book: '1 from 0 is 1/3 scale; 2 from 1 is 1/6 scale; 3 from 2 is 1/6 scale plus ½in.',
    reading:
      'Left from O along the fork line: the **leg centre**, and the pleated trousers\' 3. The vertical down from it carries the small at 8 and the bottom at 9, and the front pleat is squared up from it to A — all three jobs its trouser counterpart does.',
    resolve: (c) => left(c.p('O'), c.d.scale / 3),
  },
  {
    id: '2',
    part: 'topside',
    book: '1 from 0 is 1/3 scale; 2 from 1 is 1/6 scale; 3 from 2 is 1/6 scale plus ½in.',
    reading: 'Left from 1: the foot of the **fly vertical**, which carries 15, 5 and 4. The pleated trousers\' 4.',
    resolve: (c) => left(c.p('1'), c.d.scale / 6),
  },
  {
    id: '3',
    part: 'topside',
    book: '1 from 0 is 1/3 scale; 2 from 1 is 1/6 scale; 3 from 2 is 1/6 scale plus ½in.',
    reading:
      'Left from 2: the **topside\'s fork**. The pleated trousers\' 5, and note the addition is **½in here against ¼in there** — the extra quarter is the first of the plus-four\'s "more ample" seat, and it is the book\'s own figure rather than a reading.',
    resolve: (c) => left(c.p('2'), c.d.scale / 6 + 0.5),
  },
  {
    id: '4',
    part: 'topside',
    book: 'Square up from 2 to 4, making this distance the difference between the side-seam and leg measures — this is known as the body-rise — less the amount of the band width (1½in. in this case) and plus ½in. for seams and making-up. Thus, the distance from 2 to 4 in this draft will be 11in.',
    reading:
      'Up the fly vertical by the **body-rise less the band plus ½in**: the topside\'s front waist corner, and the height of the whole top line. The pleated trousers\' 6, and the arithmetic is that draft\'s own too — "the side-seam length plus ½in., less the width of the waistband" — stated here from the bodyrise instead of from the side-seam, which comes to the same thing and is the book showing its working. It even checks it: 42 − 30 = 12, less 1½, plus ½ = 11in.',
    resolve: (c) => up(c.p('2'), c.d.bodyrise - BAND_WIDTH + 0.5),
  },
  {
    id: '5',
    part: 'topside',
    book: '5 from 2 is 1/3 scale; curve the fall line from 4 through 5 and 6 (which is half 2-3 plus ¼in. from 2, on a slanting line) to 3, as indicated.',
    reading:
      'Up the fly vertical by ⅓ scale: where the **fall leaves the vertical**. Above 5 the front edge runs straight up to 4, below it the fall is shaped through 6 to the fork. The pleated trousers\' 8, and CPG and MTOC both put the same station at the same third of the scale.',
    resolve: (c) => up(c.p('2'), c.d.scale / 3),
  },
  {
    id: '6',
    part: 'topside',
    book: '6 (which is half 2-3 plus ¼in. from 2, on a slanting line)',
    reading:
      'On the **bisector of the angle at 2** — "the slanting line", named by what it looks like on the paper — at half of 2→3 plus ¼in. The pleated trousers\' 9 and the plain top\'s X, with the identical figure. Note this draft never says "halve the angle" as the trousers do; the arms are still 4 above and 3 out, and the plate draws the line at 45°.',
    resolve: (c) => alongBisector(c.p('2'), c.p('4'), c.p('3'), dist(c.p('2'), c.p('3')) / 2 + 0.25),
  },
  {
    id: 'A',
    part: 'topside',
    book: 'Square up from 1 to A and make B from A 1¼in. or 2in. for the front pleat.',
    reading:
      'Straight up the leg centre to the top line: 1\'s x, 4\'s y. The **front pleat\'s front fold**, squared up from the leg centre so the pleat sits over the crease. The pleated trousers\' B, reached the same way from its own leg centre.',
    resolve: (c) => at(c.p('1').x, c.p('4').y),
  },
  {
    id: 'B',
    part: 'topside',
    book: 'make B from A 1¼in. or 2in. for the front pleat.',
    reading:
      'Right from A along the top edge by `FRONT_PLEAT`: the front pleat\'s back fold. A choice from a stated range, and one the waist span at 7 refers back to by name.',
    resolve: (c) => right(c.p('A'), FRONT_PLEAT),
  },
  {
    id: 'C',
    part: 'topside',
    book: 'C from B is 2½in.',
    reading: 'Right from B along the top edge: the **rear pleat\'s front fold**. The pleated trousers\' D, at 2¼in.',
    resolve: (c) => right(c.p('B'), PLEAT_GAP),
  },
  {
    id: 'D',
    part: 'topside',
    book: 'D from C is 1¼in. or 1½in. for the rear pleat.',
    reading: 'Right from C by `REAR_PLEAT`: the rear pleat\'s back fold. The pleated trousers\' E, at 1in.',
    resolve: (c) => right(c.p('C'), REAR_PLEAT),
  },
  {
    id: '7',
    part: 'topside',
    book: '7 from 4 is ¼ waist measure plus the allowance for the pleats, as already stated, and ¼in.',
    reading:
      'Right from 4 along the top edge: the topside\'s **side-seam corner**, and the top edge 4–7 is dead level. The pleated trousers\' 16 — and note this instruction is unambiguous where that one is not: it says "from 4", the point on the fly vertical, which is exactly what the trousers\' misprinted "from 2" has to be read as. One draft correcting another five pages later, in the same book.',
    resolve: (c) => right(c.p('4'), c.m.waist / 4 + FRONT_PLEAT + REAR_PLEAT + 0.25),
  },
  {
    id: '8',
    part: 'topside',
    book: 'Square down from 1 to 8 and 9.',
    reading:
      'Down the leg centre by **half the leg** — the **small**, where the garter buckles. The chapter promises the figure ("location of the small position is effected during the drafting") and never gives it; `bookRules.ts#smallBelowFork` sets out the **three** answers this book gives elsewhere — ½ leg, ½ leg + ¼ and ½ leg + ½, spread half an inch — and why half the leg is taken. **A guess, and the most load-bearing one in the draft**: everything below the waist hangs off this line. It is *not* a seam allowance question: the quarter separates two statements about the body, not a body from a draft, and the Jodhpurs chapter\'s own worked figure prints the tape reading (15in on a 29½ leg). No trouser counterpart — the trousers\' knee line is 2in higher and is not where anything fastens.',
    resolve: (c) => down(c.p('1'), c.m.forkToSmall ?? smallBelowFork(c.m.leg)),
  },
  {
    id: '9',
    part: 'topside',
    book: 'The distance between 8 and 9 will be determined by the amount of overlap wanted. In this case it is 9½in. — a good average for moderate style plus-fours of this size.',
    reading:
      'Down the leg centre again by `OVERLAP`: the **bottom line**, which is not the end of the leg but the end of the *drape*. The cloth below the small falls over the garter, so 8→9 is a style figure and the leg measure has nothing to do with it. No trouser counterpart at all.',
    resolve: (c) => down(c.p('8'), c.m.overlap ?? OVERLAP),
  },
  {
    id: '10',
    part: 'topside',
    book: 'Make 10 from 9 and 11 from 9 one-fourth of the garter measure plus 1in.',
    reading:
      'Left from 9 — the **inseam** side, per "draw the leg-seam from 3 through 12 to 10". A **gathering** width, not a finished one: the bottom is drawn into the garter and the book says the surplus is taken up by darts and by fulling-in. So ¼ garter + 1in each side is a great deal more than half the garter, and is meant to be.',
    resolve: (c) => left(c.p('9'), c.m.small / 4 + 1),
  },
  {
    id: '11',
    part: 'topside',
    book: 'Make 10 from 9 and 11 from 9 one-fourth of the garter measure plus 1in.',
    reading: 'Right from 9 — the **side-seam** side, per "the side-seam from 7 through 14 and 13 to E, which is dropped ½in. below 11".',
    resolve: (c) => right(c.p('9'), c.m.small / 4 + 1),
  },
  {
    id: 'X',
    part: 'topside',
    book: 'X is on the line squared down from O; 13 from X is 1½in.',
    reading:
      'Where the vertical squared down from O crosses the **small line**: O\'s x, 8\'s y. A construction point — it exists to place 13 — and the only reason the fullness has something to be measured from. The pleated trousers\' X plays the same role on its own seat line.',
    resolve: (c) => at(c.p('O').x, c.p('8').y),
  },
  {
    id: '13',
    part: 'topside',
    book: 'X is on the line squared down from O; 13 from X is 1½in.; 14 from O is the same.',
    reading:
      'Right from X: the topside\'s side seam at the small, `FULLNESS` **outside** the main construction line. Nothing in either trouser draft stands outside that line — this is the leg cut open, and it is the first of the three things that make the garment a plus-four.',
    resolve: (c) => right(c.p('X'), FULLNESS),
  },
  {
    id: '14',
    part: 'topside',
    book: '13 from X is 1½in.; 14 from O is the same.',
    reading:
      'Right from O along the fork line by the same `FULLNESS`. So 14 and 13 stand on **one plumb line** — same x, one at the fork and one at the small — which is what makes the thigh of a plus-four parallel-sided, and it is why the side seam between them is drawn plumb rather than tapering.',
    resolve: (c) => right(c.p('O'), FULLNESS),
  },
  {
    id: 'E',
    part: 'topside',
    book: 'Draw the side-seam from 7 through 14 and 13 to E, which is dropped ½in. below 11.',
    reading:
      'Half an inch below 11: the topside\'s **bottom corner at the side seam**. The drop is what lets the side seam turn into the hem without a corner where the two meet — and the underside picks it up again at 22, on the same level.',
    resolve: (c) => down(c.p('11'), 0.5),
  },
  {
    id: '12',
    part: 'topside',
    book: '12 from 8 is 6in.',
    reading:
      'Left from 8 along the small line: the topside\'s **leg seam at the small**. The width is the book\'s own and it flags it as taste — "(The width of the leg from 12 to 13 may be decided according to taste; the amount given here is about right for plus-fours of this size.)" — so it is a stated figure the reader is invited to change, which is neither a reading nor a guess. It is also the pivot the underside\'s fork is swept about, exactly as the plain top\'s 15 is.',
    resolve: (c) => left(c.p('8'), LEG_AT_SMALL),
  },
  {
    id: 'M',
    part: 'topside',
    book: 'Mark back ¾in. from 3 to M and draw a line from the latter point to 12; now draw the leg-seam from 3 through 12 to 10, as indicated. Mark out the "dress" as shown by the dash lines.',
    reading:
      'Right from 3 along the fork line: the **dress** point, and the same ¾in both trousers use. Cut on the right leg only. Unlike the trousers\' A it is **not** load-bearing — this draft\'s seat line is set by a right angle at 15 and never touches the fork — so M is genuinely just the option here, and the line from M to 12 is the dressed leg-seam.',
    resolve: (c) => right(c.p('3'), 0.75),
  },
  {
    id: 'hemT',
    part: 'topside',
    book: 'Round the bottom from E to 10, as indicated, dropping ⅝in. below the line at 9. The topside is now complete.',
    reading:
      'Five eighths of an inch **below** 9, on the leg centre: the topside\'s bottom is rounded down. The book gives the amount and the place, so nothing is inferred here — unlike the plain top\'s underside hem, where the place had to be. The underside is hollowed the other way at `hemU`; between them they shape the drape of the fall-over. Unlettered in the book, minted here so the hem can be a run through a named station.',
    resolve: (c) => down(c.p('9'), BOTTOM_ROUND),
  },

  // -- The underside ---------------------------------------------------------

  {
    id: '3X',
    part: 'underside',
    book: 'With 12 as pivot, sweep out from 3 to 3X, making the distance 1/12 scale plus ¼in.',
    reading:
      'Arc centred on the topside\'s leg-seam point at the small, through the topside\'s fork; 3X is ¹⁄₁₂ scale plus ¼in along it, swinging **out**. Word for word the plain top\'s 19 — same device, same pivot role — with **¼in where that draft has ½in**. It inherits the same open question too: the equal radii from 12 do not by themselves make the two leg-seams the same length, because the underside\'s walks from 12X and not from 12.',
    resolve: (c) => sweep(c.p('12'), c.p('3'), c.d.scale / 12 + 0.25, 1),
  },
  {
    id: '12X',
    part: 'underside',
    book: '12X from 12 is ¾in.; 10X from 10 is ½in. Shape the underside leg-seam from 3X through 12X to 10X.',
    reading:
      'Left from 12: the underside\'s leg-seam at the small. **¾in, not the trousers\' 1in**, and the hem\'s is different again — see 10X. Where a trouser widens its underside by one inch at both knee and bottom, this draft widens by ¾ at the small and ½ at the hem, so the two lower legs are *not* translates of each other and are not meant to be.',
    resolve: (c) => left(c.p('12'), 0.75),
  },
  {
    id: '10X',
    part: 'underside',
    book: '12X from 12 is ¾in.; 10X from 10 is ½in.',
    reading: 'Left from 10 by half an inch: the underside\'s leg-seam corner at the bottom.',
    resolve: (c) => left(c.p('10'), 0.5),
  },
  {
    id: '15',
    part: 'underside',
    book: '15 from 2 is 1/6 scale; P above O is ½in.; draw a line from 15 to P.',
    reading:
      'Up the fly vertical from 2 by ⅙ scale: the foot of the **seat line**, and the point the square is placed at. It is at the trousers\' seat-line height — ⅙ scale above the fork — but it does a different job: there the seat line is a horizontal and this is where the *slanting* seat line starts.',
    resolve: (c) => up(c.p('2'), c.d.scale / 6),
  },
  {
    id: 'P',
    part: 'underside',
    book: '15 from 2 is 1/6 scale; P above O is ½in.; draw a line from 15 to P.',
    reading:
      'Half an inch above O. **P has one job and it is a direction**: the line 15–P is the short arm of the square, and the seat line is drawn square to it. 15 stands ⅙ scale above the fork line and P only ½in, so the arm falls about 2.7in over the ½ scale from 15 to P and leans about 16° off horizontal, which tilts the seat line the same off vertical — and *that* is the book\'s "the angle is rather straight as compared with trousers", written as a construction. No counterpart in any other draft here.',
    resolve: (c) => up(c.p('O'), 0.5),
  },
  {
    id: '16',
    part: 'underside',
    book: 'Place the angle of the square at 15, the short arm resting on the line 15-P, and draw the seat line from 15 through 16 (on the top of topside) to 17.',
    reading:
      'Where the seat line — square to 15–P at 15 — crosses **the topside\'s top edge**, the level of 4 and 7. "On the top of topside" is what names the horizontal: it is a crossing with the cut-out piece, exactly as the plain top\'s 23 is. The trousers reach the same point by drawing a line from the dress point through a station on the fly vertical; this draft reaches it with a set square, and that is the whole difference.',
    resolve: (c) => onLineAtY(c.p('15'), addUp(c, c.p('15')), c.p('4').y),
  },
  {
    id: '17',
    part: 'underside',
    book: 'the last point is 3in. from 16.',
    reading:
      'Three inches further up the seat line: the **back rise**, and the same 3in both this book\'s trousers use. Measured along the line, because the line is what 16 was located on — the same reading as the plain top\'s 24, and note the pleated trousers\' equivalent is phrased as a height instead. The plain top and this draft say "along", the pleated says "above".',
    resolve: (c) => along(c.p('15'), c.p('16'), dist(c.p('15'), c.p('16')) + 3),
  },
  {
    id: '18',
    part: 'underside',
    book: '"Spring" out ½in. from 17 to 18 and draw the seat-seam from 18 through 16 and 15, then continue as the topside through 6 and 3 out to 3X.',
    reading:
      'Square off the seat line from 17, **away from the body of the piece**: the top of the seat seam and the underside\'s back waist corner. The same ½in both trousers spring. And as on the pleated trousers there is **no fishtail** — the band takes the top — so the seat seam is sewn right up to here and the top edge genuinely crosses the centre-back join.',
    resolve: (c) => {
      const n = normalTo(c.p('15'), c.p('16'), c.p('17'), c.p('13'), true);
      return { x: c.p('17').x + n.x * 0.5, y: c.p('17').y + n.y * 0.5 };
    },
  },
  {
    id: '19',
    part: 'underside',
    book: 'Strike out from 17 to 19 and from 14 to 20. 19 from 18 is ¼ waist measure plus 1¼in.',
    reading:
      'The underside\'s **waist corner**: a tape held at 18 of ¼ waist plus 1¼in, swung until it meets **the topside\'s top line extended past 7**. A circle meeting a line, and the underside\'s own share stated outright rather than shared with the topside — the pleated trousers\' 24 exactly, at 1¼in where that one has 1¾. "Strike out" is the book\'s word for *draw*: the two lines struck are the top edge from 17 out to 19 and the fork line from 14 out to 20, and neither is what locates a point. Which line 19 sits on is read off the plate, where its dot stands on the 4–7 line just outside 7.',
    resolve: (c) => onHorizontal(c.p('18'), c.p('4').y, c.m.waist / 4 + 1.25),
  },
  {
    id: '20',
    part: 'underside',
    book: '20 from 14 is ¾in.',
    reading: 'Right from 14 along the fork line: the underside\'s side seam at the fork, `UNDERSIDE_FULLNESS` outside the topside\'s.',
    resolve: (c) => right(c.p('14'), UNDERSIDE_FULLNESS),
  },
  {
    id: '21',
    part: 'underside',
    book: '21 from 13 is ¾in.',
    reading:
      'Right from 13 along the small line by the same amount. So 20 and 21 stand on **one plumb line**, as 14 and 13 do — which is what lets both pieces\' side seams run plumb through the thigh and keeps them parallel where they are sewn together.',
    resolve: (c) => right(c.p('13'), UNDERSIDE_FULLNESS),
  },
  {
    id: '22',
    part: 'underside',
    book: '22 from E (on the same level) is 1in.',
    reading:
      'An inch right of E, **at E\'s own height** — the book says "on the same level" and means it, so this is a horizontal step and not a step along the bottom edge. The underside\'s bottom corner at the side seam.',
    resolve: (c) => right(c.p('E'), 1),
  },
  {
    id: '23',
    part: 'underside',
    book: '23 from 19 is 4in.; draw a line from 23 to 1. On this line take out ½in. dart, as shown.',
    reading:
      'Four inches in from 19 **toward 18**, along the underside\'s top edge. The pleated trousers\' H, at the same 4in, and the dart is the same open V: this draft has a waistband, so the top edge *is* the waist and the dart is widest where it meets it. It points at 1, the leg centre on the fork line — the trousers point theirs at their own 3, which is the same landmark.',
    resolve: (c) => along(c.p('19'), c.p('18'), 4),
  },
  {
    id: 'hemU',
    part: 'underside',
    book: 'The bottom of the underside is hollowed ¼in. above the line at point 9, as shown by the dash contour.',
    reading:
      'A quarter of an inch **above** 9, on the leg centre: the underside\'s bottom is hollowed up where the topside\'s is rounded down. The two together are the same device the plain top uses at hemT and hemU, turned round — there the topside is hollowed for a bottom that falls on the instep, here it is rounded for a bottom that is gathered into a band.',
    resolve: (c) => up(c.p('9'), BOTTOM_HOLLOW),
  },

  // -- Section A, the waistband ----------------------------------------------
  //
  // "This is designed with an extension (as mentioned in the instructions for the
  // pleated trousers draft)" — so it is that band plus a 4in extension at the front.
  // Laid out below the bottom line and moved clear of the pieces when they are built.

  {
    id: 'wb0',
    part: 'waistband',
    book: 'Square 0-1-4 and 0-2.',
    reading:
      'The band\'s own origin — the **rear** end of its near (lower) long edge, where the two halves meet at the centre back. Placed 3in below the trouser\'s bottom line by this file; the book draws the band inside the leg, which is presentation and not geometry.',
    resolve: (c) => down(c.p('9'), 3),
  },
  {
    id: 'wb1',
    part: 'waistband',
    book: '1 from 0 is half the waist measure plus ½in. for seams. (The length of 0-1 will be correct for a band without extension, if this is preferred.)',
    reading:
      'Along the band by half the waist plus ½in: the **front** end before the extension. The pleated trousers\' band is exactly this and stops here; the parenthesis says so outright.',
    resolve: (c) => right(c.p('wb0'), c.m.waist / 2 + 0.5),
  },
  {
    id: 'wb2',
    part: 'waistband',
    book: '2 from 0 and 3 from 1 are each 2in.',
    reading: 'Square across the band from 0: the rear end of the **far (upper) long edge**. `BAND_DEPTH` is the band plus two seams, as on the trousers.',
    resolve: (c) => up(c.p('wb0'), BAND_DEPTH),
  },
  {
    id: 'wb3',
    part: 'waistband',
    book: '2 from 0 and 3 from 1 are each 2in.',
    reading: 'The same across from 1: the far edge at the end of the band proper.',
    resolve: (c) => up(c.p('wb1'), BAND_DEPTH),
  },
  {
    id: 'wb4',
    part: 'waistband',
    book: 'For the extension, 4 from 1 and 5 from 3 are each 4in.',
    reading:
      'Four inches beyond 1 on the near edge: the **extension**, which the pleated trousers mention as an option ("an extension may be made anything from 2in. to 5in. in length") and this draft builds in. It goes across the button-catch and fastens with a clasp.',
    resolve: (c) => right(c.p('wb1'), BAND_EXTENSION),
  },
  {
    id: 'wb5',
    part: 'waistband',
    book: 'For the extension, 4 from 1 and 5 from 3 are each 4in.',
    reading: 'The same four inches beyond 3 on the far edge. The extension end 4–5 is square; the book allows it rounded instead and says the rounded one "is the better design".',
    resolve: (c) => right(c.p('wb3'), BAND_EXTENSION),
  },
  {
    id: 'wb6',
    part: 'waistband',
    book: '6 from 0 and 7 from 2 are each 5in.',
    reading: 'Five inches along the near edge from 0: where the rear end\'s **shaping stops** and the band becomes a straight strip. The pleated band\'s 5.',
    resolve: (c) => right(c.p('wb0'), 5),
  },
  {
    id: 'wb7',
    part: 'waistband',
    book: '6 from 0 and 7 from 2 are each 5in.',
    reading: 'The same five inches along the far edge from 2.',
    resolve: (c) => right(c.p('wb2'), 5),
  },
  {
    id: 'wb8',
    part: 'waistband',
    book: '8 is ½in. from 0 and is the same amount outside the line 0-2.',
    reading:
      'Half an inch **beyond the 0–2 end and half an inch across toward 2**. Word for word the pleated band\'s 7, and read the same way — the sideways half inch is what makes the band **curve**, the whole back end swinging across with both long edges together so it bends without deepening. The tailor: *"first course\'s waistband describes the same shape for plus fours and the regular trousers with waistbands, and it is the same sort of curve as MTOC\'s waistband."*',
    resolve: (c) => left(up(c.p('wb0'), 0.5), 0.5),
  },
  {
    id: 'wb9',
    part: 'waistband',
    book: 'draw a line from 8 through 2 to 9, which is ½in. from 2.',
    reading:
      'On the line from 8 through 2, half an inch past 2. So the band\'s rear end is the run 8–9, and with 8 swung across as well as back, both corners of the end have moved the same way — the band bending rather than thickening. The pleated band\'s 8, and the same reading.',
    resolve: (c) => along(c.p('wb8'), c.p('wb2'), dist(c.p('wb8'), c.p('wb2')) + 0.5),
  },

  // -- Section B, the garter -------------------------------------------------
  //
  // "This is usually cut by the tailor; all that the cutter is required to do is to
  // see that there is enough material for the purpose. The young cutter should,
  // however, know how to cut a garter." Drafted because the book drafts it.

  {
    id: 'g0',
    part: 'garter',
    book: 'Square from 0.',
    reading: 'The garter\'s own origin — the buckle end of its lower long edge. Placed below the waistband by this file.',
    resolve: (c) => down(c.p('wb0'), 4),
  },
  {
    id: 'g1',
    part: 'garter',
    book: '1 from 0 is the garter (or small) measure plus ½in.',
    reading:
      'Along the garter by the small plus ½in: its working length. The ½in is the two ¼in seams at the ends, the same arithmetic the waistband\'s ½in is — and note the garter is drafted to the **measured** small, where the trouser leg above it is drafted a great deal wider and gathered in.',
    resolve: (c) => right(c.p('g0'), c.m.small + 0.5),
  },
  {
    id: 'g2',
    part: 'garter',
    book: '2 from 1 and 3 from 0 are each 2in. (The finished width of the garter is usually 1½in.; if a wider one is asked for, additions will be made accordingly.)',
    reading:
      'Square across from 1: the far corner at the tab end. 2in drafted for 1½in finished, which is the band\'s arithmetic again — a quarter of an inch a side — and this time the book states the finished width in the same breath.',
    resolve: (c) => up(c.p('g1'), BAND_DEPTH),
  },
  {
    id: 'g3',
    part: 'garter',
    book: '2 from 1 and 3 from 0 are each 2in.',
    reading: 'The same across from 0: the far corner at the buckle end.',
    resolve: (c) => up(c.p('g0'), BAND_DEPTH),
  },
  {
    id: 'g4',
    part: 'garter',
    book: 'For the tab end, 4 is midway between 1 and 2.',
    reading: 'The middle of the tab end — where the tab springs from. A construction point: it exists to place 5.',
    resolve: (c) => halfway(c.p('g1'), c.p('g2')),
  },
  {
    id: 'g5',
    part: 'garter',
    book: '5 from 4 is about 4 or 5in.',
    reading:
      'Out along the garter from 4: the tip of the **tab** that goes through the buckle, and the tab tapers to it from the full width at 1–2 rather than running parallel-sided. A choice from a stated range, and unlike the pleats — where the plate agreed with the first figure — here it agrees with the second and then some: the drawn tab measures about 6in against the band\'s own stated 13, so **5in** is taken as the nearer of the two the book offers. See `TAB_NOSE` in the pieces file for the one figure the book gives nothing for.',
    resolve: (c) => right(c.p('g4'), 5),
  },
];

/** `d` up the seat line from a point already on it. Used by the pieces file for the seat seam. */
export function upSeatLine(c: DraftCtx, from: Point, d: number): Point {
  const u = seatLineUp(c);
  return { x: from.x + u.x * d, y: from.y + u.y * d };
}

/** A second point on the seat line, for `onLineAtY` — one inch up from `from`. */
function addUp(c: DraftCtx, from: Point): Point {
  return upSeatLine(c, from, 1);
}

export type FcPlusFoursPoints = GenericDraftPoints<FcPlusFoursPointId>;

/** The measures check — shared with MTOC's plus-fours, which takes the same five. */
export const validateFcPlusFours = validateBreeches;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftFcPlusFours(m: FcPlusFoursMeasures): { points: FcPlusFoursPoints; d: Derived } {
  const d = derive(m);
  const points = resolvePoints(FC_PLUS_FOURS_POINTS, m, d, 'draftFcPlusFours');
  return { points, d };
}
