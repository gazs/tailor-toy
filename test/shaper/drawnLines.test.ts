import { describe, expect, it } from 'vitest';

import { against } from '../../src/shaper/drawnLines';
import type { Point } from '../../src/geom/types';

/**
 * Scoring a shaper placement against the line the tailor drew.
 *
 * The figure that can flatter, and therefore the one worth holding to a test: a portion
 * covering a tenth of the drawn line, measured over that tenth alone, reads as a perfect
 * match. `counted` against `of` is what stops that being mistaken for one — so it is checked
 * here rather than trusted to be read on the page.
 */

const straight = (x0: number, x1: number, y: number, n = 50): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / n, y }));

describe('against', () => {
  it('is zero where the placement lies on the line', () => {
    const off = against(straight(0, 10, 0), straight(0, 10, 0));
    expect(off).not.toBeNull();
    expect(off!.mean).toBeLessThan(1e-9);
    expect(off!.worst).toBeLessThan(1e-9);
  });

  it('measures the gap, not the distance to the nearest drawn point', () => {
    // A line drawn with FOUR points against a placement half an inch off it. Nearest-vertex
    // would read the diagonal to a corner; point-to-segment reads the half inch.
    const line = straight(0, 12, 0, 3);
    const off = against(line, straight(0, 12, 0.5))!;
    expect(off.mean).toBeCloseTo(0.5, 6);
    expect(off.worst).toBeCloseTo(0.5, 6);
  });

  it('scores only the stretch the portion claims, and says how much that was', () => {
    // The drawn line runs 0 → 10; the placed portion covers 0 → 1 of it, dead on.
    const off = against(straight(0, 10, 0), straight(0, 1, 0))!;
    expect(off.mean).toBeLessThan(1e-9);
    // …and the count is what says so: a tenth of the line, not the whole of it.
    expect(off.of).toBe(200);
    expect(off.counted).toBeLessThan(30);
  });

  it('answers null where the two do not overlap at all', () => {
    expect(against(straight(0, 10, 0), straight(50, 60, 0))).toBeNull();
    expect(against([{ x: 0, y: 0 }], straight(0, 10, 0))).toBeNull();
  });
});
