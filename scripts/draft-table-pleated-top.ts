/**
 * Print the Pleated-Top Trousers draft's interpretation table — MTOC Diagram 3.
 *
 * `draftTable.ts` says what the table is for and what each column means. What is
 * here is only what is this draft's: which points name each join, that the pleat
 * allowance pushes four points past the main construction line, and the totals
 * the book states that the code has to produce rather than consume.
 *
 *   npm run draft:table:pleated-top
 */

import type { Measures } from '../src/draft/measures';
import {
  bandEndGeometry,
  PLEATED_TOP_EXAMPLE_MEASURES,
  PLEATED_TOP_TROUSER_POINTS,
  REAR_PLEAT,
  draftPleatedTopTrousers,
} from '../src/draft/mtoc/pleatedTopTrousers';
import {
  backCrossingEdges,
  draftPleatedTopTrouserPieces,
  flyCrossingEdges,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from '../src/draft/mtoc/pleatedTopTrouserPieces';
import { buildPleatedTopSeatSeam } from '../src/draft/mtoc/pleatedTopSeatSeam';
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
  printPoints,
  printSeams,
  printWaistCrossing,
  runLength,
  section,
  type TableDraft,
} from './draftTable';

const m: Measures = PLEATED_TOP_EXAMPLE_MEASURES;
const { points, d } = draftPleatedTopTrousers(m);
const { seams } = draftPleatedTopTrouserPieces(m);

const table: TableDraft<(typeof PLEATED_TOP_TROUSER_POINTS)[number]['id'], typeof d> = {
  title: 'PLEATED-TOP TROUSERS',
  diagram: 'MTOC Diagram 3 (Vol. I, p. 54)',
  source: 'src/draft/mtoc/pleatedTopTrousers.ts',
  measures: m,
  derived: d,
  points,
  defs: PLEATED_TOP_TROUSER_POINTS,
  seams,
  origin:
    '0 is at the origin, at the foot of the main construction line 0-1-2 — the SIDE SEAM, as on\n' +
    'the plain-top. The pleat allowance pushes 17, 18, 22 and 24 PAST it into positive x, which\n' +
    'no plain-top point does. The waistband is its own little frame below the bottom line.',
};

printHeader(table);
printPoints(table);
printSeams(table);

const seat = buildPleatedTopSeatSeam(points, inseamEdges(points, seams));
const sideJoin = sideSeamJoinSides(points, seams);
const waist = waistCrossingEdges(points, seams);
const fly = flySeamJoinSides(points, seams);
const flyEdges = flyCrossingEdges(points, seams);
const back = seatSeamJoinSides(points, seams);
const backEdges = backCrossingEdges(points, seams);

printJoins([
  { at: 'inseam, at the fork (5 = 21)', crossing: 'crotch line', deg: forkBreakDeg(seat), note: 'built as one curve' },
  {
    at: 'side seam, at the waist (17 = 22)',
    crossing: 'waistline',
    deg: breakAcross(waist.arriving, waist.leaving, sewnFlat(sideJoin.onto, sideJoin.moving)),
    note: 'built to a shared tangent',
  },
  {
    at: "fly seam, at the waist (6 = 6')",
    crossing: 'waistline',
    deg: breakAcross(flyEdges.arriving, flyEdges.leaving, sewnFlat(fly.onto, fly.moving)),
    note: 'a right angle already — 6 to 17 is level, the front edge vertical at 6',
  },
  {
    at: "seat seam, at the waist (20 = 20')",
    crossing: 'waistline',
    deg: breakAcross(backEdges.arriving, backEdges.leaving, sewnFlat(back.onto, back.moving)),
    note: 'no fishtail on a banded draft — sewn to 20, the seam start pinned square to the braces top',
  },
]);

printWaistCrossing({
  sides: sideJoin,
  // 6 to 17 is dead level on this draft, so its chord is its bearing anywhere.
  topInto: sub(points['6'], points['17']),
  underInto: startTangent(waist.leaving.start, waist.leaving.segments),
  corner: points['17'],
  cornerName: '17',
  toward: points['6'],
});

printInseamLengths(table);

// -- what only this draft has to answer for -----------------------------------
section('WHAT THE BOOK STATES AND THIS DRAFT HAS TO PRODUCE');

// The pleats: stated once as a total and twice as a split, and the split is also
// drawn (C to D, and the rear pleat "divided at" E).
{
  const cd = dist(points['C'], points['D']);
  console.log(
    `\n  pleats  front C-D ${formatInches(cd)} + rear ${formatInches(REAR_PLEAT)}` +
      ` = ${formatInches(cd + REAR_PLEAT)} against the stated 3in — and 16-17 spans ${formatInches(
        dist(points['16'], points['17']),
      )}`,
  );
}

// Both underside totals are the book's own figures, measured to the construction
// points ("not to 17 / not to 18, which include pleat allowances").
{
  const topsideWaist = dist(points['6'], points['16']);
  const undersideWaist = dist(points['23'], points['22']);
  const total = topsideWaist + undersideWaist;
  console.log(
    `\n  waist   topside 6-16 ${formatInches(topsideWaist)} + underside 23-22 ${formatInches(undersideWaist)}` +
      ` = ${formatInches(total)} against ½ waist + 2in = ${formatInches(m.waist / 2 + 2)}` +
      `\n          less the ½in dart and four ¼in seams leaves ${formatInches(total - m.waist / 2 - 0.5 - 1)} over —` +
      `\n          NOT the exact closure CPG's banded Diagram 3 has (its 2in is 1in dart + 1in seams).` +
      `\n          Either this dart is meant wider, or the ½in is ease under the band. On the question list.`,
  );

  const topsideSeat = dist(points['7'], points['A']);
  const undersideSeat = dist(points['L'], points['24']);
  console.log(
    `\n  seat    topside 7-A ${formatInches(topsideSeat)} + underside L-24 ${formatInches(undersideSeat)}` +
      ` = ${formatInches(topsideSeat + undersideSeat)}` +
      ` against ½ seat + 2½in = ${formatInches(m.seat / 2 + 2.5)} — the plain-top's own figure`,
  );
}

// The side seams are sewn to each other, so §4 wants them the same length.
{
  const top = runLength(points['17'], seams['topside side seam']!.segments);
  const under = runLength(points['22'], seams['underside side seam']!.segments);
  console.log(
    `\n  side seams  topside ${formatInches(top)}   underside ${formatInches(under)}` +
      `   ${Math.abs(top - under) < 1 / 64 ? 'MATCH' : `MISMATCH by ${formatInches(Math.abs(top - under))}`}` +
      `\n          The seat sweep about 15 makes |15-24| equal |15-18| exactly; the waist end at 22 is` +
      `\n          fixed by the tape from 23 instead, so any gap is that device's, as on every draft here.`,
  );
}

// The band: its drafted depth is the finished width plus two seams, its length
// carries the ½in the topside's waist dropped when it went net, and the far
// edge arrives at 5 square on the end — the tailor's right angle.
{
  const { toward5, arrivalAt5 } = bandEndGeometry(points['wb0'], points['wb1']);
  const cornerDeg = (Math.acos(toward5.x * arrivalAt5.x + toward5.y * arrivalAt5.y) * 180) / Math.PI;
  console.log(
    `\n  band    drafted ${formatInches(dist(points['wb0'], points['wb4']))} deep = 1¾in finished + two ¼in seams` +
      `\n          length to the closure ${formatInches(dist(points['wb0'], points['wb1']))} = ½ waist + ½in` +
      `\n          sprung end 2-5 ${formatInches(dist(points['wb2'], points['wb5']))} against the 0-end's ${formatInches(dist(points['wb0'], points['wb4']))} — smaller, as the tailor expected` +
      `\n          corner at 5: ${cornerDeg.toFixed(1)}° — the far edge lands square on the end, "a right angle to the 5-2 line"\n`,
  );
}

printFooter(table);
