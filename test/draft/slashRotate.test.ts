/**
 * The slash-and-rotate mechanism, on a shape with no book behind it.
 *
 * `mullerWaistcoat.test.ts` covers what step 9 does to a real pattern. What is
 * here is the half that has no caller yet: that the cut closes toward the end the
 * caller names, in both directions. That is the parameter the Müller draft cannot
 * exercise — both its armholes run shoulder-first — and a second draft drawing its
 * edge the other way round is the likeliest way this gets used wrong.
 */

import { describe, expect, it } from 'vitest';
import { arrivalAfter, slashFor } from '../../src/draft/slashRotate';
import { apply } from '../../src/geom/mat';
import { endTangent } from '../../src/geom/path';
import { dist } from '../../src/geom/vec';
import type { Path, Point } from '../../src/geom/types';

/** A quarter-circle-ish bow from (0,0) out to (10,0), bulging up. */
const EDGE: Path = { start: { x: 0, y: 0 }, segments: [{ kind: 'cubic', c1: { x: 2, y: 4 }, c2: { x: 8, y: 4 }, to: { x: 10, y: 0 } }] };

/** Well below the bow, so the perpendicular foot lands near the middle of it. */
const PIVOT = { x: 5, y: -6 };

const CLOSE_BY = 0.5;

/**
 * How far the point is from the edge's start. The swing is half a centimetre on a
 * ten-unit bow, so "moved toward the start" and "got nearer the start" are the
 * same statement at this scale, and this needs no arc-length machinery to say it.
 */
const fromStart = (p: Point): number => dist(p, EDGE.start);

describe('slashFor', () => {
  it('puts the foot on the edge, perpendicular from the pivot', () => {
    const s = slashFor(PIVOT, EDGE, CLOSE_BY, 'start');
    // Perpendicular means nearest, so no sample along the edge beats it.
    for (let t = 0; t <= 1; t += 0.02) {
      const at = { x: 10 * t, y: 0 };
      expect(Math.hypot(at.x - PIVOT.x, at.y - PIVOT.y)).toBeGreaterThanOrEqual(s.radius - 1e-9);
    }
    expect(s.pivot).toEqual(PIVOT);
  });

  it('turns the stated amount, measured as an arc at the cut’s own radius', () => {
    const s = slashFor(PIVOT, EDGE, CLOSE_BY, 'start');
    expect(Math.abs(s.angle) * s.radius).toBeCloseTo(CLOSE_BY, 12);
  });

  it('closes toward whichever end is named, and the two are opposite turns', () => {
    const toStart = slashFor(PIVOT, EDGE, CLOSE_BY, 'start');
    const toEnd = slashFor(PIVOT, EDGE, CLOSE_BY, 'end');
    expect(Math.sign(toStart.angle)).toBe(-Math.sign(toEnd.angle));

    // The test that matters: the foot travels the way it was told to.
    const was = fromStart(toStart.foot);
    expect(fromStart(apply(toStart.swing, toStart.foot))).toBeLessThan(was);
    expect(fromStart(apply(toEnd.swing, toEnd.foot))).toBeGreaterThan(was);
  });

  it('refuses a pivot sitting on the edge, rather than picking a direction for it', () => {
    expect(() => slashFor(EDGE.start, EDGE, CLOSE_BY, 'start')).toThrow(/no cut/);
  });
});

describe('arrivalAfter', () => {
  it('carries the edge’s own arrival round by the swing, rather than re-deriving it', () => {
    const s = slashFor(PIVOT, EDGE, CLOSE_BY, 'start');
    const before = endTangent(EDGE.start, EDGE.segments);
    const after = arrivalAfter(EDGE, s);
    // A rotation: same length, turned by the swing's own angle.
    expect(Math.hypot(after.x, after.y)).toBeCloseTo(Math.hypot(before.x, before.y), 9);
    const turned = Math.atan2(after.y, after.x) - Math.atan2(before.y, before.x);
    expect(turned).toBeCloseTo(s.angle, 9);
  });
});
