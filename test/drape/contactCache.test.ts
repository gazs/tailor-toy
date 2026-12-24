import { expect, it } from 'vitest';
import { createNewtonDrape } from '../../src/drape/newton';

const cloth = { density: 0.3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 0 };

it('reuses accepted body distances until turn replaces the positions', () => {
  const samples: number[] = [];
  const patch = (y: number) => Float32Array.of(0, y, 0, 0.01, y, 0, 0, y, 0.01);
  const drape = createNewtonDrape({
    rest: Float64Array.of(0, 0, 0.01, 0, 0, 0.01),
    start: patch(0.5), faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
    stitches: [], pins: [], creaseEdges: [],
    distance: (_, y) => { samples.push(y); return y; },
  }, cloth, { sew: 0, release: 0.2 }, 0.05);
  drape.step();
  // Free fall needs only the initial sample and one accepted trial per vertex.
  expect(samples).toHaveLength(6);
  expect(samples[3]).toBeLessThan(0.5);
  samples.length = 0;
  drape.turn!(patch(0.25));
  drape.step();
  expect(samples.slice(0, 3)).toEqual([0.25, 0.25, 0.25]);
  drape.destroy();
});

it('counts each contact once even when cells share a hash bucket', () => {
  // Cells (0,0,0) and (-1,0,1) share a bucket in the 32-slot table.
  const s = 1 / 32;
  const patch = (y: number) => [0, y, 0, -s, y, s, 0, y, s];
  const rest = [0, 0, -s, s, 0, s];
  const drape = createNewtonDrape({
    rest: Float64Array.from([...rest, ...rest]),
    start: Float32Array.from([...patch(0.005), ...patch(0.015)]),
    faces: Uint32Array.of(0, 1, 2, 3, 4, 5), panelOf: Uint16Array.of(0, 0, 0, 1, 1, 1),
    stitches: [], pins: [], creaseEdges: [], distance: () => 1,
  }, cloth, { sew: 1, release: 0.2 });
  drape.step();
  expect(drape.diagnostics().vtPairs).toBe(6);
  drape.destroy();
});

it.each(['typescript', 'wasm'] as const)('checks new contacts before accepting a shorter %s trial', factorBackend => {
  const s = 1 / 32;
  const patch = (z: number) => Float32Array.of(0, 0, z, s, 0, z, 0, s, z, s, s, z);
  const moves: number[] = [];
  let clearProbes = 0;
  const d = createNewtonDrape({
    factorBackend, rest: Float64Array.of(0, 0, s, 0, 0, s, s, s), start: patch(0),
    faces: Uint32Array.of(0, 1, 2, 2, 1, 3), panelOf: new Uint16Array(4),
    stitches: [], pins: [], creaseEdges: [],
    distance: (x, y, z) => {
      // The left edge blocks the full move. The lower right corner misses
      // the slab on that trial but hits it at half the step length.
      if (x < s / 2) return 0.0053 - z;
      if (y < s / 2) return Math.abs(z - 0.005) - 0.001;
      clearProbes++;
      return 1;
    },
  }, cloth, { sew: 0.6, release: 0.4 }, 0.2, p => moves.push(p[2]!));
  d.pin([0, 1, 2, 3], patch(0.01), 1);
  d.step();
  // Reference trajectory with every distance evaluated on every trial, which takes 62 clear probes.
  expect(moves[0]).toBeCloseTo(0.0024959561731070544, 12);
  expect(moves.at(-1)).toBeCloseTo(0.005002971967357597, 12);
  expect(clearProbes).toBeLessThan(62);
  d.destroy();
});
