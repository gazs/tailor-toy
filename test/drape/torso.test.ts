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

it('draws the back outward by hand', () => {
  // One scrap of cloth hung by a corner behind the figure and one in front.
  const at = (z: number) => [.05, 0, z, .07, 0, z, .05, -.02, z];
  const start = Float32Array.from([...at(-.1), ...at(.1)]);
  const drape = createNewtonDrape({
    rest: Float64Array.of(0, 0, .02, 0, 0, -.02, 0, 0, .02, 0, 0, -.02), start,
    faces: Uint32Array.of(0, 1, 2, 3, 4, 5), panelOf: Uint16Array.of(0, 0, 0, 1, 1, 1), stitches: [], pins: [], creaseEdges: [],
    support: { depth: new Float32Array(6).fill(NaN) }, distance: (_x, _y, z) => Math.abs(z),
  }, cloth, TORSO_SCHEDULE);
  drape.pin([0, 3], Float32Array.from([...start.slice(0, 3), ...start.slice(9, 12)]), 1000);
  const run = (t: number) => { while (drape.time < t - 1e-6) drape.step(); const p = drape.snapshot(); return p[6]! - p[15]!; };
  expect(run(1)).toBeCloseTo(0, 5);
  expect(run(2.8)).toBeGreaterThan(.0005);
});

it.each(['typescript', 'wasm'] as const)('smooths dressed cloth under the hand and nowhere else (%s)', factorBackend => {
  // Two loose scraps lying on a shelf, a foot apart, clear of the back. The shelf grips each until a hand draws the first along it.
  const at = (x: number) => [x, 0, .3, x + .02, 0, .3, x, 0, .28];
  const drape = createNewtonDrape({
    rest: Float64Array.of(0, 0, .02, 0, 0, .02, 0, 0, .02, 0, 0, .02), start: Float32Array.from([...at(0), ...at(.3)]),
    faces: Uint32Array.of(0, 1, 2, 3, 4, 5), panelOf: Uint16Array.of(0, 0, 0, 1, 1, 1), stitches: [], pins: [], creaseEdges: [],
    support: { depth: new Float32Array(6).fill(NaN) }, distance: (_x, y) => y, factorBackend,
  }, cloth, TORSO_SCHEDULE);
  expect(() => drape.smooth([{ vertex: 0, pull: [1, 0, 0] }])).toThrow('dressed');
  while (drape.time < 5) drape.step();
  const before = drape.snapshot();
  drape.smooth([{ vertex: 0, pull: [.0015, -.0015, 0] }]);
  drape.step();
  const drawn = drape.snapshot();
  expect(drawn[0]! - before[0]!).toBeGreaterThan(.01);
  // Drawn along the shelf, not into it.
  expect(drawn[1]!).toBeCloseTo(before[1]!, 4);
  expect(drawn[9]!).toBeCloseTo(before[9]!, 5);
  // The hand moves off: what it stroked is still drawn until it lets go.
  drape.smooth([]);
  drape.step();
  expect(drape.snapshot()[0]! - drawn[0]!).toBeGreaterThan(.01);
  // Let go, the shelf grips it again and it comes to rest.
  drape.smooth();
  while (drape.time < 12) drape.step();
  const rest = drape.snapshot();
  drape.step();
  expect(Math.abs(drape.snapshot()[0]! - rest[0]!)).toBeLessThan(1e-5);
  expect(rest[9]!).toBeCloseTo(before[9]!, 5);
});

it.each(['typescript', 'wasm'] as const)('lifts a collar turned under the coat back onto it (%s)', factorBackend => {
  // A scrap of coat behind the figure, and a scrap of the fall swung just inside it.
  const scrap = (z: number, s: number) => [-s, -s, z, s, -s, z, 0, s, z];
  const start = Float32Array.from([...scrap(-.1, .01), ...scrap(-.098, .004)]);
  const drape = createNewtonDrape({
    rest: Float64Array.of(-.01, -.01, .01, -.01, 0, .01, -.004, -.004, .004, -.004, 0, .004), start,
    faces: Uint32Array.of(0, 1, 2, 3, 4, 5), panelOf: Uint16Array.of(0, 0, 0, 1, 1, 1), stitches: [], pins: [], creaseEdges: [],
    collarLayer: Int8Array.of(0, 0, 0, 1, 1, 1), faced: Uint8Array.of(0, 0, 0, 1, 1, 1), distance: (_x, _y, z) => Math.abs(z), factorBackend,
  }, cloth, TORSO_SCHEDULE);
  while (drape.time < 1 - 1e-6) drape.step();
  drape.turn!(start);
  drape.step();
  const p = drape.snapshot();
  expect(p[11]!).toBeLessThan(p[2]!);
});
