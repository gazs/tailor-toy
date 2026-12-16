import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh, type MeshSeam } from '../../src/drape/mesh';
import { seamBending } from '../../src/drape/seamBending';

it('bends trouser side seams and inseams independently without torso guides', () => {
  const g = drapeGarment('muller-no-dart-trousers');
  const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  const runs = seamBending(mesh.seams);
  for (const join of ['sideSeam', 'inseam']) {
    const seams = mesh.seams.filter(s => s.join === join);
    expect(seams.length).toBeGreaterThanOrEqual(2);
    for (const { pairs } of seams) expect(runs).toContainEqual({ pairs, multiplier: 2, restAngle: 0 });
  }
});

it('respects local overrides and leaves tacks, closures and open edges free', () => {
  const seam: MeshSeam = {
    a: 'front', b: 'front', lengthA: 1, lengthB: 1, pairs: [[1, 2], [3, 4]],
    join: 'dart', construction: { kind: 'dart', multiplier: 4, restAngle: -0.2 },
  };
  expect(seamBending([
    seam, { ...seam, join: 'ventTack' }, { ...seam, join: 'fastening' },
    { ...seam, construction: { kind: 'free' } }, { ...seam, pairs: [[0, 1]] },
  ])).toEqual([{ pairs: seam.pairs, multiplier: 4, restAngle: -0.2 }]);
  expect(() => seamBending([{ ...seam, construction: { kind: 'plain', multiplier: -1 } }])).toThrow();
});

it('presses only the upper sleeve lips and keeps released spans separate', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const original = seamBending(mesh.seams);
  const pressed = seamBending(mesh.seams, 0, true);
  const caps = mesh.seams.filter(s => s.join === 'armhole' && s.b.startsWith('topsleeve'));
  expect(caps).toHaveLength(4);
  expect(pressed.filter(r => r.stripLip !== undefined)).toHaveLength(4);
  for (const [i, run] of pressed.entries()) {
    if (!caps.some(s => s.pairs === run.pairs)) expect(run).toEqual(original[i]);
    else {
      expect(original[i]?.restAngle).toBe('sewn');
      expect(run).toMatchObject({stripLip: 1, stripWidth: 0.0127, restAngle: 'pressed'});
    }
  }
  const cap = caps[0]!;
  const parts = [cap.pairs.slice(0,3),cap.pairs.slice(5)];
  const split = seamBending(parts.map(pairs => ({...cap,pairs})), 0, true);
  expect(split.map(s => s.pairs)).toEqual(parts);
});
