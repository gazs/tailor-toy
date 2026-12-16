import { expect, it } from 'vitest';
import { defaultButtons, frontButtons } from '../../src/drape/buttons';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { outseamDistance } from '../../src/drape/onTheCloth';

it.each([
  ['mtoc-db-dinner-jacket', 4],
  ['mtoc-shawl-dinner-jacket', 4],
  ['mtoc-dinner-jacket', 1],
  ['mtoc-reefer-jacket', 6],
  ['mtoc-db-overcoat', 4],
  ['mtoc-lounge-jacket', 3],
  ['mtoc-west-end-sb-lounge', 2],
  ['mtoc-hacking-jacket', 2],
  ['muller-two-button-jacket-sleeved', 2],
  ['muller-three-button-jacket', 3],
  ['muller-basic-waistcoat', 6],
] as const)('%s shows working, undone and decorative front buttons', (key, count) => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  expect(frontButtons(g, m)?.count).toBe(count);
});

it('defaults to covered dinner buttons and brass blazer buttons', () => {
  expect(defaultButtons('mtoc-dinner-jacket', 'flannel')).toBe('covered');
  expect(defaultButtons('mtoc-db-dinner-jacket', 'navy')).toBe('covered');
  expect(defaultButtons('mtoc-lounge-jacket', 'dinner')).toBe('covered');
  expect(defaultButtons('mtoc-single-breasted-blazer', 'navy')).toBe('brass');
});

it.each(['cpg-normal-trousers', 'muller-one-pleat-trousers'])('%s centres the braid on both outseams and keeps the inseams clear', (key) => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  const distance = outseamDistance(m, Array.from(m.panelOf.keys()));
  const sides = m.seams.filter((s) => s.join === 'sideSeam');
  expect(sides.length).toBeGreaterThanOrEqual(2);
  for (const seam of sides) for (const v of seam.pairs.flat()) expect(distance[v]).toBeCloseTo(0);
  for (const seam of m.seams.filter((s) => s.join === 'inseam')) {
    for (const v of seam.pairs.flat()) expect(distance[v]).toBeGreaterThan(1);
  }
});

it('keeps both Müller buttonholes outside while only the loose button follows the underlap', () => {
  const g = drapeGarment('muller-two-button-jacket-sleeved');
  const m = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  const fastening = m.seams.find((s) => s.join === 'fastening')!;
  expect(fastening.pairs).toHaveLength(1);
  const layout = frontButtons(g, m)!;
  const source = Array.from(m.panelOf.keys());
  const holes = layout.buttonholes(source, source.length)!;
  expect(holes.centres).toHaveLength(4);
  expect(holes.centres[1]! - holes.centres[3]!).toBeCloseTo(11.5 / 2.54);
  const front = m.panels.indexOf(fastening.a);
  const mirror = m.panels.indexOf(fastening.b);
  expect(source.every((v) => holes.pattern[3 * v + 2] === Number(m.panelOf[v] === front))).toBe(true);

  // Separate the fronts in depth. Only the fastened button stands
  // proud of the outer cloth, the loose one sits flush underneath.
  const p = new Float32Array(3 * source.length);
  for (const v of source) p.set([m.rest[2 * v]!, m.rest[2 * v + 1]!, m.panelOf[v] === mirror ? -1 : 0], 3 * v);
  const initial = layout.surface(p);
  const shifted = layout.surface(p.map((v, i) => i % 3 === 2 ? v + 1 : v));
  expect(shifted.faces).toBe(initial.faces);
  expect(shifted.flat).toBe(initial.flat);
  expect(shifted.positions[2]).toBeCloseTo(initial.positions[2]! + 1);
  const z = initial.positions.filter((_, i) => i % 3 === 2);
  expect(Math.max(...z)).toBeGreaterThan(0.1);
  expect(Math.min(...z)).toBeCloseTo(-1);
  expect(z.every((depth) => depth > 0 || depth < -0.99)).toBe(true);
});

it('unbuttons the lounge onto the underlap and leaves the holes on the overlap', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const layout = frontButtons(g, m, true, false)!;
  expect(layout.count).toBe(3);
  const source = Array.from(m.panelOf.keys());
  const holes = layout.buttonholes(source, source.length)!;
  expect(holes.centres).toHaveLength(6);
  const p = new Float32Array(source.length*3);
  for (const v of source) {
    const front = m.panels[m.panelOf[v]!] === 'forepart';
    p.set([m.rest[2*v]!, m.rest[2*v+1]!, front ? 0 : -1], 3*v);
    expect(holes.pattern[3*v+2]).toBe(Number(front));
  }
  const depths = layout.surface(p).positions.filter((_, i) => i%3 === 2);
  expect(depths.length).toBeGreaterThan(0);
  expect(Math.max(...depths)).toBeLessThan(-0.99);
});

it('adds four buttons to each sleeve and carries them with the cloth', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  const full = frontButtons(g, m)!;
  const front = frontButtons(g, m, false, false)!;
  const p = new Float32Array(m.panelOf.length * 3);
  for (let v = 0; v < m.panelOf.length; v++) p.set([m.rest[2*v]!, m.rest[2*v+1]!, 0], 3*v);
  const initial = full.surface(p);
  expect(initial.positions.length - front.surface(p).positions.length).toBe(8 * 24 * 6 * 3);
  const moved = full.surface(p.map((value, i) => i % 3 === 1 ? value + 1 : value));
  expect(moved.positions.at(-2)).toBeCloseTo(initial.positions.at(-2)! + 1);
});
