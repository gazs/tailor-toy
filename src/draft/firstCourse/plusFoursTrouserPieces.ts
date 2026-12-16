/**
 * Assembling the First Course plus-fours' points into four finished pattern pieces.
 *
 * Same approach as its two trouser siblings — see `plainTopTrouserPieces.ts`'s
 * header, and `trouserPieces.ts`'s for where the line falls between what is true of
 * every trouser and what is this diagram's. The seat seam is not built here:
 * `plusFoursSeatSeam.ts` builds it as one curve across both pieces.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS DRAFT CANNOT TAKE FROM `trouserPieces.ts`
 * ---------------------------------------------------------------------------
 * **The leg**, for the same reason MTOC's plus-fours cannot: `sideSeamRun` rules the
 * seam straight from the knee to the bottom, and below the small a plus-four is a
 * **bag**. Both seams run very nearly plumb for most of the drop and then turn in
 * hard over the last few inches to a hem that is gathered into the garter. A straight
 * segment there would draw a tapered trouser leg with a plus-four's hem on it.
 *
 * So this draft builds its own leg runs, and the shape is **derived, not guessed** —
 * no depth figure is invented anywhere in it. Every stretch is pinned by two things
 * the book actually decides:
 *
 * - **Plumb through the thigh.** 14 and 13 are both `FULLNESS` outside the main
 *   construction line, one at the fork and one at the small, so they sit on one plumb
 *   line the cutter rules; 20 and 21 do the same `UNDERSIDE_FULLNESS` further out.
 *   The seams run along those lines there.
 * - **The ruler lifts at the small.** Curvature runs out to nothing there, so the bag
 *   below starts as a continuation of the straight leg above and finds the hem on its
 *   own. One constraint, not a figure, and it is what leaves the bend where the
 *   drawing puts it — late, and all in one direction.
 *
 * That is `mtoc/plusFoursTrouserPieces.ts`'s reading arrived at independently on a
 * different plate, and it is worth saying so: two books draw the same bag.
 *
 * ---------------------------------------------------------------------------
 * THREE MORE THINGS THAT ARE THIS DRAFT'S OWN
 * ---------------------------------------------------------------------------
 * - **The bottom is a seam, not a hem** — it is set into the garter, so `BOTTOM`
 *   carries a seam allowance where a hem carries none.
 * - **Three darts are cut out of each bottom**, at the same stations MTOC's plus-fours
 *   uses. *"Complete reduction is not made by these"* is not licence to omit them — the
 *   tailor's ruling. What they take out is derived and the leftover is the book's own
 *   "fulled-in" half inch — see `CUTS`.
 * - **Four pieces.** Sections A and B are drafted, because the book drafts them.
 */

import { fitThrough } from '../../geom/fit';
import { applyToPath, fromTranslate } from '../../geom/mat';
import { bbox, reverseRun } from '../../geom/path';
import type { Path, Point, Segment } from '../../geom/types';
import { dist, normalize, scale, sub } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import { SEAM_ALLOWANCE } from '../measures';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import { buildRun, runFrom, type SeamRun } from '../seams';
import { joinSides, sewnFlat, type JoinEdges } from '../joins';
import { crossingDirections, TOPSIDE_WAIST_GIVE_DEG } from '../waistline';
import { BAND_BEND_HANDLES, bandEndSquare } from '../waistband';
import {
  copy,
  dartMouth as mouthOf,
  withCuts,
  FLIP,
  flipOutline,
  flipRing,
  type DraftedPieces as DraftedPiecesOf,
  type DraftedSeams as DraftedSeamsOf,
} from '../pieces';
import { HIP_FULLNESS, outwardFrom, sideSeamRuns, trouserJoinGeometry, type SideSeamRuns as SideSeamRunsOf } from '../trouserPieces';
import { buildFcPlusFoursSeatSeam } from './plusFoursSeatSeam';
import { draftFcPlusFoursAnnotations } from './plusFoursTrouserAnnotations';
import {
  DART_LENGTH,
  DART_WIDTH,
  FC_PLUS_FOURS_EXAMPLE_MEASURES,
  draftFcPlusFours,
  type FcPlusFoursMeasures,
  type FcPlusFoursPointId,
  type FcPlusFoursPoints,
} from './plusFoursTrousers';

export type DraftedSeams = DraftedSeamsOf<FcPlusFoursPointId>;
export type DraftedPieces = DraftedPiecesOf<FcPlusFoursPointId>;
export type SideSeamRuns = SideSeamRunsOf<FcPlusFoursPointId>;

/**
 * What the bottom carries. **A seam, because the bottom is a seam**: the leg is
 * gathered into the garter, so this edge is stitched to another piece rather than
 * turned under, and `TROUSER_ALLOWANCES.hem`'s nothing is the wrong default. The book
 * states no figure; the ¼in is the repo's `SEAM_ALLOWANCE`. A judgement call, and the
 * same one `mtoc/plusFoursTrouserPieces.ts` made.
 */
const BOTTOM = SEAM_ALLOWANCE;

/** Plumb — straight down, the direction both seams run at the small. Magnitude ignored. */
const PLUMB: Point = { x: 0, y: -1 };

/**
 * The bottom darts, and what they take out.
 *
 * > "The bottoms are generally reduced to the size of the garter by a series of small
 * > darts — or pleats, if the cloth is not too thick. These are indicated by dash
 * > lines. Complete reduction is not made by these, there being left a certain amount
 * > to be gradually fulled-in to the garter seam. The darts, it should be added, are
 * > taken out of both topside and underside."
 *
 * **They are drafted.** "Complete reduction is not made by these" is not licence to
 * omit them — the tailor: *"the plus fours are missing the darts at the hem — they are
 * in the same place as on the other one. they are shown with dashes on the
 * illustration."*
 *
 * **How many and where** is the tailor's, and it is MTOC's plus-fours' placement:
 * three, one centred in each of three equal parts of the bottom edge, so they fall at
 * 1/6, 1/2 and 5/6 and the middle one lands on the leg centre. `pieces.ts#withCuts`
 * holds the device, which the two drafts share.
 *
 * **How much each takes is derived, not guessed**, and this is the part that closes.
 * The draft adds an inch a side at the bottom — *"one-fourth of the garter measure
 * plus 1in."* — and the darts take that inch straight back, `CUT_EXCESS_A_SIDE`
 * divided over the three. What is left is the book's own sentence, in figures:
 *
 * | | |
 * | --- | --- |
 * | topside 10→11, drafted | ½ garter + 2in |
 * | less three darts of ⅔in | **½ garter** |
 * | underside 10X→22, drafted | ½ garter + 3½in |
 * | less three darts of ⅔in | ½ garter + 1½in — its own widening, which is seam width |
 * | both together, less four ¼in turnings | the garter **plus ½in** |
 *
 * So the bottom comes to half an inch over the garter, and that half inch is *"a
 * certain amount to be gradually fulled-in to the garter seam"* — the book's phrase
 * coming out of its own figures with nothing invented. MTOC's plus-fours comes to the
 * small exactly, having no such sentence.
 */
const CUTS = 3;

/** The inch a side the draft adds at the bottom, which the darts take back. */
const CUT_EXCESS_A_SIDE = 1;

/**
 * How far each dart runs up the piece. **A GUESS**, at 1½in.
 *
 * Neither the text nor a figure gives it; the p. 33 plate draws the dashed legs
 * standing about that far off the hem. MTOC's plus-fours guessed 1.6in for its own
 * three, and the tailor's rule for an unstated dart length — *"check how long the
 * other similar trouser had it"* — would give the same answer to a sixteenth.
 */
const CUT_REACH = 1.5;

/**
 * How wide the garter's **nose** is, where the tapered tab rounds off. **A GUESS**, at
 * ¾in.
 *
 * "For the tab end, 4 is midway between 1 and 2; 5 from 4 is about 4 or 5in." — the
 * book gives the tab's centre and its length and says nothing about its width, and the
 * tab is drawn tapering rather than parallel-sided. Three quarters of an inch is what
 * the p. 33 plate draws: the round at the tip spans about 0.38 of the garter's 2in
 * depth. Listed for the tailor, and it shapes a strip the book says the tailor cuts
 * anyway.
 */
const TAB_NOSE = 0.75;

/** Draft a pair of plus-fours, plus the waistband and the garter. */
export function draftFcPlusFoursPieces(m: FcPlusFoursMeasures = FC_PLUS_FOURS_EXAMPLE_MEASURES): DraftedPieces {
  const p = draftFcPlusFours(m).points;

  // The fork line runs from the leg centre out to the side, so carrying it on past 14
  // names "outward" without writing down a sign. See `outwardFrom`.
  const outward = outwardFrom(p, '1', '14');

  const sides: SideSeamRuns = {
    topside: legSideSeam(p, outward, '7', '14', '13', 'E'),
    underside: legSideSeam(p, outward, '19', '20', '21', '22'),
  };

  const seams: DraftedSeams = {
    'topside side seam': sides.topside,
    'topside bottom': bottomEdge(p, 'E', 'hemT', '10'),
    'topside inseam': legSeam(p, '10', '12', '3'),
    'underside side seam': sides.underside,
    'underside bottom': bottomEdge(p, '22', 'hemU', '10X'),
    'underside inseam': legSeam(p, '10X', '12X', '3X'),
  };

  const seat = buildFcPlusFoursSeatSeam(p, inseamEdges(p, seams));
  const topsideRing = topsideOutline(p, seams, seat.topside);
  const undersideRing = undersideOutline(p, seams, sides, seat.underside);
  const flat = [cutLine(topsideRing), cutLine(undersideRing)];

  return {
    pieces: [
      makePiece(flipOutline(cutLine(topsideRing)), { label: 'topside' }),
      makePiece(flipOutline(cutLine(undersideRing)), { label: 'underside' }),
      makePiece(besideThePieces(waistband(p), flat, 0), { label: 'waistband' }),
      makePiece(besideThePieces(garter(p), flat, 1), { label: 'garter' }),
    ],
    rings: { topside: flipRing(topsideRing), underside: flipRing(undersideRing) },
    annotations: draftFcPlusFoursAnnotations(p),
    points: p,
    seams,
  };
}

// ---------------------------------------------------------------------------
// THE LEG
// ---------------------------------------------------------------------------

/**
 * A side seam, walked from the waist corner down: waist → fork line → small → bottom.
 *
 * **Both pieces take the same three stretches**, which is not true of MTOC's
 * plus-fours: there the book gives the underside only three points and the top
 * stretch has to span waist to small in one. This book gives all four on both —
 * *"Draw the side-seam from 7 through 14 and 13 to E"* and *"Draw the side-seam from
 * 19 through 20 and 21 to 22"* — so the two seams are built the same way and, being
 * sewn to each other, come out the same shape.
 *
 * 1. **The hip**, waist to the fork line, standing `HIP_FULLNESS` off the chord
 *    toward the outside. The shared figure, because no draft here states one.
 * 2. **The thigh**, fork line to the small. The two points sit on **one plumb line**
 *    (both `FULLNESS`, or both `UNDERSIDE_FULLNESS`, outside the construction line),
 *    so the seam arrives plumb and carries whatever bow settling from the hip's
 *    bearing costs. Nothing is asked for.
 * 3. **The bag**, the small down to the bottom corner, leaving plumb with the ruler
 *    lifted. See the file header.
 */
function legSideSeam(
  p: FcPlusFoursPoints,
  outward: Point,
  waist: FcPlusFoursPointId,
  forkLine: FcPlusFoursPointId,
  small: FcPlusFoursPointId,
  bottom: FcPlusFoursPointId,
): SeamRun<FcPlusFoursPointId> {
  return buildRun(p, waist, [
    {
      kind: 'curve',
      to: forkLine,
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: HIP_FULLNESS, toward: outward }],
    },
    {
      kind: 'curve',
      to: small,
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }],
      // The two points are on one plumb line, so this stretch's chord *is* plumb and
      // arriving plumb means arriving along its own chord. A curve that sets off a
      // fraction off the chord and lands on it has to bow away and come back — the
      // documented inflection case (§4b), and it buys a hundredth of an inch of S
      // over fifteen inches against inventing a bearing the two ruled lines already
      // give.
      opts: { allowInflection: true },
    },
    bag(bottom),
  ]);
}

/**
 * A leg-seam, walked from the bottom corner up through the small to the fork.
 *
 * The same two-stretch shape as `trouserPieces.ts#inseamRun` with the ruled lower leg
 * replaced by `bag` run the other way about — plumb and flat at the small, free at
 * the hem. The fork stretch is unchanged and arrives **flat**, which is the bargain
 * `seatSeam.ts` needs to cross it square.
 *
 * The book gives three points each: *"draw the leg-seam from 3 through 12 to 10"* and
 * *"Shape the underside leg-seam from 3X through 12X to 10X."*
 */
function legSeam(
  p: FcPlusFoursPoints,
  bottom: FcPlusFoursPointId,
  small: FcPlusFoursPointId,
  fork: FcPlusFoursPointId,
): SeamRun<FcPlusFoursPointId> {
  return buildRun(p, bottom, [
    {
      kind: 'curve',
      to: small,
      shape: [{ kind: 'tangent', end: 'end', dir: PLUMB }, { kind: 'flat', end: 'end' }],
    },
    {
      kind: 'curve',
      to: fork,
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }],
    },
  ]);
}

/**
 * The bag: from the small down to a bottom corner, leaving **plumb** with the **ruler
 * lifted**.
 *
 * Two constraints, both at the same end and both the book's — the seam runs along the
 * plumb line the fullness points stand on, and the curvature runs out to nothing there
 * so the straight leg above carries on into it with no corner and no bow. Everything
 * after that is the curve finding the corner, which is what puts the whole bend in the
 * last third of the drop and leaves the top of the run parallel-sided.
 */
function bag(to: FcPlusFoursPointId): {
  kind: 'curve';
  to: FcPlusFoursPointId;
  shape: [{ kind: 'tangent'; end: 'start'; dir: Point }, { kind: 'flat'; end: 'start' }];
} {
  return {
    kind: 'curve',
    to,
    shape: [
      { kind: 'tangent', end: 'start', dir: PLUMB },
      { kind: 'flat', end: 'start' },
    ],
  };
}

/**
 * The bottom, from the side-seam corner across to the leg-seam corner through its
 * named middle point.
 *
 * Flat at both ends so it meets each seam without a corner in the *curve* — the
 * corners at E/10 and 22/10X are real ones and belong to the ring. The topside's
 * middle point is `hemT` and the edge is **rounded down**; the underside's is `hemU`
 * and it is **hollowed up**. Together they are the plain top's military hem turned
 * round: there the topside is hollowed for a bottom that falls on the instep, here it
 * is rounded for one that is gathered into a band.
 */
function bottomEdge(
  p: FcPlusFoursPoints,
  from: FcPlusFoursPointId,
  centre: FcPlusFoursPointId,
  to: FcPlusFoursPointId,
): SeamRun<FcPlusFoursPointId> {
  return buildRun(p, from, [
    {
      kind: 'curve',
      to: centre,
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: sub(p[to], p[from]) }],
    },
    { kind: 'curve', to, shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

// ---------------------------------------------------------------------------
// THE TWO SHAPED PIECES
// ---------------------------------------------------------------------------

/**
 * The topside, running: top edge 4–7 with the pleat folds on it, side seam to E, the
 * bottom across to 10, leg seam up to the fork at 3, then the fall home to 4.
 */
function topsideOutline(p: FcPlusFoursPoints, seams: DraftedSeams, seatSeam: Path): AllowedRing {
  return {
    start: copy(p['4']),
    stretches: [
      { segments: topsideTopEdge(p).segments, by: TROUSER_ALLOWANCES.waist },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: cutBottom(p, seams['topside bottom']!, 'E').segments, by: BOTTOM },
      { segments: seams['topside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 3 -> 6 -> 5 -> 4: the fall, half of the master seat-seam curve.
      { segments: seatSeam.segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The underside, running: the top edge 18–19 with the dart cut into it at 23, side
 * seam to 22, the bottom to 10X, leg seam up to 3X, then the seat seam home to 18.
 */
function undersideOutline(
  p: FcPlusFoursPoints,
  seams: DraftedSeams,
  sides: SideSeamRuns,
  seatSeam: Path,
): AllowedRing {
  const w = undersideWaistEdge(p, sides).segments;
  return {
    start: copy(p['18']),
    stretches: [
      { segments: [w[0]!], by: TROUSER_ALLOWANCES.waist },
      // The dart's two sides. NET — a dart's sides ARE the sewing lines.
      { segments: w.slice(1, 3), by: 0 },
      { segments: w.slice(3), by: TROUSER_ALLOWANCES.waist },
      { segments: seams['underside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: cutBottom(p, seams['underside bottom']!, '22').segments, by: BOTTOM },
      { segments: seams['underside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 3X -> 3 -> 6 -> 15 -> 16 -> 18: the seat seam, the other half of the master curve.
      { segments: reverseRun(seatSeam).segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * A piece's bottom, with its three darts taken out.
 *
 * `into` names which way each V points — up the leg, toward the small — by the
 * landmark 8 rather than by a sign. See `CUTS` for what they take out and why the
 * amounts come to the garter plus the half inch the book leaves to be fulled in.
 */
function cutBottom(p: FcPlusFoursPoints, bottom: SeamRun<FcPlusFoursPointId>, from: 'E' | '22'): Path {
  const edge: Path = { start: copy(p[from]), segments: bottom.segments };
  return withCuts(edge, { count: CUTS, width: (2 * CUT_EXCESS_A_SIDE) / CUTS, reach: CUT_REACH }, p['8']);
}

/**
 * The topside's top edge, 4 to 7, with the pleats' fold points on it.
 *
 * Straight and level the whole way, and the pleats are folds rather than notches, so
 * A, B, C and D sit *on* this edge and take nothing out of it — the same treatment as
 * every pleated draft here.
 */
function topsideTopEdge(p: FcPlusFoursPoints): Path {
  return {
    start: copy(p['4']),
    segments: [
      { kind: 'line', to: copy(p['A']) },
      { kind: 'line', to: copy(p['B']) },
      { kind: 'line', to: copy(p['C']) },
      { kind: 'line', to: copy(p['D']) },
      { kind: 'line', to: copy(p['7']) },
    ],
  };
}

/**
 * The underside's waist edge — 18 to 19 — with the dart's mouth cut into it at 23.
 *
 * Drawn straight from 18 as far as the dart and hollowed over the last stretch, so the
 * waistline carries straight on into the topside's top edge once the side seam is
 * closed. `TOPSIDE_WAIST_GIVE_DEG` is 0, so the whole correction lands here and the top
 * edge stays as drawn — which this draft needs, its pleat folds being marked along it.
 *
 * The truing at the mouth is the same construction `pleatedTrouserPieces.ts` uses and
 * for the same reason: closing an open dart rotates everything past the mouth about
 * the apex, so the flat edge departs counter-rotated by that angle and the sewn edge
 * runs smooth. It is also what keeps the hollow a single bow rather than a wave.
 */
function undersideWaistEdge(p: FcPlusFoursPoints, runs: SideSeamRuns): Path {
  const [far, near] = dartMouth(p);
  const apex = dartApex(p);
  const span = dist(near, p['19']);

  const join = joinSides(sideSeamEdgesFrom(p, runs));
  const { leaving } = crossingDirections(
    sewnFlat(join.onto, join.moving),
    // The topside's top edge arriving at 7. Straight and level end to end.
    sub(p['7'], p['4']),
    // Only a landmark naming which way any give would be spent — the chord to 18.
    sub(p['18'], p['19']),
    TOPSIDE_WAIST_GIVE_DEG,
  );

  const truing = Math.atan2(far.y - apex.y, far.x - apex.x) - Math.atan2(near.y - apex.y, near.x - apex.x);
  const straightOn = normalize(sub(p['19'], p['18']));
  const cosT = Math.cos(-truing);
  const sinT = Math.sin(-truing);
  const departure = { x: straightOn.x * cosT - straightOn.y * sinT, y: straightOn.x * sinT + straightOn.y * cosT };

  // Half-span handles: full ones push the control polygon into an S when the start is
  // barely off the chord and the end a few degrees off it.
  const hollow = fitThrough([copy(near), copy(p['19'])], {
    startTangent: scale(departure, span / 2),
    endTangent: scale(leaving, -span / 2),
  });

  return {
    start: copy(p['18']),
    segments: [
      { kind: 'line', to: copy(far) },
      { kind: 'line', to: copy(apex) },
      { kind: 'line', to: copy(near) },
      ...hollow,
    ],
  };
}

/**
 * The dart's mouth: `DART_WIDTH` wide on the top edge, **centred on 23** — "draw a
 * line from 23 to 1. On this line take out ½in. dart". The line 23→1 is the axis and
 * the ½in is taken out across it, so the mouth straddles 23, exactly as the pleated
 * trousers' does at H.
 *
 * Returned far-corner-first — the one nearer 18 — because that is the order the edge
 * meets them travelling 18 → 19.
 */
function dartMouth(p: FcPlusFoursPoints): [far: Point, near: Point] {
  const [near, far] = mouthOf({ from: p['23'], to: p['1'] }, p['23'], DART_WIDTH, p['19']);
  return [far, near];
}

/** The dart's lower point: `DART_LENGTH` from 23 toward 1, the direction the book's own line names. */
function dartApex(p: FcPlusFoursPoints): Point {
  const axis = normalize(sub(p['1'], p['23']));
  return { x: p['23'].x + axis.x * DART_LENGTH, y: p['23'].y + axis.y * DART_LENGTH };
}

/** Each piece's side seam, walked from its own waist corner down the leg. */
function sideSeamEdgesFrom(p: FcPlusFoursPoints, runs: SideSeamRuns): JoinEdges {
  return {
    onto: runFrom(p, runs.topside, '7'),
    moving: runFrom(p, runs.underside, '19'),
  };
}

/**
 * The four joins, derived from what this diagram decides.
 *
 * - **The seat seam is sewn right up to 18** — no fishtail on a banded draft, so the
 *   top edge genuinely crosses the centre-back join, and it crosses square because
 *   the seam's start tangent is pinned to make it so (`plusFoursSeatSeam.ts`).
 * - **The fly crossing is square without being asked**: 4 to 7 is level and the fall
 *   runs dead vertical up 5-to-4.
 * - The forks are **3 and 3X**; the side-seam corners **7 and 19**.
 */
export const {
  waistCrossingEdges,
  seatSeamEdge,
  seatSeamJoinSides,
  backCrossingEdges,
  flySeamEdge,
  flySeamJoinSides,
  flyCrossingEdges,
  inseamEdges,
  sideSeamEdges,
  sideSeamJoinSides,
} = trouserJoinGeometry<FcPlusFoursPointId>({
  topEdge: (p) => topsideTopEdge(p),
  waistEdge: (p, seams) => undersideWaistEdge(p, sideSeamRuns(seams)),
  inseamForks: { topside: '3', underside: '3X' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildFcPlusFoursSeatSeam,
});

// ---------------------------------------------------------------------------
// SECTIONS A AND B
// ---------------------------------------------------------------------------

/**
 * The waistband, Section A, from its own drafted points — wb0 to wb9, the book's 0–9.
 *
 * The pleated trousers' band with a 4in extension on the front, and the **same curve**:
 * the ring runs `8 → 9` (the rear end), `9 → 7 → 5` (the far edge), `5 → 4` (the
 * extension end), `4 → 6 → 8` (the near edge), with both long edges bending together
 * over the last 5in. 6 and 7 are what say how far back the bend reaches.
 *
 * The tailor: *"first course's waistband describes the same shape for plus fours and the
 * regular trousers with waistbands, and it is the same sort of curve as MTOC's
 * waistband."* `pleatedTrouserPieces.ts#buildWaistband` has the two corrections that got
 * there; this is the same construction over this draft's own points.
 *
 * **No allowances**: the 2in depth *is* band-plus-two-seams.
 */
function waistband(p: FcPlusFoursPoints): Path {
  const alongBand = normalize(sub(p['wb1'], p['wb0']));
  // The far edge arrives at the rear corner SQUARE to the end edge — the centre back is
  // a mirror join, so an edge meeting it off square puts a corner in the band there. The
  // near edge arrives at whatever bearing its own bend gives. `waistband.ts`.
  const square = bandEndSquare(p['wb8'], p['wb9'], alongBand);
  const bend = (from: 'wb6' | 'wb7', to: 'wb8' | 'wb9'): Segment[] => {
    const span = dist(p[from], p[to]);
    return fitThrough([copy(p[from]), copy(p[to])], {
      startTangent: scale(alongBand, -span / BAND_BEND_HANDLES),
      endTangent: scale(to === 'wb9' ? { x: -square.x, y: -square.y } : { x: -alongBand.x, y: -alongBand.y }, span / BAND_BEND_HANDLES),
    });
  };
  return {
    start: copy(p['wb8']),
    segments: [
      { kind: 'line', to: copy(p['wb9']) },
      ...reverseRun({ start: copy(p['wb7']), segments: bend('wb7', 'wb9') }).segments,
      { kind: 'line', to: copy(p['wb5']) },
      { kind: 'line', to: copy(p['wb4']) },
      { kind: 'line', to: copy(p['wb6']) },
      ...bend('wb6', 'wb8'),
    ],
  };
}

/**
 * The garter, Section B — a strip the small plus ½in long and `BAND_DEPTH` deep, with
 * a **tapered tongue** out of the middle of one end.
 *
 * "This is usually cut by the tailor; all that the cutter is required to do is to see
 * that there is enough material for the purpose." So the strip is drafted and the tab
 * is drawn: from the full width at 1–2 the two edges converge over `TAB_LENGTH` to a
 * rounded nose at 5.
 *
 * **The shape is the tailor's correction** — *"the garter of this also has a different
 * shape than before, and different to the one you drafted."* This one is a plain
 * taper with a round on the end; MTOC's is **waisted** — narrowest about 1¾in
 * from its point and widening again into the tip (`docs/mistakes.md` §22, which is that
 * shape got wrong four ways). Two books, two garters, and the difference is real.
 *
 * **The two long edges are mirror images**, built once and reflected, which is the
 * lesson §22 ends on: *"Symmetry is a construction, not a coincidence."*
 */
function garter(p: FcPlusFoursPoints): Path {
  const along = normalize(sub(p['g5'], p['g4'])); // out along the tab
  const across = normalize(sub(p['g2'], p['g1'])); // the tab end, near corner to far
  const half = TAB_NOSE / 2;
  // The nose is a round of radius `half` sitting on the tip, so the taper runs to the
  // point where that round becomes tangent to the edge.
  const centre = { x: p['g5'].x - along.x * half, y: p['g5'].y - along.y * half };
  const shoulder = (side: 1 | -1): Point => ({
    x: centre.x + across.x * half * side,
    y: centre.y + across.y * half * side,
  });
  const nose = fitThrough([shoulder(1), copy(p['g5']), shoulder(-1)], {
    startTangent: scale(along, half),
    endTangent: scale(along, -half),
  });

  // Walked 0 → 3 → 2 → (tab) → 1 → 0, so the ring winds the same way as every other
  // piece here once it is flipped into world space.
  return {
    start: copy(p['g0']),
    segments: [
      { kind: 'line', to: copy(p['g3']) },
      { kind: 'line', to: copy(p['g2']) },
      { kind: 'line', to: shoulder(1) },
      ...nose,
      { kind: 'line', to: copy(p['g1']) },
      { kind: 'line', to: copy(p['g0']) },
    ],
  };
}

/** Put a small piece clear of the two shaped ones, `slot` places along. */
function besideThePieces(local: Path, shaped: readonly Path[], slot: number): Path {
  const flipped = applyToPath(FLIP, local);
  let maxX = 0;
  for (const path of shaped) {
    const box = bbox(applyToPath(FLIP, path));
    maxX = Math.max(maxX, box.max.x);
  }
  const gap = 2;
  const box = bbox(flipped);
  return applyToPath(fromTranslate(maxX + gap - box.min.x, -box.min.y + slot * (box.max.y - box.min.y + gap)), flipped);
}
