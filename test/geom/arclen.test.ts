import { describe, expect, it } from 'vitest';
import {
  cubicLength,
  cubicLengthTo,
  cubicPointAtLength,
  cubicTAtLength,
  splitCubicAtLength,
} from '../../src/geom/arclen';
import { evalCubic, splitCubic } from '../../src/geom/bezier';
import type { Cubic } from '../../src/geom/bezier';

/** A cubic whose control points are collinear and evenly spaced: a straight 3in run. */
const STRAIGHT: Cubic = {
  p0: { x: 0, y: 0 },
  c1: { x: 1, y: 0 },
  c2: { x: 2, y: 0 },
  p3: { x: 3, y: 0 },
};

/** The standard quarter-circle approximation, radius 5. */
const R = 5;
const K = (4 / 3) * (Math.SQRT2 - 1) * R;
const QUARTER: Cubic = {
  p0: { x: R, y: 0 },
  c1: { x: R, y: K },
  c2: { x: K, y: R },
  p3: { x: 0, y: R },
};

/** An S with an inflection — speed varies a lot along it. */
const ESS: Cubic = {
  p0: { x: 0, y: 0 },
  c1: { x: 6, y: 2 },
  c2: { x: -2, y: 6 },
  p3: { x: 4, y: 8 },
};

/** Control points bunched near the start, so speed varies strongly along it. */
const LOPSIDED: Cubic = {
  p0: { x: 0, y: 0 },
  c1: { x: 0.2, y: 0.1 },
  c2: { x: 0.5, y: 0.3 },
  p3: { x: 10, y: 2 },
};

/** Brute-force reference: dense chord sum. Slow, independent, good enough as truth. */
function bruteLength(c: Cubic, n = 200000): number {
  let total = 0;
  let prev = evalCubic(c, 0);
  for (let i = 1; i <= n; i++) {
    const p = evalCubic(c, i / n);
    total += Math.hypot(p.x - prev.x, p.y - prev.y);
    prev = p;
  }
  return total;
}

describe('cubicLength', () => {
  it('gives the chord exactly for a straight cubic', () => {
    expect(cubicLength(STRAIGHT)).toBeCloseTo(3, 12);
  });

  it('matches the known length of the quarter-circle approximation', () => {
    // The four-cubic circle is good to about one part in a thousand, and the
    // cubic runs very slightly LONG. Pinning the figure catches both the
    // quadrature and the constant; the residual is the approximation, not us.
    const truth = (Math.PI * R) / 2;
    expect(cubicLength(QUARTER)).toBeCloseTo(truth, 2);
    expect(cubicLength(QUARTER)).toBeGreaterThan(truth);
    expect(cubicLength(QUARTER) - truth).toBeLessThan(2e-3);
  });

  it('agrees with a dense chord sum on a curve whose speed varies', () => {
    expect(cubicLength(ESS)).toBeCloseTo(bruteLength(ESS), 5);
  });

  it('is additive under an exact split', () => {
    for (const at of [0.1, 0.375, 0.5, 0.9]) {
      const [l, r] = splitCubic(ESS, at);
      expect(cubicLength(l) + cubicLength(r)).toBeCloseTo(cubicLength(ESS), 6);
    }
  });

  it('converges — a hundredfold finer tolerance moves the answer by less than the tolerance', () => {
    const coarse = cubicLength(ESS, 1e-4);
    const fine = cubicLength(ESS, 1e-6);
    expect(Math.abs(coarse - fine)).toBeLessThan(1e-4);
  });
});

describe('cubicLengthTo', () => {
  it('runs from zero', () => {
    expect(cubicLengthTo(ESS, 0)).toBe(0);
  });

  it('increases monotonically', () => {
    let prev = 0;
    for (let i = 1; i <= 40; i++) {
      const s = cubicLengthTo(ESS, i / 40);
      expect(s).toBeGreaterThan(prev);
      prev = s;
    }
  });

  it('clamps rather than extrapolating past the ends', () => {
    expect(cubicLengthTo(ESS, -1)).toBe(0);
    expect(cubicLengthTo(ESS, 2)).toBeCloseTo(cubicLength(ESS), 10);
  });
});

describe('cubicTAtLength', () => {
  it('inverts cubicLengthTo', () => {
    // The whole point of the module: t and arc length are not proportional, so
    // anything that places fullness "a third of the way along" needs this.
    //
    // 7 places, not more: the solve stops on a LENGTH residual of LENGTH_TOL,
    // so the parameter it returns is good to roughly tol/speed. On a curve
    // this size that is ~1e-7 in t, i.e. a ten-millionth of an inch of
    // position — finer than anything downstream can use.
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      const s = cubicLengthTo(ESS, t);
      expect(cubicTAtLength(ESS, s)).toBeCloseTo(t, 7);
    }
  });

  it('lands the recovered point far closer than a draft is ever marked', () => {
    // The assertion that actually matters: round-tripping through arc length
    // must not move a point by anything a cutter could see.
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      const back = evalCubic(ESS, cubicTAtLength(ESS, cubicLengthTo(ESS, t)));
      const want = evalCubic(ESS, t);
      expect(Math.hypot(back.x - want.x, back.y - want.y)).toBeLessThan(1e-6);
    }
  });

  it('is proportional for a straight cubic, where t and arc length do agree', () => {
    expect(cubicTAtLength(STRAIGHT, 1.5)).toBeCloseTo(0.5, 8);
  });

  it('shows t and arc length are NOT proportional', () => {
    // The reason this module exists. LOPSIDED bunches its control points near
    // the start, so it covers well over half its length in the first half of
    // its parameter — place fullness by `t` and it lands in the wrong place.
    //
    // Note ESS would NOT show this: its control net is antisymmetric about its
    // midpoint, so speed(t) = speed(1-t) and t=0.5 really is the halfway point.
    const half = cubicLength(LOPSIDED) / 2;
    expect(Math.abs(cubicTAtLength(LOPSIDED, half) - 0.5)).toBeGreaterThan(0.05);
  });

  it('clamps outside the curve', () => {
    expect(cubicTAtLength(ESS, -5)).toBe(0);
    expect(cubicTAtLength(ESS, cubicLength(ESS) * 2)).toBe(1);
  });

  it('places a point at a measured distance along the curve', () => {
    const s = 4;
    const p = cubicPointAtLength(ESS, s);
    // p sits at arc length s: dense-sample the curve for the nearest arc length.
    let bestT = 0;
    let bestD = Infinity;
    for (let i = 0; i <= 20000; i++) {
      const q = evalCubic(ESS, i / 20000);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bestD) {
        bestD = d;
        bestT = i / 20000;
      }
    }
    expect(bestD).toBeLessThan(1e-4); // on the curve
    expect(cubicLengthTo(ESS, bestT)).toBeCloseTo(s, 3); // at the right distance
  });
});

describe('splitCubicAtLength', () => {
  it('cuts a curve at a distance rather than a parameter', () => {
    // "Use the first 3½in of this template" is an arc-length statement.
    const total = cubicLength(ESS);
    const [left, right] = splitCubicAtLength(ESS, total / 3);
    expect(cubicLength(left)).toBeCloseTo(total / 3, 5);
    expect(cubicLength(left) + cubicLength(right)).toBeCloseTo(total, 5);
  });
});
