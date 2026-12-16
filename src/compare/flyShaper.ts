/**
 * The fly curve as **one shape placed to each draft's points**, rather than a curve per
 * draft faired through its own.
 *
 * The tailor's argument, and it is the armhole's argument one garment down: the four
 * books draft for the same body, so the fly should be *one* curve — the cutter lays a
 * shaper from the fork up to wherever the centre front takes over and draws it. What the
 * books state is the **points**; the shape between them is the ruler's, not the book's.
 *
 * That is worth testing rather than assuming, and this is the instrument for it. Every
 * draft's fly hands over three things the shaper has to respect:
 *
 *   **the fork** — where the seam starts, at the origin here;
 *   **the handover** — where the drafted straight run to the waist begins, which the
 *     drafts put at very different heights (Müller 2.05in above the fork, CPG 3.17,
 *     MTOC and First Course 6.33);
 *   **the knots between** — the book's own points on the run, which is what a shaper is
 *     judged against: lay it to the two ends and see how far it passes from them.
 *
 * The shape itself is a clothoid, `k0` at the fork running to `k1` at the handover, the
 * same family `geom/shaper.ts` draws every other ruler in this repo with. Its two numbers
 * are the sliders. Nothing here fits: placement is fixed by the two ends, and the shape is
 * the tailor's to choose — `docs/sources/shapers/armhole/README.md` is why.
 */

import { applyToPath, apply } from '../geom/mat';
import { flatten } from '../geom/path';
import { clothoid, placeShape, shapePointAt, traceShape } from '../geom/shaper';
import type { Path, Point } from '../geom/types';
import { seatSeamBuilt, type Entry } from '../draft/trouserCatalog';
import { CM_PER_IN } from '../units';
import type { SeamTuning } from '../draft/seatSeam';
import { HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG } from '../draft/muller/block';

export interface FlyRun {
  /** Where the seam leaves the fork — the origin, in the compare view's registration. */
  readonly fork: Point;
  /**
   * Where the seam crosses the hipline, which is where the J ends.
   *
   * The tailor's cut, and the books' own: MTOC p. 38 and First Course p. 7 take the seat
   * *"about 3in above the fork"*, and Müller's hipline is 1/10 of ½ Hg + 3 cm, which at
   * size 50 is 8.1 cm — the same height, arrived at independently. Above it the seam is a
   * straight run to the waist, and how far that run leans is styling rather than shape.
   */
  readonly hipline: Point;
  /** Where the drafted straight run to the waist begins — above the hipline on some drafts. */
  readonly handover: Point;
  /** The book's own points between the fork and the hipline, which the shaper is judged against. */
  readonly knots: readonly Point[];
}

/** How high the hipline stands above the fork, in inches, for this draft's figure. */
function hiplineOf(e: Entry, m: any): number {
  return e.family === 'muller' ? (m.hip / 20 + HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG) / CM_PER_IN : 3;
}

/**
 * One draft's fly run, taken off the built seam.
 *
 * `faired` emits one cubic per span, so an English fly's segment ends **are** its
 * construction points. Müller's are discretised clothoid pieces and its only interior
 * point is the handover, so its `knots` come out empty — which is honest: that draft
 * states no point between the fork and the centre front.
 */
export function flyKnots(e: Entry, m: any, whole: Path, tuning: SeamTuning = {}): FlyRun {
  const { seam } = seatSeamBuilt(e, m, tuning);
  const backSegments = applyToPath(seam.sewn, seam.underside).segments.length;
  const fork: Point = { x: 0, y: 0 };
  const fly: Path = { start: fork, segments: whole.segments.slice(backSegments) };
  const hip = hiplineOf(e, m);

  // Where the seam crosses the hipline: the first flattened edge to reach it, cut where it does.
  let hipline: Point = fork;
  const poly = flatten(fly);
  for (let i = 1; i < poly.length; i++) {
    const a = poly[i - 1]!;
    const b = poly[i]!;
    if (b.y >= hip) {
      const t = b.y === a.y ? 1 : (hip - a.y) / (b.y - a.y);
      hipline = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
      break;
    }
  }

  let from: Point = fork;
  let handover: Point = fork;
  const knots: Point[] = [];
  for (const s of fly.segments) {
    if (s.kind === 'line') {
      handover = from;
      break;
    }
    // A cubic's start is a drafted point, except the fork itself and anything at or above
    // the hipline, which is past the end of the J.
    if (from.y > 1e-9 && from.y < hip - 1e-9) knots.push({ x: from.x, y: from.y });
    from = s.to;
    handover = from;
  }
  // Müller's interior segment ends are clothoid discretisation, not drafted points: that
  // draft states nothing between its fork and its centre front, so it has none to be off by.
  return { fork, hipline, handover, knots: e.family === 'muller' ? [] : knots };
}

/**
 * The shaper laid from the fork to the handover, as a polyline.
 *
 * Null where the draft has no curved fly to lay it on, or where the shape doubles back —
 * `placeShape` throws on a runaway rather than returning a seam, and a slider can be
 * dragged into one.
 */
export function flyShaperRun(run: FlyRun, k0: number, k1: number): Point[] | null {
  if (Math.hypot(run.hipline.x - run.fork.x, run.hipline.y - run.fork.y) < 1e-9) return null;
  const shape = clothoid(k0, k1);
  let placed;
  try {
    placed = placeShape(traceShape(shape), run.fork, run.hipline);
  } catch {
    return null;
  }
  const out: Point[] = [];
  for (let i = 0; i <= 64; i++) out.push(apply(placed.mat, shapePointAt(shape, i / 64)));
  return out;
}

/** How far the draft's own points sit from the shaper as placed — the number that decides it. */
export function shaperResidual(run: FlyRun, k0: number, k1: number): number | null {
  const polyline = flyShaperRun(run, k0, k1);
  if (polyline === null || run.knots.length === 0) return null;
  let worst = 0;
  for (const k of run.knots) {
    let best = Infinity;
    for (let i = 0; i + 1 < polyline.length; i++) {
      const a = polyline[i]!;
      const b = polyline[i + 1]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = dx * dx + dy * dy;
      let t = len === 0 ? 0 : ((k.x - a.x) * dx + (k.y - a.y) * dy) / len;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      best = Math.min(best, Math.hypot(k.x - (a.x + t * dx), k.y - (a.y + t * dy)));
    }
    worst = Math.max(worst, best);
  }
  return worst;
}
