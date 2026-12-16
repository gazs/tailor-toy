/**
 * Print the First Course plus-fours draft's interpretation table —
 * A First Course in Gentlemen's Garment Cutting, Diagram 1, pp. 32–35.
 *
 * `draftTable.ts` says what the table is for. What is here is this draft's own: the
 * frame (the origin is on the **fork line**, not at the foot of a vertical), the four
 * join landmarks, and the four things the book states that the code has to produce —
 * the waist, the seat line's right angle, the bottom's gathering width, and the leg
 * that is a bag rather than a taper.
 *
 *   npm run draft:table:fc-plus-fours
 */

import {
  FC_PLUS_FOURS_EXAMPLE_MEASURES,
  FC_PLUS_FOURS_POINTS,
  FRONT_PLEAT,
  FULLNESS,
  OVERLAP,
  REAR_PLEAT,
  UNDERSIDE_FULLNESS,
  draftFcPlusFours,
  type FcPlusFoursMeasures,
} from '../src/draft/firstCourse/plusFoursTrousers';
import {
  backCrossingEdges,
  draftFcPlusFoursPieces,
  flyCrossingEdges,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from '../src/draft/firstCourse/plusFoursTrouserPieces';
import { buildFcPlusFoursSeatSeam } from '../src/draft/firstCourse/plusFoursSeatSeam';
import { forkBreakDeg } from '../src/draft/seatSeam';
import { breakAcross, breakDeg, sewnFlat } from '../src/draft/joins';
import { dist, sub } from '../src/geom/vec';
import { startTangent } from '../src/draft/seams';
import { formatInches } from '../src/units';
import { runLength as runOf } from '../src/geom/arclen';
import { smallBelowFork } from '../src/draft/firstCourse/bookRules';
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

const m: FcPlusFoursMeasures = FC_PLUS_FOURS_EXAMPLE_MEASURES;
const { points, d } = draftFcPlusFours(m);
const { seams } = draftFcPlusFoursPieces(m);

const table: TableDraft<(typeof FC_PLUS_FOURS_POINTS)[number]['id'], typeof d, FcPlusFoursMeasures> = {
  title: 'PLUS FOURS — MODERATE STYLE',
  diagram: "A First Course in Gentlemen's Garment Cutting, Diagram 1, p. 33",
  source: 'src/draft/firstCourse/plusFoursTrousers.ts',
  measures: m,
  derived: d,
  points,
  defs: FC_PLUS_FOURS_POINTS,
  seams,
  origin:
    'O is the origin, and it sits ON THE FORK LINE at the side-seam end — not at the foot of a\n' +
    'vertical, which is where both trouser drafts in this book put theirs. So y = 0 is the fork,\n' +
    'the waist is above it and the leg below, and the only things right of the origin are the\n' +
    'fullness struck out for the leg (14, 20) and the two side-seam corners.\n' +
    'The waistband and the garter are drafted in the same space, below the bottom line, and\n' +
    'moved clear of the shaped pieces when the outlines are built.',
};

printHeader(table);
printPoints(table);
printSeams(table);

const seat = buildFcPlusFoursSeatSeam(points, inseamEdges(points, seams));
const sideJoin = sideSeamJoinSides(points, seams);
const waist = waistCrossingEdges(points, seams);
const fly = flySeamJoinSides(points, seams);
const flyEdges = flyCrossingEdges(points, seams);
const back = seatSeamJoinSides(points, seams);
const backEdges = backCrossingEdges(points, seams);

printJoins([
  { at: 'leg seam, at the fork (3 = 3X)', crossing: 'crotch line', deg: forkBreakDeg(seat), note: 'built as one curve' },
  {
    at: 'side seam, at the waist (7 = 19)',
    crossing: 'waistline',
    deg: breakAcross(waist.arriving, waist.leaving, sewnFlat(sideJoin.onto, sideJoin.moving)),
    note: 'built to a shared tangent',
  },
  {
    at: "fly seam, at the waist (4 = 4')",
    crossing: 'waistline',
    deg: breakAcross(flyEdges.arriving, flyEdges.leaving, sewnFlat(fly.onto, fly.moving)),
    note: 'a right angle already — 4 to 7 is level, the fall vertical at 4',
  },
  {
    at: "seat seam, at the waist (18 = 18')",
    crossing: 'waistline',
    deg: breakAcross(backEdges.arriving, backEdges.leaving, sewnFlat(back.onto, back.moving)),
    note: 'no fishtail — the band takes the top, so the seam is sewn right up to 18',
  },
]);

printWaistCrossing({
  sides: sideJoin,
  // 4 to 7 is dead level, so its chord is its bearing anywhere along it.
  topInto: sub(points['4'], points['7']),
  underInto: startTangent(waist.leaving.start, waist.leaving.segments),
  corner: points['7'],
  cornerName: '7',
  toward: points['4'],
});

printInseamLengths(table);

section('WHAT THE BOOK STATES AND THIS DRAFT HAS TO PRODUCE');

// The seat line's right angle. It is defined by a right angle rather than by two
// points, so whether the code actually produces one is
// worth measuring rather than assuming.
{
  const arm = sub(points['P'], points['15']);
  const line = sub(points['16'], points['15']);
  const deg = Math.abs(breakDeg(arm, line));
  const offVertical = (Math.atan2(Math.abs(line.x), Math.abs(line.y)) * 180) / Math.PI;
  console.log(
    `\n  the square at 15   the short arm 15-P against the seat line 15-16-17: ${deg.toFixed(2)}°` +
      `   ${Math.abs(deg - 90) < 0.01 ? 'A RIGHT ANGLE' : `OUT by ${Math.abs(deg - 90).toFixed(2)}°`}` +
      `\n          "Place the angle of the square at 15, the short arm resting on the line 15-P."` +
      `\n          P stands ½in above O, so the arm leans and the seat line leans with it: it runs` +
      `\n          ${offVertical.toFixed(1)}° off vertical, which is the book's own "the 'angle' is rather straight as` +
      `\n          compared with trousers" written as geometry. The trouser drafts draw` +
      `\n          this line through two named points instead.`,
  );
}

// The waist, and on a banded draft it has to close against the band's own length.
{
  const topsideTop = dist(points['4'], points['7']);
  const undersideTop = dist(points['18'], points['19']);
  const pleats = FRONT_PLEAT + REAR_PLEAT;
  const finished = topsideTop + undersideTop - pleats - 0.5 - 1;
  const band = dist(points['wb0'], points['wb1']);
  console.log(
    `\n  waist   topside 4-7 ${formatInches(topsideTop)} + underside 18-19 ${formatInches(undersideTop)}` +
      ` = ${formatInches(topsideTop + undersideTop)}` +
      `\n          less the two pleats ${formatInches(pleats)}, the ½in dart and four ¼in seams = ${formatInches(finished)} finished,` +
      ` which is half the waist ${formatInches(m.waist / 2)} ${Math.abs(finished - m.waist / 2) < 1 / 64 ? 'EXACTLY' : `and ${formatInches(finished - m.waist / 2)}`}` +
      `\n          the band is drafted ${formatInches(band)} long — "half the waist measure plus ½in. FOR SEAMS" — so it` +
      `\n          finishes at ${formatInches(band - 0.5)} too, its own ½in going in the two ends where the halves meet.` +
      `\n          ${Math.abs(finished - (band - 0.5)) < 1 / 64 ? 'THE TWO CLOSE' : `OUT by ${formatInches(Math.abs(finished - (band - 0.5)))}`}.` +
      `\n          Worth setting beside the pleated trousers, which reach the same place differently:` +
      `\n          there the trouser's finished top comes out ½in OVER half the waist and the band is` +
      `\n          drafted to match it as drawn. Same book, same instruction wording all but the two` +
      `\n          words "for seams", and two different places for the same half inch. A question for` +
      `\n          the tailor, and the reason both figures are printed rather than one verdict.`,
  );
}

// The leg cut open, which is the thing that makes it a plus-four rather than a
// trouser, and the two plumb lines that follow from it.
{
  const topsidePlumb = Math.abs(points['14'].x - points['13'].x);
  const undersidePlumb = Math.abs(points['20'].x - points['21'].x);
  console.log(
    `\n  the open leg   14 stands ${formatInches(FULLNESS)} outside the construction line at the fork and 13 the` +
      `\n          same at the small, so 14-13 is plumb to ${formatInches(topsidePlumb)}; 20 and 21 stand ${formatInches(UNDERSIDE_FULLNESS)} further` +
      `\n          out again and 20-21 is plumb to ${formatInches(undersidePlumb)}. That pair of ruled plumb lines is what` +
      `\n          the thigh's shape is pinned by — nothing is asked for on either stretch, and the` +
      `\n          bag below the small is whatever leaving plumb with the ruler lifted gives.` +
      `\n          No trouser draft here has anything outside the construction line at all.`,
  );
}

// The bottom, which is a gathering width and not a finished one — the one figure most
// likely to be misread as a hem width.
{
  const topsideBottom = dist(points['10'], points['11']);
  const undersideBottom = dist(points['10X'], points['22']);
  const total = topsideBottom + undersideBottom;
  console.log(
    `\n  the bottom     topside 10-11 ${formatInches(topsideBottom)} + underside 10X-22 ${formatInches(undersideBottom)} = ${formatInches(total)}` +
      `\n          against the garter measure ${formatInches(m.small)}: ${formatInches(total - m.small)} of surplus, which is ${((total / m.small - 1) * 100).toFixed(0)}% over.` +
      `\n          That is not an error. "The bottoms are generally reduced to the size of the garter` +
      `\n          by a series of small darts — or pleats … Complete reduction is not made by these,` +
      `\n          there being left a certain amount to be gradually fulled-in to the garter seam."` +
      `\n          So this is a GATHERING width. The darts are not drafted (no count, no width, no` +
      `\n          position given) and the reduction is a making-up operation.`,
  );
}

// The leg seams, which on this draft very nearly do what no other draft here manages.
{
  const top = seams['topside inseam']!;
  const under = seams['underside inseam']!;
  const walk = (run: typeof top): number[] => {
    let from = run.from === undefined ? points['10'] : typeof run.from === 'string' ? points[run.from] : run.from;
    return run.stretches.map((s) => {
      const l = runOf(from, s.segments);
      from = points[s.to];
      return l;
    });
  };
  const [topBag, topFork] = walk(top) as [number, number];
  const [underBag, underFork] = walk(under) as [number, number];
  console.log(
    `\n  the leg seams  topside bag ${formatInches(topBag)} + fork ${formatInches(topFork)} = ${formatInches(topBag + topFork)}` +
      `\n                 underside  ${formatInches(underBag)} + fork ${formatInches(underFork)} = ${formatInches(underBag + underFork)}` +
      `\n          The sweep leaves the underside's fork stretch ${formatInches(topFork - underFork)} short, exactly as it does on` +
      `\n          every other English draft here — its radius is anchored at 12, a point the` +
      `\n          underside's seam never walks from. What is different is that the bag makes it` +
      `\n          back: the underside is ¾in wider at the small and only ½in at the hem, so its bag` +
      `\n          travels further across and comes out ${formatInches(underBag - topBag)} longer. The two cancel to` +
      `\n          ${formatInches(Math.abs(topBag + topFork - underBag - underFork))} on the book's own measures, which is the only English draft in this repo` +
      `\n          whose leg seams close. It is a COINCIDENCE at these figures, not an identity —` +
      `\n          on a 32in leg the same construction leaves a thirty-second — but a thirty-second` +
      `\n          against the trousers' eighth to quarter is still a different order of thing.`,
  );
}

// The small, which is the draft's most load-bearing guess.
{
  console.log(
    `\n  the small      8 is ${formatInches(smallBelowFork(m.leg))} below the fork. The plus-fours chapter promises this figure` +
      `\n          ("location of the small position is effected during the drafting") and never gives` +
      `\n          it, and the book answers THREE WAYS elsewhere, spread half an inch:` +
      `\n            ${formatInches(m.leg / 2)}   anatomy p. 5, guide (9) — "half the length of leg"   <- IMPLEMENTED` +
      `\n            ${formatInches(m.leg / 2 + 0.25)}   Jodhpurs p. 42 — knee at ½ leg less 2in, small 2¼in below it` +
      `\n            ${formatInches(m.leg / 2 + 0.5)}   Walking Breeches p. 38 — the same, but 2½in below it` +
      `\n          NOT a seam allowance: Jodhpurs takes fork-to-small as a measure OFF THE BODY and` +
      `\n          prints it for its worked figure — 29½in inside leg, 15in fork to small — which is` +
      `\n          ½ leg + ¼ to the digit and is the one hard datum in the question. ½ leg is what is` +
      `\n          implemented, on MTOC's independent resolution of the identical range. A GUESS, and` +
      `\n          the most load-bearing one here: 9 is ${formatInches(OVERLAP)} below 8 and the garter buttons on it.\n`,
  );
}

printFooter(table);
