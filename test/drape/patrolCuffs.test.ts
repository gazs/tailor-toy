import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { patrolCuffCoordinates } from '../../src/drape/patrolCuffs';

it('registers the patrol cuff at both sleeve hems and keeps it off the body', () => {
  const g = drapeGarment('mtoc2-no1-dress-jacket');
  const mesh = buildMesh(g.plan, g.creases, undefined, g.folds);
  const source = Array.from(mesh.panelOf.keys());
  const uv = patrolCuffCoordinates(mesh, source, source.length);
  expect(uv.every(Number.isFinite)).toBe(true);
  for (const side of ['', ' mirrored']) {
    for (const join of ['forearmSeam', 'hindarmSeam']) {
      const seam = mesh.seams.find(s => s.a === 'topsleeve' + side && s.join === join)!;
      const [top, under] = seam.pairs.at(-1)!;
      const u = join === 'forearmSeam' ? 0 : 1;
      expect([...uv.slice(3*top, 3*top+3)]).toEqual([u, 1, 1]);
      expect([...uv.slice(3*under, 3*under+3)]).toEqual([u, 1, -1]);
      expect(uv[3*seam.pairs[0]![0]+1]).toBeCloseTo(0.1);
    }
  }
  for (const v of source) {
    if (!mesh.panels[mesh.panelOf[v]!]!.includes('sleeve')) expect(uv[3*v+2]).toBe(0);
  }
});

it('sews the neck dart between two collar runs and carries the Diagram 71 pockets', () => {
  const g = drapeGarment('mtoc2-no1-dress-jacket');
  const patrol = g.pockets!.patrol!;
  expect(patrol.pleats).toHaveLength(3);
  expect(patrol.button.y).toBeLessThan(patrol.breast[0]![0].y);
  for (const front of ['forepart', 'forepart mirrored']) {
    const dart = g.plan.seams.find(s => s.join === 'dart' && s.a === front)!;
    const runs = g.plan.seams.filter(s => s.join === 'collar' && s.b === front);
    expect(runs).toHaveLength(2);
    expect(runs[0]!.pairs.at(-1)![0]).toBe(runs[1]!.pairs[0]![0]);
    expect(new Set([runs[0]!.pairs.at(-1)![1], runs[1]!.pairs[0]![1]])).toEqual(new Set(dart.pairs[0]));
  }
});
