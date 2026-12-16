/**
 * The Normal Trousers draft, as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * The book gives each point as a distance from an existing point and leaves
 * the *direction* to a diagram. This file writes those directions down. Each
 * entry carries:
 *
 *   `book`    — the instruction, verbatim. Never edit this; it is the source.
 *   `reading` — how that instruction was interpreted. Edit this when it is
 *               wrong, and change `resolve` to match.
 *   `resolve` — the construction.
 *
 * `npm run draft:table` prints id / book / reading / computed coordinate for
 * the book's own worked example, so a misreading shows up as a number that
 * disagrees with Diagram 1 rather than as a shape that looks vaguely wrong.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, because the book says things like "2½ins. up
 * from the top" and code that reads the same way is code you can check against
 * the book. The editor's world space is y-down, so `pieces.ts` flips once, at
 * the boundary. Nothing in this file needs to think about that.
 *
 * O is the origin, on the **fork line** — the horizontal through 9, O, 4, 5.
 * The seat line is the parallel through 3 and 6, one-sixth of scale above it.
 */

import type { Point } from '../../geom/types';
import { derive, SEAM_ALLOWANCE } from '../measures';
import type { Derived, Measures } from '../measures';
import { at, along, dist, down, halfway, left, normalTo, onHorizontal, onLineAtY, rayMeetsLine, right, up } from '../bookGeometry';
import { fishDartDirection } from './fishtailBack';
import { resolvePoints } from '../engine';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type NormalTrouserPointId =
  | 'O' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | 'D' | 'A' | 'B'
  | '16' | '17' | '18' | '19' | '20' | '21' | '22' | '23' | '24' | '25'
  | '26' | '27' | '28' | '29' | '30';

export type DraftCtx = GenericDraftCtx<NormalTrouserPointId, Measures, Derived>;
export type PointDef = GenericPointDef<NormalTrouserPointId, Measures, Derived>;

/**
 * Unit direction the dart runs in — `fishtailBack.ts#fishDartDirection`, square
 * to the 22-25 line and pointed into the piece by the landmark at 6. The full
 * argument (and the two lines easy to conflate) lives with the construction.
 */
function dartDirection(c: DraftCtx): Point {
  return fishDartDirection(c);
}

/**
 * How far the underside waist run dives below the 22–25 line at 28.
 *
 * A judgement, not a figure from the book: the diagram shows the run sweeping
 * under that line about where 28 falls, but does not say by how much. Setting
 * it to zero puts 28 back on the line and straightens the run.
 *
 * Confirmed by the tailor that this whole feature is **cosmetic** — "the
 * fishtail back curve is cosmetic, you can extend the straight line further into
 * the topside and make the curve a little more dramatic, not too much though" —
 * which is what let the waistline blend spend its entire 10.6° here rather than
 * on any measured edge. It is spent on the *shape* of the run, though, not on
 * this figure: the number below is unchanged, and the blend moved where along
 * the run the shape sits. See `waistline.ts`.
 */
const WAIST_HOLLOW = 0.25;

// -- the draft ----------------------------------------------------------------

/**
 * Where 16 stands, from O: the tailor's placement, measured on this draft's plate
 * in the viewer — "just move 16 to be at -5 3/8, 1/2" (the viewer's inches, y down,
 * so ½in BELOW the fork line). The book's sweep off 14 puts 16 at (-5⅝, -5/16) on
 * the book's measures, and the seam out of it comes out a beak. A read figure, the
 * tailor's own, fixed in inches from O so it does not scale with the measures, and
 * NOT on the sweep's arc — 14 to 16 is 13.42in against 14 to 9's 13.64 — so the
 * length-matching device is overridden here and `test/draft/inseams.test.ts` skips
 * the two tests that pin it. 16's `book:` field keeps the sweep's sentence.
 */
const FORK_FROM_O = { x: -5.375, y: -0.5 };

export const NORMAL_TROUSER_POINTS: readonly PointDef[] = [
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
    id: '4',
    part: 'topside',
    book: '4 from O equals one-sixth scale.',
    reading: 'Right from O by scale/6. The leg centre line runs down from here through 11 to 10.',
    resolve: (c) => right(c.p('O'), c.d.scale / 6),
  },
  {
    id: '5',
    part: 'topside',
    book: '5 from O equals one-fourth seat plus ½in.',
    reading: 'Right from O along the fork line. Sets the topside side-seam position.',
    resolve: (c) => right(c.p('O'), c.m.seat / 4 + 0.5),
  },
  {
    id: '6',
    part: 'topside',
    book: '6 from 3 equals O to 5.',
    reading: 'Right from 3 by the distance O→5, so 6 sits directly above 5 on the seat line.',
    resolve: (c) => right(c.p('3'), dist(c.p('O'), c.p('5'))),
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
      'Right from 9 by ½in — horizontal only, no vertical shift. Narrows the topside at the fork to leave room; the topside fork seam ends at D, not 9. 9 stays a construction point and is what 16 is swept from.',
    resolve: (c) => right(c.p('9'), 0.5),
  },
  {
    id: 'A',
    part: 'topside',
    book: '(marked A on Diagram 1, not in the text)',
    reading: 'Up 1in from 10, on the leg centre line. The high point of the curved topside bottom.',
    resolve: (c) => up(c.p('10'), 1),
  },
  {
    id: 'B',
    part: 'underside',
    book: '(marked B on Diagram 1 — barely legible — and not in the text)',
    reading:
      'Down ½in from 10, on the leg centre line: the low point of the curved underside bottom, and the counterpart to A. Together they slant the hem — topside shorter at the centre, underside longer — which is the **military hem**, cut so the trouser sits over the shoe with minimal break.',
    resolve: (c) => down(c.p('10'), 0.5),
  },

  // -- Undersides -------------------------------------------------------------

  {
    id: '16',
    part: 'underside',
    book: 'Pivoting from 14, sweep from 9 to 16, 2½ins.',
    reading:
      '**Placed by the tailor, not swept.** The book: an arc centred on 14 through 9, 16 2½in along it, swinging away from the topside — which lands 16 a little below the fork line and left of 9. On this draft 16 is instead the tailor\'s placement on the plate, 5⅜in left of O and ½in below the fork line (`FORK_FROM_O`): fixed inches from O, so it does not move with the measures, and off the sweep\'s arc (14 to 16 is 13.42in against 14 to 9\'s 13.64 on the book\'s measures). **The sweep does not, on its own, make the two inseams equal** either: the tailor confirms they must come out equal in this system, but the underside\'s inseam walks from 17, an inch to the left of the pivot, and |17→16| is that much shorter than the radius. What the 1in at 17 is, the tailor has settled: **width** — all four ¼in seams drafted onto the underside, the side seam in this system sitting a seam off the true half — and the leg amounts agree to a thousandth of an inch on every draft. That does not account for the gap; the open question is why a length-matching sweep is anchored at 14, a point the underside\'s seam never travels from. As placed, the underside comes out about ⅜in short (0.36, `test/draft/inseams.test.ts`). §8 of the reading doc has both halves.',
    resolve: (c) => down(right(c.p('O'), FORK_FROM_O.x), -FORK_FROM_O.y),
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
    book: 'Measure from 6 to 3 and apply from 20 and 21, half seat measure plus 2½ins. for seams and ease.',
    reading:
      'The topside seat width (3→6) and the underside width (20→21) together make half the seat plus 2½in. So 20→21 is that total less 3→6, measured straight from 20 to where it crosses the seat line.',
    resolve: (c) => {
      const total = c.m.seat / 2 + 2.5;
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
      'The 19–20 line extended crosses the **1–8 line extended**; 23 is ⅜in from that crossing, in along the waist. That ⅜in is the hollow: the seam is pulled in from its straight construction line at the waist. Note the same line is elsewhere called "the 1–25 line" after its far end, but 1 and 8 are what define it — so despite appearances there is nothing circular about 23 using it before 25 exists.',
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
    book: '26 from 22 equals 1½ins.',
    reading:
      '1½in from 22 **along the 22–25 line** — the book\'s own figure. A construction point: with 27 squared off it, the two set out the fishtail step at the top of the back.',
    resolve: (c) => along(c.p('22'), c.p('25'), 1.5),
  },
  {
    id: '27',
    part: 'underside',
    book: '26 from 22 equals 1½ins. shape up 1½ins. and complete waist run.',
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
      '3½in from 25 **along the 22–25 line**, then hollowed into the piece. The waist run does not go straight from 27 to 25: it sweeps, diving under the 22–25 line about here before rising to 25, and 28 is the low point of that dive. The dart hangs from it. Because 28 is the extreme of a dive measured off the 22–25 line, the run travels **parallel to that line** as it passes through — a curve at its own extreme runs parallel to whatever it is the extreme of. Pinned to the 27–25 chord instead (27 stands 1½in above the line, so the two are 10.4° apart), the waistline blend cannot be satisfied.',
    resolve: (c) => {
      const onWaist = along(c.p('25'), c.p('22'), 3.5);
      const n = normalTo(c.p('22'), c.p('25'), onWaist, c.p('6'));
      return { x: onWaist.x + n.x * WAIST_HOLLOW, y: onWaist.y + n.y * WAIST_HOLLOW };
    },
  },
  {
    id: '29',
    part: 'underside',
    book: 'Shape ½in. from dart at 29, dart is 4½ins. long and cut out.',
    reading:
      'Where the dart crosses the **underside waistline, the 23–24 line**. The dart runs square to the 22–25 line rather than straight down the pattern, so it leans with the waist rather than across it.',
    // The 23-24 line slopes (23 is up on the 1-25 line, 24 down on the 2-7
    // line), so this is a ray-against-line intersection, not a drop to a
    // horizontal.
    resolve: (c) => rayMeetsLine(c.p('28'), dartDirection(c), c.p('23'), c.p('24')),
  },
  {
    id: '30',
    part: 'underside',
    book: 'Shape ½in. from dart at 29, dart is 4½ins. long and cut out.',
    reading:
      'The lower point of the dart, **4½in from 28** — the dart is double-ended, so "4½ins. long" is the whole thing tip to tip, not the part below the waistline. 29 falls between the two, a little above centre. Measured from 29 instead, the 4½in makes the dart 6 7/16in overall.',
    resolve: (c) => {
      const dir = dartDirection(c);
      return at(c.p('28').x + dir.x * 4.5, c.p('28').y + dir.y * 4.5);
    },
  },

  // Diagram 1's text closes with one more sentence, an option this draft does not
  // implement: "If permanent turn-ups, reduce leg length ½in. and add 4½ins. for
  // P.T.U." (book p. 14). Recorded verbatim because it is evidence beyond this
  // draft: the 4½in agrees with Diagram 3's turn-up total, which makes that a
  // figure of the system rather than of one draft — and Diagram 3, drafted as a
  // turn-up trouser from the start, takes no ½in reduction ("7 from 6 equals the
  // leg length plus ½in."). How the reduction combines with the "plus a seam"
  // at 10 is not settled here.
];

/** Half an inch of dart, taken out of the waist run at 29. */
export const DART_WIDTH = 0.5;

export type NormalTrouserPoints = GenericDraftPoints<NormalTrouserPointId>;

/**
 * Resolve every point, in book order. See `engine.ts#resolvePoints`. `table` is this
 * one unless an edition builds its own off it (`cpg18/`).
 */
export function draftNormalTrousers(m: Measures, table: readonly PointDef[] = NORMAL_TROUSER_POINTS): { points: NormalTrouserPoints; d: Derived } {
  const d = derive(m);
  const points = resolvePoints(table, m, d, 'draftNormalTrousers');
  return { points, d };
}
