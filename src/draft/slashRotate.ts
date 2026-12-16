/**
 * **Slash and rotate**: cut a piece from an edge to a point inside it, hinge on
 * that point, and swing everything on one side of the cut rigidly so the cut
 * closes — or opens — by a stated amount at the edge.
 *
 * The trade's oldest pattern manipulation, and what Müller's waistcoat step 9 asks
 * for (`muller/waistcoatShaping.ts`): it cuts from each armhole to a dart's end point
 * and overlaps the armhole by half a centimetre. What is here is the *mechanism*
 * only — where the cut goes, which way it closes, and the rotation that carries the moving arc. Every figure
 * belongs to the page that states it.
 *
 * **What the caller is left holding**, and it is the larger half: which edge is
 * cut, which point is the hinge, how much the cut closes by, and the surgery on
 * the piece's ring — routing the outline through the two arcs, applying the swing
 * to the moving one, and redrawing whatever edge the cut crossed. None of that is
 * general; the ring surgery in particular is a statement about how one draft
 * assembles its pieces.
 *
 * ---------------------------------------------------------------------------
 * WHERE THE CUT GOES
 * ---------------------------------------------------------------------------
 * From the hinge, **perpendicular to the edge** — which, from a point off a curve,
 * is the nearest point on it. Measured point-to-segment against the real curve
 * rather than by scanning a flattened polyline's vertices, which is the repo's
 * standing rule and worth several hundredths of a centimetre on a scye.
 *
 * ---------------------------------------------------------------------------
 * WHICH WAY IT CLOSES
 * ---------------------------------------------------------------------------
 * Named by an end of the run, never by a sign: the foot of the cut travels along
 * the edge **toward the run's start** or **toward its end**, and the sign of the
 * angle is whichever makes it do that. A bare sign inverts silently the moment a
 * run is built the other way round (`docs/mistakes.md` §11), and a caller drafting
 * its edge in the opposite direction from the first caller's is not a hypothetical
 * — it is what a second draft doing this at all would most likely differ in.
 *
 * ---------------------------------------------------------------------------
 * WHY THE SWING IS RIGID
 * ---------------------------------------------------------------------------
 * One rotation matrix carries everything on the moving side. That is what keeps a
 * seam sewable afterwards: a rotation preserves length, so a seam it carries is
 * the same seam in a new place and `sewnFlat` still puts it back together with its
 * partner. Re-*deriving* those edges from rotated points does not do it — a
 * constraint like "plumb at the waist" is a statement about the page rather than
 * about the piece, and re-solving it after a rotation gives a different edge of a
 * different length.
 */

import { closestOnPath } from '../geom/intersect';
import { applyToVector, fromRotateAbout } from '../geom/mat';
import { endTangent } from '../geom/path';
import type { Mat, Path, Point } from '../geom/types';
import { copy, cross, sub } from '../geom/vec';

/** One piece's cut: where it starts, where it hinges, and the swing that closes it. */
export interface Slash {
  /** The hinge. Müller's fig. 9 labels it `Pp`, its *Pivotpunkt*. */
  readonly pivot: Point;
  /** Where the cut meets the edge, perpendicular to it. */
  readonly foot: Point;
  /** Hinge to foot. The overlap is an arc of this radius, so it sets the angle. */
  readonly radius: number;
  /** Signed, in radians: `closeBy / radius`, in the direction that closes the cut. */
  readonly angle: number;
  /** The rigid motion the moving arc is carried by. */
  readonly swing: Mat;
}

/**
 * The cut from `pivot` perpendicular to `edge`, and the swing that closes it by
 * `closeBy` **measured along the edge**.
 *
 * `closesToward` says which end of `edge` the foot of the cut travels toward —
 * the end the pattern is being tightened at. It has no default on purpose: it is
 * the one thing a caller cannot get right by accident, and a wrong guess here
 * opens the cut instead of closing it, which is a different manipulation.
 */
export function slashFor(pivot: Point, edge: Path, closeBy: number, closesToward: 'start' | 'end'): Slash {
  const { point: foot, dist: radius } = closestOnPath(edge, pivot);
  if (radius < 1e-6) throw new Error('slashFor: the pivot is on the edge, so there is no cut to make');

  // The chord to the named end will do: the foot is the perpendicular one, so the
  // arm carries no tangential component and only the component of the chord along
  // the edge can decide the sign.
  const target = closesToward === 'start' ? edge.start : endOf(edge);
  const toward = sub(target, foot);
  if (Math.hypot(toward.x, toward.y) < 1e-9) {
    throw new Error(`slashFor: the cut meets the edge at its own ${closesToward}, so there is nothing to close`);
  }
  // `cross(arm, ·)` is the velocity at the foot of a counter-clockwise swing, dotted.
  const sign = cross(sub(foot, pivot), toward) >= 0 ? 1 : -1;

  const angle = (sign * closeBy) / radius;
  return { pivot: copy(pivot), foot: copy(foot), radius, angle, swing: fromRotateAbout(pivot, angle) };
}

/**
 * The direction `edge` arrives at its far end **after** the swing: its own arrival
 * carried round by the same rotation.
 *
 * Not re-derived. Where an edge was drafted to meet its neighbour without a corner,
 * that arrival is what says so, and rotating it with the arc is what keeps it true.
 */
export function arrivalAfter(edge: Path, slash: Slash): Point {
  return applyToVector(slash.swing, endTangent(edge.start, edge.segments));
}

/** Where a run ends: its last segment's `to`, or its start if it has none. */
function endOf(path: Path): Point {
  const last = path.segments[path.segments.length - 1];
  return last === undefined ? path.start : last.to;
}
