import { describe, expect, it } from 'vitest';
import { crossingY, runBetweenY, splitRunAt } from '../../src/geom/split';
import { evalCubic } from '../../src/geom/bezier';
import { ensureClosed, fromPoints, pointAt, vertices } from '../../src/geom/path';
import { closestOnPath } from '../../src/geom/intersect';
import type { Cubic } from '../../src/geom/bezier';
import type { Path, Point } from '../../src/geom/types';
import type { PathLocation } from '../../src/geom/types';

/** The closed-ring split: normalise the ring, then split the real segment list. */
const splitAt = (path: Path, loc: PathLocation) => splitRunAt(ensureClosed(path), loc);

const SQUARE_PTS: Point[] = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 10 },
];
const square = () => fromPoints(SQUARE_PTS);

describe('splitAt', () => {
  it('splits a segment in two and the halves reassemble into the ring', () => {
    const p = square();
    const { before, after, point } = splitAt(p, { segIndex: 1, t: 0.25 });
    expect(point).toEqual({ x: 10, y: 2.5 });
    expect(before.map((s) => s.to)).toEqual([{ x: 10, y: 0 }, { x: 10, y: 2.5 }]);
    expect(after.map((s) => s.to)).toEqual([
      { x: 10, y: 10 },
      { x: 0, y: 10 },
      { x: 0, y: 0 },
    ]);
    expect(before.length + after.length).toBe(p.segments.length + 1);
  });

  it('splitting at a vertex partitions the segment list without subdividing', () => {
    const p = square();
    const atStart = splitAt(p, { segIndex: 2, t: 0 });
    expect(atStart.point).toEqual({ x: 10, y: 10 });
    expect(atStart.before).toHaveLength(2);
    expect(atStart.after).toHaveLength(2);

    const atEnd = splitAt(p, { segIndex: 1, t: 1 });
    expect(atEnd.point).toEqual({ x: 10, y: 10 });
    expect(atEnd.before).toHaveLength(2);
    expect(atEnd.after).toHaveLength(2);
  });

  it('does not mutate the input path', () => {
    const p = square();
    splitAt(p, { segIndex: 0, t: 0.5 });
    expect(vertices(p)).toEqual(SQUARE_PTS);
  });

  it('rejects an out-of-range index', () => {
    expect(() => splitAt(square(), { segIndex: 4, t: 0.5 })).toThrow(RangeError);
  });

  it('subdivides a cubic exactly, so the two halves retrace the original', () => {
    const cubic = { p0: { x: 0, y: 0 }, c1: { x: 1, y: 3 }, c2: { x: 5, y: 3 }, p3: { x: 6, y: 0 } };
    const curvy: Path = {
      start: cubic.p0,
      segments: [
        { kind: 'cubic', c1: cubic.c1, c2: cubic.c2, to: cubic.p3 },
        { kind: 'line', to: cubic.p0 },
      ],
    };

    const at = 0.375;
    const r = splitAt(curvy, { segIndex: 0, t: at });
    expect(r.point.x).toBeCloseTo(evalCubic(cubic, at).x, 12);
    expect(r.point.y).toBeCloseTo(evalCubic(cubic, at).y, 12);

    // Both halves stay cubics, and together they reproduce the original curve:
    // the left half at s is the original at s*at, the right at s is the
    // original at at + s*(1-at). That exactness is why cutting through a curve
    // does not deform it.
    const left = r.before[0]!;
    const right = r.after[0]!;
    expect(left.kind).toBe('cubic');
    expect(right.kind).toBe('cubic');

    const leftCubic = { p0: cubic.p0, c1: (left as never as { c1: Point }).c1, c2: (left as never as { c2: Point }).c2, p3: left.to };
    const rightCubic = { p0: left.to, c1: (right as never as { c1: Point }).c1, c2: (right as never as { c2: Point }).c2, p3: right.to };

    for (let i = 0; i <= 10; i++) {
      const s = i / 10;
      const l = evalCubic(leftCubic, s);
      const lRef = evalCubic(cubic, s * at);
      expect(l.x).toBeCloseTo(lRef.x, 12);
      expect(l.y).toBeCloseTo(lRef.y, 12);

      const rr = evalCubic(rightCubic, s);
      const rRef = evalCubic(cubic, at + s * (1 - at));
      expect(rr.x).toBeCloseTo(rRef.x, 12);
      expect(rr.y).toBeCloseTo(rRef.y, 12);
    }
  });
});

/**
 * Finding a height on an open run, and taking the stretch between two heights.
 *
 * These exist for folded cloth (`draft/foldBack.ts`): a fold line is a height,
 * and the band below it is the parent edge between two heights, reflected. So
 * what is pinned here is mostly the awkward cases — a run that starts on the
 * line, a height landing exactly on a vertex, a run that doubles back — because
 * those are the ones a fold breakdown lands on in practice.
 */
describe('crossingY', () => {
  /** An open run, y ascending: (0,0) -> (1,10) -> (3,20). */
  const slope: Path = {
    start: { x: 0, y: 0 },
    segments: [
      { kind: 'line', to: { x: 1, y: 10 } },
      { kind: 'line', to: { x: 3, y: 20 } },
    ],
  };

  it('finds an exact parameter on a straight segment', () => {
    const loc = crossingY(slope, 2.5)!;
    expect(loc.segIndex).toBe(0);
    expect(loc.t).toBeCloseTo(0.25, 12);
    expect(pointAt(slope, loc).x).toBeCloseTo(0.25, 12);
  });

  it('reports the start when the run begins exactly on the line', () => {
    // The common case, not an edge case: a fold line runs through the point the
    // turn-up is measured down from, so the parent edge starts on it.
    expect(crossingY(slope, 0)).toEqual({ segIndex: 0, t: 0 });
  });

  it('gives a vertex to one segment only — the one arriving at it', () => {
    // Each segment claims t in the half-open (0, 1]. Drafts place points at
    // round figures, so a fold depth landing on a vertex is likely rather than
    // exotic, and owning it twice or not at all are both real failure modes.
    expect(crossingY(slope, 10)).toEqual({ segIndex: 0, t: 1 });
  });

  it('still finds a height at the very end of the run', () => {
    expect(crossingY(slope, 20)).toEqual({ segIndex: 1, t: 1 });
  });

  it('skips a horizontal segment rather than claiming it crosses everywhere', () => {
    const flat: Path = {
      start: { x: 0, y: 5 },
      segments: [
        { kind: 'line', to: { x: 4, y: 5 } },
        { kind: 'line', to: { x: 4, y: 9 } },
      ],
    };
    // The run starts on y=5 so that is reported; y=7 is found on the riser.
    expect(crossingY(flat, 5)).toEqual({ segIndex: 0, t: 0 });
    expect(crossingY(flat, 7)!.segIndex).toBe(1);
  });

  it('returns null for a height the run never reaches', () => {
    expect(crossingY(slope, 25)).toBeNull();
    expect(crossingY(slope, -1)).toBeNull();
  });

  it('solves a cubic to the height it actually reaches', () => {
    const curve: Path = {
      start: { x: 0, y: 0 },
      segments: [{ kind: 'cubic', c1: { x: 4, y: 1 }, c2: { x: -2, y: 7 }, to: { x: 2, y: 8 } }],
    };
    for (const y of [0.5, 2, 4, 6, 7.9]) {
      const loc = crossingY(curve, y)!;
      expect(pointAt(curve, loc).y).toBeCloseTo(y, 9);
    }
  });

  it('takes the FIRST crossing of a run that doubles back', () => {
    // An S in y: up past 5, back down below it, up through it again. y = 5 is
    // reached three times, and the bisection has to land on the earliest — a
    // solve that took any root would pass a "does it reach 5" test and still be
    // wrong. This is the case the monotone-subdivision exists for.
    const c: Cubic = { p0: { x: 0, y: 0 }, c1: { x: 3, y: 14 }, c2: { x: 6, y: -6 }, p3: { x: 9, y: 10 } };
    const s: Path = { start: c.p0, segments: [{ kind: 'cubic', c1: c.c1, c2: c.c2, to: c.p3 }] };

    const first = crossingY(s, 5)!;
    expect(pointAt(s, first).y).toBeCloseTo(5, 9);
    // Everything before it is strictly below.
    for (let i = 0; i < 40; i++) expect(evalCubic(c, (first.t * i) / 40).y).toBeLessThan(5);
    // And there really are later ones, so "first" is a claim with teeth.
    const later = [0.5, 0.75, 0.9].map((t) => evalCubic(c, t).y);
    expect(Math.min(...later)).toBeLessThan(5);
    expect(Math.max(...later)).toBeGreaterThan(5);
  });
});

describe('runBetweenY', () => {
  const slope: Path = {
    start: { x: 0, y: 0 },
    segments: [
      { kind: 'line', to: { x: 1, y: 10 } },
      { kind: 'line', to: { x: 3, y: 20 } },
    ],
  };
  const curve: Path = {
    start: { x: 0, y: 0 },
    segments: [{ kind: 'cubic', c1: { x: 4, y: 1 }, c2: { x: -2, y: 7 }, to: { x: 2, y: 8 } }],
  };
  const endOf = (p: Path): Point => p.segments[p.segments.length - 1]!.to;

  it('lands its two ends on the two heights', () => {
    const s = runBetweenY(slope, 4, 15);
    expect(s.start.y).toBeCloseTo(4, 9);
    expect(endOf(s).y).toBeCloseTo(15, 9);
  });

  it('spans several segments, keeping the vertices between them', () => {
    const s = runBetweenY(slope, 4, 15);
    expect(s.segments).toHaveLength(2);
    expect(s.segments[0]!.to).toEqual({ x: 1, y: 10 });
  });

  it('returns the stretch already reversed when the heights descend', () => {
    // The whole point: a band of folded cloth travels back down its parent edge,
    // and a caller that has to remember which way is a caller with a sign to get
    // wrong.
    const up = runBetweenY(slope, 4, 15);
    const down = runBetweenY(slope, 15, 4);
    expect(down.start.y).toBeCloseTo(15, 9);
    expect(endOf(down).y).toBeCloseTo(4, 9);
    expect(down.start).toEqual(endOf(up));
  });

  it('keeps a cubic stretch exactly on the curve it came from', () => {
    // De Casteljau, twice, so this should be tight rather than approximate.
    const s = runBetweenY(curve, 2, 6);
    for (let i = 0; i <= 10; i++) {
      const p = pointAt(s, { segIndex: 0, t: i / 10 });
      expect(closestOnPath(curve, p).dist).toBeLessThan(1e-9);
    }
  });

  it('throws when a height is off the end of the run', () => {
    expect(() => runBetweenY(slope, 4, 25)).toThrow(/never reaches/);
  });
});
