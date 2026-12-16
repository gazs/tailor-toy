/**
 * The **crotch run as one shaper**, taken off Müller's p. 19 drawn seam and laid on
 * every draft.
 *
 * `flyShaper.ts` asked half of this question — one clothoid from the fork to the hipline
 * — and answered it by sweeping two numbers against the English drafts' own points.
 * This asks the whole of it, and takes the shape from the one place in any book here where a
 * seat seam is *drawn* whole rather than described: `ruler.ts`'s trace of "Blend the Seam
 * Transitions", front and back joined at the inseam, which is the same object every
 * `buildXSeatSeam` here produces.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE DRAWN SEAM ACTUALLY DOES, WHICH IS NOT WHAT A CLOTHOID DOES
 * ---------------------------------------------------------------------------
 * Measured off the trace (headings over a ±3-point window, radii from a circumscribed
 * circle over ±6 points, so the figures below are the drawn line's and not a fit's):
 *
 *   - the back arrives **dead straight** — 21 cm of it at −54.7° ± 0.2 — and leaves that
 *     line **18.8 cm** before the fork;
 *   - it then tightens to about a **7 cm radius** 11 cm behind the fork, which is the
 *     fullest part of the seat;
 *   - it **eases off again into the fork**, which is a comparatively flat crossing —
 *     around a 25 cm radius, the *slackest* part of the whole crotch run;
 *   - above the fork it tightens a second time to about a **5.5 cm radius** 5 cm up —
 *     the ball of the fly;
 *   - and it runs out flat **9.4 cm** above the fork, where the centre front takes over,
 *     arriving at 88.1° ± 0.3 and staying there to the waist.
 *
 * So the curvature has **two humps with a valley at the fork**. No clothoid can do that,
 * which is why this shaper is the traced polyline itself and not a fitted family: a
 * clothoid pinned across the fork must put its tightest point at one end or the other,
 * and the drawing puts it at neither.
 *
 * It is also the opposite of what the English drafts draw. `faired` pins a tangent at the
 * fork and dumps the spline's curvature there, so the English seams bend *hardest* at the
 * crossing the drawing bends *least* at.
 *
 * ---------------------------------------------------------------------------
 * HOW IT IS LAID, AND WHAT IS NOT DECIDED HERE
 * ---------------------------------------------------------------------------
 * Cut at the ruler's own fork, and each half laid **against the same length of the draft's
 * own seam**: walk `reach` centimeters of ruler out from the fork, walk the same distance
 * along the draft's seam from its fork, and place the ruler's far end on the point that
 * lands on. That is what laying a shaper on a seam physically is — the same stretch of
 * ruler against the same stretch of cloth — and it is the reason the two sliders are
 * *reaches* rather than shape numbers: the shape is the drawing's and is not adjustable.
 *
 * Matching by arc length rather than to a named point matters more than it looks. The
 * obvious alternative is to lay each half to where the draft's own seam stops curving —
 * its handover — and some drafts have no ruled stretch on the back at all, so that rule
 * silently hands the ruler the *whole* back on those and compares a 7in stretch against a
 * 19in one. Arc length asks every draft the same question.
 *
 * Two things this treats as settled and neither is:
 *
 *  - **the ruler is still scaled**, by whatever the two chords differ by. Equal arc lengths
 *    give equal chords only where the two shapes agree, so the scale is small where the
 *    answer is yes and is doing work where the answer is no. `ruler.ts`'s overlay, at drawn
 *    size with a scale handle, is the unscaled way of asking.
 *  - **the fork tangent comes out of the placement** rather than being pinned square
 *    across the inseam, which is what `seatSeam.ts#forkTangent` does and what makes every
 *    drafted seam here smooth at the fork by construction. So `breakDeg` below is the
 *    number that decides whether one ruler can span the fork at all. The trace wobbles
 *    about ±2–3° at its own 0.5 cm spacing, so a break under about 5° is not
 *    distinguishable from zero here.
 *
 * Nothing in this file changes a draft. It is the instrument for judging whether it should.
 */

import { applyToPath } from '../geom/mat';
import { closestOnPolyline } from '../geom/intersect';
import { flatten } from '../geom/path';
import type { Path, Point } from '../geom/types';
import type { SeamTuning } from '../draft/seatSeam';
import { seatSeamBuilt, type Entry } from '../draft/trouserCatalog';
import { CM_PER_IN } from '../units';
import { TRACED } from './ruler';

/**
 * How much of the ruler each half uses by default, in centimeters of ruler from its fork.
 *
 * Both are where the drawn seam **stops being straight**: the last traced point whose
 * heading is still within 2° of the straight run's own mean, walking in from each end.
 * That is a reading off the trace and not a preference — using less leaves the drawing's
 * own straight stretch out of the shape, and using more bends what the drawing rules.
 */
export const BACK_REACH_CM = 18.8;
export const FLY_REACH_CM = 9.4;

/** The traced ruler's own fork: the point it was registered on, at the origin. */
const FORK = TRACED.reduce(
  (best, p, i) => (Math.hypot(p.x, p.y) < Math.hypot(TRACED[best]!.x, TRACED[best]!.y) ? i : best),
  0,
);

/**
 * The stretch of the ruler running `reach` centimeters from its fork, `step` being −1 for
 * the back half and +1 for the fly half. Starts at the fork, so placing it is a rotation
 * and a scale about the origin and nothing else.
 *
 * The far end is interpolated onto the exact reach rather than snapped to a traced point:
 * the far end is what sets the placement's scale, and the trace's 0.5 cm spacing is a
 * fifth of an inch of slop in it.
 */
function stretch(step: -1 | 1, reachIn: number): Point[] {
  const out: Point[] = [TRACED[FORK]!];
  let run = 0;
  for (let i = FORK + step; i >= 0 && i < TRACED.length; i += step) {
    const from = out[out.length - 1]!;
    const to = TRACED[i]!;
    const d = Math.hypot(to.x - from.x, to.y - from.y);
    if (run + d >= reachIn) {
      const t = (reachIn - run) / d;
      out.push({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
      return out;
    }
    run += d;
    out.push(to);
  }
  return out;
}

/**
 * Rotate and scale about the origin so the stretch's far end lands on `target`.
 *
 * The rotation comes back because the two halves are placed independently, and the
 * difference between their rotations *is* the corner the placement puts at the fork —
 * see `twistDeg`.
 */
function laidTo(points: readonly Point[], target: Point): { points: Point[]; turnDeg: number } {
  const far = points[points.length - 1]!;
  const den = far.x * far.x + far.y * far.y;
  if (den < 1e-12) return { points: [...points], turnDeg: 0 };
  // The complex quotient target/far: one multiply is the whole similarity.
  const a = (target.x * far.x + target.y * far.y) / den;
  const b = (target.y * far.x - target.x * far.y) / den;
  return {
    points: points.map((p) => ({ x: a * p.x - b * p.y, y: b * p.x + a * p.y })),
    turnDeg: (Math.atan2(b, a) * 180) / Math.PI,
  };
}

/**
 * A draft's own seat seam split at the fork, as two polylines both **starting at the
 * fork** — the back running back over the seat, the fly running up the centre front.
 *
 * Whole halves, waist to waist: the reach sliders decide how much of each is used, and a
 * ruled stretch inside one is not skipped. If the ruler is laid over a stretch the book
 * says to draw against a straight edge, that shows up as the deviation it is.
 */
export function crotchRuns(e: Entry, m: any, whole: Path, tuning: SeamTuning = {}): { back: Point[]; fly: Point[] } {
  const { seam } = seatSeamBuilt(e, m, tuning);
  const backCount = applyToPath(seam.sewn, seam.underside).segments.length;

  const backSegs = whole.segments.slice(0, backCount);
  const fork = backSegs[backSegs.length - 1]?.to ?? whole.start;
  return {
    back: flatten({ start: whole.start, segments: backSegs }).reverse(),
    fly: flatten({ start: fork, segments: whole.segments.slice(backCount) }),
  };
}

export interface LaidShaper {
  /** The ruler's back half, placed: the fork → `backReach` cm of ruler later. */
  readonly back: Point[];
  /** The ruler's fly half, placed the same way. */
  readonly fly: Point[];
  /** Worst distance from the draft's own drawn run to the ruler as laid, in inches. */
  readonly backOff: number;
  readonly flyOff: number;
  /**
   * How far the two halves had to be turned **relative to each other** to reach their
   * targets, in degrees — the corner the placement puts at the fork, on top of whatever
   * the drawing itself does there.
   *
   * It is the difference of the two placements' rotations and nothing else, so it carries
   * none of the trace's own wobble: zero means the ruler crosses this draft's fork exactly
   * as it was drawn crossing Müller's, and a large one means no single ruler spans this
   * draft's fork however much of it is used.
   */
  readonly twistDeg: number;
}

/**
 * The ruler laid on one draft, each half against the same length of that draft's own seam.
 */
export function laidShaper(
  runs: { back: Point[]; fly: Point[] },
  backReachCm: number,
  flyReachCm: number,
): LaidShaper {
  const backAgainst = walk(runs.back, backReachCm / CM_PER_IN);
  const flyAgainst = walk(runs.fly, flyReachCm / CM_PER_IN);
  const back = laidTo(stretch(-1, backReachCm / CM_PER_IN), backAgainst[backAgainst.length - 1]!);
  const fly = laidTo(stretch(1, flyReachCm / CM_PER_IN), flyAgainst[flyAgainst.length - 1]!);
  let twist = back.turnDeg - fly.turnDeg;
  while (twist > 180) twist -= 360;
  while (twist < -180) twist += 360;
  return {
    back: back.points,
    fly: fly.points,
    backOff: worstOff(backAgainst, back.points),
    flyOff: worstOff(flyAgainst, fly.points),
    twistDeg: twist,
  };
}

/**
 * The first `want` inches of a polyline, the last point interpolated onto that exact
 * length. Runs out short rather than throwing: a seam half is a foot and a half and no
 * reach the slider offers gets near the end of one.
 */
function walk(points: readonly Point[], want: number): Point[] {
  const out: Point[] = [points[0]!];
  let run = 0;
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1]!;
    const to = points[i]!;
    const d = Math.hypot(to.x - from.x, to.y - from.y);
    if (run + d >= want) {
      const t = (want - run) / d;
      out.push({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
      return out;
    }
    run += d;
    out.push(to);
  }
  return out;
}

/**
 * Worst distance from a set of sampled points to a polyline, point-to-segment.
 *
 * Nearest-*vertex* would read as agreement wherever the ruler's own 0.5 cm sampling
 * happened to be coarse, which is the mistake `docs/mistakes.md` records under measuring.
 */
export function worstOff(samples: readonly Point[], polyline: readonly Point[]): number {
  let worst = 0;
  for (const s of samples) worst = Math.max(worst, closestOnPolyline(polyline, s).dist);
  return worst;
}
