/**
 * Print the First Course pleated-top-and-waistband draft's interpretation table —
 * A First Course in Gentlemen's Garment Cutting, pp. 14–16.
 *
 * `draftTable.ts` says what the table is for. What is here is this draft's own: the
 * four join landmarks, and the two arithmetics that have to close — the waist, which
 * on a banded draft has to come out at the band's own length, and the pleats, which
 * are added in one instruction and taken back in another.
 *
 *   npm run draft:table:fc-pleated
 */

import type { Measures } from '../src/draft/measures';
import { SEAM_ALLOWANCE } from '../src/draft/measures';
import {
  BAND_WIDTH,
  DART_WIDTH,
  FC_PLEATED_EXAMPLE_MEASURES,
  FC_PLEATED_POINTS,
  FRONT_PLEAT,
  REAR_PLEAT,
  draftFcPleatedTrousers,
} from '../src/draft/firstCourse/pleatedTrousers';
import {
  backCrossingEdges,
  draftFcPleatedPieces,
  flyCrossingEdges,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from '../src/draft/firstCourse/pleatedTrouserPieces';
import { buildFcPleatedSeatSeam } from '../src/draft/firstCourse/pleatedSeatSeam';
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
  section,
  type TableDraft,
} from './draftTable';

const m: Measures = FC_PLEATED_EXAMPLE_MEASURES;
const { points, d } = draftFcPleatedTrousers(m);
const { seams } = draftFcPleatedPieces(m);

const table: TableDraft<(typeof FC_PLEATED_POINTS)[number]['id'], typeof d> = {
  title: 'PLEATED TOPS AND WAISTBAND',
  diagram: "A First Course in Gentlemen's Garment Cutting, the plates on pp. 15 and 16",
  source: 'src/draft/firstCourse/pleatedTrousers.ts',
  measures: m,
  derived: d,
  points,
  defs: FC_PLEATED_POINTS,
  seams,
  origin:
    '0 is at the origin, at the foot of the main construction line 0-1-2, which stands at the\n' +
    'SIDE SEAM. The top line 2 is the sideseam plus ½in LESS the waistband, so it sits at the\n' +
    'natural waist rather than above it — which is why this draft has no separate waist line.\n' +
    'The waistband is drafted in the same space, 3in below the bottom line, and moved clear\n' +
    'of the two shaped pieces when the outlines are built.',
};

printHeader(table);
printPoints(table);
printSeams(table);

const seat = buildFcPleatedSeatSeam(points, inseamEdges(points, seams));
const sideJoin = sideSeamJoinSides(points, seams);
const waist = waistCrossingEdges(points, seams);
const fly = flySeamJoinSides(points, seams);
const flyEdges = flyCrossingEdges(points, seams);
const back = seatSeamJoinSides(points, seams);
const backEdges = backCrossingEdges(points, seams);

printJoins([
  { at: 'inseam, at the fork (5 = 21)', crossing: 'crotch line', deg: forkBreakDeg(seat), note: 'built as one curve' },
  {
    at: 'side seam, at the waist (16 = 24)',
    crossing: 'waistline',
    deg: breakAcross(waist.arriving, waist.leaving, sewnFlat(sideJoin.onto, sideJoin.moving)),
    note: 'built to a shared tangent',
  },
  {
    at: "fly seam, at the waist (6 = 6')",
    crossing: 'waistline',
    deg: breakAcross(flyEdges.arriving, flyEdges.leaving, sewnFlat(fly.onto, fly.moving)),
    note: 'a right angle already — 6 to 16 is level, the front fall vertical at 6',
  },
  {
    at: "seat seam, at the waist (20 = 20')",
    crossing: 'waistline',
    deg: breakAcross(backEdges.arriving, backEdges.leaving, sewnFlat(back.onto, back.moving)),
    note: 'no fishtail — the seam is sewn right up to 20, so this is a real corner',
  },
]);

printWaistCrossing({
  sides: sideJoin,
  // 6 to 16 is dead level on this draft, so its chord is its bearing anywhere.
  topInto: sub(points['6'], points['16']),
  underInto: startTangent(waist.leaving.start, waist.leaving.segments),
  corner: points['16'],
  cornerName: '16',
  toward: points['6'],
});

printInseamLengths(table);

section('WHAT THE BOOK STATES AND THIS DRAFT HAS TO PRODUCE');

// The waist, and on a banded draft it has to close against the band rather than
// leave the plain top's ½in of wearing ease. That is the check this draft exists to
// pass, and it is the strongest one available because the band's length is stated
// independently — "2 from 1 is half the waist measure plus ½in."
{
  const topsideTop = dist(points['6'], points['16']);
  const undersideTop = dist(points['20'], points['24']);
  const pleats = FRONT_PLEAT + REAR_PLEAT;
  const seamsOut = 4 * SEAM_ALLOWANCE;
  const finished = topsideTop + undersideTop - pleats - DART_WIDTH - seamsOut;
  const band = dist(points['wb1'], points['wb2']);
  console.log(
    `\n  waist   topside 6-16 ${formatInches(topsideTop)} + underside 20-24 ${formatInches(undersideTop)}` +
      ` = ${formatInches(topsideTop + undersideTop)}` +
      `\n          less the two pleats ${formatInches(pleats)}, the ½in dart and four ¼in seams` +
      ` = ${formatInches(finished)} finished` +
      `\n          the band's own length, 1 to 2, is ${formatInches(band)} — "half the waist measure plus ½in."` +
      `\n          ${Math.abs(finished - band) < 1 / 64 ? 'THEY MATCH' : `OUT by ${formatInches(Math.abs(finished - band))}`}, which is the check this draft exists to pass: the top of` +
      `\n          the trouser and the band it is sewn to are two independently stated figures` +
      `\n          and they have to be the same length. The plain top leaves ½in of wearing ease` +
      `\n          instead, because it is worn with braces and has no band to answer to.`,
  );
}

// The pleat allowance is added at 16 and referenced again by the pleat marks. One
// constant, two uses, and if they ever disagree the waist above stops closing —
// which is the point of printing both.
{
  const stated = m.waist / 4 + FRONT_PLEAT + REAR_PLEAT + 0.25;
  const drawn = dist(points['6'], points['16']);
  const frontDrawn = dist(points['B'], points['C']);
  const rearDrawn = dist(points['D'], points['E']);
  console.log(
    `\n  pleats  6-16 is ¼ waist ${formatInches(m.waist / 4)} + the two pleats ${formatInches(FRONT_PLEAT + REAR_PLEAT)} + ¼in = ${formatInches(stated)}` +
      `\n          the drawn edge measures ${formatInches(drawn)}` +
      `   ${Math.abs(drawn - stated) < 1 / 64 ? 'AGREES' : `OUT by ${formatInches(Math.abs(drawn - stated))}`}` +
      `\n          and the two folds on it measure ${formatInches(frontDrawn)} and ${formatInches(rearDrawn)}` +
      `   ${Math.abs(frontDrawn + rearDrawn - (FRONT_PLEAT + REAR_PLEAT)) < 1 / 64 ? 'AGREE' : 'DISAGREE'}` +
      `\n          — the same figure referenced twice, which is what has to hold. NOTE the book` +
      `\n          prints "the distance along the top from 2 to 16"; it is read as from 6, and the` +
      `\n          argument is in docs/sources/first-course/README.md. Measured from 2 the span` +
      `\n          would be ${formatInches(dist(points['2'], points['16']))}.`,
  );
}

// The band's own arithmetic: the depth is stated as the finished width plus two
// seams, so the seam allowance is given by arithmetic rather than assumed.
{
  const depth = dist(points['wb1'], points['wb3']);
  console.log(
    `\n  band    drafted ${formatInches(depth)} deep — "the desired width of band plus two seams" — for a` +
      `\n          finished width of ${formatInches(BAND_WIDTH)}. That leaves ${formatInches((depth - BAND_WIDTH) / 2)} a side, which is this repo's` +
      `\n          SEAM_ALLOWANCE (${formatInches(SEAM_ALLOWANCE)}) ${Math.abs((depth - BAND_WIDTH) / 2 - SEAM_ALLOWANCE) < 1 / 64 ? 'exactly' : 'NOT exactly'} — the` +
      `\n          ¼in stated by arithmetic instead of being the tailor's ruling.` +
      `\n          The trouser gives the same ${formatInches(BAND_WIDTH)} back at point 2, so the rise closes.\n`,
  );
}

printFooter(table);
