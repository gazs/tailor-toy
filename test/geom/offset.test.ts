import { describe, expect, it } from 'vitest';
import { insetRing, offsetRun } from '../../src/geom/offset';
import { ensureClosed, flatten, fromPoints, pointInPath } from '../../src/geom/path';
import { fitThrough } from '../../src/geom/fit';
import { runLength } from '../../src/geom/arclen';
import type { Point, Segment } from '../../src/geom/types';

const near = (a: number, b: number, digits = 9): void => expect(a).toBeCloseTo(b, digits);

/**
 * A quarter circle of radius `r` about the origin, as one cubic.
 *
 * The closed-form case: the parallel of a circle is a circle, so an offset that
 * gets this right is right wherever a seam is locally an arc — which is most of
 * where a seam is anything.
 */
function quarterCircle(r: number): { start: Point; segments: Segment[] } {
  const k = (4 / 3) * (Math.SQRT2 - 1);
  return {
    start: { x: r, y: 0 },
    segments: [{ kind: 'cubic', c1: { x: r, y: r * k }, c2: { x: r * k, y: r }, to: { x: 0, y: r } }],
  };
}

describe('offsetRun', () => {
  it('leaves a run alone when there is nothing to move it by', () => {
    const arc = quarterCircle(5);
    const same = offsetRun(arc.start, arc.segments, 0, 'left');
    expect(same.start).toEqual(arc.start);
    expect(same.segments).toEqual(arc.segments);
  });

  it('keeps a line a line, and moves it square to itself', () => {
    // The drafts keep certain stretches dead straight on purpose. An offset that
    // resampled them into curves would quietly undo that.
    const run = { start: { x: 0, y: 0 }, segments: [{ kind: 'line' as const, to: { x: 10, y: 0 } }] };
    const moved = offsetRun(run.start, run.segments, 2, 'left');
    expect(moved.segments[0]!.kind).toBe('line');
    // Travelling +x, the left normal is (0, 1) — the y-down convention is the
    // renderer's business, not this file's.
    near(moved.start.x, 0);
    near(moved.start.y, 2);
    near((moved.segments[0] as { to: Point }).to.x, 10);
    near((moved.segments[0] as { to: Point }).to.y, 2);
  });

  it('turns a circular arc into a concentric one, adding almost nothing to its error', () => {
    // The claim worth testing is not "the result is a perfect circle" — the
    // fixture is not one either. A single cubic is already 0.0014in off a
    // quarter circle of radius 5. The claim is that offsetting it by a seam
    // allowance barely adds to that: it comes out under a thousandth worse.
    const arc = quarterCircle(5);
    const radialError = (path: { start: Point; segments: Segment[] }, r: number): number =>
      Math.max(...flatten(path, 1e-5).map((q) => Math.abs(Math.hypot(q.x, q.y) - r)));

    const before = radialError(arc, 5);
    const moved = offsetRun(arc.start, arc.segments, 0.25, 'left');
    const after = radialError(moved, 4.75);
    expect(after).toBeLessThan(before + 0.001);
  });

  it('is exact at the ends, whatever it does between them', () => {
    const arc = quarterCircle(5);
    const moved = offsetRun(arc.start, arc.segments, 1, 'left');
    near(Math.hypot(moved.start.x, moved.start.y), 4, 12);
    const end = moved.segments[0]!.to;
    near(Math.hypot(end.x, end.y), 4, 12);
  });

  it('shortens the inside of a bend and lengthens the outside', () => {
    // A quarter circle of radius 5 measures 5·π/2; inset by 1 it should measure
    // 4·π/2, and swung the other way 6·π/2. This is the property that makes an
    // offset seam a different length from the edge it was cut on.
    const arc = quarterCircle(5);
    const measure = (r: { start: Point; segments: Segment[] }): number => runLength(r.start, r.segments);
    expect(measure(offsetRun(arc.start, arc.segments, 1, 'left'))).toBeCloseTo((4 * Math.PI) / 2, 1);
    expect(measure(offsetRun(arc.start, arc.segments, 1, 'right'))).toBeCloseTo((6 * Math.PI) / 2, 1);
  });

  it('moves the opposite way for the opposite side', () => {
    const arc = quarterCircle(5);
    const inward = offsetRun(arc.start, arc.segments, 1, 'left');
    const outward = offsetRun(arc.start, arc.segments, 1, 'right');
    near(Math.hypot(inward.start.x, inward.start.y), 4, 12);
    near(Math.hypot(outward.start.x, outward.start.y), 6, 12);
  });

  it('mitres a corner inside one run instead of cutting across it', () => {
    // An L of two lines, offset toward the inside of the corner. Each segment
    // moves on its own normal, so at the corner the two moved ends stand apart
    // by the offset; chained as drawn the line cut the corner and came closer
    // to it than the offset — 0.15in short at Diagram 1's fishtail tip, which
    // is where this was caught. Mitred, no point of the original run is nearer
    // the moved run than the offset.
    const corner: Segment[] = [
      { kind: 'line', to: { x: 10, y: 0 } },
      { kind: 'line', to: { x: 10, y: 10 } },
    ];
    const moved = offsetRun({ x: 0, y: 0 }, corner, 1, 'left');
    const mp = flatten({ start: moved.start, segments: moved.segments }, 1e-4);
    const dTo = (p: Point): number => {
      let best = Infinity;
      for (let i = 0; i + 1 < mp.length; i++) {
        const a = mp[i]!;
        const b = mp[i + 1]!;
        const vx = b.x - a.x;
        const vy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy || 1)));
        best = Math.min(best, Math.hypot(p.x - (a.x + vx * t), p.y - (a.y + vy * t)));
      }
      return best;
    };
    // The corner point itself is the deepest probe, and every sampled point of
    // the original run keeps the full offset.
    for (const q of [{ x: 10, y: 0 }, { x: 5, y: 0 }, { x: 10, y: 5 }]) {
      expect(dTo(q)).toBeGreaterThanOrEqual(1 - 1e-6);
    }
  });
});

describe('insetRing', () => {
  /** A 10x6 rectangle, closed explicitly so every edge is a stretch of its own. */
  const rect = ensureClosed(
    fromPoints([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 6 },
      { x: 0, y: 6 },
    ]),
  );

  /** Each edge of the ring as its own stretch, all carrying the same allowance. */
  const evenly = (by: number) =>
    rect.segments.map((seg) => ({ segments: [seg], by }));

  it('insets a rectangle by the same amount all round', () => {
    const net = insetRing(rect.start, evenly(1));
    const xs = flatten(net, 1e-4).map((p) => p.x);
    const ys = flatten(net, 1e-4).map((p) => p.y);
    near(Math.min(...xs), 1, 6);
    near(Math.max(...xs), 9, 6);
    near(Math.min(...ys), 1, 6);
    near(Math.max(...ys), 5, 6);
  });

  it('steps where two stretches carry different allowances', () => {
    // The step is the point of it, not an artefact: a net inseam running into a
    // seat seam that carries a quarter inch really does jog by a quarter inch.
    const stretches = rect.segments.map((seg, i) => ({ segments: [seg], by: i === 0 ? 0 : 1 }));
    const net = insetRing(rect.start, stretches);
    const ys = flatten(net, 1e-4).map((p) => p.y);
    // The first edge stayed on y = 0; everything else came in to y >= 1.
    near(Math.min(...ys), 0, 6);
    expect(ys.filter((y) => y > 0.5).length).toBeGreaterThan(0);
  });

  it('inserts nothing where equal stretches already meet', () => {
    // Two halves of one straight edge, same allowance: the offsets abut, and a
    // joining line of zero length would be a segment nobody asked for.
    const halves: Segment[] = [
      { kind: 'line', to: { x: 5, y: 0 } },
      { kind: 'line', to: { x: 10, y: 0 } },
    ];
    const one = insetRing({ x: 0, y: 0 }, [{ segments: halves, by: 1 }]);
    const two = insetRing({ x: 0, y: 0 }, halves.map((s) => ({ segments: [s], by: 1 })));
    expect(two.segments).toHaveLength(one.segments.length);
  });

  it('lands the whole sewing line inside the piece it was cut from', () => {
    // The invariant that matters for a curved outline: whichever way the ring
    // was drawn, in is in. A blob rather than a circle, so the curvature varies
    // and a sign that only happens to work on symmetry would not survive.
    const blob = {
      start: { x: 6, y: 0 },
      segments: fitThrough(
        [
          { x: 6, y: 0 },
          { x: 1, y: 5 },
          { x: -4, y: 1 },
          { x: -1, y: -4 },
          { x: 6, y: 0 },
        ],
        {},
      ),
    };
    const net = insetRing(blob.start, [{ segments: blob.segments, by: 0.4 }]);
    for (const q of flatten(net, 1e-3)) expect(pointInPath(blob, q)).toBe(true);
  });
});
