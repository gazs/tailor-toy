import { describe, expect, it } from 'vitest';

import { laidSamples, nearestSample, reachOf, spanAcross, spanOf, touchingPoints, type Hit } from '../../src/shaper/touching';
import { placeOnStick, stickFor, stickPointAt } from '../../src/draft/curveStick';
import { flatten } from '../../src/geom/path';
import type { Point } from '../../src/geom/types';

/**
 * Choosing a portion by the points the shaper lies on.
 *
 * The span is the part that can be wrong quietly. On a closed shaper an interval taken as the
 * plain lowest and highest arc positions goes the long way round the loop whenever the
 * touched points straddle the shaper's own start — and the long way round reaches the shaper's
 * other working edge, so the page would draw a shape nobody chose and write down a call that
 * reproduces it faithfully.
 */

/** A straight shaper of length 10 laid along the x axis, as `laidSamples` would give it. */
function straight(length = 10): { arc: number; at: Point }[] {
  const n = length * 100;
  const walk = Array.from({ length: n + 1 }, (_, i) => ({ arc: (i * length) / n, at: { x: (i * length) / n, y: 0 } }));
  return laidSamples(walk, (p) => p);
}

function hit(id: string, arc: number): Hit {
  return { id, at: { x: arc, y: 0 }, arc };
}

describe('touchingPoints', () => {
  it('takes the points the shaper passes through and leaves the rest', () => {
    const found = touchingPoints(
      straight(),
      [
        { id: 'on', at: { x: 3, y: 0.1 } },
        { id: 'off', at: { x: 5, y: 0.9 } },
        { id: 'past-the-end', at: { x: 12, y: 0 } },
      ],
      0.25,
    );
    expect(found.map((h) => h.id)).toEqual(['on']);
    expect(found[0]!.arc).toBeCloseTo(3, 2);
  });

  it('comes back in shaper order however the points were given', () => {
    const found = touchingPoints(
      straight(),
      [
        { id: 'far', at: { x: 8, y: 0 } },
        { id: 'near', at: { x: 2, y: 0 } },
        { id: 'middle', at: { x: 5, y: 0 } },
      ],
      0.25,
    );
    expect(found.map((h) => h.id)).toEqual(['near', 'middle', 'far']);
  });
});

describe('nearestSample', () => {
  it('gives a pinned point its arc and its distance, however far off the shaper is', () => {
    // The straight shaper runs along y = 0 from x 0 to 10. A point pinned well off it still has
    // somewhere on the shaper that is nearest, which is the end of the portion, and a distance,
    // which is what the hand watches fall as it brings the shaper on.
    const near = nearestSample(straight(), { x: 3, y: 2 });
    expect(near).not.toBeNull();
    expect(near!.arc).toBeCloseTo(3, 2);
    expect(near!.off).toBeCloseTo(2, 2);
    // On the shaper, the distance is nothing and the arc is where it lies.
    expect(nearestSample(straight(), { x: 7, y: 0 })!.off).toBeCloseTo(0, 6);
    // BETWEEN the samples, not rounded to one of them: the outline is walked at a fixed step, and
    // an arc that could only land on a step would make the portion's size climb a staircase as the
    // hand moves. Sampled every whole inch here, so a point at 3.5 is half a step from either.
    const coarse = [0, 1, 2, 3, 4, 5].map((n) => ({ arc: n, at: { x: n, y: 0 } }));
    const between = nearestSample(coarse, { x: 3.5, y: 0.25 })!;
    expect(between.arc).toBeCloseTo(3.5, 6);
    expect(between.off).toBeCloseTo(0.25, 6);
    // Nothing to be near, where the shaper has not been laid.
    expect(nearestSample([], { x: 0, y: 0 })).toBeNull();
  });
});

describe('spanOf', () => {
  it('spans every touched point, not the pair nearest the hand', () => {
    const span = spanOf([hit('a', 2), hit('b', 5), hit('c', 8)], 5, 10, false, 0.3);
    expect(span).not.toBeNull();
    expect([span!.from.id, span!.to.id]).toEqual(['a', 'c']);
  });

  it('takes the short way round a closed shaper rather than the long one', () => {
    // Two points either side of the shaper's own start, the hand between them at arc 0.
    const span = spanOf([hit('before', 19), hit('after', 1)], 0, 20, true, 0.3);
    expect(span).not.toBeNull();
    // `before` is at -1 from the hand and `after` at +1, so the interval is the two inches
    // across the start — not the eighteen the other way.
    expect([span!.from.id, span!.to.id]).toEqual(['before', 'after']);
    // And it says so as ONE RUNNING INTERVAL, 19 → 21, rather than as the hits' own two arc
    // positions: 19 → 1 is read by `placeOnStick` as the long way round.
    expect([span!.fromArc, span!.toArc]).toEqual([19, 21]);
  });

  it('hands `placeOnStick` an interval that draws the short stretch', () => {
    // The check the one above cannot make on its own, and the failure it missed: which two
    // hits are chosen says nothing about which stretch of shaper gets drawn. A real closed shaper,
    // two points a couple of inches apart across its own start, laid at its own size — the run
    // that comes back must be that couple of inches and not the whole rest of the loop.
    const stick = stickFor('long-curve-1');
    const L = stick.length;
    const arcs = [L - 1.2, 0.8];
    const at = arcs.map((s) => stickPointAt(stick, s)) as [Point, Point];
    const span = spanOf([hit('before', arcs[0]!), hit('after', arcs[1]!)], 0, L, true, 0.3);
    expect(span).not.toBeNull();
    const { segments } = placeOnStick(stick, span!.fromArc, span!.toArc, at[0], at[1]);
    const drawn = flatten({ start: at[0], segments }, 0.01);
    const run = drawn.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - drawn[i]!.x, p.y - drawn[i]!.y), 0);
    expect(run).toBeGreaterThan(1.9);
    expect(run).toBeLessThan(2.1);
    // And what it would have drawn off the two hits' own arc positions, which is the defect
    // this interval exists to prevent: the whole rest of the loop, both end caps included.
    const wrong = placeOnStick(stick, arcs[0]!, arcs[1]!, at[0], at[1]);
    const back = flatten({ start: at[0], segments: wrong.segments }, 0.01);
    const wrongRun = back.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - back[i]!.x, p.y - back[i]!.y), 0);
    expect(wrongRun).toBeGreaterThan(L - 3);
  });

  it('takes the outermost of three pinned points, and leaves the one between as a check', () => {
    // The pinned points as `placement()` hands them over. The middle one is a waypoint the run
    // has to pass, not an end: it must not move the ends, and it must not shorten the portion.
    const pins = [hit('13', 2), hit('11', 5), hit('20', 8)];
    const span = spanOf(pins, 5, 10, false, 0.3);
    expect(span).not.toBeNull();
    expect([span!.from.id, span!.to.id]).toEqual(['13', '20']);
    expect(span!.toArc - span!.fromArc).toBeCloseTo(6, 6);
  });

  it('has nothing to place with one point, or with two on the same spot', () => {
    expect(spanOf([hit('only', 4)], 4, 10, false, 0.3)).toBeNull();
    expect(spanOf([hit('a', 4), hit('b', 4.1)], 4, 10, false, 0.3)).toBeNull();
  });
});

describe('the working edge the hand is on', () => {
  // long-curve-1's caps, off `main.ts`'s own drawer: the two tight ends of the stick. Held on
  // the near long side, the far one is past a cap and must not be reached.
  const stick = stickFor('long-curve-1');
  const L = stick.length;
  const CAPS = [[0.9, 2.5], [29, 33]] as const;
  const reachFrom = (hold: number) => reachOf(hold, L, CAPS);

  it('leaves a point on the shaper’s far side out of the span, and still calls it touching', () => {
    // Held at 10, on the edge running 2.5 → 29. The point at 40 is on the other long side.
    const hits = [hit('near-end', 6), hit('far-end', 24), hit('other-side', 40)];
    const span = spanOf(hits, 10, L, true, 0.3, reachFrom(10));
    expect(span).not.toBeNull();
    expect([span!.from.id, span!.to.id]).toEqual(['near-end', 'far-end']);
    // `touchingPoints` is what names them, and it is untouched: all three are still touching.
    expect(hits).toHaveLength(3);
  });

  it('draws a stretch of the edge, not the way round the loop', () => {
    // The failure this exists for, measured on the DRAWN RUN: which hits are chosen says
    // nothing about what gets drawn, and asserting on the pair alone is what let the
    // long-way-round bug through the first time.
    const hits = [hit('near-end', 6), hit('far-end', 24), hit('other-side', 40)];
    const span = spanOf(hits, 10, L, true, 0.3, reachFrom(10))!;
    const at = [stickPointAt(stick, span.fromArc), stickPointAt(stick, span.toArc)] as [Point, Point];
    const { segments } = placeOnStick(stick, span.fromArc, span.toArc, at[0], at[1]);
    const drawn = flatten({ start: at[0], segments }, 0.01);
    const run = drawn.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - drawn[i]!.x, p.y - drawn[i]!.y), 0);
    // 6 → 24 of shaper, at its own size. Unbounded it would have reached 40 and gone round.
    expect(run).toBeGreaterThan(17);
    expect(run).toBeLessThan(19);
  });

  it('has nothing to place when the hand is on a cap, or alone on its edge', () => {
    expect(reachFrom(1.5)).toEqual({ back: 0, forward: 0 });
    expect(spanOf([hit('a', 6), hit('b', 24)], 1.5, L, true, 0.3, reachFrom(1.5))).toBeNull();
    // Held on the near edge with the only other touched point past a cap: one point is not two.
    expect(spanOf([hit('here', 10), hit('other-side', 40)], 10, L, true, 0.3, reachFrom(10))).toBeNull();
  });
});

describe('spanAcross', () => {
  // Pinned points are named, so the run through them is the shortest stretch that passes all of
  // them — where the hand happens to hold the outline does not come into it.
  it('takes the short way round a closed shaper, not the way past the hand', () => {
    const span = spanAcross([hit('before', 19), hit('after', 1)], 20, true, 0.3);
    expect(span).not.toBeNull();
    // Two inches across the shaper's own start, not the eighteen the other way.
    expect([span!.from.id, span!.to.id]).toEqual(['before', 'after']);
    expect([span!.fromArc, span!.toArc]).toEqual([19, 21]);
  });

  it('opens the window at the widest gap, so a third pin between the two is passed through', () => {
    const span = spanAcross([hit('13', 2), hit('11', 5), hit('20', 8)], 40, true, 0.3);
    expect([span!.from.id, span!.to.id]).toEqual(['13', '20']);
    expect(span!.toArc - span!.fromArc).toBeCloseTo(6, 6);
  });

  it('cannot wrap an open shaper, and has nothing to place with one pin or two on one spot', () => {
    const open = spanAcross([hit('a', 1), hit('b', 9)], 10, false, 0.3);
    expect([open!.fromArc, open!.toArc]).toEqual([1, 9]);
    expect(spanAcross([hit('only', 4)], 10, true, 0.3)).toBeNull();
    expect(spanAcross([hit('a', 4), hit('b', 4.1)], 10, true, 0.3)).toBeNull();
  });
});
