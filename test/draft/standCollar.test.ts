import { MTOC2_NO1_DRESS_JACKET_MODULE as no1 } from '../../src/draft/mtoc2/no1DressJacketModule';
import { flipPoint } from '../../src/draft/pieces';
import { signedArea } from '../../src/geom/path';
import { expect, it } from 'vitest';
import { CPG_UNIFORMS } from '../../src/draft/cpg/uniforms';
import { drapeGarment } from '../../src/drape/garments';
import { dist } from '../../src/geom/vec';

const keys = ['cpg-clerical-frock-coat', 'cpg-patrol-jacket', 'cpg-army-no1-jacket'];

it.each(keys)('draws Section A on the fold for %s', key => {
  const mod = CPG_UNIFORMS.find(m => m.key === key)!;
  for (const standHeight of [1.75, 2, 2.25]) {
    const measures = { ...mod.exampleMeasures, collar: 16, standHeight };
    expect(mod.validate(measures)).toEqual([]);
    const points = mod.points(measures);
    const at = (i: number) => points.find(p => p.id === 'A' + i)!.at;
    expect(dist(at(0), at(1))).toBeCloseTo(8);
    expect(dist(at(1), at(2))).toBeCloseTo(standHeight);
    expect(dist(at(3), at(5))).toBeCloseTo(standHeight);
    expect(at(3).y - at(0).y).toBeCloseTo(0.75);
    expect(at(4).x - at(5).x).toBeCloseTo(0.375);
    expect(mod.draft(measures).pieces.some(p => p.label === 'collar')).toBe(true);
  }
  for (const standHeight of [1.5, 1.625, 2.5])
    expect(mod.validate({ ...mod.exampleMeasures, standHeight })).not.toEqual([]);
});

it.each(keys)('walks the stand to the shoulder and front of %s', key => {
  const { plan } = drapeGarment(key, { cpgStandHeight: 2 });
  const joins = plan.seams.filter(s => s.a === 'collar' && s.join === 'collar');
  expect(joins.map(s => s.b)).toEqual(expect.arrayContaining(['back', 'forepart']));
  for (const seam of joins) expect(seam.lengthA).toBeCloseTo(seam.lengthB, 4);
  const fold = plan.seams.find(s => s.a === 'collar' && s.join === 'centreBackSeam')!;
  expect(fold.lengthA).toBeCloseTo(2);
});

it('keeps the Army preview at the paper width and fastens the stand at 36', () => {
  const key = 'cpg-army-no1-jacket';
  const mod = CPG_UNIFORMS.find(m => m.key === key)!;
  const { plan } = drapeGarment(key);
  const points = mod.points(mod.exampleMeasures);
  const at = (id: string) => points.find(p => p.id === id)!.at;
  const collar = plan.panels.find(p => p.label === 'collar')!;
  const front = plan.panels.find(p => p.label === 'forepart')!;
  const neck = plan.seams.filter(s => s.a === 'collar' && s.b === 'forepart' && s.join === 'collar');
  expect(neck).toHaveLength(2);
  const [a, b] = neck.at(-1)!.pairs.at(-1)!;
  expect(collar.points[a]!.y).toBeCloseTo(-0.75);
  expect(collar.points[a]!.x).toBeCloseTo(dist(at('A0'), at('A1')), 6);
  expect(front.points[b]!.x).toBeCloseTo(at('36').x, 6);
  expect(dist(at('36'), at('37'))).toBeCloseTo(1);
  expect(plan.seams.some(s => s.a === 'collar' && s.join === 'fastening')).toBe(true);
});

it('includes the net Section A stand in the No. 1 paper pattern and marks its fold', () => {
  for (const [neck, standHeight] of [[15, 1.75], [16, 2.25]] as const) {
    const m = { ...no1.exampleMeasures, neck, standHeight };
    expect(no1.validate(m)).toEqual([]);
    const draft = no1.draft(m);
    const path = draft.pieces.find(p => p.label === 'collar')!.path;
    const points = no1.points(m);
    const at = (i: number) => flipPoint(points.find(p => p.id === 'A' + i)!.at);
    expect(signedArea(path)).toBeGreaterThan(0);
    expect(path.segments.at(-1)!.to).toEqual(path.start);
    expect(path.segments.map(s => s.to)).toEqual(expect.arrayContaining([at(1), at(2), at(3), at(5)]));
    expect(dist(at(0), at(1))).toBeCloseTo(neck / 2);
    expect(dist(at(0), at(3))).toBeCloseTo(0.75);
    expect(dist(at(3), at(5))).toBeCloseTo(standHeight);
    expect(dist(at(1), at(2))).toBeCloseTo(standHeight);
    for (const marks of [draft.annotations, no1.skeleton(m)])
      expect(marks).toContainEqual({ kind: 'guide', role: 'fold', a: at(1), b: at(2) });
  }
  for (const standHeight of [1.5, 2.5])
    expect(no1.validate({ ...no1.exampleMeasures, standHeight })).not.toEqual([]);
});
