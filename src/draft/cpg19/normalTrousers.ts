/**
 * The 19th edition's Normal Trousers — Plain Tops & Bottoms — as a reviewable table
 * of points. Book pp. 13–14, Diagram 1.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * Each entry carries:
 *
 *   `book`    — the instruction, verbatim. Never edit this; it is the source.
 *   `reading` — how that instruction was interpreted. Edit this when it is
 *               wrong, and change `resolve` to match.
 *   `resolve` — the construction.
 *
 * `npm run draft:table -- cpg19-normal-trousers` prints id / book / reading /
 * computed coordinate for the book's own worked example.
 *
 * ---------------------------------------------------------------------------
 * THE 17TH EDITION'S DIAGRAM 1 IS A DIFFERENT DRAFT
 * ---------------------------------------------------------------------------
 * `src/draft/cpg/normalTrousers.ts` is the same book fifteen-odd points earlier in
 * its life: same numbering, same constructions, and five figures moved. This table
 * must be corrected against **its own page** and never against that one — the two
 * editions vote on what a word means, never on a figure. What moved is listed in
 * `docs/sources/cpg19/README.md`; the short version is 5, 6, 21, the P.T.U.
 * reduction and a leg three inches narrower at the knee.
 *
 * Two of this edition's sentences state what the 17th leaves to the trade, and both
 * are the reason this draft is worth having: **A** names where the fork curve leaves
 * the fly line, and **`Hollow ¾in., 10-AX`** gives the topside hem its rise. In the
 * 17th's table both are `guessed`.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, because the book says things like "2½ins. up from the
 * top". O is the origin, on the **fork line** — the horizontal through 9, O, 4, 5.
 * The seat line is the parallel through 3 and 6, one-sixth of scale above it.
 */

import type { Point } from '../../geom/types';
import { derive, SEAM_ALLOWANCE } from '../measures';
import type { Derived, Measures } from '../measures';
import { at, along, dist, down, halfway, left, normalTo, onHorizontal, onLineAtY, rayMeetsLine, right, sweep, up } from '../bookGeometry';
import { fishDartDirection } from '../cpg/fishtailBack';
import { resolvePoints } from '../engine';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type Cpg19NormalPointId =
  | 'O' | '1' | '2' | '3' | 'A' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | 'D' | 'AX' | 'BX'
  | '16' | '17' | '18' | '19' | '20' | '21' | '22' | '23' | '24' | '25'
  | '26' | '27' | '28' | '29' | '30';

export type DraftCtx = GenericDraftCtx<Cpg19NormalPointId, Measures, Derived>;
export type PointDef = GenericPointDef<Cpg19NormalPointId, Measures, Derived>;

/** The book's own worked example, kept as this draft's regression fixture. */
export const CPG19_NORMAL_EXAMPLE_MEASURES: Measures = {
  waist: 32,
  seat: 38,
  sideseam: 44,
  leg: 31,
  knee: 20,
  bottom: 16.5,
};

/**
 * Unit direction the dart runs in — `cpg/fishtailBack.ts#fishDartDirection`, square
 * to the 22-25 line and pointed into the piece by the landmark at 6.
 *
 * Shared with the 17th edition's two fishtail drafts on purpose: the fishtail back is
 * a construction of the trade that both editions draw the same way on the same
 * numerals, and every figure that feeds it is still this page's own.
 */
function dartDirection(c: DraftCtx): Point {
  return fishDartDirection(c);
}

/**
 * How far the underside waist run dives below the 22–25 line at 28.
 *
 * A judgement, and this edition's text says no more about it than the 17th's: the
 * engraving sweeps the run under that line about where 28 falls and gives no figure.
 * Confirmed by the tailor on the 17th's draft that the whole feature is cosmetic.
 */
const WAIST_HOLLOW = 0.25;

// -- the draft ----------------------------------------------------------------

export const CPG19_NORMAL_POINTS: readonly PointDef[] = [
  {
    id: 'O',
    part: 'topside',
    book: '(the origin)',
    reading: 'The origin, on the fork line. Every other point hangs off it.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'topside',
    book: '1 from O equals the bodyrise 13ins.',
    reading: 'Vertically up from O by the bodyrise (sideseam − leg). This is the top line of the trousers.',
    resolve: (c) => up(c.p('O'), c.d.bodyrise),
  },
  {
    id: '2',
    part: 'topside',
    book: '2 from 1 equals 2ins.',
    reading: 'Down 2in from 1. The waist is measured on this line, but 1–8 is the finished top edge.',
    resolve: (c) => down(c.p('1'), 2),
  },
  {
    id: '3',
    part: 'topside',
    book: '3 from O equals one-sixth scale.',
    reading: 'Up from O by scale/6. Gives the seat line, the horizontal through 3 and 6.',
    resolve: (c) => up(c.p('O'), c.d.scale / 6),
  },
  {
    id: 'A',
    part: 'topside',
    book: 'A from O, 5¼ins.',
    reading:
      'Up 5¼in from O, on the fly line. **Where the fork curve leaves the straight front edge**: the engraving draws 1–2–A dead straight and turns out of it at A, so A is a tangent point and not a landmark the seam merely passes. It sits 2 1/12in above the seat line at 3, which is why the curve is still bending as it crosses 3. The 17th edition marks this point on its plate and does not name it, so its draft has to guess where the straight stretch begins; here it is stated.',
    resolve: (c) => up(c.p('O'), 5.25),
  },
  {
    id: '4',
    part: 'topside',
    book: '4 from O equals one-sixth scale.',
    reading: 'Right from O by scale/6. The leg centre line runs down from here through 11 to 10.',
    resolve: (c) => right(c.p('O'), c.d.scale / 6),
  },
  {
    id: '5',
    part: 'topside',
    book: '5 from O equals one-fourth seat.',
    reading:
      'Right from O along the fork line. Sets the topside side-seam position. **The 17th edition adds ½in here and this edition does not** — the whole topside is that much narrower at the fork.',
    resolve: (c) => right(c.p('O'), c.m.seat / 4),
  },
  {
    id: '6',
    part: 'topside',
    book: '6 from 3 equals O to 5 less ¼in.',
    reading:
      'Right from 3 by the distance O→5, less ¼in — so 6 sits a quarter-inch inside 5 rather than directly above it, and the topside side seam leans in from the fork line to the seat line. The 17th edition takes O→5 flat, and squares 6 above 5.',
    resolve: (c) => right(c.p('3'), dist(c.p('O'), c.p('5')) - 0.25),
  },
  {
    id: '7',
    part: 'topside',
    book: '7 from 2 equals one-fourth waist plus ½in.',
    reading: 'Right from 2 along the waist construction line. 2→7 is the topside waist.',
    resolve: (c) => right(c.p('2'), c.m.waist / 4 + 0.5),
  },
  {
    id: '8',
    part: 'topside',
    book: '8 from 1 equals 2 to 7 plus ¼in.',
    reading:
      'Right from 1 by the topside waist plus ¼in. 1–8 is the finished top edge; the ¼in is the extra girth 2in above the waist.',
    resolve: (c) => right(c.p('1'), dist(c.p('2'), c.p('7')) + 0.25),
  },
  {
    id: '9',
    part: 'topside',
    book: '9 from O equals one-sixth scale.',
    reading: 'Left from O along the fork line. The topside fork extension.',
    resolve: (c) => left(c.p('O'), c.d.scale / 6),
  },
  {
    id: '10',
    part: 'topside',
    book: '10 from 4 equals leg length plus a seam.',
    reading: `Straight down from 4 by the inside leg plus ${SEAM_ALLOWANCE}in of seam. The bottom line.`,
    resolve: (c) => down(c.p('4'), c.m.leg + SEAM_ALLOWANCE),
  },
  {
    id: '11',
    part: 'topside',
    book: '11 is half 4 to 10 less 2ins. from 4.',
    reading: 'Down from 4 by half the distance 4→10, less 2in. The knee line.',
    resolve: (c) => down(c.p('4'), dist(c.p('4'), c.p('10')) / 2 - 2),
  },
  {
    id: '12',
    part: 'topside',
    book: 'Square out from 10 and 11. 12 and 13 from 10 are each one-fourth of bottom width.',
    reading:
      'Left from 10 by a quarter of the bottom width, along the bottom line the cue squares out from 10. The cue is the direction for all four of 12, 13, 14 and 15 — it is carried here because this is the first record after it in the printed text.',
    resolve: (c) => left(c.p('10'), c.m.bottom / 4),
  },
  {
    id: '13',
    part: 'topside',
    book: '12 and 13 from 10 are each one-fourth of bottom width.',
    reading: 'Right from 10 by a quarter of the bottom width.',
    resolve: (c) => right(c.p('10'), c.m.bottom / 4),
  },
  {
    id: '14',
    part: 'topside',
    book: '14 and 15 from 11 are each one-fourth of the knee width.',
    reading: 'Left from 11 by a quarter of the knee width (squared out from 11).',
    resolve: (c) => left(c.p('11'), c.m.knee / 4),
  },
  {
    id: '15',
    part: 'topside',
    book: '14 and 15 from 11 are each one-fourth of the knee width.',
    reading: 'Right from 11 by a quarter of the knee width.',
    resolve: (c) => right(c.p('11'), c.m.knee / 4),
  },
  {
    id: 'D',
    part: 'topside',
    book: 'D from 9 equals ½in. for dress.',
    reading:
      'Right from 9 by ½in — horizontal only, no vertical shift. Narrows the topside at the fork to leave room. Drafted and labelled but not cut to: 9 stays the topside\'s fork, because 16 is swept from 9 and the device only matches the two inseams from there — `normalSeatSeam.ts#TOPSIDE_FORK` has the argument, and switching to the dress cut is that one constant.',
    resolve: (c) => right(c.p('9'), 0.5),
  },
  {
    id: 'AX',
    part: 'topside',
    book: 'Hollow ¾in., 10-AX.',
    reading:
      'Up ¾in from 10, on the leg centre line — the high point of the topside bottom, which runs 12 up to AX and down to 13. "Hollow" is the run being pulled up off the straight 12–13 line, and AX is where the pull is deepest. The 17th edition leaves this to its plate.',
    resolve: (c) => up(c.p('10'), 0.75),
  },
  {
    id: 'BX',
    part: 'underside',
    book: '(marked ½" ROUND on Diagram 1, under 10, and not in the text)',
    reading:
      'Down ½in from 10, on the leg centre line: the low point of the underside bottom and the counterpart to AX. The letters are this repo\'s — the drawing writes the figure and no name. Together the two make the **military hem**, topside shorter at the centre, underside longer, so the trouser sits over the shoe with minimal break.',
    resolve: (c) => down(c.p('10'), 0.5),
  },

  // -- Undersides -------------------------------------------------------------

  {
    id: '16',
    part: 'underside',
    book: 'Pivoting from 14, sweep from 9 to 16, 2½ins.',
    reading:
      'Arc centred on 14 through 9; 16 is 2½in along it, swinging away from the topside (counter-clockwise, so 16 lands left of 9). 16 comes out a little BELOW the fork line, which is correct — swinging a near-vertical radius sideways must drop the point, and the underside fork does sit below the topside\'s. The equal-radius device does not, on its own, make the two inseams equal: the underside\'s inseam walks from 17, an inch to the left of the pivot, so it comes out short by that much of the swing. Same construction, same open question, as the 17th edition\'s — §8 of the reading doc.',
    resolve: (c) => sweep(c.p('14'), c.p('9'), 2.5, 1),
  },
  {
    id: '17',
    part: 'underside',
    book: '17 from 14 and 18 from 12 are each 1in. for seams.',
    reading: 'Left from 14 by 1in. The underside is wider than the topside at the knee, on the inseam side.',
    resolve: (c) => left(c.p('14'), 1),
  },
  {
    id: '18',
    part: 'underside',
    book: '17 from 14 and 18 from 12 are each 1in. for seams.',
    reading: 'Left from 12 by 1in — the same widening carried to the bottom.',
    resolve: (c) => left(c.p('12'), 1),
  },
  {
    id: '19',
    part: 'underside',
    book: '19 is half O to 9.',
    reading: 'Midway between O and 9 on the fork line. A construction point.',
    resolve: (c) => halfway(c.p('O'), c.p('9')),
  },
  {
    id: '20',
    part: 'underside',
    book: '20 from O equals one-third scale plus 1in.',
    reading: 'Up from O by scale/3 + 1in, on the same vertical. The underside seat seam passes through here.',
    resolve: (c) => up(c.p('O'), c.d.scale / 3 + 1),
  },
  {
    id: '21',
    part: 'underside',
    book: 'Measure from 6 to 3 and apply from 20 and 21, half seat measure plus 2ins. for seams and ease.',
    reading:
      'The topside seat width (3→6) and the underside width (20→21) together make half the seat plus 2in. So 20→21 is that total less 3→6, measured straight from 20 to where it crosses the seat line. **The 17th edition allows 2½ins here**; this edition keeps half an inch less on the underside, on top of the quarter 6 already gives up.',
    resolve: (c) => {
      const total = c.m.seat / 2 + 2;
      const topsideShare = dist(c.p('3'), c.p('6'));
      return onHorizontal(c.p('20'), c.p('3').y, total - topsideShare);
    },
  },
  {
    id: '22',
    part: 'underside',
    book: '22 is 2½ins. up from the top.',
    reading:
      'On the line through 19 and 20, **extended** upwards, at 2½in above the 1–8 top line. The underside back seam is set out by that line rather than run up the vertical through O — which is what 19 is for.',
    resolve: (c) => onLineAtY(c.p('19'), c.p('20'), c.p('1').y + 2.5),
  },
  {
    id: '23',
    part: 'underside',
    book: 'Hollow ⅜in. at 23.',
    reading:
      'The 19–20 line extended crosses the **1–8 line extended**; 23 is ⅜in from that crossing, in along the waist. That ⅜in is the hollow: the seam is pulled in from its straight construction line at the waist.',
    resolve: (c) => {
      const crossing = onLineAtY(c.p('19'), c.p('20'), c.p('1').y);
      return right(crossing, 0.375);
    },
  },
  {
    id: '24',
    part: 'underside',
    book: 'Measure the waist from 2 to 7 and apply from 23 to 24, half waist plus 2ins.',
    reading:
      'Same sharing rule as the seat: topside waist (2→7) plus underside waist (23→24) make half the waist plus 2in. The tape is held at 23 — up on the 1–25 line at the back seam — and swung down until it meets **the 2–7 line**, so the underside waist slopes: high at the back seam, dropping to the side seam.',
    resolve: (c) => {
      const total = c.m.waist / 2 + 2;
      const topsideShare = dist(c.p('2'), c.p('7'));
      return onHorizontal(c.p('23'), c.p('2').y, total - topsideShare);
    },
  },
  {
    id: '25',
    part: 'underside',
    book: 'Shape out a ¼in. to 25.',
    reading:
      'On the **1–8 line extended**, a further ¼in out to the right than 24. "Shape out" is the ¼in of width; the line gives the height. So the underside\'s side-seam corner finishes level with the topside\'s at 8, and the two side seams start together.',
    resolve: (c) => at(c.p('24').x + 0.25, c.p('1').y),
  },
  {
    id: '26',
    part: 'underside',
    book: '26 from 2 equals 1½ins.',
    reading:
      '1½in from **22** along the 22–25 line. The page prints "from 2", and that is a misprint: 2 is on the fly line two inches below the top of the topside, while 26 is drawn on the fishtail between 22 and 27 — no point 1½in from 2 is anywhere near it. The 17th edition prints "26 from 22" for the same construction and the same drawing. The figure, 1½ins, is the text\'s and stands; only the numeral it is measured from comes off the diagram. A construction point: with 27 squared off it, the two set out the fishtail step at the top of the back.',
    resolve: (c) => along(c.p('22'), c.p('25'), 1.5),
  },
  {
    id: '27',
    part: 'underside',
    book: '26 from 2 equals 1½ins. shape up 1½ins. to 27 and complete top.',
    reading:
      '1½in from 26, **square to the 22–25 line** and away from the body of the piece. So 22, 26 and 27 make a right angle with 1½in legs: 26 out along the waist, 27 up off it. Both figures are the book\'s; what the text leaves out is that the first runs along the 22–25 line and the second is square to it. 27 is the peak of the fishtail, and the waist run falls away from it to 25.',
    resolve: (c) => {
      const n = normalTo(c.p('22'), c.p('25'), c.p('26'), c.p('6'), true);
      return { x: c.p('26').x + n.x * 1.5, y: c.p('26').y + n.y * 1.5 };
    },
  },
  {
    id: '28',
    part: 'underside',
    book: '28 from 25 equals 3½ins.',
    reading:
      '3½in from 25 **along the 22–25 line**, then hollowed into the piece. The waist run does not go straight from 27 to 25: it sweeps, diving under the 22–25 line about here before rising to 25, and 28 is the low point of that dive. The dart hangs from it. Because 28 is the extreme of a dive measured off the 22–25 line, the run travels **parallel to that line** as it passes through.',
    resolve: (c) => {
      const onWaist = along(c.p('25'), c.p('22'), 3.5);
      const n = normalTo(c.p('22'), c.p('25'), onWaist, c.p('6'));
      return { x: onWaist.x + n.x * WAIST_HOLLOW, y: onWaist.y + n.y * WAIST_HOLLOW };
    },
  },
  {
    id: '29',
    part: 'underside',
    book: 'Shape ½in. for dart at 29, dart is 4½ins. long and cut out.',
    reading:
      'Where the dart crosses the **underside waistline, the 23–24 line**. The dart runs square to the 22–25 line rather than straight down the pattern, so it leans with the waist rather than across it.',
    resolve: (c) => rayMeetsLine(c.p('28'), dartDirection(c), c.p('23'), c.p('24')),
  },
  {
    id: '30',
    part: 'underside',
    book: 'Shape ½in. for dart at 29, dart is 4½ins. long and cut out.',
    reading:
      'The lower point of the dart, **4½in from 28** — the dart is double-ended, so "4½ins. long" is the whole thing tip to tip, not the part below the waistline. 29 falls between the two, a little above centre.',
    resolve: (c) => {
      const dir = dartDirection(c);
      return at(c.p('28').x + dir.x * 4.5, c.p('28').y + dir.y * 4.5);
    },
  },

  // The page closes with an option this draft does not implement: "If permanent
  // turn-ups, reduce leg length 1½ins. and add 4½ins. for P.T.U." The 17th edition
  // prints ½in for that reduction and this one prints 1½ins, which is the largest
  // single change between the two texts and is on the tailor's list. The 4½ins is
  // the same in both editions and in Diagrams 2 and 3, so the turn-up total is a
  // figure of the system rather than of one draft.
];

/** Half an inch of dart, taken out of the waist run at 29. */
export const DART_WIDTH = 0.5;

export type Cpg19NormalPoints = GenericDraftPoints<Cpg19NormalPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftCpg19NormalTrousers(m: Measures): { points: Cpg19NormalPoints; d: Derived } {
  const d = derive(m);
  const points = resolvePoints(CPG19_NORMAL_POINTS, m, d, 'draftCpg19NormalTrousers');
  return { points, d };
}
