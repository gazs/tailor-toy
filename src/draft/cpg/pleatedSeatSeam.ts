/**
 * Diagram 3's seat seam — the Pleated Trousers draft's instance of `seatSeam.ts`,
 * which has the argument for why this is one curve and not two.
 *
 * ---------------------------------------------------------------------------
 * THE RUN
 * ---------------------------------------------------------------------------
 * Opened out flat along the inseam, the whole seam runs from the underside's
 * waist corner, down through the crotch, up to the topside's waist:
 *
 *     21 → 20 → (26 ≡ 13) → 14 → (beside 2) → 1
 *
 * with two stretches drawn against a rule rather than faired, both of which the
 * book names:
 *
 *   21 → 20        the seat angle line — "draw the seat angle line from 19, 20 to 21"
 *   beside 2 → 1   the topside's front edge above the seat line
 *
 * The straight stretch does not end at 20: per the tailor, reading the engraving,
 * the seam runs straight on down the seat angle line **until it is level with 2**,
 * and only then starts curving out to 26. On its way it passes a waypoint the
 * tailor read the same way: a line drawn diagonally up (45°, the same literal
 * diagonal as point 14's) from the construction point 19 meets the seam about
 * 1¼in out — `BACK_DIAGONAL_FIGURE` below. The engraving's ink crosses that
 * diagonal at 1.1in from 19 under this plate's frame, which is the tailor's
 * figure within the plate's own residuals.
 *
 * ---------------------------------------------------------------------------
 * CONTINUOUS BESIDE 2, WHICH THE CURVE MISSES
 * ---------------------------------------------------------------------------
 * The front crotch curve is one continuous sweep from 13 through 14 up into the
 * straight front edge — but per the tailor, reading the engraving, **it does not
 * pass through 2**: it misses it on the fly side ("about ⅛in, maybe even a ¼"),
 * and the edge is straight from that point up to the waist at 1. So 2 joins
 * Diagram 2's C and F as *a point the edge bows toward, not one it passes
 * through* — it is the seat line's marker, and 4 is measured from it, but the
 * seam itself clears it. `FRONT_MISS_FIGURE` holds the depth; the straight's
 * lean is what `frontEdge` publishes and the top edge squares itself to.
 *
 * There is still no corner where curve and straight meet: the curve arrives
 * travelling along the straight's own bearing, the line from the miss point up to
 * 1. Pinning that arrival is what keeps the whole edge fair — left free, the
 * arrival comes in 27 degrees off and puts a visible kink and an inflection in
 * the run. Pinning the tangent is not the same as fairing the curve and the
 * straight as one spline, which bows the straight run the diagram plainly draws
 * against a rule. The straight stretch stays straight;
 * the curve below it just arrives pointing along it.
 */

import { apply, applyToPath } from '../../geom/mat';
import { copy, normalize, sub } from '../../geom/vec';
import type { JoinEdges } from '../joins';
import type { Point, Segment } from '../../geom/types';
import { diagonalUpLeft, left, onLineAtY } from '../bookGeometry';
import { SEAT_RULER_FIGURES, hump } from '../seatRuler';
import { forkTangent, openedFlat, ruledAtTheFork, type SeamFigure, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { PleatedTrouserPoints } from './pleatedTrousers';

/** The topside's fork point: the left end of the fork line. */
const TOPSIDE_FORK = '13' as const;

/**
 * How far the front curve misses 2 by, on the fly side, in inches.
 *
 * The tailor's reading of the engraving: the curve up from 14 does not pass
 * through 2 — it clears it by "about ⅛in, maybe even a ¼" and the edge runs
 * straight from that point to the waist at 1. The plate's own ink at 2's height
 * stands 0.18in out under the committed frame, between the tailor's two figures,
 * so 3/16 is committed and the slider covers both. At 0 the curve passes through
 * 2 and the front edge above it is dead vertical.
 */
export const FRONT_MISS_FIGURE: SeamFigure = {
  key: 'frontMiss',
  label: 'fly: how far the curve clears 2',
  value: 0.1875,
  min: 0,
  max: 0.5,
  step: 0.03125,
  unit: 'in',
  basis: 'read',
  why: 'The tailor read the engraving: the front curve misses 2 by about ⅛in — maybe a ¼ — on the fly side, and the edge is straight from that point to the waist; the plate’s ink at 2’s height stands 0.18in out, so 3/16 is committed. 2 stays the seat line’s marker — a point the edge bows toward, like Diagram 2’s C and F — and the top edge leaves 1 square to the leaning straight so the waistline still crosses the fly clean.',
};

/**
 * The miss point beside 2, and the straight front edge's own bearing up to 1.
 *
 * Published because the seam and the top edge both need it: the seam ends its
 * curve at the miss point travelling on this bearing, and `topsideTopEdge`
 * leaves 1 **square to it** so the waistline runs on across the sewn fly — the
 * same requirement Diagram 2's raised front resolves, with the opposite edge
 * giving way: there the top edge was the book's rule and the seam was squared to
 * it; here the front edge is the engraving's straight and the top edge gives.
 */
export function frontEdge(
  p: PleatedTrouserPoints,
  tuning: SeamTuning = {},
): { missPoint: Point; upToTheWaist: Point } {
  const missPoint = left(p['2'], tuning['frontMiss'] ?? FRONT_MISS_FIGURE.value);
  return { missPoint, upToTheWaist: normalize(sub(p['1'], missPoint)) };
}

export interface PleatedSeatSeam extends SeatSeam {
  /** The direction the seam crosses the fork in, in sewn space. Square to the inseam. */
  readonly forkTangent: Point;
}

/**
 * Where the diagonal up from 19 meets the seat seam, in inches from 19.
 *
 * The tailor's reading of the engraving: the curve out of the seat angle line
 * passes a waypoint about 1¼in from 19 along the 45° up-and-left diagonal — the
 * same literal diagonal the book's "diagonally" means at point 14. Not in the
 * text, so it stays on a slider; the plate's ink crosses the diagonal at 1.1in
 * under this frame, inside its residuals.
 */
export const BACK_DIAGONAL_FIGURE: SeamFigure = {
  key: 'backDiagonal',
  label: 'seat: waypoint out from 19 on the diagonal',
  value: 1.25,
  min: 0.5,
  max: 2,
  step: 0.0625,
  unit: 'in',
  basis: 'read',
  why: 'The tailor read the engraving: a line diagonally up from 19 meets the seat seam about 1¼in out. The curve is shaped through that waypoint; the seam runs straight down the seat angle line until level with 2 before it starts curving.',
};

/** The figures this seam's shape hangs off: the shaper's two, and the two engraving readings. */
export const PLEATED_SEAT_SEAM_FIGURES: readonly SeamFigure[] = [
  ...SEAT_RULER_FIGURES,
  BACK_DIAGONAL_FIGURE,
  FRONT_MISS_FIGURE,
];

/**
 * Build both halves of Diagram 3's seat seam.
 *
 * `faired` gives one segment per span, so the fork lands exactly on a segment
 * boundary and the split needs no subdivision.
 */
export function buildPleatedSeatSeam(
  p: PleatedTrouserPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): PleatedSeatSeam {
  const ruler = hump(tuning);
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p[TOPSIDE_FORK]; // === apply(sewn, p['26']), by construction
  const p21 = apply(sewn, p['21']);
  const p20 = apply(sewn, p['20']);

  // 3 is the far end of the fork line, straight out from 13: it names the topside's
  // side of the inseam without a bare sign. Both halves of the seam are pinned to
  // this bearing, which is what makes the crotch line continuous across the join
  // instead of merely close.
  const acrossTheFork = forkTangent(inseams.onto, fork, p['3']);

  // Underside: straight down the seat angle line from 21 through 20 until level
  // with 2 — the tailor's reading of where the engraved seam leaves the rule —
  // then the hollow out to the fork, shaped through the waypoint on the diagonal
  // from 19. Leaving the straight it continues that line, so the two are smooth.
  const curveStart = apply(sewn, onLineAtY(p['19'], p['20'], p['2'].y));
  const waypoint = apply(sewn, diagonalUpLeft(p['19'], tuning['backDiagonal'] ?? BACK_DIAGONAL_FIGURE.value));
  const downTheLine = normalize(sub(p20, p21));
  const undersideSegments: Segment[] = [
    { kind: 'line', to: copy(p20) },
    { kind: 'line', to: copy(curveStart) },
    ...ruledAtTheFork([curveStart, waypoint, fork], { start: downTheLine, end: acrossTheFork }, 'end', ruler.back),
  ];

  // Topside: out of the fork on the shared tangent, up through the waypoint at 14
  // to the miss point beside 2 — the curve clears 2 on the fly side — arriving
  // along the straight run to 1 so that run carries straight on. See `CONTINUOUS
  // BESIDE 2` in the file header.
  const { missPoint, upToTheWaist } = frontEdge(p, tuning);
  const topsideSegments: Segment[] = [
    ...ruledAtTheFork([fork, p['14'], missPoint], { start: acrossTheFork, end: upToTheWaist }, 'start', ruler.fly),
    { kind: 'line', to: copy(p['1']) },
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs 21 → 20 → 26.
    underside: applyToPath(unsewn, { start: copy(p21), segments: undersideSegments }),
    sewn,
    forkTangent: acrossTheFork,
  };
}
