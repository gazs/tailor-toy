/**
 * The Pleated Tops and Waistband trousers draft — A First Course in Gentlemen's
 * Garment Cutting, pp. 14–16 — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * Same three fields as everywhere here; `mtoc/plainTopTrousers.ts`'s header
 * explains them. This is a **variation draft**, and the book says so in its own
 * first sentence — *"The construction of this style of trousers is very much like
 * that of the plain tops and bottoms. Differences are largely those of style and
 * design; the foundation is exactly the same."* So every `reading` names the point
 * of `plainTopTrousers.ts` that plays the same role, and the differences are the
 * thing to read.
 *
 * **The numbering is completely different, and that is the trap.** Point 7 here is
 * the seat line; point 7 in the plain top is the waist line. Point 8 here is where
 * the fall leaves the vertical; point 8 there is the seat line. There is no safe
 * way to read this draft against its sibling except by role, which is why every
 * record says which.
 *
 * `npm run draft:table:fc-pleated` prints it, and
 * `docs/sources/first-course/pleated-waistband-trousers/README.md` has the
 * transcription and the correspondence table.
 *
 * ---------------------------------------------------------------------------
 * THE FIVE REAL DIFFERENCES
 * ---------------------------------------------------------------------------
 * 1. **A waistband.** `2 from 0` loses `BAND_WIDTH` of rise, and the band is
 *    drafted as its own piece. So the top edge *is* the waist here, and there is no
 *    separate waist construction line 2in down.
 * 2. **Two pleats**, B–C and D–E, folded out of the top edge. They add
 *    `FRONT_PLEAT + REAR_PLEAT` to the topside's waist span and `THIGH_EASE`
 *    to it at the seat line.
 * 3. **The underside's waist and seat are stated on their own**, not shared with
 *    the topside — "24 from 20 is ¼ waist measure plus 1¾in." rather than "apply
 *    this amount at C and continue to … half the waist plus 2in."
 * 4. **The underside's fork is not swept** but measured flat along the fork line.
 * 5. **No fishtail and a V dart**: the seat seam is sewn right up to 20, and with a
 *    separate band the dart is open at the top edge.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**. Frame as the plain top's: the main construction line
 * 0–1–2 stands at the **side seam**, so x is negative over most of the draft.
 *
 *     19  . . . . the top of the seat line   3in above the top line
 *     2 . . . . . the top line, and the waist   sideseam + ½in less the band
 *     8 . . . . . where the fall leaves the vertical   ⅓ scale above the fork
 *     7–X . . . . the seat line               ⅙ scale above the fork line
 *     1 . . . . . the fork line               leg + ¼in above 0
 *     10  . . . . the knee line               ½ leg less 2in below the fork
 *     0 . . . . . the bottom line             the origin
 */

import type { Point } from '../../geom/types';
import { derive, type Derived, type Measures } from '../measures';
import {
  alongBisector,
  along,
  at,
  dist,
  down,
  left,
  normalTo,
  onHorizontal,
  onLineAtY,
  right,
  up,
} from '../bookGeometry';
import { resolvePoints } from '../engine';
import { kneeBelowFork } from './bookRules';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type FcPleatedPointId =
  // the topside
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | 'X' | '9'
  | '10' | '11' | '12' | '13' | '14' | '15' | 'A'
  | 'B' | 'C' | 'D' | 'E' | '16' | '17'
  // the underside
  | '18' | '19' | '20' | '21' | '22' | '23' | '24' | '25' | 'H'
  // the waistband, the book's own 1–8
  | 'wb1' | 'wb2' | 'wb3' | 'wb4' | 'wb5' | 'wb6' | 'wb7' | 'wb8';

export type DraftCtx = GenericDraftCtx<FcPleatedPointId, Measures, Derived>;
export type PointDef = GenericPointDef<FcPleatedPointId, Measures, Derived>;

/** The book's own worked example, p. 14. */
export const FC_PLEATED_EXAMPLE_MEASURES: Measures = {
  sideseam: 42.5,
  leg: 30,
  waist: 31,
  seat: 36,
  knee: 23.5,
  bottom: 20,
};

/**
 * The finished width of the waistband — **stated**, and it does two jobs.
 *
 * > "2 from 0 is the side-seam length plus ½in., less the width of the waistband —
 * > in this case 1½in. This arrangement will allow for the seams that are taken
 * > when the band is sewn on the top."
 *
 * So the trouser is drafted 1½in shorter in the rise than a plain top would be, and
 * the band makes it up. The band itself is then drafted `BAND_DEPTH` deep, which is
 * *"the desired width of band plus two seams"* — 2in for a 1½in band, which is the
 * same ¼in on each edge the rest of the system uses and is the one place in four
 * books where the seam allowance is stated by arithmetic rather than assumed.
 */
export const BAND_WIDTH = 1.5;

/** The band's drafted depth — "2in. (the desired width of band plus two seams)". */
export const BAND_DEPTH = 2;

/**
 * The front pleat, B to C — **stated**, "about 1¾in. deep from B to C".
 *
 * This is the width taken out of the top edge, and it is referenced twice: once here
 * and once in the waist span, *"¼ waist measure plus the amount of the two pleats and
 * ¼in."* Whenever an allowance is added in one instruction and taken back in another
 * the two readings have to use the same constant, or the waist comes out wrong.
 *
 * The plate draws it 1.51in. The band between B and C is hatched, so its two edges
 * are the hatching's rather than dots, which makes it the least reliable span on the
 * page; the text wins, per the precedence rule.
 */
export const FRONT_PLEAT = 1.75;

/** The gap from the front pleat's back edge to the rear pleat — "about 2¼in. from C". */
export const PLEAT_GAP = 2.25;

/**
 * The rear pleat, D to E. **A CHOICE from a stated range**, at 1in.
 *
 * > "E from D is 1in. or 1¼in. (The depth of the pleats is largely a matter of taste;
 * > the dimensions given here are those most generally adopted at the present time.)"
 *
 * The first of the two. Recorded as a choice rather than a guess — the book offers
 * both and says outright that it is taste — but it is not free: the waist span
 * references "the amount of the two pleats", so changing this changes where 16 lands.
 * The plate draws 1.03in, which is the figure taken.
 */
export const REAR_PLEAT = 1;

/**
 * How far down the pleats' creases are marked. **Read off the plate**, to the
 * nearest quarter inch.
 *
 * The text gives no depth — it gives the widths and stops. Both bands are drawn
 * hatched on the p. 15 plate and both run about 3¾in below the top edge (the front
 * 3.76in, the rear 3.67in, at the plate's 127 px/in). They stop well clear of the
 * seat line, 8¼in down.
 *
 * A marking, not geometry: a pleat folds width out of the edge and takes nothing out
 * of the outline, so this figure moves nothing but the drawn creases.
 */
export const PLEAT_DEPTH = 3.75;

/** The extra width at the seat line for the pleats — "17 from X is 1in., another allowance for the pleats in the thigh area". */
export const THIGH_EASE = 1;

/**
 * Whether 19's "3in. above the top level of the topside" is a **height** or a
 * distance **along the seat line**. Taken as a height. **A CHOICE, and listed.**
 *
 * The plain top phrases the identical move as *"24 from 23 is 3in."*, where 23 is a
 * point already on the line, so that one is unambiguously along the line. This one
 * reads *"draw the seat line from A through 18 to 19, making the last point 3in.
 * above the top level of the topside"* — "above the top level" is a statement about
 * height, and the point is located by that rather than by a step from a named point
 * on the line.
 *
 * It matters by about an eighth of an inch at 19, the seat line leaning some 18° off
 * vertical here. The plate cannot separate the two readings. Listed for the tailor.
 */
export const BACK_RISE_IS_VERTICAL = true;

/** The back rise: how far 19 stands above the topside's top edge. */
export const BACK_RISE = 3;

/**
 * Half an inch taken out of the underside by the dart at H — *"on this line take out
 * a ½in. dart"*. **Read.**
 */
export const DART_WIDTH = 0.5;

/**
 * How long the dart is. **A GUESS**, at 4½in, and the same guess MTOC's pleated-top
 * carries.
 *
 * The book draws the wedge and gives no length. 4½in is CPG Diagram 3's stated figure
 * for the same feature on the same style, borrowed per the tailor's own method: *"if
 * the length of the dart is not stated, check how long the other similar trouser had
 * it. you will find that a lot of these values are going to be reusable between
 * drafts."* It agrees with the drawn wedge to within the plate's slop.
 */
export const DART_LENGTH = 4.5;

/**
 * Square off the **seat angle line** — the line from A through 18, extended past 19
 * — at `from`, `d` inches, away from the body of the piece.
 *
 * The plain top's A–22 line under new numbers, doing the same job: it sets how far
 * the underside slants back over the seat, and 19, 20 and the top edge all hang off
 * it. See `docs/reading-tailoring-drafts.md`, "The seat angle line".
 *
 * Which side is "out" is named by the **landmark** 13 — the topside's knee on the
 * side-seam side, well across the piece — rather than by a sign.
 */
function outOffSeatAngle(c: DraftCtx, from: Point, d: number): Point {
  const n = normalTo(c.p('A'), c.p('18'), from, c.p('13'), true);
  return { x: from.x + n.x * d, y: from.y + n.y * d };
}

// -- the draft ----------------------------------------------------------------

export const FC_PLEATED_POINTS: readonly PointDef[] = [
  // -- The topside -----------------------------------------------------------

  {
    id: '0',
    part: 'topside',
    book: 'Draw the line 0-1-2.',
    reading: 'The origin, at the foot of the main construction line, which stands at the **side seam**. The plain top\'s 0 exactly.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'topside',
    book: '1 from 0 is the leg length, plus ¼in.',
    reading:
      'Up from 0 by the inside leg plus ¼in: the **fork line**. The plain top\'s 1. The book adds later (p. 15) that for a turn-up bottom the length deduction is made to the *measure* before drafting, so this ¼in is read as the seam at the fork. The plain top reads the same ¼in as turned up at the hem, and the book does not say which: on the open list.',
    resolve: (c) => up(c.p('0'), c.m.leg + 0.25),
  },
  {
    id: '2',
    part: 'topside',
    book: '2 from 0 is the side-seam length plus ½in., less the width of the waistband — in this case 1½in. This arrangement will allow for the seams that are taken when the band is sewn on the top.',
    reading:
      'Up from 0 by the side-seam plus ½in **less `BAND_WIDTH`**: the **top line**, which on this draft is also the waist. The plain top\'s 2 without the deduction. This is the whole of what the waistband changes above the fork — the band makes the 1½in back up, and the top edge sits at the natural waist instead of standing above it.',
    resolve: (c) => up(c.p('0'), c.m.sideseam + 0.5 - BAND_WIDTH),
  },
  {
    id: '3',
    part: 'topside',
    book: '3 from 1 is 1/3 scale; 4 from 3 is 1/6 scale; 5 from 4 is 1/6 scale plus ¼in.',
    reading: 'Left from 1 along the fork line: the **leg centre**. The plain top\'s 3, same fraction from the same landmark — and here it also carries the front pleat, squared up to B.',
    resolve: (c) => left(c.p('1'), c.d.scale / 3),
  },
  {
    id: '4',
    part: 'topside',
    book: '3 from 1 is 1/3 scale; 4 from 3 is 1/6 scale; 5 from 4 is 1/6 scale plus ¼in.',
    reading: 'Left from 3: the foot of the **fly vertical**, which carries 7, 8 and 6. The plain top\'s 4.',
    resolve: (c) => left(c.p('3'), c.d.scale / 6),
  },
  {
    id: '5',
    part: 'topside',
    book: '3 from 1 is 1/3 scale; 4 from 3 is 1/6 scale; 5 from 4 is 1/6 scale plus ¼in.',
    reading: 'Left from 4: the **topside\'s fork**. The plain top\'s 5, identical figure.',
    resolve: (c) => left(c.p('4'), c.d.scale / 6 + 0.25),
  },
  {
    id: '6',
    part: 'topside',
    book: 'Square up from 4 to 6.',
    reading:
      'Straight up the fly vertical to the top line: 4\'s x, 2\'s y. The topside\'s **front waist corner**, and the plain top\'s 6. Note the book does not say what 6 is squared up *to* — "square out from these points, as indicated" made the line from 2 first, and 6 is where the vertical meets it.',
    resolve: (c) => at(c.p('4').x, c.p('2').y),
  },
  {
    id: '7',
    part: 'topside',
    book: '7 from 4 is 1/6 scale; 8 from 7 is the same. Square across from 7, thus locating X.',
    reading:
      'Up the fly vertical from 4 by ⅙ scale: the **seat line**. The plain top\'s **8** — the numbers have swapped roles, which is the single most confusable thing about this draft.',
    resolve: (c) => up(c.p('4'), c.d.scale / 6),
  },
  {
    id: '8',
    part: 'topside',
    book: '7 from 4 is 1/6 scale; 8 from 7 is the same.',
    reading:
      'Up the fly vertical again by the same ⅙ scale, so 8 stands ⅓ scale above the fork line. Where the **fall leaves the vertical**: above 8 the front edge runs straight to 6, below it the fall is shaped through 9 to 5. The plain top\'s **9**.',
    resolve: (c) => up(c.p('7'), dist(c.p('4'), c.p('7'))),
  },
  {
    id: 'X',
    part: 'topside',
    book: 'Square across from 7, thus locating X.',
    reading:
      'Where the line squared across from 7 meets the main construction line: 1\'s x, 7\'s y. So 4→X is the topside\'s width across the seat — ½ scale, a quarter of the seat, exactly as on the plain top. The plain top\'s **12**. Unlike there, X is not on the finished side seam: 17 stands an inch further out.',
    resolve: (c) => at(c.p('1').x, c.p('7').y),
  },
  {
    id: '9',
    part: 'topside',
    book: 'Halve the angle at 4 and on the slanting line make 9 from 4 the same as half the distance from 4 to 5 plus ¼in.',
    reading:
      'On the **bisector of the angle at 4**, at half of 4→5 plus ¼in — the shaping point of the fork curve. The plain top\'s **X**, with the identical figure. "The slanting line" is the bisector itself, named by what it looks like on the paper.',
    resolve: (c) => alongBisector(c.p('4'), c.p('6'), c.p('5'), dist(c.p('4'), c.p('5')) / 2 + 0.25),
  },
  {
    id: '10',
    part: 'topside',
    book: 'Square down from 3 to locate 10 and 11.',
    reading:
      'Down the leg centre by **½ leg less 2in** — the **knee line**. The height is not in this chapter either; `bookRules.ts#kneeBelowFork` has the three places the book states it. The plain top\'s 13.',
    resolve: (c) => down(c.p('3'), kneeBelowFork(c.m.leg)),
  },
  {
    id: '11',
    part: 'topside',
    book: 'Square down from 3 to locate 10 and 11.',
    reading: 'Straight on down the leg centre to the bottom line. The plain top\'s 14.',
    resolve: (c) => at(c.p('3').x, c.p('0').y),
  },
  {
    id: '12',
    part: 'topside',
    book: '12 and 13 are each ¼ knee measure from 10; 14 and 15 are each ¼ bottom measure from 11.',
    reading: 'Left from 10 — the **inseam** side, per "the leg-seam from 5 through 12 to 14". The plain top\'s 15.',
    resolve: (c) => left(c.p('10'), c.m.knee / 4),
  },
  {
    id: '13',
    part: 'topside',
    book: '12 and 13 are each ¼ knee measure from 10; 14 and 15 are each ¼ bottom measure from 11.',
    reading: 'Right from 10 — the **side-seam** side, per "the side-seam from 16 through 17 and 13 to 15". The plain top\'s 16.',
    resolve: (c) => right(c.p('10'), c.m.knee / 4),
  },
  {
    id: '14',
    part: 'topside',
    book: '12 and 13 are each ¼ knee measure from 10; 14 and 15 are each ¼ bottom measure from 11.',
    reading: 'Left from 11, the inseam side. The plain top\'s 17.',
    resolve: (c) => left(c.p('11'), c.m.bottom / 4),
  },
  {
    id: '15',
    part: 'topside',
    book: '12 and 13 are each ¼ knee measure from 10; 14 and 15 are each ¼ bottom measure from 11.',
    reading:
      'Right from 11, the side-seam side. The plain top\'s 18. **The bottom is straight here** — "Connect 14-15 and complete the topside" — where the plain top hollows a military hem into it.',
    resolve: (c) => right(c.p('11'), c.m.bottom / 4),
  },
  {
    id: 'A',
    part: 'topside',
    book: 'Mark back ¾in. from 5 to A and draw a straight line from the latter point through 12 to 14. Mark out the "dress" as shown by the dash lines.',
    reading:
      'Right from 5 along the fork line: the **dress** point, the plain top\'s A with the same ¾in. Load-bearing whether or not the dress is cut, because the underside\'s seat line is drawn from it. Note the extra clause this draft has and the plain top does not — "draw a straight line from the latter point through 12 to 14" is the dressed leg-seam, drawn as one straight run.',
    resolve: (c) => right(c.p('5'), 0.75),
  },
  {
    id: 'B',
    part: 'topside',
    book: 'Square up from 3 to B. This will mark the position of the front pleat, which is made about 1¾in. deep from B to C.',
    reading:
      'Straight up the leg centre to the top line: 3\'s x, 2\'s y. The **front pleat\'s front fold**, and the plain top has no counterpart at all. Squaring it up from the leg centre puts the pleat over the crease line, which is what a pleat is for.',
    resolve: (c) => at(c.p('3').x, c.p('2').y),
  },
  {
    id: 'C',
    part: 'topside',
    book: 'the front pleat, which is made about 1¾in. deep from B to C.',
    reading:
      'Right from B along the top edge by `FRONT_PLEAT`: the front pleat\'s back fold. The width **folded out of the edge**, not a notch cut into it — the top edge runs straight through B and C, and folding B onto C removes nothing from the outline.',
    resolve: (c) => right(c.p('B'), FRONT_PLEAT),
  },
  {
    id: 'D',
    part: 'topside',
    book: 'The rear pleat is located at D, about 2¼in. from C.',
    reading: 'Right from C along the top edge: the **rear pleat\'s front fold**.',
    resolve: (c) => right(c.p('C'), PLEAT_GAP),
  },
  {
    id: 'E',
    part: 'topside',
    book: 'E from D is 1in. or 1¼in. (The depth of the pleats is largely a matter of taste; the dimensions given here are those most generally adopted at the present time.)',
    reading:
      'Right from D by `REAR_PLEAT`: the rear pleat\'s back fold. A **choice from a stated range** — the first of the two, which is also what the plate draws.',
    resolve: (c) => right(c.p('D'), REAR_PLEAT),
  },
  {
    id: '16',
    part: 'topside',
    book: 'The distance along the top from 2 to 16 is ¼ waist measure plus the amount of the two pleats and ¼in.',
    reading:
      'Right along the top edge **from 6**, not from 2 — the printed "2" is a misprint and the whole argument is in `docs/sources/first-course/README.md`, "The finding". In three words: 2 and 16 are 1.29in apart on the plate against a stated 10¾in; the plain top measures the identical span from the fly vertical outward ("10 from 7 is ¼ waist measure plus ¼in."); and 6→16 measures 10.31in drawn, inside the plate\'s own 4% error band. The topside\'s **side-seam corner**, and the plain top\'s 11 — with no spring, both ends of the top edge standing on the 2 line.',
    resolve: (c) => right(c.p('6'), c.m.waist / 4 + FRONT_PLEAT + REAR_PLEAT + 0.25),
  },
  {
    id: '17',
    part: 'topside',
    book: '17 from X is 1in., another allowance for the pleats in the thigh area.',
    reading:
      'Right from X along the seat line: the side seam at the seat, an inch outside the main construction line. **The plain top has nothing here** — its side seam runs through 12 *on* the line. The extra inch is the pleats\' fullness carried down into the thigh, which is what the book says it is, and it is why this draft\'s side seam does not pass through the fork-line point.',
    resolve: (c) => right(c.p('X'), THIGH_EASE),
  },

  // -- The underside ---------------------------------------------------------

  {
    id: '18',
    part: 'underside',
    book: '18 from 8 is 1in.; draw the seat line from A through 18 to 19, making the last point 3in. above the top level of the topside.',
    reading:
      'Straight up the fly vertical from 8. The upper anchor of the **seat angle line**, and the point the underside\'s seat width is measured from. The plain top\'s 22, with the identical inch.',
    resolve: (c) => up(c.p('8'), 1),
  },
  {
    id: '19',
    part: 'underside',
    book: 'draw the seat line from A through 18 to 19, making the last point 3in. above the top level of the topside.',
    reading:
      'On the seat angle line, `BACK_RISE` **above the topside\'s top line in height** — see `BACK_RISE_IS_VERTICAL` for why a height and not a step along the line, and why it is a choice rather than a reading. The peak of the underside\'s top edge, which runs 24–19–20. The plain top\'s 24, reached from its own 23 along the line.',
    resolve: (c) =>
      BACK_RISE_IS_VERTICAL
        ? onLineAtY(c.p('A'), c.p('18'), c.p('2').y + BACK_RISE)
        : along(onLineAtY(c.p('A'), c.p('18'), c.p('2').y), c.p('A'), -BACK_RISE),
  },
  {
    id: '20',
    part: 'underside',
    book: '"Spring" out ½in. from 19 to 20 and shape the seat-seam from the latter point through 18 to 21, hollowing as shown.',
    reading:
      'Square off the seat angle line from 19, **away from the body of the piece**: the top of the seat seam, and the underside\'s back waist corner. The plain top\'s B, same ½in. Unlike there, **the seat seam is sewn right up to this point** — no fishtail on a banded draft — so the top edge genuinely crosses the centre-back join here.',
    resolve: (c) => outOffSeatAngle(c, c.p('19'), 0.5),
  },
  {
    id: '21',
    part: 'underside',
    book: '21 from 5 is 1/12 scale plus ½in.',
    reading:
      'Left from 5 **along the fork line**: the underside\'s fork. The plain top swings the same figure round an arc — "with 15 as a pivot, sweep out from 5 to 19" — and this draft simply steps it out flat. Same distance, no sweep, and therefore none of the sweep\'s length-matching intent: whether that is a simplification for beginners or a different construction is a question for the tailor.',
    resolve: (c) => left(c.p('5'), c.d.scale / 12 + 0.5),
  },
  {
    id: '22',
    part: 'underside',
    book: '22 from 12 and 23 from 14 are each 1in. Shape the underside leg-seam as indicated.',
    reading:
      'Left from 12: the underside\'s knee on the inseam side, an inch outside the topside\'s. The plain top\'s 20 — and here the book does **not** call the inch an allowance, where on p. 13 it does. Left as printed both times.',
    resolve: (c) => left(c.p('12'), 1),
  },
  {
    id: '23',
    part: 'underside',
    book: '22 from 12 and 23 from 14 are each 1in. Shape the underside leg-seam as indicated.',
    reading: 'Left from 14 by the same inch, carried to the bottom line. The plain top\'s 21.',
    resolve: (c) => left(c.p('14'), 1),
  },
  {
    id: '24',
    part: 'underside',
    book: 'Extend a line from 16 to 24 and from 17 to 25. 24 from 20 is ¼ waist measure plus 1¾in.',
    reading:
      'The underside\'s **waist corner**: a tape held at 20 of ¼ waist plus 1¾in, swung down until it meets the top line extended past 16. A circle meeting a line, not a horizontal offset. **Not a sharing rule** — this is the underside\'s own share stated outright, where the plain top states the total and lets the underside take the remainder. Reading it as a share of a total would halve the piece. The plain top\'s 26.',
    resolve: (c) => onHorizontal(c.p('20'), c.p('16').y, c.m.waist / 4 + 1.75),
  },
  {
    id: '25',
    part: 'underside',
    book: 'Extend a line from 17 to 25; draw a line from 18 to 25. 25 from 18 to ¼ seat measure plus 2½in.',
    reading:
      'The underside\'s **seat width**: a tape held at 18 of ¼ seat plus 2½in, swung down onto the seat line extended past 17. Again the underside\'s own share, not a total. ("25 from 18 **to**" is the book\'s own slip for "is".) The plain top\'s 27.',
    resolve: (c) => onHorizontal(c.p('18'), c.p('17').y, c.m.seat / 4 + 2.5),
  },
  {
    id: 'H',
    part: 'underside',
    book: 'Connect 24-19-20; mark in about 4in. from 24 to locate H. Draw a line from H to 3 and on this line take out a ½in. dart, as shown.',
    reading:
      'Four inches in from 24 **toward 19**, along the underside\'s top edge — the dart\'s position. Placing it on the 24→19 chord is what makes "about 4in." unambiguous: the book draws that stretch of the edge straight, so the chord is the measurement along it. The dart runs from here toward 3, the leg centre on the fork line, which gives it its lean. The plain top\'s 28 — but a **different kind of dart**: this draft has a separate waistband, so the top edge *is* the waist and the dart is an open V closing downward, where the plain top\'s is a fish with its belly at the waistline below the edge. Tailor-confirmed for the sibling drafts: *"this has a waistband! so it is just a V dart."*',
    resolve: (c) => along(c.p('24'), c.p('19'), 4),
  },

  // -- The waistband ---------------------------------------------------------
  //
  // The book drafts it, so it is drafted here rather than being a plain strip.
  // Laid out in the same space as the trouser, below the bottom line, and
  // `pleatedTrouserPieces.ts` translates the finished piece clear of the others.
  // Length runs +x from the rear end; width runs +y across it.

  {
    id: 'wb1',
    part: 'waistband',
    book: 'Draw the straight line 1-2.',
    reading:
      'The band\'s own origin — the **rear** end of its near (lower) long edge. Placed 3in below the trouser\'s bottom line by this file; the book draws the band standing on end beside the leg, which is presentation and not geometry.',
    resolve: (c) => down(c.p('0'), 3),
  },
  {
    id: 'wb2',
    part: 'waistband',
    book: '2 from 1 is half the waist measure plus ½in.',
    reading:
      'Along the band by half the waist plus ½in: the **front** end of the near edge, and the band\'s working length. The ½in is the two ¼in seams the two halves of the band lose where they meet, which is the same arithmetic the ¼in additions elsewhere in this draft are.',
    resolve: (c) => right(c.p('wb1'), c.m.waist / 2 + 0.5),
  },
  {
    id: 'wb3',
    part: 'waistband',
    book: '3 from 1 and 4 from 2 are each 2in. (the desired width of band plus two seams).',
    reading:
      'Square across the band from 1: the rear end of the **far (upper) long edge**. `BAND_DEPTH` is 2in for a `BAND_WIDTH` of 1½in, and the book\'s own parenthesis is what makes the ¼in seam explicit — stated rather than assumed.',
    resolve: (c) => up(c.p('wb1'), BAND_DEPTH),
  },
  {
    id: 'wb4',
    part: 'waistband',
    book: '3 from 1 and 4 from 2 are each 2in. (the desired width of band plus two seams).',
    reading: 'The same 2in across from 2: the front end of the far edge. The band\'s front end is the straight run 2–4.',
    resolve: (c) => up(c.p('wb2'), BAND_DEPTH),
  },
  {
    id: 'wb5',
    part: 'waistband',
    book: '5 from 1 and 6 from 3 are each 5in.',
    reading:
      'Five inches along the near edge from 1. Where the **shaping stops**: "shape the rear part of the band from 7 to 5" — beyond 5 the band is a straight strip, and 5 is the point that says how far the shaping reaches.',
    resolve: (c) => right(c.p('wb1'), 5),
  },
  {
    id: 'wb6',
    part: 'waistband',
    book: '5 from 1 and 6 from 3 are each 5in.',
    reading: 'The same 5in along the far edge from 3, and where that edge\'s shaping stops.',
    resolve: (c) => right(c.p('wb3'), 5),
  },
  {
    id: 'wb7',
    part: 'waistband',
    book: '7 is ½in. from 1 and is the same amount outside the line 1-3.',
    reading:
      'Half an inch **beyond the 1–3 end and half an inch across toward 3** — a diagonal, not a step straight out. Read as ½in beyond the end alone, on the near edge\'s own line, it flattens the band into a parallelogram — the tailor: *"none of the waistbands look like they should."* The plate on p. 16 draws 7 up and to the right of 1 by about the same amount each way, and the sideways half inch is what makes the band **curve**: the whole back end swings across, both long edges together, so the band bends without getting any deeper. MTOC\'s band says the same of its own end corner, and the tailor: *"it is the same sort of curve as MTOC\'s waistband."*',
    resolve: (c) => left(up(c.p('wb1'), 0.5), 0.5),
  },
  {
    id: 'wb8',
    part: 'waistband',
    book: 'draw a line from 7 through 3 to 8, which is ½in. below 3.',
    reading:
      'On the line from 7 through 3, half an inch **past** 3 — "below" naming the direction of travel along that line. So the band\'s rear end is the run 7–8, and with 7 swung across as well as back, 8 lands just over half an inch across from 3: both corners of the end have moved the same way, which is the band bending rather than thickening. 7→8 measures 2¹⁄₁₆in against the band\'s 2in depth, and that is the end being cut on a slight bias, not extra width — `waistband.ts` and `test/draft/waistbands.test.ts` hold the rule. The bend is what carries the top of the seat seam where the two halves of the band meet at the centre back.',
    resolve: (c) => along(c.p('wb7'), c.p('wb3'), dist(c.p('wb7'), c.p('wb3')) + 0.5),
  },
];

export type FcPleatedPoints = GenericDraftPoints<FcPleatedPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftFcPleatedTrousers(m: Measures): { points: FcPleatedPoints; d: Derived } {
  const d = derive(m);
  const points = resolvePoints(FC_PLEATED_POINTS, m, d, 'draftFcPleatedTrousers');
  return { points, d };
}
