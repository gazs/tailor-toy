/**
 * The Vincent vest's own checks: the sweeps land where the brief says, the seam pairs the
 * brief makes unequal are unequal by its figures, and the armhole holds one sign across
 * both joins.
 */

import { describe, expect, it } from 'vitest';
import type { Path } from '../../src/geom/types';
import { apply } from '../../src/geom/mat';
import { flatten } from '../../src/geom/path';
import { edgeLength } from '../../src/geom/arclen';
import { dist } from '../../src/draft/bookGeometry';
import {
  VINCENT_WAISTCOAT_EXAMPLE_MEASURES as m,
  draftVincentWaistcoat,
} from '../../src/draft/vincent/singleBreastedWaistcoat';
import { draftVincentWaistcoatPieces, vincentWaistcoatEase } from '../../src/draft/vincent/waistcoatPieces';
import { sewnAlong, vincentWaistcoatBreaks, vincentWaistcoatJoinSet } from '../../src/draft/vincent/waistcoatJoins';

const { points: p } = draftVincentWaistcoat(m);
const { edges } = draftVincentWaistcoatPieces(m);

/** Signed curvature along a polyline, sampled every `step` points. */
function curvatures(pts: readonly { x: number; y: number }[], step = 2): number[] {
  const k: number[] = [];
  for (let i = 2 * step; i < pts.length; i += step) {
    const a = pts[i - 2 * step]!;
    const b = pts[i - step]!;
    const c = pts[i]!;
    let dt = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
    while (dt > Math.PI) dt -= 2 * Math.PI;
    while (dt < -Math.PI) dt += 2 * Math.PI;
    const s = (dist(a, b) + dist(b, c)) / 2;
    if (s > 1e-9) k.push(dt / s);
  }
  return k;
}

const flips = (k: readonly number[]): number => {
  const signs = k.filter((v) => Math.abs(v) > 0.02).map(Math.sign);
  return signs.filter((v, i) => i > 0 && v !== signs[i - 1]).length;
};

describe('the sweeps', () => {
  it('put the neck point at front shoulder less ¼ less the back neck from C′, and ¾in more from D′', () => {
    const r = m.frontShoulder - 0.25 - dist(p['O'], p['A']);
    expect(dist(p['C′'], p['H′'])).toBeCloseTo(r, 9);
    expect(dist(p['D′'], p['H′'])).toBeCloseTo(r + 0.75, 9);
    // 9¾ and 10½ at the worked figures, Lesson 8's two sweeps.
    expect(r).toBeCloseTo(9.75, 9);
  });

  it('take G to K as the arc from O, so the over-shoulder loses about the depth of scye', () => {
    expect(dist(p['G'], p['K'])).toBeCloseTo(dist(p['G'], p['O']), 9);
    // Lesson 8: "the quantity registered from ¾ to A, viz., 9 inches".
    expect(dist(p['G'], p['K'])).toBeCloseTo(9, 1);
  });

  it('put the shoulder point on the over-shoulder arc, ¼in short of the back shoulder from H′', () => {
    expect(dist(p['C′'], p['I′'])).toBeCloseTo(m.overShoulder - 0.25 - dist(p['G'], p['K']), 9);
    expect(dist(p['H′'], p['I′'])).toBeCloseTo(dist(p['B'], p['J']) - 0.25, 9);
    expect(p['I′'].x).toBeLessThan(p['C′'].x);
  });
});

describe('the seam pairs', () => {
  it('make the back shoulder the longer, by the ¼in and the two shapes', () => {
    const back = edgeLength(edges['back shoulder']!);
    const fore = edgeLength(edges['forepart shoulder']!);
    expect(back - fore).toBeGreaterThan(0.2);
    expect(back - fore).toBeLessThan(0.35);
  });

  it('make the back side seam ½in longer below the waist than the forepart\'s', () => {
    expect(dist(p['L'], p['M']) - dist(p['B′'], p['N′'])).toBeCloseTo(0.5, 9);
  });
});

describe('the armhole', () => {
  it('crosses both joins and the centre back with no corner', () => {
    const b = vincentWaistcoatBreaks(m);
    expect(b.shoulderSeam).toBeLessThan(0.5);
    expect(b.sideSeam).toBeLessThan(0.5);
    expect(b.centreBackSeam).toBeLessThan(0.5);
  });

  it('bends one way only on each half', () => {
    for (const name of ['back scye', 'front scye']) {
      expect(flips(curvatures(flatten(edges[name]!))), `${name} keeps one sign`).toBe(0);
    }
  });

  it('holds one sign right round, with both seams sewn', () => {
    const set = vincentWaistcoatJoinSet(p, edges);
    const toShoulder = sewnAlong(set.shoulderSeam);
    const walk = [
      ...flatten(edges['back scye']! as Path).reverse(),
      ...flatten(edges['front scye']!).map((q) => apply(toShoulder, q)).slice(1),
    ];
    expect(flips(curvatures(walk))).toBe(0);
  });
});

describe('the finished garment', () => {
  it('finishes about 3in over the breast and 2in over the waist', () => {
    const e = vincentWaistcoatEase(m);
    expect(e.chestFinished - m.chest).toBeCloseTo(3.06, 1);
    expect(e.waistFinished - m.waist).toBeCloseTo(2, 6);
  });
});
