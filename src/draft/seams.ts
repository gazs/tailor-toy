/**
 * Seam recipes: describing a seam the way it would be drawn, rather than
 * fitting one spline through every point on it.
 *
 * The draft names points. A seam is a walk from one named point to the next,
 * and what matters is *how each stretch is drawn*: with the straight rule, or
 * with the hip curve angled into it, or with the curve reversed to hollow the
 * seam. `fitThrough` cannot express that, because it decides the shape between
 * any two points from where the **neighbouring** points happen to be — so the
 * hip bulge above 5 leaks into the straight run below it.
 *
 * A recipe says it directly:
 *
 * ```ts
 * buildRun(p, '7', [
 *   { kind: 'curve', to: '6', shape: [{ kind: 'flat', end: 'start' }, …] },
 *   { kind: 'curve', to: '5', shape: [{ kind: 'smooth', end: 'start' }, …] },
 *   { kind: 'line', to: '13' },
 * ]);
 * ```
 *
 * ### Named points are hit exactly
 *
 * Every stretch begins and ends on a drafted point, and those are measurements
 * — 6 and 5 are quarter-seat plus ½in, and a seam that misses them by a
 * sixteenth is the wrong size. So the shaper never gets to move them; it
 * governs only what happens *between* them. A run bulging "past 6 and 5,
 * peaking between them" is therefore a `depth` on the 6→5 stretch, not a
 * spline allowed to overshoot its knots.
 *
 * This also keeps every named point on a segment boundary, which the fish dart
 * in `cpg/normalTrouserPieces.ts` depends on: it cuts into the waist run at 28
 * by splicing between two stretches, with nothing to subdivide.
 *
 * ### Joins are square by default, smooth on request
 *
 * Two stretches meeting at a point corner unless told otherwise, because some
 * corners are intended — the one at 7, where the straight top meets the hip
 * curve, is in the book. `{ kind: 'smooth', end: 'start' }` is how a stretch
 * says it continues the previous one instead, taking its start tangent from
 * whatever actually arrived.
 *
 * Generic over the point-id type `Id`, so any draft's point table can build
 * seam runs through it — nothing here is specific to one draft's point names.
 */

import { deviationFromChord, endTangent, startTangent } from '../geom/path';
import { shapeBetween } from '../geom/shaper';
import type { ShapeConstraint, ShapeOptions, ShapedRun, ShapeReport } from '../geom/shaper';
import type { Path, Point, Segment } from '../geom/types';
import { copy, sub } from '../geom/vec';
import type { DraftPoints } from './engine';

/** A path with its own segment array. Segment objects remain immutable. */
export function asPath(run: Pick<Path, 'segments'>, start: Point): Path {
  return { start: copy(start), segments: [...run.segments] };
}

/** For outlines that retain the original run's segment array. */
export function pathView(run: Pick<Path, 'segments'>, start: Point): Path {
  return { start: copy(start), segments: run.segments };
}

export { deviationFromChord, endTangent, startTangent };

/**
 * A constraint on a stretch: anything the shaper understands, plus `smooth`.
 *
 * `smooth` is resolved here rather than in `geom/shaper.ts` because it refers
 * to the *previous stretch*, which is a fact about the run and not about the
 * curve. Only `end: 'start'` exists: matching the stretch that follows would
 * need the run solved in both directions at once, and no seam here wants it.
 */
export type SeamConstraint = ShapeConstraint | { readonly kind: 'smooth'; readonly end: 'start' };

/** One leg of a seam, from wherever the run has got to, to a named point. */
export type Stretch<Id extends string> =
  | { readonly kind: 'line'; readonly to: Id }
  | {
      readonly kind: 'curve';
      readonly to: Id;
      /** Exactly two, once `smooth` is resolved — a clothoid has two freedoms. */
      readonly shape: readonly SeamConstraint[];
      readonly opts?: ShapeOptions;
    }
  /**
   * A stretch already drawn by an instrument — a placed portion of one of the
   * tailor's shapers (`curveStick.ts#placeStick`), dropped into the run as the
   * shaper's own cubics. Nothing is solved: the segments must run from wherever
   * the run has got to and land on `to` exactly, which a placed portion does by
   * construction. A following `smooth` stretch continues from its real arriving
   * tangent, the same as after any other stretch.
   */
  | { readonly kind: 'placed'; readonly to: Id; readonly segments: readonly Segment[] };

/** What one stretch turned into. */
interface StretchResult<Id extends string> {
  readonly to: Id;
  /** This stretch's own segments, so callers can splice between stretches. */
  readonly segments: Segment[];
  /** Absent for a straight stretch, which has nothing to solve. */
  readonly report?: ShapeReport;
}

export interface SeamRun<Id extends string> {
  readonly from: Id | Point;
  /** Every stretch's segments, concatenated — what goes into the outline. */
  readonly segments: Segment[];
  readonly stretches: StretchResult<Id>[];
}

/**
 * Where a run starts: a named point, or a bare coordinate for the runs that begin
 * somewhere the book never named. Every caller that reads `run.from` has to make
 * this distinction, so it has a name.
 *
 * **A stretch's `to` must be a named id, though — only the start may be a bare point.**
 * That is a real limit and worth knowing before you design a run around it: an edge
 * that has to *stop* at a computed position (a dart's mouth on a curved waist, say)
 * cannot be a `SeamRun` at all, and has to drop to `fitThrough` and be assembled as a
 * `Path`. Diagram 3's waist edge does exactly this, and so does MTOC's.
 *
 * Which is also why not every shaped edge appears in a draft's `seams` record: that
 * record is `SeamRun`s, so a `Path`-assembled edge is absent from it and from the draft
 * table's seam report. Absent means "not expressible as a run", not "not shaped".
 */
export function runStart<Id extends string>(p: DraftPoints<Id>, from: Id | Point): Point {
  return copy(typeof from === 'string' ? p[from] : from);
}

/**
 * Walk the stretches, building the seam.
 *
 * `from` is usually a named point, but may be a bare `Point` instead — a seam
 * can legitimately start at a derived, unlabelled position (a dart's mouth,
 * say) that was never worth giving its own id in the draft's point table.
 *
 * Deterministic and allocation-light: each stretch is one call into
 * `shapeBetween`, and nothing is re-solved. The switch over `stretch.kind` is
 * exhaustive, so a new `Stretch` kind added later (e.g. a pleat fold) fails to
 * compile here rather than falling through silently.
 */
export function buildRun<Id extends string>(p: DraftPoints<Id>, from: Id | Point, stretches: readonly Stretch<Id>[]): SeamRun<Id> {
  const results: StretchResult<Id>[] = [];
  const all: Segment[] = [];

  let at = runStart(p, from);
  let arriving: Point | undefined;

  for (const stretch of stretches) {
    const to = copy(p[stretch.to]);

    let outcome: { segments: Segment[]; result: StretchResult<Id>; arriving: Point };
    switch (stretch.kind) {
      case 'line': {
        const segments: Segment[] = [{ kind: 'line', to }];
        outcome = { segments, result: { to: stretch.to, segments }, arriving: sub(to, at) };
        break;
      }
      case 'curve': {
        const constraints = stretch.shape.map((c) => resolve(c, arriving, stretch.to));
        const run = shapeBetween(at, to, constraints, stretch.opts);
        if (!run.report.converged) throw unsatisfiable(stretch.to, run.report);
        outcome = {
          segments: run.segments,
          result: { to: stretch.to, segments: run.segments, report: run.report },
          arriving: endTangent(at, run.segments),
        };
        break;
      }
      case 'placed': {
        const segments = [...stretch.segments];
        outcome = { segments, result: { to: stretch.to, segments }, arriving: endTangent(at, segments) };
        break;
      }
      default: {
        const unknown: never = stretch;
        throw new Error(`unknown stretch ${JSON.stringify(unknown)}`);
      }
    }

    results.push(outcome.result);
    all.push(...outcome.segments);
    arriving = outcome.arriving;
    at = to;
  }

  return { from, segments: all, stretches: results };
}

/**
 * The tangent of a named stretch within a finished run.
 *
 * How `seatSeam.ts` learns which way the inseam is actually travelling as it
 * reaches the fork, instead of assuming the straight chord to 14.
 */
export function tangentArrivingAt<Id extends string>(p: DraftPoints<Id>, run: SeamRun<Id>, at: Id): Point {
  let from = runStart(p, run.from);
  for (const stretch of run.stretches) {
    if (stretch.to === at) return endTangent(from, stretch.segments);
    from = copy(p[stretch.to]);
  }
  throw new Error(`tangentArrivingAt: the run does not reach ${at}`);
}

/**
 * A run walked from the end named `at`, so it can be measured **from** a point
 * rather than toward one.
 *
 * Runs are built in whichever direction the drawing goes, and a join always
 * wants the direction *away from* its corner. Rather than make every caller
 * remember which way a particular run was drawn, ask for it from the end you
 * mean. Cubic control points swap, because the curve is traversed the other way.
 */
export function runFrom<Id extends string>(
  p: DraftPoints<Id>,
  run: SeamRun<Id>,
  at: Id,
): { start: Point; segments: Segment[] } {
  const start = runStart(p, run.from);
  const end = run.segments.length === 0 ? start : run.segments[run.segments.length - 1]!.to;
  const target = p[at];
  const near = (q: Point): boolean => Math.hypot(q.x - target.x, q.y - target.y) < 1e-9;

  if (near(start)) return { start: copy(start), segments: [...run.segments] };
  if (!near(end)) throw new Error(`runFrom: the run neither starts nor ends at ${at}`);

  const anchors: Point[] = [start, ...run.segments.map((s) => s.to)];
  const segments: Segment[] = [];
  for (let i = run.segments.length - 1; i >= 0; i--) {
    const seg = run.segments[i]!;
    const to = anchors[i]!;
    segments.push(seg.kind === 'line' ? { kind: 'line', to } : { kind: 'cubic', c1: seg.c2, c2: seg.c1, to });
  }
  return { start: copy(end), segments };
}

// -- internals ----------------------------------------------------------------

/**
 * A stretch whose constraints cannot both be met.
 *
 * Almost always the same thing: a stretch is asked to leave smoothly at a
 * steep bearing *and* to bow only slightly, and the two imply opposite
 * amounts of turn. Without an inflection there is no such curve, and the
 * solver stops on the boundary — leaving a seam that misses the tangent it was
 * told to continue, by several degrees, silently.
 *
 * Better to say so. A pattern piece that quietly fails a constraint is worse
 * than one that refuses to be drawn, because nothing downstream will notice.
 */
function unsatisfiable<Id extends string>(to: Id, report: ShapeReport): Error {
  return new Error(
    `buildRun: the stretch to ${to} cannot meet both its constraints — ` +
      `it settled on a turn of ${report.turnDeg.toFixed(1)}° and a depth of ` +
      `${report.depth.toFixed(3)}in. Ease the depth, drop the smooth join, or ` +
      'pass { allowInflection: true } if the seam really is meant to be an S.',
  );
}

function resolve<Id extends string>(c: SeamConstraint, arriving: Point | undefined, to: Id): ShapeConstraint {
  if (c.kind !== 'smooth') return c;
  if (arriving === undefined) {
    throw new Error(`buildRun: the stretch to ${to} asks to continue smoothly, but nothing precedes it`);
  }
  return { kind: 'tangent', end: 'start', dir: arriving };
}

/** Gaussian elimination for the handful of unknowns a run of this length has. */
function solveSmall(columns: readonly (readonly number[])[], rhs: readonly number[]): number[] | undefined {
  const n = rhs.length;
  const m = rhs.map((v, row) => [...columns.map((col) => col[row]!), v]);
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(m[k]![i]!) > Math.abs(m[pivot]![i]!)) pivot = k;
    if (Math.abs(m[pivot]![i]!) < 1e-12) return undefined;
    [m[i], m[pivot]] = [m[pivot]!, m[i]!];
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const f = m[k]![i]! / m[i]![i]!;
      for (let c = i; c <= n; c++) m[k]![c]! -= f * m[i]![c]!;
    }
  }
  return m.map((row, i) => row[n]! / row[i]!);
}

/**
 * The run through `knots` that leaves and arrives on the given directions and has **no
 * curvature step at the knots between**.
 *
 * One clothoid span per gap, each pinned by the direction at its two ends, and the interior
 * directions solved so that the curvature the span before ends on is the curvature the span
 * after begins on. That is a 2×2 solve for four knots and it converges in two steps from the
 * chord-of-neighbours guess.
 *
 * Shared because more than one sleeve wants it: `buildRun`'s `smooth` carries a *tangent* from one
 * stretch to the next, which is G1, and a run whose only fixed directions are at its two
 * ends — an under sleeve's cap, taken across both its seams — has none to carry.
 */
export function fairThrough(knots: readonly Point[], ends: { start: Point; end: Point }): Segment[] {
  const spansAt = (dirs: readonly number[]): ShapedRun[] => {
    const all = [ends.start, ...dirs.map((t) => ({ x: Math.cos(t), y: Math.sin(t) })), ends.end];
    return knots.slice(0, -1).map((from, i) =>
      shapeBetween(from, knots[i + 1]!, [
        { kind: 'tangent', end: 'start', dir: all[i]! },
        { kind: 'tangent', end: 'end', dir: all[i + 1]! },
      ], { allowInflection: true }),
    );
  };
  // The curvature step at each interior knot, in 1/in — what the solve drives to zero.
  const steps = (dirs: readonly number[]): number[] => {
    const s = spansAt(dirs);
    return s.slice(0, -1).map((run, i) => run.report.k1 / run.report.length - s[i + 1]!.report.k0 / s[i + 1]!.report.length);
  };

  // The chord of a knot's two neighbours: the direction a Catmull-Rom would take there.
  let dirs = knots.slice(1, -1).map((_, i) => Math.atan2(knots[i + 2]!.y - knots[i]!.y, knots[i + 2]!.x - knots[i]!.x));
  for (let round = 0; round < 12; round++) {
    const r = steps(dirs);
    if (Math.hypot(...r) < 1e-9) break;
    // Numeric Jacobian: each direction moves its own two junctions and nothing else.
    const h = 1e-5;
    const j = dirs.map((_, i) => {
      const bumped = dirs.map((t, k) => (k === i ? t + h : t));
      return steps(bumped).map((v, k) => (v - r[k]!) / h);
    });
    const step = solveSmall(j, r);
    if (step === undefined) break;
    dirs = dirs.map((t, i) => t - step[i]!);
  }
  return spansAt(dirs).flatMap((run) => run.segments);
}
