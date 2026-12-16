import { describe, expect, it } from 'vitest';

import { fairChain } from '../../src/draft/shaperChain';
import { placeOnStick, stickFor } from '../../src/draft/curveStick';
import { runLength, trimRun } from '../../src/geom/arclen';
import { endTangent, startTangent } from '../../src/geom/path';
import type { Path, Point } from '../../src/geom/types';

/**
 * Two lays of a shaper run together into one edge.
 *
 * The corner between consecutive lays is where an armhole gets its kink, and `fairChain`
 * takes a little off each side and runs a clothoid through the gap. What has to hold is
 * that the fairing cures the corner it was pointed at and moves nothing else: the chain's
 * own two ends are drafted points, and a drafted point is a measurement.
 */

const STICK = stickFor('long-curve-1');

function lay(from: number, to: number, a: Point, b: Point, flip = false): Path {
  return { start: a, segments: placeOnStick(STICK, from, to, a, b, flip).segments };
}

function endOf(run: Path): Point {
  return run.segments[run.segments.length - 1]?.to ?? run.start;
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The angle between what arrives at the end of one run and what leaves the next, degrees. */
function cornerDeg(before: Path, after: Path): number {
  const p = endTangent(before.start, before.segments);
  const q = startTangent(after.start, after.segments);
  let d = Math.atan2(q.y, q.x) - Math.atan2(p.y, p.x);
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return Math.abs((d * 180) / Math.PI);
}

const A = { x: 0, y: 0 };
const B = { x: 5, y: 3 };
const C = { x: 9, y: 3.4 };

describe('trimRun', () => {
  it('takes exactly the asked-for length off each end, leaving the rest on the curve', () => {
    const run = lay(3, 9, A, B);
    const whole = runLength(run.start, run.segments);
    const cut = trimRun(run.start, run.segments, 0.4, 0.7);
    expect(runLength(cut.start, cut.segments)).toBeCloseTo(whole - 1.1, 4);
    // Both new ends lie on the original run: the straddling cubic is subdivided, not
    // replaced by a chord to a nearby point.
    expect(dist(cut.start, A)).toBeCloseTo(0.4, 3);
    expect(dist(endOf(cut), B)).toBeCloseTo(0.7, 3);
  });

  it('refuses a trim that would take the whole run', () => {
    const run = lay(3, 9, A, B);
    const whole = runLength(run.start, run.segments);
    expect(() => trimRun(run.start, run.segments, whole * 0.6, whole * 0.6)).toThrow(/takes the whole/);
  });
});

describe('fairChain', () => {
  const first = lay(3, 9, A, B);
  const second = lay(14, 20, B, C);

  it('leaves the lays alone when nothing is trimmed', () => {
    const chain = fairChain([first, second], 0);
    expect(chain.segments).toHaveLength(first.segments.length + second.segments.length);
    expect(chain.fillets[0]!.turnDeg).toBeNull();
    expect(chain.fillets[0]!.why).toBeNull();
  });

  it('fairs the corner out and moves neither end of the chain', () => {
    const raw = cornerDeg(first, second);
    // A corner worth curing, or the test is proving nothing.
    expect(raw).toBeGreaterThan(3);

    const chain = fairChain([first, second], 0.4);
    const fillet = chain.fillets[0]!;
    expect(fillet.why).toBeNull();
    expect(fillet.cornerDeg).toBeCloseTo(raw, 6);
    expect(fillet.trimmed).toBeCloseTo(0.4, 6);

    expect(dist(chain.start, A)).toBeLessThan(1e-9);
    expect(dist(endOf(chain), C)).toBeLessThan(1e-9);

    // Walk the faired chain and take the worst corner anywhere along it. The clothoid is
    // pinned by the two tangents, so both of its own joins should be straight through.
    let worst = 0;
    let from = chain.start;
    for (let i = 0; i < chain.segments.length - 1; i++) {
      const one: Path = { start: from, segments: [chain.segments[i]!] };
      const two: Path = { start: chain.segments[i]!.to, segments: [chain.segments[i + 1]!] };
      worst = Math.max(worst, cornerDeg(one, two));
      from = chain.segments[i]!.to;
    }
    expect(worst).toBeLessThan(0.5);
  });

  it('leaves a join alone where the two lays already carry on into each other', () => {
    // Two consecutive stretches of the one shaper, laid where the shaper itself would put them:
    // there is no corner, so nothing is swapped for a clothoid.
    const whole = lay(3, 15, A, C);
    const cut = Math.floor(whole.segments.length / 2);
    const chain = fairChain(
      [
        { start: whole.start, segments: whole.segments.slice(0, cut) },
        { start: whole.segments[cut - 1]!.to, segments: whole.segments.slice(cut) },
      ],
      0.4,
    );
    expect(chain.fillets[0]!.cornerDeg).toBeLessThan(0.1);
    expect(chain.fillets[0]!.blend).toBeNull();
    expect(chain.fillets[0]!.why).toBe('the lays already carry on into each other');
  });

  it('caps a trim at a share of the shorter lay rather than eating it', () => {
    const shorter = Math.min(dist(A, B), dist(B, C));
    const chain = fairChain([first, second], 8);
    expect(chain.fillets[0]!.trimmed).toBeCloseTo(0.4 * shorter, 6);
    expect(chain.fillets[0]!.why).toBeNull();
    expect(dist(endOf(chain), C)).toBeLessThan(1e-9);
  });

  it('will not bridge a gap between two lays', () => {
    expect(() => fairChain([first, lay(14, 20, { x: 6, y: 3 }, C)], 0.4)).toThrow(/does not start where/);
  });
});

describe('a lay walked the other way', () => {
  it('draws the same run, which is what growing a chain backwards relies on', () => {
    const forward = lay(3, 9, A, B);
    const backward = lay(9, 3, B, A);
    // Same shaper, same two points, same face — the same similarity, so the same curve with
    // its ends swapped. Sampled at the cubic boundaries, which both share.
    expect(backward.segments).toHaveLength(forward.segments.length);
    const fwd = [forward.start, ...forward.segments.map((s) => s.to)];
    const bwd = [backward.start, ...backward.segments.map((s) => s.to)].reverse();
    for (let i = 0; i < fwd.length; i++) expect(dist(fwd[i]!, bwd[i]!), `point ${i}`).toBeLessThan(1e-9);
  });
});
