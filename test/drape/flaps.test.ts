import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { clothLayout } from '../../src/drape/onTheCloth';
import { cutFlaps } from '../../src/drape/flaps';
import { pocketCoordinates } from '../../src/drape/pockets';
import { CM_PER_IN } from '../../src/units';

it.each(['first-course-lounge-jacket', 'vincent-lounge-jacket', 'muller-basic-jacket',
  'mtoc-lounge-jacket',
  'mtoc-hacking-jacket',
  'mtoc-db-overcoat',
  'mtoc-west-end-sb-lounge',
  'cpg18-sb-jacket',
  'lab-lounge-jacket',
  'muller-two-button-jacket-sleeved',
  'muller-three-button-jacket',
  'muller-roll-collar-jacket-sleeved',
])('%s cuts two continuous flaps matched to the front grain', (key) => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  const metric = g.plan.units === 'cm',
    scale = metric ? 1 / CM_PER_IN : 1;
  const layout = clothLayout(m, g.grain, scale, g.waist, g.sleeveMatch);
  expect(g.pockets!.style).toBe('flap');
  const coords = pocketCoordinates(m, Array.from(m.panelOf.keys()), m.panelOf.length);
  // Lay the two fronts out flat, outside up, with the side seams closed.
  const flat = Float32Array.from(coords, (v, i) => (i % 3 === 2 ? 0 : i % 3 === 0 ? -v * coords[i + 2]! : v));
  const make = cutFlaps(g.pockets!, metric, m, layout.point, new Float32Array(flat.length))!;
  const flap = make(flat);
  const half = (Math.max(...flap.faces) + 1) / 2;
  expect(half).toBeGreaterThan(30);
  const [a, b] = g.pockets!.hip[0]!;
  const piece = m.panels.includes('front') ? 'front' : 'forepart';
  for (const side of [0, 1]) {
    const panel = m.panels.indexOf(piece + (side ? ' mirrored' : ''));
    const [x, y] = layout.point(panel, { x: (side ? -1 : 1) * a.x * scale, y: a.y * scale });
    expect(flap.flat![2 * half * side]).toBeCloseTo(x, 4);
    expect(flap.flat![2 * half * side + 1]).toBeCloseTo(y, 4);
    const end = layout.point(panel, { x: (side ? -1 : 1) * b.x * scale, y: b.y * scale });
    expect(
      Array.from({ length: half }, (_, i) => 2 * (i + half * side)).some(
        (i) => Math.hypot(flap.flat![i]! - end[0], flap.flat![i + 1]! - end[1]) < 1e-4,
      ),
    ).toBe(true);
    expect(flap.positions[3 * half * side + 2]).toBeCloseTo(0.045, 3);
  }
  expect(flap.positions.every(Number.isFinite)).toBe(true);
  const moved = make(flat.map((x, i) => (i % 3 === 2 ? x + 1 : x)));
  expect(moved.flat).toBe(flap.flat);
  expect(moved.positions[2]).toBeCloseTo(flap.positions[2]! + 1);
});

it('adds one raised breast flap on the left of Diagram 24', () => {
  const g = drapeGarment('cpg-semi-fitting-hacking-jacket');
  const m = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  const coords = pocketCoordinates(m, Array.from(m.panelOf.keys()), m.panelOf.length);
  const flat = Float32Array.from(coords, (v, i) => i % 3 === 2 ? 0 : i % 3 === 0 ? -v * coords[i + 2]! : v);
  const layout = clothLayout(m, g.grain, 1, g.waist, g.sleeveMatch);
  const flap = cutFlaps(g.pockets!, false, m, layout.point, new Float32Array(flat.length))!(flat);
  const chest = Array.from(new Set(flap.faces)).filter(i => flap.positions[3 * i + 1]! > g.waist!);
  expect(chest.length).toBeGreaterThan(30);
  expect(chest.every(i => flap.positions[3 * i]! < 0)).toBe(true);
  expect(flap.positions[3 * chest[0]! + 2]).toBeCloseTo(0.045, 3);
  expect(chest.some(i => flap.positions[3 * i + 2]! > 0.075)).toBe(true);
});
