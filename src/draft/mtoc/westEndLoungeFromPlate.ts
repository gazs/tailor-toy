/**
 * **The one edge of this coat lifted off the engraving itself: the front edge below the
 * break.**
 *
 * *"The fronts have a gradual curve below the lower button"* is the page's whole sentence,
 * and the drawing is the only witness — exactly the case `src/draft/plateTrace.ts`'s header
 * reserves the instrument for, and exactly what Diagram 15's own front edge already does
 * (`loungeJacketFromPlate.ts`). A clothoid cannot make this turn: the run leaves the break
 * steeply and arrives ALONG the hem, and that ~90° of turn with all its bend at the far end
 * is outside the family — drafted so, it arrives at FH with a kink. The tailor: *"there is
 * a bigger curve at FH."*
 *
 * The trace comes from `scripts/plate-follow.py` over
 * `docs/sources/mtoc/west-end-sb-lounge/landmarks.json`:
 *
 *     python3 scripts/plate-follow.py docs/sources/mtoc/west-end-sb-lounge/landmarks.json \
 *         --through 23,FE --frame 421,578,101.94 --knots 60 --lost-in 2 --fat-in 0.25 \
 *         --out …/front-edge-trace.json
 *
 * Followed from 23 because from FE the follower loses the line at the break's crossings.
 * `--fat-in 0.25`, because at its default the follower takes the front edge's own stroke
 * for a junction where the round meets the dashed level of 25, gives up, and closes on FE
 * with one straight jump — a chord with no sample on it, 0.37in behind the drawn edge at
 * the waist's height. Read against the ink row by row the walk sits within 0.06in of the
 * edge all the way up.
 * The `--frame` is the plate's own, from `diagram-71-frame.json`. Sixty knots, 0.42in
 * apart, because the round turns on about 1.7in of radius and a knot every inch cannot
 * carry it (`docs/mistakes.md` §63) — and then the run is FAIRED THROUGH A FEW OF THEM
 * rather than splined through all sixty, because the follower's samples jitter where the
 * drawn line crosses the dashed level of 25 and the hem line, and a spline through every
 * knot draws that jitter as two curvature bumps with a trough between: the comb reads a
 * 0.91/in peak, a 0.06 dip and a 1.00 peak inside one round the ink draws as one sweep.
 */

import frontEdgeTrace from '../../../docs/sources/mtoc/west-end-sb-lounge/front-edge-trace.json';
import type { Point, Segment } from '../../geom/types';
import { fairThrough } from '../seams';
import { leaves, onDraft, ontoLine, plateTrace } from '../plateTrace';
import type { PointsAt } from '../plateTrace';
import type { WestEndPointId } from './westEndLounge';

export type At = PointsAt<WestEndPointId>;

/**
 * The drawn hem and front edge, 23 along the hem and up round the cut-away to FE — the
 * order the follower walked it. Two anchors: the break, and the forepart's bottom corner.
 */
const FRONT_EDGE = plateTrace<WestEndPointId>(frontEdgeTrace, ['23', 'FE']);

/**
 * Which of the sixty knots the run is faired through, chosen from what a front edge IS and
 * not from where the follower happened to step. Below the break a front edge is one convex
 * line: a gentle belly from the break, tightening into one round, and the round running out
 * onto the hem — so its curvature is one-signed, with one peak in the round and nothing at
 * either end. Four knots draw that and the plate supplies them, in the order the follower
 * walked (23 first): 44, the middle of the belly; 33, where the round begins (the walk turns
 * under 1° a knot above it and 8° at 26 below); 28, inside the round; and 25, the foot — the
 * knot at which the faired round's curvature has run out onto the hem, 0.06/in there. More
 * knots than that draw the follower's jitter — a knot every eighth up the belly put a bow
 * the other way at 25⅛in down, which the tailor saw — and fewer cannot hold the round.
 * Nothing further along the hem: the hem is the book's own line, and the trace's run along
 * it is there to register 23, not to be drawn.
 */
const KEEP = [25, 28, 33, 44, 59];

/**
 * The drawn front edge below the break, deformed onto the draft, faired, and **settled onto
 * the hem line**: FE → the round → FH. The same reconciliation as Diagram 15's — the drawn
 * run carries on along the hem to 23, and the hem is the book's own straight line ("26 from
 * 25 is 1″; connect with 23"), so the curve stops where the round ends and the hem stays the
 * book's. 23 stays an anchor: it is what registers the trace's lower half.
 *
 * `ontoLine` puts the round's foot ON the hem line — a plate drifts across a line it is true
 * along, and the kept knots are sheared by nothing at FE and by the whole of the drift at the
 * foot — and `fairThrough` runs one clothoid span per gap through the sheared knots, leaving
 * FE on the trace's own direction and arriving at the foot along the hem, so the round runs
 * into the hem with no corner and, the foot being where its curvature has run out, with no
 * step the ruled hem would hide from the comb.
 */
export function frontEdgeFromPlate(at: At): Segment[] {
  return frontEdge(at).segments;
}

/**
 * Where the deformed run settles onto the hem line — the draft's **FH**, computed rather
 * than declared: it is where the engraving's own front edge stops being the round and
 * becomes the hem.
 */
export function frontEdgeMeetsHem(at: At): Point {
  return { ...frontEdge(at).hem };
}

function frontEdge(at: At): { segments: Segment[]; hem: Point } {
  const moved = onDraft(FRONT_EDGE, at);
  const kept = [...KEEP].reverse().map((i) => moved[i]!);
  // The foot is the knot furthest across the hem line, which is the last one kept; a plate
  // that drew another knot further across would cut the run short there, and should.
  const sheared = ontoLine(kept, at('26'), at('23'));
  const hem = sheared[sheared.length - 1]!;
  const along = { x: at('23').x - at('26').x, y: at('23').y - at('26').y };
  return { segments: fairThrough(sheared, { start: leaves(FRONT_EDGE, at, 'end'), end: along }), hem };
}
