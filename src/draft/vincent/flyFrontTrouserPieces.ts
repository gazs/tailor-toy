/**
 * The fly-front trousers' points assembled into a topside and an underside.
 *
 * `trouserPieces.ts`'s header has the split between what every trouser shares and what
 * this diagram says. What this one says, that the shared runs do not:
 *
 * - **The topside's side seam is hollowed below the knee.** *"From N to O is practically
 *   straight, whilst from O to P is slightly hollowed. This is the style of sideseam which
 *   fits the figure best"* — and the class is marked down for O to P *"being quite
 *   straight"*. N→O is ruled; O→P bows in. The shared run rules knee to bottom, so this
 *   draft builds its own.
 * - **Above the knee the side seam runs M → L → N**: in from the corner to the waist hollow
 *   at L, out over the hip to N.
 * - **The underside's leg seam is a trouser stick both ways.** *"Connect T to U by placing
 *   trouser-stick on the two points … Now I reverse stick and connect U to V, and get a
 *   nice spring towards V."* T→U is a placed portion of the long curve; U→V bows in and
 *   springs out to V. The topside's is *"drawn straight from G to H, and curved nicely up
 *   to F"*, the shared run.
 * - **The underside's side seam leaves the topside's half-way to the knee** and is one with
 *   it below — so both runs share N→O's line and the O→P hollow, built by the same
 *   constraints from the same direction.
 *
 * Seams: ¼in on every seam edge, the book's (p. 5); the bottoms net, the turn-up being an
 * inlay left when cutting.
 */

import { fitThrough } from '../../geom/fit';
import { reverseRun, startTangent } from '../../geom/path';
import type { Path } from '../../geom/types';
import { cross, dist, scale, sub } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import { type Measures } from '../measures';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import { buildRun, fairThrough, type SeamRun } from '../seams';
import { joinSides, sewnFlat, type JoinEdges } from '../joins';
import { tuned, type SeamFigure, type SeamTuning } from '../figures';
import { placeStick, type StickId } from '../curveStick';
import { crossingDirections, TOPSIDE_WAIST_GIVE_DEG } from '../waistline';
import {
  copy,
  flipOutline,
  flipRing,
  type DraftedPieces as DraftedPiecesOf,
  type DraftedSeams as DraftedSeamsOf,
} from '../pieces';
import { inseamRun, sideSeamRuns, trouserJoinGeometry, type SideSeamRuns as SideSeamRunsOf } from '../trouserPieces';
import { buildVincentSeatSeam } from './flyFrontSeatSeam';
import { draftVincentAnnotations } from './flyFrontTrouserAnnotations';
import { VINCENT_EXAMPLE_MEASURES, draftVincentTrousers, type VincentPointId, type VincentPoints } from './flyFrontTrousers';

export type DraftedSeams = DraftedSeamsOf<VincentPointId>;
export type DraftedPieces = DraftedPiecesOf<VincentPointId>;
export type SideSeamRuns = SideSeamRunsOf<VincentPointId>;

/** The bottoms are net: the leg is taken bare and the turn-up left as an inlay (p. 6). */
const HEM = TROUSER_ALLOWANCES.hem;

/**
 * T→U, the trouser stick. Long Curve 2 face up, walked backward from the knee — CPG
 * Diagram 1's underside lay, the same author's book and the same stretch. Not scored on
 * this plate.
 */
export const UNDERSIDE_STICK: { shaper: StickId; flip: boolean } = { shaper: 'long-curve-2', flip: false };

export const VINCENT_STICK_FROM: SeamFigure = {
  key: 'undersideStickFrom',
  label: 'underside leg seam: where on long curve 2 the knee end sits',
  value: 49.75,
  min: 45,
  max: 52.5, // Stop before the rounded end of Long Curve 2.
  step: 0.25,
  unit: 'in',
  basis: 'guessed',
  why: 'CPG Diagram 1\'s underside lay (Long Curve 2 face up, walked back from the knee), carried over because it is the same author\'s stick on the same stretch. Not scored against Diagram 7.',
};

export const VINCENT_STICK_TO: SeamFigure = {
  key: 'undersideStickTo',
  label: 'underside leg seam: where on long curve 2 the fork end sits',
  value: 35.75,
  min: 32,
  max: 40,
  step: 0.25,
  unit: 'in',
  basis: 'guessed',
  why: 'The fork end of the same lay.',
};

export const VINCENT_LEG_FIGURES: readonly SeamFigure[] = [
  VINCENT_STICK_FROM,
  VINCENT_STICK_TO,
];

export function draftVincentPieces(m: Measures = VINCENT_EXAMPLE_MEASURES, tuning: SeamTuning = {}): DraftedPieces {
  const p = draftVincentTrousers(m, tuning).points;
  const sides = sideSeams(p);

  const seams: DraftedSeams = {
    'topside side seam': sides.topside,
    'topside hem': hem(p, 'Q', 'H'),
    'topside inseam': inseamRun(p, 'H', 'G', 'F'),
    'underside side seam': sides.underside,
    'underside hem': hem(p, 'hemU', 'V'),
    'underside inseam': undersideInseam(p, tuning),
  };

  const seat = buildVincentSeatSeam(p, inseamEdges(p, seams), tuning);
  const topside = topsideOutline(p, seams, seat.topside);
  const underside = undersideOutline(p, seams, sides, seat.underside);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(topside)), { label: 'topside' }),
      makePiece(flipOutline(cutLine(underside)), { label: 'underside' }),
    ],
    rings: { topside: flipRing(topside), underside: flipRing(underside) },
    annotations: draftVincentAnnotations(p),
    points: p,
    seams,
  };
}

/**
 * Both side seams, from their corners to P.
 *
 * Diagram 7 shows the hollow at L and a plumb underside through 6.
 * Finish the topside spring at L. Carrying the slope of M–L below the
 * waist pinches the hip, especially when the seat exceeds the waist by
 * more than the worked example’s four inches.
 *
 * Both runs join the N–O rule tangentially, the topside at N and the
 * underside halfway to the knee after passing through 4.
 */
function sideSeams(p: VincentPoints): SideSeamRuns {
  const kneeward = sub(p['O'], p['N']);
  // O→P leaves the knee on N→O's own line and runs out flat at the bottom. With P inside
  // that line, that is a hollow, and how deep falls out of the knee and bottom widths:
  // 0.32in at the worked measures, where Diagram 7 draws 0.46.
  const hollow = {
    kind: 'curve' as const,
    to: 'P' as const,
    shape: [
      { kind: 'smooth' as const, end: 'start' as const },
      { kind: 'flat' as const, end: 'end' as const },
    ],
  };
  const down = sub(p['J'], p['K']);
  const topside = buildRun(p, 'M', [
    { kind: 'curve', to: 'L', shape: [{ kind: 'tangent', end: 'start', dir: sub(p.L, p.M) }, { kind: 'tangent', end: 'end', dir: down }], opts: { allowInflection: true } },
    { kind: 'curve', to: 'N', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: kneeward }], opts: { allowInflection: true } },
    { kind: 'line', to: 'O' },
    hollow,
  ]);

  const underside = buildRun(p, 'sideTop', [
    { kind: 'line', to: '6' },
    { kind: 'placed', to: 'sideMeet', segments: fairThrough([p['6'], p['4'], p['sideMeet']], { start: down, end: kneeward }) },
    { kind: 'line', to: 'O' },
    hollow,
  ]);

  return { topside, underside };
}

/**
 * V → U → T. The stick is laid first, U to T, so the stretch below the knee can arrive on
 * the direction the stick leaves U with — the knee is one run, not a corner.
 */
function undersideInseam(p: VincentPoints, tuning: SeamTuning): SeamRun<VincentPointId> {
  const { V, U, T } = p;
  const rule = sub(U, V);
  // A bearing toward the crease above U also reverses the spring below U.
  // On wider knees try the gentler end of Long Curve 1, then keep the lower
  // leg straight if even that lay would turn inward.
  const turnsIn = (segments: Path['segments']) => cross(rule, startTangent(U, segments)) <= 0;
  const from = Math.min(tuned(VINCENT_STICK_FROM, tuning), VINCENT_STICK_FROM.max);
  const to = tuned(VINCENT_STICK_TO, tuning);
  let stick = placeStick(UNDERSIDE_STICK.shaper, from, to, U, T, UNDERSIDE_STICK.flip).segments;
  if (turnsIn(stick)) {
    stick = placeStick('long-curve-1', 4, 16, U, T, true).segments;
    if (turnsIn(stick)) return inseamRun(p, 'V', 'U', 'T');
  }
  const leavingU = startTangent(p['U'], stick);
  return buildRun(p, 'V', [
    {
      kind: 'curve',
      to: 'U',
      shape: [
        // Runs out flat at V and arrives at U on the stick's own bearing: the spring
        // toward V falls out of that bearing. 0.16in at the worked measures; Diagram 7
        // draws 0.29.
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: leavingU },
      ],
    },
    { kind: 'placed', to: 'T', segments: stick },
  ]);
}

/**
 * A bottom from P across to the leg seam through its named low or high point, flat at both
 * ends so it meets each seam without a corner. The topside rises 1in to Q, the underside
 * drops ½in to hemU.
 */
function hem(p: VincentPoints, centre: 'Q' | 'hemU', to: 'H' | 'V'): SeamRun<VincentPointId> {
  return buildRun(p, 'P', [
    { kind: 'curve', to: centre, shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: sub(p[to], p['P']) }] },
    { kind: 'curve', to, shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** The topside's top edge, K to M, level on the top line. */
function topsideTopEdge(p: VincentPoints): Path {
  return { start: copy(p['K']), segments: [{ kind: 'line', to: copy(p['M']) }] };
}

/**
 * The underside's top: seamTop to Z straight, Z to the side-seam corner hollowed.
 *
 * Free at Z, the fishtail's peak. Pinned at sideTop to whatever carries the waistline
 * straight on across the side seam into the topside's level top edge (`waistline.ts`) —
 * so the hollow is "shape as I have illustrated", and its bearing at the corner is the
 * tailor's requirement rather than the book's drawing.
 */
function undersideWaistEdge(p: VincentPoints, runs: SideSeamRuns): Path {
  const join = joinSides(sideSeamEdgesFrom(p, runs));
  const { leaving } = crossingDirections(sewnFlat(join.onto, join.moving), sub(p['M'], p['K']), sub(p['Z'], p['sideTop']), TOPSIDE_WAIST_GIVE_DEG);
  const span = dist(p['Z'], p['sideTop']);
  return {
    start: copy(p['seamTop']),
    segments: [
      { kind: 'line', to: copy(p['Z']) },
      // `leaving` is how the edge sets off from sideTop round the garment; this run
      // reaches sideTop from the other side.
      ...fitThrough([copy(p['Z']), copy(p['sideTop'])], { endTangent: scale(leaving, -span) }),
    ],
  };
}

/** Each side seam from its waist corner down — the whole run, M→L and sideTop→6 included. */
function sideSeamEdgesFrom(p: VincentPoints, runs: SideSeamRuns): JoinEdges {
  return {
    onto: { start: copy(p['M']), segments: runs.topside.segments },
    moving: { start: copy(p['sideTop']), segments: runs.underside.segments },
  };
}

/** K → M → side seam → P → Q → H → G → F, then the fly home through 1 and front to K. */
function topsideOutline(p: VincentPoints, seams: DraftedSeams, seatSeam: Path): AllowedRing {
  return {
    start: copy(p['K']),
    stretches: [
      { segments: topsideTopEdge(p).segments, by: TROUSER_ALLOWANCES.waist },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['topside hem']!.segments, by: HEM },
      { segments: seams['topside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: seatSeam.segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/** seamTop → Z → sideTop → side seam → P → hemU → V → U → T, then the seat seam home. */
function undersideOutline(p: VincentPoints, seams: DraftedSeams, sides: SideSeamRuns, seatSeam: Path): AllowedRing {
  const top = undersideWaistEdge(p, sides).segments;
  return {
    start: copy(p['seamTop']),
    stretches: [
      { segments: top, by: TROUSER_ALLOWANCES.waist },
      { segments: seams['underside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['underside hem']!.segments, by: HEM },
      { segments: seams['underside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: reverseRun(seatSeam).segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The four joins, derived from what this diagram decides
 * (`trouserPieces.ts#trouserJoinGeometry`). Forks F and T; side-seam corners M and
 * sideTop. The seat seam is sewn to seamTop and the fishtail forks above it.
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
} = trouserJoinGeometry<VincentPointId>({
  topEdge: (p) => topsideTopEdge(p),
  waistEdge: (p, seams) => undersideWaistEdge(p, sideSeamRuns(seams)),
  inseamForks: { topside: 'F', underside: 'T' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildVincentSeatSeam,
});
