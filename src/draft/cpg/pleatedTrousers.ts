/**
 * The Pleated Trousers draft (Diagram 3), as a reviewable table of points.
 *
 * The scans this was read from are in `docs/sources/cpg/diagram-3-pleated/`, with the
 * instructions transcribed beside them — check a reading against those rather than
 * against this file's paraphrase of them.
 *
 * Same book, same system as `normalTrousers.ts` — see that file's header for how to
 * read and correct this one; the conventions are identical. `Measures` is reused
 * as-is: this draft's "hip measure" is this system's alternate name for the seat
 * measurement (confirmed by the tailor), not a seventh field.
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
import type { SeamTuning } from '../figures';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type PleatedTrouserPointId =
  | 'O' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18'
  | '19' | '20' | '21' | '22' | '23' | '24' | '25' | '26' | '27' | '28';

export type DraftCtx = GenericDraftCtx<PleatedTrouserPointId, Measures, Derived>;
export type PointDef = GenericPointDef<PleatedTrouserPointId, Measures, Derived>;

/** The book's worked example for this draft — its own, distinct from Normal Trousers'. */
export const PLEATED_EXAMPLE_MEASURES: Measures = {
  waist: 32,
  seat: 38,
  sideseam: 42,
  leg: 30,
  knee: 23,
  bottom: 20,
};

/**
 * The width the two pleats' folds take out of the top edge —
 * 1½in for the front pleat (15-16), 1in for the back pleat (17-18), 2½in total.
 * Used both to place point 5 ("plus 2½ins. for pleats") and, later, in the
 * underside's waist sharing rule ("Measure from 1 to 5 less pleats"), which
 * subtracts the same allowance back out — the two readings have to agree.
 */
export const PLEAT_EASE = 2.5;

/**
 * The seat sharing rule gives a range — "half seat measure plus 3½ to 4½ins.,
 * depending on the style of trousers required" — not a single figure. Picking the
 * midpoint as a fixed working value for this draft's worked example, the same
 * treatment as any other judgement call (recorded here, not silently assumed).
 */
const SEAT_EASE = 4;

export const PLEATED_TROUSER_POINTS: readonly PointDef[] = [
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
    book: '3 from O equals one-fourth of hip measure plus 1¼ins.',
    reading:
      "Right from O along the fork line — the topside's side-seam position on the fork line (Normal Trousers' point 5's role). \"Hip measure\" is this system's alternate name for the seat measurement throughout the book, not a separate figure.",
    resolve: (c) => right(c.p('O'), c.m.seat / 4 + 1.25),
  },
  {
    id: '4',
    part: 'topside',
    book: '4 from 2 equals one-fourth of hips plus 1½ins.',
    reading:
      "Right from 2 (seat line height) — the seat line's side point (Normal Trousers' point 6's role), measured independently of 3 rather than matched to it. \"Hips\" again means seat.",
    resolve: (c) => right(c.p('2'), c.m.seat / 4 + 1.5),
  },
  {
    id: '5',
    part: 'topside',
    book: '5 from 1 equals one-fourth of waist plus 2½ins. for pleats.',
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
    book: '7 from 6 equals the leg length plus ½in.',
    reading:
      "Down from 6 — the bottom line. This ½in is read literally as given; it is not assumed to equal this book's usual ¼in seam figure (`SEAM_ALLOWANCE`), since the text does not call it a seam here.",
    resolve: (c) => down(c.p('6'), c.m.leg + 0.5),
  },
  {
    id: '8',
    part: 'topside',
    book: '8 is half leg less 1in. from 6.',
    reading:
      'Down from 6 by half the leg measure itself, less 1in — the knee line. Read as leg/2, not half the 6-to-7 distance (Normal Trousers phrased its equivalent as half a distance between two points; this text names the measure directly).',
    resolve: (c) => down(c.p('6'), c.m.leg / 2 - 1),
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
    book: '16 from 15 for the front pleat is 1½ins.',
    reading: "Right from 15 — the front pleat's fold width.",
    resolve: (c) => right(c.p('15'), 1.5),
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
      'Draw the seat angle line from 19, 20 to 21. 21 from the line 1 to 5 equals 2ins. for a low back rise trouser.',
    reading:
      "On the 19-20 line extended, 2in beyond the topside's 1-5 line height (plays Normal Trousers' point 22's role, renamed and re-valued).",
    resolve: (c) => onLineAtY(c.p('19'), c.p('20'), c.p('1').y + 2),
  },
  {
    id: '22',
    part: 'underside',
    book:
      'Measure from 2 to 4 and apply from 20 to 22, half seat measure plus 3½ to 4½ins., depending on the style of trousers required.',
    reading:
      "Sharing rule at the seat-line height: the topside's 2-to-4 share plus the underside's 20-to-22 share make half seat plus a style-dependent figure — fixed here at 4in (`SEAT_EASE`), the midpoint of the given range, as a judgement call like any other.",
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
    book: 'Shape 1in. out in the waist dart, 4½ins. in length to 25.',
    reading:
      "The dart's apex, 4½in from 24, **square to the waist edge it opens out of** (the 21-to-23 run) and pointing into the body. Confirmed a single dart, open at the waist edge, unlike Normal Trousers' double-ended fish dart — this style sits at the natural waist, so the dart's widest point coincides with the body's own narrowest point rather than needing to be shaped mid-run. Square to the edge, not straight down, because the mouth has to lie ON that edge: Diagram 3 draws both mouth corners on the run from 21 to 23, and the ½in either side of 24 is spread across the dart's own axis, so any axis not square to the edge lifts one corner off it and puts a jog in the top edge. The drawn dart leans about 12° left of vertical, which is what square to this edge gives; straight down would be 0°. The mouth itself (1in wide, centred on 24) is built in `pleatedTrouserPieces.ts`, the same way Normal Trousers built its dart's width from its own named points.",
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
      "Confirmed the same sweep/arc technique as Normal Trousers' point 16, not a straight measure — \"it shouldn't be much different to Normal Trousers,\" per the tailor — just with the arc length given directly rather than spelling out \"pivoting from X, sweep from Y.\" By exact analogy (pivot = topside knee-left, from = topside fork-left, both playing the same structural roles here): pivot = 11, from = 13. The analogy carries the same unresolved problem: |11→26| equals |11→13| exactly, but the underside walks from 27, so its inseam comes out 3/16in short of the topside's, which the tailor says must not happen. See point 16 in `normalTrousers.ts` and `test/draft/inseams.test.ts`. **\"Complete run of seat seam\" is a cue to draw, not a second measurement**: confirmed by the tailor as \"once you can place 26, you can draw the whole seat seam run.\" So the clause places nothing and constrains nothing — it says 26 is the last point the seam needs, and the seam is then drawn end to end rather than in pieces. Which is what `pleatedSeatSeam.ts` does, and independent support for its doing so: a run drawn in one go across both pieces is the book's own instruction here, not an inference from the assembly order.",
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

export type PleatedTrouserPoints = GenericDraftPoints<PleatedTrouserPointId>;

/**
 * Resolve every point, in book order. See `engine.ts#resolvePoints`. `table` is this
 * one unless an edition builds its own off it (`cpg18/`).
 */
export function draftPleatedTrousers(
  m: Measures,
  table: readonly PointDef[] = PLEATED_TROUSER_POINTS,
  t?: SeamTuning,
): { points: PleatedTrouserPoints; d: Derived } {
  const d = derive(m);
  const points = resolvePoints(table, m, d, 'draftPleatedTrousers', t);
  return { points, d };
}
