/**
 * Vincent and Iley's fly-front trousers — *A Beginner's First Course in Cutting*, Part I,
 * Lessons 2 and 3, pp. 2–6, Diagrams 1–7 — as a reviewable table of points.
 *
 * Fields as in `cpg/normalTrousers.ts`: `book` verbatim, `reading` in plain English,
 * `resolve` the construction. `docs/sources/vincent/fly-front-trousers/README.md` has the
 * transcription, the plate and its frame.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE PAGE SETTLES
 * ---------------------------------------------------------------------------
 * A **centre-line** system by CPG's author, and not CPG Diagram 1's construction. The
 * whole topside hangs off three verticals and the seat line:
 *
 *     fly line    E–K      ¹⁄₁₂ seat to the fork side of the centre line
 *     centre line B–D–A    the leg's centre: knee and bottom widths off it
 *     side line   N–M      ⅙ seat to the side of it — Diagram 1's A–B–C line
 *
 * "Seat line" in this book is the line at the **fork** (Diagram 1's B, the leg length up),
 * not the line the seat is measured on. The fork F is ¹⁄₁₂ seat beyond E, so N→F is ⅓
 * seat; Lesson 5 drafts it so in as many words (*"30½ to 13 is one-third of seat"*).
 *
 * The underside is drafted round the topside, as on every English trouser here, with a
 * **seat angle line** from the topside's fork F up through W on the fly line. Two figures
 * Lesson 3 leaves to Diagram 7 are stated by Lesson 5 (pp. 9–10), the same system drafted
 * on the cloth, and are taken as read with both citations: the topside's seat measured
 * ¹⁄₁₂ seat above the seat line, and the underside's seat applied at the seat-angle point.
 *
 * What the page does not place, and Diagram 7 does, is filed as guessed and declared as
 * a figure: where the top edge meets the seat seam above X (`VINCENT_SEAM_TOP_ABOVE_X`), and
 * where the seat seam leaves the F–W line to curve out to T (`VINCENT_SEAT_LEAVES_LINE`, read
 * off the plate). Two placements are guessed as constructions and have no figure: 5, put
 * where it lands the underside's waist level with the topside's, and the side-seam corner,
 * put where the underside's stub above 6 is the topside's stub above L.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE PLATE IS WORTH
 * ---------------------------------------------------------------------------
 * Diagram 7, framed off its own construction lines (`plate-p5-frame.json`): every height
 * within 0.06in of the text; across, the centre line engraved ¼in toward the side. Shapes
 * and directions are evidence; distances from the centre line are not.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * y up. Origin at **B**, the centre line on the seat line. The fork is to the left
 * (negative x), the side seam to the right.
 *
 *     K, C, M . . the top line          body rise above the seat line
 *     J, L  . . . the waist line        2in below it
 *     front . . . where the fly leaves the vertical   ⅓ scale above E
 *     7, 2  . . . the topside's seat    ¹⁄₁₂ seat above the seat line
 *     T F E B N . the seat line         the origin's line
 *     U G D O . . the knee line         half the leg less 2in below
 *     V H A P . . the bottom line       the leg below
 */

import type { Point } from '../../geom/types';
import { derive, type Derived, type Measures } from '../measures';
import { alongBisector, at, dist, down, left, normalTo, onLineAtY, right, sweep, up } from '../bookGeometry';
import { resolvePoints, type DraftCtx as GenericDraftCtx, type DraftPoints as GenericDraftPoints, type PointDef as GenericPointDef } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';

export type VincentPointId =
  // the topside
  | 'B' | 'N' | 'E' | 'F' | 'A' | 'K' | 'J' | 'M' | 'C' | 'L' | '1' | 'front'
  | 'D' | 'G' | 'O' | 'H' | 'P' | 'Q' | 'R' | '7' | '2'
  // the underside
  | 'T' | 'U' | 'V' | 'hemU' | 'W' | 'seatOff' | '3' | '4' | '5' | '6' | 'sideTop'
  | 'sideMeet' | 'X' | 'Y' | 'Z' | 'seamTop';

export type DraftCtx = GenericDraftCtx<VincentPointId, Measures, Derived>;
export type PointDef = GenericPointDef<VincentPointId, Measures, Derived>;

/** The book's own worked example, p. 2: "32, 44, 32, 36, 18, 17". */
export const VINCENT_EXAMPLE_MEASURES: Measures = {
  leg: 32,
  sideseam: 44,
  waist: 32,
  seat: 36,
  knee: 18,
  bottom: 17,
};

/**
 * The easy fit's quarter at F — *"or if an easy fit is desired, add ¼in. to this latter
 * quantity"*. A stated option, not a guess; the draft is the close fit the sentence
 * starts from. Set it to 0.25 to cut the easy one.
 */
const EASY_FIT_AT_F = 0;

/**
 * The dress, F to R — *"from ¾in. to 1 inch"*. The book's range; the low end is taken.
 * Marked, not cut: it comes off the right topside only.
 */
const DRESS = 0.75;

/**
 * How far above X the top edge meets the seat seam. **Guessed, off the plate.** The
 * page: *"X to Y is 2 inches, and square up to Z, 1½in., and shape as I have
 * illustrated."* Diagram 7 runs the seat seam on past X and brings the edge back from Z
 * to meet it 0.55in above X.
 */
export const VINCENT_SEAM_TOP_ABOVE_X: SeamFigure = {
  key: 'seamTopAboveX',
  label: 'underside: the top of the seat seam above X',
  value: 0.5,
  min: 0,
  max: 1.25,
  step: 0.125,
  unit: 'in',
  basis: 'guessed',
  why: 'Not stated — "shape as I have illustrated". Diagram 7 draws the seat seam on 0.55in past X before the edge turns back to Z. 0 would run the edge X→Z, the way CPG Diagram 1 runs its 22→27.',
};

/**
 * How high above the seat line the seat seam leaves the F–W line to curve out to T.
 * **Read off the plate.** *"Draw a line from F through W to X, and curve out to T"* —
 * the page says the run curves off the line and not where. Diagram 7's underside seam,
 * row by row through the frame, stands off the line 0.04in at 3½–3¾in up, 0.09 at 3,
 * 0.23 at 2 and 0.6 at 1.
 */
export const VINCENT_SEAT_LEAVES_LINE: SeamFigure = {
  key: 'seatLeavesLine',
  label: 'underside: where the seat seam leaves the F–W line, above the seat line',
  value: 3.5,
  min: 1.5,
  max: 6,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Diagram 7, rows of ink through the proved frame: the seam is on the F–W line to within 0.04in down to 3½in above the seat line, 0.09 off at 3, 0.23 at 2, 0.6 at 1. The page says only "curve out to T".',
};

export const VINCENT_POINT_FIGURES: readonly SeamFigure[] = [
  VINCENT_SEAM_TOP_ABOVE_X,
  VINCENT_SEAT_LEAVES_LINE,
];

/** Up the seat angle line, F toward W. */
function seatLineUp(c: DraftCtx): Point {
  const f = c.p('F');
  const w = c.p('W');
  const len = dist(f, w);
  return { x: (w.x - f.x) / len, y: (w.y - f.y) / len };
}

/** `d` up the seat angle line from `from`. */
function upSeatLine(c: DraftCtx, from: Point, d: number): Point {
  const u = seatLineUp(c);
  return { x: from.x + u.x * d, y: from.y + u.y * d };
}

/**
 * `d` off the seat angle line from `from`, squared to it, toward the side seam. The side
 * is named by N, the side line on the seat line, which is across the piece from the seam.
 */
function acrossToSide(c: DraftCtx, from: Point, d: number): Point {
  const n = normalTo(c.p('F'), c.p('W'), from, c.p('N'));
  return { x: from.x + n.x * d, y: from.y + n.y * d };
}

export const VINCENT_POINTS: readonly PointDef[] = [
  // -- The topside: construction lines, Diagrams 1–3 ---------------------------

  {
    id: 'B',
    part: 'topside',
    book: 'Square down from this point for centre line (this centre line is represented on Diagram 3 by B A).',
    reading:
      'The origin: the centre line on the seat line. Diagram 1 draws A B C as one line, the leg and the side measured up it, and squares the seat line at its B; Diagram 2 steps ⅓ scale (⅙ seat) along the seat line to the fork side and squares down for the centre line; Diagram 3 relabels that point B. So this B is ⅙ seat in from Diagram 1\'s, which is N below.',
    resolve: () => at(0, 0),
  },
  {
    id: 'N',
    part: 'topside',
    book: 'Place the square with one arm running with the straight construction line, A C, with the corner of the square just where point B comes, and mark a line along the top of the other arm, as shown on Diagram 2, measuring out one-third of scale, viz., half-seat, 18, 6 inches; or, if you prefer working on the whole seat measure, as a great many do, then make it one-sixth of seat.',
    reading:
      'Diagram 1\'s B: the side construction line A–B–C on the seat line, ⅙ seat to the side of the centre line. Diagram 4 letters it N and writes "ONE SIXTH SEAT" on B–N. The topside\'s side seam passes through it.',
    resolve: (c) => right(c.p('B'), c.m.seat / 6),
  },
  {
    id: 'E',
    part: 'topside',
    book: 'Mark out on seat line from B to E one-sixth of scale, or one-twelfth of seat;',
    reading: 'Along the seat line from B, to the fork side. The foot of the fly line. FC plain top\'s 4, CPG Diagram 1\'s O.',
    resolve: (c) => left(c.p('B'), c.m.seat / 12),
  },
  {
    id: 'F',
    part: 'topside',
    book: 'and from E to F a similar quantity; or if an easy fit is desired, add ¼in. to this latter quantity.',
    reading:
      'A further ¹⁄₁₂ seat along the seat line: the topside\'s fork, ⅓ seat from the side line (Lesson 5: "30½ to 13 is one-third of seat"). The easy fit\'s ¼in is the book\'s option and is not taken (`EASY_FIT_AT_F`).',
    resolve: (c) => left(c.p('E'), c.m.seat / 12 + EASY_FIT_AT_F),
  },
  {
    id: 'A',
    part: 'topside',
    book: 'A to B is the length of the leg-seam; and A to C is the length of the sideseam.',
    reading:
      'The bottom of the centre line, the leg length below the seat line. Diagram 1\'s A is the bottom of the side line; Diagram 3\'s A is the centre line on the same bottom line, and Diagram 2 measures D from it ("HALF LEG LENGTH PLUS 2"). The leg is taken bare: the turn-up is an inlay left when cutting (p. 6, p. 7).',
    resolve: (c) => down(c.p('B'), c.m.leg),
  },
  {
    id: 'K',
    part: 'topside',
    book: 'Square up from E to K for fly line (see Diagram 4). […] Of course the body rise, E K, varies according to district fashion, or individual taste, […] it is not wise to give less than 12 inches.',
    reading:
      'Up the fly line from E by the body rise, side less leg: A to C is the side and A to B the leg on Diagram 1\'s one line, so B to C, and E to K beside it, is the difference. The top line. FC plain top\'s 6, CPG Diagram 1\'s 1.',
    resolve: (c) => up(c.p('E'), c.d.bodyrise),
  },
  {
    id: 'J',
    part: 'topside',
    book: '2 inches below K, as at J, finds the waist hollow.',
    reading: 'Down the fly line 2in from K: the waist line, where the waist is measured. The top is grown on above it.',
    resolve: (c) => down(c.p('K'), 2),
  },
  {
    id: 'M',
    part: 'topside',
    book: 'Square across from K to M.',
    reading:
      'Across the top line from K to the side line: Diagram 1\'s C, which Diagram 5 letters M with N straight below it. The topside\'s side-seam corner. At the worked measures it stands ½in outside L, which is this system\'s spring at the top of the side seam — stated by the construction, not by a figure.',
    resolve: (c) => at(c.p('N').x, c.p('K').y),
  },
  {
    id: 'C',
    part: 'topside',
    book: '(lettered on Diagrams 4–7 where the centre line meets the top line; not in the text)',
    reading:
      'The centre line on the top line. A construction point only. Not Diagram 1\'s C, which is M: the plates reuse the letter once the centre line is drawn.',
    resolve: (c) => at(c.p('B').x, c.p('K').y),
  },
  {
    id: 'L',
    part: 'topside',
    book: 'J to L is made one-fourth waist plus ½in. for seams.',
    reading:
      'Along the waist line from J, toward the side: the topside\'s share of the waist, with its two ¼in seams. The side seam passes through it, at its hollow. FC plain top\'s 10, CPG Diagram 1\'s 7 with the same ½in.',
    resolve: (c) => right(c.p('J'), c.m.waist / 4 + 0.5),
  },
  {
    id: '1',
    part: 'topside',
    book: 'E to 1 is made half of E F, plus ¼in.,',
    reading:
      'On the bisector of the right angle at E, between the fly line up to K and the seat line out to F, at half E→F plus ¼in. Diagram 4 draws the diagonal from E. A point ON the front edge: "complete front" runs through it. FC plain top\'s X, word for word; Lesson 5\'s "9¾ to F is half of 9¾, 13, plus ¼in."',
    resolve: (c) => alongBisector(c.p('E'), c.p('K'), c.p('F'), dist(c.p('E'), c.p('F')) / 2 + 0.25),
  },
  {
    id: 'front',
    part: 'topside',
    book: 'and complete front by commencing at one-third of scale above E.',
    reading:
      'Up the fly line ⅓ scale (⅙ seat) from E: where the front leaves the fly line, curving down through 1 to F. Above it the front is the fly line itself, up to K. Not lettered; Lesson 5 numbers it 6½, "Complete from 6½ on fly line to 13 through point F". FC plain top\'s 9.',
    resolve: (c) => up(c.p('E'), c.d.scale / 3),
  },
  {
    id: 'D',
    part: 'topside',
    book: 'D is the knee, fixed at half leg measure less 2 inches from B.',
    reading: 'Down the centre line from B. Diagram 2 says the same from the other end, "HALF LEG LENGTH PLUS 2" up from A, and the class criticism repeats it (p. 4).',
    resolve: (c) => down(c.p('B'), c.m.leg / 2 - 2),
  },
  {
    id: 'G',
    part: 'topside',
    book: 'Square out at each side of D, and mark off on each side one-fourth of knee measure, 4½ inches.',
    reading: 'Left from D, the leg-seam side (Diagram 3 letters G there). The pivot the underside\'s fork is swept about.',
    resolve: (c) => left(c.p('D'), c.m.knee / 4),
  },
  {
    id: 'O',
    part: 'topside',
    book: 'Square out at each side of D, and mark off on each side one-fourth of knee measure, 4½ inches.',
    reading: 'Right from D, the side-seam side (Diagram 4 letters O, "ONE FOURTH KNEE"). G→O is half the knee, net: the underside carries the seams. The pivot the underside\'s side-seam height is swept about.',
    resolve: (c) => right(c.p('D'), c.m.knee / 4),
  },
  {
    id: 'H',
    part: 'topside',
    book: 'A to H is ¼in. less than one-fourth of bottom, 4 inches.',
    reading:
      'Left from A along the bottom line, the leg-seam side. A quarter less ¼in, where the knee takes the full quarter: so the topside is ¼in under half the bottom, and the underside\'s 1½in at V makes it up.',
    resolve: (c) => left(c.p('A'), c.m.bottom / 4 - 0.25),
  },
  {
    id: 'P',
    part: 'topside',
    book: 'A to P is one-fourth of bottom measure, 4¼ inches.',
    reading: 'Right from A along the bottom line, the side-seam side. The bottom of both side seams.',
    resolve: (c) => right(c.p('A'), c.m.bottom / 4),
  },
  {
    id: 'Q',
    part: 'topside',
    book: 'Hollow the bottom 1 inch at Q, which point is about 1 inch nearer the sideseam than A.',
    reading:
      'An inch up from the bottom line and an inch toward the side seam from A: the top of the topside\'s hollowed bottom. Diagram 5 draws the hollow peaking there. Lesson 5: "Hollow bottom 1 inch." CPG Diagram 1\'s A rises the same inch, at the leg centre.',
    resolve: (c) => at(c.p('A').x + 1, c.p('A').y + 1),
  },
  {
    id: 'R',
    part: 'topside',
    book: 'F to R is from ¾in. to 1 inch, and commence about one-third scale up from E, and mark to R and down towards G.',
    reading:
      'In from F along the seat line by ¾in, the low end of the book\'s range (`DRESS`): the dress, "cut from the right topside only". Lesson 5: "coming in ¾in. to 1 inch from 13". Marked, not cut: the fork stays F, since T is swept from F.',
    resolve: (c) => right(c.p('F'), DRESS),
  },
  {
    id: '7',
    part: 'topside',
    book: 'Measure from point 1 to 2, which is 9 inches in this case,',
    reading:
      'The front end of the topside\'s seat measure, on the fly line ¹⁄₁₂ seat above the seat line. The height is Lesson 5\'s — "Point A is about one-twelfth of seat above M", M there being the fly line on the seat line — taken as read. The text calls this end "1", which is already the fork point; Diagram 7 letters it 7, and that letter is used. Diagram 7 draws the tape 3.4–3.9in up, with both ends on the fly line and the side line; measured between those two lines the topside is ¼ seat, the page\'s "9 inches in this case" exactly.',
    resolve: (c) => at(c.p('E').x, c.p('E').y + c.m.seat / 12),
  },
  {
    id: '2',
    part: 'topside',
    book: 'Measure from point 1 to 2, which is 9 inches in this case,',
    reading:
      'The side end of the same tape, on the side line at the same height. 7→2 is ¼ seat. The drafted edges at that height stand a little inside the two lines (the front is curving off the fly line, the hip just past N); `draft:table`\'s open list says by how much.',
    resolve: (c) => at(c.p('N').x, c.p('7').y),
  },

  // -- The underside, Diagram 7 ------------------------------------------------
  //
  // "The topsides are used as a basis for drafting the undersides." Every point below
  // is measured off a topside point or swept about one.

  {
    id: 'T',
    part: 'underside',
    book: 'First of all we will direct our attention to the leg-seam, and mark back from F to T, 1½in., having previously swept from F to T by making a pivot of point G at the knee. E to T is invariably one-eighth of the seat measure.',
    reading:
      'Arc about G through F, 1½in along it, swinging out away from the topside. The underside\'s fork. Read 1½, not 1¼, at 600 dpi (README); and it closes: E→F 3 + 1½ = 4½ = ⅛ seat at the worked 36in, E→T 4.49 measured straight. At other seats the two rules part (E→F is ¹⁄₁₂ seat), and Lesson 5 offers both — "sweep out from fork-point 1½in., or, if preferred, the distance from M to N may be made one-eighth of the seat". The sweep, stated first in both lessons, is drafted.',
    resolve: (c) => sweep(c.p('G'), c.p('F'), 1.5, 1),
  },
  {
    id: 'U',
    part: 'underside',
    book: 'G to U is 1 inch, and H to V is 1½in. These quantities are necessary in order to make up the required size of the knee and bottom, with 1 inch for the seams.',
    reading: 'Left from G, an inch outside the topside\'s knee: all four ¼in seams of the knee girth on the underside. U→O is half the knee plus 1.',
    resolve: (c) => left(c.p('G'), 1),
  },
  {
    id: 'V',
    part: 'underside',
    book: 'G to U is 1 inch, and H to V is 1½in.',
    reading:
      'Left from H by 1½in. With H a quarter less ¼, the bottom closes: topside 8¼, underside 9¾, together 18 = 17 + four ¼in seams. Diagram 7 prints "1½"" beside H–V.',
    resolve: (c) => left(c.p('H'), 1.5),
  },
  {
    id: 'hemU',
    part: 'underside',
    book: 'The bottom may now be completed by adding ½in. of round below point A.',
    reading: 'Half an inch below A on the centre line: the low point of the underside\'s rounded bottom. Not lettered.',
    resolve: (c) => down(c.p('A'), 0.5),
  },
  {
    id: 'W',
    part: 'underside',
    book: 'Measure up on the fly-line from E to W, one-fourth of the seat.',
    reading:
      'Up the fly line from E by ¼ seat: the seat angle. Lesson 3\'s "proportionate quantity"; p. 6 offers ⅙ seat + 1½ to 2in for more ease, which is what Lesson 5 drafts (8½ at its 39 seat). FC plain top\'s 22 plays the same part.',
    resolve: (c) => up(c.p('E'), c.m.seat / 4),
  },
  {
    id: 'seatOff',
    part: 'underside',
    book: 'Draw a line from F through W to X, and curve out to T.',
    reading:
      'On the F–W line, `seatLeavesLine` above the seat line: where the seat seam leaves the line and curves out to T. Read off Diagram 7 (the figure says how). Above it the seam is the line itself.',
    resolve: (c) => onLineAtY(c.p('F'), c.p('W'), figureIn(VINCENT_POINT_FIGURES, 'seatLeavesLine', c.t)),
  },
  {
    id: '3',
    part: 'underside',
    book: 'and place this 9 on point 3, and measure across to 4, half-seat, plus 2 inches,',
    reading:
      'Where the topside\'s seat is applied: the seat-angle point W itself. Lesson 5 says so — "placing that quantity on the underside at 8½", 8½ being its seat-angle point — and is taken as read. Diagram 7 letters 3 a little below W, about 0.6in, on the seat seam.',
    resolve: (c) => ({ ...c.p('W') }),
  },
  {
    id: '4',
    part: 'underside',
    book: 'Measure from point 1 to 2, which is 9 inches in this case, and place this 9 on point 3, and measure across to 4, half-seat, plus 2 inches, that being 1 inch for the four seams, and 1 inch for allowance for ease, owing to the body expanding when sitting down.',
    reading:
      'The sharing rule: 7→2 and 3→4 together make half the seat plus 2, so 3→4 is that less 7→2 — 11in at the worked measures, which Diagram 7 draws 11.05. **The direction is the plate\'s**: square to the seat seam, toward the side, as Diagram 7 draws 3→4 and 5→6 and Diagram 16 draws its C→D, each within a few degrees. The page says only "across". Guessed, and listed.',
    resolve: (c) => acrossToSide(c, c.p('3'), c.m.seat / 2 + 2 - dist(c.p('7'), c.p('2'))),
  },
  {
    id: '5',
    part: 'underside',
    book: 'This quantity we place on seat-seam at point 5,',
    reading:
      'On the seat seam above the top line: where the topside\'s waist is applied. **Guessed**: the page never places 5. Put where the tape from it, squared off the seam, lands 6 level with L — so the waistline meets itself across the side seam, and the underside\'s waist point is sewn to the topside\'s. Diagram 7 draws its tape from 5 meeting the underside side seam about there, 9.5–9.9in above the seat line against J\'s 10; it draws 5 itself about ½in higher up the seam than this puts it.',
    resolve: (c) => {
      // 6 = 5 + d·n, n squared off the seam toward the side; 5 on the F–W line.
      const d = c.m.waist / 2 + 1 - dist(c.p('J'), c.p('L'));
      const n = normalTo(c.p('F'), c.p('W'), c.p('W'), c.p('N'));
      return onLineAtY(c.p('F'), c.p('W'), c.p('L').y - d * n.y);
    },
  },
  {
    id: '6',
    part: 'underside',
    book: 'We now direct our attention to the waist, and measure from J to L, the width of top sides. This quantity we place on seat-seam at point 5, and measure to 6, the half-waist, plus 1 inch for the four seams.',
    reading:
      'The sharing rule for the waist: J→L and 5→6 make half the waist plus 1, so 5→6 is ¼ waist + ½ — 8½in. Squared off the seat seam toward the side, as 3→4 (guessed the same way). The underside\'s waist on its side seam. No fish: the waist is not "small in proportion" at 32/36; the page\'s example of one is 30/36.',
    resolve: (c) => acrossToSide(c, c.p('5'), c.m.waist / 2 + 1 - dist(c.p('J'), c.p('L'))),
  },
  {
    id: 'sideTop',
    part: 'underside',
    book: 'We have now to fix the height of the sideseam. This is obtained by making a pivot of point O at knee, and sweeping from M, to where we registered size of waist.',
    reading:
      'The underside\'s side-seam corner: on the arc about O through M, so it stands as far from the knee as the topside\'s corner does. Lesson 5 says it plainly — "making a pivot of knee and sweeping out from the top of topsides, thus fixing the height of the sideseam of the undersides". Where along the arc is **guessed**: on the line from 6 parallel to L→M, so the underside\'s stub above its waist is the topside\'s, the two being sewn to each other. Diagram 7 draws the underside\'s plumb above 6 instead; the two placings differ by ½in at the corner.',
    resolve: (c) => {
      // Up from 6 along L→M until the arc about O through M: |6 + t·u − O| = |M − O|.
      const o = c.p('O');
      const six = c.p('6');
      const l = c.p('L');
      const m = c.p('M');
      const len = dist(l, m);
      const u = { x: (m.x - l.x) / len, y: (m.y - l.y) / len };
      const r2 = dist(o, m) ** 2;
      const w = { x: six.x - o.x, y: six.y - o.y };
      const bb = w.x * u.x + w.y * u.y;
      const t = -bb + Math.sqrt(bb * bb - (w.x * w.x + w.y * w.y - r2));
      return at(six.x + u.x * t, six.y + u.y * t);
    },
  },
  {
    id: 'sideMeet',
    part: 'underside',
    book: 'The side-seam is now completed by marking through points 6 and 4, and meeting sideseam of topsides half-way between seat-line and the knee.',
    reading:
      'On the topside\'s side seam, half-way down from the seat line to the knee line. N→O is ruled ("practically straight"), so the point is on that line. Below it the two side seams are one. Not lettered. Diagram 7 draws the merge higher, about 4½in below the seat line, but tangentially, so where it "meets" is soft on the plate.',
    resolve: (c) => onLineAtY(c.p('N'), c.p('O'), (c.p('B').y + c.p('D').y) / 2),
  },
  {
    id: 'X',
    part: 'underside',
    book: 'In order to get height of seat-piece, place square on seat-seam with an arm resting on top of sideseam, and rule line along this arm from X to top of sideseam.',
    reading:
      'The foot of the square from the side-seam corner onto the seat seam (the F–W line extended): the square\'s one arm on the seam, the other through the top of the side seam. Diagram 7 draws the line X–Y dashed to the corner.',
    resolve: (c) => {
      const f = c.p('F');
      const u = seatLineUp(c);
      const s = c.p('sideTop');
      const t = (s.x - f.x) * u.x + (s.y - f.y) * u.y;
      return at(f.x + u.x * t, f.y + u.y * t);
    },
  },
  {
    id: 'Y',
    part: 'underside',
    book: 'X to Y is 2 inches,',
    reading: 'Two inches from X along the squared line toward the side-seam corner. A construction point: it places Z.',
    resolve: (c) => acrossToSide(c, c.p('X'), 2),
  },
  {
    id: 'Z',
    part: 'underside',
    book: 'and square up to Z, 1½in., and shape as I have illustrated.',
    reading:
      'Up 1½in from Y, square to X–Y, so parallel to the seat seam. The peak of the top edge — a fishtail, as on CPG Diagram 1, whose 26 and 27 are reached by the same two moves (1½ and 1½ there).',
    resolve: (c) => upSeatLine(c, c.p('Y'), 1.5),
  },
  {
    id: 'seamTop',
    part: 'underside',
    book: 'and shape as I have illustrated.',
    reading:
      'The top of the seat seam, `seamTopAboveX` up the seam from X, where the edge from Z comes back to it. **Guessed** from Diagram 7, which runs the seam 0.55in past X. Not lettered.',
    resolve: (c) => upSeatLine(c, c.p('X'), figureIn(VINCENT_POINT_FIGURES, 'seamTopAboveX', c.t)),
  },
];

export type VincentPoints = GenericDraftPoints<VincentPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftVincentTrousers(m: Measures, t?: SeamTuning): { points: VincentPoints; d: Derived } {
  const d = derive(m);
  const points = resolvePoints(VINCENT_POINTS, m, d, 'draftVincentTrousers', t);
  return { points, d };
}
