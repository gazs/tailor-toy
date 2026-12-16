import { createNewtonDrape } from '../../src/drape/newton';
import { expect, it } from 'vitest';
import { formForHim, scaleGirth } from '../../src/drape/body';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';

it('changes girths without moving the waist or altering the original form', () => {
  const base = formForHim();
  const wide = scaleGirth(base, 1.05);
  expect(scaleGirth(base, 1)).toBe(base);
  for (const key of ['waist', 'seat', 'chest'] as const) {
    expect(wide.levels[key].girth).toBeCloseTo(base.levels[key].girth * 1.05);
    expect(wide.levels[key].y).toBe(base.levels[key].y);
  }
  const { y, z, a } = base.levels.waist;
  const p = base.closest({ x: a, y, z }).point;
  const q = { x: p.x * 1.05, y: p.y, z: p.z * 1.05 };
  expect(Math.abs(wide.distance(q))).toBeLessThan(0.01);
  expect(wide.closest(q).distance).toBeCloseTo(wide.distance(q));
});

it.each(['mtoc-db-dinner-jacket', 'cpg-pleated-trousers'])('%s keeps the stitch plan on the comparison mesh', (key) => {
  const g = drapeGarment(key);
  const build = (spacing: number | 'comparison') => buildMesh(g.plan, g.creases, spacing, g.folds, g.pleatFolds, g.fine);
  const preview = build('comparison'), regular = build(0.5);
  expect(preview.panelOf.length).toBeLessThan(regular.panelOf.length);
  expect(preview.seams.map((s) => s.pairs.length)).toEqual(regular.seams.map((s) => s.pairs.length));
  expect(preview.foldEdges.length).toBe(regular.foldEdges.length);
}, 20000);

it('skips repeated stationary solves and wakes when the pin targets change', async () => {
  const start = Float32Array.of(0, 1, 0, 0.01, 1, 0, 0, 1, 0.01);
  let probes = 0;
  const d = createNewtonDrape({
    rest: Float64Array.of(0, 0, 0.01, 0, 0, 0.01), start,
    faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
    stitches: [], pins: [], creaseEdges: [], distance: (_, y) => { probes++; return y; },
    quick: true, settle: true,
  }, { density: 0.3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 0 },
  { sew: 0, release: 0.2 });
  const pins = [0, 1, 2];
  d.pin(pins, start, 10000);
  for (let i = 0; i < 5; i++) d.step();
  const count = probes;
  const t = d.time;
  d.step();
  expect(d.time).toBeGreaterThan(t);
  expect(probes).toBe(count);
  d.pin(pins, start.map((x, i) => i % 3 === 1 ? x + 0.01 : x), 10000);
  d.step();
  expect(probes).toBeGreaterThan(count);
  expect((await d.positions())[1]).toBeGreaterThan(1.005);
});
