import { expect, it } from 'vitest';
import { CPG_JACKETS } from '../../src/draft/cpg/jackets';
import { construct } from '../../src/draft/cpg/jackets/construction';
import { crossingY, splitRunAt } from '../../src/geom/split';
import { dist } from '../../src/geom/vec';
import { lengthTo, edgeLength } from '../../src/geom/arclen';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { dress } from '../../src/drape/dress';

const key = 'cpg-dress-coat';
const d = construct(28, CPG_JACKETS.find(j => j.key === key)!.exampleMeasures);
const p = Object.fromEntries(d.table.map(q => [q.id, q.at]));

it('keeps the printed body grid and marks both scye steps', () => {
  for (let i = 1; i <= 59; i++) expect(p[i], String(i)).toBeDefined();
  expect(dist(p.O!, p[1]!)).toBe(9);
  expect(dist(p.A!, p[14]!)).toBe(21.5);
  expect(dist(p[13]!, p[17]!)).toBe(3.25);
  expect(p[21]!.y - p[31]!.y).toBe(0.25);
  expect(dist(p[31]!, p[32]!)).toBe(0.5);
  const back = d.paths.back!.segments, side = d.paths.sidebody!.segments;
  expect(back.slice(2, 4).map(s => s.to)).toEqual([p[31], p[34]]);
  expect(side[0]).toEqual(back[3]);
  expect(side.slice(-2)).toEqual([{ kind: 'line', to: p[32] }, { kind: 'line', to: p[31] }]);
  expect(side.at(-3)!.to.x).toBeGreaterThan(p[32]!.x);
  expect(side.at(-3)!.to.y).toBeLessThan(p[32]!.y);
  const front = d.paths.forepart!.segments;
  expect(side[5]!.to).toEqual(p[30]);
  expect(front[3]!.to).toEqual(p[30]);
  expect(side[6]!.to).toEqual({ ...p[30], x: p[30]!.x - 0.25 });
  expect(front[2]!.to).toEqual({ ...p[30], x: p[30]!.x + 0.25 });
  expect(side[4]!.to.x).toBeLessThan(front[4]!.to.x);
  expect(front.at(-4)!.to).toEqual(p[53]);
  expect(front.at(-2)!.to).toEqual(p[50]);
  expect(dist(p[48]!, p[50]!)).toBeCloseTo(0.75);
});

it('hollows the sidebody below 34 and returns smoothly to 37', () => {
  const seam = { start: p[34]!, segments: [d.paths.sidebody!.segments[1]!] };
  const at = (y: number) => splitRunAt(seam, crossingY(seam, y)!).point;
  const hollow = at(p[34]!.y - 2.5);
  expect(hollow.x).toBeLessThan(p[37]!.x);
  expect(at(p[37]!.y + 1).x).toBeGreaterThan(hollow.x);
  expect(at(p[37]!.y + 0.1).x).toBeCloseTo(p[37]!.x, 3);
});

it('walks the skirt top and leaves the front beyond the waist dart free', () => {
  const waist = { start: p[42]!, segments: [d.paths.forepart!.segments[6]!] };
  const skirt = { start: p[38]!, segments: [d.paths.skirt!.segments[0]!] };
  const side = { start: p[38]!, segments: [d.paths.sidebody!.segments[3]!] };
  expect(edgeLength(waist) - lengthTo(waist, p[43]!)).toBeCloseTo(5.75, 4);
  expect(lengthTo(waist, p[43]!) - lengthTo(waist, p[44]!)).toBeCloseTo(0.5, 4);
  expect(edgeLength(skirt)).toBeCloseTo(edgeLength(side) + lengthTo(waist, p[44]!) - 0.5 + 0.75, 4);
  expect(d.table.find(q => q.id === '41')!.part).toBe('skirt');
  expect(d.waistCuts!.skirt!.mouthA).toEqual(p[41]);
  expect(d.waistCuts!.skirt!.mouthB).toEqual(p[46]);
  expect(p[46]!.x).toBeCloseTo(p[42]!.x, 8);
  expect(p[46]!.y).toBeLessThan(p[42]!.y);
  expect(lengthTo(skirt, p[46]!) - lengthTo(skirt, p[41]!)).toBeCloseTo(0.75, 4);
  expect(dist(p[57]!, p[59]!)).toBe(1);
});

it('sews three wedges, matches the collar and displays two rows of show buttons', () => {
  const g = drapeGarment(key);
  const { plan, buttonMarks, pockets } = g;
  expect(buttonMarks).toHaveLength(6);
  expect(buttonMarks!.some(q => q.buttonhole)).toBe(false);
  expect(pockets!.breast).toHaveLength(4);
  expect(pockets!.hip).toHaveLength(0);
  const seams = plan.seams.filter(s => s.a === 'collar' && s.b === 'forepart');
  expect(seams.map(s => s.join)).toEqual(['collar', 'gorge', 'gorge', 'gorge']);
  for (const seam of seams) expect(seam.lengthA).toBeCloseTo(seam.lengthB, 5);
  expect(plan.panels.find(q => q.label === 'forepart')!.darts).toHaveLength(2);
  expect(plan.panels.find(q => q.label === 'skirt')!.darts).toHaveLength(1);
  const mesh = buildMesh(plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  expect(new Set(mesh.faces).size).toBe(mesh.rest.length / 2);
  expect(dress(g.family, mesh, g.form, g.waist).start.every(Number.isFinite)).toBe(true);
}, 20000);
