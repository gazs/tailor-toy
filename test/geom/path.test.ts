import { describe, expect, it } from 'vitest';
import {
  bbox,
  edges,
  ensureClosed,
  flatten,
  ring,
  fromPoints,
  isExplicitlyClosed,
  pointAt,
  pointInPath,
  reverse,
  segmentStart,
  signedArea,
  toSvgD,
  vertices,
  winding,
} from '../../src/geom/path';
import { closestOnPath } from '../../src/geom/intersect';
import type { Path, Point } from '../../src/geom/types';

const SQUARE_PTS: Point[] = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 10 },
];
const square = () => fromPoints(SQUARE_PTS);

/** A U: the 10x10 square with the slot x in [4,6], y in [4,10] removed. */
const uShape = () =>
  fromPoints([
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 6, y: 10 },
    { x: 6, y: 4 },
    { x: 4, y: 4 },
    { x: 4, y: 10 },
    { x: 0, y: 10 },
  ]);

describe('closure rule', () => {
  it('fromPoints emits an explicit closing segment', () => {
    const p = square();
    expect(p.segments).toHaveLength(4);
    expect(p.segments[3]!.to).toEqual(p.start);
    expect(isExplicitlyClosed(p)).toBe(true);
  });

  it('fromPoints treats a repeated first point as the caller closing it longhand', () => {
    const a = fromPoints(SQUARE_PTS);
    const b = fromPoints([...SQUARE_PTS, { x: 0, y: 0 }]);
    expect(b.segments).toHaveLength(a.segments.length);
    expect(vertices(b)).toEqual(vertices(a));
  });

  it('rejects degenerate input', () => {
    expect(() => fromPoints([])).toThrow();
    expect(() => fromPoints([{ x: 1, y: 1 }])).toThrow();
  });

  it('ensureClosed canonicalises an implicitly-closed path and is a no-op otherwise', () => {
    const implicit: Path = {
      start: { x: 0, y: 0 },
      segments: [
        { kind: 'line', to: { x: 10, y: 0 } },
        { kind: 'line', to: { x: 10, y: 10 } },
      ],
    };
    expect(isExplicitlyClosed(implicit)).toBe(false);
    const closed = ensureClosed(implicit);
    expect(closed.segments).toHaveLength(3);
    expect(closed.segments[2]!.to).toEqual(implicit.start);
    const already = square();
    expect(ensureClosed(already)).toBe(already);
  });

  it('measures an implicitly-closed path identically to the explicit one', () => {
    const implicit: Path = {
      start: SQUARE_PTS[0]!,
      segments: SQUARE_PTS.slice(1).map((to) => ({ kind: 'line', to })),
    };
    expect(signedArea(implicit)).toBe(signedArea(square()));
    expect(vertices(implicit)).toEqual(vertices(square()));
    expect(edges(implicit)).toEqual(edges(square()));
  });
});

describe('vertices / segmentStart / edges', () => {
  it('vertices has no duplicate closing vertex', () => {
    expect(vertices(square())).toEqual(SQUARE_PTS);
  });

  it('segmentStart walks the ring', () => {
    const p = square();
    expect(segmentStart(p, 0)).toEqual({ x: 0, y: 0 });
    expect(segmentStart(p, 1)).toEqual({ x: 10, y: 0 });
    expect(segmentStart(p, 3)).toEqual({ x: 0, y: 10 });
    expect(() => segmentStart(p, 4)).toThrow(RangeError);
    expect(() => segmentStart(p, -1)).toThrow(RangeError);
  });

  it('edges covers the whole ring, closing edge included, and segIndex === position', () => {
    const es = edges(square());
    expect(es).toHaveLength(4);
    es.forEach((e, i) => expect(e.segIndex).toBe(i));
    // The closing edge is a first-class member, so it is addressable.
    expect(es[3]).toEqual({ a: { x: 0, y: 10 }, b: { x: 0, y: 0 }, segIndex: 3 });
  });

  it('treats a cubic as one anchor but many flattened edges', () => {
    const curvy: Path = {
      start: { x: 0, y: 0 },
      segments: [
        { kind: 'cubic', c1: { x: 1, y: 0 }, c2: { x: 2, y: 1 }, to: { x: 3, y: 1 } },
        { kind: 'line', to: { x: 0, y: 0 } },
      ],
    };

    // Anchors are what a user can grab: the curve contributes its endpoint
    // only, never its control points.
    expect(vertices(curvy)).toEqual([
      { x: 0, y: 0 },
      { x: 3, y: 1 },
    ]);

    // Edges are the flattened chords, so the curve becomes several, all
    // tagged with the one segment they came from.
    const es = edges(curvy);
    expect(es.filter((e) => e.segIndex === 0).length).toBeGreaterThan(1);
    expect(es.filter((e) => e.segIndex === 1)).toHaveLength(1);
    // They still form a closed chain, in order.
    for (let i = 1; i < es.length; i++) expect(es[i]!.a).toEqual(es[i - 1]!.b);
    expect(es[es.length - 1]!.b).toEqual(es[0]!.a);
  });

  it('flattens a cubic to within tolerance and drops the closing vertex', () => {
    const curvy: Path = {
      start: { x: 0, y: 0 },
      segments: [
        { kind: 'cubic', c1: { x: 0, y: 4 }, c2: { x: 4, y: 4 }, to: { x: 4, y: 0 } },
        { kind: 'line', to: { x: 0, y: 0 } },
      ],
    };
    const pts = flatten(curvy, 0.001);
    expect(pts[0]).toEqual({ x: 0, y: 0 });
    expect(pts[pts.length - 1]).toEqual({ x: 4, y: 0 });

    // Every flattened point lies on the true curve to within the tolerance.
    for (const p of pts) {
      expect(closestOnPath(curvy, p).dist).toBeLessThan(0.001);
    }
    // A coarser tolerance costs fewer points; the cost is a real trade.
    expect(flatten(curvy, 0.1).length).toBeLessThan(pts.length);
  });

  it('closes the ring for anything drawing it, which flatten does not', () => {
    // The dropped closing vertex is right for measuring and wrong for drawing: handed
    // straight to a polyline it loses the last edge of the piece, every piece, silently.
    // Two pages did that — the topside's 12–6 went missing on MTOC's plain top.
    const p = square();
    const drawn = ring(p);
    expect(drawn[0]).toEqual(drawn[drawn.length - 1]);
    expect(drawn).toHaveLength(flatten(p).length + 1);
    // …and every edge of the square is now walked, the closing one included.
    const edges = drawn.slice(1).map((q, i) => Math.hypot(q.x - drawn[i]!.x, q.y - drawn[i]!.y));
    expect(edges).toHaveLength(4);
    for (const e of edges) expect(e).toBeGreaterThan(0);
  });
});

describe('pointAt', () => {
  it('interpolates along a segment', () => {
    const p = square();
    expect(pointAt(p, { segIndex: 0, t: 0 })).toEqual({ x: 0, y: 0 });
    expect(pointAt(p, { segIndex: 0, t: 0.5 })).toEqual({ x: 5, y: 0 });
    expect(pointAt(p, { segIndex: 1, t: 1 })).toEqual({ x: 10, y: 10 });
    // the closing edge is reachable
    expect(pointAt(p, { segIndex: 3, t: 0.5 })).toEqual({ x: 0, y: 5 });
  });

  it('clamps t rather than extrapolating off the end of a segment', () => {
    const p = square();
    expect(pointAt(p, { segIndex: 0, t: 1 + 1e-15 })).toEqual({ x: 10, y: 0 });
    expect(pointAt(p, { segIndex: 0, t: -0.5 })).toEqual({ x: 0, y: 0 });
  });

  it('rejects an out-of-range segment index', () => {
    expect(() => pointAt(square(), { segIndex: 9, t: 0 })).toThrow(RangeError);
  });
});

describe('bbox / signedArea / winding', () => {
  it('bounds the shape', () => {
    expect(bbox(uShape())).toEqual({ min: { x: 0, y: 0 }, max: { x: 10, y: 10 } });
  });

  it('computes area, positive for a clockwise-on-screen ring (y down)', () => {
    expect(signedArea(square())).toBe(100);
    expect(winding(square())).toBe('cw');
  });

  it('reports the opposite winding for the opposite traversal', () => {
    const ccw = fromPoints([...SQUARE_PTS].reverse());
    expect(signedArea(ccw)).toBe(-100);
    expect(winding(ccw)).toBe('ccw');
  });

  it('handles a concave shape', () => {
    // 10x10 square minus a 2x6 slot
    expect(Math.abs(signedArea(uShape()))).toBeCloseTo(100 - 12, 10);
  });
});

describe('reverse', () => {
  it('preserves bbox and negates signedArea', () => {
    const p = uShape();
    const r = reverse(p);
    expect(bbox(r)).toEqual(bbox(p));
    expect(signedArea(r)).toBeCloseTo(-signedArea(p), 10);
    expect(winding(r)).not.toBe(winding(p));
  });

  it('visits the same vertices in the opposite order and stays closed', () => {
    const p = square();
    const r = reverse(p);
    expect(isExplicitlyClosed(r)).toBe(true);
    // start is preserved; the rest of the ring runs backwards
    expect(vertices(r)).toEqual([SQUARE_PTS[0], SQUARE_PTS[3], SQUARE_PTS[2], SQUARE_PTS[1]]);
  });

  it('is an involution', () => {
    const p = uShape();
    expect(vertices(reverse(reverse(p)))).toEqual(vertices(p));
  });

  it('does not mutate its input', () => {
    const p = square();
    reverse(p);
    expect(vertices(p)).toEqual(SQUARE_PTS);
  });
});

describe('pointInPath', () => {
  it('works on a convex shape', () => {
    const p = square();
    expect(pointInPath(p, { x: 5, y: 5 })).toBe(true);
    expect(pointInPath(p, { x: -1, y: 5 })).toBe(false);
    expect(pointInPath(p, { x: 11, y: 5 })).toBe(false);
    expect(pointInPath(p, { x: 5, y: -1 })).toBe(false);
    expect(pointInPath(p, { x: 5, y: 11 })).toBe(false);
  });

  it('works on a concave shape: the notch is outside', () => {
    const p = uShape();
    expect(pointInPath(p, { x: 5, y: 8 })).toBe(false); // in the slot
    expect(pointInPath(p, { x: 5, y: 2 })).toBe(true); // below the slot
    expect(pointInPath(p, { x: 2, y: 5 })).toBe(true); // left leg
    expect(pointInPath(p, { x: 8, y: 5 })).toBe(true); // right leg
    expect(pointInPath(p, { x: 5, y: 3.9 })).toBe(true);
    expect(pointInPath(p, { x: 5, y: 4.1 })).toBe(false);
  });

  it('is unaffected by winding direction', () => {
    const p = uShape();
    const r = reverse(p);
    for (const q of [
      { x: 5, y: 8 },
      { x: 2, y: 5 },
      { x: 8, y: 5 },
      { x: 20, y: 20 },
    ]) {
      expect(pointInPath(r, q)).toBe(pointInPath(p, q));
    }
  });

  it('counts a ray that passes exactly through vertices once (half-open edge rule)', () => {
    // y = 4 is exactly the height of the two inner corners of the U, so the
    // +x ray from (2, 4) grazes both. Without the half-open rule this either
    // double-counts or misses them and reports the wrong side.
    expect(pointInPath(uShape(), { x: 2, y: 4 })).toBe(true);
    expect(pointInPath(uShape(), { x: 8, y: 4 })).toBe(true);
    expect(pointInPath(uShape(), { x: 12, y: 4 })).toBe(false);
  });
});

describe('toSvgD', () => {
  it('emits M/L and ends with Z, without a redundant closing L', () => {
    expect(toSvgD(square())).toBe('M 0 0 L 10 0 L 10 10 L 0 10 Z');
  });

  it('emits C for cubics', () => {
    const curvy: Path = {
      start: { x: 0, y: 0 },
      segments: [
        { kind: 'cubic', c1: { x: 1, y: 0 }, c2: { x: 2, y: 1 }, to: { x: 3, y: 1 } },
        { kind: 'line', to: { x: 0, y: 0 } },
      ],
    };
    expect(toSvgD(curvy)).toBe('M 0 0 C 1 0 2 1 3 1 Z');
  });
});
