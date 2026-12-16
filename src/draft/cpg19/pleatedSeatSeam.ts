/**
 * The 19th edition's Diagram 3 seat seam — its instance of `seatSeam.ts`,
 * which has the argument for why this is one curve and not two.
 *
 * ---------------------------------------------------------------------------
 * THE RUN
 * ---------------------------------------------------------------------------
 * Opened out flat along the inseam, the whole seam runs from the underside's
 * waist corner, down through the crotch, up to the topside's waist:
 *
 *     21 → 20 → (26 ≡ 13) → 14 → A → 1
 *
 * with two stretches drawn against a rule rather than faired, both of which the
 * book names:
 *
 *   21 → 20        the seat angle line — "draw the seat angle line from 19, 20 to 21"
 *   A → 1          the topside's front edge above A, dead plumb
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
 * A IS WHERE THE CURVE HANDS OVER, AND THE PAGE SAYS SO
 * ---------------------------------------------------------------------------
 * "A from O, 5ins." puts a point on the fly line and the drawing turns out of the
 * straight edge there. So the front crotch curve is one sweep from 13 through 14 up
 * to A, arriving plumb, and the edge above A is the straight run to 1.
 *
 * The 17th edition names no such point, and its draft has to read the handover off
 * the engraving: the tailor's reading there is that the curve clears 2 on the fly
 * side by "about ⅛in, maybe even a ¼" and the straight starts from that miss point,
 * which leaves the whole front edge leaning about 1.5° and the top edge squared to
 * the lean. Here the straight is plumb, the top edge leaves 1 square to it for
 * nothing, and **whether the curve clears 2 is an output rather than a figure** —
 * 2 keeps its job as the seat line's marker, with 4 measured from it.
 *
 * There is still no corner where curve and straight meet: the curve arrives
 * travelling plumb, which is the straight's own bearing. Pinning that arrival is
 * what keeps the edge fair — left free it once came in 27 degrees off, with a
 * visible kink. Fairing curve and straight as one spline instead bows the straight
 * run, which the diagram plainly draws against a rule.
 */

import { apply, applyToPath } from '../../geom/mat';
import { copy, normalize, sub } from '../../geom/vec';
import type { JoinEdges } from '../joins';
import type { Point, Segment } from '../../geom/types';
import { diagonalUpLeft, onLineAtY } from '../bookGeometry';
import { SEAT_RULER_FIGURES, hump } from '../seatRuler';
import { forkTangent, openedFlat, ruledAtTheFork, type SeamFigure, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { Cpg19PleatedPoints } from './pleatedTrousers';

/** The topside's fork point: the left end of the fork line. */
const TOPSIDE_FORK = '13' as const;

/**
 * The handover at A, and the bearing of the straight front edge above it.
 *
 * Published because the seam and the top edge both need it: the seam ends its curve at
 * A travelling on this bearing, and `topsideTopEdge` leaves 1 **square to it** so the
 * waistline runs on across the sewn fly. A and 1 are both on the fly line, so the
 * bearing is plumb and the square comes free — where the 17th edition's leaning front
 * edge makes the top edge give by a degree and a half.
 */
export function frontEdge(p: Cpg19PleatedPoints): { handover: Point; upToTheWaist: Point } {
  return { handover: p['A'], upToTheWaist: normalize(sub(p['1'], p['A'])) };
}

export interface Cpg19PleatedSeatSeam extends SeatSeam {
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

/** The figures this seam's shape hangs off: the shaper's two, and the one engraving reading. */
export const CPG19_PLEATED_SEAT_SEAM_FIGURES: readonly SeamFigure[] = [
  ...SEAT_RULER_FIGURES,
  BACK_DIAGONAL_FIGURE,
];

/**
 * Build both halves of Diagram 3's seat seam.
 *
 * `faired` gives one segment per span, so the fork lands exactly on a segment
 * boundary and the split needs no subdivision.
 */
export function buildCpg19PleatedSeatSeam(
  p: Cpg19PleatedPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): Cpg19PleatedSeatSeam {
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

  // Topside: out of the fork on the shared tangent, up through the waypoint at 14 to
  // A, arriving plumb so the straight run to 1 carries straight on. See `A IS WHERE THE
  // CURVE HANDS OVER` in the file header.
  const { handover, upToTheWaist } = frontEdge(p);
  const topsideSegments: Segment[] = [
    ...ruledAtTheFork([fork, p['14'], handover], { start: acrossTheFork, end: upToTheWaist }, 'start', ruler.fly),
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
