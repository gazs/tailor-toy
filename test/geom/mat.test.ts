import { describe, expect, it } from 'vitest';
import {
  IDENTITY,
  apply,
  applyToPath,
  determinant,
  fromRotate,
  fromRotateAbout,
  fromScale,
  fromTranslate,
  invert,
  multiply,
  reflectAcross,
  toSvgMatrix,
} from '../../src/geom/mat';
import { fromPoints, signedArea, vertices } from '../../src/geom/path';
import type { Mat, Point } from '../../src/geom/types';

const near = (p: Point, q: Point, digits = 12) => {
  expect(p.x).toBeCloseTo(q.x, digits);
  expect(p.y).toBeCloseTo(q.y, digits);
};

describe('multiply argument order', () => {
  // The whole M2 transform stack depends on this reading, so it is checked
  // against a hand-computed point rather than against another matrix helper.
  const T = fromTranslate(10, 0);
  const R = fromRotate(Math.PI / 2); // (1,0) -> (0,1) in this y-down frame
  const p = { x: 1, y: 0 };

  it('applies the inner matrix first', () => {
    // rotate (1,0) -> (0,1), then translate by +10 in x -> (10, 1)
    near(apply(multiply(T, R), p), { x: 10, y: 1 });
  });

  it('is not commutative, and the other order is the other hand-computed point', () => {
    // translate (1,0) -> (11,0), then rotate -> (0, 11)
    near(apply(multiply(R, T), p), { x: 0, y: 11 });
  });

  it('agrees with applying the two transforms one after the other, for any point', () => {
    const q = { x: -3.5, y: 7.25 };
    near(apply(multiply(T, R), q), apply(T, apply(R, q)));
    near(apply(multiply(R, T), q), apply(R, apply(T, q)));
  });

  it('has IDENTITY as a two-sided identity', () => {
    const m = multiply(fromTranslate(3, 4), fromScale(2, 5));
    expect(multiply(IDENTITY, m)).toEqual(m);
    expect(multiply(m, IDENTITY)).toEqual(m);
  });
});

describe('invert', () => {
  const cases: Record<string, Mat> = {
    translate: fromTranslate(12.5, -3),
    rotate: fromRotate(0.7),
    scale: fromScale(2, -0.5),
    composed: multiply(fromRotateAbout({ x: 4, y: 9 }, 1.1), multiply(fromScale(3, 2), fromTranslate(-7, 5))),
  };

  for (const [name, m] of Object.entries(cases)) {
    it(`invert(m) composed with m is the identity (${name})`, () => {
      const inv = invert(m);
      expect(inv).not.toBeNull();
      for (const composed of [multiply(inv!, m), multiply(m, inv!)]) {
        expect(composed.a).toBeCloseTo(1, 10);
        expect(composed.b).toBeCloseTo(0, 10);
        expect(composed.c).toBeCloseTo(0, 10);
        expect(composed.d).toBeCloseTo(1, 10);
        expect(composed.e).toBeCloseTo(0, 10);
        expect(composed.f).toBeCloseTo(0, 10);
      }
    });
  }

  it('returns null for a singular matrix instead of NaNs', () => {
    expect(invert(fromScale(0, 1))).toBeNull();
    expect(invert({ a: 1, b: 2, c: 2, d: 4, e: 0, f: 0 })).toBeNull();
  });

  it('round-trips a point', () => {
    const m = cases.composed!;
    const p = { x: 33, y: -11 };
    near(apply(invert(m)!, apply(m, p)), p, 8);
  });
});

describe('determinant', () => {
  it('is 1 for a rotation, sx*sy for a scale, and negative for a reflection', () => {
    expect(determinant(fromRotate(2.3))).toBeCloseTo(1, 12);
    expect(determinant(fromScale(3, 4))).toBeCloseTo(12, 12);
    expect(determinant(reflectAcross({ x: 0, y: 0 }, { x: 0, y: 1 }))).toBeCloseTo(-1, 12);
  });
});

describe('fromRotateAbout', () => {
  it('leaves the centre fixed and rotates everything else about it', () => {
    const c = { x: 20, y: -5 };
    const m = fromRotateAbout(c, Math.PI / 2);
    near(apply(m, c), c);
    // A quarter turn about c carries c+(1,0) to c+(0,1) in this y-down frame.
    near(apply(m, { x: 21, y: -5 }), { x: 20, y: -4 });
  });
});

describe('reflectAcross', () => {
  it('mirrors points across the given line', () => {
    near(apply(reflectAcross({ x: 0, y: 0 }, { x: 0, y: 1 }), { x: 3, y: 4 }), { x: -3, y: 4 });
    near(apply(reflectAcross({ x: 0, y: 0 }, { x: 1, y: 1 }), { x: 1, y: 0 }), { x: 0, y: 1 });
    near(apply(reflectAcross({ x: 5, y: 0 }, { x: 5, y: 9 }), { x: 7, y: 2 }), { x: 3, y: 2 });
  });

  it('leaves points on the mirror line where they are', () => {
    const m = reflectAcross({ x: 1, y: 1 }, { x: 4, y: 5 });
    near(apply(m, { x: 1, y: 1 }), { x: 1, y: 1 });
    near(apply(m, { x: 4, y: 5 }), { x: 4, y: 5 });
  });

  it('flips the sign of signedArea', () => {
    const square = fromPoints([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ]);
    const before = signedArea(square);
    const mirrored = applyToPath(reflectAcross({ x: 0, y: 0 }, { x: 0, y: 1 }), square);
    expect(signedArea(mirrored)).toBeCloseTo(-before, 10);
    expect(Math.abs(signedArea(mirrored))).toBeCloseTo(Math.abs(before), 10);
  });

  it('refuses a degenerate line', () => {
    expect(() => reflectAcross({ x: 1, y: 1 }, { x: 1, y: 1 })).toThrow(/same point/);
  });
});

describe('applyToPath', () => {
  const square = fromPoints([
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ]);

  it('transforms every point and does not mutate the input', () => {
    const moved = applyToPath(fromTranslate(100, 50), square);
    expect(vertices(moved)).toEqual([
      { x: 100, y: 50 },
      { x: 110, y: 50 },
      { x: 110, y: 60 },
      { x: 100, y: 60 },
    ]);
    expect(vertices(square)[0]).toEqual({ x: 0, y: 0 });
  });

  it('preserves explicit closure', () => {
    const moved = applyToPath(fromRotate(0.3), square);
    const last = moved.segments[moved.segments.length - 1]!;
    expect(last.to.x).toBeCloseTo(moved.start.x, 12);
    expect(last.to.y).toBeCloseTo(moved.start.y, 12);
  });

  it('transforms cubic control points too', () => {
    const curvy = {
      start: { x: 0, y: 0 },
      segments: [
        { kind: 'cubic', c1: { x: 1, y: 0 }, c2: { x: 2, y: 1 }, to: { x: 3, y: 1 } },
        { kind: 'line', to: { x: 0, y: 0 } },
      ],
    } as const;
    const out = applyToPath(fromTranslate(1, 1), curvy);
    const seg = out.segments[0]!;
    expect(seg.kind).toBe('cubic');
    if (seg.kind === 'cubic') {
      expect(seg.c1).toEqual({ x: 2, y: 1 });
      expect(seg.c2).toEqual({ x: 3, y: 2 });
      expect(seg.to).toEqual({ x: 4, y: 2 });
    }
  });
});

describe('toSvgMatrix', () => {
  it('emits the SVG matrix() form in a,b,c,d,e,f order', () => {
    expect(toSvgMatrix(fromTranslate(3, 4))).toBe('matrix(1,0,0,1,3,4)');
    expect(toSvgMatrix(fromScale(2, 5))).toBe('matrix(2,0,0,5,0,0)');
  });

  it('scrubs float noise and negative zero', () => {
    expect(toSvgMatrix(fromRotate(Math.PI))).toBe('matrix(-1,0,0,-1,0,0)');
  });
});
