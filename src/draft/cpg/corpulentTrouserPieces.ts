/**
 * Assembling the Corpulent Trousers draft's points into finished pattern pieces.
 *
 * Same approach as `normalTrouserPieces.ts` — see that file's header. Two pieces,
 * as there: topside and underside, with no waistband (this draft's top edge is
 * finished the way Diagram 1's is, and the book gives no waistband for it).
 *
 * The seat seam is not built here — it comes from `corpulentSeatSeam.ts`, which
 * builds it as one curve across the fork and splits it between the two pieces, so
 * the crotch line cannot have a corner where they are sewn together.
 *
 * Nearly all of this is Diagram 1's assembly on this draft's numbers. The two
 * places it is not:
 *
 *  - **the topside's top edge runs 9 – 8 – 11**, level for the first ¾in across the
 *    front the corpulency raises 1½in, and then falling away to the side seam, where
 *    Diagram 1's is level and straight the whole way. It is not straight and it is
 *    not hollow: it stands **round** over the belly, which is what passing through 8
 *    gives. See `topEdge`.
 *  - **the bottom carries a permanent turn-up** rather than a military hem, so it
 *    is built the way Diagram 3's is, from `foldBack.ts`.
 */

import { reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import { draftCorpulentTrouserAnnotations } from './corpulentTrouserAnnotations';
import { buildCorpulentSeatSeam } from './corpulentSeatSeam';
import { fishLensStretch, fishtailWaistEdge, fishtailWaistSweep } from './fishtailBack';
import type { Measures } from '../measures';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import type { OffsetStretch } from '../../geom/offset';
import type { SeamFigure, SeamTuning } from '../seatSeam';
import { placeStick, type StickId } from '../curveStick';
import { buildRun, endTangent, runFrom, type SeamRun } from '../seams';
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
  turnUp,
  type SideSeamRuns as SideSeamRunsOf,
} from '../trouserPieces';
import {
  CORPULENT_EXAMPLE_MEASURES,
  DART_WIDTH,
  draftCorpulentTrousers,
  type CorpulentTrouserPointId,
  type CorpulentTrouserPoints,
  type PointDef,
} from './corpulentTrousers';

export type DraftedSeams = DraftedSeamsOf<CorpulentTrouserPointId>;
export type DraftedPieces = DraftedPiecesOf<CorpulentTrouserPointId>;
export type SideSeamRuns = SideSeamRunsOf<CorpulentTrouserPointId>;

/**
 * The underside's leg seam is drawn with a long curve stick — *"you can use long
 * curve 1 and long curve 2"* — placed between the drafted knee and fork
 * (`curveStick.ts`: two points, an arc interval of the shaper, one similarity, no
 * solve). The plate draws the 32–31 stretch hollowed and the text rules it with
 * no figure.
 *
 * Like Diagrams 1 and 3, the seam lies on Long Curve 2 face up: here just short of
 * its cap, walked backward from the knee. It leaves the knee within 4° of the
 * continued below-knee rule and sits on the drawn seam to 0.032in rms at scale
 * 0.91.
 *
 * The topside keeps the plain smooth run, as on both siblings — and for this
 * draft's own reason: every knee-clean lay on the dashed 18–12 hollow arrives at 12 about 14°
 * steeper than the plain run, the crotch crossing (square to the topside's
 * arrival, the mirror-join rule) tilts with it, and the BALL struck from that
 * crossing (`corpulentSeatSeam.ts#ballIntoTheFront`) swells to pass 0.70in in
 * front of F where the engraving draws it at 0.40 — and drags the front edge
 * 0.07in off the C–O rule it is drafted on. The leg's drawn hollow would cost
 * the crotch's drawn shape; the crotch wins. On the open list.
 *
 * The underside's fit is judged short of the fork: the engraving draws the
 * seam's end away from the drafted 31 (the book's swept point wins there, text
 * over engraving), as on Diagram 3.
 */
export const UNDERSIDE_STICK: { shaper: StickId; flip: boolean } = { shaper: 'long-curve-2', flip: false };

export const UNDERSIDE_STICK_FROM: SeamFigure = {
  key: 'undersideStickFrom',
  label: 'underside inseam: where on long curve 2 the knee end sits',
  value: 52.75,
  min: 49,
  max: 53,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Long Curve 2 face up just short of its cap, walked backward from the knee: leaves the knee within 4° of the continued below-knee rule. Read with the drawn seam registered on its own knee and fork before scoring (scripts/side-seam-sweep.ts; the trace and stretch table are beside the plate): 0.032in rms at scale 0.91, against 0.28 for the chord. The Long Curve 1 lay chosen against the raw ink sat 0.24 off it, its hollow 14° too deep at the fork.',
};
export const UNDERSIDE_STICK_TO: SeamFigure = {
  key: 'undersideStickTo',
  label: 'underside inseam: where on long curve 2 the fork end sits',
  value: 37.25,
  min: 33,
  max: 41,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The fork end of the same lay.',
};

export const CORPULENT_LEG_FIGURES: readonly SeamFigure[] = [
  UNDERSIDE_STICK_FROM,
  UNDERSIDE_STICK_TO,
];

/** Draft a pair of corpulent trousers. */
export function draftCorpulentTrouserPieces(m: Measures = CORPULENT_EXAMPLE_MEASURES, tuning: SeamTuning = {}, table?: readonly PointDef[]): DraftedPieces {
  const p = draftCorpulentTrousers(m, table).points;

  // The order is forced, and it is a chain of three links this time rather than the
  // other drafts' two:
  //
  //   inseams      -> the seat seam crosses them square at the fork
  //   top run      -> the waistline continues it across the side seam
  //   waist sweep  -> pinned to that continuation
  //
  // The top run is drawn from the book's own points and needs nothing else; it is
  // the *seat seam* that is squared to **it**, at the fly. The side seams sit
  // outside the chain: they are needed to align the side-seam join, and nothing
  // they depend on depends on them.
  // 10-6-5-17-15 on the topside, 24-21-17-15 on the underside: the same run, and
  // only its top differs, because the two are sewn to each other along it.
  const outward = outwardFrom(p, '3', '6');
  const sides: SideSeamRuns = {
    topside: sideSeamRun(p, { waist: '10', seat: '6', fork: '5', knee: '17', bottom: '15' }, outward),
    underside: sideSeamRun(p, { waist: '24', seat: '21', knee: '17', bottom: '15' }, outward),
  };
  // The topside keeps the plain smooth run; the underside is the tailor's shaper
  // placed between the drafted knee and fork — see `CORPULENT_LEG_FIGURES` above.
  const inseams = {
    topside: inseamRun(p, '16', '18', '12'),
    underside: inseamRun(p, '33', '32', '31',
      placeStick(
        UNDERSIDE_STICK.shaper,
        tuning['undersideStickFrom'] ?? UNDERSIDE_STICK_FROM.value,
        tuning['undersideStickTo'] ?? UNDERSIDE_STICK_TO.value,
        p['32'], p['31'], UNDERSIDE_STICK.flip,
      ).segments),
  };

  const seat = buildCorpulentSeatSeam(p, {
    onto: runFrom(p, inseams.topside, '12'),
    moving: runFrom(p, inseams.underside, '31'),
  }, tuning);
  const topRun = topEdge(p);

  const seams: DraftedSeams = {
    'topside top run': topRun,
    'topside side seam': sides.topside,
    'topside inseam': inseams.topside,
    'underside waist sweep': waistSweep(p, sides, topRun),
    'underside side seam': sides.underside,
    'underside inseam': inseams.underside,
  };

  // Each piece folds its own two leg edges. They are not the same shape: both
  // share the bottom corner at 15, but the topside's inseam ends at 16 and the
  // underside's at 33, an inch further out.
  const turnUps = {
    topside: turnUp(
      runFrom(p, seams['topside side seam']!, '15'),
      runFrom(p, seams['topside inseam']!, '16'),
    ),
    underside: turnUp(
      runFrom(p, seams['underside side seam']!, '15'),
      runFrom(p, seams['underside inseam']!, '33'),
    ),
  };

  const topsideRing = topsideOutline(p, seams, seat.topside, turnUps.topside.stretches);
  const undersideRing = undersideOutline(p, seams, seat.underside, turnUps.underside.stretches);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(topsideRing)), { label: 'topside' }),
      makePiece(flipOutline(cutLine(undersideRing)), { label: 'underside' }),
    ],
    rings: { topside: flipRing(topsideRing), underside: flipRing(undersideRing) },
    annotations: draftCorpulentTrouserAnnotations(p, [...turnUps.topside.creases, ...turnUps.underside.creases]),
    points: p,
    seams,
  };
}

/**
 * The underside waist sweep — `fishtailBack.ts#fishtailWaistSweep`, with this
 * draft's own arriving direction: the top edge is a **curve** here (squared to
 * the fly seam at 9), so its direction at 11 is read off the run with
 * `endTangent`, not off the 8-11 chord — the edge lands about 1.8° flatter than
 * that chord, and §4 of the reading doc is exactly this: a corner is only as
 * good as what you measured it from, and a chord is always flatter than the
 * truth. The direction asked for at 25 leans by that much more than Diagram 1's.
 */
function waistSweep(
  p: CorpulentTrouserPoints,
  sides: SideSeamRuns,
  topRun: SeamRun<CorpulentTrouserPointId>,
): SeamRun<CorpulentTrouserPointId> {
  return fishtailWaistSweep(p, joinSides(sideSeamEdgesFrom(p, sides)), endTangent(p['9'], topRun.segments));
}

/**
 * The topside, running: top edge 9–8–11, the ¼in down to 10, side seam to 15, the
 * turn-up, inseam up to the fork at 12, then the seat seam home to 9.
 */
function topsideOutline(
  p: CorpulentTrouserPoints,
  seams: DraftedSeams,
  seatSeam: Path,
  turnUpStretches: readonly OffsetStretch[],
): AllowedRing {
  return {
    start: copy(p['9']),
    stretches: [
      { segments: seams['topside top run']!.segments, by: TROUSER_ALLOWANCES.waist },
      // 11 -> 10: straight, and deliberately the SAME shape as the underside's
      // 25 -> 24. The two are sewn to each other, so they have to match; both are
      // ¼in out over the 2in of rise, so they are the identical vector.
      { segments: [{ kind: 'line', to: copy(p['10']) }], by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      ...turnUpStretches,
      { segments: seams['topside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 12 -> 9: the fly, half of the master seat-seam curve.
      { segments: seatSeam.segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The underside, running: waist run 22 to 25 with the dart cut out of it, side
 * seam down to 15, the turn-up, inseam up to 31, then the seat seam home to 22.
 */
function undersideOutline(
  p: CorpulentTrouserPoints,
  seams: DraftedSeams,
  seatSeam: Path,
  turnUpStretches: readonly OffsetStretch[],
): AllowedRing {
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
      { segments: waistRun[1]!.segments, by: TROUSER_ALLOWANCES.waist },
      // 25 -> 24: the ¼in sprung out at the corner. Straight, and the same shape as
      // the topside's 11 -> 10, which it is sewn to.
      { segments: [{ kind: 'line', to: copy(p['24']) }], by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['underside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      ...turnUpStretches,
      { segments: seams['underside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 31 -> 22: the seat seam, the other half of the master curve.
      { segments: reverseRun(seatSeam).segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The topside's finished top edge, 9 down to 11 — **one shaped run, not a straight
 * line**.
 *
 * "Shape the top run from 11 to 9 and 8" says *shape*, and the tailor has confirmed
 * why it cannot be straight: "because we added that extra point 9, the top line is
 * not going to be perfectly straight… we also want to be able to make the top line
 * continuous if two topsides are sewn together, the same way we did with the
 * topside+underside before."
 *
 * The two topsides are sewn to each other down the fly seam, and the waistline
 * crosses that join. A piece sewn to its own **mirror image** meets itself smoothly
 * only where the crossing edge is square to the seam — and it is the **fly seam
 * that gives**, not this edge. The book puts three points on this run and draws 8
 * and 9 level, so the run leaves 9 dead level through 8; the fly seam's shape
 * between 7 and 9 is what the book never states, and it is pinned to arrive at 9
 * square to this edge (`corpulentSeatSeam.ts`, which publishes the arrival as
 * `flyTangent`). Diagrams 1 and 3 satisfy the squareness without trying, because
 * their front edge is vertical at the top and their top edge horizontal — "this
 * was not a problem until now because that was a right angled corner" — and this
 * draft's raised front is what breaks it.
 *
 * It arrives at 11 **flat**, so the ¼in down to 10 takes over with no curvature
 * step; where it *points* at 11 is then what the waistline blend has to continue
 * across the side seam, rather than something chosen for it.
 *
 * The result is a gentle arch: the level rule through 8, then a 5/16in bow falling
 * away to 11 (the draft table prints both stretches). Sewn to its mirror image it
 * is one unbroken curve over the belly, highest at the centre front, which is what
 * a corpulent figure wants and what the two proportional drafts get from a flat
 * top edge and a right angle.
 *
 * **8 is on it, exactly.** Squared instead to a fly seam faired without constraint,
 * the edge leaves 9 pointing 9.5° downhill, runs 0.12in under 8, and scoops in over
 * a belly. Per the tailor, the free edge is the one the book never shapes, and "it
 * should be touching 8." `docs/mistakes.md` §4.
 */
function topEdge(p: CorpulentTrouserPoints): SeamRun<CorpulentTrouserPointId> {
  return buildRun(p, '9', [
    // 9 to 8 is level and the book puts both points there, so it is drawn as the
    // rule it is. It also fixes the direction the whole edge leaves 9 in, which is
    // what the fly seam is squared to.
    { kind: 'line', to: '8' },
    // And on to the side seam, continuing without a corner at 8 and arriving flat.
    { kind: 'curve', to: '11', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** The same run as a bare `Path`, for the callers that only want the edge. */
function topsideTopEdge(p: CorpulentTrouserPoints, seams: DraftedSeams): Path {
  return { start: copy(p['9']), segments: [...seams['topside top run']!.segments] };
}

/** The underside's waist edge, 22 to 25 — `fishtailBack.ts#fishtailWaistEdge`. */
function undersideWaistEdge(p: CorpulentTrouserPoints, seams: DraftedSeams): Path {
  return fishtailWaistEdge(p, seams['underside waist sweep']!);
}

/**
 * Each piece's side seam, walked from its waist corner down the leg.
 *
 * The corner is 11 and 25, not 10 and 24: the 11-to-10 and 25-to-24 stretches are
 * the ¼in sprung out at the top of the seam, they are sewn to each other, and so
 * the stitching — and the join — starts above them. A named function rather than
 * an inline spec entry because `waistSweep` needs this join while the seams
 * record is still being built.
 */
function sideSeamEdgesFrom(p: CorpulentTrouserPoints, runs: SideSeamRuns): JoinEdges {
  return {
    onto: { start: copy(p['11']), segments: [{ kind: 'line', to: copy(p['10']) }, ...runs.topside.segments] },
    moving: { start: copy(p['25']), segments: [{ kind: 'line', to: copy(p['24']) }, ...runs.underside.segments] },
  };
}

/**
 * The four joins, derived from what Diagram 2 decides —
 * `trouserPieces.ts#trouserJoinGeometry` holds the formula, and everything reads
 * `(points, seams)` so the table, the tests and the blend cannot drift apart.
 * What this draft's figures mean:
 *
 * - **The seat seam is sewn up to 22 and not above.** The tailor: "for a fishtail
 *   back we join up until 22, where it forks out is sewn separately." So
 *   `backCrossingEdges`' 56° is the fishtail's fork, not a corner in the
 *   waistline.
 * - **The fly join is the one the top edge is shaped for** — see `topEdge`. On
 *   the two proportional drafts the crossing comes out square for nothing; here
 *   the raised front breaks the right angle and the crossing had to be built, so
 *   `flySeamJoinSides` is what measures whether it was.
 * - The forks are **12 and 31**; the side-seam corners **11 and 25**.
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
} = trouserJoinGeometry<CorpulentTrouserPointId>({
  topEdge: (p, seams) => topsideTopEdge(p, seams),
  waistEdge: (p, seams) => undersideWaistEdge(p, seams),
  inseamForks: { topside: '12', underside: '31' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildCorpulentSeatSeam,
});




