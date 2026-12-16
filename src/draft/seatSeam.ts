/**
 * What every trouser's seat seam has in common. Each draft's own sits beside its
 * point table (`cpg/normalSeatSeam.ts` and the like).
 *
 * ---------------------------------------------------------------------------
 * WHY IT IS ONE CURVE AND NOT TWO
 * ---------------------------------------------------------------------------
 * Every one of these diagrams draws the topside and the underside on top of one
 * another, so it looks as though each has its own seat seam. None of them does.
 * Sewn up along the inseam, the topside's fork curve and the underside's fork
 * curve become a **single seam** running from one waist, through the crotch, to
 * the other. Faired separately they meet at the fork with a corner in them, and a
 * corner in the seat seam is a corner in the finished trousers.
 *
 * So, on every trouser: open the two pieces out flat along the inseam, draw **one**
 * curve through the seat-seam points of both, then cut that curve at the fork and
 * give each piece its half. Continuity is exact by construction rather than fitted
 * afterwards.
 *
 * That is general to trousers rather than special to any of them, which is why the
 * machinery lives here and only the *run* — which points, in what order, leaving at
 * what bearing — is written out per draft.
 *
 * ---------------------------------------------------------------------------
 * AND IT IS DRAWN WITH A SHAPER, NOT FAIRED
 * ---------------------------------------------------------------------------
 * The span either side of the fork comes from `seatRuler.ts` — Müller p. 19's drawn
 * crotch seam, the one figure in any book here that prints this seam whole — laid to
 * each draft's own points and bearings by `ruledAtTheFork` below. A spline pinned to
 * a tangent dumps its curvature at that tangent, so faired, the English seams
 * bend hardest at the one crossing the drawing bends *least* at. Everything else on
 * the run is still `faired`, and every stated point is still exact.
 *
 * ---------------------------------------------------------------------------
 * THE TWO SPACES
 * ---------------------------------------------------------------------------
 * "Opened out flat" is a coordinate system, and every draft here works in both:
 *
 *   **drafting space**  where the book's points live and the two pieces overlap.
 *   **sewn space**      the topside's space, with the underside laid flat against
 *                       it along the inseam. `sewnTransform` gets you there;
 *                       `openedFlat` also hands back the inverse, because the
 *                       underside's half of the finished curve has to come home.
 *
 * The fork is the fixed point of the move: the topside's fork point and the
 * underside's are the same stitch, so `apply(sewn, undersideFork) === topsideFork`
 * by construction, and each draft asserts as much in a comment where it names them.
 */

import { fitThrough } from '../geom/fit';
import { applyToPath, invert } from '../geom/mat';
import { startTangent } from '../geom/path';
import { shapeBetween, type ShapeConstraint, type ShapeFamily } from '../geom/shaper';
import type { Mat, Path, Point, Segment } from '../geom/types';
import { dist, scale, sub } from '../geom/vec';
import { breakAcross, joinSides, sewnFlat, squareAcross, type JoinEdge, type JoinEdges } from './joins';

/**
 * A finished seat seam: the master curve cut at the fork, each half in its own
 * piece's drafting space, plus the transform that put them together.
 *
 * Individual drafts extend this with whatever else their run worked out on the way
 * — the bearing at the fork, the bearing at the fly — rather than making a caller
 * recompute it and risk recomputing it differently.
 */
export interface SeatSeam {
  /** The fly half, from the fork up to the waist, in the topside's own space. */
  readonly topside: Path;
  /** The back half, from the waist down to the fork, in the underside's own space. */
  readonly underside: Path;
  /** Drafting space -> sewn space: the underside laid flat against the topside. */
  readonly sewn: Mat;
}

/**
 * A seat seam's declared figures are `figures.ts`'s, re-exported so a trouser draft can
 * take them from here. Nothing about them is specific to this seam; the Compare page and
 * the viewer build a slider from each.
 */
export type { SeamFigure, SeamTuning } from './figures';

/** Drafting space -> sewn space, for a draft that has both inseams built. */
export function sewnTransform(inseams: JoinEdges): Mat {
  const { onto, moving } = joinSides(inseams);
  return sewnFlat(onto, moving);
}

/**
 * Both directions between drafting space and sewn space.
 *
 * The inverse exists for any isometry, and `sewnFlat` only ever returns one, so a
 * singular matrix here means something upstream has handed us a degenerate join
 * rather than that the caller needs a fallback — hence the throw rather than a null.
 */
export function openedFlat(inseams: JoinEdges): { sewn: Mat; unsewn: Mat } {
  const sewn = sewnTransform(inseams);
  const unsewn = invert(sewn);
  if (unsewn === null) {
    throw new Error('openedFlat: the sewn-space transform is singular, which should be impossible for an isometry');
  }
  return { sewn, unsewn };
}

/**
 * The bearing the back fork run crosses its diagonal waypoint on: degrees below
 * the fork line, heading for the underside's fork, in draft space.
 *
 * The waypoint is the tailor's reading, taken the same way on every draft that
 * uses it: a line drawn diagonally up (the literal 45°) from the construction point
 * on the fork line — CPG's 19, MTOC's 21 — meets the seat seam about 1¼in out.
 * Three independent measurements name this crossing bearing: CPG Diagram 2's ink
 * at its crossing reads 37.4° below the fork line; CPG Diagram 3's finished
 * seam, built with no bearing stated at its waypoint at all, crosses at 37.4°;
 * MTOC Diagram 2's ink reads 35.6°. One draft's construction and two books'
 * drawings agreeing within two degrees is why this is a constant of the crossing
 * and not a per-draft guess. It matters where the waypoint splits a long run in
 * two — a spline left to pick its own tangent there takes the chord from the
 * seat angle line, far too steep, and sags along the fork line
 * (`cpg/corpulentSeatSeam.ts` has the failure).
 */
export const DIAGONAL_CROSSING_DEG = 37;

/**
 * The bearing the seat seam leaves the fork on: **square across the inseam**, on
 * the side the given landmark lies.
 *
 * This is the whole trick, and every trouser uses it. The inseam is built to
 * arrive at the fork flat, and the seat seam is built to cross it at a right angle;
 * both halves of the seat seam are pinned to this same direction, so the fork is
 * smooth on both counts and there is no corner to blend out afterwards.
 *
 * `toward` only picks which of the two perpendiculars is meant — any landmark up
 * the piece will do, and naming one is safer than writing down a sign.
 *
 * ---------------------------------------------------------------------------
 * WHY IT CANNOT BE ANYTHING ELSE, WHICH IS A MAKING-UP REASON AND NOT A DRAWN ONE
 * ---------------------------------------------------------------------------
 * The tailor, with the compare view's fly shaper on: *"the one fly shaper option makes the
 * fly on all of them look better."* It does, and it cannot be had. That shaper is one
 * clothoid running from `k0` 0.65 at the fork to `k1` 1.35 where it is lifted, and a
 * clothoid's two numbers are already spent once both ends of a run carry a bearing. The
 * top one is the book's — the centre front takes over there — so the only way to buy the
 * shaper's shape is to sell the fork's. Solved for, Diagram 1's fly wants to leave the fork
 * **7.6° off square**, and the other English flies want much the same.
 *
 * **The crotch will not sew if it does.** Each piece insets its own sewing line a quarter
 * inch *into its own body*, so at the fork the topside's inset seat line and the underside's
 * lie on opposite sides of the one seam. Their intersections with the inset inseam — which
 * the two pieces share — coincide **only where the seam crosses the inseam square**. Taken
 * obliquely, the two pieces' fork stitches land 1/16 to 1/8in apart, which
 * `test/draft/allowances.test.ts` catches and which is a crotch that does not close.
 *
 * So this stays, and what is adjustable in the fly is what happens *after* the crossing:
 * how much of `seatRuler.ts`'s drawn hump the run carries, which moves the fullness up off
 * the fork without touching either bearing.
 *
 * Square is the default, not an absolute: the tailor loosened it on the 19th's Diagram 1
 * ("maybe you need to loosen that angle from being exactly 90 deg"), where the square
 * crossing left the seat seam sagging below its own chord out of the fork. A draft that
 * needs the same declares a read skew figure and rotates the returned direction itself —
 * `cpg19/normalSeatSeam.ts#CPG19_FORK_SKEW` is the precedent; both halves must share the
 * rotated tangent, which is what keeps the sewn seam continuous at any angle.
 */
export function forkTangent(topsideInseam: JoinEdge, fork: Point, toward: Point): Point {
  return squareAcross(startTangent(topsideInseam.start, topsideInseam.segments), sub(toward, fork));
}

/**
 * The corner left at the fork, in degrees, with the two halves butted together
 * along the inseam. Zero on a seam built the way this module describes; printed by
 * the draft tables so that it is *seen* to be zero rather than assumed.
 */
export function forkBreakDeg(seam: SeatSeam): number {
  return breakAcross(seam.underside, seam.topside, seam.sewn);
}

/**
 * The master curve put back together: back waist → fork → fly waist, as one run in
 * **sewn space**.
 *
 * This is the seam the tailor sews and the one the books argue about, and it is what
 * every builder here had in its hands before cutting it at the fork. The two halves
 * chain end to end with nothing done to them — the underside runs waist → fork and the
 * topside runs fork → waist, and `apply(sewn, undersideFork) === topsideFork` — so all
 * this does is bring the underside forward into the topside's space and hand back the
 * two spans of segments as one.
 */
export function wholeSeatSeam(seam: SeatSeam): Path {
  const back = applyToPath(seam.sewn, seam.underside);
  return { start: back.start, segments: [...back.segments, ...seam.topside.segments] };
}

/**
 * A cubic run through the given points, with each end tangent scaled to the chord
 * it spans.
 *
 * `fitThrough` takes tangents as vectors whose *length* sets how far the curve
 * carries that bearing before it starts turning, and the length every seat seam
 * here wants is the chord of the stretch the tangent belongs to — long enough to
 * leave in the stated direction, short enough not to overshoot the next knot. Pass
 * plain unit directions and let this do the scaling, rather than writing
 * `scale(dir, dist(a, b))` out at each of a dozen call sites and getting one of
 * them subtly wrong.
 */
export function faired(knots: readonly Point[], ends: { start?: Point; end?: Point }): Segment[] {
  if (knots.length < 2) throw new Error('faired: a run needs at least two points');
  const first = knots[0]!;
  const second = knots[1]!;
  const last = knots[knots.length - 1]!;
  const penultimate = knots[knots.length - 2]!;

  return fitThrough(knots, {
    ...(ends.start !== undefined ? { startTangent: scale(ends.start, dist(first, second)) } : {}),
    ...(ends.end !== undefined ? { endTangent: scale(ends.end, dist(penultimate, last)) } : {}),
  });
}

/**
 * A crotch run **drawn with the shaper** rather than faired: one stroke from the first knot
 * to the last, leaving and arriving on the given bearings.
 *
 * This is the one place the books' seat seams are made to agree, and the argument is
 * the tailor's: they draft for the same body, so the run between the legs is one curve, and
 * *what a book states is the points; the shape between them is the ruler's*. `seatRuler.ts`
 * is that ruler — Müller p. 19's drawn crotch seam, the only one printed whole in any book here.
 *
 * `faired` gets the fork wrong: a spline pinned to a tangent dumps its curvature at that
 * tangent, so it bends hardest at the one crossing the drawing bends *least* at, and the
 * seat comes out shallower than the drawing everywhere.
 *
 * **Only the span that touches the fork changes**, and the knots stay exact — every one of
 * them is a reading and none of them is negotiable here. Where a run passes through stated
 * points on its way out (most of these flies go fork → one stated point → another) those
 * spans keep their fairing, and the shaper is *lifted* at the first of them, which is what a
 * stated point on a run is for. The whole run drawn as one stroke is smoother, and misses
 * Diagram 3's point 14 by five sixteenths of an inch, which is not a price this file may pay
 * on its own.
 *
 * The tangent where the shaper hands over is **read off the faired run** rather than
 * invented: the points beyond decide where the seam is going by the time it reaches the
 * first of them, and the shaper only decides how it got there.
 * So the handover is tangent-continuous and nothing downstream of it moves. It is *not*
 * curvature-continuous — the ruler is lifted there, and the comb shows a step for it.
 *
 * `atFork` says which end of `knots` the fork is: 'end' for the underside running down to
 * it, 'start' for the topside running up.
 */
export function ruledAtTheFork(
  knots: readonly Point[],
  ends: { start: Point; end: Point },
  atFork: 'start' | 'end',
  family: ShapeFamily,
): Segment[] {
  const spline = faired(knots, ends);
  const forkFirst = atFork === 'start';
  const i = forkFirst ? 0 : spline.length - 1;
  const from = forkFirst ? knots[0]! : knots[knots.length - 2]!;
  const to = forkFirst ? knots[1]! : knots[knots.length - 1]!;

  // The faired run's own bearing where the shaper hands over, off the cubic's handle on that
  // side. `faired` emits one cubic per span, so this is that span's own end.
  const span = spline[i]!;
  const handover =
    span.kind === 'cubic' ? (forkFirst ? sub(to, span.c2) : sub(span.c1, from)) : sub(to, from);

  const ruled = ruledBetween(
    from,
    to,
    [
      { kind: 'tangent', end: 'start', dir: forkFirst ? ends.start : handover },
      { kind: 'tangent', end: 'end', dir: forkFirst ? handover : ends.end },
    ],
    family,
  );

  return forkFirst ? [...ruled, ...spline.slice(1)] : [...spline.slice(0, i), ...ruled];
}

/**
 * `shapeBetween` with the shaper, asking for a simple bow and taking an S only if the
 * constraints leave no simple bow to take.
 *
 * Forbidding an inflection is done by narrowing the search bracket to where the curvature
 * keeps one sign, so when the answer lies outside it the solve does not fail loudly — it
 * returns the edge of the bracket and quietly misses the constraint it was given — a 3.9°
 * corner at First Course's fork, on a seam whose whole construction exists to have no
 * corner there. Allowing an inflection everywhere is no better: Diagram 3's fly then leaves
 * the fork bending one way and reaches 14 bending the other, a fault the tailor rejects.
 *
 * Every crotch run drawn with the shaper goes through here, so the rule is stated once.
 */
export function ruledBetween(
  a: Point,
  b: Point,
  constraints: readonly ShapeConstraint[],
  family: ShapeFamily,
): Segment[] {
  const simple = shapeBetween(a, b, constraints, { family });
  if (simple.report.converged) return simple.segments;
  return shapeBetween(a, b, constraints, { family, allowInflection: true }).segments;
}
