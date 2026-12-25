import { describe, expect, it } from 'vitest';
import { seamBending } from '../../src/drape/seamBending';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh, fittingStage } from '../../src/drape/mesh';
import { createNewtonDrape, dihedral, NEWTON_SCHEDULE, TORSO_SCHEDULE } from '../../src/drape/newton';

const cloth = { density: 0.3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 20000 };
const distance = () => 1;

describe('torso dressing', () => {
  it.each(['continuous', 'split', 'sewn', 'angle', 'reversed'])('bends only across contiguous seams (%s)', async join => {
    // Two isometric triangles, folded along their duplicated, stitched edge.
    const start = Float32Array.of(
      0, 0, 0, 0, 0.01, 0, -0.008, 0, 0.006,
      0, 0, 0, 0, 0.01, 0, 0.008, 0, 0.006,
    );
    const stitches = [[0, 3], [1, 4]] as const;
    const restAngle = join === 'sewn' ? 'sewn' : join === 'angle' ? 0.45 : join === 'reversed' ? -0.45 : 0;
    const drape = createNewtonDrape({
      start, distance, stitches, pins: [], creaseEdges: [],
      rest: Float64Array.of(0, 0, 0, 0.01, -0.01, 0, 0, 0, 0, 0.01, 0.01, 0),
      faces: join === 'reversed' ? Uint32Array.of(0, 1, 2, 3, 4, 5) : Uint32Array.of(0, 1, 2, 4, 3, 5),
      panelOf: Uint16Array.of(0, 0, 0, 1, 1, 1),
      seamBending: (join === 'split' ? [[stitches[0]], [stitches[1]]] : [stitches])
        .map(pairs => ({ pairs, multiplier: 80, restAngle })),
    }, cloth, NEWTON_SCHEDULE);
    const bend = (p: Float32Array) => Math.abs(dihedral(p, 2, 5, 0, 1, null));
    expect(bend(start)).toBeGreaterThan(1);
    drape.step();
    drape.step();
    if (join === 'sewn') {
      while (drape.time < NEWTON_SCHEDULE.sew) drape.step();
      expect(bend(await drape.positions())).toBeCloseTo(bend(start), 3);
      const flat = start.slice();
      flat.set([-0.01, 0, 0], 6);
      flat.set([0.01, 0, 0], 15);
      drape.turn!(flat);
      drape.step();
    }
    const angle = dihedral(await drape.positions(), 2, 5, 0, 1, null);
    drape.destroy();
    if (join === 'angle' || join === 'reversed') expect(angle).toBeCloseTo(Number(restAngle), 1);
    else if (join === 'split' || join === 'sewn') expect(Math.abs(angle)).toBeGreaterThan(1);
    else expect(Math.abs(angle)).toBeLessThan(0.1);
  });
});

it.each([.5, .75])('presses both lengthwise seams of each sleeve without pressing the sleeve head flat at %s', pitch => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = fittingStage(buildMesh(g.plan, g.creases, pitch, g.folds, g.pleatFolds, g.fine), 'without-collar');
  const pressedSeams = seamBending(mesh.seams).filter(s => s.multiplier === 80).map(s => s.pairs);
  const sleeves = mesh.seams.filter(s => s.join === 'forearmSeam' || s.join === 'hindarmSeam');
  expect(sleeves).toHaveLength(4);
  for (const seam of sleeves) expect(pressedSeams).toContain(seam.pairs);
  for (const seam of mesh.seams.filter(s => s.join === 'armhole' || s.join === 'shoulderSeam')) {
    expect(pressedSeams).not.toContain(seam.pairs);
  }
});

it('restricts longitudinal bending to the lounge back, excluding the collar', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const { seams } = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  expect(seamBending(seams).some(s => s.stripWidth)).toBe(false);
  const strips = seamBending(seams, 80).filter(s => s.stripWidth);
  expect(strips).toHaveLength(1);
  expect(strips[0]!.pairs).toBe(seams.find(s => s.join === 'centreBackSeam' && s.a === 'back')!.pairs);
  expect(strips[0]!.stripWidth).toBeCloseTo(0.00635 * 80);
});

it('resists a kink along a seam only within a continuous run', async () => {
  // Two mirrored strips folded together at the middle stitch.
  const stitches = [[0, 4], [1, 5], [2, 6]] as const;
  async function kink(split: boolean) {
    const drape = createNewtonDrape({
      start: Float32Array.of(
        0, -0.008, 0.006, 0, 0, 0, 0, 0.008, 0.006, -0.01, 0, 0,
        0, -0.008, 0.006, 0, 0, 0, 0, 0.008, 0.006, 0.01, 0, 0),
      rest: Float64Array.of(0, -0.01, 0, 0, 0, 0.01, -0.01, 0, 0, -0.01, 0, 0, 0, 0.01, 0.01, 0),
      faces: Uint32Array.of(0, 1, 3, 1, 2, 3, 5, 4, 7, 6, 5, 7),
      panelOf: Uint16Array.of(0, 0, 0, 0, 1, 1, 1, 1),
      distance, stitches, pins: [], creaseEdges: [],
      seamBending: (split ? [stitches.slice(0, 2), stitches.slice(1)] : [stitches])
        .map(pairs => ({ pairs, multiplier: 80, restAngle: 0, stripWidth: 0.00635 * 80 })),
    }, cloth, NEWTON_SCHEDULE);
    drape.step();
    const p = await drape.positions();
    drape.destroy();
    return Math.abs(p[2]! + p[8]! - 2 * p[5]!);
  }
  expect(await kink(false)).toBeLessThan(await kink(true) / 2);
});

it('keeps a selected edge off the form when its two ends already clear it', async () => {
  async function midpoint(formEdgeSeeds: number[]) {
    const drape = createNewtonDrape({
      start: Float32Array.of(-0.01, 0, 0.003, 0.01, 0, 0.003, 0, 0.02, 0.003),
      rest: Float64Array.of(-0.01, 0, 0.01, 0, 0, 0.02),
      faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
      pins: [], stitches: [], creaseEdges: [], formEdgeSeeds,
      distance: (x, y, z) => Math.hypot(x, y, z) - 0.005,
    }, cloth, NEWTON_SCHEDULE);
    drape.step();
    const p = await drape.positions();
    drape.destroy();
    return (p[2]! + p[5]!) / 2;
  }
  expect(await midpoint([])).toBeCloseTo(0.003, 5);
  expect(await midpoint([0])).toBeGreaterThan(0.005);
});

it('trues the lounge neckline across both shoulder joins without moving the nape or either neck point', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, .5, g.folds, g.pleatFolds, g.fine);
  const r = mesh.rest;
  const shoulders = mesh.seams.filter(s => s.join === 'shoulderSeam');
  expect(shoulders).toHaveLength(2);
  for (const shoulder of shoulders) {
    let turn = 0;
    for (const side of [0, 1] as const) {
      const label = side ? shoulder.b : shoulder.a;
      const neck = mesh.seams.find(s => s.join === 'collar' && s.b === label)!.pairs;
      if (!side) {
        const nape = neck[0]![1];
        expect(Math.hypot(r[2*nape]!, r[2*nape+1]!)).toBeCloseTo(0, 6);
      }
      const end = shoulder.pairs.at(-1)![side];
      expect(end).toBe(neck.at(side ? 0 : -1)![1]);
      // Net shoulder ends of the untrued 36″ block, in mesh coordinates.
      expect(Math.abs(r[2 * end]!)).toBeCloseTo(side ? 16.413943 : 3.032534, 5);
      expect(r[2 * end + 1]).toBeCloseTo(side ? -0.212621 : 0.584003, 5);
      const bearing = (v: number) => Math.atan2(r[2*v+1]! - r[2*end+1]!, r[2*v]! - r[2*end]!);
      turn += Math.acos(Math.cos(bearing(shoulder.pairs.at(-2)![side]) - bearing(neck.at(side ? 1 : -2)![1])));
    }
    // The two short mesh chords still include the turn around the neck.
    expect(Math.abs(turn - Math.PI)).toBeLessThan(Math.PI / 7);
  }
}, 15000);

it('sews round a slimmer figure and grows it to size', () => {
  // A patch of cloth 1cm inside a wall, which stands 5cm further back until it grows.
  const depth = new Float32Array(3).fill(NaN);
  const sewn = (quick: boolean) => createNewtonDrape({ quick,
    rest: Float64Array.of(0, 0, .02, 0, 0, .02), start: Float32Array.of(0, 0, -.01, .02, 0, -.01, 0, .02, -.01),
    faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3), stitches: [], pins: [], creaseEdges: [],
    support: { depth, slim: .05 }, distance: (_x, _y, z) => z,
  }, cloth, TORSO_SCHEDULE);
  const drape = sewn(false), preview = sewn(true);
  while (drape.time < .4) drape.step();
  expect(drape.snapshot()[2]).toBeCloseTo(-.01, 4);
  // Quick preview's figure is full size from the start.
  while (preview.time < .4) preview.step();
  expect(preview.snapshot()[2]).toBeGreaterThan(-.001);
  while (drape.time < TORSO_SCHEDULE.sew) drape.step();
  expect(drape.snapshot()[2]).toBeGreaterThan(-.001);
});
