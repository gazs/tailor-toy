/**
 * **A chain of shaper lays, faired at its joins.**
 *
 * A shaper is put down more than once to draw one edge — `src/shaper/main.ts` is the tailor
 * placing them, `curveStick.ts#placeOnStick` is one lay. Two lays meet at whatever angle
 * the hand left them at, and an armhole gets its kink exactly there.
 *
 * What is done about it here is what a tailor does with a pencil: take a little off each
 * side of the corner and run one fair curve through the gap. The fillet is a **clothoid**,
 * pinned by the direction the first lay leaves and the direction the second arrives —
 * exactly two constraints, which is exactly a clothoid's two freedoms (`geom/shaper.ts`).
 * Nothing is fitted and nothing is searched, the same as the placement it joins.
 *
 * ### What is the shaper's and what is not
 *
 * The fillet is **not** shaper. It is a chosen figure — how much to trim — and the shape that
 * follows from it, and a draft that draws with one has to declare `trimIn` as its own
 * guess with its own reasoning. What is *not* open is the fillet's shape: once the trim is
 * chosen, the two tangents settle the clothoid outright.
 *
 * The chain's two outer ends are never moved. They are drafted points, and a drafted point
 * is a measurement.
 */

import { trimRun } from '../geom/arclen';
import { endTangent, startTangent } from '../geom/path';
import { shapeBetween } from '../geom/shaper';
import type { Path, Point, Segment } from '../geom/types';
import { wrapAngle } from '../geom/vec';

/** The most of a lay a fillet may eat, either side. Beyond this the shaper is not drawing it. */
const MOST_OF_A_LAY = 0.4;

/**
 * Below this the two lays are already carrying on into each other and there is nothing to
 * cure, so the shaper keeps the join.
 *
 * Not a shape figure and not a guess about a garment: a tenth of a degree over a lay of a
 * few inches is under a thousandth of an inch of step, which is a hundred times finer than
 * a pencil line. Fairing there would swap shaper for clothoid and buy nothing.
 */
const NOTHING_TO_CURE_DEG = 0.1;

/** What happened at one join. */
export interface Fillet {
  /** The join between portion `after` and portion `after + 1`. */
  readonly after: number;
  /** The corner the two lays met at, in degrees — the thing being cured. */
  readonly cornerDeg: number;
  /** How much was actually taken off each side, which the cap may have reduced. */
  readonly trimmed: number;
  /** The clothoid's own turn and its tighter end's radius, or null where none was drawn. */
  readonly turnDeg: number | null;
  readonly radius: number | null;
  /**
   * The blend itself, so it can be drawn apart from the shaper that it joins.
   *
   * Worth carrying rather than leaving the caller to slice it back out of the chain: the
   * stretch the shaper did not draw is the stretch a tailor most needs to see as such.
   */
  readonly blend: Path | null;
  /** Why no fillet, where there is none: too short a lay, or a solve that did not close. */
  readonly why: string | null;
}

export interface FairedChain extends Path {
  readonly fillets: readonly Fillet[];
}

/**
 * The lays run together into one edge, with `trimIn` taken off each side of every join.
 *
 * `trimIn` of zero is the lays end to end, untouched — which is the honest thing when the
 * join lands on a drafted point, because trimming through it would move the seam off a
 * measurement.
 *
 * The lays must already run head to tail: lay `i`'s last point is lay `i + 1`'s first. A
 * gap between two of them is a caller's mistake and is reported rather than quietly bridged.
 */
export function fairChain(lays: readonly Path[], trimIn: number): FairedChain {
  const first = lays[0];
  if (first === undefined) throw new Error('fairChain: no lays');
  const out: Segment[] = [];
  const fillets: Fillet[] = [];

  let held: Path = first;
  for (let i = 1; i < lays.length; i++) {
    const next = lays[i]!;
    const meet = held.segments[held.segments.length - 1]?.to ?? held.start;
    if (Math.hypot(next.start.x - meet.x, next.start.y - meet.y) > 1e-6) {
      throw new Error(`fairChain: lay ${i} does not start where lay ${i - 1} ends`);
    }
    const corner = cornerDeg(held, next);
    const cut =
      corner < NOTHING_TO_CURE_DEG ? 0 : Math.min(trimIn, MOST_OF_A_LAY * runSpan(held), MOST_OF_A_LAY * runSpan(next));
    const join = cut <= 0 ? null : filletBetween(held, next, cut);
    if (join === null) {
      fillets.push({
        after: i - 1,
        cornerDeg: corner,
        trimmed: 0,
        turnDeg: null,
        radius: null,
        blend: null,
        why:
          cut > 0
            ? 'the fillet did not close'
            : trimIn <= 0
              ? null
              : corner < NOTHING_TO_CURE_DEG
                ? 'the lays already carry on into each other'
                : 'the lays are too short to trim',
      });
      out.push(...held.segments);
      held = next;
      continue;
    }
    fillets.push({
      after: i - 1,
      cornerDeg: corner,
      trimmed: cut,
      turnDeg: join.turnDeg,
      radius: join.radius,
      blend: { start: join.before.segments[join.before.segments.length - 1]?.to ?? join.before.start, segments: join.blend },
      why: null,
    });
    out.push(...join.before.segments, ...join.blend);
    held = join.after;
  }
  out.push(...held.segments);
  return { start: first.start, segments: out, fillets };
}

/** The clothoid across one trimmed join, and the two shortened lays either side of it. */
function filletBetween(
  before: Path,
  after: Path,
  cut: number,
): { before: Path; after: Path; blend: Segment[]; turnDeg: number; radius: number } | null {
  let a: Path;
  let b: Path;
  try {
    a = trimRun(before.start, before.segments, 0, cut);
    b = trimRun(after.start, after.segments, cut, 0);
  } catch {
    return null;
  }
  const from = a.segments[a.segments.length - 1]?.to ?? a.start;
  const to = b.start;
  const solved = shapeBetween(
    from,
    to,
    [
      { kind: 'tangent', end: 'start', dir: endTangent(a.start, a.segments) },
      { kind: 'tangent', end: 'end', dir: startTangent(b.start, b.segments) },
    ],
    // Two lays may genuinely turn opposite ways, and an S is the honest fillet there.
    { allowInflection: true },
  );
  if (!solved.report.converged) return null;
  const radius = Math.min(Math.abs(solved.report.startRadius), Math.abs(solved.report.endRadius));
  return { before: a, after: b, blend: solved.segments, turnDeg: solved.report.turnDeg, radius };
}

/** The corner one lay turns into the next, in degrees — zero is the two carrying on. */
function cornerDeg(before: Path, after: Path): number {
  const arriving = endTangent(before.start, before.segments);
  const leaving = startTangent(after.start, after.segments);
  const d = wrapAngle(Math.atan2(leaving.y, leaving.x) - Math.atan2(arriving.y, arriving.x));
  return Math.abs((d * 180) / Math.PI);
}

/** Chord end to end — enough to cap a trim by, and it needs no quadrature. */
function runSpan(run: Path): number {
  const end: Point = run.segments[run.segments.length - 1]?.to ?? run.start;
  return Math.hypot(end.x - run.start.x, end.y - run.start.y);
}
