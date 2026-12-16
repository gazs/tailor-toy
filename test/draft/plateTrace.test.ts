import { describe, expect, it } from 'vitest';

import { leaves, onDraft, ontoLine, plateTrace, resample, sample, spline } from '../../src/draft/plateTrace';
import type { TraceFile } from '../../src/draft/plateTrace';
import type { Point } from '../../src/geom/types';

/**
 * The machinery itself, on a made-up trace rather than on a book's plate. What the lounge
 * jacket's own suite checks is that *its* two runs land where the engraving puts them; what
 * is checked here is the part the next draft will inherit.
 *
 * The trace: a run down a plumb line from (10, 0) to (10, −10), then leaning out to
 * (14, −20). Anchors at both ends and at the corner.
 */
const FILE: TraceFile = {
  anchors: { A: [10, 0], B: [10, -10], C: [14, -20] },
  knots: [
    [10, 0],
    [10, -5],
    [10, -10],
    [12, -15],
    [14, -20],
  ],
};

const TRACE = plateTrace<'A' | 'B' | 'C'>(FILE, ['A', 'B', 'C']);

describe('a run lifted off a plate', () => {
  /** The point of the anchors: the run lands on the draft's own points, exactly. */
  it('puts every anchor on its drafted point', () => {
    const draft: Record<string, Point> = { A: { x: 20, y: 0 }, B: { x: 20, y: -11 }, C: { x: 27, y: -21 } };
    const k = onDraft(TRACE, (id) => draft[id]!);
    for (const [id, want] of Object.entries(draft)) {
      expect(k.some((q) => Math.hypot(q.x - want.x, q.y - want.y) < 1e-9), `${id} is a knot`).toBe(true);
    }
  });

  /**
   * x and y are scaled **independently**, which is what keeps a drawn line's relationship to
   * the construction: a stretch the drawing keeps plumb stays plumb whatever the anchors do
   * to it. Rotating or fitting the run instead would tilt it.
   */
  it('keeps a plumb stretch plumb', () => {
    const draft: Record<string, Point> = { A: { x: 20, y: 0 }, B: { x: 20, y: -11 }, C: { x: 27, y: -21 } };
    for (const q of onDraft(TRACE, (id) => draft[id]!).slice(0, 3)) expect(q.x).toBeCloseTo(20, 9);
  });

  /** Each stretch scales on its own — a change at one end does not move the other. */
  it('scales the stretches either side of a middle anchor separately', () => {
    const near: Record<string, Point> = { A: { x: 10, y: 0 }, B: { x: 10, y: -10 }, C: { x: 14, y: -20 } };
    const wide: Record<string, Point> = { A: { x: 10, y: 0 }, B: { x: 10, y: -10 }, C: { x: 24, y: -20 } };
    const a = onDraft(TRACE, (id) => near[id]!);
    const b = onDraft(TRACE, (id) => wide[id]!);
    expect(a[1]!.x).toBeCloseTo(b[1]!.x, 9); // above the middle anchor: untouched
    expect(b[3]!.x).toBeGreaterThan(a[3]!.x + 1); // below it: stretched
  });

  /**
   * A run that **doubles back in y** — the hacking jacket's bottom edge descends to M and its
   * front edge climbs from there to 41 — has knots either side of the turn at the same height.
   * Splitting the stretches by height puts them on different mappings, and the run then breaks
   * where they meet: the tailor saw both ends of that, a dent at the round and a hook at the
   * start. The split is by place along the run.
   */
  it('splits a run that doubles back by place along it, not by height', () => {
    const file: TraceFile = {
      anchors: { A: [0, 0], B: [8, -1], C: [10, 6] },
      knots: [
        [0, 0],
        [4, -0.5],
        [8, -1],
        [9, 2],
        [10, 6],
      ],
    };
    const trace = plateTrace<'A' | 'B' | 'C'>(file, ['A', 'B', 'C']);
    // B's stretch is squashed to a tenth in y; A→B's own knots must not follow C's mapping.
    const draft: Record<string, Point> = { A: { x: 0, y: 0 }, B: { x: 8, y: -0.1 }, C: { x: 10, y: 6 } };
    const k = onDraft(trace, (id) => draft[id]!);
    expect(k[1]!.y).toBeCloseTo(-0.05, 9);
    expect(k[0]!).toEqual({ x: 0, y: 0 });
    expect(k[2]!).toEqual({ x: 8, y: -0.1 });
  });

  /** The handoff direction a clothoid arriving at an end has to match. */
  it('reports the direction it leaves each end', () => {
    const draft: Record<string, Point> = { A: { x: 10, y: 0 }, B: { x: 10, y: -10 }, C: { x: 14, y: -20 } };
    const start = leaves(TRACE, (id) => draft[id]!, 'start');
    expect(start.x).toBeCloseTo(0, 9);
    expect(start.y).toBeLessThan(0);
    const end = leaves(TRACE, (id) => draft[id]!, 'end');
    expect(Math.atan2(end.y, end.x)).toBeCloseTo(Math.atan2(5, -2), 6);
  });
});

describe('laying a drawn run onto a line the book states', () => {
  /**
   * A plate is true along a line and drifts across it, so where the book states the line the
   * book wins. The run is cut where it is furthest across and sheared back — and the test of
   * that is the corner, which is what the tailor saw when it was wrong: *"that whole part
   * around M should be on a straight line."*
   */
  it('ends on the line, and running along it', () => {
    // A quarter turn from plumb to level that sags 0.3 below the line at the bottom of the
    // turn and then lifts away again — the front edge's own case, drift and all.
    const knots: Point[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = (i / 16) * 0.7 * Math.PI;
      knots.push({ x: 10 - 5 * (1 - Math.cos(t)), y: -5 - 5 * Math.sin(t) - 0.3 * Math.sin(t) ** 4 });
    }
    const dense = sample(spline(knots), knots[0]!);
    const laid = ontoLine(dense, { x: 0, y: -10 }, { x: 10, y: -10 });
    const last = laid[laid.length - 1]!;
    expect(last.y).toBeCloseTo(-10, 6);

    // How far off the line's own direction it arrives — the corner the tailor would see.
    const prev = laid[laid.length - 2]!;
    const off = (Math.atan2(Math.abs(last.y - prev.y), Math.abs(last.x - prev.x)) * 180) / Math.PI;
    expect(off).toBeLessThan(5);
  });

  /**
   * And the respacing afterwards, which is not tidiness: a cut leaves whatever stub it falls
   * in, and a Catmull-Rom through knots an inch and a stub apart comes back with a hairpin at
   * the end.
   */
  it('respaces a cut run evenly', () => {
    const pts: Point[] = [
      { x: 0, y: 0 },
      { x: 3, y: 0 },
      { x: 3.05, y: 0 },
    ];
    const out = resample(pts, 4);
    expect(out).toHaveLength(4);
    for (let i = 1; i < out.length; i++) {
      expect(Math.hypot(out[i]!.x - out[i - 1]!.x, out[i]!.y - out[i - 1]!.y)).toBeCloseTo(3.05 / 3, 6);
    }
  });
});
