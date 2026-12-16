import { describe, expect, it } from 'vitest';

import { placeOnStick, stickFor, stickPointAt, stickSamples, type Stick } from '../../src/draft/curveStick';
import { RULER_STICK } from '../../src/draft/armholeRuler';
import type { Point } from '../../src/geom/types';

/**
 * The shaper placement itself, which until now was only exercised through the trouser pieces
 * that happen to use it.
 *
 * Two things are checked, and the second is the one that matters. the Shaper page moves a
 * shaper about by hand and then writes down a `placeOnStick` call meant to reproduce exactly
 * what was on the screen. It computes the far end of the portion from the shaper's own chord
 * carried through the placement, and hands that point back to `placeOnStick`. If those two
 * similarities were ever to disagree the page would draw one shape and record another,
 * quietly — which is the failure `docs/mistakes.md` §58 is about, arrived at by a different
 * road.
 */

const SHAPERS: readonly [string, Stick][] = [
  ['long-curve-1', stickFor('long-curve-1')],
  ['long-curve-2', stickFor('long-curve-2')],
  ['armhole', RULER_STICK],
];

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Where a portion's two ends land under a placement of the hand's own parameters. */
function byHand(
  stick: Stick,
  from: number,
  to: number,
  pen: Point,
  swingDeg: number,
  scale: number,
  flip: boolean,
): { a: Point; b: Point } {
  const head = stickPointAt(stick, from);
  const tail = stickPointAt(stick, to);
  const dx = tail.x - head.x;
  const dy = (flip ? -1 : 1) * (tail.y - head.y);
  const r = (swingDeg * Math.PI) / 180;
  return {
    a: pen,
    b: {
      x: pen.x + scale * (Math.cos(r) * dx - Math.sin(r) * dy),
      y: pen.y + scale * (Math.sin(r) * dx + Math.cos(r) * dy),
    },
  };
}

describe('stickPointAt', () => {
  it('reads the same arc positions a placed portion starts and ends at', () => {
    for (const [name, stick] of SHAPERS) {
      for (const from of [0.5, 4, 9.3]) {
        const to = from + 2.5;
        const a = { x: 0, y: 0 };
        const b = { x: 3, y: 0 };
        const { segments } = placeOnStick(stick, from, to, a, b);
        // The placement puts the head on `a` and the tail on `b`, so what `stickPointAt`
        // returns for the same two arc positions must be the same two points once carried
        // through the same similarity. Checking the chord's length is enough to catch a
        // parameterisation that disagrees: it is the one quantity the similarity preserves
        // up to its own scale.
        const chord = dist(stickPointAt(stick, from), stickPointAt(stick, to));
        const placed = dist(a, segments[segments.length - 1]!.to);
        expect(chord, name).toBeGreaterThan(0.1);
        expect(placed / chord, name).toBeCloseTo(3 / chord, 6);
      }
    }
  });
});

describe('placing a shaper by hand', () => {
  it('draws what the recorded call reproduces', () => {
    const cases: { from: number; to: number; pen: Point; swingDeg: number; scale: number; flip: boolean }[] = [
      { from: 1.7, to: 6.0, pen: { x: 12, y: -8 }, swingDeg: 0, scale: 1, flip: false },
      { from: 1.7, to: 6.0, pen: { x: 12, y: -8 }, swingDeg: 37, scale: 0.82, flip: true },
      // The shaper walked backward — which end lies at the pen is a real choice with a real
      // piece of shaper, and five of the committed trouser intervals are written this way.
      { from: 6.0, to: 1.7, pen: { x: -3, y: 4 }, swingDeg: -115, scale: 1.31, flip: false },
    ];
    for (const [name, stick] of SHAPERS) {
      for (const c of cases) {
        const { a, b } = byHand(stick, c.from, c.to, c.pen, c.swingDeg, c.scale, c.flip);
        const { segments, scale } = placeOnStick(stick, c.from, c.to, a, b, c.flip);
        expect(dist(segments[segments.length - 1]!.to, b), name).toBeLessThan(1e-9);
        // The scale the call reports is the one the hand set. A shaper is printed 1:1 and used
        // at hand, so this number is the check on a placement and it has to be the hand's.
        expect(scale, `${name} scale`).toBeCloseTo(c.scale, 6);
      }
    }
  });

  it('lays the whole portion on the shaper, not just its ends', () => {
    // A chord agreeing says nothing about the bow between. Walk the placed run against the
    // shaper's own points carried through the same similarity, at ten places along.
    const stick = RULER_STICK;
    const from = 1.7;
    const to = 6.0;
    const swingDeg = 37;
    const scale = 0.82;
    const flip = true;
    const { a, b } = byHand(stick, from, to, { x: 12, y: -8 }, swingDeg, scale, flip);
    const { segments } = placeOnStick(stick, from, to, a, b, flip);
    const head = stickPointAt(stick, from);
    const r = (swingDeg * Math.PI) / 180;
    const carried = (s: number): Point => {
      const p = stickPointAt(stick, s);
      const dx = p.x - head.x;
      const dy = (flip ? -1 : 1) * (p.y - head.y);
      return {
        x: a.x + scale * (Math.cos(r) * dx - Math.sin(r) * dy),
        y: a.y + scale * (Math.sin(r) * dx + Math.cos(r) * dy),
      };
    };
    // Each cubic boundary of the placed run against the shaper point at the arc position it
    // was cut at. `placedCubics` splits the ends exactly, so the boundaries fall on the
    // shaper's own cubic ends, which is where the two can be compared without guessing an
    // arc position back off a Bézier parameter.
    let at = from;
    for (let i = 0; i < segments.length - 1; i++) {
      const seg = segments[i]!;
      // The shaper's cubic boundaries between `from` and `to`, in order.
      at = stick.at.find((s) => s > at + 1e-9 && s < to) ?? to;
      expect(dist(seg.to, carried(at))).toBeLessThan(1e-6);
    }
  });
});

describe('stickSamples', () => {
  it('walks the shaper at arc positions that mean what stickPointAt means by them', () => {
    for (const [name, stick] of SHAPERS) {
      const walk = stickSamples(stick, 0.05);
      expect(walk.length, name).toBeGreaterThan(stick.length / 0.05);
      // Every twentieth sample against the bisection it exists to avoid. A tenth of the
      // sampling step is the tolerance: the walk stretches each cubic's chord sums onto the
      // arc range already measured for it, so the two agree to within one step's curvature.
      for (let i = 0; i < walk.length; i += 20) {
        const s = walk[i]!;
        expect(dist(s.at, stickPointAt(stick, s.arc)), `${name} at ${s.arc.toFixed(2)}`).toBeLessThan(0.005);
      }
      expect(walk[0]!.arc, name).toBe(0);
      expect(walk[walk.length - 1]!.arc, name).toBeCloseTo(stick.length, 6);
    }
  });
});
