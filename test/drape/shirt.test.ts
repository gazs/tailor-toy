import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { seatTuck, tuckTargets } from '../../src/drape/tuck';
import { IN, dress, neckPoints, sleevePress } from '../../src/drape/dress';

it('sews the size 50 shirt from cuff to collar on both sides of the form', () => {
  const g = drapeGarment('muller-basic-shirt');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  expect(mesh.panels).toHaveLength(14);
  expect(Object.values(mesh.missing).every((count) => count === 0)).toBe(true);
  expect(mesh.seams.filter((s) => s.join === 'fastening').map((s) => s.pairs.length)).toEqual([7, 1]);
  for (const suffix of ['', ' mirrored']) {
    const arm = g.plan.seams.filter((s) => s.b === 'sleeve' + suffix && s.join === 'armhole');
    expect(arm.map((s) => s.a)).toEqual(['front' + suffix, 'yoke' + suffix, 'back' + suffix]);
    expect(arm.reduce((sum, s) => sum + s.lengthA, 0)).toBeCloseTo(46.8, 1);
    expect(arm.reduce((sum, s) => sum + s.lengthB - s.lengthA, 0)).toBeCloseTo(0.38, 2);
    const wrist = g.plan.seams.find((s) => s.b === 'cuff' + suffix && s.join === 'wrist')!;
    expect(wrist.lengthB).toBeCloseTo(25);
    const band = g.plan.seams.find((s) => s.b === 'collar' + suffix && s.join === 'collarStand')!;
    expect(Math.abs(band.lengthA - band.lengthB)).toBeLessThan(0.1);
  }
  const { start } = dress(g.family, mesh, g.form, g.waist);
  expect(start.every(Number.isFinite)).toBe(true);
  expect(neckPoints(mesh, g.form).vertices).toHaveLength(4);
});

it('presses two returns into each cuff and lifts only the tucked body by an inch', () => {
  const g = drapeGarment('muller-basic-shirt');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { start, pleatOf } = dress(g.family, m, g.form, g.waist);
  const press = sleevePress(m);
  for (const name of ['sleeve', 'sleeve mirrored']) {
    const wrist = m.seams.find((s) => s.a === name && s.join === 'wrist')!;
    const at = (x: number) => wrist.pairs.find(([v]) => Math.abs(m.rest[2 * v]! - x) < 1e-5)!;
    expect(m.pleats[name]).toHaveLength(2);
    const [first, second] = m.pleats[name]!;
    const cuffX = (x: number) => m.rest[2 * at(x)[1]]! * 2.54;
    expect(Math.abs(cuffX(first!.ridge.x) - cuffX(second!.ridge.x))).toBeCloseTo(1.5, 4);
    expect(Math.abs(cuffX(first!.ridge.x) - cuffX((second!.ridge.x + second!.under.x) / 2))).toBeCloseTo(0.5, 4);
    for (const { ridge, under } of m.pleats[name]!) {
      const [v, stitch] = at(ridge.x);
      expect(at(under.x)[1]).toBe(stitch);
      const [mid, other] = at((ridge.x + under.x) / 2);
      expect(other).not.toBe(stitch);
      expect(press[v]).toBeGreaterThan(0.99);
      const edges = new Map(m.foldEdges);
      let end = v;
      while (edges.has(end)) end = edges.get(end)!;
      expect(press[end]).toBeLessThan(0.01);
      expect(pleatOf![v]).toBeGreaterThan(0);
      expect([v, mid].map((vertex) => m.foldSides[m.foldEdges.findIndex(([a]) => a === vertex)])).toEqual([-1, 1]);
    }
  }
  const p = Float32Array.from(start, (x) => x * IN);
  const guide = tuckTargets(m, p, g.form, 1);
  const { vertices, targets, release } = guide;
  expect(release.length).toBeGreaterThan(0);
  const rim = (rise: number) =>
    Float32Array.from(
      Array.from({ length: 64 }, (_, i) => {
        const t = (i * Math.PI) / 32;
        return [5 * Math.sin(t), g.form.levels.waist.y + rise, g.form.levels.waist.z + 4 * Math.cos(t)];
      }).flat(),
      (x) => x * IN,
    );
  const low = seatTuck(guide, rim(0.5), g.form);
  const high = seatTuck(guide, rim(1.5), g.form);
  expect(low.vertices).toEqual(vertices.filter((v) => !release.includes(v)));
  expect(low.targets.every(Number.isFinite)).toBe(true);
  const top = (p: Float32Array) => Math.max(...p.filter((_, i) => i % 3 === 1));
  expect(top(high.targets) - top(low.targets)).toBeGreaterThan(0.9 * IN);
  expect(vertices.length).toBeGreaterThan(0);
  expect(targets.every(Number.isFinite)).toBe(true);
  const pieces = new Set(vertices.map((v) => m.panels[m.panelOf[v]!]!));
  expect(pieces).toEqual(new Set(['front', 'front mirrored', 'back', 'back mirrored']));
  vertices.forEach((v, i) => {
    if (p[3 * v + 1]! < g.form.levels.waist.y * IN) expect(targets[3 * i + 1]! - p[3 * v + 1]!).toBeCloseTo(IN, 5);
  });
});
