import { jacketLayers } from '../../src/drape/dress';
import { buildMesh } from '../../src/drape/mesh';
import { expect, it } from 'vitest';
import { CPG_JACKETS } from '../../src/draft/cpg/jackets';
import { construct } from '../../src/draft/cpg/jackets/construction';
import { dist } from '../../src/geom/vec';
import { lengthTo } from '../../src/geom/arclen';
import { drapeGarment } from '../../src/drape/garments';

const key = 'cpg-morning-coat';
const d = construct(30, CPG_JACKETS.find(j => j.key === key)!.exampleMeasures);
const p = Object.fromEntries(d.table.map(q => [q.id, q.at]));
const front = d.paths.forepart!.segments, side = d.paths.sidebody!.segments;

it('uses the Diagram 30 divisions and steps without overlapping at 30', () => {
  for (let i = 1; i <= 57; i++) expect(p[i], String(i)).toBeDefined();
  expect(dist(p[19]!, p[29]!)).toBeCloseTo(1.25);
  expect(side[5]!.to).toEqual(p[30]);
  expect(front[3]!.to).toEqual(p[30]);
  expect(front[2]!.to.x - side[6]!.to.x).toBeCloseTo(0.5);
  expect(p[20]!.y - p[31]!.y).toBeCloseTo(0.25);
  expect(d.paths.back!.segments[3]).toEqual(side[0]);
  expect(side[0]!.to).toEqual(p[35]);
  expect(side.slice(-2).map(s => s.to)).toEqual([p[32], p[31]]);
  expect(dist(p[33]!, p[36]!)).toBeCloseTo(2 * dist(p[38]!, p[39]!));
});

it('carries the cutaway from 46 to 50 and shapes through 49', () => {
  expect(front[6]!.to).toEqual(p[45]);
  expect(front[7]!.to).toEqual(p[44]);
  expect(front.at(-2)!.to).toEqual(p[55]);
  expect(dist(p[53]!, p[55]!)).toBeCloseTo(0.75);
  expect(dist(p[45]!, p[46]!)).toBeCloseTo(0.5);
  expect(d.paths.skirt!.segments.map(s => s.to)).toEqual([p[46], p[50], p[49], p[37]]);
  expect(dist(p[37]!, p[50]!)).toBeCloseTo(dist(p[3]!, p[6]!) + 0.5);
  const waist = { start: p[41]!, segments: [front[6]!] };
  const { mouthA, mouthB } = d.waistCuts!.forepart;
  expect(lengthTo(waist, mouthB) - lengthTo(waist, mouthA)).toBeCloseTo(0.25, 4);
});

it('closes the waist dart, leaves the gorge uncut and sews the collar up the peak', () => {
  const { plan, pockets, buttonMarks } = drapeGarment(key);
  expect(buttonMarks).toHaveLength(1);
  expect(buttonMarks![0]!.x).toBeCloseTo(p[15]!.x);
  expect(pockets!.breast).toHaveLength(4);
  expect(pockets!.hip).toHaveLength(0);
  expect(plan.panels.find(q => q.label === 'forepart')!.darts).toHaveLength(1);
  expect(plan.panels.find(q => q.label === 'skirt')!.darts).toHaveLength(0);
  const seams = plan.seams.filter(s => s.a === 'collar' && s.b === 'forepart');
  expect(seams.map(s => s.join)).toEqual(['collar', 'gorge', 'gorge']);
  for (const seam of seams) expect(seam.lengthA).toBeCloseTo(seam.lengthB, 5);
});

it('keeps each cutaway on the same layer as its own buttoned front', () => {
  const g = drapeGarment(key);
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { frontLayer } = jacketLayers(mesh);
  for (const suffix of ['', ' mirrored']) {
    const waist = mesh.seams.filter(s => s.join === 'waistSeam' && s.a === 'forepart' + suffix);
    const [body, skirt] = waist.at(-1)!.pairs.at(-1)!;
    expect(frontLayer![skirt]).toBe(suffix ? 1 : 3);
    expect(frontLayer![skirt]).toBe(frontLayer![body]);
    const tail = mesh.seams.find(s => s.a === 'back' + suffix && s.b === 'skirt' + suffix)!;
    expect(tail.pairs.every(([, v]) => frontLayer![v] === 0)).toBe(true);
  }
});
