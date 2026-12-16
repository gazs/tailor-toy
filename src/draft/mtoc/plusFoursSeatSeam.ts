/**
 * The Plus Fours draft's seat seam — MTOC Diagram 8's instance of `seatSeam.ts`.
 *
 * That file has the argument for why this is **one curve and not two**, and the
 * machinery for opening the two pieces out flat along the inseam. What is written
 * down here is only what MTOC says: which points the run passes through, in what
 * order, and where it is straight.
 *
 * The run, from the underside's waist down through the fork and up to the
 * topside's:
 *
 *     23s → 22 → (straight) → 20 → (3x ≡ 3) → 7 → 6 → (straight) → 4
 *
 * Two stretches of it are ruled rather than faired, and both are the book's.
 * **22 to 20 is the seat line itself** — the line squared off 20–21 at 20, which
 * 22 and 23 are both set on, so the stretch between them is that rule and nothing
 * else. **6 to 4 is the topside's front edge**, which stands straight up the
 * front vertical: "Shape the front from 4 and 6 through 7 to 3" names 4 *and* 6
 * as one thing and only then starts shaping.
 *
 * The last instruction on the underside is the interesting one:
 *
 * > "shape the seat-seam through 22 and 20 down to 3x, **keeping the same contour
 * > as that of the topside at this part**."
 *
 * That is the book asking outright for what `seatSeam.ts` gives every draft for
 * different reasons — the two halves are one continuous curve through the fork —
 * and it is the only place in the three MTOC trouser drafts where the text says
 * so rather than leaving it to the drawing.
 *
 * The correspondence with Diagram 2, which is what makes this checkable: 23s is
 * **C**, 22 is roughly **A**, 20 is roughly **S**, 3x is **23**, 3 is **5**, 7 is
 * **13**, 6 is **12** and 4 is **6**.
 */

import { apply, applyToPath } from '../../geom/mat';
import type { JoinEdges } from '../joins';
import type { Point, Segment } from '../../geom/types';
import { copy, normalize, sub } from '../../geom/vec';
import { SEAT_RULER_FIGURES, hump } from '../seatRuler';
import { faired, forkTangent, openedFlat, ruledAtTheFork, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { PlusFoursPoints } from './plusFoursTrousers';

/**
 * Which point the topside's fork sits at.
 *
 * **3, not 15.** The dress narrows the topside at the fork — "15 from 3 is ¾″ and
 * marks the position of the 'dress'; this is illustrated by the dash lines" — so
 * it is an option cut on one leg, not the draft. The construction says so twice
 * over, as it does on Diagram 2: the underside's fork is swept from 3 and not
 * from 15, and 15's own job is to locate 16, which is that sweep's pivot.
 *
 * Changing this constant is all that switching to the dress should need.
 */
const TOPSIDE_FORK = '3' as const;

/** Straight up, for pinning the topside's arrival at 6 — 4 and 6 share an x. */
const UP: Point = { x: 0, y: 1 };

/** The two figures this seam's shape hangs off, both the shaper's. */
export const PLUS_FOURS_SEAT_SEAM_FIGURES = SEAT_RULER_FIGURES;

/**
 * Build both halves of MTOC Diagram 8's seat seam.
 *
 * `faired` gives one segment per span, so the fork lands exactly on a segment
 * boundary and splitting there needs no subdivision at all.
 */
export function buildPlusFoursSeatSeam(
  p: PlusFoursPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): SeatSeam {
  const ruler = hump(tuning);
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p[TOPSIDE_FORK]; // === apply(sewn, p['3x']), by construction

  // Square across the inseam, on the side 1 lies — i.e. pointing into the piece.
  // Both halves are pinned to this same direction, so the fork is smooth on both
  // counts and there is no corner to blend afterwards. `seatSeam.ts#forkTangent`.
  const acrossTheFork = forkTangent(inseams.onto, fork, p['1']);

  const top = apply(sewn, p['23s']);
  const at22 = apply(sewn, p['22']);
  const at20 = apply(sewn, p['20']);
  const downTheLine = normalize(sub(at20, at22));

  // The top edge crosses the centre-back join at 23s — no fishtail on a banded
  // draft — and a mirror join is smooth **only** where the crossing edge meets the
  // seam square (`joins.ts`). The top edge's direction there is the book's: 23s to
  // 24, the line 23 itself lies on. The seam's start bearing is the one direction
  // here that nothing quantifies, so it is the one that takes the pin. Left free
  // it misses square by 11.6°, twice that across the sewn join.
  const alongTopEdge = normalize(sub(apply(sewn, p['24']), top));
  const square = { x: -alongTopEdge.y, y: alongTopEdge.x };
  const towardTheLine = sub(at22, top);
  const offTheSpring =
    square.x * towardTheLine.x + square.y * towardTheLine.y >= 0 ? square : { x: -square.x, y: -square.y };

  // The back seam is not one long curve. It runs:
  //
  //   23s -> 22    swinging in off the ½in spring, arriving tangent to the seat line
  //   22  -> 20    DEAD STRAIGHT down the seat line — both points are set on it
  //   20  -> fork  the fork, "keeping the same contour as that of the topside"
  //
  // Fairing the whole thing as one spline would bow the straight stretch, which
  // is the part the cutter draws against a straight edge. Same three-part shape
  // as the plain-top's, and for the same reason.
  //
  // Note what is NOT in the run: 23 and 21. 23 is the end of the *construction*
  // line, and the seam leaves from the sprung point ½in off it; 21 only gives the
  // seat line its slant. Fitting the seam through either would be the mistake
  // `docs/reading-tailoring-drafts.md` §8 records — a run made to touch a point
  // the book uses to locate something else.
  const undersideSegments: Segment[] = [
    ...faired([top, at22], { start: offTheSpring, end: downTheLine }),
    { kind: 'line', to: copy(at20) },
    ...ruledAtTheFork([at20, fork], { start: downTheLine, end: acrossTheFork }, 'end', ruler.back),
  ];

  // The front, "shaped from 4 and 6 through 7 to 3" read backwards: 7 is a point
  // ON the edge, which the book states outright, and above 6 the edge is straight
  // up the front vertical to 4. So the curve ends at 6 with its tangent pinned
  // vertical and the run to 4 is a line: the two stay continuous without the
  // curve invading the straight part.
  const topsideSegments: Segment[] = [
    ...ruledAtTheFork([fork, p['7'], p['6']], { start: acrossTheFork, end: UP }, 'start', ruler.fly),
    { kind: 'line', to: copy(p['4']) },
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs 23s → 22 → 20 → 3x.
    underside: applyToPath(unsewn, { start: copy(top), segments: undersideSegments }),
    sewn,
  };
}
