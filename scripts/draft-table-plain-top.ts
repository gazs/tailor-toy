/**
 * Print the Plain-Top Trousers draft's interpretation table — MTOC Diagram 2.
 *
 * `draftTable.ts` says what the table is for and what each column means. What is
 * here is only what is this draft's: which points name each join, that the origin
 * is at the foot of a construction line standing at the **side seam** rather than
 * at the fly, and that it finishes with a plain bottom, so there is no TURN-UP
 * section.
 *
 *   npm run draft:table:plain-top
 */

import type { Measures } from '../src/draft/measures';
import {
  PLAIN_TOP_EXAMPLE_MEASURES,
  PLAIN_TOP_TROUSER_POINTS,
  draftPlainTopTrousers,
} from '../src/draft/mtoc/plainTopTrousers';
import {
  backCrossingEdges,
  draftPlainTopTrouserPieces,
  flyCrossingEdges,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from '../src/draft/mtoc/plainTopTrouserPieces';
import { buildPlainTopSeatSeam } from '../src/draft/mtoc/plainTopSeatSeam';
import { forkBreakDeg } from '../src/draft/seatSeam';
import { breakAcross, sewnFlat } from '../src/draft/joins';
import { dist, sub } from '../src/geom/vec';
import { startTangent } from '../src/draft/seams';
import { formatInches } from '../src/units';
import {
  printFooter,
  printHeader,
  printInseamLengths,
  printJoins,
  printSeatHollow,
  printPoints,
  printSeams,
  printWaistCrossing,
  runLength,
  section,
  type TableDraft,
} from './draftTable';

const m: Measures = PLAIN_TOP_EXAMPLE_MEASURES;
const { points, d } = draftPlainTopTrousers(m);
const { seams } = draftPlainTopTrouserPieces(m);

const table: TableDraft<(typeof PLAIN_TOP_TROUSER_POINTS)[number]['id'], typeof d> = {
  title: 'PLAIN-TOP TROUSERS',
  diagram: 'MTOC Diagram 2 (Vol. I, p. 51)',
  source: 'src/draft/mtoc/plainTopTrousers.ts',
  measures: m,
  derived: d,
  points,
  defs: PLAIN_TOP_TROUSER_POINTS,
  seams,
  origin:
    '0 is at the origin, at the foot of the main construction line 0-1-2 — which stands at the\n' +
    'SIDE SEAM, so the fork extends away from it and every x is negative.',
};

printHeader(table);
printPoints(table);
printSeams(table);

const seat = buildPlainTopSeatSeam(points, inseamEdges(points, seams));
const sideJoin = sideSeamJoinSides(points, seams);
const waist = waistCrossingEdges(points, seams);
const fly = flySeamJoinSides(points, seams);
const flyEdges = flyCrossingEdges(points, seams);
const back = seatSeamJoinSides(points, seams);
const backEdges = backCrossingEdges(points, seams);

printJoins([
  { at: 'inseam, at the fork (5 = 23)', crossing: 'crotch line', deg: forkBreakDeg(seat), note: 'built as one curve' },
  {
    at: 'side seam, at the waist (11 = 28)',
    crossing: 'waistline',
    deg: breakAcross(waist.arriving, waist.leaving, sewnFlat(sideJoin.onto, sideJoin.moving)),
    note: 'built to a shared tangent',
  },
  {
    at: "fly seam, at the waist (6 = 6')",
    crossing: 'waistline',
    deg: breakAcross(flyEdges.arriving, flyEdges.leaving, sewnFlat(fly.onto, fly.moving)),
    note: 'a right angle already — 6 to 11 is level, the fly seam vertical at 6',
  },
  {
    at: "seat seam, at the waist (C = C')",
    crossing: 'waistline',
    deg: breakAcross(backEdges.arriving, backEdges.leaving, sewnFlat(back.onto, back.moving)),
    note: 'the fishtail forks here — that is the fork, not a corner',
  },
]);

printWaistCrossing({
  sides: sideJoin,
  // 6 to 11 is dead level on this draft, so its chord is its bearing anywhere.
  topInto: sub(points['6'], points['11']),
  underInto: startTangent(waist.leaving.start, waist.leaving.segments),
  corner: points['11'],
  cornerName: '11',
  toward: points['6'],
  // Not an error here, and this is the one place the MTOC construction reads
  // differently from every CPG one. The underside's waist corner is the topside's
  // **swept about 19**, so the two side seams leave their corners exactly the sweep
  // angle apart in drafting space — and `sewnFlat` turns one onto the other when the
  // pieces are put together, which is why the join above still comes out at 0.0°.
  // Deliberately not called benign. It is six times Diagram 3's 1.24°, which this repo
  // already treats as an open question, and these two seams get sewn to each other.
  bearingNote:
    ' — OPEN. The underside\'s seam is fixed by two different devices at its two ends:' +
    '\n  27 by the sweep about 19 (making 19->27 equal 19->10 exactly), 26 by the seat measure,' +
    '\n  landing 1/8in further from 19 than the topside\'s 8 does. See §8 of the reading doc.',
});

printInseamLengths(table);

// -- what only this draft has to answer for -----------------------------------
//
// Two figures the book states and the code has to produce rather than consume, and
// one arithmetic that has to close. None of them is checkable by looking at the
// outline, which is the whole reason they are printed.
section('WHAT THE BOOK STATES AND THIS DRAFT HAS TO PRODUCE');

printSeatHollow({
  seam: seat.underside,
  line: { a: points['21'], b: points['L'] },
  toward: points['26'],
  at: 'L',
  belowY: points['L'].y,
  seatLineY: points['7'].y,
  stated: 0.5,
  quote: '"The seam is hollowed about ½in. behind the line below point L and kept on a gradual curve to 23."',
});

// "G from 28 is about 3½in." is measured along the top edge. G is placed on the
// 28-to-F chord, so what has to be true for that to be the same measurement is that
// the edge between them is straight — which it is, everywhere except the last stretch,
// where the waistline blend puts its 4.5°. This is the difference that costs.
{
  const walked = runLength(waist.leaving.start, [waist.leaving.segments[0]!]);
  console.log(
    `\n  the dart's upper tip: G is placed 3½in from 28 along the 28-F chord, and the drawn` +
      `\n  edge walks ${formatInches(walked)} to reach it — ${formatInches(Math.abs(walked - 3.5))} apart, so the chord IS the measurement` +
      `\n  along the edge and there is nothing circular in placing G by it.`,
  );
}

// The side seams are sewn to each other, so §4 wants them the same length. Only the
// inseams are printed by the shared table, and on this draft the side seams have a
// story of their own worth telling — see the report.
{
  const top = runLength(points['11'], [
    { kind: 'line' as const, to: points['10'] },
    ...seams['topside side seam']!.segments,
  ]);
  const under = runLength(points['28'], [
    { kind: 'line' as const, to: points['27'] },
    ...seams['underside side seam']!.segments,
  ]);
  console.log(
    `\n  side seams  topside ${formatInches(top)}   underside ${formatInches(under)}` +
      `   ${Math.abs(top - under) < 1 / 64 ? 'MATCH' : `MISMATCH by ${formatInches(Math.abs(top - under))}`}` +
      `\n          The sweep about 19 makes |19-27| equal |19-10| exactly, so the waist corners match;` +
      `\n          26 is fixed by the seat measure instead, and lands ${formatInches(Math.abs(dist(points['19'], points['26']) - dist(points['19'], points['8'])))} further from 19 than 8 is.` +
      `\n          Same shape of gap as the inseams', and from the same cause.`,
  );
}

// The waist has to add up (§6 step 7). The total is the book's own ½ waist plus 2in —
// see `WAIST_TOTAL_OVER_HALF`.
{
  const topsideWaist = dist(points['9'], points['10']);
  const undersideWaist = dist(points['D'], points['27']);
  const total = topsideWaist + undersideWaist;
  console.log(
    `\n  waist   topside 9-10 ${formatInches(topsideWaist)} + underside D-27 ${formatInches(undersideWaist)}` +
      ` = ${formatInches(total)}` +
      `\n          half the waist ${formatInches(m.waist / 2)}, less ½in of dart and four ¼in seams,` +
      ` leaves ${formatInches(total - m.waist / 2 - 0.5 - 1)} over` +
      `\n          — wearing ease, not slack: a plain top is worn with braces and hangs from the` +
      `\n          shoulders. Diagram 1 leaves the same ½in; Diagram 3, with its own waistband,` +
      `\n          adds up exactly.`,
  );

  const topsideSeat = dist(points['7'], points['8']);
  const undersideSeat = dist(points['L'], points['26']);
  console.log(
    `\n  seat    topside 7-8 ${formatInches(topsideSeat)} + underside L-26 ${formatInches(undersideSeat)}` +
      ` = ${formatInches(topsideSeat + undersideSeat)}` +
      `\n          against half the seat plus 2½in = ${formatInches(m.seat / 2 + 2.5)}, which is the figure the book states.\n`,
  );
}

printFooter(table);
