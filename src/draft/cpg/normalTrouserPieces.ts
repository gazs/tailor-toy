/**
 * Assembling Diagram 1's points into two finished pattern pieces.
 *
 * The draft names points; this file decides which runs of them are straight, which
 * are faired into curves, and in what order they close the ring. What is here is
 * only what Diagram 1 says — `trouserPieces.ts` holds everything that is true of every
 * trouser, and its header sets out where the line between them falls.
 *
 * The seat seam is not built here either: `normalSeatSeam.ts` builds it as one curve
 * across both pieces so it stays continuous when they are sewn.
 *
 * Everything is computed in drafting space (y up) and flipped once at the end, so
 * the runs read in the same orientation as the book.
 */

import { reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { dir } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import { draftNormalTrouserAnnotations } from './normalTrouserAnnotations';
import { EXAMPLE_MEASURES, SEAM_ALLOWANCE, type Measures } from '../measures';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import type { SeamFigure, SeamTuning } from '../seatSeam';
import { buildRun, type SeamRun } from '../seams';
import { buildNormalSeatSeam } from './normalSeatSeam';
import { fishLensStretch, fishtailWaistEdge, fishtailWaistSweep } from './fishtailBack';
import { joinSides, type JoinEdges } from '../joins';
import { placeStick, type StickId } from '../curveStick';
import {
  copy,
  flipOutline,
  flipRing,
  type DraftedPieces as DraftedPiecesOf,
  type DraftedSeams as DraftedSeamsOf,
} from '../pieces';
import {
  inseamRun,
  outwardFrom,
  sideSeamRun,
  trouserJoinGeometry,
  type SideSeamRuns as SideSeamRunsOf,
} from '../trouserPieces';
import { DART_WIDTH, draftNormalTrousers, type NormalTrouserPoints, type NormalTrouserPointId, type PointDef } from './normalTrousers';

export type DraftedSeams = DraftedSeamsOf<NormalTrouserPointId>;
export type DraftedPieces = DraftedPiecesOf<NormalTrouserPointId>;
export type SideSeamRuns = SideSeamRunsOf<NormalTrouserPointId>;

/**
 * What the bottom carries. A hem is net by default (`TROUSER_ALLOWANCES.hem`);
 * this book states otherwise — "10 from 4 equals leg length **plus a seam**" —
 * so the bottom line is drafted ¼in below the finished length and that ¼in is
 * turned up rather than sewn.
 */
const HEM = SEAM_ALLOWANCE;

/**
 * Draft a pair of trousers.
 *
 * Returns both finished pieces plus the construction lines and numbered marks,
 * ready to drop into a `Scene`.
 */
/**
 * The leg seams are drawn with the tailor's long curve sticks — *"you can use long
 * curve 1 and long curve 2"* — placed between the drafted knee and fork
 * (`curveStick.ts`: two points, an arc interval of the shaper, one similarity, no
 * solve). The plate draws both knee-to-fork stretches hollowed toward the crease
 * where the text rules 9–14 and 16–17 with no figure.
 *
 * TWO rulings govern the lay, and they pull against each other at the knee: the
 * shape should follow the drawn seam, and — the tailor — *"it should never bow
 * inwards at the knee."* The engraved seams themselves leave the knee about 15°
 * inside the continued below-knee rule, so the plate loses that one point of
 * style. What each seam can honestly have:
 *
 * - **The underside** gets both: Long Curve 2 face up, walked backward from the
 *   knee toward the fork (`from > to`) — leaves the knee within 1° of the rule AND
 *   sits on the plate's drawn 16–17 seam to 0.017in rms at scale 0.95.
 * - **The topside** cannot have both — its fork stands 0.14in inside its own
 *   continued rule, and no stretch of either shaper leaves the knee clean and still
 *   draws the dashed 9–14 hollow (swept exhaustively; the drawn hollow needs the
 *   inward kink the rule forbids). "Never" wins: the topside keeps the plain
 *   smooth run — tangent exactly on the rule at the knee by construction, flat at
 *   the fork — and gives up the engraving's hollow.
 *
 * The sliders are the gesture of sliding the shaper;
 * `test/draft/normalTrousers.test.ts` holds the knee rule against them.
 */
export const UNDERSIDE_STICK: { shaper: StickId; flip: boolean } = { shaper: 'long-curve-2', flip: false };

export const UNDERSIDE_STICK_FROM: SeamFigure = {
  key: 'undersideStickFrom',
  label: 'underside inseam: where on long curve 2 the knee end sits',
  value: 49.75,
  min: 45,
  max: 54,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Long Curve 2 face up, walked backward from the knee: leaves the knee within 1° of the continued below-knee rule. Read with the drawn seam registered on its own knee and fork before scoring (scripts/side-seam-sweep.ts; the trace and stretch table are beside the plate): 0.017in rms at scale 0.95, against 0.25 for the straight chord. The Long Curve 1 lay chosen against the raw ink sat 0.17 off it, its hollow 9° too deep at the fork.',
};
export const UNDERSIDE_STICK_TO: SeamFigure = {
  key: 'undersideStickTo',
  label: 'underside inseam: where on long curve 2 the fork end sits',
  value: 35.75,
  min: 32,
  max: 40,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The fork end of the same lay.',
};

export const NORMAL_LEG_FIGURES: readonly SeamFigure[] = [
  UNDERSIDE_STICK_FROM,
  UNDERSIDE_STICK_TO,
];

export function draftNormalTrouserPieces(m: Measures = EXAMPLE_MEASURES, tuning: SeamTuning = {}, table?: readonly PointDef[]): DraftedPieces {
  const p = draftNormalTrousers(m, table).points;

  // Every shaped run, built once and named, in an order the dependencies force:
  // the side seams first, because the underside's waist sweep is pinned to the
  // direction the waistline crosses the side-seam join; then the inseams, because
  // the seat seam crosses them square at the fork and is aligned along them.
  const outward = outwardFrom(p, '3', '6');
  const sides: SideSeamRuns = {
    // 7-6-5-15-13 on the topside, 24-21-15-13 on the underside: the same run, and
    // only its top differs, because the two are sewn to each other along it.
    topside: sideSeamRun(p, { waist: '7', seat: '6', fork: '5', knee: '15', bottom: '13' }, outward),
    underside: sideSeamRun(p, { waist: '24', seat: '21', knee: '15', bottom: '13' }, outward),
  };

  const seams: DraftedSeams = {
    'topside side seam': sides.topside,
    'topside hem': hem(p, 'A', '12'),
    // The topside keeps the plain smooth run; the underside is the tailor's shaper
    // placed between the drafted knee and fork — see `NORMAL_LEG_FIGURES` above.
    'topside inseam': inseamRun(p, '12', '14', '9'),
    'underside waist sweep': waistSweep(p, sides),
    'underside side seam': sides.underside,
    'underside hem': hem(p, 'B', '18'),
    'underside inseam': inseamRun(p, '18', '17', '16',
      placeStick(
        UNDERSIDE_STICK.shaper,
        tuning['undersideStickFrom'] ?? UNDERSIDE_STICK_FROM.value,
        tuning['undersideStickTo'] ?? UNDERSIDE_STICK_TO.value,
        p['17'], p['16'], UNDERSIDE_STICK.flip,
      ).segments),
  };

  const seat = buildNormalSeatSeam(p, inseamEdges(p, seams), tuning);
  const topside = topsideOutline(p, seams, seat.topside);
  const underside = undersideOutline(p, seams, seat.underside);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(topside)), { label: 'topside' }),
      makePiece(flipOutline(cutLine(underside)), { label: 'underside' }),
    ],
    rings: { topside: flipRing(topside), underside: flipRing(underside) },
    annotations: draftNormalTrouserAnnotations(p),
    points: p,
    seams,
  };
}

/**
 * The topside, running: top edge 1–8, side seam down to 13, bottom back to 12,
 * inseam up to the fork at 9, then the seat seam home to 1.
 */
function topsideOutline(p: NormalTrouserPoints, seams: DraftedSeams, seatSeam: Path): AllowedRing {
  return {
    start: copy(p['1']),
    stretches: [
      { segments: topsideTopEdge(p).segments, by: TROUSER_ALLOWANCES.waist },
      // 8 -> 7: straight, and deliberately the SAME shape as the underside's
      // 25 -> 24. The two are sewn to each other, so they have to match; 8-7 and
      // 25-24 are in fact the identical vector, ¼in out over 2in of rise.
      { segments: [{ kind: 'line', to: copy(p['7']) }], by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 13 -> 12: the bottom, rising 1in to A at the centre. Stated by the book
      // rather than taken from the default, which is net: "10 from 4 equals leg
      // length plus a seam" puts the bottom line ¼in below the finished length.
      { segments: seams['topside hem']!.segments, by: HEM },
      { segments: seams['topside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 9 -> 1: the fly, half of the master seat-seam curve.
      { segments: seatSeam.segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * A hem, from 13 across to the inseam, through its named centre point.
 *
 * Level at the centre and flat at both ends, so it meets each seam without a
 * corner and reads as one shallow sweep rather than two halves. The topside
 * rises 1in to A and the underside drops ½in to B; together that is the
 * **military hem**, which keeps the break minimal at the front.
 */
function hem(p: NormalTrouserPoints, centre: 'A' | 'B', to: '12' | '18'): SeamRun<NormalTrouserPointId> {
  return buildRun(p, '13', [
    {
      kind: 'curve',
      to: centre,
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: dir(p['13'], p[to]) }],
    },
    { kind: 'curve', to, shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/**
 * The underside waist sweep — `fishtailBack.ts#fishtailWaistSweep`, with this
 * draft's own arriving direction: the top edge is a dead-straight 1-to-8 line,
 * so its chord is its direction at the corner.
 *
 * The check that this reading is the book's intent: the direction the blend asks
 * the edge to leave 25 at comes out 165.75°, against the book's own 22-25 line
 * at 165.06° — three quarters of a degree apart, and nothing arranged it. The
 * line the blend asks for is one the book already draws, and the fishtail is a
 * departure from it that returns to it.
 */
function waistSweep(p: NormalTrouserPoints, sides: SideSeamRuns): SeamRun<NormalTrouserPointId> {
  return fishtailWaistSweep(p, joinSides(sideSeamEdgesFrom(p, sides)), dir(p['1'], p['8']));
}

/**
 * The underside, running: waist run 22 to 25 with the dart cut out of it, side
 * seam down to 13, bottom across to 18, inseam up to 16, then the seat seam
 * home to 22.
 *
 * The underside carries the seam allowance for both pieces, which is why it is
 * an inch wider than the topside at 17 and 18 while sharing 15 and 13 on the
 * side-seam side.
 */
function undersideOutline(p: NormalTrouserPoints, seams: DraftedSeams, seatSeam: Path): AllowedRing {
  const waistRun = seams['underside waist sweep']!.stretches;

  return {
    start: copy(p['22']),
    stretches: [
      // 22 -> 27 is dead straight — the **fishtail back**. The tip at 27 is a
      // corner, and meant to be: it is the point of the tail.
      {
        segments: [{ kind: 'line', to: copy(p['27']) }, ...waistRun[0]!.segments],
        by: TROUSER_ALLOWANCES.waist,
      },
      // The dart, cut out — a lens with a pinch at 28, not a notch in the edge.
      // `fishtailBack.ts#fishLensStretch` says why it is net.
      fishLensStretch(p, DART_WIDTH),
      // ... and on along the sweep to the side seam corner at 25.
      { segments: waistRun[1]!.segments, by: TROUSER_ALLOWANCES.waist },
      // 25 -> 24: the ¼in shaped out at the corner. Straight, and the same shape
      // as the topside's 8 -> 7, which it is sewn to.
      { segments: [{ kind: 'line', to: copy(p['24']) }], by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['underside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 13 -> 18: the bottom, dropping ½in to B at the centre.
      { segments: seams['underside hem']!.segments, by: HEM },
      // 18 -> 16: the inseam, an inch outside the topside's and shaped the same
      // way. That inch is the "1in. for seams" at 17/18, which is a separate
      // question from this ¼in — see `allowances.ts`.
      { segments: seams['underside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 16 -> 22: the seat seam, the other half of the master curve.
      { segments: reverseRun(seatSeam).segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}


/** The topside's finished top edge, 1 to 8, dead straight. */
function topsideTopEdge(p: NormalTrouserPoints): Path {
  return { start: copy(p['1']), segments: [{ kind: 'line', to: copy(p['8']) }] };
}

/** The underside's waist edge, 22 to 25 — `fishtailBack.ts#fishtailWaistEdge`. */
function undersideWaistEdge(p: NormalTrouserPoints, seams: DraftedSeams): Path {
  return fishtailWaistEdge(p, seams['underside waist sweep']!);
}

/**
 * Each piece's side seam, walked from its waist corner down the leg.
 *
 * The corner is 8 and 25, not 7 and 24: the 8-to-7 and 25-to-24 stretches are
 * the ¼in shaped out at the top of the seam, and they are sewn to each other,
 * so the stitching — and the join — starts above them. They are drafted as bare
 * points rather than as part of the seam runs, so they are put back on the front
 * of each run here; the alignment chord is measured through them.
 *
 * A named function rather than an inline spec entry because `waistSweep` needs
 * this join while the seams record is still being built.
 */
function sideSeamEdgesFrom(p: NormalTrouserPoints, runs: SideSeamRuns): JoinEdges {
  return {
    onto: { start: copy(p['8']), segments: [{ kind: 'line', to: copy(p['7']) }, ...runs.topside.segments] },
    moving: { start: copy(p['25']), segments: [{ kind: 'line', to: copy(p['24']) }, ...runs.underside.segments] },
  };
}

/**
 * The four joins, derived from what Diagram 1 decides —
 * `trouserPieces.ts#trouserJoinGeometry` holds the formula, and everything reads
 * `(points, seams)` so the table, the tests and the blend cannot drift apart.
 * What this draft's figures mean:
 *
 * - **The waist crossing is the sweep, never its chord.** The sweep lands on 25
 *   nearly 7° flatter than the `25 -> 28` chord, and reading the chord
 *   under-reported this join's corner as 3.4° when it is 10.6°.
 * - **The seat seam is sewn up to 22 and not above.** The tailor: "for a fishtail
 *   back we join up until 22 (using corpulent's numbers), where it forks out is
 *   sewn separately." So `backCrossingEdges`' 68° is the **fork of the
 *   fishtail**, not a corner to blend out.
 * - **The fly crossing is square without being asked**: 1 to 8 is horizontal and
 *   the front edge runs dead vertical up the fly line from where the fall rejoins
 *   it to 1 — the tailor's "that was a right angled corner". The fall clears 3
 *   below that (`normalSeatSeam.ts#FRONT_MISS_FIGURE`), which moves nothing at 1.
 * - The forks are **9 and 16** — 9, not D; `normalSeatSeam.ts#TOPSIDE_FORK` has
 *   the argument.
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
} = trouserJoinGeometry<NormalTrouserPointId>({
  topEdge: (p) => topsideTopEdge(p),
  waistEdge: (p, seams) => undersideWaistEdge(p, seams),
  inseamForks: { topside: '9', underside: '16' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildNormalSeatSeam,
});


