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
import { draftCpg19NormalTrouserAnnotations } from './normalTrouserAnnotations';
import { SEAM_ALLOWANCE, type Measures } from '../measures';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import type { SeamFigure, SeamTuning } from '../seatSeam';
import { placeStick, type StickId } from '../curveStick';
import { buildRun, type SeamRun } from '../seams';
import { buildCpg19NormalSeatSeam } from './normalSeatSeam';
import { fishLensStretch, fishtailWaistEdge, fishtailWaistSweep } from '../cpg/fishtailBack';
import { joinSides, type JoinEdges } from '../joins';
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
import { CPG19_NORMAL_EXAMPLE_MEASURES, DART_WIDTH, draftCpg19NormalTrousers, type Cpg19NormalPoints, type Cpg19NormalPointId } from './normalTrousers';

export type DraftedSeams = DraftedSeamsOf<Cpg19NormalPointId>;
export type DraftedPieces = DraftedPiecesOf<Cpg19NormalPointId>;
export type SideSeamRuns = SideSeamRunsOf<Cpg19NormalPointId>;

/**
 * What the bottom carries. A hem is net by default (`TROUSER_ALLOWANCES.hem`);
 * this book states otherwise — "10 from 4 equals leg length **plus a seam**" —
 * so the bottom line is drafted ¼in below the finished length and that ¼in is
 * turned up rather than sewn.
 */
const HEM = SEAM_ALLOWANCE;

/**
 * The underside's leg seam is drawn with a long curve stick — *"you can use long
 * curve 1 and long curve 2"* — placed between the drafted knee and fork
 * (`curveStick.ts`), as on the 17th edition's Diagram 1. But not on the same
 * stretch: this edition's narrower leg is cut with a **shallower hollow**, and the
 * underside takes **Long Curve 2 face up from near its cap, walked forward from the
 * knee** — on the drawn seam to 0.013in rms at scale 0.91. The plate is coarse (about 22 px/in — a fifth of an inch), so
 * it fixes the shaper and the depth class, not the fine interval; the interval is
 * the best fit within that.
 *
 * The topside keeps the plain smooth run, as on the 17th's Diagram 1: on this
 * plate a shaper-drawn topside is indistinguishable from the plain run (0.12 against
 * 0.14 rms, under half a pixel), and the 17th's finding — the crotch crossing
 * tilts with a shaper-drawn arrival and the fall's machinery pays — stands against
 * drawing it with a shaper on evidence this thin.
 */
export const UNDERSIDE_STICK: { shaper: StickId; flip: boolean } = { shaper: 'long-curve-2', flip: false };

export const UNDERSIDE_STICK_FROM: SeamFigure = {
  key: 'undersideStickFrom',
  label: 'underside inseam: where on long curve 2 the knee end sits',
  value: 3.5,
  min: 1.75,
  max: 7,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Long Curve 2 face up from near its cap, walked forward from the knee: leaves the knee within 4° of the continued below-knee rule. Read with the drawn seam registered on its own knee and fork before scoring (scripts/side-seam-sweep.ts; the trace and stretch table are beside the plate): 0.013in rms at scale 0.91, against 0.27 for the chord. The turned-over lay chosen against the raw ink sat 0.055 off it — the one of the eleven leg lays that was nearly right.',
};
export const UNDERSIDE_STICK_TO: SeamFigure = {
  key: 'undersideStickTo',
  label: 'underside inseam: where on long curve 2 the fork end sits',
  value: 18.25,
  min: 14,
  max: 22,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The fork end of the same lay.',
};

export const CPG19_NORMAL_LEG_FIGURES: readonly SeamFigure[] = [
  UNDERSIDE_STICK_FROM,
  UNDERSIDE_STICK_TO,
];

/**
 * Draft a pair of trousers.
 *
 * Returns both finished pieces plus the construction lines and numbered marks,
 * ready to drop into a `Scene`.
 */
export function draftCpg19NormalTrouserPieces(m: Measures = CPG19_NORMAL_EXAMPLE_MEASURES, tuning: SeamTuning = {}): DraftedPieces {
  const p = draftCpg19NormalTrousers(m).points;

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
    'topside hem': hem(p, 'AX', '12'),
    // The topside keeps the plain smooth run; the underside is the tailor's shaper
    // placed between the drafted knee and fork — see `CPG19_NORMAL_LEG_FIGURES`.
    'topside inseam': inseamRun(p, '12', '14', '9'),
    'underside waist sweep': waistSweep(p, sides),
    'underside side seam': sides.underside,
    'underside hem': hem(p, 'BX', '18'),
    'underside inseam': inseamRun(p, '18', '17', '16',
      placeStick(
        UNDERSIDE_STICK.shaper,
        tuning['undersideStickFrom'] ?? UNDERSIDE_STICK_FROM.value,
        tuning['undersideStickTo'] ?? UNDERSIDE_STICK_TO.value,
        p['17'], p['16'], UNDERSIDE_STICK.flip,
      ).segments),
  };

  const seat = buildCpg19NormalSeatSeam(p, inseamEdges(p, seams), tuning);
  const topside = topsideOutline(p, seams, seat.topside);
  const underside = undersideOutline(p, seams, seat.underside);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(topside)), { label: 'topside' }),
      makePiece(flipOutline(cutLine(underside)), { label: 'underside' }),
    ],
    rings: { topside: flipRing(topside), underside: flipRing(underside) },
    annotations: draftCpg19NormalTrouserAnnotations(p),
    points: p,
    seams,
  };
}

/**
 * The topside, running: top edge 1–8, side seam down to 13, bottom back to 12,
 * inseam up to the fork at 9, then the seat seam home to 1.
 */
function topsideOutline(p: Cpg19NormalPoints, seams: DraftedSeams, seatSeam: Path): AllowedRing {
  return {
    start: copy(p['1']),
    stretches: [
      { segments: topsideTopEdge(p).segments, by: TROUSER_ALLOWANCES.waist },
      // 8 -> 7: straight, and deliberately the SAME shape as the underside's
      // 25 -> 24. The two are sewn to each other, so they have to match; 8-7 and
      // 25-24 are in fact the identical vector, ¼in out over 2in of rise.
      { segments: [{ kind: 'line', to: copy(p['7']) }], by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 13 -> 12: the bottom, hollowed ¾in up to AX at the centre. Stated by the book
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
 * is hollowed ¾in up to AX and the underside rounded ½in down to BX; together that is the
 * **military hem**, which keeps the break minimal at the front.
 */
function hem(p: Cpg19NormalPoints, centre: 'AX' | 'BX', to: '12' | '18'): SeamRun<Cpg19NormalPointId> {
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
function waistSweep(p: Cpg19NormalPoints, sides: SideSeamRuns): SeamRun<Cpg19NormalPointId> {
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
function undersideOutline(p: Cpg19NormalPoints, seams: DraftedSeams, seatSeam: Path): AllowedRing {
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
      // 13 -> 18: the bottom, rounding ½in down to BX at the centre.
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
function topsideTopEdge(p: Cpg19NormalPoints): Path {
  return { start: copy(p['1']), segments: [{ kind: 'line', to: copy(p['8']) }] };
}

/** The underside's waist edge, 22 to 25 — `fishtailBack.ts#fishtailWaistEdge`. */
function undersideWaistEdge(p: Cpg19NormalPoints, seams: DraftedSeams): Path {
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
function sideSeamEdgesFrom(p: Cpg19NormalPoints, runs: SideSeamRuns): JoinEdges {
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
 *   the seat seam runs dead vertical from 3 up to 1 — the tailor's "that was a
 *   right angled corner". Checked anyway, precisely because it passes.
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
} = trouserJoinGeometry<Cpg19NormalPointId>({
  topEdge: (p) => topsideTopEdge(p),
  waistEdge: (p, seams) => undersideWaistEdge(p, seams),
  inseamForks: { topside: '9', underside: '16' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildCpg19NormalSeatSeam,
});


