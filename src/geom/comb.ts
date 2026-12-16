/**
 * Curvature combs.
 *
 * A seam can pass through every named point, meet every tangent, and still be
 * wrong — because its curvature is lumpy. That is invisible in an outline: two
 * curves a thirty-second of an inch apart look identical on paper, and one of
 * them hangs and the other does not.
 *
 * A comb makes it visible. At stations along the seam it draws a quill out
 * along the normal, as long as the curvature is strong there, and joins the
 * tips. The **spine** through the tips is what is actually read: a fair seam
 * gives a smooth spine, a lumpy one gives a spine with kinks and steps in it,
 * and the size of a step is exactly the size of the curvature jump.
 *
 * What to look for, in the order it matters:
 *
 * - A **step** in the spine is a curvature discontinuity. Tangent-continuous,
 *   so the outline shows nothing, but the eye picks it up on cloth.
 * - The spine **crossing the seam** is an inflection: the seam changes which
 *   way it bends. Sometimes intended (the underside side seam really is an S),
 *   usually not.
 * - A **spike** is a near-cusp — far too tight to sew.
 *
 * Straight segments carry no quills, which is itself informative: the gaps in
 * a comb are exactly the stretches drawn with a rule. The comb is returned in
 * **runs** — one per unbroken stretch of curve — so a spine is never drawn
 * across a straight gap. Bridging one would put a long line through open paper
 * and read as a fault where there is none.
 *
 * Pure and DOM-free, like the rest of `geom/`.
 */

import { cubicCurvature, cubicDerivative, evalCubic } from './bezier';
import { cubicLength, cubicTAtLength } from './arclen';
import { ensureClosed, segmentStart } from './path';
import { EPS } from './eps';
import type { Cubic } from './bezier';
import type { Path, Point } from './types';

/** One tooth of the comb. */
export interface Quill {
  /** Where it stands on the seam. */
  readonly at: Point;
  /** The far end, out along the normal. */
  readonly tip: Point;
  /** Signed curvature there, in 1/inch. Its reciprocal is the radius. */
  readonly curvature: number;
}

export interface CombOptions {
  /** Distance between quills along the seam, in inches. */
  readonly spacing?: number;
  /** Inches of quill per 1/inch of curvature — so quill = gain × curvature. */
  readonly gain?: number;
  /**
   * Longest quill drawn, in inches.
   *
   * A near-cusp would otherwise throw a quill clear across the pattern and
   * squash everything else into the seam. Clipped quills still read as spikes,
   * which is the information wanted.
   */
  readonly maxLength?: number;
}

const DEFAULTS = {
  // About a quarter-inch: fine enough to show a step at a segment join, coarse
  // enough that the comb reads as teeth rather than as a smear.
  spacing: 0.25,
  // A seam bending on a 10in radius throws a ¾in quill — plainly visible
  // against a pattern a yard long, without swamping it.
  gain: 7.5,
  maxLength: 6,
} as const;

/**
 * Comb a path, grouped into unbroken runs of curve.
 *
 * Each returned run is one continuous stretch of curved seam, so its quill
 * tips can be joined into a spine without bridging a straight stretch. A path
 * of all straight segments returns no runs at all.
 *
 * Follows the closure rule in `path.ts`, so the closing segment is combed too:
 * the join where a ring meets itself is a favourite place for a curvature step
 * to hide.
 */
export function curvatureCombRuns(path: Path, opts: CombOptions = {}): Quill[][] {
  const spacing = Math.max(opts.spacing ?? DEFAULTS.spacing, 1e-3);
  const gain = opts.gain ?? DEFAULTS.gain;
  const maxLength = opts.maxLength ?? DEFAULTS.maxLength;

  const closed = ensureClosed(path);
  const runs: Quill[][] = [];
  let run: Quill[] | null = null;

  closed.segments.forEach((seg, i) => {
    if (seg.kind !== 'cubic') {
      run = null; // a ruled stretch breaks the spine
      return;
    }
    const c: Cubic = { p0: segmentStart(closed, i), c1: seg.c1, c2: seg.c2, p3: seg.to };
    const len = cubicLength(c);
    if (len < EPS) return;

    if (run === null) {
      run = [];
      runs.push(run);
    }

    // Stations by arc length, including both ends — the ends are where the
    // steps between segments show up, and skipping them would hide exactly
    // what the comb is for. The duplicate station at a cubic-to-cubic join is
    // deliberate: the pair of quills there IS the step.
    const steps = Math.max(1, Math.round(len / spacing));
    for (let s = 0; s <= steps; s++) {
      const quill = quillAt(c, cubicTAtLength(c, (s / steps) * len), gain, maxLength);
      if (quill !== null) run.push(quill);
    }
  });

  return runs;
}

/**
 * The largest jump in curvature between one quill and the next, in 1/inch.
 *
 * The number behind "is that spine smooth". Zero for a seam whose curvature
 * flows; large wherever two stretches were joined by matching directions only.
 *
 * Takes **runs**, not a flat list, and never compares across a break: a curve
 * either side of a ruled stretch is not a discontinuity, and counting it as
 * one would swamp the real ones.
 */
export function worstCurvatureJump(runs: readonly (readonly Quill[])[]): number {
  let worst = 0;
  for (const run of runs) {
    for (let i = 1; i < run.length; i++) {
      const jump = Math.abs(run[i]!.curvature - run[i - 1]!.curvature);
      if (jump > worst) worst = jump;
    }
  }
  return worst;
}

function quillAt(c: Cubic, t: number, gain: number, maxLength: number): Quill | null {
  const at = evalCubic(c, t);
  const d = cubicDerivative(c, t);
  const speed = Math.hypot(d.x, d.y);
  if (speed < EPS) return null;

  const k = cubicCurvature(c, t);
  // Signed, so the quill leans to the side the seam is bending towards and the
  // spine crosses the seam at an inflection instead of folding back on itself.
  const length = Math.max(-maxLength, Math.min(maxLength, k * gain));
  return {
    at,
    tip: { x: at.x + (-d.y / speed) * length, y: at.y + (d.x / speed) * length },
    curvature: k,
  };
}
