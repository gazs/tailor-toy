/**
 * Assembling the First Course plain-top's points into two finished pattern pieces.
 *
 * Same approach as `mtoc/plainTopTrouserPieces.ts` — see that file's header, and
 * `trouserPieces.ts`'s for where the line falls between what is true of every
 * trouser and what is this diagram's.
 *
 * Three things are this draft's own and worth naming up front:
 *
 * - **Plain bottoms, with the military hem.** No turn-up: the chapter is called
 *   "Plain Tops and Bottoms", and the ¼in the book drafts below the finished length
 *   at point 1 is what the hem turns up. The topside is hollowed ½in above 14 and
 *   the underside rounded ½in below the bottom line, which is the same pair of moves
 *   CPG Diagram 1 makes at A and B and MTOC at 22 and 29.
 * - **The topside's side seam passes through 1**, the fork-line point on the main
 *   construction line — "draw the side-seam from 11 through 10, 12 **and 1** to 16
 *   and 18". MTOC's plain-top says the opposite in as many words; CPG's drafts do
 *   what this one does. So the topside carries a fork-line station and the underside,
 *   which is swept around it, does not.
 * - **The dart is a fish with a mouth.** Widest ½in where it crosses the waistline,
 *   closed at its lower point, and "slightly open" where it meets the top edge. So
 *   the waist edge really is broken at 28, unlike MTOC's pure fish — but only by
 *   `DART_MOUTH_AT_28`, which is a guess. See `plainTopTrousers.ts`.
 *
 * The seat seam is not built here: `plainTopSeatSeam.ts` builds it as one curve
 * across both pieces so it stays continuous when they are sewn.
 *
 * Everything is computed in drafting space (y up) and flipped once at the end.
 */

import { fitThrough } from '../../geom/fit';
import { reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { dist, normalize, scale, sub } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import { rayMeetsLine } from '../bookGeometry';
import { SEAM_ALLOWANCE, type Measures } from '../measures';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import { buildRun, type SeamRun } from '../seams';
import { joinSides, sewnFlat, type JoinEdges } from '../joins';
import type { SeamFigure, SeamTuning } from '../seatSeam';
import { placeStick, type StickId } from '../curveStick';
import { crossingDirections, TOPSIDE_WAIST_GIVE_DEG } from '../waistline';
import {
  copy,
  dartMouth as mouthOf,
  flipOutline,
  flipRing,
  type DraftedPieces as DraftedPiecesOf,
  type DraftedSeams as DraftedSeamsOf,
} from '../pieces';
import {
  inseamRun,
  outwardFrom,
  sideSeamRun,
  sideSeamRuns,
  trouserJoinGeometry,
  type SideSeamRuns as SideSeamRunsOf,
} from '../trouserPieces';
import { buildFcPlainTopSeatSeam } from './plainTopSeatSeam';
import { draftFcPlainTopAnnotations } from './plainTopTrouserAnnotations';
import {
  DART_LENGTH,
  DART_MOUTH_AT_28,
  DART_WIDTH,
  FC_PLAIN_TOP_EXAMPLE_MEASURES,
  draftFcPlainTopTrousers,
  type FcPlainTopPointId,
  type FcPlainTopPoints,
} from './plainTopTrousers';

export type DraftedSeams = DraftedSeamsOf<FcPlainTopPointId>;
export type DraftedPieces = DraftedPiecesOf<FcPlainTopPointId>;
export type SideSeamRuns = SideSeamRunsOf<FcPlainTopPointId>;

/**
 * What the bottom carries. A hem is net by default; this book drafts the bottom line
 * ¼in below the finished length instead — "1 from 0 is the leg-seam length plus ¼in."
 * — so that ¼in is turned up rather than sewn.
 */
const HEM = SEAM_ALLOWANCE;

/**
 * The topside's HIP — 10 down to 12 — is a placed portion of Long Curve 2, turned
 * over; every other stretch of both side seams is the constructed run. That is what
 * the plate draws, read the only way an English plate can be read for a shape:
 * each drawn stretch registered on its OWN two ends, by a similarity onto the
 * drafted points, and then scored (`scripts/trace-side-seam.py`,
 * `scripts/side-seam-sweep.ts`, the traces in the plate's folder). So read, the
 * drawn topside hip bows 0.17in off its chord and the shaper sits on it at 0.014in
 * rms, arriving at 12 within a degree of plumb; the drawn 12→1, 1→16, 25→27 and
 * 27→16 stretches are straight to 0.015–0.04in and no lay of either shaper beats
 * the chord on any of them. Fitting those stretches to the raw ink instead — with
 * the run pinned to drafted points the plate engraves up to ¾in away — chose lays
 * that ballooned a third of an inch past the drawn seam (docs/mistakes.md §58).
 */
export const TOPSIDE_SIDE_STICKS: { hip: { shaper: StickId; flip: boolean } } = {
  hip: { shaper: 'long-curve-2', flip: true },
};
export const UNDERSIDE_SIDE_STICKS: { hip: { shaper: StickId; flip: boolean } } = {
  hip: { shaper: 'long-curve-1', flip: false },
};

export const TOPSIDE_SIDE_HIP_FROM: SeamFigure = {
  key: 'topsideSideHipFrom',
  label: 'topside side seam: where on long curve 2 the waist end sits',
  value: 37.25,
  min: 33,
  max: 41,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Long Curve 2 turned over, walked backward from 10: sits on the drawn 10→12 stretch, registered on its own ends, at 0.014in rms at scale 0.95, and arrives at 12 within a degree of plumb — which is how the straight run below continues it without a corner.',
};
export const TOPSIDE_SIDE_HIP_TO: SeamFigure = {
  key: 'topsideSideHipTo',
  label: 'topside side seam: where on long curve 2 the seat end sits',
  value: 29,
  min: 28.25,
  max: 33,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The seat end of the same lay; 28.25 is where the shaper\'s lower cap starts.',
};

export const UNDERSIDE_SIDE_HIP_FROM: SeamFigure = {
  key: 'undersideSideHipFrom',
  label: 'underside side seam: where on long curve 1 the waist end sits',
  value: 55.25,
  min: 51,
  max: 55.5,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Long Curve 1 face up, the straight top of its inside edge walked backward from 25: the drawn 25→27 is all but straight (0.039in off its chord) and this lay sits on it at 0.031in rms at scale 1.00. What it is for is the bearing it arrives at 27 with, 96°, within a degree of the drawn 27→16 chord — so the constructed leg below leaves it straight, where the ⅛in constructed hip arrived 3° steeper and bowed the leg 0.21in.',
};
export const UNDERSIDE_SIDE_HIP_TO: SeamFigure = {
  key: 'undersideSideHipTo',
  label: 'underside side seam: where on long curve 1 the seat end sits',
  value: 47.5,
  min: 44,
  max: 51,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The seat end of the same lay.',
};

export const FC_PLAIN_TOP_SIDE_FIGURES: readonly SeamFigure[] = [
  TOPSIDE_SIDE_HIP_FROM,
  TOPSIDE_SIDE_HIP_TO,
  UNDERSIDE_SIDE_HIP_FROM,
  UNDERSIDE_SIDE_HIP_TO,
];

export function draftFcPlainTopPieces(m: Measures = FC_PLAIN_TOP_EXAMPLE_MEASURES, tuning: SeamTuning = {}): DraftedPieces {
  const p = draftFcPlainTopTrousers(m).points;

  // The seat line runs from the fly vertical out to the side seam, so carrying it
  // on past 12 names "outward" without writing down a sign. See `outwardFrom`.
  const outward = outwardFrom(p, '8', '12');

  // Side seams first, because the underside's waist edge is pinned to the direction
  // the waistline crosses the side-seam join; then the inseams, because the seat
  // seam crosses them square at the fork.
  const sides: SideSeamRuns = {
    // "draw the side-seam from 11 through 10, 12 and 1 to 16 and 18" — the topside
    // carries the fork-line station at 1, where MTOC's plain-top explicitly does not.
    // The hip is the shaper, the rest the constructed run — `TOPSIDE_SIDE_STICKS`.
    topside: sideSeamRun(p, { waist: '10', seat: '12', fork: '1', knee: '16', bottom: '18' }, outward, {
      hip: placeStick(
        TOPSIDE_SIDE_STICKS.hip.shaper,
        tuning['topsideSideHipFrom'] ?? TOPSIDE_SIDE_HIP_FROM.value,
        tuning['topsideSideHipTo'] ?? TOPSIDE_SIDE_HIP_TO.value,
        p['10'], p['12'], TOPSIDE_SIDE_STICKS.hip.flip,
      ).segments,
    }),
    // "Shape the side-seam from 26 through 25 and 27 to just below 16, then continue
    // exactly in line with the topside." So below the seat line the two runs share
    // the very same points, 16 and 18 — which is what being sewn together wants, and
    // which CPG's drafts have to arrive at rather than being told. The plate draws
    // this seam all but straight, with a bend of about 3° at 27; the shaper's job on
    // the hip is that bearing — `UNDERSIDE_SIDE_HIP_FROM`.
    underside: sideSeamRun(p, { waist: '25', seat: '27', knee: '16', bottom: '18' }, outward, {
      hip: placeStick(
        UNDERSIDE_SIDE_STICKS.hip.shaper,
        tuning['undersideSideHipFrom'] ?? UNDERSIDE_SIDE_HIP_FROM.value,
        tuning['undersideSideHipTo'] ?? UNDERSIDE_SIDE_HIP_TO.value,
        p['25'], p['27'], UNDERSIDE_SIDE_STICKS.hip.flip,
      ).segments,
    }),
  };

  const seams: DraftedSeams = {
    'topside side seam': sides.topside,
    'topside hem': hem(p, 'hemT', '17'),
    // Both leg seams keep the plain smooth run, and here the book's own plate
    // says so: swept against the tailor's two long curve sticks
    // (`curveStick.ts`, the CPG and MTOC conversions), the drawn 20–19 seam
    // lies on the plain run to 0.04in rms with no shaper lay beating it, and the
    // drawn 15–5 stretch lies nearer the plain run than any knee-clean lay of
    // either shaper. The 1968 book draws its legs without the older hollows.
    'topside inseam': inseamRun(p, '17', '15', '5'),
    'underside side seam': sides.underside,
    'underside hem': hem(p, 'hemU', '21'),
    'underside inseam': inseamRun(p, '21', '20', '19'),
  };

  const seat = buildFcPlainTopSeatSeam(p, inseamEdges(p, seams));
  const topside = topsideOutline(p, seams, seat.topside);
  const underside = undersideOutline(p, seams, sides, seat.underside);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(topside)), { label: 'topside' }),
      makePiece(flipOutline(cutLine(underside)), { label: 'underside' }),
    ],
    rings: { topside: flipRing(topside), underside: flipRing(underside) },
    annotations: draftFcPlainTopAnnotations(p),
    points: p,
    seams,
  };
}

/**
 * The topside, running: top edge 6–11, the ¼in spring down to 10, side seam to 18,
 * the hem back to 17, inseam up to the fork at 5, then the front fall home to 6.
 */
function topsideOutline(p: FcPlainTopPoints, seams: DraftedSeams, seatSeam: Path): AllowedRing {
  return {
    start: copy(p['6']),
    stretches: [
      { segments: topsideTopEdge(p).segments, by: TROUSER_ALLOWANCES.waist },
      // 11 -> 10: the ¼in sprung out at the corner. Straight, and deliberately the
      // same shape as the underside's 26 -> 25, which it is sewn to.
      { segments: [{ kind: 'line', to: copy(p['10']) }], by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['topside hem']!.segments, by: HEM },
      { segments: seams['topside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 5 -> X -> 9 -> 6: the front fall, half of the master seat-seam curve.
      { segments: seatSeam.segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The underside, running: the fishtail's back B–F, the top edge on to 26 with the
 * dart cut into it at 28, the spring to 25, side seam to 18, the hem to 21, inseam
 * up to 19, then the seat seam home to B.
 */
function undersideOutline(
  p: FcPlainTopPoints,
  seams: DraftedSeams,
  sides: SideSeamRuns,
  seatSeam: Path,
): AllowedRing {
  const w = undersideWaistEdge(p, sides).segments;

  return {
    start: copy(p['B']),
    stretches: [
      // B -> F is dead straight — the back of the **fishtail**. F is a corner and
      // meant to be one: it is the point of the tail. Then the top edge on to the
      // dart's mouth, straight, because 28 is placed on the 26–F chord.
      { segments: w.slice(0, 2), by: TROUSER_ALLOWANCES.waist },
      // The dart. NET, and not because a dart is sewn net: the two sides of a dart
      // ARE the sewing lines, so insetting them would draw a stitching line round a
      // shape that is already one. Four segments — down to the belly, on to the
      // point, back up to the belly, out to the far side of the mouth.
      { segments: w.slice(2, 6), by: 0 },
      // ... and on to the side-seam corner at 26. This is the stretch the waistline
      // blend spends itself in, and the only one on this edge the book does not
      // quantify.
      { segments: w.slice(6), by: TROUSER_ALLOWANCES.waist },
      // 26 -> 25: the spring, sewn to the topside's 11 -> 10.
      { segments: [{ kind: 'line', to: copy(p['25']) }], by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['underside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['underside hem']!.segments, by: HEM },
      { segments: seams['underside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 19 -> 22 -> 23 -> C -> B: the seat seam, the other half of the master curve.
      { segments: reverseRun(seatSeam).segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * A hem, from 18 across to the inseam, through the military hem's centre point.
 *
 * Flat at both ends so it meets each seam without a corner. The topside hollows
 * `HEM_HOLLOW` **up** and the underside rounds the same amount **down**; together
 * that is the military hem, and the pair slant the bottom so the trouser sits over
 * the shoe with minimal break. Both start at 18, which is the point the two pieces
 * share at the bottom of the side seam.
 */
function hem(p: FcPlainTopPoints, centre: 'hemT' | 'hemU', to: '17' | '21'): SeamRun<FcPlainTopPointId> {
  return buildRun(p, '18', [
    {
      kind: 'curve',
      to: centre,
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: sub(p[to], p['18']) }],
    },
    { kind: 'curve', to, shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** The topside's finished top edge, 6 to 11, dead level — both ends on the 2 line. */
function topsideTopEdge(p: FcPlainTopPoints): Path {
  return { start: copy(p['6']), segments: [{ kind: 'line', to: copy(p['11']) }] };
}

/**
 * The underside's waist edge: the fishtail's straight back B–F, the straight run on
 * to the dart, the dart itself, and the blended sweep home to 26.
 *
 * **Straight from F to the dart, and it is the construction that makes it so.** 28 is
 * placed ⅙ scale + ¼in from 26 *toward F*, so F, 28 and 26 are collinear by
 * definition; a run that has to pass through all three and is asked for no bow
 * between them is a straight edge, and the engraving draws that stretch straight. It
 * also removes what would otherwise be circular — the figure is measured *along the
 * top edge*, and if that edge were curved between them the chord would not be the
 * measurement.
 *
 * **Free at F**, deliberately: the tip of a fishtail is a corner in the book, not
 * something to smooth away.
 *
 * **Pinned at 26**, to whatever makes the waistline carry straight on across the side
 * seam into the topside's top edge — the tailor's requirement rather than the book's
 * drawing, worked out by `waistline.ts`. `TOPSIDE_WAIST_GIVE_DEG` is 0, so the level
 * top edge 6–11 stays exactly as drawn and the whole correction lands in the last
 * stretch, which is where the book's own drawing puts what shaping there is.
 *
 * **Half-span handles on that stretch, not the fitter's usual full ones.** With the
 * start on the chord and the end a few degrees off it, full handles push the control
 * polygon into an S; short ones keep the bow single, which is the same choice
 * `mtoc/pleatedTopTrouserPieces.ts` had to make for the same reason.
 */
function undersideWaistEdge(p: FcPlainTopPoints, runs: SideSeamRuns): Path {
  const [mouthFar, mouthNear] = dartMouthCorners(p);
  const [bellyFar, bellyNear] = dartBelly(p);
  const point = dartPoint(p);

  const join = joinSides(sideSeamEdgesFrom(p, runs));
  const { leaving } = crossingDirections(
    sewnFlat(join.onto, join.moving),
    // The topside's top edge arriving at 11. Dead straight, so its chord is its
    // direction anywhere along it.
    sub(p['11'], p['6']),
    // Only a landmark naming which way any give would be spent, and there is none to
    // spend. The chord back up the edge will do.
    sub(p['F'], p['26']),
    TOPSIDE_WAIST_GIVE_DEG,
  );

  // The edge's own direction of travel, F toward 26. Straight all the way to the
  // dart, so the last stretch sets off along it.
  const alongEdge = normalize(sub(p['26'], p['F']));
  const span = dist(mouthNear, p['26']);
  const home = fitThrough([copy(mouthNear), copy(p['26'])], {
    startTangent: scale(alongEdge, span / 2),
    // Negated: `leaving` is how the edge sets off from 26 travelling round the
    // garment, and this run reaches 26 from the other side.
    endTangent: scale(leaving, -span / 2),
  });

  return {
    start: copy(p['B']),
    segments: [
      { kind: 'line', to: copy(p['F']) },
      { kind: 'line', to: copy(mouthFar) },
      { kind: 'line', to: copy(bellyFar) },
      { kind: 'line', to: copy(point) },
      { kind: 'line', to: copy(bellyNear) },
      { kind: 'line', to: copy(mouthNear) },
      ...home,
    ],
  };
}

/** The dart's axis: 28 toward 3, "draw a line from 28 to 3". */
function dartAxis(p: FcPlainTopPoints): { from: Point; to: Point } {
  return { from: p['28'], to: p['3'] };
}

/**
 * The dart's two corners **at 28**, `DART_MOUTH_AT_28` apart across the top edge —
 * "it is slightly open at 28".
 *
 * Returned far-corner-first, i.e. the one nearer F, because that is the order the
 * edge meets them travelling B → F → 26.
 */
function dartMouthCorners(p: FcPlainTopPoints): [far: Point, near: Point] {
  const [near, far] = mouthOf(dartAxis(p), p['28'], DART_MOUTH_AT_28, p['26']);
  return [far, near];
}

/**
 * The dart's two widest points: half `DART_WIDTH` either side of its **belly**,
 * square to the dart's own axis.
 *
 * Returned far-side-first for the same reason as the mouth's corners.
 */
function dartBelly(p: FcPlainTopPoints): [far: Point, near: Point] {
  const [near, far] = mouthOf(dartAxis(p), dartBellyAt(p), DART_WIDTH, p['26']);
  return [far, near];
}

/**
 * Where along the dart it is at its widest: **where it crosses the underside's
 * waistline**, which is the line the waist measure is applied along, C→25.
 *
 * The tailor: *"fish dart is going to be widest at waist."* That is a construction,
 * not a figure, and this book supplies the line — *"apply this amount at C and
 * continue to 25 half the waist measure plus 2in."* — so C→25 **is** the underside's
 * waistline. The waist edge above it, B–F–28–26, is the top of the piece and not the
 * waist. Same construction as MTOC's plain-top, which uses its own D→27.
 *
 * The rival reading is the horizontal squared across from 7, which the book also
 * draws and also calls the waist line, and it is ruled out by a prediction made
 * before the measurement: a ½in dart has to close at an angle a cutter would draw.
 * Against C→25 the crossing lands 2.50in down a 4½in dart and it closes at 7° a
 * side; against the 7-horizontal it lands at 3.86in, ⅝in from the point, closing at
 * 21°. See `DART_WIDTH`.
 */
function dartBellyAt(p: FcPlainTopPoints): Point {
  return rayMeetsLine(p['28'], sub(p['3'], p['28']), p['C'], p['25']);
}

/** The dart's lower end, `DART_LENGTH` from 28 down the 28→3 line. */
function dartPoint(p: FcPlainTopPoints): Point {
  const axis = normalize(sub(p['3'], p['28']));
  return { x: p['28'].x + axis.x * DART_LENGTH, y: p['28'].y + axis.y * DART_LENGTH };
}

/**
 * Each piece's side seam, walked from its waist corner down the leg.
 *
 * The corners are 11 and 26, not 10 and 25: the 11-to-10 and 26-to-25 stretches are
 * the spring at the top of the seam, they are sewn to each other, and so the
 * stitching starts above them. A named function rather than an inline spec entry
 * because `undersideWaistEdge` needs this join while the seams record is still being
 * built.
 */
function sideSeamEdgesFrom(p: FcPlainTopPoints, runs: SideSeamRuns): JoinEdges {
  return {
    onto: { start: copy(p['11']), segments: [{ kind: 'line', to: copy(p['10']) }, ...runs.topside.segments] },
    moving: { start: copy(p['26']), segments: [{ kind: 'line', to: copy(p['25']) }, ...runs.underside.segments] },
  };
}

/**
 * The four joins, derived from what this diagram decides —
 * `trouserPieces.ts#trouserJoinGeometry` holds the formula, and everything reads
 * `(points, seams)` so the table, the tests and the blend cannot drift apart.
 *
 * - **The seat seam is sewn up to B**, the corner the fishtail forks from — so, by
 *   the tailor's rule for a fishtail back, the two tails above it are sewn
 *   separately and `backCrossingEdges`' angle is the **fork**, not a corner.
 * - **The fly crossing is square without being asked**: 6 to 11 is level and the
 *   front fall runs dead vertical up the 9–7–6 line, which is the case the tailor
 *   described as "a right angled corner".
 * - The forks are **5 and 19**; the side-seam corners **11 and 26**.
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
} = trouserJoinGeometry<FcPlainTopPointId>({
  topEdge: (p) => topsideTopEdge(p),
  waistEdge: (p, seams) => undersideWaistEdge(p, sideSeamRuns(seams)),
  inseamForks: { topside: '5', underside: '19' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildFcPlainTopSeatSeam,
});
