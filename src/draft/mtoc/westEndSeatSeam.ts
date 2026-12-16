/**
 * The West End trousers' seat seam — Diagram 69's instance of `seatSeam.ts`.
 *
 * That file has the argument for why this is **one curve and not two**, and the
 * machinery for opening the two pieces out flat along the inseam. What is here is
 * only what p. 263 says: which points the run passes through, and where it is
 * pinned.
 *
 * The run, from the underside's sprung waist corner down through the fork and up
 * the fall to the fly's waist:
 *
 *     14 → 12 → (13 ≡ 6) → 9 → 7
 *
 * *"Draw the seat-seam from 12 to 13, curving exactly into the topside run"* says
 * two things, and the first reading here caught only one. The fork bargain every
 * draft strikes — opened flat along the inseam, the underside arrives at the fork
 * on the bearing the fall leaves it on, `forkTangent`'s job — and ALSO the depth:
 * the seam runs down INTO the topside's drawn fall and hugs the crotch corner
 * with it, which the faired 12-to-fork run did not do. It crossed the crotch
 * diagonal 2.44in from 5, a seat the tailor sent back as *"very shallow. this
 * would be very uncomfortable"*. The tailor's figure is `SEAT_DIAGONAL_FROM_5`,
 * built in as a waypoint the run passes through.
 *
 * What the page does **not** fix is the seam's slant above the fork curve, and
 * unlike the Chapter drafts there is no seat angle line to take it from: the top
 * is anchored only at 12, and 14 stands on the seam produced. `SEAT_SLANT_DEG`
 * (guessed, 15° off the plate) is that judgement, held in the point table so the
 * points 14 and 15 and this seam cannot disagree about it. The *"slight spring at
 * 14"* is the sibling drafts' construction: 14 stands `SPRING_AT_14` off the ruled
 * line and the seam swings in off it, starting square to the waist edge — which
 * keeps the seat mirror-join square at the waist crossing.
 */

import { apply, applyToPath } from '../../geom/mat';
import type { JoinEdges } from '../joins';
import type { Segment } from '../../geom/types';
import { copy, normalize, sub } from '../../geom/vec';
import { BACK_HUMP_FIGURE, FLY_HUMP_FIGURE, seatRuler } from '../seatRuler';
import { figureIn } from '../figures';
import { faired, forkTangent, openedFlat, ruledAtTheFork, type SeamTuning, type SeatSeam } from '../seatSeam';
import { ruledFourteen, type WestEndTrouserPoints } from './westEndTrousers';

/**
 * How far from 5, measured on the diagonal that halves the crotch corner (between
 * the 5–9 line and the 5–6 fork line), the seat seam passes. **The tailor's own
 * figure, given as a correction**: *"seat seam is very shallow. this would be
 * very uncomfortable … diagonally from 5 it is currently [2½] but it should be
 * 1 3/8."* Built in as a point the run must pass through — a waypoint, per the
 * standing rule that the tailor reads curves as constructions — because no value
 * of the hump slider could reach it: the faired 12-to-fork run crossed the
 * diagonal at 2.44in and the slider's whole range moved it a sixth of an inch.
 */
export const SEAT_DIAGONAL_FROM_5 = 1.375;

/**
 * The shaper's two figures, with the fly's hump settled: the tailor, at the
 * slider in front of the plate — *"i see you have a slider. 0 looks best."* At 0
 * the fall is a plain clothoid, curvature one sign the whole way, and it can no
 * longer cross the 5–7 line and hollow the fly below 9, which the drawn hump
 * made it do by an eighth of an inch. The back hump stays the drawing's 1,
 * still a guess.
 */
export const WEST_END_SEAT_SEAM_FIGURES = [
  BACK_HUMP_FIGURE,
  {
    ...FLY_HUMP_FIGURE,
    value: 0,
    basis: 'read',
    why: 'Settled by the tailor at the slider: "0 looks best." A plain clothoid — at any hump the fall crossed the 5–7 line and hollowed the front fly below 9.',
  },
] as const;

/** Build both halves of Diagram 69's seat seam. */
export function buildWestEndSeatSeam(
  p: WestEndTrouserPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): SeatSeam {
  const ruler = {
    back: seatRuler('back', figureIn(WEST_END_SEAT_SEAM_FIGURES, 'backHump', tuning)),
    fly: seatRuler('fly', figureIn(WEST_END_SEAT_SEAM_FIGURES, 'flyHump', tuning)),
  };
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p['6']; // === apply(sewn, p['13']), by construction

  // Square across the inseam, on the side 1 lies — pointing into the piece. Both
  // halves are pinned to this same direction, so the fork is smooth on both
  // counts and there is no corner to blend afterwards. `seatSeam.ts#forkTangent`.
  const acrossTheFork = forkTangent(inseams.onto, fork, p['1']);

  const p14 = apply(sewn, p['14']);
  const p12 = apply(sewn, p['12']);

  // The ruled top, in sewn space: from the square's own corner (14 before its
  // spring) down through 12 — the direction the square's arm lay along.
  const downTheSeam = normalize(sub(p12, apply(sewn, ruledFourteen(p))));

  // The waist edge crosses the centre-back join at 14, and a mirror join is
  // smooth only where the crossing edge meets the seam square (`joins.ts`). The
  // square's construction says the same thing, so the seam leaves the sprung 14
  // square to the 14–15 edge, on the side 12 lies.
  const alongTopEdge = normalize(sub(apply(sewn, p['15']), p14));
  const square = { x: -alongTopEdge.y, y: alongTopEdge.x };
  const toward12 = sub(p12, p14);
  const offTheSpring =
    square.x * toward12.x + square.y * toward12.y >= 0 ? square : { x: -square.x, y: -square.y };

  // The crotch waypoint, in draft space: `SEAT_DIAGONAL_FROM_5` out from 5 on
  // the diagonal halving the crotch corner — then carried into sewn space, where
  // the run is built, so the drawn seam passes through it exactly where the
  // tailor measures it, on the superimposed pieces.
  const to9 = normalize(sub(p['9'], p['5']));
  const to6 = normalize(sub(p['6'], p['5']));
  const bis = normalize({ x: to9.x + to6.x, y: to9.y + to6.y });
  const crotch = apply(sewn, {
    x: p['5'].x + bis.x * SEAT_DIAGONAL_FROM_5,
    y: p['5'].y + bis.y * SEAT_DIAGONAL_FROM_5,
  });

  // The back seam runs:
  //
  //   14 -> 12      swinging in off the ⅛in spring at 14, arriving on the ruled slant
  //   12 -> crotch  "from 12 to 13, curving exactly into the topside run" — read
  //                 with the tailor's depth: down past the fork line and through
  //                 the crotch waypoint, hugging the corner as the plate draws it
  //   crotch -> fork  the shaper's stretch, ending across the inseam
  const undersideSegments: Segment[] = [
    ...faired([p14, p12], { start: offTheSpring, end: downTheSeam }),
    ...ruledAtTheFork([p12, crotch, fork], { start: downTheSeam, end: acrossTheFork }, 'end', ruler.back),
  ];

  // The fall, "curve the fall from this point [9] to 6, as indicated" — one curve
  // from the fork up to 9, ending on the 5–7 line's own direction so the straight
  // fly edge 9–7 continues it without a corner.
  const upTheFly = normalize(sub(p['7'], p['9']));
  const topsideSegments: Segment[] = [
    ...ruledAtTheFork([fork, p['9']], { start: acrossTheFork, end: upTheFly }, 'start', ruler.fly),
    { kind: 'line', to: copy(p['7']) },
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs 14 → 12 → 13.
    underside: applyToPath(unsewn, { start: copy(p14), segments: undersideSegments }),
    sewn,
  };
}
