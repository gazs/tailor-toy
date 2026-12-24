import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { patrolCuffCoordinates } from '../../src/drape/patrolCuffs';

it.each(['mtoc2-no1-dress-jacket', 'cpg-army-greatcoat'])('registers the cuff at both sleeve hems and keeps it off the body on %s', key => {
  const g = drapeGarment(key);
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
      // Both sides must reach the top of the turnback at the same stitch.
      const gap = Math.max(...seam.pairs.map(([a,b]) => Math.abs(uv[3*a+1]! - uv[3*b+1]!) * 8));
      expect(gap, join + side).toBeLessThan(0.001);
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
    const panel = g.plan.panels.find(p => p.label === front)!;
    const neck = panel.darts.find(d => d.waist === undefined)!;
    const dart = g.plan.seams.find(s => s.join === 'dart' && s.a === front && s.pairs[0]![0] === neck.from)!;
    const runs = g.plan.seams.filter(s => s.join === 'collar' && s.b === front);
    expect(runs).toHaveLength(2);
    expect(runs[0]!.pairs.at(-1)![0]).toBe(runs[1]!.pairs[0]![0]);
    expect(new Set([runs[0]!.pairs.at(-1)![1], runs[1]!.pairs[0]![1]])).toEqual(new Set(dart.pairs[0]));
  }
});
