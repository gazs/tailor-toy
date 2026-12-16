import { expect, it } from 'vitest';
import { createNewtonDrape, NEWTON_SCHEDULE } from '../../src/drape/newton';

// A pin pulls a flat patch towards a plane halfway to the target. The first
// correction gets close, then the line search shortens the next correction.
function pullToPlane(backend: 'wasm' | 'typescript', settle: boolean, plane: number) {
  const s = 1 / 32;
  const patch = (z: number) => Float32Array.of(0, 0, z, s, 0, z, 0, s, z);
  const moves: number[] = [];
  const d = createNewtonDrape({
    factorBackend: backend, settle,
    rest: Float64Array.of(0, 0, s, 0, 0, s), start: patch(0),
    faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
    stitches: [], pins: [], creaseEdges: [],
    distance: (_, __, z) => plane + 0.0003 - z,
  }, { density: 0.3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 0 },
  NEWTON_SCHEDULE, 0.2, p => moves.push(p[2]!));
  d.pin([0, 1, 2], patch(0.01), 1);
  d.step();
  const result = { moves, factors: d.diagnostics().factorisations };
  d.destroy();
  return result;
}

it.each(['wasm', 'typescript'] as const)('keeps the tiny accepted sewing move and skips the next %s preview solve', backend => {
  const preview = pullToPlane(backend, true, 0.005);
  const full = pullToPlane(backend, false, 0.005);
  expect(preview.moves).toHaveLength(2);
  expect(preview.moves[1]! - preview.moves[0]!).toBeLessThan(1e-5);
  expect(preview.moves).toEqual(full.moves);
  expect(preview.factors).toBe(2);
  expect(full.factors).toBe(3);
  // A slightly farther plane allows a correction above the tolerance.
  expect(pullToPlane(backend, true, 0.00501).factors).toBe(3);
});

it.each(['wasm', 'typescript'] as const)('rejects costly %s backtracks before evaluating the hinge', factorBackend => {
  // The two triangles share a hinge. The pins pull through the plane, so
  // the second iteration has to backtrack repeatedly to reach the surface.
  const s = 1 / 32;
  const patch = (z: number) => Float32Array.of(0, 0, z, s, 0, z, 0, s, z, s, s, z);
  const accepted: number[] = [];
  const d = createNewtonDrape({
    factorBackend,
    rest: Float64Array.of(0, 0, s, 0, 0, s, s, s), start: patch(0),
    faces: Uint32Array.of(0, 1, 2, 2, 1, 3), panelOf: new Uint16Array(4),
    stitches: [], pins: [], creaseEdges: [], distance: (_, __, z) => 0.0053 - z,
  }, { density: 0.3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 0 },
  NEWTON_SCHEDULE, 0.2, p => accepted.push(p[2]!));
  d.pin([0, 1, 2, 3], patch(0.01), 1);
  d.step();
  expect(d.diagnostics().skippedBending).toBeGreaterThan(0);
  // Reference corrections from evaluating every trial in full.
  expect(accepted).toHaveLength(2);
  expect(accepted[0]).toBeCloseTo(0.004990911234085779, 12);
  expect(accepted[1]).toBeCloseTo(0.005000659203268941, 12);
  d.destroy();
});

it.each(['wasm', 'typescript'] as const)('refines deep preview backtracks on the original %s step grid', factorBackend => {
  // Gravity translates a free triangle by g*h². A capped distance field
  // has zero gradient deep inside, so projection cannot fix a full step.
  const h = 0.2, fall = 9.81 * h * h, s = 1 / 32;
  for (const divisor of [16, 32, 64, 128, 256, 1024, 16384]) {
    const accepted: number[] = [];
    const d = createNewtonDrape({
      factorBackend, settle: true,
      rest: Float64Array.of(0, 0, s, 0, 0, s),
      start: Float32Array.of(0, 0, 0, s, 0, 0, 0, 0, s),
      faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
      stitches: [], pins: [], creaseEdges: [],
      distance: (_, y) => y < -1.5 * fall / divisor ? -0.01 : 0.01,
    }, { density: 0.3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 0 },
    { sew: 0, release: h }, h, p => accepted.push(p[1]!));
    d.step();
    d.destroy();
    expect(accepted[0]).toBeCloseTo(-fall / divisor, 10);
    expect(accepted.every(y => y >= -1.5 * fall / divisor)).toBe(true);
  }
});
