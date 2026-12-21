import { expect, it } from 'vitest';
import { collarPattern, fitCollar } from '../../src/drape/automaticCollar';
import { jacketLayers, IN, dress, turnFolds } from '../../src/drape/dress';
import { cutTopcollar } from '../../src/drape/facing';
import { drapeGarment } from '../../src/drape/garments';
import { garmentMesh } from '../../src/drape/garmentCache';
import { clothLayout } from '../../src/drape/onTheCloth';
import { CM_PER_IN } from '../../src/units';

function prepare(key: string, resolution: number | 'comparison' = .5) {
  const g = drapeGarment(key);
  const { mesh } = garmentMesh(g, true, resolution);
  const jacket = jacketLayers(mesh, key === 'mtoc-lounge-jacket');
  const layout = clothLayout(mesh, g.grain, g.plan.units === 'cm' ? 1 / CM_PER_IN : 1, g.waist, g.sleeveMatch);
  const top = jacket.faced && cutTopcollar(mesh, jacket.faced, layout.uv);
  const pattern = top && jacket.collarLayer && collarPattern(mesh, jacket.collarLayer, top);
  return { g, mesh, layer: jacket.collarLayer, pattern };
}

it.each(['mtoc-lounge-jacket', 'lab-lounge-jacket', 'cpg-sb-jacket', 'mtoc-shawl-dinner-jacket',
  'muller-roll-collar-jacket-sleeved', 'mtoc2-naval-cape', 'cpg-raglan-overcoat'])(
  '%s finds both free edges and the shoulder marks from the sewing plan', key => {
    const { mesh, pattern, layer } = prepare(key);
    expect(pattern?.sides).toHaveLength(2);
    for (const { hem, roll, station, edge } of pattern!.sides) {
      expect(hem.length).toBeGreaterThan(2);
      expect(edge.at(-1)).toBeGreaterThan(station);
      expect(station).toBeGreaterThan(0);
      expect(roll.every(v => layer![v] === 0)).toBe(true);
      expect(hem.every(v => layer![v]! > 0)).toBe(true);
      expect(hem.slice(0,-1).every(v => !pattern!.locked.has(v))).toBe(true);
    }
    expect(jacketLayers(mesh, false, true).collarLayer).toBeUndefined();
  }, 30000);

it.each(['muller-basic-shirt', 'cpg-patrol-jacket', 'mtoc2-no1-dress-jacket'])(
  '%s has no turned coat fall', key => {
    expect(prepare(key).pattern).toBeUndefined();
  }, 30000);

it('fits a lifted fall on the comparison mesh without changing the original or moving stitches', () => {
  const { mesh, g, layer, pattern } = prepare('mtoc-lounge-jacket', 'comparison');
  const { start } = dress(g.family, mesh, g.form, g.waist);
  turnFolds(mesh, g.form, start, true);
  const pose = Float32Array.from(start, x => x * IN);
  const original = pose.slice(), rest = mesh.rest.slice();
  const fit = fitCollar(mesh, layer!, pattern!, pose);
  expect(fit.width).toBeGreaterThan(0);
  expect(fit.positions.every(Number.isFinite) && fit.cut.every(Number.isFinite)).toBe(true);
  expect(pose.every((x,i) => x === original[i])).toBe(true);
  expect(mesh.rest.every((x,i) => x === rest[i])).toBe(true);
  const fixed = (v: number) => layer![v]! <= 0 || pattern!.locked.has(v);
  expect(fit.positions.every((x,i) => !fixed(Math.floor(i/3)) || x === pose[i])).toBe(true);
  expect(fit.cut.every((x,i) => !fixed(Math.floor(i/2)) || x === rest[i])).toBe(true);
  expect(fit.positions.some((x,i) => x !== pose[i])).toBe(true);
  expect(fit.cut.some((x,i) => x !== rest[i])).toBe(true);
  const mean = (gaps: number[][]) => gaps.flatMap(h=>h.slice(100,201)).reduce((a,b)=>a+b,0)/202;
  expect(mean(fit.gaps)).toBeLessThan(mean(fit.original));
}, 30000);
