import { describe, expect, it } from 'vitest';
import { delaunay, triangulateInside } from '../../src/geom/triangulate';
import type { Point } from '../../src/geom/types';

describe('delaunay', () => {
  /** Euler on a convex hull of h points with n in all: 2n − 2 − h triangles. A 5×5 grid: 32. */
  it('gives 2n − 2 − h triangles over a grid, all counter-clockwise', () => {
    const pts: Point[] = [];
    for (let i = 0; i < 5; i += 1) for (let j = 0; j < 5; j += 1) pts.push({ x: i + 1e-3 * j * j, y: j + 1e-3 * i * i });
    const tris = delaunay(pts);
    expect(tris).toHaveLength(2 * 25 - 2 - 16);
    for (const [a, b, c] of tris) {
      const A = pts[a]!;
      const B = pts[b]!;
      const C = pts[c]!;
      expect((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x)).toBeGreaterThan(0);
    }
  });
});

describe('triangulateInside', () => {
  /** An L: the notch's corner must not be bridged. Area 3, so the triangles sum to 3. */
  it('keeps an L-shape to its outline, every outline edge kept', () => {
    const outline: Point[] = [
      { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 2 }, { x: 0, y: 2 },
    ];
    const interior: Point[] = [{ x: 0.5, y: 0.5 }, { x: 1.5, y: 0.5 }, { x: 0.5, y: 1.5 }];
    const { triangles, missingOutlineEdges } = triangulateInside(outline, interior);
    const all = [...outline, ...interior];
    const area = triangles.reduce((sum, [a, b, c]) => {
      const A = all[a]!;
      const B = all[b]!;
      const C = all[c]!;
      return sum + ((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x)) / 2;
    }, 0);
    expect(area).toBeCloseTo(3, 9);
    expect(missingOutlineEdges).toBe(0);
  });
});
