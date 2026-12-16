import { describe, expect, it } from 'vitest';
import {
  buildRun,
  deviationFromChord,
  endTangent,
  startTangent,
  tangentArrivingAt,
} from '../../src/draft/seams';
import { draftNormalTrousers, type NormalTrouserPointId } from '../../src/draft/cpg/normalTrousers';
import { EXAMPLE_MEASURES } from '../../src/draft/measures';
import type { Stretch } from '../../src/draft/seams';
import type { Point } from '../../src/geom/types';

const { points: p } = draftNormalTrousers(EXAMPLE_MEASURES);

/** Angle between two directions, in degrees, ignoring magnitude. */
function angleBetween(a: Point, b: Point): number {
  const dot = a.x * b.x + a.y * b.y;
  const cross = a.x * b.y - a.y * b.x;
  return (Math.abs(Math.atan2(cross, dot)) * 180) / Math.PI;
}

describe('named points are hit exactly', () => {
  // The whole reason a run is built stretch by stretch rather than as one
  // spline: 6 and 5 are quarter-seat plus half an inch. A seam that misses
  // them by a sixteenth is the wrong size.
  it('lands every stretch on its point, to the last decimal', () => {
    const run = buildRun(p, '7', [
      { kind: 'curve', to: '6', shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: 0.1, toward: p['5'] }] },
      // No depth here: once the join at 6 is smooth, the bow over the short
      // 6-5 chord is already decided by the bearing arriving at 6. Asking for
      // a different one is asking for two turns at once. What is still free is
      // how the seam leaves 5, and it leaves flat, into the straight run.
      { kind: 'curve', to: '5', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
      { kind: 'line', to: '13' },
    ]);
    const ends = run.stretches.map((s) => s.segments[s.segments.length - 1]!.to);
    for (const [i, id] of (['6', '5', '13'] as const).entries()) {
      expect(ends[i]!.x).toBeCloseTo(p[id].x, 9);
      expect(ends[i]!.y).toBeCloseTo(p[id].y, 9);
    }
  });
});

describe('joins', () => {
  const bulge = (toward: Point): Stretch<NormalTrouserPointId> => ({
    kind: 'curve',
    to: '5',
    shape: [{ kind: 'smooth', end: 'start' }, { kind: 'depth', by: 0.2, toward }],
  });

  it('corners by default, because some corners are in the book', () => {
    // The one at 7, where the straight top edge meets the side seam.
    const run = buildRun(p, '8', [
      { kind: 'line', to: '7' },
      { kind: 'curve', to: '6', shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: 0.15, toward: p['5'] }] },
    ]);
    const before = endTangent(p['8'], run.stretches[0]!.segments);
    const after = startTangent(p['7'], run.stretches[1]!.segments);
    expect(angleBetween(before, after)).toBeGreaterThan(5);
  });

  it('continues without a corner when asked to be smooth', () => {
    const run = buildRun(p, '7', [
      { kind: 'curve', to: '6', shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: 0.15, toward: p['5'] }] },
      bulge(p['21']),
    ]);
    const before = endTangent(p['7'], run.stretches[0]!.segments);
    const after = startTangent(p['6'], run.stretches[1]!.segments);
    expect(angleBetween(before, after)).toBeLessThan(0.05);
  });

  it('takes the smooth tangent from the curve, not from the chord', () => {
    // A stretch that used its chord instead would leave a corner of exactly
    // the amount the previous stretch curved — the failure this guards.
    const run = buildRun(p, '7', [
      { kind: 'curve', to: '6', shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: 0.15, toward: p['5'] }] },
      bulge(p['21']),
    ]);
    const chord = { x: p['6'].x - p['7'].x, y: p['6'].y - p['7'].y };
    const real = endTangent(p['7'], run.stretches[0]!.segments);
    // The two genuinely differ here, so the test has teeth.
    expect(angleBetween(chord, real)).toBeGreaterThan(1);
    expect(angleBetween(real, startTangent(p['6'], run.stretches[1]!.segments))).toBeLessThan(0.05);
  });

  it('refuses to be smooth with nothing to be smooth with', () => {
    expect(() =>
      buildRun(p, '7', [bulge(p['21'])]),
    ).toThrow(/nothing precedes it/);
  });

  it('refuses a join it can only fake', () => {
    // Arriving at 6 off a 0.4in bow means leaving 6 at a steep bearing, and a
    // 0.2in depth over the short 6-5 chord implies far less turn than that.
    // No clothoid does both without an inflection, and the solver stops on the
    // boundary a few degrees out — so this must be an error, not a seam.
    expect(() =>
      buildRun(p, '7', [
        { kind: 'curve', to: '6', shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: 0.4, toward: p['5'] }] },
        bulge(p['21']),
      ]),
    ).toThrow(/cannot meet both its constraints/);
  });
});

describe('straight stretches stay straight', () => {
  it('emits a line segment, not a flat curve', () => {
    const run = buildRun(p, '22', [{ kind: 'line', to: '27' }]);
    expect(run.segments).toHaveLength(1);
    expect(run.segments[0]!.kind).toBe('line');
  });
});

describe('splice boundaries', () => {
  it('keeps each stretch separable, so the dart can be cut in at 28', () => {
    const run = buildRun(p, '27', [
      { kind: 'curve', to: '28', shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: 0.3, toward: p['30'] }] },
      { kind: 'curve', to: '25', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
    ]);
    // The two halves of the waist run are addressable separately...
    expect(run.stretches).toHaveLength(2);
    // ... and together they are exactly the whole run, in order.
    expect(run.segments).toEqual([...run.stretches[0]!.segments, ...run.stretches[1]!.segments]);
    // ... meeting at 28 itself.
    const mid = run.stretches[0]!.segments.slice(-1)[0]!.to;
    expect(mid.x).toBeCloseTo(p['28'].x, 9);
    expect(mid.y).toBeCloseTo(p['28'].y, 9);
  });
});

describe('tangentArrivingAt', () => {
  it('reports the direction the inseam is really travelling at the fork', () => {
    // What `seatSeam.ts` needs: assuming the straight chord to 14 is what made
    // the fork disagree with the inseam once the inseam was shaped.
    const run = buildRun(p, '12', [
      { kind: 'line', to: '14' },
      { kind: 'curve', to: '9', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
    ]);
    const atFork = tangentArrivingAt(p, run, '9');
    const chord = { x: p['9'].x - p['14'].x, y: p['9'].y - p['14'].y };
    // Close to the chord — it is a gentle seam — but not identical to it,
    // which is the whole point.
    expect(angleBetween(atFork, chord)).toBeGreaterThan(0.1);
    expect(angleBetween(atFork, chord)).toBeLessThan(10);
  });

  it('says so when the run never reaches the point', () => {
    const run = buildRun(p, '12', [{ kind: 'line', to: '14' }]);
    expect(() => tangentArrivingAt(p, run, '9')).toThrow(/does not reach 9/);
  });
});

describe('deviationFromChord', () => {
  it('is zero for a straight stretch', () => {
    const run = buildRun(p, '22', [{ kind: 'line', to: '27' }]);
    expect(deviationFromChord(p['22'], run.segments)).toBeLessThan(1e-12);
  });

  it('reports the bow a curved stretch was asked for', () => {
    const run = buildRun(p, '6', [
      { kind: 'curve', to: '5', shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: 0.25, toward: p['21'] }] },
    ]);
    expect(deviationFromChord(p['6'], run.segments)).toBeCloseTo(0.25, 2);
  });
});
