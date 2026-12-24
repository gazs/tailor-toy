import { expect, it } from 'vitest';
import { unmirrored } from '../../src/draft/sewingPlan';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh, fittingStage } from '../../src/drape/mesh';
import { dir, dot, normalize } from '../../src/geom/vec';

it.each([
  ['cpg-patrol-jacket', 'sidebody', 'forepart'],
  ['cpg-army-no1-jacket', 'sidebody', 'forepart'],
  ['cpg-morning-coat', 'sidebody', 'forepart'],
  ['mtoc2-no1-dress-jacket', 'sidebody', 'forepart'],
  ['muller-basic-jacket', 'back', 'side panel'],
  ['lab-lounge-jacket', 'back', 'sidebody'],
  ['mtoc-hacking-jacket', 'back', 'forepart'],
  ['cpg-db-chesterfield', 'back', 'forepart'],
  ['cpg-naval-greatcoat', 'back', 'forepart'],
] as const)('closes the steps at both armholes of %s', (key, rear, front) => {
  const g = drapeGarment(key);
  const mesh = buildMesh(g.plan, g.creases, undefined, g.folds, g.pleatFolds, g.fine);
  const sides = mesh.seams.filter(s => s.join === 'sideSeam' && unmirrored(s.a) === rear && unmirrored(s.b) === front);
  const arm = new Set(mesh.seams.filter(s => s.join === 'armhole').flatMap(s => [s.pairs[0]![0], s.pairs.at(-1)![0]]));
  const joins = sides.filter(s => s.pairs[0]!.every(i => arm.has(i)));
  expect(joins).toHaveLength(2);
  const bare = fittingStage(mesh, 'without-sleeves');
  for (const seam of joins) {
    const side = bare.seams.find(s => s.join === 'sideSeam' && s.a === seam.a && s.b === seam.b)!;
    for (const j of [0, 1] as const) {
      const vertex = side.pairs[0]![j];
      expect(bare.faces.includes(vertex)).toBe(true);
      expect(bare.rest[2 * vertex]).toBe(mesh.rest[2 * seam.pairs[0]![j]]);
    }
  }
});

it('trues the patrol scye across the folded half inch', () => {
  const { plan } = drapeGarment('cpg-patrol-jacket');
  const seam = plan.seams.find(s => s.join === 'sideSeam' && s.a === 'sidebody' && s.b === 'forepart')!;
  const angles = ([0, 1] as const).map(j => {
    const points = plan.panels.find(p => p.label === (j ? seam.b : seam.a))!.points;
    const i = seam.pairs[0]![j], down = seam.pairs[1]![j];
    const rim = points[(i - Math.sign(down - i) + points.length) % points.length]!;
    return Math.acos(dot(normalize(dir(points[i]!, points[down]!)), normalize(dir(points[i]!, rim))));
  });
  expect(Math.abs(angles[0]! + angles[1]! - Math.PI)).toBeLessThan(Math.PI / 36);
});
