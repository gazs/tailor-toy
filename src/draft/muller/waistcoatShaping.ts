/**
 * Step 9: **cut to the dart end point, overlap the armhole, and let the dart
 * open** — a pattern manipulation, and the last thing this
 * chapter does to the block.
 *
 * *"Cut through the front and back pattern from the armholes to the dart end
 * points. Cut out the dart intake on the front and back pattern. Overlap the
 * front and back pattern pieces 0.5 cm each at the armhole curves for a better
 * fit at the armhole. The back dart opens at the hem and the front dart intake at
 * the hem is larger. The armhole fit is more contoured and closer to the body.
 * Blend the front and back armhole curve."* (p. 66)
 *
 * ---------------------------------------------------------------------------
 * WHAT IT IS, IN ONE SENTENCE
 * ---------------------------------------------------------------------------
 * A **dart rotation**: the cut runs from the armhole down to the dart's end point
 * and stops there, so the end point is a hinge, and closing half a centimetre of
 * the cut at the armhole swings everything on the far side of it about that
 * hinge. What comes out of the armhole goes into the dart.
 *
 * The book even labels the hinge: fig. 9 marks it `Pp` on both pieces — Müller's
 * *Pivotpunkt*, and the same label the trouser chapters put on the knee-line
 * centre they swing their tapes from.
 *
 * ---------------------------------------------------------------------------
 * WHERE THE CUT GOES, AND WHY IT IS NOT A GUESS
 * ---------------------------------------------------------------------------
 * Step 8: *"Mark the cutting lines for the armhole shaping from the dart end
 * points **perpendicular to** the front and back armhole."* Perpendicular to a
 * curve from a point off it is the **nearest point on it**, and fig. 8 prints a
 * right-angle mark where the dashed cutting line meets each armhole.
 *
 * Measured against the plate, that reading lands: the front's cutting line is
 * drawn from the dart end point to about (38.94, −25.02) on the armhole, a
 * radius of 9.50 cm, where the nearest point on the drafted armhole is (39.43,
 * −24.38) at a radius of **9.46**. Four hundredths of a centimetre on a figure
 * whose spans are worth a tenth.
 *
 * ---------------------------------------------------------------------------
 * WHICH HALF SWINGS
 * ---------------------------------------------------------------------------
 * The cut divides each piece into two arcs joined only at the hinge. **The
 * side-seam arc is the one that swings** — armhole below the cut, side seam, the
 * hem out to the near dart leg, and that leg — and it swings so that the cut
 * *closes* at the armhole, which is what "overlap" means.
 *
 * The direction is taken from the armhole itself rather than from a sign: the
 * foot of the cut has to move **along the armhole toward the shoulder point**, so
 * the sign of the angle is whichever makes it do that (`docs/mistakes.md` §11 —
 * a bare sign inverts silently when a run is built the other way round).
 *
 * Everything the swing carries is moved **rigidly**, by one rotation matrix.
 * That is the whole reason the two side seams still fit each other afterwards:
 * a rotation preserves length, so each seam is the same seam in a new place, and
 * `sewnFlat` puts them back together. Re-*deriving* those seams from rotated
 * points would not do it — the side seam's "plumb at the waist" tangent is a
 * statement about the page, not about the piece, and re-solving it after a
 * rotation gives a different seam and a different length.
 *
 * ---------------------------------------------------------------------------
 * AND THE BLEND
 * ---------------------------------------------------------------------------
 * *"Blend the front and back armhole curve."* The cut leaves the armhole in two
 * pieces half a centimetre out of line, and the book says to draw through it. The
 * blend here is the armhole **redrawn by its own construction** with the underarm
 * in its new place: same shoulder tangent, same hollow station (both are on the
 * arc that did not move), same arrival direction carried round with the arc that
 * did. So nothing about the armhole's shape argument is re-opened, and the two
 * joins still come out at zero — which they must, because both the arrival
 * tangents and the side seams they were derived through rotated together.
 *
 * ---------------------------------------------------------------------------
 * WHAT IS HERE AND WHAT IS NOT
 * ---------------------------------------------------------------------------
 * The mechanism — the perpendicular from the pivot, the direction the cut closes
 * in, and the rigid swing — is `draft/slashRotate.ts`, and nothing on this page is
 * in it. What stays here is p. 66's own: the 0.5, the two pivots, the fact that
 * both armholes are drafted shoulder-first so the cut closes toward their starts,
 * and the report the draft table prints. The ring surgery is `waistcoatPieces.ts`'s.
 */

import { runLength } from '../../geom/arclen';
import { apply } from '../../geom/mat';
import type { Path, Point } from '../../geom/types';
import { dist } from '../../geom/vec';
import { slashFor, type Slash } from '../slashRotate';

export { arrivalAfter, type Slash } from '../slashRotate';

/**
 * *"Overlap the front and back pattern pieces 0.5 cm each at the armhole
 * curves."* Stated flat, per piece, and it is the whole input to this step —
 * everything else below is where the cut goes and what the swing carries.
 */
export const ARMHOLE_OVERLAP = 0.5;

/**
 * This page's cut: from a dart's end point, perpendicular to that piece's armhole,
 * closing the stated 0.5 cm at the armhole.
 *
 * `scye` must be drafted **shoulder point → underarm**, which both of this draft's
 * are — which is why the cut closes toward the run's `'start'`. The foot has to
 * travel toward the shoulder point: that is where the overlap the book asks for
 * goes.
 */
export function armholeSlash(dartTip: Point, scye: Path): Slash {
  return slashFor(dartTip, scye, ARMHOLE_OVERLAP, 'start');
}

/** What the step did, for the draft table and the tests. Lengths in cm, angle in degrees. */
export interface ShapingReport {
  readonly armholeBefore: number;
  readonly armholeAfter: number;
  readonly swingDeg: number;
  readonly radius: number;
  /** How much wider the dart's mouth is at the hem afterwards. */
  readonly dartOpensAtHem: number;
}

export function shapingReport(slash: Slash, before: Path, after: Path, dartHem: Point): ShapingReport {
  const moved = apply(slash.swing, dartHem);
  return {
    armholeBefore: runLength(before.start, before.segments),
    armholeAfter: runLength(after.start, after.segments),
    swingDeg: (Math.abs(slash.angle) * 180) / Math.PI,
    radius: slash.radius,
    dartOpensAtHem: dist(moved, dartHem),
  };
}
