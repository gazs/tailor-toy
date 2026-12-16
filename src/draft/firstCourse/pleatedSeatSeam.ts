/**
 * The First Course pleated draft's seat seam — its instance of `seatSeam.ts`.
 *
 * That file has the argument for why this is **one curve and not two**, and the
 * machinery for opening the two pieces out flat along the inseam. What is here is
 * only what the book says: which points the run passes through, in what order, and
 * where it is straight.
 *
 *     20 → 18 → (21 ≡ 5) → 9 → 8 → (straight) → 6
 *
 * **One stretch shorter than the plain top's**, and the difference is real rather
 * than an omission. There the run is `B → C → 23 → (straight down the line) → 22 →
 * fork`, because 23 and 22 are both drafted on the seat angle line and the seam is
 * ruled between them. Here the book names only 18 on that line and starts the seam
 * at 20, ½in off it — *"shape the seat-seam from the latter point through 18 to 21,
 * hollowing as shown"* — so there is no pair of points to rule between, and the seam
 * swings in from the spring, touches the line at 18, and hollows away to the fork.
 *
 * The book gives no figure for the hollow at all ("as shown"), where the plain top
 * says ⅜in. `draft-table-fc-pleated.ts` measures what the drawn seam comes to and
 * prints it, so the two can be compared.
 */

import { apply, applyToPath } from '../../geom/mat';
import type { JoinEdges } from '../joins';
import type { Point, Segment } from '../../geom/types';
import { copy, normalize, sub } from '../../geom/vec';
import { SEAT_RULER_FIGURES, hump } from '../seatRuler';
import { diagonalUpLeft } from '../bookGeometry';
import { faired, forkTangent, openedFlat, ruledAtTheFork, type SeamFigure, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { FcPleatedPoints } from './pleatedTrousers';

/**
 * Which point the topside's fork sits at.
 *
 * **5, not A.** The dress is an option cut on the right leg — "mark out the 'dress'
 * as shown by the dash lines" — and the underside's seat line is drawn *from* A,
 * which it could not be if A were the fork itself. Same reasoning as every other
 * draft here.
 */
const TOPSIDE_FORK = '5' as const;

/** Straight up, for pinning the topside's arrival at 8. */
const UP: Point = { x: 0, y: 1 };

/** The two figures this seam's shape hangs off, both the shaper's. */
/**
 * Where the 45° diagonal up from 4 — the crotch-corner point, the fly vertical's
 * base — meets the seat seam, in inches from 4.
 *
 * The engraving's own crossing, measured through the committed frame at the
 * tailor's instruction (*"fix all of them according to their own illustrations"*):
 * the drawn seat seam crosses at 2.49in where the faired 18-to-fork run stood at
 * 2.80 — the same shed-depth fault the tailor caught on the West End draft.
 */
export const FC_PLEATED_BACK_DIAGONAL: SeamFigure = {
  key: 'backDiagonal',
  label: 'seat: waypoint out from 4 on the diagonal',
  value: 2.49,
  min: 2,
  max: 3,
  step: 0.0625,
  unit: 'in',
  basis: 'read',
  why: 'The engraving through the committed frame: the drawn seat seam crosses the 45° diagonal from 4 at 2.49in, where the faired run stood at 2.80 — per the tailor, the drafts\' crotch curves are corrected to their own illustrations.',
};

/** The figures this seam's shape hangs off: the shaper's two, and the engraving's crossing. */
export const FC_PLEATED_SEAT_SEAM_FIGURES: readonly SeamFigure[] = [
  ...SEAT_RULER_FIGURES,
  FC_PLEATED_BACK_DIAGONAL,
];

/** Build both halves of the First Course pleated draft's seat seam. */
export function buildFcPleatedSeatSeam(
  p: FcPleatedPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): SeatSeam {
  const ruler = hump(tuning);
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p[TOPSIDE_FORK]; // === apply(sewn, p['21']), by construction

  // Square across the inseam, on the side 1 lies — i.e. pointing into the piece.
  // Both halves are pinned to this same direction, so the fork is smooth on both
  // counts and there is no corner to blend afterwards.
  const acrossTheFork = forkTangent(inseams.onto, fork, p['1']);

  const p20 = apply(sewn, p['20']);
  const p18 = apply(sewn, p['18']);
  const pA = apply(sewn, p['A']);
  // The seat angle line's own direction, downward — the bearing the seam carries
  // through 18. Pinned at both ends of that point so the seam touches the line
  // there rather than crossing it at an angle, which is what "draw the seat line
  // from A through 18" makes it.
  const downTheLine = normalize(sub(pA, p18));

  // The top edge crosses the centre-back join at 20 — no fishtail on a banded draft
  // — and a mirror join is smooth only where the crossing edge meets the seam
  // **square** (`joins.ts`). The top edge's direction at 20 is the book's: 20-19-24
  // is a straight run it tells you to connect. The seam's start tangent is the one
  // direction here that nothing quantifies — "shape the seat-seam … hollowing as
  // shown" — so it is the one that takes the pin. Left free it misses square by
  // 3.7°, which is 7.4° across the sewn join. Same construction and the same
  // argument as `mtoc/pleatedTopSeatSeam.ts`.
  const alongTopEdge = normalize(sub(apply(sewn, p['19']), p20));
  const square = { x: -alongTopEdge.y, y: alongTopEdge.x };
  const toward18 = sub(p18, p20);
  const offTheSpring =
    square.x * toward18.x + square.y * toward18.y >= 0 ? square : { x: -square.x, y: -square.y };

  // The crotch waypoint: the engraving's own crossing of the diagonal from 4,
  // carried into sewn space so the drawn seam passes through it where the plate
  // draws it. See `FC_PLEATED_BACK_DIAGONAL`.
  const crotch = apply(sewn, diagonalUpLeft(p['4'], tuning['backDiagonal'] ?? FC_PLEATED_BACK_DIAGONAL.value));

  const undersideSegments: Segment[] = [
    ...faired([p20, p18], { start: offTheSpring, end: downTheLine }),
    ...ruledAtTheFork([p18, crotch, fork], { start: downTheLine, end: acrossTheFork }, 'end', ruler.back),
  ];

  // The front fall, "shaped from 6 through 8 and 9 to 5" — so 9 is a point ON the
  // edge, which the book states outright. Above 8 the front edge is straight up the
  // fly vertical to 6, so the curve ends at 8 with its tangent pinned vertical and
  // the run to 6 is a line.
  const topsideSegments: Segment[] = [
    ...ruledAtTheFork([fork, p['9'], p['8']], { start: acrossTheFork, end: UP }, 'start', ruler.fly),
    { kind: 'line', to: copy(p['6']) },
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs 20 → 18 → 21.
    underside: applyToPath(unsewn, { start: copy(p20), segments: undersideSegments }),
    sewn,
  };
}
