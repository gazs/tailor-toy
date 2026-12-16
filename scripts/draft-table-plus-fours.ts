/**
 * Print the Plus Fours draft's interpretation table — MTOC Diagram 8.
 *
 * `draftTable.ts` says what the table is for and what each column means. What is
 * here is only what is this draft's: which points name each join, that the origin
 * sits on the **fork line** at the side-seam end, and the three checks that no
 * outline can show — the check that closes the top edge, the leg's own arithmetic,
 * and the waist.
 *
 *   npm run draft:table:plus-fours
 */

import {
  FALL_OVER_DROP,
  FRONT_PLEAT,
  PLUS_FOURS_EXAMPLE_MEASURES,
  PLUS_FOURS_POINTS,
  SIDE_PLEAT,
  UNDERSIDE_WIDENING,
  WAIST_TOTAL_OVER_HALF,
  draftPlusFours,
  type PlusFoursMeasures,
} from '../src/draft/mtoc/plusFoursTrousers';
import {
  CUTS,
  CUT_EXCESS_A_SIDE,
  backCrossingEdges,
  draftPlusFoursPieces,
  flyCrossingEdges,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from '../src/draft/mtoc/plusFoursTrouserPieces';
import { buildPlusFoursSeatSeam } from '../src/draft/mtoc/plusFoursSeatSeam';
import { forkBreakDeg } from '../src/draft/seatSeam';
import { breakAcross, sewnFlat } from '../src/draft/joins';
import { dist, normalize, sub } from '../src/geom/vec';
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

const m: PlusFoursMeasures = PLUS_FOURS_EXAMPLE_MEASURES;
const { points, d } = draftPlusFours(m);
const { seams } = draftPlusFoursPieces(m);

const table: TableDraft<(typeof PLUS_FOURS_POINTS)[number]['id'], typeof d, PlusFoursMeasures> = {
  title: 'PLUS FOURS',
  diagram: 'MTOC Diagram 8 (Vol. I, p. 72)',
  source: 'src/draft/mtoc/plusFoursTrousers.ts',
  measures: m,
  derived: d,
  derivedExtra: [
    `the small is the LINE 8 stands on as well as a girth — ½ leg below the fork, which`,
    `Ch IV puts 2in under the knee: "small, 2″ to 2½″ below knee". The garter buttons there.`,
    `fall-over = ${formatInches(FALL_OVER_DROP)} (stated range 8in to 11in)   underside widening = ${formatInches(UNDERSIDE_WIDENING)} (stated range ¾in to 1in)`,
  ],
  points,
  defs: PLUS_FOURS_POINTS,
  seams,
  origin:
    '0 is at the origin, on the FORK LINE at the side-seam end — the main construction line is\n' +
    'drawn across, so the leg runs out to the left of it and only 19 stands to the right.',
};

printHeader(table);
printPoints(table);
printSeams(table);

const seat = buildPlusFoursSeatSeam(points, inseamEdges(points, seams));
const sideJoin = sideSeamJoinSides(points, seams);
const waist = waistCrossingEdges(points, seams);
const fly = flySeamJoinSides(points, seams);
const flyEdges = flyCrossingEdges(points, seams);
const back = seatSeamJoinSides(points, seams);
const backEdges = backCrossingEdges(points, seams);

printJoins([
  { at: 'inseam, at the fork (3 = 3x)', crossing: 'crotch line', deg: forkBreakDeg(seat), note: 'built as one curve' },
  {
    at: 'side seam, at the waist (5 = 24)',
    crossing: 'waistline',
    deg: breakAcross(waist.arriving, waist.leaving, sewnFlat(sideJoin.onto, sideJoin.moving)),
    note: 'built to a shared tangent',
  },
  {
    at: "front seam, at the waist (4 = 4')",
    crossing: 'waistline',
    deg: breakAcross(flyEdges.arriving, flyEdges.leaving, sewnFlat(fly.onto, fly.moving)),
    note: 'a right angle already — 4 to 5 is level, the front edge vertical at 4',
  },
  {
    at: "seat seam, at the waist (23s = 23s')",
    crossing: 'waistline',
    deg: breakAcross(backEdges.arriving, backEdges.leaving, sewnFlat(back.onto, back.moving)),
    note: 'no fishtail on a banded draft — the seam is sewn right up',
  },
]);

printWaistCrossing({
  sides: sideJoin,
  // 4 to 5 is dead level, so its chord is its bearing anywhere along it.
  topInto: sub(points['4'], points['5']),
  underInto: startTangent(waist.leaving.start, waist.leaving.segments),
  corner: points['5'],
  cornerName: '5',
  toward: points['4'],
  // Same open question as the two sibling MTOC drafts carry (7.36° on the
  // plain-top, 2.52° on the pleated-top) and from the same cause, which is worth
  // naming rather than restating the default's flat verdict: the book fixes the
  // two side seams by different devices. The topside's is drawn through FOUR
  // points — 5, 19, 18, 13 — and the underside's through THREE, with no fork-line
  // point at all, so the underside has nowhere to carry a hip and the two do not
  // have to leave their shared corner together. Pinning it brings it to 0.00° and
  // costs a ¼in S over the 25in to the small; see `undersideSideSeam`.
  bearingNote:
    ' — OPEN, and the same question the plain-top and pleated-top carry.' +
    '\n  The topside\'s seam is drawn through four points and the underside\'s through three:' +
    '\n  no fork-line point on the underside, so nothing makes the two agree at the corner.',
});

printInseamLengths(table);

// -- what only this draft has to answer for -----------------------------------
section('WHAT THE BOOK STATES AND THIS DRAFT HAS TO PRODUCE');

// The one check that was stated before it was run, and the one that confirms four
// readings at once. See docs/sources/mtoc/plus-fours/README.md.
{
  const along = normalize(sub(points['24'], points['23s']));
  const v = sub(points['23'], points['23s']);
  const off = Math.abs(v.x * -along.y + v.y * along.x);
  console.log(
    `\n  23 lies ${off.toFixed(3)}in off the straight line from 23s to 24.` +
      `\n          The spring is measured SQUARE OFF THE SEAT LINE at 23; 24 is measured ALONG THE` +
      `\n          WAIST LINE from 22, by the sharing rule. Two different lines, two different rules,` +
      `\n          and the engraving draws one unbroken edge through 23. Nothing was fitted to make` +
      `\n          that happen, so it confirms the perpendicular at 20, the ⅙ scale from 22 to 23,` +
      `\n          which way the spring goes, and that the waist is applied horizontally.`,
  );
}

// The leg is the departure from every other draft here, so it prints its own shape.
{
  const plumb = (a: string, b: string): number => Math.abs(points[a as '16'].x - points[b as '11'].x);
  console.log(
    `\n  the leg below the small, which is where this draft parts company with the trousers:` +
      `\n          topside   16 to 11 comes in ${formatInches(plumb('16', '11'))} over ${formatInches(Math.abs(points['16'].y - points['11'].y))} of drop` +
      `\n          topside   18 to 13 comes in ${formatInches(plumb('18', '13'))} over ${formatInches(Math.abs(points['18'].y - points['13'].y))} of drop` +
      `\n          Both runs leave the small PLUMB with the ruler lifted — the two lines the book` +
      `\n          squares down, and nothing else — so the bend falls late and the top of each run` +
      `\n          is parallel-sided. That is the bag. See the SEAMS section's bow figures: the` +
      `\n          fullest point of each sits at about 59% of the run, not at its middle.`,
  );
}

// The waist has to add up (§6 step 7).
{
  const topsideWaist = dist(points['4'], points['5']) - FRONT_PLEAT - SIDE_PLEAT;
  const undersideWaist = dist(points['22'], points['24']);
  const total = topsideWaist + undersideWaist;
  console.log(
    `\n  waist   topside 4-5 net of ${formatInches(FRONT_PLEAT + SIDE_PLEAT)} of pleat ${formatInches(topsideWaist)}` +
      ` + underside 22-24 ${formatInches(undersideWaist)} = ${formatInches(total)}` +
      `\n          against ½ waist plus ${formatInches(WAIST_TOTAL_OVER_HALF)} = ${formatInches(m.waist / 2 + WAIST_TOTAL_OVER_HALF)}, which is the figure the book states.` +
      `\n          Half the waist ${formatInches(m.waist / 2)}, less ½in of dart and four ¼in seams, leaves` +
      ` ${formatInches(total - m.waist / 2 - 0.5 - 1)} over.`,
  );
}

// The bottom, which is the one place the small measure sets a width — and the one
// arithmetic in the draft that the three cuts have to close.
{
  const out = 2 * CUT_EXCESS_A_SIDE;
  const topside = Math.abs(points['11'].x - points['12'].x);
  const underside = Math.abs(points['26'].x - points['28'].x);
  console.log(
    `\n  bottom  drafted   topside 11-12 ${formatInches(topside)} + underside 26-28 ${formatInches(underside)}` +
      ` = ${formatInches(topside + underside)}` +
      `\n          ${CUTS} cuts a piece take out ${formatInches(out / CUTS)} each — ${formatInches(out)} a piece, which is the "plus 1in"` +
      `\n          the book adds at each side of 11 and 12, taken straight back out again.` +
      `\n          cut       topside ${formatInches(topside - out)} + underside ${formatInches(underside - out)}` +
      ` = ${formatInches(topside + underside - 2 * out)}` +
      `\n          against the small ${formatInches(m.small)} plus four ¼in turnings = ${formatInches(m.small + 1)}, and the topside at exactly` +
      `\n          half the small with the underside 1in wider — the same closing sum every English` +
      `\n          draft here makes at the knee. The garter finishes at ${formatInches(m.small)} between its own two seams.\n`,
  );
}

printFooter(table);
