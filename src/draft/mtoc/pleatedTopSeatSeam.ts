/**
 * The Pleated-Top draft's seat seam — MTOC Diagram 3's instance of `seatSeam.ts`.
 *
 * That file has the argument for why this is **one curve and not two**, and the
 * machinery for opening the two pieces out flat along the inseam. What is written
 * down here is only what MTOC says: which points the run passes through, in what
 * order, and where it is pinned.
 *
 * The run, from the underside's sprung top down through the fork and up to the
 * topside's front corner:
 *
 *     20 → L → (21 ≡ 5) → 9 → 8 → (straight) → 6
 *
 * One structural difference from the plain-top's C → S → L → 23 is worth naming:
 * **this draft names no S.** The plain-top's seam settles onto the seat angle line
 * at S (a point the book locates) and runs the line dead straight down to L; here
 * the book says only *"Draw the seat-seam from 20 through L down to 21 making the
 * hollow contour below L as indicated"*, with no point where the curve from the
 * spring meets the line. So the 20 → L stretch is faired as one curve **arriving
 * at L along the seat angle line** — the closest shape to the plain-top's that
 * invents no point the book does not have. The belt-variant corner 23 lies a
 * whisker off this curve (it is measured down the 20–L chord); the seam is not
 * made to pass through it, because the book uses 23 to start the waist tape, not
 * to shape this seam.
 */

import { apply, applyToPath } from '../../geom/mat';
import type { JoinEdges } from '../joins';
import type { Point, Segment } from '../../geom/types';
import { copy, normalize, sub } from '../../geom/vec';
import { SEAT_RULER_FIGURES, hump } from '../seatRuler';
import { diagonalUpLeft } from '../bookGeometry';
import { faired, forkTangent, openedFlat, ruledAtTheFork, type SeamFigure, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { PleatedTopTrouserPoints } from './pleatedTopTrousers';

/**
 * Which point the topside's fork sits at.
 *
 * **5, not W.** The dress is an option cut on the right leg only, exactly as on
 * the plain-top ("as described in the plain-top trousers draft"), and the
 * construction says so the same two ways: the underside's fork is swept from 5,
 * and the seat angle line is drawn from W — which it could not be if W were the
 * fork itself.
 */
const TOPSIDE_FORK = '5' as const;

/** Straight up, for pinning the topside's arrival at 8. */
const UP: Point = { x: 0, y: 1 };

/**
 * Where the 45° diagonal up from 4 — the crotch-corner point, the fly vertical's
 * base — meets the seat seam, in inches from 4.
 *
 * The engraving's own crossing, measured through the committed frame at the
 * tailor's instruction (*"fix all of them according to their own illustrations"*,
 * after the West End correction): the drawn seat seam crosses at 2.59in where
 * the faired L-to-fork run stood at 2.88 — the same shed-depth fault, a third of
 * an inch of it, that the tailor caught on the West End draft. The waypoint is
 * built into the run, the same construction as CPG's pleated draft's own
 * `backDiagonal`.
 */
export const PLEATED_TOP_BACK_DIAGONAL: SeamFigure = {
  key: 'backDiagonal',
  label: 'seat: waypoint out from 4 on the diagonal',
  value: 2.59,
  min: 2,
  max: 3,
  step: 0.0625,
  unit: 'in',
  basis: 'read',
  why: 'The engraving through the committed frame: the drawn seat seam crosses the 45° diagonal from 4 at 2.59in, where the faired run stood at 2.88 — per the tailor, the drafts\' crotch curves are corrected to their own illustrations.',
};

/** The figures this seam's shape hangs off: the shaper's two, and the engraving's crossing. */
export const PLEATED_TOP_SEAT_SEAM_FIGURES: readonly SeamFigure[] = [
  ...SEAT_RULER_FIGURES,
  PLEATED_TOP_BACK_DIAGONAL,
];

/**
 * Build both halves of MTOC Diagram 3's seat seam.
 *
 * `faired` gives one segment per span, so the fork lands exactly on a segment
 * boundary and splitting there needs no subdivision at all.
 */
export function buildPleatedTopSeatSeam(
  p: PleatedTopTrouserPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): SeatSeam {
  const ruler = hump(tuning);
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p[TOPSIDE_FORK]; // === apply(sewn, p['21']), by construction

  // Square across the inseam, on the side 1 lies — pointing into the piece. Both
  // halves are pinned to this same direction, so the fork is smooth on both counts
  // and there is no corner to blend afterwards. `seatSeam.ts#forkTangent`.
  const acrossTheFork = forkTangent(inseams.onto, fork, p['1']);

  const p20 = apply(sewn, p['20']);
  const pL = apply(sewn, p['L']);
  const p19 = apply(sewn, p['19']);
  const downTheLine = normalize(sub(pL, p19));

  // The braces top crosses the centre-back join at 20 — no fishtail on a banded
  // draft — and a mirror join is smooth only where the crossing edge meets the
  // seam square (`joins.ts`). The top edge's direction at 20 is the book's (the
  // straight run toward H); the seam's start tangent is the one direction here
  // nothing quantifies, so it is the one that takes the pin: square to that
  // edge, on the side L lies. Left free it misses square by 1.3°, twice that
  // across the sewn join.
  const alongTopEdge = normalize(sub(apply(sewn, p['H']), p20));
  const square = { x: -alongTopEdge.y, y: alongTopEdge.x };
  const towardL = sub(pL, p20);
  const offTheSpring =
    square.x * towardL.x + square.y * towardL.y >= 0 ? square : { x: -square.x, y: -square.y };

  // The back seam runs:
  //
  //   20 -> L     swinging in off the ½in spring at 20, arriving tangent to the
  //               seat angle line at L — no named point between, see the header
  //   L -> fork   the hollow, "making the hollow contour below L as indicated",
  //               kept on a gradual curve to 21
  //
  // Note what is NOT in the run: 19 and 23. 19 is the construction point the
  // spring is taken from, and 23 only starts the waist tape — fitting the seam
  // through either would be the mistake `docs/reading-tailoring-drafts.md` §8
  // records against Diagram 2's C, a run made to touch a point the book uses to
  // locate something else.
  // The crotch waypoint: the engraving's own crossing of the diagonal from 4,
  // carried into sewn space so the drawn seam passes through it where the plate
  // draws it. See `PLEATED_TOP_BACK_DIAGONAL`.
  const crotch = apply(sewn, diagonalUpLeft(p['4'], tuning['backDiagonal'] ?? PLEATED_TOP_BACK_DIAGONAL.value));

  const undersideSegments: Segment[] = [
    ...faired([p20, pL], { start: offTheSpring, end: downTheLine }),
    ...ruledAtTheFork([pL, crotch, fork], { start: downTheLine, end: acrossTheFork }, 'end', ruler.back),
  ];

  // The fly line, "shaped from 8 through 9 to 5" — 9 is a point ON the edge, the
  // bisector point, exactly the plain-top's 13. Above 8 the front edge is straight
  // up the fly vertical to 6, so the curve ends at 8 pinned vertical and the run to
  // 6 is a line: continuous without the curve invading the straight part.
  const topsideSegments: Segment[] = [
    ...ruledAtTheFork([fork, p['9'], p['8']], { start: acrossTheFork, end: UP }, 'start', ruler.fly),
    { kind: 'line', to: copy(p['6']) },
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs 20 → L → 21.
    underside: applyToPath(unsewn, { start: copy(p20), segments: undersideSegments }),
    sewn,
  };
}
