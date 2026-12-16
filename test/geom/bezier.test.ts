import { describe, expect, it } from 'vitest';
import {
  closestOnCubic,
  cubicDerivative,
  evalCubic,
  flattenCubic,
  splitCubic,
  tangentAt,
} from '../../src/geom/bezier';
import { fitThrough } from '../../src/geom/fit';
import { pointAt, pointInPath, signedArea } from '../../src/geom/path';
import type { Cubic } from '../../src/geom/bezier';
import type { Point } from '../../src/geom/types';

/** An arch from (0,0) to (4,0) bulging to y=3 at t=0.5. */
const ARCH: Cubic = {
  p0: { x: 0, y: 0 },
  c1: { x: 0, y: 4 },
  c2: { x: 4, y: 4 },
  p3: { x: 4, y: 0 },
};

/** An S with a genuine inflection, useful for multi-minimum cases. */
const ESS: Cubic = {
  p0: { x: 0, y: 0 },
  c1: { x: 6, y: 2 },
  c2: { x: -2, y: 6 },
  p3: { x: 4, y: 8 },
};

const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

describe('evalCubic', () => {
  it('interpolates its endpoints exactly', () => {
    expect(evalCubic(ARCH, 0)).toEqual({ x: 0, y: 0 });
    expect(evalCubic(ARCH, 1)).toEqual({ x: 4, y: 0 });
  });

  it('reaches the expected midpoint', () => {
    // At t=0.5 the Bernstein weights are 1/8, 3/8, 3/8, 1/8.
    const m = evalCubic(ARCH, 0.5);
    expect(m.x).toBeCloseTo(2, 12);
    expect(m.y).toBeCloseTo(3, 12);
  });
});

describe('splitCubic', () => {
  it('reproduces the original curve exactly on both halves', () => {
    for (const at of [0.1, 0.375, 0.5, 0.9]) {
      const [left, right] = splitCubic(ESS, at);
      for (let i = 0; i <= 20; i++) {
        const s = i / 20;
        const l = evalCubic(left, s);
        const lRef = evalCubic(ESS, s * at);
        expect(l.x).toBeCloseTo(lRef.x, 12);
        expect(l.y).toBeCloseTo(lRef.y, 12);

        const r = evalCubic(right, s);
        const rRef = evalCubic(ESS, at + s * (1 - at));
        expect(r.x).toBeCloseTo(rRef.x, 12);
        expect(r.y).toBeCloseTo(rRef.y, 12);
      }
    }
  });

  it('joins at the split point', () => {
    const [left, right] = splitCubic(ESS, 0.4);
    expect(left.p3).toEqual(right.p0);
    expect(left.p0).toEqual(ESS.p0);
    expect(right.p3).toEqual(ESS.p3);
  });
});

describe('flattenCubic', () => {
  it('ends exactly on p3 and never emits p0', () => {
    const pts = flattenCubic(ARCH, 0.01);
    expect(pts[pts.length - 1]).toEqual(ARCH.p3);
    expect(pts[0]).not.toEqual(ARCH.p0);
  });

  it('stays within tolerance of the true curve', () => {
    for (const tol of [0.1, 0.01, 0.001]) {
      const pts = [ARCH.p0, ...flattenCubic(ARCH, tol)];
      // Sample the curve densely; every sample must sit near some chord.
      for (let i = 0; i <= 500; i++) {
        const q = evalCubic(ARCH, i / 500);
        let best = Infinity;
        for (let k = 1; k < pts.length; k++) {
          best = Math.min(best, distToSegment(q, pts[k - 1]!, pts[k]!));
        }
        expect(best).toBeLessThanOrEqual(tol * 1.5);
      }
    }
  });

  it('spends points where the curve bends, not uniformly', () => {
    expect(flattenCubic(ARCH, 0.001).length).toBeGreaterThan(flattenCubic(ARCH, 0.1).length);
    // A straight "curve" needs almost nothing.
    const straight: Cubic = {
      p0: { x: 0, y: 0 },
      c1: { x: 1, y: 0 },
      c2: { x: 2, y: 0 },
      p3: { x: 3, y: 0 },
    };
    expect(flattenCubic(straight, 0.001)).toHaveLength(1);
  });

  it('terminates on a degenerate curve where every point coincides', () => {
    const degenerate: Cubic = {
      p0: { x: 1, y: 1 },
      c1: { x: 1, y: 1 },
      c2: { x: 1, y: 1 },
      p3: { x: 1, y: 1 },
    };
    expect(flattenCubic(degenerate, 0.001)).toEqual([{ x: 1, y: 1 }]);
  });
});

describe('closestOnCubic', () => {
  it('finds the apex from directly above it', () => {
    const r = closestOnCubic(ARCH, { x: 2, y: 5 });
    expect(r.t).toBeCloseTo(0.5, 6);
    expect(r.dist).toBeCloseTo(2, 6);
  });

  it('matches brute-force sampling, including on a curve that doubles back', () => {
    for (const c of [ARCH, ESS]) {
      for (const probe of [
        { x: 2, y: 2 },
        { x: -3, y: 4 },
        { x: 5, y: 1 },
        { x: 1, y: 9 },
        { x: 0, y: 4 },
        { x: 3.5, y: 3.5 },
      ]) {
        let brute = Infinity;
        for (let i = 0; i <= 20000; i++) {
          brute = Math.min(brute, dist(evalCubic(c, i / 20000), probe));
        }
        expect(closestOnCubic(c, probe).dist).toBeCloseTo(brute, 5);
      }
    }
  });

  it('clamps to an endpoint when the point is off the end', () => {
    expect(closestOnCubic(ARCH, { x: -10, y: 0 }).t).toBeCloseTo(0, 4);
    expect(closestOnCubic(ARCH, { x: 14, y: 0 }).t).toBeCloseTo(1, 4);
  });
});

describe('tangents', () => {
  it('the derivative is horizontal at the apex of a symmetric arch', () => {
    const d = cubicDerivative(ARCH, 0.5);
    expect(d.y).toBeCloseTo(0, 12);
    expect(d.x).toBeGreaterThan(0);
  });

  it('recovers a direction when the derivative degenerates at an end', () => {
    // c1 sitting on p0 makes the derivative vanish at t=0, but the curve
    // plainly still leaves in a direction.
    const cusped: Cubic = {
      p0: { x: 0, y: 0 },
      c1: { x: 0, y: 0 },
      c2: { x: 2, y: 2 },
      p3: { x: 4, y: 0 },
    };
    expect(Math.hypot(cubicDerivative(cusped, 0).x, cubicDerivative(cusped, 0).y)).toBeCloseTo(0, 12);
    const t = tangentAt(cusped, 0);
    expect(Math.hypot(t.x, t.y)).toBeGreaterThan(0);
  });
});

describe('curves inside a Path', () => {
  it('a circle of four cubics has area pi r^2 and agrees with containment', () => {
    // The standard circle approximation: control arms of 4/3*(sqrt(2)-1)*r.
    const r = 5;
    const k = (4 / 3) * (Math.SQRT2 - 1) * r;
    const circle = {
      start: { x: r, y: 0 },
      segments: [
        { kind: 'cubic' as const, c1: { x: r, y: k }, c2: { x: k, y: r }, to: { x: 0, y: r } },
        { kind: 'cubic' as const, c1: { x: -k, y: r }, c2: { x: -r, y: k }, to: { x: -r, y: 0 } },
        { kind: 'cubic' as const, c1: { x: -r, y: -k }, c2: { x: -k, y: -r }, to: { x: 0, y: -r } },
        { kind: 'cubic' as const, c1: { x: k, y: -r }, c2: { x: r, y: -k }, to: { x: r, y: 0 } },
      ],
    };

    // The four-arc approximation is good to about one part in a thousand.
    expect(Math.abs(signedArea(circle))).toBeCloseTo(Math.PI * r * r, 1);

    expect(pointInPath(circle, { x: 0, y: 0 })).toBe(true);
    expect(pointInPath(circle, { x: 4.9, y: 0 })).toBe(true);
    expect(pointInPath(circle, { x: 5.1, y: 0 })).toBe(false);
    expect(pointInPath(circle, { x: 4, y: 4 })).toBe(false); // outside: 5.66 > 5
    expect(pointInPath(circle, { x: 3, y: 3 })).toBe(true); // inside: 4.24 < 5
  });

  it('pointAt evaluates a cubic segment rather than chording it', () => {
    const curvy = {
      start: ARCH.p0,
      segments: [
        { kind: 'cubic' as const, c1: ARCH.c1, c2: ARCH.c2, to: ARCH.p3 },
        { kind: 'line' as const, to: ARCH.p0 },
      ],
    };
    const mid = pointAt(curvy, { segIndex: 0, t: 0.5 });
    expect(mid.x).toBeCloseTo(2, 12);
    expect(mid.y).toBeCloseTo(3, 12);
  });
});

describe('fitThrough', () => {
  const RUN: Point[] = [
    { x: 0, y: 0 },
    { x: 2, y: 3 },
    { x: 6, y: 4 },
    { x: 9, y: 1 },
  ];

  it('passes exactly through every input point', () => {
    const segs = fitThrough(RUN);
    expect(segs).toHaveLength(RUN.length - 1);

    const path = { start: RUN[0]!, segments: segs };
    for (let i = 0; i < segs.length; i++) {
      const end = pointAt(path, { segIndex: i, t: 1 });
      expect(end.x).toBeCloseTo(RUN[i + 1]!.x, 12);
      expect(end.y).toBeCloseTo(RUN[i + 1]!.y, 12);
    }
    // A drafted point is a measurement, not a suggestion.
    expect(pointAt(path, { segIndex: 0, t: 0 })).toEqual(RUN[0]);
  });

  it('gives one segment per span, so a knot is always a segment boundary', () => {
    // This is what lets the master seat seam be split at the fork without
    // subdividing anything.
    expect(fitThrough(RUN)).toHaveLength(3);
    expect(fitThrough([RUN[0]!, RUN[1]!])).toHaveLength(1);
  });

  it('is smooth at the interior joins', () => {
    const segs = fitThrough(RUN);
    for (let i = 1; i < segs.length; i++) {
      const prev = segs[i - 1]!;
      const next = segs[i]!;
      if (prev.kind !== 'cubic' || next.kind !== 'cubic') continue;
      // Incoming and outgoing tangents at the shared point must be parallel:
      // the joint is where a kink would show on a seam.
      const incoming = { x: prev.to.x - prev.c2.x, y: prev.to.y - prev.c2.y };
      const outgoing = { x: next.c1.x - prev.to.x, y: next.c1.y - prev.to.y };
      const cross = incoming.x * outgoing.y - incoming.y * outgoing.x;
      expect(Math.abs(cross)).toBeLessThan(1e-9);
    }
  });

  it('honours pinned end tangents, which is how two seams are made to meet', () => {
    const segs = fitThrough(RUN, { startTangent: { x: 0, y: 3 } });
    const first = segs[0]!;
    expect(first.kind).toBe('cubic');
    if (first.kind !== 'cubic') return;
    // Leaving straight up: c1 sits directly above p0.
    expect(first.c1.x).toBeCloseTo(0, 12);
    expect(first.c1.y).toBeCloseTo(1, 12);
  });

  it('tension 0 gives a polyline through the same points', () => {
    const segs = fitThrough(RUN, { tension: 0 });
    const path = { start: RUN[0]!, segments: segs };
    // Straight-line control points mean the midpoint of each span is the
    // midpoint of the chord.
    const mid = pointAt(path, { segIndex: 1, t: 0.5 });
    expect(mid.x).toBeCloseTo((RUN[1]!.x + RUN[2]!.x) / 2, 12);
    expect(mid.y).toBeCloseTo((RUN[1]!.y + RUN[2]!.y) / 2, 12);
  });

  it('collapses a zero-length span to a line rather than a cusp', () => {
    const segs = fitThrough([
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 1, y: 1 },
    ]);
    expect(segs[1]!.kind).toBe('line');
  });

  it('rejects a run too short to be a curve', () => {
    expect(() => fitThrough([{ x: 0, y: 0 }])).toThrow();
  });

  it('produces a closed, measurable path when used to build a shape', () => {
    const blob = {
      start: { x: 0, y: 0 },
      segments: [
        ...fitThrough([
          { x: 0, y: 0 },
          { x: 5, y: -3 },
          { x: 10, y: 0 },
        ]),
        ...fitThrough([
          { x: 10, y: 0 },
          { x: 5, y: 3 },
          { x: 0, y: 0 },
        ]),
      ],
    };
    // Roughly a lens shape, symmetric about y=0, so its area is well above
    // zero and containment works.
    expect(Math.abs(signedArea(blob))).toBeGreaterThan(20);
    expect(pointInPath(blob, { x: 5, y: 0 })).toBe(true);
    expect(pointInPath(blob, { x: 5, y: 10 })).toBe(false);
  });
});

/** Perpendicular distance from `p` to segment `a`-`b`, for the flattening check. */
function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-18) return dist(p, a);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return dist(p, { x: a.x + t * dx, y: a.y + t * dy });
}
