import { expect, it } from 'vitest';
import { dist } from '../../src/geom/vec';
import { getDraftModule } from '../../src/draft/modules';
import { body, example } from '../../src/draft/cpg/overcoats/body';
import { buildMesh } from '../../src/drape/mesh';
import { skiStirrups } from '../../src/drape/skiStirrups';
import { IN } from '../../src/drape/dress';
import { drapeGarment } from '../../src/drape/garments';

it('balances the breeches at the printed A and B on the two different curves', () => {
  const mod = getDraftModule('cpg-breeches-trousers');
  const { plan } = drapeGarment(mod.key);
  const side = plan.seams.find(s => s.join === 'sideSeam' && s.b === 'underside')!;
  expect(side.marks).toHaveLength(2);
  const pair = side.pairs[side.marks![1]!]!;
  for (const [i, id] of ['A', 'B'].entries()) {
    const q = mod.points(mod.exampleMeasures).find(p => p.id === id)!.at;
    const panel = plan.panels.find(p => p.label === (i ? side.b : side.a))!;
    expect(Math.abs(panel.points[pair[i]!]!.y + q.y)).toBeLessThan(0.16);
  }
});

it('raises both ski catches with the hem without moving the waist', () => {
  const fit = (hemHeight: number) => drapeGarment('cpg-ski-trousers', { hemHeight });
  const low = fit(0), high = fit(1);
  expect(high.waist).toBe(low.waist);
  for (const label of ['topside', 'underside']) {
    const bottom = (g: typeof low) => Math.max(...g.plan.panels.find(p => p.label === label)!.points.map(q => q.y));
    expect(bottom(low) - bottom(high)).toBeCloseTo(1, 1);
  }
});

it('laps the four ski catches and pulls each pair towards its own arch', () => {
  const g = drapeGarment('cpg-ski-trousers');
  expect(g.figures.filter(f => f.key === 'hemHeight').map(f => f.value)).toEqual([2.5]);
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const used = new Set(mesh.faces);
  const straps = skiStirrups(mesh, g.form)!;
  const anchors = new Set(straps.vertices);
  expect(anchors.size).toBe(4);
  for (const suffix of ['', ' mirrored']) {
    const catches = mesh.seams.filter(s => s.join === 'fastening' && s.a === 'topside' + suffix);
    expect(catches).toHaveLength(2);
    for (const seam of catches) {
      expect(seam.b).toBe('underside' + suffix);
      expect(seam.pairs).toHaveLength(3);
      const [bottom] = seam.pairs[0]!;
      expect(anchors.has(bottom)).toBe(true);
      for (const [a,b] of seam.pairs) {
        expect(used.has(a) && used.has(b)).toBe(true);
        expect(mesh.rest[2*a+1]).toBeCloseTo(mesh.rest[2*b+1]!, 4);
        expect(mesh.rest[2*a+1]!).toBeGreaterThanOrEqual(mesh.rest[2*bottom+1]!);
      }
    }
  }
  const x = (i: number) => straps.targets[3*i]! / IN;
  expect(x(0)).toBeCloseTo(-x(2));
  expect(x(1)).toBeCloseTo(-x(3));
  expect(x(0)).toBeLessThan(3);
  expect(x(1)).toBeGreaterThan(5.9);
  const surface = straps.surface(new Float32Array(3 * mesh.panelOf.length).fill(3));
  expect(Math.min(...surface.positions.filter((_,i) => i%3 === 1))).toBeCloseTo(0.32);
});

it.each(['cpg-dress-waistcoat', 'cpg-backless-dress-waistcoat'])('carries the Diagram 12 opening and welt into %s', key => {
  const mod = getDraftModule(key);
  const { buttonMarks, pockets, plan } = drapeGarment(key);
  expect(mod.draft(mod.exampleMeasures).annotations.filter(a => a.kind === 'button')).toHaveLength(4);
  expect(buttonMarks).toHaveLength(4);
  expect(plan.ties.find(t => t.join === 'fastening')!.at).toHaveLength(4);
  expect(dist(...pockets!.hip[0]!)).toBeCloseTo(4.75);
});

it('leaves the direct jacket cut at 42 unsewn and ends both body darts on the pocket', () => {
  const mod = getDraftModule('cpg-direct-sb-jacket');
  const p = Object.fromEntries(mod.points(mod.exampleMeasures).map(q => [q.id, q.at]));
  for (let i = 1; i <= 42; i++) expect(p[i]).toBeDefined();
  expect(p[24]!.y - p[1]!.y).toBeCloseTo(2.5);
  expect(p.D!.y).toBeCloseTo((p['pocket B']!.y + p.C!.y) / 2);
  const { plan, pockets } = drapeGarment(mod.key);
  expect(pockets!.hip.at(-1)![0].y).toBeCloseTo(p.D!.y);
  expect(plan.seams.filter(s => s.join === 'dart' && s.a === 'forepart')).toHaveLength(2);
});

it('attaches the full-chest collar to the swung centre panel', () => {
  const g = drapeGarment('cpg-full-chested-jacket');
  expect(g.facing?.piece).toBe('centre forepart');
  for (const suffix of ['', ' mirrored']) {
    const front = 'centre forepart' + suffix;
    expect(g.folds[front]).toHaveLength(1);
    for (const join of ['collar', 'gorge'])
      expect(g.plan.seams.some(s => s.join === join && s.b === front)).toBe(true);
  }
});

it.each([35, 37, 42, 43] as const)('carries the Diagram %i pocket mouth to the cloth', id => {
  const cut = body(id, example(id));
  const key = ({ 35: 'split-sac-overcoat', 37: 'raglan-overcoat', 42: 'db-ulster', 43: 'guards-coat' })[id];
  const { pockets, plan } = drapeGarment('cpg-' + key);
  expect(pockets!.hip).toEqual(cut.hipPocket);
  expect(dist(...pockets!.hip[0]!)).toBeGreaterThanOrEqual(7);
  if (id === 35) {
    expect(plan.seams.find(s => s.join === 'forearmSeam')!.marks).toHaveLength(1);
    expect(plan.seams.find(s => s.join === 'hindarmSeam')!.marks).toHaveLength(1);
  }
  if (id === 37) expect(plan.ties.find(t => t.join === 'fastening')!.at).toHaveLength(5);
  if (id === 42) expect(pockets!.belt![0]!.y - pockets!.belt![2]!.y).toBe(2);
  if (id === 43) {
    for (const piece of ['back', 'forepart'])
      expect(plan.seams.filter(s => s.join === 'dart' && s.a === piece)).toHaveLength(1);
  }
});
