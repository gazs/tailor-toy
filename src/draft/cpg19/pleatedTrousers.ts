/**
 * The 19th edition's Pleated Trousers — Waistband, P.T.U. (Diagram 3), as a reviewable
 * table of points. Book pp. 16–17.
 *
 * The scans are in `docs/sources/cpg19/diagram-3-pleated/`, with the instructions
 * transcribed beside them — check a reading against those rather than against this
 * file's paraphrase of them.
 *
 * Same book, same system as `cpg19/normalTrousers.ts` — see that file's header for how
 * to read and correct this one.
 *
 * **The 17th edition's Diagram 3 is a different draft** (`cpg/pleatedTrousers.ts`), and
 * of the three in this chapter it is the one that moved most. Nine figures changed, and
 * one of them is a word: where the 17th measures 3 and 4 off the **hip measure** — which
 * the tailor confirmed is this system's alternate name for the seat — this edition says
 * **seat** outright, and takes ½in and ¾in where the 17th takes 1¼ and 1½. The back is
 * narrower (22's range drops from 3½–4½ to 2–2½; 4in to 2in as drafted), the back rise ¾in
 * lower (21), the dart half the width, the knee three inches narrower. And this edition
 * names **A**, the point where the fork curve leaves the fly line, which the 17th leaves
 * to a reading of its engraving. The two editions never vote on each other's figures.
 *
 * O is the origin, on the fork line, exactly as in Normal Trousers. Point numbering
 * is one flat sequence with no collisions between pieces: the topside owns 1-18
 * outright, and the underside owns 19-28 — every low number that appears on the
 * underside's own diagram is the topside's point, traced in dashes as a
 * construction reference, the same layout Normal Trousers' Diagram 1 used.
 */

import { derive, type Derived, type Measures } from '../measures';
import { along, at, diagonalUpLeft, dist, down, halfway, left, normalTo, onHorizontal, onLineAtY, right, sweep, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type Cpg19PleatedPointId =
  | 'O' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | 'A' | '14' | '15' | '16' | '17' | '18'
  | '19' | '20' | '21' | '22' | '23' | '24' | '25' | '26' | '27' | '28';

export type DraftCtx = GenericDraftCtx<Cpg19PleatedPointId, Measures, Derived>;
export type PointDef = GenericPointDef<Cpg19PleatedPointId, Measures, Derived>;

/** The book's worked example for this draft — its own, distinct from Normal Trousers'. */
export const CPG19_PLEATED_EXAMPLE_MEASURES: Measures = {
  waist: 32,
  seat: 38,
  sideseam: 42,
  leg: 30,
  knee: 20,
  bottom: 16.5,
};

/**
 * The width the two pleats' folds take out of the top edge —
 * 1¼in for the front pleat (15-16), 1in for the back pleat (17-18), 2¼in total.
 * Used both to place point 5 ("plus 2¼ins. for pleats") and, later, in the
 * underside's waist sharing rule ("Measure from 1 to 5 less pleats"), which
 * subtracts the same allowance back out — the two readings have to agree.
 */
export const PLEAT_EASE = 2.25;

/**
 * The seat sharing rule gives a range — "half seat measure plus 2 to 2½ins., depending
 * on the style of trousers required" — not a single figure. Drafted at the **close
 * end**, which is what the rest of this edition's page is asking for: the leg is three
 * inches narrower at the knee than the 17th's, the back rise is ¾in lower, and the
 * range has come down from that edition's 3½-to-4½ — 1½in at the close end, 2in at
 * the full end. A
 * judgement, recorded here rather than silently assumed, and on a slider.
 */
const SEAT_EASE = 2;

export const CPG19_PLEATED_POINTS: readonly PointDef[] = [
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
    book: '1 from O equals the bodyrise, 12ins. less 1½ins. the width of waistband.',
    reading:
      "Up from O by the bodyrise, less 1½in for the waistband's finished depth on the body — the trouser body's own top edge starts below the true waist, because a separate waistband piece covers that 1½in. (The waistband is cut 2¼in wide; the gap between that figure and this 1½in is seam allowance, not a contradiction — see the waistband's own construction below.)",
    resolve: (c) => up(c.p('O'), c.d.bodyrise - 1.5),
  },
  {
    id: '2',
    part: 'topside',
    book: '2 from O equals one-sixth of scale.',
    reading: 'Up from O by scale/6 — the seat line (Normal Trousers\' point 3 played this role).',
    resolve: (c) => up(c.p('O'), c.d.scale / 6),
  },
  {
    id: '3',
    part: 'topside',
    book: '3 from O equals one-fourth of seat measure plus ½in.',
    reading:
      "Right from O along the fork line — the topside's side-seam position on the fork line (Normal Trousers' point 5's role). **The 17th edition words this off the \"hip measure\" and adds 1¼ins**; the tailor confirmed hip and seat are one measure under two names in this system, so what actually changed is the amount: three quarters of an inch off the topside at the fork.",
    resolve: (c) => right(c.p('O'), c.m.seat / 4 + 0.5),
  },
  {
    id: '4',
    part: 'topside',
    book: '4 from 2 equals one-fourth of seat plus ¾in.',
    reading:
      "Right from 2 (seat line height) — the seat line's side point (Normal Trousers' point 6's role), measured independently of 3 rather than matched to it. Three quarters of an inch off the 17th edition's figure, exactly as at 3, so the topside's side seam keeps the same ¼in lean between the fork line and the seat line.",
    resolve: (c) => right(c.p('2'), c.m.seat / 4 + 0.75),
  },
  {
    id: '5',
    part: 'topside',
    book: '5 from 1 equals one-fourth of waist plus 2¼ins. for pleats.',
    reading: "Right from 1 — the top-right corner, with the two pleats' fold allowance built in (Normal Trousers' point 8's role).",
    resolve: (c) => right(c.p('1'), c.m.waist / 4 + PLEAT_EASE),
  },
  {
    id: '6',
    part: 'topside',
    book: '6 from O equals one-sixth of scale plus ¾in.',
    reading: "Right from O — the leg centre line (Normal Trousers' point 4's role), the same scale/6 figure with ¾in added.",
    resolve: (c) => right(c.p('O'), c.d.scale / 6 + 0.75),
  },
  {
    id: '7',
    part: 'topside',
    book: '7 from 6 equals the leg length plus ¼in.',
    reading:
      "Down from 6 — the bottom line. A quarter where the 17th edition prints a half, and a quarter is this book's seam: the same amount this edition's Diagram 1 calls \"a seam\" and its Diagram 2 calls \"one seam\". Read as printed either way.",
    resolve: (c) => down(c.p('6'), c.m.leg + 0.25),
  },
  {
    id: '8',
    part: 'topside',
    book: '8 is half leg less 2in. from 6.',
    reading:
      'Down from 6 by half the leg measure itself, less 2in — the knee line, an inch higher than the 17th edition puts it and the same 2in this edition\'s Diagram 1 takes off. Read as leg/2, not half the 6-to-7 distance (Diagram 1 phrases its equivalent as half a distance between two points; this text names the measure directly).',
    resolve: (c) => down(c.p('6'), c.m.leg / 2 - 2),
  },
  {
    id: '9',
    part: 'topside',
    book: '9 and 10 are each one-fourth of the bottom measure from 7.',
    reading: 'Left from 7 by a quarter of the bottom width.',
    resolve: (c) => left(c.p('7'), c.m.bottom / 4),
  },
  {
    id: '10',
    part: 'topside',
    book: '9 and 10 are each one-fourth of the bottom measure from 7.',
    reading: 'Right from 7 by a quarter of the bottom width.',
    resolve: (c) => right(c.p('7'), c.m.bottom / 4),
  },
  {
    id: '11',
    part: 'topside',
    book: '11 and 12 are each one-fourth of the knee measure from 8.',
    reading: 'Left from 8 by a quarter of the knee width.',
    resolve: (c) => left(c.p('8'), c.m.knee / 4),
  },
  {
    id: '12',
    part: 'topside',
    book: '11 and 12 are each one-fourth of the knee measure from 8.',
    reading: 'Right from 8 by a quarter of the knee width.',
    resolve: (c) => right(c.p('8'), c.m.knee / 4),
  },
  {
    id: '13',
    part: 'topside',
    book: '13 from O equals one-sixth scale.',
    reading: "Left from O along the fork line — the topside fork extension (Normal Trousers' point 9's role).",
    resolve: (c) => left(c.p('O'), c.d.scale / 6),
  },
  {
    id: 'A',
    part: 'topside',
    book: 'A from O, 5ins.',
    reading:
      "Up 5in from O, on the fly line — **where the fork curve leaves the straight front edge**. The drawing shows the topside's front edge dead straight from 1 down to A and turning out of itself there, the same mark this edition puts on Diagrams 1 and 2, here ¼in lower than Diagram 1's (5¼in) and ½in lower than Diagram 2's (5½in), on a top cut for a waistband. The 17th edition names no such point: its draft reads the handover off the engraving instead, at the seat line and a fraction to the fly side of 2 (`cpg/pleatedSeatSeam.ts#FRONT_MISS_FIGURE`). With A stated, whether the curve clears 2 stops being a reading and becomes an output.",
    resolve: (c) => up(c.p('O'), 5),
  },
  {
    id: '14',
    part: 'topside',
    book: '14 diagonally from O equals 1½ins.',
    reading:
      'A curve-fitting waypoint, always diagonally up and to the left of O, at the length where that diagonal intersects the fork curve — confirmed by the tailor. Read as a literal 45-degree diagonal.',
    resolve: (c) => diagonalUpLeft(c.p('O'), 1.5),
  },
  {
    id: '15',
    part: 'topside',
    book: '15 from 1 equals 3½ins.',
    reading: 'Right from 1, along the top edge.',
    resolve: (c) => right(c.p('1'), 3.5),
  },
  {
    id: '16',
    part: 'topside',
    book: '16 from 15 for the front pleat is 1¼ins.',
    reading: "Right from 15 — the front pleat's fold width, a quarter narrower than the 17th edition's. With the back pleat's 1in unchanged that is the whole of the 2¼ins point 5 allows.",
    resolve: (c) => right(c.p('15'), 1.25),
  },
  {
    id: '17',
    part: 'topside',
    book: '17 from 16 equals 2½ins.',
    reading: 'Right from 16, along the top edge.',
    resolve: (c) => right(c.p('16'), 2.5),
  },
  {
    id: '18',
    part: 'topside',
    book: '18 from 17 for the back pleat equals 1in.',
    reading: "Right from 17 — the back pleat's fold width.",
    resolve: (c) => right(c.p('17'), 1),
  },

  // -- Undersides -------------------------------------------------------------

  {
    id: '19',
    part: 'underside',
    book: '19 is half O to 13.',
    reading: 'Midway between O and 13 on the fork line — a construction point, exactly Normal Trousers\' point 19.',
    resolve: (c) => halfway(c.p('O'), c.p('13')),
  },
  {
    id: '20',
    part: 'underside',
    book: '20 from O equals one-third of scale plus 1in.',
    reading: "Up from O — exactly Normal Trousers' point 20, the same formula verbatim.",
    resolve: (c) => up(c.p('O'), c.d.scale / 3 + 1),
  },
  {
    id: '21',
    part: 'underside',
    book:
      'Draw the seat angle line from 19, 20 to 21. 21 from the line 1 to 5 equals 1¼ins. for a low back rise trouser.',
    reading:
      "On the 19-20 line extended, 1¼in beyond the topside's 1-5 line height (plays Diagram 1's point 22's role, renamed and re-valued). Three quarters of an inch lower than the 17th edition's, on a top edge that is already 1½ins below the waist because of the band — so this is the lowest back rise in the chapter.",
    resolve: (c) => onLineAtY(c.p('19'), c.p('20'), c.p('1').y + 1.25),
  },
  {
    id: '22',
    part: 'underside',
    book:
      'Measure from 2 to 4 and apply from 20 to 22, half seat measure plus 2 to 2½ins., depending on the style of trousers required.',
    reading:
      "Sharing rule at the seat-line height: the topside's 2-to-4 share plus the underside's 20-to-22 share make half seat plus a style-dependent figure — drafted at 2in (`SEAT_EASE`), the close end of the range. The 17th edition's range is 3½ to 4½ — 1½in more at the close end, 2in more at the full end — and its draft takes the midpoint, 4in, so as drafted the sharing total is 2in less on each leg.",
    resolve: (c) => {
      const total = c.m.seat / 2 + SEAT_EASE;
      const topsideShare = dist(c.p('2'), c.p('4'));
      return onHorizontal(c.p('20'), c.p('2').y, total - topsideShare);
    },
  },
  {
    id: '23',
    part: 'underside',
    book:
      'Measure from 1 to 5 less pleats and apply half the waist measure from 21 to 23, plus 2ins. for seams and waist dart.',
    reading:
      "Sharing rule for the waist: the topside's net waist share is the 1-to-5 distance minus the pleat allowance folded into point 5's own construction (`PLEAT_EASE`), so the two readings of \"less pleats\" agree. Lands on the topside's true top-edge height (the \"1 to 5\" line) — the text doesn't name the target line explicitly, but this is the only line that makes the sharing rule's arithmetic consistent with Normal Trousers' equivalent construction.",
    resolve: (c) => {
      const total = c.m.waist / 2 + 2;
      const topsideShare = dist(c.p('1'), c.p('5')) - PLEAT_EASE;
      return onHorizontal(c.p('21'), c.p('1').y, total - topsideShare);
    },
  },
  {
    id: '24',
    part: 'underside',
    book: '24 from 23 equals 3½ins.',
    reading:
      "Along the waist run from 23, in the direction of 21 — confirmed by the tailor. (The underside waistline slopes, high at the back seam, exactly as in Normal Trousers, so \"toward 21\" names a direction along that slope, not a literal approach to 21's position.)",
    resolve: (c) => along(c.p('23'), c.p('21'), 3.5),
  },
  {
    id: '25',
    part: 'underside',
    book: 'Shape ½in. out in the waist dart, 4½ins. in length to 25.',
    reading:
      "The dart's apex, 4½in from 24, **square to the waist edge it opens out of** (the 21-to-23 run) and pointing into the body. Confirmed a single dart, open at the waist edge, unlike Normal Trousers' double-ended fish dart — this style sits at the natural waist, so the dart's widest point coincides with the body's own narrowest point rather than needing to be shaped mid-run. Square to the edge, not straight down, because the mouth has to lie ON that edge: Diagram 3 draws both mouth corners on the run from 21 to 23, and the ¼in either side of 24 is spread across the dart's own axis, so any axis not square to the edge lifts one corner off it and puts a jog in the top edge. Square to this edge the dart leans about 7° left of vertical on the example measures (the 17th edition's comes out at 11½°); straight down would be 0°. The mouth itself (½in wide, centred on 24 — half the 17th edition's) is built in `pleatedTrouserPieces.ts`, the same way Normal Trousers built its dart's width from its own named points.",
    resolve: (c) => {
      // O is the landmark for "into the body": it is on the fork line, a long way
      // below the waist edge, so it names the side without a bare sign.
      const into = normalTo(c.p('23'), c.p('21'), c.p('24'), c.p('O'));
      return { x: c.p('24').x + into.x * 4.5, y: c.p('24').y + into.y * 4.5 };
    },
  },
  {
    id: '26',
    part: 'underside',
    book: '26 from 13 equals 2½ins., complete run of seat seam.',
    reading:
      "Confirmed the same sweep/arc technique as Normal Trousers' point 16, not a straight measure — \"it shouldn't be much different to Normal Trousers,\" per the tailor — just with the arc length given directly rather than spelling out \"pivoting from X, sweep from Y.\" By exact analogy (pivot = topside knee-left, from = topside fork-left, both playing the same structural roles here): pivot = 11, from = 13. The analogy carries the same unresolved problem: |11→26| equals |11→13| exactly, but the underside walks from 27, so its inseam comes out short of the topside's — 0.29in here — which the tailor says must not happen. See point 16 in `normalTrousers.ts` and `test/draft/inseams.test.ts`. **\"Complete run of seat seam\" is a cue to draw, not a second measurement**: confirmed by the tailor as \"once you can place 26, you can draw the whole seat seam run.\" So the clause places nothing and constrains nothing — it says 26 is the last point the seam needs, and the seam is then drawn end to end rather than in pieces. Which is what `pleatedSeatSeam.ts` does, and independent support for its doing so: a run drawn in one go across both pieces is the book's own instruction here, not an inference from the assembly order.",
    resolve: (c) => sweep(c.p('11'), c.p('13'), 2.5, 1),
  },
  {
    id: '27',
    part: 'underside',
    book: '27 and 28 are each 1in.',
    reading:
      "Left from 11 — the underside's extra knee width, exactly Normal Trousers' 17/18 pattern (the underside carries the seam allowance for both pieces). The diagram's row grouping (27 on the knee row) confirms the pairing even though the text compresses \"from 11\" out of the sentence.",
    resolve: (c) => left(c.p('11'), 1),
  },
  {
    id: '28',
    part: 'underside',
    book: '27 and 28 are each 1in.',
    reading: "Left from 9 — the underside's extra bottom width, by the same pattern as 27.",
    resolve: (c) => left(c.p('9'), 1),
  },
];

export type Cpg19PleatedPoints = GenericDraftPoints<Cpg19PleatedPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftCpg19PleatedTrousers(m: Measures): { points: Cpg19PleatedPoints; d: Derived } {
  const d = derive(m);
  const points = resolvePoints(CPG19_PLEATED_POINTS, m, d, 'draftCpg19PleatedTrousers');
  return { points, d };
}
