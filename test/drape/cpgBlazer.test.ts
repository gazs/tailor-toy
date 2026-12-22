import { onTheCloth } from '../../src/drape/onTheCloth';
import { expect, it } from 'vitest';
import { CPG_JACKETS } from '../../src/draft/cpg/jackets';
import { construct } from '../../src/draft/cpg/jackets/construction';
import { cutTopcollar } from '../../src/drape/facing';
import { dress, jacketLayers, turnFolds } from '../../src/drape/dress';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { lengthTo } from '../../src/geom/arclen';
import { dist, lerp } from '../../src/geom/vec';

const blazer = CPG_JACKETS.find(m => m.key === 'cpg-sb-blazer')!;

it.each([36, 40])('drafts Diagram 22 on the fold for a %i″ chest', chest => {
  const d = construct(22, { ...blazer.exampleMeasures, chest, seat: chest + 2, waist: chest - 3 });
  const p = Object.fromEntries(d.table.map(q => [q.id, q.at]));
  const fold = d.paths.back!.segments.at(-2)!.to;
  for (const q of [p[5]!, p[6]!, p.A!]) expect(q.x / q.y).toBeCloseTo(fold.x / fold.y, 8);
  expect(d.annotations.some(a => a.kind === 'guide' && a.role === 'fold')).toBe(true);
  const front = d.paths.forepart!.segments;
  expect(front.at(-4)!.to).toEqual(p[42]);
  expect(dist(front.at(-6)!.to, p[18]!)).toBeCloseTo(2);
  expect(lengthTo({ start: p[40]!, segments: [front.at(-1)!] }, p[44]!)).toBeCloseTo(1.5, 4);
  expect(d.darts).toHaveLength(1);
  const [a, b] = d.patch!.outline;
  expect(b!.x - a!.x).toBeCloseTo(7);
  expect(lerp(a!, b!, 0.5).x).toBeCloseTo(p[13]!.x);
  expect(dist(a!, d.darts[0]!.tipDown) + dist(d.darts[0]!.tipDown, b!)).toBeCloseTo(dist(a!, b!));
  const [l, r] = d.patch!.breast!;
  expect(r!.x - l!.x).toBeCloseTo(5);
  expect(l!.y - r!.y).toBeCloseTo(1);
  const breast = d.patch!.breast!;
  const bottom = Math.min(...breast.map(q => q.y));
  expect(l!.y - bottom).toBeCloseTo(6.1, 1);
  // Both rounded corners run into a nearly level foot.
  const flat = breast.filter(q => q.y < bottom + 0.15);
  expect(Math.max(...flat.map(q => q.x)) - Math.min(...flat.map(q => q.x))).toBeGreaterThan(3);
});

it('fits the whole back and walks the notched collar past the closed lapel dart', () => {
  const g = drapeGarment(blazer.key);
  const { plan, pockets } = g;
  expect(plan.panels.filter(p => p.label.startsWith('back')).map(p => p.label)).toEqual(['back']);
  expect(plan.seams.some(s => s.join === 'centreFold' || s.a === 'back mirrored' || s.b === 'back mirrored')).toBe(false);
  expect(plan.panels.find(p => p.label === 'forepart')!.darts).toHaveLength(2);
  const runs = plan.seams.filter(s => s.a === 'collar' && s.b === 'forepart');
  expect(runs.map(s => s.join)).toEqual(['collar', 'gorge', 'gorge']);
  for (const run of runs) expect(run.lengthA).toBeCloseTo(run.lengthB, 6);
  expect(pockets?.style).toBe('patch');
  expect(pockets?.patchFlap).toBeUndefined();
  expect(pockets?.hip.length).toBeGreaterThan(4);
  expect(pockets?.breast?.length).toBeGreaterThan(4);
  const mesh = buildMesh(plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const uv = onTheCloth(mesh, g.grain, 1, g.waist, g.sleeveMatch);
  expect(cutTopcollar(mesh, jacketLayers(mesh).faced!, uv)).toBeDefined();
  const { start } = dress(g.family, mesh, g.form, g.waist);
  turnFolds(mesh, g.form, start);
  expect(start.every(Number.isFinite)).toBe(true);
});

it.each([0.75, 0.5, 'comparison'] as const)('triangulates across the back at %s spacing', spacing => {
  const g = drapeGarment(blazer.key);
  const mesh = buildMesh(g.plan, g.creases, spacing, g.folds, g.pleatFolds, g.fine);
  const back = mesh.panels.indexOf('back');
  expect(mesh.panels).not.toContain('back mirrored');
  expect(mesh.missing.back).toBe(0);
  expect(mesh.seams.some(s => s.a === 'back' && s.b === 'back')).toBe(false);
  const uv = onTheCloth(mesh, g.grain, 1, g.waist, g.sleeveMatch, true);
  const cross = [];
  for (let i = 0; i < mesh.faces.length; i += 3) {
    const tri = mesh.faces.subarray(i, i + 3);
    if (mesh.panelOf[tri[0]!] !== back) continue;
    const xs = Array.from(tri, v => mesh.rest[2 * v]!);
    if (Math.min(...xs) < -1e-6 && Math.max(...xs) > 1e-6) {
      cross.push(mesh.rest[2 * tri[0]! + 1]!);
      for (const v of tri) expect(uv[2 * v]).toBeCloseTo(mesh.rest[2 * v]!, 5);
    }
  }
  expect(Math.max(...cross)).toBeGreaterThan(-2);
  expect(Math.min(...cross)).toBeLessThan(-27);
});
