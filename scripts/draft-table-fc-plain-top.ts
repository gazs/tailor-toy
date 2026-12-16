/**
 * Print the First Course plain-top trousers draft's interpretation table —
 * A First Course in Gentlemen's Garment Cutting, pp. 12–13.
 *
 * `draftTable.ts` says what the table is for and what each column means. What is
 * here is only what is this draft's: which points name each join, that the origin is
 * at the foot of a construction line standing at the **side seam** rather than at
 * the fly, and the three arithmetics the book states and the code has to produce
 * rather than consume.
 *
 *   npm run draft:table:fc-plain-top
 */

import type { Measures } from '../src/draft/measures';
import {
  DART_LENGTH,
  DART_MOUTH_AT_28,
  DART_WIDTH,
  FC_PLAIN_TOP_EXAMPLE_MEASURES,
  FC_PLAIN_TOP_POINTS,
  draftFcPlainTopTrousers,
} from '../src/draft/firstCourse/plainTopTrousers';
import {
  backCrossingEdges,
  draftFcPlainTopPieces,
  flyCrossingEdges,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from '../src/draft/firstCourse/plainTopTrouserPieces';
import { buildFcPlainTopSeatSeam } from '../src/draft/firstCourse/plainTopSeatSeam';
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

const m: Measures = FC_PLAIN_TOP_EXAMPLE_MEASURES;
const { points, d } = draftFcPlainTopTrousers(m);
const { seams } = draftFcPlainTopPieces(m);

const table: TableDraft<(typeof FC_PLAIN_TOP_POINTS)[number]['id'], typeof d> = {
  title: 'PLAIN TOPS AND BOTTOMS',
  diagram: "A First Course in Gentlemen's Garment Cutting, the plate on p. 13",
  source: 'src/draft/firstCourse/plainTopTrousers.ts',
  measures: m,
  derived: d,
  points,
  defs: FC_PLAIN_TOP_POINTS,
  seams,
  origin:
    '0 is at the origin, at the foot of the main construction line 0-1-2 — which stands at the\n' +
    'SIDE SEAM, so the fork extends away from it and every x is negative. MTOC\'s plain-top has\n' +
    'the same frame; all three CPG drafts hang on a vertical at the fly instead.',
};

printHeader(table);
printPoints(table);
printSeams(table);

const seat = buildFcPlainTopSeatSeam(points, inseamEdges(points, seams));
const sideJoin = sideSeamJoinSides(points, seams);
const waist = waistCrossingEdges(points, seams);
const fly = flySeamJoinSides(points, seams);
const flyEdges = flyCrossingEdges(points, seams);
const back = seatSeamJoinSides(points, seams);
const backEdges = backCrossingEdges(points, seams);

printJoins([
  { at: 'inseam, at the fork (5 = 19)', crossing: 'crotch line', deg: forkBreakDeg(seat), note: 'built as one curve' },
  {
    at: 'side seam, at the waist (11 = 26)',
    crossing: 'waistline',
    deg: breakAcross(waist.arriving, waist.leaving, sewnFlat(sideJoin.onto, sideJoin.moving)),
    note: 'built to a shared tangent',
  },
  {
    at: "fly seam, at the waist (6 = 6')",
    crossing: 'waistline',
    deg: breakAcross(flyEdges.arriving, flyEdges.leaving, sewnFlat(fly.onto, fly.moving)),
    note: 'a right angle already — 6 to 11 is level, the front fall vertical at 6',
  },
  {
    at: "seat seam, at the waist (B = B')",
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
});

printInseamLengths(table);

// -- what only this draft has to answer for -----------------------------------
//
// Three arithmetics the book states and the code has to produce rather than
// consume, and one shaping figure no point is placed by. None of them is checkable
// by looking at the outline, which is the whole reason they are printed.
section('WHAT THE BOOK STATES AND THIS DRAFT HAS TO PRODUCE');

{
  const topsideWaist = dist(points['7'], points['10']);
  const undersideWaist = dist(points['C'], points['25']);
  const total = topsideWaist + undersideWaist;
  const stated = m.waist / 2 + 2;
  console.log(
    `\n  waist   topside 7-10 ${formatInches(topsideWaist)} + underside C-25 ${formatInches(undersideWaist)}` +
      ` = ${formatInches(total)}` +
      `\n          against the stated half the waist plus 2in = ${formatInches(stated)}` +
      `   ${Math.abs(total - stated) < 1 / 64 ? 'CLOSES' : `OUT by ${formatInches(Math.abs(total - stated))}`}` +
      `\n          half the waist ${formatInches(m.waist / 2)}, less the dart's ${formatInches(DART_WIDTH)} where the waistline crosses it` +
      `\n          and four ¼in seams, leaves ${formatInches(total - m.waist / 2 - DART_WIDTH - 1)} over` +
      `\n          — wearing ease, not slack. This book says why from the measuring end (p. 7):` +
      `\n          the waist "is not drawn tightly for trousers to be worn with braces … the measure` +
      `\n          is taken over the trousers". A plain top hangs from the shoulders. MTOC's plain-top` +
      `\n          and CPG Diagram 1 both leave the same ½in; the pleated drafts, which have their own` +
      `\n          waistband, close exactly.` +
      `\n          NOTE which opening is omitted. Tailor-confirmed: "when measuring up the waist of` +
      `\n          the draft you would omit this amount" — a dart's opening is suppression wherever` +
      `\n          you meet it. The WAISTLINE crosses this dart at its belly and omits the stated ½in,` +
      `\n          which is the figure above; the TOP EDGE crosses it at 28 and omits ${formatInches(DART_MOUTH_AT_28)} instead.` +
      `\n          On this draft those are two different edges of two different lengths, the band` +
      `\n          being grown on. On the pleated drafts they are one edge and one amount.`,
  );

  const topsideSeat = dist(points['8'], points['12']);
  const undersideSeat = dist(points['22'], points['27']);
  const seatTotal = topsideSeat + undersideSeat;
  const seatStated = m.seat / 2 + 2.25;
  console.log(
    `\n  seat    topside 8-12 ${formatInches(topsideSeat)} + underside 22-27 ${formatInches(undersideSeat)}` +
      ` = ${formatInches(seatTotal)}` +
      `\n          against the stated half the seat plus 2¼in = ${formatInches(seatStated)}` +
      `   ${Math.abs(seatTotal - seatStated) < 1 / 64 ? 'CLOSES' : `OUT by ${formatInches(Math.abs(seatTotal - seatStated))}`}` +
      `\n          The topside's 8-12 comes to ½ scale exactly — a quarter of the seat — which is` +
      `\n          what CPG's 3-6 and MTOC's 7-8 also come to. Three books, one width.`,
  );

  const knee = dist(points['15'], points['16']) + dist(points['20'], points['16']);
  console.log(
    `\n  knee    topside 15-16 ${formatInches(dist(points['15'], points['16']))}` +
      ` + underside 20-16 ${formatInches(dist(points['20'], points['16']))} = ${formatInches(knee)}` +
      `\n          against the knee measure ${formatInches(m.knee)} plus four ¼in turnings = ${formatInches(m.knee + 1)}` +
      `   ${Math.abs(knee - (m.knee + 1)) < 1 / 64 ? 'CLOSES' : `OUT by ${formatInches(Math.abs(knee - (m.knee + 1)))}`}` +
      `\n          — which is what makes "20 from 15 … is 1in.; this makes allowance for the seams"` +
      `\n          come out. Note the book calls the inch an ALLOWANCE where the tailor has settled` +
      `\n          it for CPG and MTOC as WIDTH. The amounts add up either way; the wording is` +
      `\n          this book's own and is left as printed.`,
  );
}

printSeatHollow({
  seam: seat.underside,
  line: { a: points['23'], b: points['22'] },
  toward: points['27'],
  at: '22',
  belowY: points['22'].y,
  seatLineY: points['8'].y,
  stated: 0.375,
  quote: '"…hollowing about ⅜in. behind the line below 22, as indicated."',
});

// "G from 28 is about 3½in" was MTOC's version of this check; here the figure is
// ⅙ scale + ¼in and the point is 28. It is measured along the top edge, and 28 is
// placed on the 26-to-F chord, so what has to be true for those to be the same
// measurement is that the edge between them is straight — which it is, everywhere
// except the last stretch, where the waistline blend puts its correction.
{
  const walked = runLength(waist.leaving.start, [waist.leaving.segments[0]!]);
  const stated = d.scale / 6 + 0.25;
  // The edge stops at the mouth's NEAR corner, half the mouth short of 28 itself.
  const expected = stated - DART_MOUTH_AT_28 / 2;
  console.log(
    `\n  the dart's upper end: 28 is placed ${formatInches(stated)} from 26 along the 26-F chord. The drawn` +
      `\n  edge walks ${formatInches(walked)} from 26 to the near side of the dart's mouth, which is half the` +
      `\n  mouth — ${formatInches(DART_MOUTH_AT_28 / 2)} — short of 28, so it should measure ${formatInches(expected)}:` +
      `   ${Math.abs(walked - expected) < 1 / 64 ? 'AGREES' : `OUT by ${formatInches(Math.abs(walked - expected))}`}` +
      `\n  The chord IS the measurement along the edge, and there is nothing circular in placing 28 by it.`,
  );
}

// The dart is a fish with a mouth, and where its belly falls is a construction
// rather than a figure. Printing the two candidate readings side by side is what
// settles it — see `dartBellyAt` in the pieces file.
{
  const axis = sub(points['3'], points['28']);
  const len = Math.hypot(axis.x, axis.y);
  const alongTo = (q: { x: number; y: number }): number =>
    ((q.x - points['28'].x) * axis.x + (q.y - points['28'].y) * axis.y) / len;
  // How far down the dart the rival reading — the horizontal squared from 7 — puts
  // the belly. The tape C-25 is the reading taken; `bellyPoint` is where it lands.
  const t = (points['7'].y - points['28'].y) / (axis.y / len);
  console.log(
    `\n  the dart's belly: "is opened ½in. at the waist line", and the book draws two lines it` +
      `\n  could mean. Read as the underside's own waistline C-25 — the line the waist measure is` +
      `\n  applied along, which is the tailor's definition and MTOC's construction — the belly falls` +
      `\n  ${formatInches(alongTo(bellyPoint()))} down a ${formatInches(DART_LENGTH)} dart, closing at ${halfAngle(alongTo(bellyPoint())).toFixed(1)}° a side.` +
      `\n  Read as the horizontal squared from 7 it would fall ${formatInches(t)} down, ${formatInches(DART_LENGTH - t)} from the point,` +
      `\n  closing at ${halfAngle(t).toFixed(1)}° — a wedge nobody draws. The prediction was made before the` +
      `\n  measurement (docs/mistakes.md §12c) and it is what rules the second reading out.\n`,
  );
}

printFooter(table);

/** Where the dart is widest, recomputed here so the table does not import the pieces' internals. */
function bellyPoint(): { x: number; y: number } {
  const dir = sub(points['3'], points['28']);
  const line = sub(points['25'], points['C']);
  const denom = dir.x * line.y - dir.y * line.x;
  const s = ((points['C'].x - points['28'].x) * line.y - (points['C'].y - points['28'].y) * line.x) / denom;
  return { x: points['28'].x + dir.x * s, y: points['28'].y + dir.y * s };
}

/** How steeply a ½in-wide dart closes, given how far its belly is from its point. */
function halfAngle(bellyAt: number): number {
  return (Math.atan2(DART_WIDTH / 2, DART_LENGTH - bellyAt) * 180) / Math.PI;
}
