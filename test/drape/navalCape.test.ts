import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { capeButtonLine, jacketLayers } from '../../src/drape/dress';
import { cutTopcollar } from '../../src/drape/facing';
import { clothLayout } from '../../src/drape/onTheCloth';
import { seamBending } from '../../src/drape/seamBending';

it('sews both sides, four collar runs, both folds and the four fastenings', () => {
  const { plan } = drapeGarment('mtoc2-naval-cape');
  expect(plan.panels).toHaveLength(6);
  expect(plan.ties[0]?.at).toHaveLength(4);
  expect(plan.seams.filter((s) => s.join === 'centreFold')).toHaveLength(2);
  expect(plan.seams.filter((s) => s.join === 'collar')).toHaveLength(4);
  const sides = plan.seams.filter((s) => s.join === 'sideSeam');
  expect(sides).toHaveLength(2);
  for (const seam of sides) {
    expect(seam.evenStitches).toBe(true);
    expect(seam.marks).toHaveLength(1);
    expect(seam.construction?.kind).toBe('pressedOpen');
  }
  for (const s of plan.seams) {
    expect(s.pairs.length).toBeGreaterThan(1);
    expect(Math.abs(s.lengthA - s.lengthB), s.join).toBeLessThan(0.5);
  }
  const width = (name: string) =>
    Math.max(...plan.panels.find((p) => p.label === name)!.points.map((q) => Math.abs(q.x)));
  expect(width('front mirrored') - width('front')).toBeCloseTo(1.5);
});


it.each([0.375, 0.5, 0.75])(
  'anchors both collar rolls on the fold and matches the working buttons at %s',
  (spacing) => {
    const g = drapeGarment('mtoc2-naval-cape');
    const m = buildMesh(g.plan, g.creases, spacing, g.folds);
    const sides = m.seams.filter(s => s.join === 'sideSeam');
    const bends = seamBending(sides);
    expect(bends).toHaveLength(2);
    for (const bend of bends) {
      expect(bend.restAngle).toBe(0);
      expect(bend.multiplier).toBeGreaterThan(2);
    }
    const layers = jacketLayers(m);
    const centre = m.seams.find((s) => s.join === 'centreFold' && s.a === 'collar')!;
    expect(centre.pairs.some((pair) => pair.every((v) => m.foldEdges.some(([a]) => a === v)))).toBe(true);
    expect(layers.collarShoulders?.length).toBeGreaterThan(0);
    const { uv } = clothLayout(m, g.grain, 1, g.waist);
    const top = cutTopcollar(m, layers.faced!, uv);
    expect(top?.roll?.length).toBeGreaterThan(0);
    const row = capeButtonLine(m)!;
    const pairs = m.seams.find((s) => s.join === 'fastening')!.pairs;
    expect(pairs).toHaveLength(4);
    pairs.forEach(([a, b], i) => {
      expect(row(a)).toBeCloseTo(0);
      expect(row(b)).toBeCloseTo(0);
      expect(g.buttonMarks![i]!.x).toBeCloseTo(m.rest[2 * a]!);
      expect(g.buttonMarks![i]!.y).toBeCloseTo(m.rest[2 * a + 1]!);
    });
  },
);
