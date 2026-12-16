import { describe, expect, it } from 'vitest';
import { clothoid, placeShape, shapeBetween, shapePointAt, traceShape } from '../../src/geom/shaper';
import { closestOnCubic, cubicCurvature, evalCubic } from '../../src/geom/bezier';
import { cubicLength } from '../../src/geom/arclen';
import type { Cubic } from '../../src/geom/bezier';
import type { Point, Segment } from '../../src/geom/types';

const A: Point = { x: 0, y: 0 };
const B: Point = { x: 10, y: 0 };

/** Rebuild the cubics of a run so they can be sampled. */
function cubicsOf(start: Point, segments: readonly Segment[]): Cubic[] {
  const out: Cubic[] = [];
  let from = start;
  for (const seg of segments) {
    if (seg.kind === 'cubic') out.push({ p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to });
    from = seg.to;
  }
  return out;
}

/** Sample a whole run at `n` stations, evenly in parameter across its segments. */
function sampleRun(start: Point, segments: readonly Segment[], n: number): Point[] {
  const cs = cubicsOf(start, segments);
  const out: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * cs.length;
    const idx = Math.min(cs.length - 1, Math.floor(u));
    out.push(evalCubic(cs[idx]!, u - idx));
  }
  return out;
}

const endOf = (segments: readonly Segment[]): Point => segments[segments.length - 1]!.to;

describe('the circular case, where there is closed-form truth', () => {
  // With curvature constant at K over unit arc length, the shape is a circular
  // arc of radius 1/K subtending K radians. Everything about it is exact, so
  // this is the reference the whole engine is checked against.
  for (const K of [0.3, 0.8, 1.5, 2.4]) {
    it(`traces an arc of ${K} radians exactly`, () => {
      const t = traceShape(clothoid(K, K));
      expect(t.chord.x).toBeCloseTo(Math.sin(K) / K, 12);
      expect(t.chord.y).toBeCloseTo((1 - Math.cos(K)) / K, 12);
      expect(t.chordLength).toBeCloseTo((2 * Math.sin(K / 2)) / K, 12);
      // The chord of a circular arc bisects its turn — the identity that
      // catches a whole class of sign errors.
      expect(t.chordAngle).toBeCloseTo(K / 2, 12);
      expect(t.turn).toBeCloseTo(K, 12);
    });
  }

  it('holds constant curvature along the emitted cubics', () => {
    // A circular arc placed on a 10in chord turning 1 radian. Every point on
    // it must share one radius; if the engine were quietly producing
    // something else this is where it shows.
    const K = 1;
    const t = traceShape(clothoid(K, K));
    const { scale } = placeShape(t, A, B);
    const run = shapeBetween(A, B, [
      { kind: 'tangent', end: 'start', dir: { x: Math.cos(-K / 2), y: Math.sin(-K / 2) } },
      { kind: 'tangent', end: 'end', dir: { x: Math.cos(K / 2), y: Math.sin(K / 2) } },
    ]);
    const wantRadius = scale / K;
    for (const c of cubicsOf(A, run.segments)) {
      for (const u of [0.1, 0.5, 0.9]) {
        expect(Math.abs(1 / cubicCurvature(c, u))).toBeCloseTo(wantRadius, 1);
      }
    }
  });
});

describe('the straight case', () => {
  it('a shape with no curvature is a dead straight chord', () => {
    const t = traceShape(clothoid(0, 0));
    expect(t.chord.x).toBeCloseTo(1, 12);
    expect(t.chord.y).toBeCloseTo(0, 12);
    expect(t.chordLength).toBeCloseTo(1, 12);
    expect(t.chordAngle).toBeCloseTo(0, 12);
  });

  it('two flat ends give a straight run', () => {
    const run = shapeBetween(A, B, [
      { kind: 'flat', end: 'start' },
      { kind: 'flat', end: 'end' },
    ]);
    expect(run.report.k0).toBe(0);
    expect(run.report.k1).toBe(0);
    for (const p of sampleRun(A, run.segments, 20)) expect(Math.abs(p.y)).toBeLessThan(1e-9);
  });
});

describe('invariants', () => {
  it('the arc is never shorter than its chord', () => {
    for (const [k0, k1] of [
      [0, 0],
      [0.5, 0],
      [1, 1],
      [-1.5, 0.5],
      [2, 2],
    ] as const) {
      expect(traceShape(clothoid(k0, k1)).chordLength).toBeLessThanOrEqual(1 + 1e-12);
    }
  });

  it('placement hits both endpoints exactly', () => {
    // A drafted point is a measurement, not a suggestion.
    for (const target of [
      { x: 10, y: 0 },
      { x: -4, y: 7 },
      { x: 0.5, y: -3 },
    ]) {
      const run = shapeBetween(A, target, [
        { kind: 'flat', end: 'end' },
        { kind: 'depth', by: 0.4, toward: { x: target.x / 2, y: target.y / 2 + 10 } },
      ]);
      const last = endOf(run.segments);
      expect(last.x).toBeCloseTo(target.x, 9);
      expect(last.y).toBeCloseTo(target.y, 9);
    }
  });

  it('is deterministic — the same request gives bit-identical output', () => {
    const ask = (): Segment[] =>
      shapeBetween(A, B, [
        { kind: 'flat', end: 'end' },
        { kind: 'depth', by: 0.5, toward: { x: 5, y: 9 } },
      ]).segments;
    expect(ask()).toEqual(ask());
  });

  it('refuses a request it cannot satisfy, rather than guessing', () => {
    expect(() => shapeBetween(A, B, [{ kind: 'flat', end: 'end' }])).toThrow(/exactly 2 constraints/);
    expect(() => shapeBetween(A, A, [{ kind: 'flat', end: 'end' }, { kind: 'flat', end: 'start' }])).toThrow(
      /coincide/,
    );
  });
});

describe('depth — how far the seam stands off its chord', () => {
  it('bows by the amount asked for, towards the landmark', () => {
    for (const by of [0.25, 0.5, 1]) {
      const run = shapeBetween(A, B, [
        { kind: 'flat', end: 'end' },
        { kind: 'depth', by, toward: { x: 5, y: 20 } },
      ]);
      const pts = sampleRun(A, run.segments, 200);
      const peak = Math.max(...pts.map((p) => p.y));
      expect(peak).toBeCloseTo(by, 2);
      // Towards the landmark, which is above the chord — never below it.
      expect(Math.min(...pts.map((p) => p.y))).toBeGreaterThan(-1e-6);
    }
  });

  it('hollows the other way when the landmark is the other side', () => {
    const run = shapeBetween(A, B, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 0.5, toward: { x: 5, y: -20 } },
    ]);
    const pts = sampleRun(A, run.segments, 200);
    expect(Math.min(...pts.map((p) => p.y))).toBeCloseTo(-0.5, 2);
    // The side is named by a landmark, never by a sign — the rule that stopped
    // two shipped bugs in the draft.
    expect(Math.max(...pts.map((p) => p.y))).toBeLessThan(1e-6);
  });
});

describe('flat ends — what makes a hip curve meet a straight edge', () => {
  it('runs its curvature out to nothing at the flat end', () => {
    // The whole reason for using a clothoid rather than an arc. A circular
    // arc arrives at its end still turning, so a straight run after it starts
    // with a corner; this one arrives already straight.
    const run = shapeBetween(A, B, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 0.5, toward: { x: 5, y: 20 } },
    ]);
    expect(run.report.k1).toBeCloseTo(0, 9);
    expect(run.report.endRadius).toBe(Infinity);

    // The emitted cubics only approximate the shape, so their curvature at the
    // very end is near zero rather than exactly zero. Both matter: the shape
    // is exact, the discretisation is close.
    const cs = cubicsOf(A, run.segments);
    const last = cs[cs.length - 1]!;
    expect(Math.abs(cubicCurvature(last, 1))).toBeLessThan(1e-3);
  });

  it('is genuinely straight over its last stretch, so a straight run continues it', () => {
    // Note what "flat" does NOT mean: the seam does not arrive parallel to the
    // chord. It arrives having turned, but no longer TURNING — so a straight
    // edge laid along its end direction continues it with neither a corner nor
    // a jump in curvature. That is what lets a hip curve hand over to a rule.
    const run = shapeBetween(A, B, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 0.5, toward: { x: 5, y: 20 } },
    ]);
    const pts = sampleRun(A, run.segments, 600);
    const dirAt = (i: number): number =>
      Math.atan2(pts[i + 1]!.y - pts[i]!.y, pts[i + 1]!.x - pts[i]!.x);
    // Over the final tenth of the run the direction barely changes...
    const late = Math.abs(dirAt(pts.length - 2) - dirAt(Math.floor(pts.length * 0.9)));
    // ... while over the first tenth it changes a lot.
    const early = Math.abs(dirAt(Math.floor(pts.length * 0.1)) - dirAt(0));
    expect(late).toBeLessThan(early / 5);
  });

  it('a circular arc of the same depth does NOT arrive flat — the contrast that motivates all this', () => {
    // Same 0.5in bow, but curvature held constant. It arrives turned well off
    // the chord, so the straight run below it would start with a visible kink.
    const bow = 0.5;
    const K = 4 * Math.atan((2 * bow) / 10);
    const t = traceShape(clothoid(K, K));
    // The arc's end direction is `turn - chordAngle` off the chord.
    const arrivesAt = t.turn - t.chordAngle;
    expect(Math.abs(arrivesAt)).toBeGreaterThan(0.09); // >5 degrees of corner
  });
});

describe('curvature really does vary — it is a clothoid, not an arc', () => {
  it('runs curvature down monotonically to the flat end', () => {
    const run = shapeBetween(A, B, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 0.6, toward: { x: 5, y: 20 } },
    ]);
    const shape = clothoid(run.report.k0, run.report.k1);
    let prev = Infinity;
    for (let i = 0; i <= 20; i++) {
      const k = Math.abs(shape.kappaHat(i / 20));
      expect(k).toBeLessThanOrEqual(prev + 1e-12);
      prev = k;
    }
    // Starts genuinely curved and ends genuinely flat.
    expect(Math.abs(run.report.k0)).toBeGreaterThan(0.1);
    expect(run.report.k1).toBeCloseTo(0, 9);
  });

  it('keeps one sign unless an inflection is asked for', () => {
    const run = shapeBetween(A, B, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 0.4, toward: { x: 5, y: 20 } },
    ]);
    expect(run.report.k0 * run.report.k1).toBeGreaterThanOrEqual(0);
  });
});

describe('shapePointAt', () => {
  it('starts at the origin and ends on the traced chord', () => {
    const shape = clothoid(0.8, 0.2);
    const t = traceShape(shape);
    expect(shapePointAt(shape, 0)).toEqual({ x: 0, y: 0 });
    const end = shapePointAt(shape, 1);
    expect(end.x).toBeCloseTo(t.chord.x, 10);
    expect(end.y).toBeCloseTo(t.chord.y, 10);
  });

  it('travels at unit speed — the parameter really is arc length', () => {
    // What lets "fullest a third of the way along" mean a third of the LENGTH.
    const shape = clothoid(1.2, -0.3);
    let total = 0;
    let prev = shapePointAt(shape, 0);
    for (let i = 1; i <= 2000; i++) {
      const p = shapePointAt(shape, i / 2000);
      total += Math.hypot(p.x - prev.x, p.y - prev.y);
      prev = p;
    }
    expect(total).toBeCloseTo(1, 5);
  });
});

describe('discretisation', () => {
  it('stays within tolerance of the true shape', () => {
    const run = shapeBetween(
      A,
      B,
      [
        { kind: 'flat', end: 'end' },
        { kind: 'depth', by: 0.8, toward: { x: 5, y: 20 } },
      ],
      { tol: 1e-4 },
    );
    const shape = clothoid(run.report.k0, run.report.k1);
    const t = traceShape(shape);
    const { mat, scale } = placeShape(t, A, B);
    const cs = cubicsOf(A, run.segments);

    for (let i = 0; i <= 100; i++) {
      const sigma = i / 100;
      const canon = shapePointAt(shape, sigma);
      const want = {
        x: mat.a * canon.x + mat.c * canon.y + mat.e,
        y: mat.b * canon.x + mat.d * canon.y + mat.f,
      };
      // True perpendicular distance to the nearest emitted cubic. Sampling
      // each cubic instead would measure the sample spacing, not the error —
      // the spacing floor is larger than the tolerance being checked.
      let best = Infinity;
      for (const c of cs) best = Math.min(best, closestOnCubic(c, want).dist);
      expect(best).toBeLessThan(3e-4);
    }
    expect(scale).toBeGreaterThan(10);
  });

  it('stays to a handful of cubics for the turns a seam actually makes', () => {
    // A real seam bows a fraction of an inch over several inches. Nothing here
    // should need deep subdivision.
    const run = shapeBetween(A, B, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 3 / 16, toward: { x: 5, y: 20 } },
    ]);
    expect(run.segments.length).toBeLessThanOrEqual(4);
    expect(run.report.converged).toBe(true);
  });

  it('reports a length matching the emitted geometry', () => {
    const run = shapeBetween(A, B, [
      { kind: 'flat', end: 'end' },
      { kind: 'depth', by: 0.5, toward: { x: 5, y: 20 } },
    ]);
    const measured = cubicsOf(A, run.segments).reduce((sum, c) => sum + cubicLength(c), 0);
    expect(measured).toBeCloseTo(run.report.length, 3);
  });
});

describe('curvature — the G2 handover', () => {
  const A: Point = { x: 0, y: 0 };
  const B: Point = { x: 5, y: 1 };
  const startDir: Point = { x: 1, y: 1 };
  const endDir: Point = { x: 1, y: -0.4 };
  const tangents = [
    { kind: 'tangent', end: 'start', dir: startDir },
    { kind: 'tangent', end: 'end', dir: endDir },
  ] as const;

  it('recovers the two-constraint shape when asked for its own natural end curvature', () => {
    const natural = shapeBetween(A, B, [...tangents]);
    const kappa = natural.report.k1 / natural.report.length;
    const pinned = shapeBetween(A, B, [...tangents, { kind: 'curvature', end: 'end', kappa }]);
    expect(pinned.report.converged).toBe(true);
    expect(pinned.report.k0 / pinned.report.length).toBeCloseTo(natural.report.k0 / natural.report.length, 5);
    expect(pinned.report.depth).toBeCloseTo(natural.report.depth, 5);
  });

  it('moves the end curvature to the figure asked for, with both tangents still exact', () => {
    const natural = shapeBetween(A, B, [...tangents]);
    const kappa = natural.report.k1 / natural.report.length + 0.3;
    const run = shapeBetween(A, B, [...tangents, { kind: 'curvature', end: 'end', kappa }]);
    expect(run.report.converged).toBe(true);
    expect(run.report.k1 / run.report.length).toBeCloseTo(kappa, 6);
    // The tangents survive: read them off the emitted cubics.
    const first = run.segments[0]!;
    const last = run.segments[run.segments.length - 1]!;
    if (first.kind !== 'cubic' || last.kind !== 'cubic') throw new Error('expected cubics');
    const out = { x: first.c1.x - A.x, y: first.c1.y - A.y };
    const into = { x: B.x - last.c2.x, y: B.y - last.c2.y };
    expect(Math.abs(out.x * startDir.y - out.y * startDir.x) / Math.hypot(out.x, out.y)).toBeLessThan(1e-6);
    expect(Math.abs(into.x * endDir.y - into.y * endDir.x) / Math.hypot(into.x, into.y)).toBeLessThan(1e-6);
  });

  it('chains two spans with no curvature step at the join', () => {
    const M: Point = { x: 5, y: 1 };
    const C: Point = { x: 9, y: -1 };
    const midDir: Point = { x: 1, y: -0.6 };
    const first = shapeBetween(A, M, [
      { kind: 'tangent', end: 'start', dir: startDir },
      { kind: 'tangent', end: 'end', dir: midDir },
    ]);
    const kappa = first.report.k1 / first.report.length;
    const second = shapeBetween(M, C, [
      { kind: 'tangent', end: 'start', dir: midDir },
      { kind: 'tangent', end: 'end', dir: { x: 1, y: 0.2 } },
      { kind: 'curvature', end: 'start', kappa },
    ]);
    expect(second.report.converged).toBe(true);
    expect(second.report.k0 / second.report.length).toBeCloseTo(kappa, 6);
  });

  it('refuses a curvature constraint without its two tangents', () => {
    expect(() =>
      shapeBetween(A, B, [
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: endDir },
        { kind: 'curvature', end: 'end', kappa: 0.2 },
      ]),
    ).toThrow(/two tangents/);
  });
});
