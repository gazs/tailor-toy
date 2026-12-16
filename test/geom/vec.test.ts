import { describe, expect, it } from 'vitest';
import {
  add,
  cross,
  dist,
  dot,
  len,
  lenSq,
  lerp,
  nearlyEqual,
  normalize,
  rotate,
  scale,
  sub,
} from '../../src/geom/vec';

describe('vec arithmetic', () => {
  it('does the obvious things without mutating its inputs', () => {
    const a = { x: 1, y: 2 };
    const b = { x: 3, y: -4 };
    expect(add(a, b)).toEqual({ x: 4, y: -2 });
    expect(sub(a, b)).toEqual({ x: -2, y: 6 });
    expect(scale(a, 3)).toEqual({ x: 3, y: 6 });
    expect(dot(a, b)).toBe(1 * 3 + 2 * -4);
    expect(cross(a, b)).toBe(1 * -4 - 2 * 3);
    expect(lenSq(b)).toBe(25);
    expect(len(b)).toBe(5);
    expect(dist({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
    expect(lerp(a, b, 0.5)).toEqual({ x: 2, y: -1 });
    // inputs untouched
    expect(a).toEqual({ x: 1, y: 2 });
    expect(b).toEqual({ x: 3, y: -4 });
  });

  it('normalizes, and returns zero for a zero-length vector rather than NaN', () => {
    const u = normalize({ x: 0, y: -7 });
    expect(u).toEqual({ x: 0, y: -1 });
    expect(normalize({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
  });
});

describe('vec rotation', () => {
  it('rotates +x toward +y for a positive angle (y-down frame)', () => {
    const r = rotate({ x: 1, y: 0 }, Math.PI / 2);
    expect(r.x).toBeCloseTo(0, 12);
    expect(r.y).toBeCloseTo(1, 12);
  });
});

describe('nearlyEqual', () => {
  it('uses a radial tolerance and defaults to EPS', () => {
    expect(nearlyEqual({ x: 1, y: 1 }, { x: 1, y: 1 })).toBe(true);
    expect(nearlyEqual({ x: 1, y: 1 }, { x: 1 + 1e-12, y: 1 })).toBe(true);
    expect(nearlyEqual({ x: 1, y: 1 }, { x: 1.001, y: 1 })).toBe(false);
    expect(nearlyEqual({ x: 1, y: 1 }, { x: 1.001, y: 1 }, 0.01)).toBe(true);
  });
});
