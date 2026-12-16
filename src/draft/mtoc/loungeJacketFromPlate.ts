/**
 * **The two edges of this coat that are lifted off the engraving itself.**
 *
 * The machinery is `src/draft/plateTrace.ts` and its header is the argument for using it at
 * all — including when not to. What is here is the two runs: which drawn line each is, which
 * drafted points it is registered on, and what had to be reconciled with the book afterwards.
 *
 * Both traces come from `scripts/plate-follow.py` over `../../../docs/sources/mtoc/lounge-jacket/landmarks.json`:
 *
 *     python3 scripts/plate-follow.py docs/sources/mtoc/lounge-jacket/landmarks.json \
 *         --through 41,M --frame 478,631,98.94 --knots 15 --out …/front-edge-trace.json
 *
 * The `--frame` is the plate's own — origin at point 0, 98.94 px/in — passed rather than
 * fitted so that these files stay in the frame the source README quotes everything else in.
 */

import frontEdgeTrace from '../../../docs/sources/mtoc/lounge-jacket/front-edge-trace.json';
import sideSeamTrace from '../../../docs/sources/mtoc/lounge-jacket/side-seam-trace.json';
import type { Point, Segment } from '../../geom/types';
import { onDraft, ontoLine, plateTrace, resample, sample, spline } from '../plateTrace';
import type { PointsAt } from '../plateTrace';
import type { JacketPointId } from './loungeJacket';

export type At = PointsAt<JacketPointId>;

/**
 * The front edge, 41 down and round to M. Drawn **clipped at the hem** — see
 * `frontEdgeFromPlate`.
 *
 * Third of three things tried on this one edge, after two clothoids through a measured knot
 * and after the International School of Tailoring's Front Edge Curve, and the best founded:
 * it is not a family, not a profile and not a placement — it is the drawing, moved onto the
 * draft's own points.
 *
 * What the two anchors leave standing, and it is worth knowing before a third is added: the
 * deformed run passes 0.14in *inside* FW, where the book says the front edge is 1½in out
 * from the centre line at 30. That is the engraving disagreeing with its own text by an
 * eighth of an inch. Anchoring FW as well would close it; it is left open because the tailor
 * asked for 41 and M and nothing else.
 */
const FRONT_EDGE = plateTrace<JacketPointId>(frontEdgeTrace, ['41', 'M']);

/**
 * The forepart's side seam, F up through 34 to 33. **Three anchors**, so the run is scaled
 * in two pieces and passes exactly through 34 — the point the book actually computes
 * (*"34 from 19 is the difference between the ½ chest and ½ seat measures"*), the one place
 * the seat measure enters this draft at all, and so the one the drawn line has to honour.
 */
const SIDE_SEAM = plateTrace<JacketPointId>(sideSeamTrace, ['F', '34', '33']);

/**
 * The drawn front edge, deformed onto the draft and **clipped at the hem line**: 41 → the
 * round → RD.
 *
 * WHY IT IS CLIPPED, AND WHY M IS STILL AN ANCHOR. The drawn run carries on past the round
 * and along the hem to M, and that last stretch is not worth drawing. Registered on 41 and M
 * it lands on both exactly, and in between it wanders up to 0.18in *below* the straight line
 * from F to 35 — the plate's own drift, which no proportional deformation can take out
 * because it is an error across the line rather than along it. The tailor saw it as soon as
 * it was drawn: *"there is a lot of wobbling between RD and M. also that whole part around M
 * should be on a straight line connecting F and 35."*
 *
 * That is also what the book says — *"35 from 31 is 1″; draw a line from 35 to F"* — and
 * what the engraving draws, once the drift is allowed for: traced from M leftward, its hem
 * runs 0.065in below the F–35 line and **stays** there, parallel, which is an offset and not
 * a curve.
 *
 * So the hem is the book's straight line and this run starts where the drawn curve leaves
 * it. **M stays an anchor** even though the run does not reach it: it is the drawing's own
 * end of the line and it is what registers the trace's lower half. Take it away and there is
 * nothing to scale against down there.
 */
export function frontEdgeFromPlate(at: At): Segment[] {
  return spline(frontEdgeKnots(at));
}

/**
 * Where the deformed run leaves the hem line — the draft's **RD**, and not a style
 * figure: it is where the engraving's own front edge stops being the hem and starts being
 * the round.
 */
export function frontEdgeMeetsHem(at: At): Point {
  const k = frontEdgeKnots(at);
  return { ...k[k.length - 1]! };
}

/**
 * The **forepart's side seam** as the engraving draws it, 33 down through 34 to F — the
 * direction the outline walks it.
 *
 * Straight from the trace: no clipping and no correction, because unlike the front edge this
 * run has nothing to reconcile with a line the book states.
 */
export function sideSeamFromPlate(at: At): Segment[] {
  return spline([...onDraft(SIDE_SEAM, at)].reverse());
}

/**
 * The knots the front edge is actually drawn from: the deformed run **splined, cut at the
 * hem line, and spaced again** along what is left.
 *
 * The respacing is not tidiness — `resample`'s header has the 0.03in radius it prevents —
 * and dropping the cut stub instead is worse: the last knot before the hem carries the run's
 * approach to it, and without it the curve arrives 42° off where it should arrive nearly
 * along. So: draw the whole run, cut the curve, space the knots again.
 */
function frontEdgeKnots(at: At): Point[] {
  const moved = onDraft(FRONT_EDGE, at);
  const dense = sample(spline(moved), moved[0]!);
  return resample(ontoLine(dense, at('F'), at('35')), FRONT_EDGE.knots.length - 2);
}
