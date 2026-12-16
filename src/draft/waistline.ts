/**
 * The waistline, made to run smoothly across the side-seam join.
 *
 * ---------------------------------------------------------------------------
 * THE TAILOR'S REQUIREMENT
 * ---------------------------------------------------------------------------
 * "The waistband line must be a smooth line when the topside and the underside
 * sideseams are sewn together, at a seam allowance." Confirmed instruction, and
 * it overrides what both engravings appear to show: each book draws its topside
 * top edge and its underside waist edge straight, so on paper they meet at an
 * angle. That angle is not in the finished garment, because the two edges are
 * one line once the side seam is closed — and a corner in it is a corner under
 * the waistband.
 *
 * This is the same concern `seatSeam.ts` handles for the crotch line across the
 * inseam, and it is handled the same way: **pin both edges to a shared direction
 * at the crossing, so there is no corner to blend out in the first place.**
 * `docs/reading-tailoring-drafts.md` §4 — prefer preventing a corner.
 *
 * ---------------------------------------------------------------------------
 * "AT A SEAM ALLOWANCE"
 * ---------------------------------------------------------------------------
 * The side seam carries ¼in on **both** pieces (tailor-confirmed: "there is also
 * a ¼ seam allowance at 7, the same as 8"). Two consequences, and only the
 * second one costs anything:
 *
 *  - the allowance is a *uniform strip*, so the sewing line is simply parallel
 *    to the drafted seam. It does not change the seam's bearing, and therefore
 *    does not change the corner by one degree. An overlap is a translation, and
 *    a translation rotates nothing.
 *  - the pieces **overlap ½in** — ¼in from each — to bring the two sewing lines
 *    together (`allowances.ts#seamOverlap`), and the waistline's real crossing
 *    is `SEAM_ALLOWANCE` inboard of the drafted corner. Out beyond it, the edge
 *    is allowance and gets folded away.
 *
 * So *where* the two edges are required to agree is a quarter inch inside the
 * corner the draft draws. This module sidesteps the question rather than
 * answering it: **keep both edges straight through the allowance**, and then the
 * tangent is the same everywhere in it, so pinning at the drafted corner and
 * pinning at the sewing corner are the same act. `sewingCorner` is here to say
 * where the stitching actually crosses, for the draft table and the tests.
 *
 * Nothing in here knows about trousers, point numbers, or which draft is which.
 */

import { applyToVector, invert } from '../geom/mat';
import type { Mat, Point } from '../geom/types';
import { cross, dot, len, normalize, rotate } from '../geom/vec';
import { squareAcross, type JoinSide } from './joins';
import { SEAM_ALLOWANCE } from './measures';

/**
 * How much of the corner the **topside's** top edge is allowed to absorb, in
 * degrees. The underside takes the rest.
 *
 * A judgement call, so it is a named constant (new-garment-draft skill, step 12). The tailor's words were
 * that the topside may have "the *slightest* curve" — so this is an upper bound
 * on a cosmetic liberty, not a figure from any book. Zero is a legitimate
 * setting and is what Diagram 1 uses: its fishtail is cosmetic, so the underside
 * can absorb the whole corner without touching a measured edge, and the top edge
 * stays exactly as engraved.
 *
 * Spend it only where the underside cannot reasonably take it all.
 */
export const TOPSIDE_WAIST_GIVE_DEG = 0;

/**
 * Where the stitching actually crosses the waist edge: `by` in from the drafted
 * corner, measured square to the seam.
 *
 * `alongEdge` is the direction the waist edge runs *back into the piece* from
 * the corner. It doubles as the landmark naming which side of the seam the body
 * is on, so no sign is written down anywhere.
 *
 * Note this is not simply "`by` back along the edge": the offset is square to
 * the *seam*, and the edge meets the seam at whatever angle it meets it at.
 */
export function sewingCorner(side: JoinSide, alongEdge: Point, by: number = SEAM_ALLOWANCE): Point {
  const denom = cross(side.along, alongEdge);
  if (Math.abs(denom) < 1e-12) {
    throw new Error('sewingCorner: the waist edge runs along the seam, so they never cross');
  }
  const n = squareAcross(side.along, alongEdge);
  const t = (by * cross(side.along, n)) / denom;
  return { x: side.at.x + alongEdge.x * t, y: side.at.y + alongEdge.y * t };
}

/**
 * The two directions that make the waistline continuous across the join: the one
 * the topside's edge should **arrive** at its corner travelling, and the one the
 * underside's should **leave** its own travelling.
 *
 * Both are returned as unit vectors in their own piece's space, ready to be
 * handed to a seam run as a tangent constraint.
 *
 * The whole of it is one idea: a direction is continuous across the join when
 * `sewn` carries the underside's onto the topside's. So pick what the crossing
 * should be, and put it through the inverse to find what the underside must do.
 * No angle arithmetic, and nothing that inverts silently when a run is built the
 * other way round.
 *
 * `giveDeg` is how far the topside is allowed to swing off its own drawn
 * direction to meet the underside part way — see `TOPSIDE_WAIST_GIVE_DEG`. The
 * *direction* of that swing is named by the underside's own drawn direction
 * rather than by a sign, and it is clamped so it can never overshoot past it.
 */
export function crossingDirections(
  sewn: Mat,
  arrivingAsDrawn: Point,
  leavingAsDrawn: Point,
  giveDeg: number = TOPSIDE_WAIST_GIVE_DEG,
): { arriving: Point; leaving: Point } {
  const back = invert(sewn);
  if (back === null) {
    throw new Error('crossingDirections: the sewn transform is singular, which is impossible for an isometry');
  }
  if (len(arrivingAsDrawn) < 1e-12 || len(leavingAsDrawn) < 1e-12) {
    throw new Error('crossingDirections: an edge with no direction cannot be made continuous');
  }

  // The underside's drawn direction, said in the topside's space — the thing the
  // topside would have to match for the corner to be zero as drafted.
  const other = applyToVector(sewn, leavingAsDrawn);
  const arriving = turnToward(arrivingAsDrawn, other, giveDeg);
  return { arriving, leaving: applyToVector(back, arriving) };
}

/**
 * `from`, turned `deg` degrees the way that takes it **toward** `to`, and never
 * past it.
 *
 * The turn's direction comes from the sign of the cross product of the two
 * vectors rather than being written down, which is the same reason
 * `squareAcross` takes a landmark: a bare sign is right until someone builds a
 * run the other way round.
 */
function turnToward(from: Point, to: Point, deg: number): Point {
  const u = normalize(from);
  if (deg <= 0) return u;
  const v = normalize(to);
  const gap = Math.abs(Math.atan2(cross(u, v), dot(u, v)));
  const by = Math.min((deg * Math.PI) / 180, gap);
  return rotate(u, cross(u, v) >= 0 ? by : -by);
}

