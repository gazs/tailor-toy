/**
 * The fly-front trousers' seat seam — this draft's instance of `seatSeam.ts`, which has
 * the argument for one curve across both pieces and the machinery for laying them flat.
 *
 * The run, from the underside's top down through the fork and up the fly:
 *
 *     seamTop → (straight) → seatOff → T ≡ F → 1 → front → (straight) → K
 *
 * Two stretches are ruled and both are the book's. The back is *"a line from F through W
 * to X"*: seamTop, X, 5, W (≡ 3) and seatOff are all on it, so it is one straight stretch
 * down to where it *"curve[s] out to T"*. The front above `front` is the fly line itself
 * (*"complete front by commencing at one-third of scale above E"*).
 *
 * The two curved stretches cross the inseam square at the fork, drawn with the seat
 * ruler (`seatRuler.ts`). The back leaves the F–W line along it; the front passes through
 * 1, which the book puts on the edge, and arrives on the fly line plumb. The page gives no
 * depth for either: how much of the drawn hump each carries is a figure, and the crotch
 * diagonal in `draft:table` says what it comes to against Diagram 7's.
 */

import { apply, applyToPath } from '../../geom/mat';
import type { Point, Segment } from '../../geom/types';
import { copy, normalize, sub } from '../../geom/vec';
import type { JoinEdges } from '../joins';
import { BACK_HUMP_FIGURE, FLY_HUMP_FIGURE, seatRuler } from '../seatRuler';
import { forkTangent, openedFlat, ruledAtTheFork, type SeamFigure, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { VincentPoints } from './flyFrontTrousers';

/** Straight up, for the front's arrival on the fly line. */
const UP: Point = { x: 0, y: 1 };

/**
 * The topside's fork is **F, not R**. R is the dress, cut from the right topside only, and
 * the underside's fork is swept from F. Same choice as every English draft here.
 */
const TOPSIDE_FORK = 'F' as const;

export const VINCENT_SEAT_SEAM_FIGURES: readonly SeamFigure[] = [BACK_HUMP_FIGURE, FLY_HUMP_FIGURE];

export function buildVincentSeatSeam(p: VincentPoints, inseams: JoinEdges, tuning: SeamTuning = {}): SeatSeam {
  const back = seatRuler('back', tuning['backHump'] ?? BACK_HUMP_FIGURE.value);
  const fly = seatRuler('fly', tuning['flyHump'] ?? FLY_HUMP_FIGURE.value);
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p[TOPSIDE_FORK]; // === apply(sewn, p['T']), by construction

  // Square across the inseam, pointing into the piece (N is across it). Both halves are
  // pinned to it, so the fork has no corner to blend.
  const acrossTheFork = forkTangent(inseams.onto, fork, p['N']);

  const top = apply(sewn, p['seamTop']);
  const off = apply(sewn, p['seatOff']);
  const downTheLine = normalize(sub(off, top));

  const undersideSegments: Segment[] = [
    { kind: 'line', to: copy(off) },
    ...ruledAtTheFork([off, fork], { start: downTheLine, end: acrossTheFork }, 'end', back),
  ];

  const topsideSegments: Segment[] = [
    ...ruledAtTheFork([fork, p['1'], p['front']], { start: acrossTheFork, end: UP }, 'start', fly),
    { kind: 'line', to: copy(p['K']) },
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    underside: applyToPath(unsewn, { start: copy(top), segments: undersideSegments }),
    sewn,
  };
}
