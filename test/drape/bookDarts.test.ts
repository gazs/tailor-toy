import { expect, it } from 'vitest';
import { dist } from '../../src/geom/vec';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';

it.each([
  ['mtoc-evening-dress-coat', [0.25, 0.25]],
  ['first-course-lounge-jacket', [0.5, 0.25]],
  ['vincent-lounge-jacket', [0.75]],
  ['mtoc2-no1-dress-jacket', [7 / 16, 0.5]],
] as const)('keeps the drafted waist suppression on both halves of %s', (key, widths) => {
  const g = drapeGarment(key);
  const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  for (const label of ['forepart', 'forepart mirrored']) {
    const panel = g.plan.panels.find(p => p.label === label)!;
    const darts = panel.darts.filter(d => d.waist !== undefined);
    expect(darts).toHaveLength(widths.length);
    const seams = mesh.seams.filter(s => s.a === label && s.join === 'dart');
    for (const [i, dart] of darts.entries()) {
      const a = panel.points[dart.waist!]!, b = panel.points[dart.to - (dart.waist! - dart.from)]!;
      expect(dist(a, b)).toBeCloseTo(widths[i]!, 7);
      expect(seams[i]!.pairs.some(([u, v]) =>
        Math.abs(Math.hypot(mesh.rest[2*u]! - mesh.rest[2*v]!, mesh.rest[2*u+1]! - mesh.rest[2*v+1]!) - widths[i]!) < 1e-6
      )).toBe(true);
    }
  }
});

it.each(['mtoc-lounge-jacket', 'mtoc-west-end-sb-lounge', 'mtoc-db-overcoat', 'mtoc-single-breasted-blazer',
  'first-course-lounge-jacket', 'vincent-lounge-jacket', 'mtoc-dinner-jacket', 'mtoc-db-dinner-jacket',
  'mtoc-shawl-dinner-jacket', 'mtoc-reefer-jacket'])('shares the actual dart tip with the undersleeve on %s', key => {
  const { plan } = drapeGarment(key);
  for (const label of ['forepart', 'forepart mirrored']) {
    const panel = plan.panels.find(p => p.label === label)!;
    const dart = panel.darts.find(d => d.junction !== undefined)!;
    expect(panel.points[dart.apex!]).toEqual(panel.points[dart.junction!]);
    const seam = plan.seams.find(s => s.join === 'armhole' && s.a === label && s.b.startsWith('undersleeve'))!;
    expect(seam.marks?.some(i => seam.pairs[i]![0] === dart.junction)).toBe(true);
  }
});

it.each(['mtoc-morning-coat', 'mtoc-evening-dress-coat', 'mtoc-dinner-jacket', 'mtoc-db-dinner-jacket', 'mtoc-shawl-dinner-jacket',
  'mtoc-reefer-jacket', 'mtoc-db-overcoat', 'mtoc2-no1-dress-jacket'])('closes the neck wedge under one collar stitch on %s', key => {
  const { plan } = drapeGarment(key);
  for (const label of ['forepart', 'forepart mirrored']) {
    const panel = plan.panels.find(p => p.label === label)!;
    const wedge = panel.darts.find(d => d.waist === undefined)!;
    const runs = plan.seams.filter(s => s.join === 'collar' && s.b === label);
    expect(runs).toHaveLength(2);
    const [stand, inner] = runs[0]!.pairs.at(-1)!;
    expect(inner).toBe(wedge.to);
    expect(runs[1]!.pairs[0]).toEqual([stand, wedge.from]);
    expect(wedge.apex).toBe((wedge.from + wedge.to) / 2);
    expect(runs.flatMap(s => s.pairs).some(([, i]) => i > wedge.from && i < wedge.to)).toBe(false);
    const seam = plan.seams.find(s => s.join === 'dart' && s.a === label && s.pairs[0]![0] === wedge.from)!;
    expect(seam.pairs.at(-1)).toEqual([wedge.apex! - 1, wedge.apex! + 1]);
  }
});

it('places the Section B shawl dart just beyond the crease, crossing back into the chest', () => {
  const g = drapeGarment('mtoc-shawl-dinner-jacket');
  const front = g.plan.panels.find(p => p.label === 'forepart')!;
  const dart = front.darts.find(d => d.waist === undefined)!;
  const [foot, neck] = g.folds!.forepart![0]!;
  const across = (i: number) => {
    const p = front.points[i]!;
    return p.x - neck!.x - (p.y - neck!.y) * (foot!.x - neck!.x) / (foot!.y - neck!.y);
  };
  // The plate shows about half an inch between the crease and the mouth.
  expect(across(dart.to)).toBeGreaterThan(0);
  expect(across(dart.from)).toBeLessThan(0.75);
  expect(across(dart.apex!)).toBeLessThan(0);
});

it('spreads the evening coat skirt ease along both tails without a mid-seam tuck', () => {
  const g = drapeGarment('mtoc-evening-dress-coat');
  const { seams, rest } = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const length = (a: number, b: number) =>
    Math.hypot(rest[2*a]! - rest[2*b]!, rest[2*a+1]! - rest[2*b+1]!);
  for (const side of ['', ' mirrored']) {
    const { pairs } = seams.find(s => s.a === 'back' + side && s.b === 'skirt' + side)!;
    for (let i = 1; i < pairs.length; i++) {
      const [a, b] = pairs[i-1]!, [c, d] = pairs[i]!;
      expect(Math.abs(length(a, c) - length(b, d))).toBeLessThan(0.01);
    }
  }
});
