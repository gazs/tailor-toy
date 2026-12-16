/**
 * The armhole shaper's own checks.
 *
 * Two things, and the first is the important one: the curve as this repo walks it has to
 * reproduce the file's own `measured` block. That block is four independent measurements
 * recorded when the path was lifted from the PDF, and it is what caught a corrupt start
 * point once already (`docs/sources/shapers/armhole/README.md`). The PDF is the tailor's and
 * is not in the repo to re-extract from, so this is the only guard there is on the geometry
 * every jacket scye is to be drawn with — and it guards the walk, the y-flip and the
 * measuring instrument all at once.
 */

import { describe, expect, it } from 'vitest';
import curve from '../../docs/sources/shapers/armhole/curve.json';
import {
  RULER_LENGTH,
  RULER_UNDERARM,
  arcAfterPortion,
  arcTangentThrough,
  measureRun,
  placePortion,
  placeRulerPortion,
  rulerPointAt,
  rulerPortion,
} from '../../src/draft/armholeRuler';

import { flatten } from '../../src/geom/path';
import { closestOnPath } from '../../src/geom/intersect';
import type { Segment } from '../../src/geom/types';

const M = curve.measured;

describe('the armhole shaper, against the file it was lifted from', () => {
  it('is the length, turning and end chord the file records', () => {
    const whole = measureRun(rulerPortion(0, RULER_LENGTH));
    expect(RULER_LENGTH).toBeCloseTo(M.curveLength_in, 2);
    expect(whole.turnDeg).toBeCloseTo(M.turning_deg, 0);
    const a = rulerPointAt(0);
    const b = rulerPointAt(RULER_LENGTH);
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(M.chordBetweenEnds_in, 2);
  });

  it('splits at its lowest point into the two halves the file records', () => {
    // The file's halves are named back and front; this file puts the BACK end at s = 0.
    expect(RULER_UNDERARM).toBeCloseTo(M.backHalf.length_in, 2);
    const back = measureRun(rulerPortion(0, RULER_UNDERARM));
    const front = measureRun(rulerPortion(RULER_UNDERARM, RULER_LENGTH));
    expect(front.length).toBeCloseTo(M.frontHalf.length_in, 2);
    expect(back.turnDeg).toBeCloseTo(M.backHalf.turning_deg, 0);
    expect(front.turnDeg).toBeCloseTo(M.frontHalf.turning_deg, 0);
    expect(back.bulge).toBeCloseTo(M.backHalf.bulgeOffChord_in, 2);
    expect(front.bulge).toBeCloseTo(M.frontHalf.bulgeOffChord_in, 2);
  });

  it('holds one sign end to end, which is the rule it exists to enforce', () => {
    expect(measureRun(rulerPortion(0, RULER_LENGTH)).reversals).toBe(0);
  });
});

describe('placing a portion', () => {
  const a = { x: 3, y: 11 };
  const b = { x: 9.5, y: 14.25 };

  it('lands its ends on the two points and scales uniformly', () => {
    const { points, scale } = placePortion(4, 11, a, b);
    const head = points[0]!;
    const tail = points[points.length - 1]!;
    expect(Math.hypot(head.x - a.x, head.y - a.y)).toBeLessThan(1e-9);
    expect(Math.hypot(tail.x - b.x, tail.y - b.y)).toBeLessThan(1e-9);
    // A similarity, so every length goes up by the same factor and the shape is untouched.
    // 5 places, not more: the portion is a polyline at `STEP_IN`, so it chords the curve very
    // slightly short of its true arc.
    expect(measureRun(points).length).toBeCloseTo(7 * scale, 5);
    // To a tenth of a degree: `measureRun` reads headings over a window in POINTS, and the
    // placed portion is longer than the unplaced one, so the two are not sampled identically.
    expect(Math.abs(measureRun(points).turnDeg - measureRun(rulerPortion(4, 11)).turnDeg)).toBeLessThan(0.1);
  });

  it('turns the shaper over without changing its shape', () => {
    const asDrawn = measureRun(placePortion(4, 11, a, b, false).points);
    const over = measureRun(placePortion(4, 11, a, b, true).points);
    expect(Math.abs(over.turnDeg - asDrawn.turnDeg)).toBeLessThan(0.1);
    expect(over.bulge).toBeCloseTo(asDrawn.bulge, 6);
  });
});

describe('a circle at the underarm, and the shaper above it', () => {
  it('leaves the join in the direction it is given and lands on the far point', () => {
    const from = { x: 2, y: 1 };
    const to = { x: 3.4, y: 2.6 };
    const arc = arcTangentThrough(from, { x: 1, y: 0 }, to)!;
    expect(arc).not.toBeNull();
    const pts = arc.points;
    expect(Math.hypot(pts[0]!.x - from.x, pts[0]!.y - from.y)).toBeLessThan(1e-9);
    const tail = pts[pts.length - 1]!;
    expect(Math.hypot(tail.x - to.x, tail.y - to.y)).toBeLessThan(1e-6);
    // Leaves along +x. A chord taken a hundredth of an inch out lies half that hundredth's
    // worth of turn off the heading, so it is checked against the arc's own bend, not zero.
    const step = pts[Math.round(0.01 / 0.005)]!;
    expect(Math.atan2(step.y - from.y, step.x - from.x)).toBeCloseTo(0.01 / (2 * arc.radius), 4);
  });

  it('takes its radius from the heading and the far point, with nothing free', () => {
    // A quarter circle of radius 2 about the origin, leaving (2,0) straight up.
    const arc = arcTangentThrough({ x: 2, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 })!;
    expect(arc.radius).toBeCloseTo(2, 9);
    expect(arc.turnDeg).toBeCloseTo(90, 9);
  });

  it('separates a shaper portion from an arc tacked on tangentially at its end', () => {
    const placed = placePortion(11, 16, { x: 0, y: 0 }, { x: 5, y: 3 });
    const shaper = placed.points;
    const end = shaper[shaper.length - 1]!;
    const prev = shaper[shaper.length - 2]!;
    const len = Math.hypot(end.x - prev.x, end.y - prev.y);
    const dir = { x: (end.x - prev.x) / len, y: (end.y - prev.y) / len };
    const radius = 1;
    const cx = end.x - dir.y * radius;
    const cy = end.y + dir.x * radius;
    const a0 = Math.atan2(end.y - cy, end.x - cx);
    const tail = Array.from({ length: 300 }, (_, i) => {
      const t = a0 + (1.2 * (i + 1)) / 300;
      return { x: cx + radius * Math.cos(t), y: cy + radius * Math.sin(t) };
    });

    const split = arcAfterPortion([...shaper, ...tail], placed.scale);
    expect(split).not.toBeNull();
    expect(split!.arcAtStart).toBe(false);
    // Within a tenth of an inch: the join is swept in steps, and the radius the construction
    // hands back is very sensitive to where the join lands — which is the point of sweeping it.
    expect(Math.abs(split!.radius - radius)).toBeLessThan(0.05);
    // Same reason: a join a step early or late trades a little turn between the two pieces.
    expect(Math.abs(split!.turnDeg - (1.2 * 180) / Math.PI)).toBeLessThan(2);
    expect(split!.maxOff).toBeLessThan(0.02);
  });
});

describe('placeRulerPortion — the drawing form', () => {
  const a = { x: 1, y: 2 };
  const b = { x: 4, y: 7 };

  it('lands its ends on the two points and agrees with the polyline placement along the way', () => {
    const drawn = placeRulerPortion(1.7, 6.0, a, b, true);
    const walked = placePortion(1.7, 6.0, a, b, true);
    const last = drawn.segments[drawn.segments.length - 1]!.to;
    expect(last.x).toBeCloseTo(b.x, 9);
    expect(last.y).toBeCloseTo(b.y, 9);
    expect(drawn.scale).toBeCloseTo(walked.scale, 3);
    // Every walked point on the drawn cubics — point-to-segment, never nearest vertex.
    const path = { start: a, segments: drawn.segments };
    for (const q of walked.points) expect(closestOnPath(path, q).dist).toBeLessThan(1e-3);
  });

  it('walks the shaper the other way about when from is past to', () => {
    const fwd = placeRulerPortion(1.7, 6.0, a, b);
    const back = placeRulerPortion(6.0, 1.7, a, b);
    expect(fwd.scale).toBeCloseTo(back.scale, 9);
    const mid = (r: { segments: Segment[] }) => flatten({ start: a, segments: r.segments });
    // Same chord, different curve: the two bulge to opposite sides of it.
    const side = (q: { x: number; y: number }) => Math.sign((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x));
    const f = mid(fwd), k = mid(back);
    expect(side(f[Math.floor(f.length / 2)]!)).not.toBe(side(k[Math.floor(k.length / 2)]!));
  });
});
