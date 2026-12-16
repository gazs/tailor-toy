import { expect, it } from 'vitest';
import { CM_PER_IN } from '../../src/units';
import { jacketLayers, layCollarFall } from '../../src/drape/dress';
import { cutTopcollar } from '../../src/drape/facing';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { clothLayout } from '../../src/drape/onTheCloth';

it.each([
  ['mtoc-west-end-sb-lounge', 0.5],
  ['mtoc-db-dinner-jacket', 0.5],
  ['mtoc-db-overcoat', 0.75],
  ['muller-two-button-jacket-sleeved', 0.5],
  ['muller-roll-collar-jacket-sleeved', 0.375],
] as const)('%s carries the collar roll to the centre stitch and matches both back panels', (key, spacing) => {
  const g = drapeGarment(key);
  const m = buildMesh(g.plan, g.creases, spacing, g.folds, g.pleatFolds, g.fine);
  const { faced } = jacketLayers(m);
  const { uv } = clothLayout(m, g.grain, g.plan.units === 'cm' ? 1 / CM_PER_IN : 1, g.waist, g.sleeveMatch);
  const top = cutTopcollar(m, faced!, uv)!;
  expect(new Set(top.facingId)).toEqual(new Set([3]));
  expect(top.flat.every(Number.isFinite)).toBe(true);
  expect(top.source.every((v) => faced![v] && m.panels[m.panelOf[v]!]!.replace(' mirrored', '') === top.piece)).toBe(true);
  const centre = m.seams.find((s) => s.join === 'centreBackSeam' && s.a === top.piece)!;
  const positions = new Float32Array(3 * m.panelOf.length);
  const checks: [number, number][] = [];
  for (const half of [0, 1] as const) {
    const seam = centre.pairs.map((pair) => pair[half]);
    const [a, b] = m.foldEdges.find(([v]) => seam.includes(v))!;
    // The solver can bend only a real hinge, with triangles on both sides.
    let adjacent = 0;
    for (let i = 0; i < m.faces.length; i += 3) {
      const face = m.faces.subarray(i, i + 3);
      if (face.includes(a) && face.includes(b)) adjacent++;
    }
    expect(adjacent).toBe(2);
    expect(top.source).toContain(a);
    const back = half ? 'back mirrored' : 'back';
    const neck = m.seams.find((s) => s.join === 'collar' && s.b === back)!.pairs.map(([, v]) => v);
    const tip = [seam[0]!, seam.at(-1)!].find((v) => top.source.includes(v))!;
    const i = top.source.indexOf(tip);
    expect(top.flat[2 * i]).toBeCloseTo(uv[2 * neck[0]!]!);
    // Place a fall stitch halfway between the first two back stitches.
    const step = half ? -0.02 : 0.02;
    neck.forEach((v, j) => { positions[3 * v] = step * j; });
    positions[3 * b] = step / 2;
    checks.push([top.source.indexOf(b), (uv[2 * neck[0]!]! + uv[2 * neck[1]!]!) / 2]);
  }
  top.match(positions);
  for (const [i, u] of checks) expect(top.flat[2 * i]).toBeCloseTo(u, 4);
}, 20000);

it('starts both lounge collar falls outside the stand and leaves the roll fixed', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { collarLayer } = jacketLayers(m);
  const fall = new Set<number>();
  const p = new Float64Array(3 * m.panelOf.length);
  // Counter-clockwise flat stand at z=0, with the fall just through it.
  m.panelOf.forEach((_, v) => {
    if (collarLayer![v]! > 0) fall.add(v);
    p.set([m.rest[2*v]!, m.rest[2*v+1]!, fall.has(v) ? 0.01 : 0], 3*v);
  });
  const before = p.slice();
  layCollarFall(m, p, fall);
  const moved = new Set<string>();
  m.panelOf.forEach((panel, v) => {
    if (p[3*v+2] === before[3*v+2]) return;
    expect(fall.has(v)).toBe(true);
    expect(p[3*v+2]).toBeLessThan(0);
    moved.add(m.panels[panel]!);
  });
  expect(moved).toEqual(new Set(['collar', 'collar mirrored']));
  const settled = p.slice();
  layCollarFall(m, p, fall);
  expect(p).toEqual(settled);
});

it('passes both shoulder lips to collision detection for the side-vent lounge only when the lounge treatment is enabled', () => {
  const g = drapeGarment('mtoc-lounge-jacket', undefined, 'forward', 'side');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const seams = mesh.seams.filter(s => s.join === 'shoulderSeam');
  expect(seams).toHaveLength(2);
  expect(jacketLayers(mesh, true).collarShoulders).toEqual(seams.flatMap(s => s.pairs.flat()));
  expect(jacketLayers(mesh).collarShoulders).toBeUndefined();
});

it('keeps the facing and overlap but releases both roll shapes when raised', () => {
  const g = drapeGarment('mtoc-lounge-jacket', undefined, 'forward', 'side');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const down = jacketLayers(mesh, true);
  const up = jacketLayers(mesh, true, true);
  expect(down.lapelShape).toBeDefined();
  expect(down.collarLayer).toBeDefined();
  expect(up.lapelShape).toBeUndefined();
  expect(up.collarLayer).toBeUndefined();
  expect(up.collarShoulders).toBeUndefined();
  expect(up.frontLayer).toEqual(down.frontLayer);
  expect(up.faced).toEqual(down.faced);
  expect(up.rollAngle).toEqual(down.rollAngle);
});
