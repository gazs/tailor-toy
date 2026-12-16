/**
 * Assembling Diagram 69's points into finished pattern pieces.
 *
 * Same approach as the other MTOC trousers — `trouserPieces.ts`'s header has the
 * split between what is every trouser's and what is this diagram's. Two pieces:
 * topside and underside. The page's band is named only by its width being
 * deducted from the rise ("less width of waistband required"); it drafts no band
 * piece, so none is built.
 *
 * What is this draft's own:
 *
 * - **The side seam is ruled.** "The latter runs straight from 8 to bottom" —
 *   no hip fullness, no knee hollow: two rules, 8–3 and 3–11, breaking 1.7° at 3
 *   (the three stations are not collinear — see K11's reading). The underside's
 *   runs from 15, ½in clear of 3, back into the topside's rule at the knee.
 * - **The pleats are folds, not cuts.** P1, P2, R1, R2 sit *on* the top edge and
 *   take nothing out of it — the same treatment as both books' pleated drafts.
 * - **The vee is an open V dart** in the underside waist, `veeMouth` — every one
 *   of its figures guessed, see the constants in `westEndTrousers.ts`.
 * - **Permanent turn-ups** ("with pleats, and p.t.u."), the shared 1¾+1¾+1in
 *   fold-back. The page states no length deduction for them — unlike Diagram 3's
 *   1in — so the stated lengths are drafted verbatim; on the tailor's list.
 *
 * The seat seam is not built here: `westEndSeatSeam.ts` builds it as one curve
 * across both pieces so it stays continuous when they are sewn.
 */

import { reverseRun } from '../../geom/path';
import { fitThrough } from '../../geom/fit';
import type { Path, Point } from '../../geom/types';
import { dist, normalize, scale, sub } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import type { OffsetStretch } from '../../geom/offset';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import { buildRun, runFrom } from '../seams';
import { joinSides, sewnFlat, type JoinEdges } from '../joins';
import { crossingDirections, TOPSIDE_WAIST_GIVE_DEG } from '../waistline';
import {
  copy,
  flipOutline,
  flipRing,
  type DraftedPieces as DraftedPiecesOf,
  type DraftedSeams as DraftedSeamsOf,
} from '../pieces';
import {
  inseamRun,
  sideSeamRuns,
  trouserJoinGeometry,
  turnUp,
  type SideSeamRuns as SideSeamRunsOf,
} from '../trouserPieces';
import { buildWestEndSeatSeam } from './westEndSeatSeam';
import type { SeamTuning } from '../seatSeam';
import { draftWestEndTrouserAnnotations } from './westEndTrouserAnnotations';
import {
  VEE_FROM_14,
  VEE_LENGTH,
  VEE_WIDTH,
  WEST_END_EXAMPLE_MEASURES,
  draftWestEndTrousers,
  type WestEndTrouserMeasures,
  type WestEndTrouserPointId,
  type WestEndTrouserPoints,
} from './westEndTrousers';

export type DraftedSeams = DraftedSeamsOf<WestEndTrouserPointId>;
export type DraftedPieces = DraftedPiecesOf<WestEndTrouserPointId>;
export type SideSeamRuns = SideSeamRunsOf<WestEndTrouserPointId>;

/** Draft a pair of West End trousers. */
export function draftWestEndTrouserPieces(
  m: WestEndTrouserMeasures = WEST_END_EXAMPLE_MEASURES,
  tuning: SeamTuning = {},
): DraftedPieces {
  const p = draftWestEndTrousers(m, tuning).points;

  const seams: DraftedSeams = {
    // "Draw … the side-seam, 8–3–11. The latter runs straight from 8 to bottom."
    'topside side seam': buildRun(p, '8', [
      { kind: 'line', to: '3' },
      { kind: 'line', to: '11' },
    ]),
    'topside inseam': inseamRun(p, '10', 'K10', '6'),
    // "Draw the side-seam from 15, ½″ clear of 3, running into the topside, as
    // shown." — through S3 and back onto the topside's rule at the knee, sharing
    // its line to the bottom.
    'underside side seam': buildRun(p, '15', [
      { kind: 'curve', to: 'S3', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: sub(p['K11'], p['S3']) }] },
      // Settling onto the straight rule can take a trace of an S on some bodies,
      // exactly as `sideSeamRun`'s own knee stretch does — forbidding it would
      // refuse to draw the seam, not straighten it.
      { kind: 'curve', to: 'K11', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: sub(p['11'], p['K11']) }], opts: { allowInflection: true } },
      { kind: 'line', to: '11' },
    ]),
    'underside inseam': inseamRun(p, 'B13', 'K13', '13'),
  };

  const seat = buildWestEndSeatSeam(p, inseamEdges(p, seams), tuning);

  // Each piece folds its own two leg edges below the bottom line — the p.t.u.
  const turnUps = {
    topside: turnUp(runFrom(p, seams['topside side seam']!, '11'), runFrom(p, seams['topside inseam']!, '10')),
    underside: turnUp(runFrom(p, seams['underside side seam']!, '11'), runFrom(p, seams['underside inseam']!, 'B13')),
  };

  const topsideRing = topsideOutline(p, seams, seat.topside, turnUps.topside.stretches);
  const undersideRing = undersideOutline(p, seams, seat.underside, turnUps.underside.stretches);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(topsideRing)), { label: 'topside' }),
      makePiece(flipOutline(cutLine(undersideRing)), { label: 'underside' }),
    ],
    rings: { topside: flipRing(topsideRing), underside: flipRing(undersideRing) },
    annotations: draftWestEndTrouserAnnotations(p, [...turnUps.topside.creases, ...turnUps.underside.creases]),
    points: p,
    seams,
  };
}

/**
 * The topside, running: top edge 7–8 with the pleat folds on it, the ruled side
 * seam to 11, the turn-up, the leg-seam up to the fork at 6, then the fall home
 * to 7.
 */
function topsideOutline(
  p: WestEndTrouserPoints,
  seams: DraftedSeams,
  seatSeam: Path,
  turnUpStretches: readonly OffsetStretch[],
): AllowedRing {
  return {
    start: copy(p['7']),
    stretches: [
      { segments: topsideTopEdge(p).segments, by: TROUSER_ALLOWANCES.waist },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      ...turnUpStretches,
      { segments: seams['topside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 6 -> 9 -> 7: the fall, half of the master seat-seam curve.
      { segments: seatSeam.segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The underside, running: waist edge 14–15 with the vee cut into it, side seam
 * to 11, the turn-up, leg-seam up to 13, then the seat seam home to 14.
 */
function undersideOutline(
  p: WestEndTrouserPoints,
  seams: DraftedSeams,
  seatSeam: Path,
  turnUpStretches: readonly OffsetStretch[],
): AllowedRing {
  const waist = undersideWaistEdge(p, sideSeamRuns(seams)).segments;
  return {
    start: copy(p['14']),
    stretches: [
      // The waist edge with the vee's mouth cut into it. The two sides of the
      // mouth are net — a dart is sewn on the lines drawn, not inside them.
      { segments: [waist[0]!], by: TROUSER_ALLOWANCES.waist },
      { segments: [waist[1]!, waist[2]!], by: 0 },
      { segments: waist.slice(3), by: TROUSER_ALLOWANCES.waist },
      { segments: seams['underside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      ...turnUpStretches,
      { segments: seams['underside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 13 -> 12 -> 14: the seat seam, the other half of the master curve.
      { segments: reverseRun(seatSeam).segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The topside's top edge, 7 to 8, with the pleats' fold points on it.
 *
 * Straight the whole way — squared from the 5–7 line at 7, which is what makes
 * the waistline cross the fly mirror-join square — and the pleats are folds, so
 * P1, P2, R1 and R2 sit *on* it and take nothing out.
 */
function topsideTopEdge(p: WestEndTrouserPoints): Path {
  return {
    start: copy(p['7']),
    segments: [
      { kind: 'line', to: copy(p['P1']) },
      { kind: 'line', to: copy(p['P2']) },
      { kind: 'line', to: copy(p['R1']) },
      { kind: 'line', to: copy(p['R2']) },
      { kind: 'line', to: copy(p['8']) },
    ],
  };
}

/**
 * The vee's three corners on the underside waist: mouth centre `VEE_FROM_14`
 * along the edge from 14, `VEE_WIDTH` wide, apex `VEE_LENGTH` square into the
 * piece. Every figure guessed — the page says only "a vee" — see the constants.
 * Returned far-corner-first (nearer 14), the order the edge meets them.
 */
export function veeMouth(p: WestEndTrouserPoints): [far: Point, apex: Point, near: Point] {
  const e = normalize(sub(p['15'], p['14']));
  const centre = {
    x: p['14'].x + e.x * VEE_FROM_14,
    y: p['14'].y + e.y * VEE_FROM_14,
  };
  // Square to the edge, into the piece — the side the fork lies, which is down.
  const inward = e.y <= 0 ? { x: e.y, y: -e.x } : { x: -e.y, y: e.x };
  const half = VEE_WIDTH / 2;
  return [
    { x: centre.x - e.x * half, y: centre.y - e.y * half },
    { x: centre.x + inward.x * VEE_LENGTH, y: centre.y + inward.y * VEE_LENGTH },
    { x: centre.x + e.x * half, y: centre.y + e.y * half },
  ];
}

/**
 * The underside's waist edge, 14 to 15, with the vee's mouth cut into it.
 *
 * Straight from 14 — the square's own arm, fixed square to the seat seam, which
 * is the centre-back mirror-join condition — as far as the vee, and hollowed
 * over the last stretch, from the vee to 15, so the waistline carries straight
 * on into the topside's top edge once the side seam is closed (`waistline.ts`).
 * The same treatment, for the same reason, as the pleated-top's H-to-22 hollow,
 * including the truing: closing the vee rotates everything past its mouth about
 * the apex by the mouth's own angle, so the flat edge departs the mouth
 * counter-rotated by exactly that angle and the *sewn* edge runs smooth.
 */
function undersideWaistEdge(p: WestEndTrouserPoints, runs: SideSeamRuns): Path {
  const [far, apex, near] = veeMouth(p);
  const span = dist(near, p['15']);

  const join = joinSides(sideSeamEdgesFrom(p, runs));
  const { leaving } = crossingDirections(
    sewnFlat(join.onto, join.moving),
    // The topside's top edge, arriving at 8. Straight end to end, so its chord
    // is its direction anywhere along it.
    sub(p['8'], p['7']),
    // Only a landmark naming which way any give would be spent — the chord to 14.
    sub(p['14'], p['15']),
    TOPSIDE_WAIST_GIVE_DEG,
  );

  // The truing angle: what closing the vee rotates the 15-side by.
  const truing = Math.atan2(far.y - apex.y, far.x - apex.x) - Math.atan2(near.y - apex.y, near.x - apex.x);
  const straightOn = normalize(sub(p['15'], p['14']));
  const cosT = Math.cos(-truing);
  const sinT = Math.sin(-truing);
  const departure = { x: straightOn.x * cosT - straightOn.y * sinT, y: straightOn.x * sinT + straightOn.y * cosT };

  // Half-span handles, for the same reason as the pleated-top's: they keep the
  // control polygon convex, so the bow is single rather than an S.
  const hollow = fitThrough([near, copy(p['15'])], {
    startTangent: scale(departure, span / 2),
    // Negated: `leaving` is how the edge sets off from 15 travelling round the
    // garment, and this run reaches 15 from the other side.
    endTangent: scale(leaving, -span / 2),
  });

  return {
    start: copy(p['14']),
    segments: [
      { kind: 'line', to: copy(far) },
      { kind: 'line', to: copy(apex) },
      { kind: 'line', to: copy(near) },
      ...hollow,
    ],
  };
}

/**
 * Each piece's side seam, walked from its own waist corner down the leg —
 * the topside's from 8, the underside's from 15; no sprung stub on either.
 */
function sideSeamEdgesFrom(p: WestEndTrouserPoints, runs: SideSeamRuns): JoinEdges {
  return {
    onto: runFrom(p, runs.topside, '8'),
    moving: runFrom(p, runs.underside, '15'),
  };
}

/**
 * The four joins, derived from what Diagram 69 decides —
 * `trouserPieces.ts#trouserJoinGeometry` holds the formula. What this draft's
 * figures mean:
 *
 * - **The seat seam is sewn right up to 14** — a banded draft, no fishtail, so
 *   the waist edge genuinely crosses the centre-back join, square by the
 *   square's own construction.
 * - **The fly crossing is square by construction too**: the top edge is squared
 *   from the 5–7 line at 7 and the fly edge runs straight down that line.
 * - The forks are **6 and 13**; the side-seam corners **8 and 15**.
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
} = trouserJoinGeometry<WestEndTrouserPointId>({
  topEdge: (p) => topsideTopEdge(p),
  waistEdge: (p, seams) => undersideWaistEdge(p, sideSeamRuns(seams)),
  inseamForks: { topside: '6', underside: '13' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildWestEndSeatSeam,
});
