import { describe, expect, it } from 'vitest';
import { curvatureCombRuns, worstCurvatureJump } from '../../src/geom/comb';
import { fromPoints } from '../../src/geom/path';
import { shapeBetween } from '../../src/geom/shaper';
import type { CombOptions } from '../../src/geom/comb';
import type { Path, Point } from '../../src/geom/types';

/** Every quill of the path, in order, runs flattened together. */
const curvatureComb = (path: Path, opts: CombOptions = {}) => curvatureCombRuns(path, opts).flat();

const A: Point = { x: 0, y: 0 };
const B: Point = { x: 10, y: 0 };

/** A closed ring whose curved part is the shaped run from A to B. */
function ringOf(segments: Path['segments']): Path {
  return { start: A, segments: [...segments, { kind: 'line', to: A }] };
}

const bow = (by: number): Path =>
  ringOf(
    shapeBetween(A, B, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by, toward: { x: 5, y: 20 } },
    ]).segments,
  );

describe('what the comb draws', () => {
  it('leaves straight segments bare, so the gaps are the ruled stretches', () => {
    const square = fromPoints([
      { x: 0, y: 0 },
      { x: 3, y: 0 },
      { x: 3, y: 4 },
      { x: 0, y: 4 },
    ]);
    expect(curvatureComb(square)).toEqual([]);
  });

  it('grows the quills with the curvature', () => {
    const gentle = curvatureComb(bow(0.25));
    const sharp = curvatureComb(bow(1));
    const longest = (qs: ReturnType<typeof curvatureComb>): number =>
      Math.max(...qs.map((q) => Math.hypot(q.tip.x - q.at.x, q.tip.y - q.at.y)));
    expect(longest(sharp)).toBeGreaterThan(longest(gentle) * 2);
  });

  it('leans the quills towards the side the seam bends to', () => {
    // Bowing up, so the centres of curvature — and the quills — are below.
    const quills = curvatureComb(bow(0.5)).filter((q) => q.curvature !== 0);
    expect(quills.length).toBeGreaterThan(5);
    for (const q of quills) expect(q.tip.y).toBeLessThan(q.at.y);
  });

  it('stands its quills on the seam itself', () => {
    // The foot of every quill is a point of the curve, not an offset from it.
    for (const q of curvatureComb(bow(0.5))) {
      expect(q.at.y).toBeGreaterThan(-1e-9);
      expect(q.at.y).toBeLessThan(0.5 + 1e-6);
    }
  });

  it('clips a runaway quill instead of throwing it across the pattern', () => {
    const tight = curvatureComb(bow(2), { maxLength: 1 });
    for (const q of tight) {
      expect(Math.hypot(q.tip.x - q.at.x, q.tip.y - q.at.y)).toBeLessThan(1 + 1e-9);
    }
  });

  it('combs closer when asked, without moving the seam', () => {
    expect(curvatureComb(bow(0.5), { spacing: 0.1 }).length).toBeGreaterThan(
      curvatureComb(bow(0.5), { spacing: 1 }).length,
    );
  });

  it('breaks the comb into runs, so no spine bridges a ruled stretch', () => {
    // Two bows with a straight run between them. Joining their tips would draw
    // a line clear across the gap and read as a fault that is not there.
    const first = shapeBetween(A, B, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 0.5, toward: { x: 5, y: 20 } },
    ]).segments;
    const far: Point = { x: 30, y: 0 };
    const second = shapeBetween(far, { x: 40, y: 0 }, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 0.5, toward: { x: 35, y: 20 } },
    ]).segments;
    const runs = curvatureCombRuns({
      start: A,
      segments: [...first, { kind: 'line', to: far }, ...second],
    });
    expect(runs).toHaveLength(2);
  });

  it('does not count a ruled stretch between two curves as a curvature jump', () => {
    // A break is not a discontinuity. Comparing across one would swamp the
    // real steps with an artefact of where the rule was used.
    const bowUp = shapeBetween(A, B, [
      { kind: 'flat', end: 'start' },
      { kind: 'depth', by: 1, toward: { x: 5, y: 20 } },
    ]).segments;
    const far: Point = { x: 30, y: 0 };
    const bowDown = shapeBetween(far, { x: 40, y: 0 }, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 1, toward: { x: 35, y: -20 } },
    ]).segments;
    const segments: Path['segments'] = [...bowUp, { kind: 'line', to: far }, ...bowDown];
    // Their curvatures have opposite signs, so a naive comparison across the
    // gap would report roughly the sum of the two.
    const runs = curvatureCombRuns({ start: A, segments });
    expect(worstCurvatureJump(runs)).toBeLessThan(0.05);
  });

  it('reaches the closing segment, where a ring meets itself', () => {
    // Two cubics and no explicit close: the closing segment is implied, and a
    // curvature step hiding there is exactly what a comb is for.
    const curved = shapeBetween(A, B, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 0.5, toward: { x: 5, y: 20 } },
    ]).segments;
    const back = shapeBetween(B, A, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 0.5, toward: { x: 5, y: -20 } },
    ]).segments;
    const quills = curvatureComb({ start: A, segments: [...curved, ...back] });
    // Quills appear on both halves, so nothing was skipped.
    expect(quills.some((q) => q.at.y > 0.1)).toBe(true);
    expect(quills.some((q) => q.at.y < -0.1)).toBe(true);
  });
});

describe('worstCurvatureJump', () => {
  it('is small along one fair curve', () => {
    // A single clothoid varies its curvature linearly, so neighbouring quills
    // differ by a sliver.
    expect(worstCurvatureJump(curvatureCombRuns(bow(0.5)))).toBeLessThan(0.02);
  });

  it('finds the step where two curves meet at matching directions only', () => {
    // Tangent-continuous and curvature-discontinuous: the outline shows
    // nothing and the comb shows a step. That is the whole point of the tool.
    const mid: Point = { x: 5, y: 0.5 };
    const up = shapeBetween(A, mid, [
      { kind: 'flat', end: 'start' },
      { kind: 'tangent', end: 'end', dir: { x: 1, y: 0 } },
    ]).segments;
    const down = shapeBetween(mid, B, [
      { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
      { kind: 'depth', by: 0.4, toward: { x: 7.5, y: -10 } },
    ]).segments;
    const jump = worstCurvatureJump(curvatureCombRuns({ start: A, segments: [...up, ...down] }));
    expect(jump).toBeGreaterThan(0.05);
  });

  it('is zero for a comb with nothing in it', () => {
    expect(worstCurvatureJump([])).toBe(0);
  });
});
