import { describe, expect, it } from 'vitest';
import { closestOnPath, closestOnSegment, segmentIntersect } from '../../src/geom/intersect';
import { fromPoints } from '../../src/geom/path';
import type { Path } from '../../src/geom/types';

const square = () =>
  fromPoints([
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ]);

describe('closestOnSegment', () => {
  const a = { x: 0, y: 0 };
  const b = { x: 10, y: 0 };

  it('projects a point onto the interior', () => {
    const r = closestOnSegment(a, b, { x: 3, y: 4 });
    expect(r.t).toBeCloseTo(0.3, 12);
    expect(r.point).toEqual({ x: 3, y: 0 });
    expect(r.dist).toBeCloseTo(4, 12);
  });

  it('clamps past either end', () => {
    expect(closestOnSegment(a, b, { x: -5, y: 0 }).t).toBe(0);
    expect(closestOnSegment(a, b, { x: 50, y: 0 }).t).toBe(1);
    expect(closestOnSegment(a, b, { x: 50, y: 0 }).point).toEqual(b);
  });

  it('survives a zero-length segment', () => {
    const r = closestOnSegment(a, a, { x: 3, y: 4 });
    expect(r.t).toBe(0);
    expect(r.point).toEqual(a);
    expect(r.dist).toBe(5);
  });
});

describe('closestOnPath', () => {
  it('finds the nearest edge and reports it as a PathLocation', () => {
    const r = closestOnPath(square(), { x: 5, y: -3 });
    expect(r.loc.segIndex).toBe(0);
    expect(r.loc.t).toBeCloseTo(0.5, 12);
    expect(r.point).toEqual({ x: 5, y: 0 });
    expect(r.dist).toBeCloseTo(3, 12);
  });

  it('can land on the closing edge — the whole point of the explicit-closure rule', () => {
    const r = closestOnPath(square(), { x: -1, y: 5 });
    expect(r.loc.segIndex).toBe(3);
    expect(r.loc.t).toBeCloseTo(0.5, 12);
    expect(r.point).toEqual({ x: 0, y: 5 });
    expect(r.dist).toBeCloseTo(1, 12);
  });

  it('works on a path that arrived without an explicit closing segment', () => {
    const implicit: Path = {
      start: { x: 0, y: 0 },
      segments: [
        { kind: 'line', to: { x: 10, y: 0 } },
        { kind: 'line', to: { x: 10, y: 10 } },
        { kind: 'line', to: { x: 0, y: 10 } },
      ],
    };
    const r = closestOnPath(implicit, { x: -1, y: 5 });
    expect(r.loc.segIndex).toBe(3);
    expect(r.point).toEqual({ x: 0, y: 5 });
  });

  it('returns a point from inside the shape too (nearest boundary point)', () => {
    const r = closestOnPath(square(), { x: 9, y: 5 });
    expect(r.dist).toBeCloseTo(1, 12);
    expect(r.point).toEqual({ x: 10, y: 5 });
  });

  it('does NOT snap to vertices — snapping is the view layer’s job', () => {
    // 0.001 mm from the corner: a world-unit snap would round t to 1, and the
    // hit-test in M3 is where that decision belongs.
    const r = closestOnPath(square(), { x: 9.999, y: -0.5 });
    expect(r.loc.segIndex).toBe(0);
    expect(r.loc.t).toBeCloseTo(0.9999, 9);
    expect(r.loc.t).not.toBe(1);
  });

  it('finds the true closest point on a cubic, not the closest point on its chord', () => {
    // An arch bulging up to y=3 at its midpoint; the chord runs flat along y=0.
    const curvy: Path = {
      start: { x: 0, y: 0 },
      segments: [
        { kind: 'cubic', c1: { x: 0, y: 4 }, c2: { x: 4, y: 4 }, to: { x: 4, y: 0 } },
        { kind: 'line', to: { x: 0, y: 0 } },
      ],
    };

    // Directly above the apex. Chording the curve would report ~5 (the
    // distance to the flat closing edge); the real answer is the gap to the arch.
    const r = closestOnPath(curvy, { x: 2, y: 5 });
    expect(r.loc.segIndex).toBe(0);
    expect(r.dist).toBeCloseTo(2, 6);
    expect(r.point.x).toBeCloseTo(2, 6);
    expect(r.point.y).toBeCloseTo(3, 6);
  });

});

describe('segmentIntersect', () => {
  it('finds a proper crossing', () => {
    const p = segmentIntersect({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 });
    expect(p).not.toBeNull();
    expect(p!.x).toBeCloseTo(5, 12);
    expect(p!.y).toBeCloseTo(5, 12);
  });

  it('returns null when the lines meet outside either segment', () => {
    // The infinite lines cross at (5,5) but the second segment stops short.
    expect(segmentIntersect({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 2, y: 8 })).toBeNull();
    // ... and here the first segment is the one that stops short.
    expect(segmentIntersect({ x: 0, y: 0 }, { x: 4, y: 4 }, { x: 8, y: 10 }, { x: 10, y: 8 })).toBeNull();
    expect(segmentIntersect({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 5, y: 6 }, { x: 6, y: 5 })).toBeNull();
  });

  it('returns null for parallel and collinear segments', () => {
    expect(segmentIntersect({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 1 }, { x: 10, y: 1 })).toBeNull();
    expect(segmentIntersect({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 2, y: 0 }, { x: 8, y: 0 })).toBeNull();
  });

  it('uses a relative parallel tolerance, so long near-parallel segments still count as parallel', () => {
    // Two 1000 mm segments a picoradian apart: the raw cross product is 1e-6,
    // a thousand times EPS, so an absolute test would call this a crossing.
    const eps = 1e-12;
    expect(
      segmentIntersect({ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 0, y: -1 }, { x: 1000, y: -1 + 1000 * eps }),
    ).toBeNull();
  });

  it('counts endpoint contact', () => {
    const p = segmentIntersect({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 });
    expect(p).not.toBeNull();
    expect(p!.x).toBeCloseTo(10, 12);
    expect(p!.y).toBeCloseTo(0, 12);
  });
});
