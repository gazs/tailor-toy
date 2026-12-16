/**
 * The 19th edition's Corpulent Trousers — Plain Tops, P.T.U. (Diagram 2), as a
 * reviewable table of points. Book pp. 14–16.
 *
 * The scans are in `docs/sources/cpg19/diagram-2-corpulent/`, with the instructions
 * transcribed beside them — check a reading against those rather than against this
 * file's paraphrase of them.
 *
 * Same book, same system as `cpg19/normalTrousers.ts` — see that file's header for how
 * to read and correct this one; O is the origin on the fork line exactly as it is
 * there.
 *
 * **The 17th edition's Diagram 2 is a different draft** (`cpg/corpulentTrousers.ts`).
 * Six figures moved, and two of them change what is drawn rather than how much: this
 * edition names **A**, the point where the fork curve meets the front line, where the
 * 17th's draft has to construct that handover with one ball; and it names **D**, the
 * ¾in the topside comes back at the fork, where the 17th's plate marks an unnamed 1¾in
 * diagonal — an F this edition does not draw at all. The rest are figures: 6 gains a
 * quarter, 20 loses a half, 22 comes down half an inch, 13 takes one seam where the
 * 17th takes ½in, and the leg is an inch narrower at the knee and an inch and a half
 * at the bottom. The two editions never vote on each other's figures.
 *
 * ---------------------------------------------------------------------------
 * WHAT A CORPULENT DRAFT IS
 * ---------------------------------------------------------------------------
 * The waist is equal to or larger than the seat, so the figure is out of
 * proportion and the draft has to put the extra somewhere. Below the waist this
 * is Normal Trousers with different numbers. The whole of the difference is five
 * points at the top of the topside:
 *
 *   C  the fly line stops being vertical: C is one-sixth of the disproportion in
 *      FRONT of 1, and the front line is the line from C to O.
 *   7  where that line crosses the waist construction line, so the topside's
 *      waist starts forward of the seat-seam vertical rather than on it.
 *   8  the top edge at the front rises one-fourth of the disproportion above 1 —
 *      length over the belly, which is what a stomach takes.
 *   9  and comes back ¼in from the front line at that height.
 *   10 is one-fourth of the waist **nett**, where Diagram 1's equivalent had ½in
 *      of ease built in. There is enough waist already.
 *
 * Every one of those figures is a fraction of the **disproportion** — see
 * `deriveCpg19Corpulent`.
 *
 * ---------------------------------------------------------------------------
 * POINT NUMBERING
 * ---------------------------------------------------------------------------
 * One flat sequence, as in both other drafts: the topside owns O and 1-18 plus
 * the lettered C, the underside owns 19-33. Where a point plays the same
 * structural role as one of Diagram 1's, its `reading` says which — half of this
 * draft is "Diagram 1's point N, renumbered", and saying so is what makes it
 * checkable.
 */

import type { Point } from '../../geom/types';
import { derive, SEAM_ALLOWANCE, type Derived, type Measures } from '../measures';
import {
  along,
  at,
  dist,
  down,
  halfway,
  left,
  normalTo,
  onHorizontal,
  onLineAtY,
  rayMeetsLine,
  right,
  sweep,
  up,
} from '../bookGeometry';
import { fishDartDirection } from '../cpg/fishtailBack';
import { resolvePoints } from '../engine';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type Cpg19CorpulentPointId =
  | 'O' | '1' | '2' | '3' | '4' | '5' | '6' | 'A' | 'C' | '7' | '8' | '9' | '10'
  | '11' | '12' | 'D' | '13' | '14' | '15' | '16' | '17' | '18'
  | '19' | '20' | '21' | '22' | '23' | '24' | '25' | '26' | '27' | '28'
  | '29' | '30' | '31' | '32' | '33';

/**
 * This draft's derived values: the shared two, plus the pair that only a
 * disproportionate figure has.
 */
export interface Cpg19CorpulentDerived extends Derived {
  /** What the waist would be on a proportional figure of this seat. */
  readonly normalWaist: number;
  /** How much the customer's waist exceeds that. The book's "degree of corpulency". */
  readonly disproportion: number;
}

export type DraftCtx = GenericDraftCtx<Cpg19CorpulentPointId, Measures, Cpg19CorpulentDerived>;
export type PointDef = GenericPointDef<Cpg19CorpulentPointId, Measures, Cpg19CorpulentDerived>;

/** The book's worked example for this draft — its own, distinct from the other two. */
export const CPG19_CORPULENT_EXAMPLE_MEASURES: Measures = {
  waist: 48,
  seat: 48,
  sideseam: 43,
  leg: 30,
  knee: 23,
  bottom: 18.5,
};

/**
 * How much smaller than the seat a **proportional** waist is, in this system.
 *
 * The book states the relation only through its own example — "Normal waist is
 * 42 for a 48 seat" — and 48 less 42 is six. It is the classic English trouser
 * proportion and it is what makes the worked example's "degree of corpulency
 * equals 6ins." come out, so it is read as the rule rather than as a figure for
 * this one customer.
 *
 * **Not taken from `proportions.ts`.** That table, read at the chest whose seat
 * is 48, gives a 45in waist rather than 42 — it is a coat table, tabulated by
 * chest, and this is a trouser relation between two trouser measures. Using it
 * here would make the worked example's stated disproportion come out 3in and
 * halve every figure this draft hangs off it.
 *
 * A judgement, therefore, and the one most worth putting to the tailor: is the
 * normal waist for a given seat always six inches under it, or is there a table?
 */
const WAIST_UNDER_SEAT = 6;

export function deriveCpg19Corpulent(m: Measures): Cpg19CorpulentDerived {
  const normalWaist = m.seat - WAIST_UNDER_SEAT;
  return { ...derive(m), normalWaist, disproportion: m.waist - normalWaist };
}

/**
 * How far the underside waist run dives below the 22–25 line at 28.
 *
 * **A figure from the book here**, unlike Diagram 1, where the same feature had
 * to be guessed at (`WAIST_HOLLOW` there is a documented judgement of ¼in).
 * "Shape the back rise, following ½in. at 28" gives it: the run follows the
 * 22–25 line half an inch under it as it passes 28. The engraving draws the dip
 * at about 0.22in, which at this scan's accuracy neither confirms nor denies a
 * half.
 */
const WAIST_HOLLOW = 0.5;

/**
 * Unit direction the dart runs in — `fishtailBack.ts#fishDartDirection`, shared
 * with Diagram 1 because the two darts are the same double-ended fish dart on
 * the same point numerals.
 */
function dartDirection(c: DraftCtx): Point {
  return fishDartDirection(c);
}

export const CPG19_CORPULENT_POINTS: readonly PointDef[] = [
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
    book: '1 from O equals the bodyrise, 13ins.',
    reading:
      'Vertically up from O by the bodyrise (sideseam − leg), exactly Diagram 1\'s point 1. The stated 13ins. is 43 sideseam less 30 leg, so it is the derivation and not a seventh measure.',
    resolve: (c) => up(c.p('O'), c.d.bodyrise),
  },
  {
    id: '2',
    part: 'topside',
    book: '2 from 1 equals 2ins.',
    reading: "Down 2in from 1 — the waist construction line, Diagram 1's point 2.",
    resolve: (c) => down(c.p('1'), 2),
  },
  {
    id: '3',
    part: 'topside',
    book: '3 from O equals one-sixth of scale.',
    reading: "Up from O by scale/6. The seat line is the horizontal through 3 and 6. Diagram 1's point 3.",
    resolve: (c) => up(c.p('O'), c.d.scale / 6),
  },
  {
    id: '4',
    part: 'topside',
    book: '4 from O equals one-sixth of scale.',
    reading: "Right from O by scale/6 — the leg centre line, Diagram 1's point 4.",
    resolve: (c) => right(c.p('O'), c.d.scale / 6),
  },
  {
    id: '5',
    part: 'topside',
    book: '5 from O equals one-fourth of seat plus ½in.',
    reading: "Right from O along the fork line — the topside's side-seam position, Diagram 1's point 5, same formula verbatim.",
    resolve: (c) => right(c.p('O'), c.m.seat / 4 + 0.5),
  },
  {
    id: '6',
    part: 'topside',
    book: '6 from 3 equals O to 5, plus ¼in.',
    reading:
      "Right from 3 by the distance O→5 and a quarter more, so 6 stands a quarter-inch OUTSIDE 5 and the topside's side seam leans out from the fork line to the seat line. The 17th edition squares 6 above 5; this draft's own Diagram 1 leans the other way, taking a quarter OFF. Diagram 1's point 6.",
    resolve: (c) => right(c.p('3'), dist(c.p('O'), c.p('5')) + 0.25),
  },
  {
    id: 'C',
    part: 'topside',
    book: 'C from 1 equals one-sixth of the disproportion, 1in.',
    reading:
      'Left from 1 — **forward**, toward the fly — by a sixth of the disproportion. This is the whole idea of the draft: the front line stops being the vertical through O and leans forward at the top, which is what gives a stomach the room to sit in front of the fork. Direction from the diagram, which puts C level with 1 and 1.06in to its left; the book gives only the distance. The stated 1in is a sixth of the worked example\'s 6in of corpulency. **A construction point, not a point on the edge — confirmed by the tailor**: "looking at the illustration, C is just a construction point, it is not actually used to draw the curve." The instruction says as much on its own — "Join C to O *to locate 7*" is the whole of what C is asked to do — and the scan draws the finished front edge 0.27in inside it. Fitted through C the edge cannot help scooping in over its last inch and a half, which is a hollow where a corpulent front wants to stand out; dropped, it bows out the whole way and reaches about a fifth of the way from its chord toward C.',
    resolve: (c) => left(c.p('1'), c.d.disproportion / 6),
  },
  {
    id: 'A',
    part: 'topside',
    book: 'A from O, 5½ins.',
    reading:
      "5½in from O **up the front line** — the C–O line, which is this draft's front edge below the fly. Where the fork curve leaves that line: the drawing marks A with a cross on the edge itself, straight above it and curved below, exactly as Diagram 1 marks its own A on a vertical fly line. Distance along the line rather than height above O; the line leans 4.4° for a 6in corpulency, so the two readings differ by a sixty-fourth of an inch and the drawing cannot tell them apart. Resolved after C though the page prints it before, because the front line is the C–O line and C has to exist first. This is the point the 17th edition's draft has to construct — one ball from the fork, tangent to the front line (`cpg/corpulentSeatSeam.ts#ballIntoTheFront`).",
    resolve: (c) => along(c.p('O'), c.p('C'), 5.5),
  },
  {
    id: '7',
    part: 'topside',
    book: 'Join C to O to locate 7.',
    reading:
      "Where the C-to-O line crosses the 2 line. The line is the topside's front edge below C, and 7 is Diagram 1's point 7 in reverse: there, 7 was the topside's waist at the SIDE seam and 2 its waist at the fly; here 10 is the side and 7 is the fly, so the topside waist is measured 7 to 10. The scan settles this to within a fifth of a pixel — C is 23.9px in front of the vertical through O and 7 is 20.2px, which is 11/13 of the way, exactly where a line from C to O has got to two inches down.",
    resolve: (c) => onLineAtY(c.p('C'), c.p('O'), c.p('2').y),
  },
  {
    id: '8',
    part: 'topside',
    book: '8 from 1 equals one-fourth of the disproportion, 1½ins.',
    reading:
      "Straight up from 1, on the same vertical. The top edge rises at the front by a quarter of the disproportion — length over the belly, which is what a corpulent figure takes and a proportional one does not. The diagram draws 8 directly above 1, measured 1.61in against the stated 1½in. **On the finished edge**: it fixes the height of the front rise, 9 is measured from it, and the top run leaves 9 dead level through 8 before falling away to 11 — the book draws 8 and 9 level, and the tailor: \"it should be touching 8.\" See `topEdge` in `corpulentTrouserPieces.ts`.",
    resolve: (c) => up(c.p('1'), c.d.disproportion / 4),
  },
  {
    id: '9',
    part: 'topside',
    book: '9 from 8 equals ¼in. less than 1 to C.',
    reading:
      "Left from 8 by the C offset less ¼in, so the front edge comes back a quarter inch above C — the corner of the piece at the top of the fly, and the top of the seam the **two topsides are sewn to each other along**. Measured off the scan at 0.66in against the ¾in the formula gives (1in less ¼in), which is the closest agreement anywhere in this region. The front edge does not kink at C, though it looks as though it might: the tailor confirms, on the 17th edition's identical front, that the front edge from the fork to 9 is one continuous line, so it runs straight up the C–O line only as far as 7 and then turns toward 9, bowing toward C without touching it. The turn arrives at 9 **square to the top edge**, which is what keeps the waistline running on into the other leg's topside.",
    resolve: (c) => left(c.p('8'), dist(c.p('1'), c.p('C')) - 0.25),
  },
  {
    id: '10',
    part: 'topside',
    book: '10 from 2 equals one-fourth of the waist nett.',
    reading:
      "Right from 2 along the waist construction line — the topside's waist at the side seam, Diagram 1's point 7's role. **Nett**: no ease, where Diagram 1 added ½in. A 48in waist has enough girth in it already. Confirmed on the scan, which reads 12.16in against the 12in a quarter of the waist gives.",
    resolve: (c) => right(c.p('2'), c.m.waist / 4),
  },
  {
    id: '11',
    part: 'topside',
    book: 'Spring out ¼in. to 11.',
    reading:
      "On the top line — 1's own height — a further ¼in out than 10. Diagram 1's point 8 and its point 25 are both built this way: \"spring out\"/\"shape out\" is the ¼in of width, and the line gives the height. The engraving draws 11 level with 1 and 25 and directly above 10; the quarter inch is smaller than it draws to.",
    resolve: (c) => at(c.p('10').x + 0.25, c.p('1').y),
  },
  {
    id: '12',
    part: 'topside',
    book: '12 from O equals one-sixth of scale.',
    reading: "Left from O along the fork line — the topside's fork extension, Diagram 1's point 9.",
    resolve: (c) => left(c.p('O'), c.d.scale / 6),
  },
  {
    id: 'D',
    part: 'topside',
    book: 'Mark ¾in. back to D.',
    reading:
      "Right from 12 by ¾in — **back** meaning back toward the body, the way Diagram 1's D comes back from 9. Horizontal only, no drop. Drafted and labelled but not cut to: 12 stays the topside's fork, because the underside's 31 is swept from 12 and the device only matches the two inseams from there. D is the narrowing the cutter marks, the way Diagram 1's ½in for dress is — `cpg19/normalSeatSeam.ts#TOPSIDE_FORK` has the argument, and `corpulentSeatSeam.ts#TOPSIDE_FORK` is the one constant that switches to it. The 17th edition's page marks neither this nor its own equivalent; where its plate has an unnamed 1¾in diagonal at the fork, this one has D. Diagram 1's D is ½in for dress; this is ¾in and the page gives no reason, which on a corpulent figure is room rather than dress.",
    resolve: (c) => right(c.p('12'), 0.75),
  },
  {
    id: '13',
    part: 'topside',
    book: '13 from 4 equals the leg length plus one seam.',
    reading:
      "Straight down from 4 — the bottom line, Diagram 1's point 10. **One seam, ¼in**, which is what this edition's Diagram 1 says in the same words (\"leg length plus a seam\"); the 17th edition prints ½in here and its draft takes the half literally.",
    resolve: (c) => down(c.p('4'), c.m.leg + SEAM_ALLOWANCE),
  },
  {
    id: '14',
    part: 'topside',
    book: '14 is half 4 to 13 less 1in. from 4.',
    reading:
      "Down from 4 by half the distance 4→13, less 1in — the knee line, Diagram 1's point 11 (which took 2in off instead of 1in). Half of a distance between two points, as Diagram 1 phrases it, not half the leg measure as Diagram 3 does.",
    resolve: (c) => down(c.p('4'), dist(c.p('4'), c.p('13')) / 2 - 1),
  },
  {
    id: '15',
    part: 'topside',
    book: '15 and 16 are each one-fourth of the bottom measure.',
    reading: 'Right from 13 by a quarter of the bottom width. The text leaves "from 13" implicit; the diagram has both on the bottom line either side of it.',
    resolve: (c) => right(c.p('13'), c.m.bottom / 4),
  },
  {
    id: '16',
    part: 'topside',
    book: '15 and 16 are each one-fourth of the bottom measure.',
    reading: 'Left from 13 by a quarter of the bottom width.',
    resolve: (c) => left(c.p('13'), c.m.bottom / 4),
  },
  {
    id: '17',
    part: 'topside',
    book: '17 and 18 are each one-fourth of the knee measure.',
    reading: 'Right from 14 by a quarter of the knee width.',
    resolve: (c) => right(c.p('14'), c.m.knee / 4),
  },
  {
    id: '18',
    part: 'topside',
    book: '17 and 18 are each one-fourth of the knee measure.',
    reading: 'Left from 14 by a quarter of the knee width.',
    resolve: (c) => left(c.p('14'), c.m.knee / 4),
  },

  // -- The Undersides ---------------------------------------------------------

  {
    id: '19',
    part: 'underside',
    book: '19 is half O to 12.',
    reading: "Midway between O and 12 on the fork line — a construction point, exactly Diagram 1's point 19. The seat angle line is laid out from it.",
    resolve: (c) => halfway(c.p('O'), c.p('12')),
  },
  {
    id: '20',
    part: 'underside',
    book: '20 from O equals one-third of the scale plus ½in.',
    reading:
      "Up from O on the same vertical — Diagram 1's point 20, half an inch lower than that draft puts it and half an inch lower than the 17th edition's Diagram 2 does. The seat angle line is drawn through it, so lowering it also flattens that line.",
    resolve: (c) => up(c.p('O'), c.d.scale / 3 + 0.5),
  },
  {
    id: '21',
    part: 'underside',
    book: 'Measure from 3 to 6 and apply from 20 to 21, half seat measure plus 2½in.',
    reading:
      "The sharing rule at the seat line, Diagram 1's rule with its own figure — this edition's Diagram 1 adds 2in, this page 2½in: the topside's seat width (3→6) and the underside's (20→21) together make half the seat plus 2½in, so 20→21 is that total less 3→6, swung from 20 until it meets the seat line.",
    resolve: (c) => {
      const total = c.m.seat / 2 + 2.5;
      const topsideShare = dist(c.p('3'), c.p('6'));
      return onHorizontal(c.p('20'), c.p('3').y, total - topsideShare);
    },
  },
  {
    id: '22',
    part: 'underside',
    book: 'Draw the seat angle line from 19 through 20 to 22. 22 is 3 ins. above line 1 to 11.',
    reading:
      'On the 19–20 line **extended**, at 3in above the top line. Diagram 1\'s point 22 (which stands 2½in above its own top line), and this draft spells out what that one left to the diagram — "draw the seat angle line from 19 through 20" is the instruction that makes 19 do something. The "line 1 to 11" is the horizontal through 1: the scan puts 1, 11 and 25 on one line, with the top edge running above it to 8.',
    resolve: (c) => onLineAtY(c.p('19'), c.p('20'), c.p('1').y + 3),
  },
  {
    id: '23',
    part: 'underside',
    book: 'Hollow the waist ⅜in. at 23.',
    reading:
      "⅜in off the **seat angle line**, at the height of the top line — Diagram 1's point 23 unchanged. Confirmed by the tailor on the 17th edition's identical sentence, and not against the topside's *raised top edge*: \"once 22 is found, it draws a construction line between 19–22, and 23 is shown ⅜ from **that** line.\" The ⅜in is the hollow, the back seam pulled in off its own straight construction line, and it has nothing to do with what the front of the topside is doing — the seat angle line belongs to the underside's seat fitting (§3 of `docs/reading-tailoring-drafts.md`). **This edition's engraving agrees**, which the 17th's does not: it draws 23 on the top line about a quarter of an inch inside the drafted point, where the 17th's plate draws the dot 1.13in above that line and leaves the reading open. Same reading, and here the drawing backs it.",
    resolve: (c) => right(onLineAtY(c.p('19'), c.p('20'), c.p('1').y), 0.375),
  },
  {
    id: '24',
    part: 'underside',
    book: 'Measure from 7 to 10 and apply from 23 to 24, half waist measure plus 2ins.',
    reading:
      "The sharing rule for the waist, Diagram 1's, with the same 2in: the topside's waist (7→10, from the leaning front line across to the side seam) plus the underside's (23→24) make half the waist plus 2in. The tape is held at 23, up on the back seam, and swung down until it meets the **2 line**, so the underside waist slopes — high at the back seam, dropping to the side seam.",
    resolve: (c) => {
      const total = c.m.waist / 2 + 2;
      const topsideShare = dist(c.p('7'), c.p('10'));
      return onHorizontal(c.p('23'), c.p('2').y, total - topsideShare);
    },
  },
  {
    id: '25',
    part: 'underside',
    book: 'Spring out a ¼in. to 25 and shape sideseam.',
    reading:
      "On the top line — 1's own height — a further ¼in out than 24, the mirror of what 11 does on the topside. So the two pieces' side-seam corners finish level with each other and the two side seams start together. \"Shape sideseam\" is a cue to draw the seam below it, not a second measurement.",
    resolve: (c) => at(c.p('24').x + 0.25, c.p('1').y),
  },
  {
    id: '26',
    part: 'underside',
    book: 'Join 25 to 22. 26 from 22 equals 2ins.',
    reading:
      "2in from 22 **along the 22–25 line** the first clause draws. A construction point only: with 27 squared off it, the two set out the fishtail step at the top of the back. Diagram 1's point 26, at 2in rather than 1½in.",
    resolve: (c) => along(c.p('22'), c.p('25'), 2),
  },
  {
    id: '27',
    part: 'underside',
    book: '27 from 26 equals 1½ins.',
    reading:
      "1½in from 26, **square to the 22–25 line** and away from the body of the piece — Diagram 1's point 27, same figure, same construction. 22, 26 and 27 make a right angle: 26 out along the waist, 27 up off it. 27 is the peak of the fishtail, and the waist run falls away from it to 25. The engraving draws the square from 27 down to 26 in dash-dot, which is what fixes the direction the text leaves out.",
    resolve: (c) => {
      const n = normalTo(c.p('22'), c.p('25'), c.p('26'), c.p('6'), true);
      return { x: c.p('26').x + n.x * 1.5, y: c.p('26').y + n.y * 1.5 };
    },
  },
  {
    id: '28',
    part: 'underside',
    book: 'Shape the back rise, following ½in. at 28. 28 from 25 equals 4½ins.',
    reading:
      "4½in from 25 **along the 22–25 line**, then hollowed ½in into the piece. Diagram 1's point 28, and this draft supplies the figure that one left to judgement: \"following ½in. at 28\" is how far under the 22–25 line the waist run passes as it goes by. Because 28 is the extreme of a dive measured off that line, the run travels **parallel to the line** through it — a curve at its own extreme runs parallel to whatever it is the extreme of. The dart hangs from 28.",
    resolve: (c) => {
      const onWaist = along(c.p('25'), c.p('22'), 4.5);
      const n = normalTo(c.p('22'), c.p('25'), onWaist, c.p('6'));
      return { x: onWaist.x + n.x * WAIST_HOLLOW, y: onWaist.y + n.y * WAIST_HOLLOW };
    },
  },
  {
    id: '29',
    part: 'underside',
    book: 'shape out a ½in. waist dart at 29 down to 30, 4½ins. in length.',
    reading:
      "Where the dart crosses the **underside waistline, the 23–24 line**. Diagram 1's point 29: the dart runs square to the 22–25 line rather than straight down the pattern, so it leans with the waist rather than across it, and 29 is its widest point.",
    resolve: (c) => rayMeetsLine(c.p('28'), dartDirection(c), c.p('23'), c.p('24')),
  },
  {
    id: '30',
    part: 'underside',
    book: 'shape out a ½in. waist dart at 29 down to 30, 4½ins. in length.',
    reading:
      "The lower point of the dart, **4½in from 28** — double-ended, so \"4½ins. in length\" is the whole dart tip to tip and not the part below the waistline. 29 falls between the two, a little above centre. Measured from 29 instead, Diagram 1's dart comes out half as long again.",
    resolve: (c) => {
      const dir = dartDirection(c);
      return at(c.p('28').x + dir.x * 4.5, c.p('28').y + dir.y * 4.5);
    },
  },
  {
    id: '31',
    part: 'underside',
    book: '31 from 12 equals 2½ins.',
    reading:
      "The underside's fork, swept rather than measured straight: pivot at the topside's knee point on the inseam side (18), radius out to the topside's fork (12), and 31 is 2½in along that arc, swinging away from the topside. Diagram 1 spells the device out — \"Pivoting from 14, sweep from 9 to 16, 2½ins.\" — and Diagram 3 compresses it exactly as this one does, to \"26 from 13 equals 2½ins.\", which the tailor confirmed is the same sweep. 31 lands a little BELOW the fork line, which is correct: swinging a near-vertical radius sideways must drop the point. **The device does not, on its own, make the two inseams equal** — the underside walks from 32, an inch to the side of the pivot, so it comes out short — about ¼in here (0.246) — the same open question as on the other two drafts (`test/draft/inseams.test.ts`).",
    resolve: (c) => sweep(c.p('18'), c.p('12'), 2.5, 1),
  },
  {
    id: '32',
    part: 'underside',
    book: '32 and 33 are each 1in. from topsides.',
    reading:
      "Left from 18 by 1in — the underside is an inch wider than the topside at the knee, on the inseam side. \"From topsides\" is this book saying \"from the topside's points\", and Diagram 1 words the same instruction as \"17 from 14 and 18 from 12 are each 1in. for seams\". The inch is **width** — the tailor's reading on Diagram 1: all four ¼in seams drafted onto the underside.",
    resolve: (c) => left(c.p('18'), 1),
  },
  {
    id: '33',
    part: 'underside',
    book: '32 and 33 are each 1in. from topsides.',
    reading: 'Left from 16 by 1in — the same widening carried to the bottom line. Measured on the scan at exactly 1.00in.',
    resolve: (c) => left(c.p('16'), 1),
  },
];

/** Half an inch of dart, taken out of the waist run at 29. */
export const DART_WIDTH = 0.5;

export type Cpg19CorpulentPoints = GenericDraftPoints<Cpg19CorpulentPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftCpg19CorpulentTrousers(m: Measures): { points: Cpg19CorpulentPoints; d: Cpg19CorpulentDerived } {
  const d = deriveCpg19Corpulent(m);
  const points = resolvePoints(CPG19_CORPULENT_POINTS, m, d, 'draftCpg19CorpulentTrousers');
  return { points, d };
}
