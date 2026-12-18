import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { dress, garterVertices, IN } from '../../src/drape/dress';
import { garterTargets } from '../../src/drape/tuck';
import { bandEdges, dressOverlap, plusFourHardware, shootingSocks } from '../../src/drape/shootingKit';
import man from '../../src/drape/male/form.json';

it.each([
  ['mtoc', 1.75],
  ['first-course', 1.5],
] as const)('%s plus fours close into a waistband and turn back at four inches below the knee', (book, width) => {
  const g = drapeGarment(book + '-plus-fours-trousers');
  const mesh = buildMesh(g.plan, g.creases, undefined, g.folds, g.pleatFolds);
  for (const label of ['topside', 'underside', 'topside mirrored', 'underside mirrored']) {
    const edges = mesh.creaseEdges.filter(([a]) => mesh.panelOf[a] === mesh.panels.indexOf(label));
    const heights = edges.flatMap(pair => pair.map(v => mesh.rest[2*v+1]!));
    expect(Math.abs(Math.max(...heights) + g.creases[label]![0]![0]!.y)).toBeLessThan(0.8);
    expect(Math.abs(Math.min(...heights) + g.creases[label]![0]!.at(-1)!.y)).toBeLessThan(0.8);
  }
  expect(mesh.braces).toHaveLength(0);
  expect(mesh.seams.filter(s => s.join === 'waistband')).toHaveLength(4);
  expect(mesh.pleats.topside).toHaveLength(2);
  const band = g.plan.panels.find(p => p.label === 'waistband')!;
  const lap = book === 'first-course' ? 4 : 0;
  expect(Math.min(...band.points.map(p => p.x))).toBeCloseTo(-lap);
  const front = band.points.filter(p => Math.abs(p.x) < 0.01);
  expect(Math.min(...front.map(p => p.y))).toBeCloseTo(-width, 1);
  // Both Section A bands bend near the centre back.
  expect(band.points.some(p => p.x > 14 && Math.abs(p.y) > 0.2 && Math.abs(p.y + width) > 0.2)).toBe(true);
  const strip = g.plan.panels.find(p => p.label === 'garter')!;
  expect(Math.max(...strip.points.map(p => p.y))).toBeCloseTo(book === 'mtoc' ? 2 : 1.5);
  expect(mesh.seams.filter(s => s.join === 'garter')).toHaveLength(16);
  expect(mesh.seams.filter(s => s.join === 'buckle')).toHaveLength(4);
  const { start, pins } = dress(g.family, mesh, g.form, g.waist);
  const knee = man.joints['l-knee'][1]! / 2.54;
  const garters = garterVertices(mesh);
  const at = (v: number) => mesh.rest[2*v+1]!;
  for (const [pi, label] of mesh.panels.entries()) {
    if (label.startsWith('waistband') || label.startsWith('garter')) continue;
    const darts = mesh.seams.filter(s => s.join === 'dart' && s.a === label && garters.includes(s.pairs[0]![0]));
    expect(darts).toHaveLength(3);
    for (const dart of darts) {
      const [a, b] = dart.pairs[0]!;
      expect(Math.hypot(mesh.rest[2*a]! - mesh.rest[2*b]!, at(a) - at(b))).toBeCloseTo(2/3, 2);
      expect(dart.pairs.length).toBeGreaterThan(1);
      expect(start[3*a+1]!).toBeGreaterThan(knee - 1);
    }
    const heights = start.filter((_, i) => i % 3 === 1 && mesh.panelOf[(i-1)/3] === pi);
    expect(Math.abs(knee - Math.min(...heights) - 4)).toBeLessThan(0.4);
  }
  expect(garters.every(v => pins.includes(v))).toBe(true);
  const { vertices, targets } = garterTargets(g.form, Float32Array.from(start, x => x * IN), mesh, knee);
  expect(vertices.length).toBeGreaterThan(32);
  expect(vertices.every(v => mesh.panels[mesh.panelOf[v]!]!.startsWith('garter'))).toBe(true);
  const source = Array.from(mesh.panelOf.keys());
  const lip = new Float32Array(4 * source.length);
  bandEdges(g.plan, mesh, source, lip);
  const waist = mesh.panels.indexOf('waistband');
  const tip = source.find(v => mesh.panelOf[v] === waist && Math.abs(mesh.rest[2*v]! + lap) < 1e-5)!;
  expect(lip[4*tip+2]).toBeCloseTo(0);
  expect(lip[4*tip+3]).toBe(-1);
  const drawn = Float32Array.from(start);
  dressOverlap(mesh, drawn, source, 0.025);
  const radius = (p: ArrayLike<number>) => Math.hypot(p[3*tip]!, p[3*tip+2]!);
  expect(radius(drawn) - radius(start)).toBeCloseTo(lap ? 0.15 : 0);
  const clasp = plusFourHardware(mesh, drawn, true);
  expect(!!clasp).toBe(!!lap);
  expect(plusFourHardware(mesh, drawn, true, true)).toBeUndefined();
  const buckles = plusFourHardware(mesh, drawn, false, true)!;
  expect(buckles.positions.every(Number.isFinite)).toBe(true);
  expect(buckles.positions.some((x, i) => i%3 === 0 && x < -4)).toBe(true);
  expect(buckles.positions.some((x, i) => i%3 === 0 && x > 4)).toBe(true);
  for (let i = 0; i < targets.length; i += 3) {
    const [x, y, z] = targets.slice(i, i+3).map(v => v / IN);
    expect(y).toBeCloseTo(knee);
    expect(g.form.distance({ x: x!, y: y!, z: z! })).toBeCloseTo(0.08, 2);
  }
});

it('fits the shooting hose below the knee without changing the bare figure', () => {
  const g = drapeGarment('mtoc-plus-fours-trousers');
  const body = { positions: Float32Array.of(5, 12, 0, 5, 25, 0), faces: new Uint32Array(), colours: new Float32Array(6) };
  const hose = shootingSocks(body, g.form);
  expect(hose.sockTop).toBeCloseTo(man.joints['l-knee'][1]! / 2.54);
  expect(hose.positions[0]).toBeGreaterThan(5);
  expect(hose.positions[3]).toBe(5);
  expect(body.positions[0]).toBe(5);
});
