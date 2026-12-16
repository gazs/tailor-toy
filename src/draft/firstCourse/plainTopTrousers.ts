/**
 * The Plain Tops and Bottoms trousers draft — A First Course in Gentlemen's
 * Garment Cutting, pp. 12–13 — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * Same shape as `mtoc/plainTopTrousers.ts`, and that file's header explains the
 * three fields. What is different here is the book: this draft is from **A First
 * Course in Gentlemen's Garment Cutting** — the Tailor and Cutter's beginners' book, the same house as MTOC and twenty-odd years later.
 *
 * So every `reading` says **which point of MTOC's own plain-top plays the same
 * structural role**, and the correspondence is one-to-one with no leftovers on
 * either side (`docs/sources/first-course/plain-top-trousers/README.md` has the
 * table). That is what makes a reading checkable: the two books draft the same
 * garment by the same route with the numbering shuffled, so a point whose
 * counterpart cannot be named is a point that has not been understood.
 *
 * **It is a checking device and not a source.** Where this book is silent and
 * MTOC states a figure, that is corroboration for a *guess*, and the guess is
 * filed as one — `WAIST_APPLY_ABOVE_23` and `UNDERSIDE_SPRING` below.
 *
 * `npm run draft:table:fc-plain-top` prints it.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here.
 *
 * The origin is the book's own point **0**, at the foot of the main construction
 * line. That line — 0–1–2 — stands at the **side seam**, so the fork extends away
 * from it and **x is negative over the whole draft**. Left to right on the fork
 * line the order is 19, 5, A, 4, 3, 1: the reverse of the order the instructions
 * name them in. MTOC's plain-top has the identical frame; CPG's three hang their
 * drafts on a vertical at the *fly* instead.
 *
 * Heights, for orientation:
 *
 *     2 . . . . . the top line          sideseam + ½in above 0
 *     7 . . . . . the waist line        2in below the top line
 *     9 . . . . . where the fly leaves the vertical   ⅓ scale above the fork
 *     8–12  . . . the seat line         ⅙ scale above the fork line
 *     1 . . . . . the fork line         leg + ¼in above 0
 *     13  . . . . the knee line         ½ leg less 2in below the fork
 *     0 . . . . . the bottom line       the origin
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
  sweep,
  up,
} from '../bookGeometry';
import { resolvePoints } from '../engine';
import { kneeBelowFork } from './bookRules';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type FcPlainTopPointId =
  // the topside
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | '11' | '12'
  | 'X' | '13' | '14' | '15' | '16' | '17' | '18' | 'A'
  // the underside
  | '19' | '20' | '21' | '22' | '23' | '24' | 'B' | 'E' | 'F' | 'C' | '25' | '26' | '27' | '28'
  // the military hem's two centres, which the book describes and does not letter
  | 'hemT' | 'hemU';

export type DraftCtx = GenericDraftCtx<FcPlainTopPointId, Measures, Derived>;
export type PointDef = GenericPointDef<FcPlainTopPointId, Measures, Derived>;

/** The book's own worked example, p. 12. */
export const FC_PLAIN_TOP_EXAMPLE_MEASURES: Measures = {
  sideseam: 44,
  leg: 31.5,
  waist: 31.5,
  seat: 36,
  knee: 22,
  bottom: 18,
};

/**
 * How far above 23 the point C sits, up the seat angle line. **A GUESS.**
 *
 * > "Now draw the seat-seam from B through C (¼in. from the line), 23 and 22 to 19"
 *
 * That fixes how far C stands *off* the line and says nothing about how far *up*
 * it. It matters, because C is where the underside's waist measure is applied from
 * — *"apply this amount at C and continue to 25 half the waist measure plus 2in."*
 * — so C's height sets the length of C→25 and therefore the whole underside waist.
 *
 * Two things point at 1¼in and neither is the book's text:
 *
 * - **The plate**, which puts C about 1.2in above 23 — 0.40 of the 3in span 23→24.
 *   A ratio along one construction line is the one currency a reduced plate keeps
 *   honest (`docs/reading-tailoring-drafts.md` §2), so this is worth something.
 * - **MTOC's D**, the point that plays exactly this role in the sister draft, which
 *   is "1¼in. above A" — 0.417 of the same span. Corroboration for the reading, not
 *   evidence for the figure.
 *
 * Filed as a guess and listed for the tailor. See the source README.
 */
const WAIST_APPLY_ABOVE_23 = 1.25;

/** How far the seat seam is hollowed off the line at C. Stated: "(¼in. from the line)". */
const C_OFF_THE_LINE = 0.25;

/**
 * How far the underside springs out from 25 to 26. **A GUESS**, at ¼in.
 *
 * > "'spring' out to 26, as indicated."
 *
 * No amount. The topside's own spring *is* stated — *"mark up to 11, making a ¼in.
 * 'spring'"* — and it covers the identical 2in of rise, 25 and 26 sitting on the
 * lines extended from 10 and 11. Taken as the same ¼in, because the two sprung
 * stubs are **sewn to each other**: if they are not the same shape the side seam
 * has a step in it at the very top, which is the one place a step shows.
 *
 * MTOC states that requirement outright for its own pair — *"make the contour of
 * the 'spring' from 27 to 28 correspond with that on the topside from 10 to 11"* —
 * which supports the reading without supplying the number.
 */
const UNDERSIDE_SPRING = 0.25;

/**
 * The unit direction **up the seat angle line** — the line from A through 22,
 * extended.
 *
 * This book's counterpart to CPG's 19–20 line and MTOC's 21–L line, and it does
 * the same job: it controls how far the underside slants back over the seat, and
 * everything at the top of the underside hangs off it (23, 24, B, C, E, F). See
 * `docs/reading-tailoring-drafts.md`, "The seat angle line".
 *
 * Hung off the cut-out topside at both ends, exactly as MTOC's is: A is the dress
 * point on the topside's finished fork, and 22 is measured up from the top of the
 * topside's fly line. That is the construction technique the underside
 * instructions describe — *"the topside is cut out separately and laid on the paper
 * … before the underside is drafted"*.
 */
function seatAngleUp(c: DraftCtx): Point {
  const a = c.p('A');
  const b = c.p('22');
  const len = dist(a, b);
  return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
}

/** `d` further up the seat angle line than the point already on it at `from`. */
function upSeatAngle(c: DraftCtx, from: Point, d: number): Point {
  const u = seatAngleUp(c);
  return { x: from.x + u.x * d, y: from.y + u.y * d };
}

/**
 * Square off the seat angle line at `from`, `d` inches, either into the body of
 * the underside or away from it.
 *
 * Which side is "in" is named by a **landmark** — 16, the topside's knee on the
 * side-seam side, which is well across the piece from the seat seam — rather than
 * by a sign. Two bugs in this repo came from a bare left/right sign, and a
 * landmark survives every reversal.
 */
function offSeatAngle(c: DraftCtx, from: Point, d: number, away: boolean): Point {
  const n = normalTo(c.p('A'), c.p('22'), from, c.p('16'), away);
  return { x: from.x + n.x * d, y: from.y + n.y * d };
}

// -- the draft ----------------------------------------------------------------

export const FC_PLAIN_TOP_POINTS: readonly PointDef[] = [
  // -- The topside -----------------------------------------------------------

  {
    id: '0',
    part: 'topside',
    book: 'Draw the line 0-1-2.',
    reading:
      'The origin, at the foot of the main construction line — which stands at the **side seam**, so every other point lies at negative x. MTOC\'s plain-top 0, and the identical frame. CPG hangs its drafts on a vertical at the fly instead.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'topside',
    book: '1 from 0 is the leg-seam length plus ¼in.',
    reading:
      'Up from 0 by the inside leg plus ¼in, giving the **fork line**. MTOC\'s 1, word for word. The ¼in is read as drafted below the finished length and turned up at the hem; CPG says the same thing as "leg length plus a seam". The pleated draft reads the same ¼in as the seam at the fork, and the book does not say which: on that draft\'s open list.',
    resolve: (c) => up(c.p('0'), c.m.leg + 0.25),
  },
  {
    id: '2',
    part: 'topside',
    book: '2 from 0 is the side-seam length plus ½in.',
    reading:
      'Up from 0 by the side-seam plus ½in: the **top line**. MTOC\'s 2, which adds the same ½in and explains it — "to counteract the certain amount of loss which takes place during making-up". This book states the addition and not the reason. The bodyrise falls out as 1→2 less the ¼in, i.e. sideseam − leg.',
    resolve: (c) => up(c.p('0'), c.m.sideseam + 0.5),
  },
  {
    id: '3',
    part: 'topside',
    book: '3 from 1 is 1/3 scale; 4 from 3 is 1/6 scale; 5 from 4 is 1/6 scale plus ¼in.',
    reading:
      'Left from 1 along the fork line. **3 is the leg centre**, not a point on any seam: the vertical down from it carries the knee at 13 and the bottom at 14, and it is what the underside\'s dart points at. MTOC\'s 3, same fraction from the same landmark.',
    resolve: (c) => left(c.p('1'), c.d.scale / 3),
  },
  {
    id: '4',
    part: 'topside',
    book: '3 from 1 is 1/3 scale; 4 from 3 is 1/6 scale; 5 from 4 is 1/6 scale plus ¼in.',
    reading:
      'Left from 3 along the fork line: the foot of the topside\'s **fly vertical**, which carries 8, 9, 7 and 6. MTOC\'s 4, and CPG\'s O.',
    resolve: (c) => left(c.p('3'), c.d.scale / 6),
  },
  {
    id: '5',
    part: 'topside',
    book: '3 from 1 is 1/3 scale; 4 from 3 is 1/6 scale; 5 from 4 is 1/6 scale plus ¼in.',
    reading:
      'Left from 4 along the fork line: the **topside\'s fork**. MTOC\'s 5, with the same ¼in over the sixth; CPG Diagram 1\'s 9 without it.',
    resolve: (c) => left(c.p('4'), c.d.scale / 6 + 0.25),
  },
  {
    id: '6',
    part: 'topside',
    book: 'Square up from 4 to 6, located on the line out from 2.',
    reading:
      'Straight up the fly vertical from 4 to the top line: 4\'s x, 2\'s y. The topside\'s **front waist corner**. MTOC\'s 6, CPG Diagram 1\'s 1.',
    resolve: (c) => at(c.p('4').x, c.p('2').y),
  },
  {
    id: '7',
    part: 'topside',
    book: '7 from 6 is 2in.; square across.',
    reading:
      'Down 2in from 6, on the fly vertical: the **waist line**, where the waist is measured. MTOC\'s 9 (also 2in below its top line) and CPG Diagram 1\'s 2. The line squared across from here is drawn and the underside uses it: 25 lands on it. It is NOT where the underside\'s dart is widest — that is C→25, the line the underside\'s waist is applied along; see `DART_WIDTH`.',
    resolve: (c) => down(c.p('6'), 2),
  },
  {
    id: '8',
    part: 'topside',
    book: '7 from 6 is 2in.; square across. 8 from 4 is 1/6 scale; 9 from 8 is the same.',
    reading:
      'Up the fly vertical from 4 by ⅙ scale, giving the **seat line**. MTOC\'s 7, CPG Diagram 1\'s 3 — the same construction in all three books, which is the strongest evidence that this fraction is a sixth.',
    resolve: (c) => up(c.p('4'), c.d.scale / 6),
  },
  {
    id: '9',
    part: 'topside',
    book: '8 from 4 is 1/6 scale; 9 from 8 is the same.',
    reading:
      'Up the fly vertical again by the same ⅙ scale, so 9 stands ⅓ scale above the fork line. Where the fly line **leaves the vertical**: above 9 the front edge runs straight up through 7 to 6, below it the fall is shaped through X to 5. MTOC\'s 12.',
    resolve: (c) => up(c.p('8'), dist(c.p('4'), c.p('8'))),
  },
  {
    id: '10',
    part: 'topside',
    book: '10 from 7 is ¼ waist measure plus ¼in.; mark up to 11, making a ¼in. "spring," as indicated.',
    reading:
      'Right from 7 along the waist line. 7→10 is the **topside\'s share of the waist**, and the underside takes the remainder of the stated total at C→25. MTOC\'s 10 with the identical figure; CPG Diagram 1\'s 7 adds ½in instead of ¼in.',
    resolve: (c) => right(c.p('7'), c.m.waist / 4 + 0.25),
  },
  {
    id: '11',
    part: 'topside',
    book: '10 from 7 is ¼ waist measure plus ¼in.; mark up to 11, making a ¼in. "spring," as indicated.',
    reading:
      'Up from 10 to the top line and ¼in further out: the topside\'s **side-seam corner**. MTOC\'s 11, CPG Diagram 1\'s 8 — the same ¼in over the same 2in of rise in all three. The finished top edge is 6→11 and it is dead level, both ends standing on the 2 line.',
    resolve: (c) => at(c.p('10').x + 0.25, c.p('2').y),
  },
  {
    id: '12',
    part: 'topside',
    book: '12 is located on the lines from 8 and 2.',
    reading:
      'Where the line squared across from 8 meets the main construction line 0-1-2: 1\'s x, 8\'s y. So 8→12 is the topside\'s width across the seat, and it comes to ½ scale exactly — a quarter of the seat. MTOC\'s 8; CPG Diagram 1\'s 6. ("The lines from 8 and 2" names the two lines by a point on each: 8\'s is the horizontal, 2\'s is the vertical 0-1-2 that 2 stands at the top of.)',
    resolve: (c) => at(c.p('1').x, c.p('8').y),
  },
  {
    id: 'X',
    part: 'topside',
    book: 'Halve the angle at 4 and make X from 4 the same as half 4 to 5, plus ¼in.',
    reading:
      'On the **bisector of the angle at 4** — between the arm up to 6 and the arm out to 5 — at half of 4→5 plus ¼in. The angle is a right one so the bisector runs at 45°, but it is written as the bisector because that is what the book says. MTOC\'s 13, with the identical figure and the identical wording; CPG fairs its fork curve through no intermediate point at all.',
    resolve: (c) => alongBisector(c.p('4'), c.p('6'), c.p('5'), dist(c.p('4'), c.p('5')) / 2 + 0.25),
  },
  {
    id: '13',
    part: 'topside',
    book: 'Square down from 3 to locate 13 and 14.',
    reading:
      'Down the leg centre from 3 by **½ leg less 2in** — the **knee line**. The height is not in this chapter; the book states the rule three times in its breeches chapters and its anatomy chapter agrees, so it is read rather than guessed — `bookRules.ts#kneeBelowFork` has the citations. MTOC\'s 17 and CPG Diagram 1\'s 11 use the same rule.',
    resolve: (c) => down(c.p('3'), kneeBelowFork(c.m.leg)),
  },
  {
    id: '14',
    part: 'topside',
    book: 'Square down from 3 to locate 13 and 14.',
    reading: 'Straight on down the leg centre to the bottom line: 3\'s x, 0\'s y. MTOC\'s 14, CPG Diagram 1\'s 10.',
    resolve: (c) => at(c.p('3').x, c.p('0').y),
  },
  {
    id: '15',
    part: 'topside',
    book: '15 and 16 from 13 are ¼ knee measure; 17 and 18 from 14 are ¼ bottom measure.',
    reading:
      'Left from 13 — the **inseam** side, per the diagram and per "draw the leg-seam from 5 through 15 to 17". MTOC\'s 18. It is also the pivot the underside\'s fork is swept about.',
    resolve: (c) => left(c.p('13'), c.m.knee / 4),
  },
  {
    id: '16',
    part: 'topside',
    book: '15 and 16 from 13 are ¼ knee measure; 17 and 18 from 14 are ¼ bottom measure.',
    reading:
      'Right from 13 — the **side-seam** side, per "draw the side-seam … to 16 and 18". MTOC\'s 19. The two together span half the knee measure exactly.',
    resolve: (c) => right(c.p('13'), c.m.knee / 4),
  },
  {
    id: '17',
    part: 'topside',
    book: '15 and 16 from 13 are ¼ knee measure; 17 and 18 from 14 are ¼ bottom measure.',
    reading: 'Left from 14, the inseam side. MTOC\'s 15.',
    resolve: (c) => left(c.p('14'), c.m.bottom / 4),
  },
  {
    id: '18',
    part: 'topside',
    book: '15 and 16 from 13 are ¼ knee measure; 17 and 18 from 14 are ¼ bottom measure.',
    reading: 'Right from 14, the side-seam side. MTOC\'s 16.',
    resolve: (c) => right(c.p('14'), c.m.bottom / 4),
  },
  {
    id: 'A',
    part: 'topside',
    book: 'Mark back from 5 to A on the right topside, when cutting from the cloth, the amount of the "dress" ¾in. Shape the "dress" side as shown by the dash lines.',
    reading:
      'Right from 5 along the fork line — horizontal only, as CPG Diagram 1\'s D is and MTOC\'s 21 is. The dress narrows the topside at the fork to leave room, and is cut on the right leg only. **A is load-bearing whether or not the dress is cut**: the underside\'s seat angle line is drawn from it, so it is not merely an option. MTOC\'s 21, with the same ¾in.',
    resolve: (c) => right(c.p('5'), 0.75),
  },
  {
    id: 'hemT',
    part: 'topside',
    book: 'Draw the top from 6 to 11 and the bottom from 18 to 17, hollowing about ½in. above 14, as shown.',
    reading:
      'Half an inch up from 14, on the leg centre: the topside\'s bottom is hollowed, so the hem rises to the middle. The book states the amount **and** the place ("above 14"), which the underside\'s counterpart does not. This half of the **military hem**; `hemU` is the other. MTOC\'s 22, which rises the same ½in; CPG Diagram 1\'s A, which rises 1in. The book gives no letter to this point — it is minted here so the hem can be a run through a named station, as it is on the other two drafts.',
    resolve: (c) => up(c.p('14'), 0.5),
  },

  // -- The underside ---------------------------------------------------------
  //
  // "When a pattern is being cut, the topside is cut out separately and laid on
  // the paper in the most convenient position before the underside is drafted."
  // So every point below is measured off a topside point or swept about one, and
  // none of them off a fresh construction line of its own. Same technique as
  // MTOC's plain-top, and unlike CPG's, where the two pieces share one set of
  // construction lines.

  {
    id: '19',
    part: 'underside',
    book: 'With 15 as a pivot, sweep out from 5 to 19, making the distance 1/12 scale plus ½in.',
    reading:
      'Arc centred on the topside\'s knee at 15, through the topside\'s fork at 5; 19 is ¹⁄₁₂ scale plus ½in along it, swinging **out** — away from the piece, so it lands left of 5 and a little below. Word for word MTOC\'s 23 and CPG Diagram 1\'s 16, and it inherits their open question: equal radii from 15 do not by themselves make the two inseams the same length, because the underside\'s inseam walks from 20 and not from 15. See `test/draft/inseams.test.ts`.',
    resolve: (c) => sweep(c.p('15'), c.p('5'), c.d.scale / 12 + 0.5, 1),
  },
  {
    id: '20',
    part: 'underside',
    book: '20 from 15 and 21 from 17 are each 1in.; this makes allowance for the seams.',
    reading:
      'Left from 15: the underside\'s knee on the inseam side, an inch outside the topside\'s. MTOC\'s 24, CPG Diagram 1\'s 17. **This book calls the inch an allowance for the seams**, where the tailor has settled it for the CPG and MTOC drafts as *width* — the whole inch drafted onto the underside because the side seam does not fall at the true half. The arithmetic adds up the same way either side of that: 11in + 12in = the knee measure plus four ¼in turnings.',
    resolve: (c) => left(c.p('15'), 1),
  },
  {
    id: '21',
    part: 'underside',
    book: '20 from 15 and 21 from 17 are each 1in.; this makes allowance for the seams. Shape the leg-seam from 19 through 20 to 21.',
    reading: 'Left from 17 by the same inch, carried to the bottom line. MTOC\'s 25, CPG Diagram 1\'s 18.',
    resolve: (c) => left(c.p('17'), 1),
  },
  {
    id: '22',
    part: 'underside',
    book: '22 from 9 is 1in.; draw the seat line from A through 22, establishing 23 on the topside and continuing to 24.',
    reading:
      'Straight up the fly vertical from 9. The upper anchor of the **seat angle line**, and the point the underside\'s seat width is measured from. MTOC\'s L, which stands 1¼in above its own 12 — this book\'s inch is its own figure and the quarter difference is not to be borrowed back.',
    resolve: (c) => up(c.p('9'), 1),
  },
  {
    id: '23',
    part: 'underside',
    book: 'draw the seat line from A through 22, establishing 23 on the topside and continuing to 24.',
    reading:
      'Where the seat angle line crosses **the topside\'s top line** — the level of 2, 6 and 11. "Establishing 23 on the topside" is what names the horizontal: 23 is where the line meets the cut-out piece, which is a crossing with the topside\'s own top edge and not with a construction line of the underside\'s. MTOC\'s A, reached identically; CPG Diagram 1 does the same thing for its 23 ("the 19–20 line extended crosses the 1–8 line extended").',
    resolve: (c) => onLineAtY(c.p('A'), c.p('22'), c.p('2').y),
  },
  {
    id: '24',
    part: 'underside',
    book: '24 from 23 is 3in.',
    reading:
      'Three inches further up the seat angle line. The **back rise**: the underside stands 3in above the topside\'s top edge at the seat seam, where MTOC\'s B stands 3in and CPG Diagram 1\'s 22 stands 2½in. "From 23" is taken along the line rather than vertically, because the line is what 23 was located on. Note the pleated draft in this same book phrases the identical move differently — "3in. above the top level of the topside" — and that one is read as a height; see `firstCourse/pleatedTrousers.ts`.',
    resolve: (c) => upSeatAngle(c, c.p('23'), 3),
  },
  {
    id: 'B',
    part: 'underside',
    book: '24 from 23 is 3in.; "spring" out ½in. to B.',
    reading:
      'Square off the seat angle line from 24, **away from the body of the piece**. The top of the seat seam, and the underside\'s back waist corner. MTOC\'s C springs ¾in for the same reason; CPG Diagram 1\'s 25 springs ¼in at the other end of the waist. Which side is "out" is named by the landmark 16, well across the piece, rather than by a sign.',
    resolve: (c) => offSeatAngle(c, c.p('24'), 0.5, true),
  },
  {
    id: 'E',
    part: 'underside',
    book: 'E from 24 is 1¼in.',
    reading:
      'Square off the seat angle line from 24, **into** the piece — the opposite side from B, so 24 is the middle of a 1¾in span across the top of the underside. A construction point: it exists to place F. MTOC\'s E, ¾in off its own B; CPG Diagram 1\'s 26, which steps 1½in along its waist line for the same purpose. The direction is read off the plate, where E lies square to the seat line from 24 to within a degree.',
    resolve: (c) => offSeatAngle(c, c.p('24'), 1.25, false),
  },
  {
    id: 'F',
    part: 'underside',
    book: 'E from 24 is 1¼in.; square up 1½in. from E to F. Shape the top as shown and complete the draft.',
    reading:
      '1½in up from E **parallel to the seat angle line** — "square up" from a point that was itself squared *off* the line means back along the line\'s own direction, and the plate draws E→F parallel to 23→24 to within a degree. The peak of the **fishtail**: the top edge runs B → F → 28 → 26, so B–F is the tail\'s straight back. MTOC\'s F, reached by the same two moves with 1¼in in place of the 1½in.',
    resolve: (c) => upSeatAngle(c, c.p('E'), 1.5),
  },
  {
    id: 'C',
    part: 'underside',
    book: 'Now draw the seat-seam from B through C (¼in. from the line), 23 and 22 to 19, hollowing about ⅜in. behind the line below 22, as indicated.',
    reading:
      'A point **on the seat seam**, ¼in off the seat angle line, between B and 23 — so the seam bulges out from the line between the back rise and the top line and comes back through 23 exactly. It is also **where the underside\'s waist measure is applied from**, which is what makes its height matter. The book gives the ¼in and not the height; `WAIST_APPLY_ABOVE_23` takes 1¼in and says why it is a guess. MTOC\'s D, which sits *on* its line rather than off it.',
    resolve: (c) => offSeatAngle(c, upSeatAngle(c, c.p('23'), WAIST_APPLY_ABOVE_23), C_OFF_THE_LINE, true),
  },
  {
    id: '25',
    part: 'underside',
    book: 'Extend lines from 11 to 26, 10 to 25 and 12 to 27, as shown. Measure the topside from 7 to 10, apply this amount at C and continue to 25 half the waist measure plus 2in.',
    reading:
      'The **sharing rule** (`docs/reading-tailoring-drafts.md` §2): the topside\'s waist 7→10 and the underside\'s C→25 together make half the waist plus 2in, so C→25 is that total less 7→10. The tape is held at C and swung down until it meets **the waist line extended past 10** — a circle meeting a line, not a horizontal offset. MTOC\'s 27 swings onto an *arc* instead (the sweep about its 19); this book swings onto the line, which is CPG\'s device, and it is the one substantive construction difference between the two.',
    resolve: (c) => {
      const total = c.m.waist / 2 + 2;
      const topsideShare = dist(c.p('7'), c.p('10'));
      return onHorizontal(c.p('C'), c.p('10').y, total - topsideShare);
    },
  },
  {
    id: '26',
    part: 'underside',
    book: '"spring" out to 26, as indicated.',
    reading:
      'The underside\'s **side-seam corner**: up from 25 to the line extended from 11 — the top line — and `UNDERSIDE_SPRING` further out. The book gives no amount; ¼in is taken, matching the topside\'s stated spring over the identical 2in of rise, because the two stubs are sewn to each other. A guess, and listed.',
    resolve: (c) => at(c.p('25').x + UNDERSIDE_SPRING, c.p('11').y),
  },
  {
    id: '27',
    part: 'underside',
    book: 'Now measure the topside from 8 to 12, place this amount at 22 and continue to 27 half the seat measure plus 2¼in.',
    reading:
      'The sharing rule again, for the seat: the topside\'s 8→12 and the underside\'s 22→27 together make half the seat plus 2¼in. The tape is held at 22 and swung down onto **the seat line extended past 12**. Word for word CPG Diagram 1\'s "Measure from 6 to 3 and apply from 20 and 21, half seat measure plus 2½ins." and MTOC\'s 26 — same rule, same grammar, and this book\'s ¼in less of ease is its own.',
    resolve: (c) => {
      const total = c.m.seat / 2 + 2.25;
      const topsideShare = dist(c.p('8'), c.p('12'));
      return onHorizontal(c.p('22'), c.p('12').y, total - topsideShare);
    },
  },
  {
    id: '28',
    part: 'underside',
    book: '28 from 26 is 1/6 scale plus ¼in.; draw a line from 28 to 3 and on this line take out a dart.',
    reading:
      '⅙ scale plus ¼in from 26 **toward F**, along the underside\'s top edge — the dart\'s upper end. Placing it on the 26→F chord is what makes the figure unambiguous: that stretch of the edge is drawn straight, so the chord *is* the measurement along it. MTOC\'s G, placed the same way at a stated 3½in from its own 28. The dart itself runs from here toward 3, the leg centre on the fork line, which is what gives it its lean — see `DART_WIDTH`, `DART_MOUTH_AT_28` and `DART_LENGTH`.',
    resolve: (c) => along(c.p('26'), c.p('F'), c.d.scale / 6 + 0.25),
  },
  {
    id: 'hemU',
    part: 'underside',
    book: 'The underside bottom is rounded about ½in. below the line from 18 to 21.',
    reading:
      'Half an inch below the bottom line, at the leg centre. 18 and 21 are both on the bottom line, so "below the line from 18 to 21" is straight down; **where along it is an inference**, and the leg centre is taken because that is where the topside\'s counterpart sits and the two halves of a military hem are drawn as one shape. The same inference MTOC\'s plain-top needed for its own 29. CPG Diagram 1\'s B drops ½in too, against a 1in rise on the topside; here the two are equal.',
    resolve: (c) => down(c.p('14'), 0.5),
  },
];

/**
 * How wide the dart is **at its widest** — stated: *"is opened ½in. at the waist
 * line"*.
 *
 * And "the waist line" is **the line the underside's waist measure is applied
 * along, C→25**, not the horizontal squared from 7. Both are drawn, both are
 * called the waist line by somebody, and the two give different answers, so it is
 * worth saying which and why:
 *
 * - The tailor's rule is that the waistline *is* where the measure is applied, and
 *   that it is not the same as the waist edge. On this piece the edge is B–F–28–26,
 *   well above, and the measure is applied C→25.
 * - MTOC's plain-top reaches the same construction for the same feature: its fish
 *   is widest where the dart crosses D→27, the line it applies its waist along.
 * - **And the alternative fails a prediction.** Stated before measuring: a dart ½in
 *   wide has to close at a sensible angle. Against the 7-horizontal the crossing
 *   lands 3.86in down a 4½in dart, so the fish would be ½in wide ⅝in from its own
 *   point — a wedge closing at 21° a side, which nobody draws. Against C→25 it
 *   lands at 2.50in, a hair past the middle, closing at 7°.
 */
export const DART_WIDTH = 0.5;

/**
 * How far from 28 the dart's lower point is. Stated: *"terminates about 4½in. from
 * 28"* — tip to the top edge, measured along the 28→3 line.
 */
export const DART_LENGTH = 4.5;

/**
 * How far the dart is open **at 28**, on the top edge. **A GUESS**, at ⅛in.
 *
 * > "It is slightly open at 28, is opened ½in. at the waist line and terminates
 * > about 4½in. from 28."
 *
 * Two of the three are figures; "slightly" is not. An eighth is taken because it
 * is small, it is an amount a sixteenth-ruler can hold, and nothing else in the
 * draft constrains it.
 *
 * **What it is, rather than how much, is settled — tailor-confirmed.** Asked whether
 * the opening at 28 comes out of the waist or is extra: *"yes, when measuring up the
 * waist of the draft you would omit this amount."* So a dart's opening is
 * **suppression wherever you meet it**, and the way to total a draft's waist is to
 * walk the edge and skip the gap. Two consequences worth having straight, because
 * they are easy to run together:
 *
 * - **At the waistline** the dart's opening is `DART_WIDTH`, the stated ½in, and that
 *   is what the waist arithmetic omits — the waist is applied along C→25 and that is
 *   where it crosses the dart, at its belly.
 * - **At the top edge** the opening is this eighth, and it is the *top edge* that
 *   loses it. On this draft the top edge is not the waist (grown-on band, fishtail
 *   back), so the two are different lengths and lose different amounts to the one
 *   dart. On the pleated drafts, where the band is separate, they are the same edge
 *   and the same amount.
 *
 * So the answer does not pin the figure, and this stays a guess. It does rule out
 * "the eighth is extra ease", the alternative.
 *
 * **What kind of dart this makes is the interesting part**, and it is a third kind,
 * between the two the repo already has. MTOC's plain-top cuts a pure **fish**,
 * closed at both ends, because the piece runs on above the waist to a grown-on
 * waistband. The pleated drafts cut an open **V**, because a separate band means
 * the top edge *is* the waist. This book's plain top is the first kind of garment
 * and cuts a fish — but lets a little of it out at the edge as well. The belly is
 * still at the waist, which is the rule the tailor gave: *"the narrowest point of
 * the body is the waist, so that is where the dart must take in the most."*
 */
export const DART_MOUTH_AT_28 = 0.125;

export type FcPlainTopPoints = GenericDraftPoints<FcPlainTopPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftFcPlainTopTrousers(m: Measures): { points: FcPlainTopPoints; d: Derived } {
  const d = derive(m);
  const points = resolvePoints(FC_PLAIN_TOP_POINTS, m, d, 'draftFcPlainTopTrousers');
  return { points, d };
}
