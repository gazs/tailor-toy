import { describe, expect, it } from 'vitest';
import { seamBending } from '../../src/drape/seamBending';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh, loungeFittingStage } from '../../src/drape/mesh';
import { createNewtonDrape, dihedral, NEWTON_SCHEDULE } from '../../src/drape/newton';

const cloth = { density: 0.3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 20000 };
const distance = () => 1;

describe('torso dressing', () => {
  const cases = [false, true].flatMap(settle => ['continuous', 'split', 'sewn', 'angle', 'reversed'].map(join => ({ settle, join })));
  it.each(cases)('bends only across contiguous seams ($join, preview $settle)', async ({ settle, join }) => {
    // Two isometric triangles, folded along their duplicated, stitched edge.
    const start = Float32Array.of(
      0, 0, 0, 0, 0.01, 0, -0.008, 0, 0.006,
      0, 0, 0, 0, 0.01, 0, 0.008, 0, 0.006,
    );
    const stitches = [[0, 3], [1, 4]] as const;
    const restAngle = join === 'sewn' ? 'sewn' : join === 'angle' ? 0.45 : join === 'reversed' ? -0.45 : 0;
    const drape = createNewtonDrape({
      start, settle, distance, stitches, pins: [], creaseEdges: [],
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

  it('smooths a lifted front during sewing and releases it after the chest guide fades', async () => {
    const start = Float32Array.of(0, 0, 0.02, 0.01, 0, 0.02, 0, 0.01, 0.02);
    const drape = createNewtonDrape({
      start, distance, stitches: [], pins: [], creaseEdges: [],
      rest: Float64Array.of(0, 0, 0.01, 0, 0, 0.01),
      faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
      support: { depth: new Float32Array(3), chest: new Float32Array(3) },
    }, cloth, NEWTON_SCHEDULE);
    drape.step();
    expect(Math.abs((await drape.positions())[2]!)).toBeLessThan(0.001);
    const { sew, release } = NEWTON_SCHEDULE;
    while (drape.time < sew + 2 * release) drape.step();
    drape.turn!(start);
    drape.step();
    expect((await drape.positions())[2]).toBeCloseTo(0.02, 6);
  });
});

it.each([.5, .75])('presses both lengthwise seams of each sleeve without pressing the sleeve head flat at %s', pitch => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = loungeFittingStage(buildMesh(g.plan, g.creases, pitch, g.folds, g.pleatFolds, g.fine), 'without-collar');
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

it.each([false, true])('resists a kink along a seam only within a continuous run (preview %s)', async settle => {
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
      settle, distance, stitches, pins: [], creaseEdges: [],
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
      expect(Math.abs(r[2 * end]!)).toBeCloseTo(side ? 16.156181 : 3.032534, 5);
      expect(r[2 * end + 1]).toBeCloseTo(side ? -0.287744 : 0.584003, 5);
      const bearing = (v: number) => Math.atan2(r[2*v+1]! - r[2*end+1]!, r[2*v]! - r[2*end]!);
      turn += Math.acos(Math.cos(bearing(shoulder.pairs.at(-2)![side]) - bearing(neck.at(side ? 1 : -2)![1])));
    }
    // The two short mesh chords still include the turn around the neck.
    expect(Math.abs(turn - Math.PI)).toBeLessThan(Math.PI / 7);
  }
}, 15000);
