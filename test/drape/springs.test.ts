import { expect, it } from 'vitest';
import { createNewtonDrape } from '../../src/drape/newton';

for (const factorBackend of ['typescript', 'wasm'] as const) {
  it.each(['stitches', 'ties'] as const)(`${factorBackend} moves two equal patches symmetrically under %s`, kind => {
    // Each vertex has the same mass and spring. Both triangles translate
    // rigidly, so the three coordinate solves reduce to a two-mass spring.
    const s = 1 / 32, h = 0.5, density = 0.3, stiffness = 0.01;
    const triangle = [0, 0, s, 0, 0, s];
    const patch = (z: number) => [0, 0, z, s, 0, z, 0, s, z];
    const pairs = [[0, 3], [4, 1], [2, 5]] as const;
    const d = createNewtonDrape({
      factorBackend, rest: Float64Array.from([...triangle, ...triangle]),
      start: Float32Array.from([...patch(0), ...patch(s)]),
      faces: Uint32Array.of(0, 1, 2, 3, 4, 5), panelOf: Uint16Array.of(0, 0, 0, 1, 1, 1),
      stitches: kind === 'stitches' ? pairs : [], ties: kind === 'ties' ? pairs : [],
      pins: [], creaseEdges: [], distance: () => 1,
    }, { density, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: stiffness },
    { sew: 1, release: 0.2 }, h);
    d.step();
    const mass = density * s * s / 6;
    const gap = kind === 'ties' ? 0.0006 : 0;
    const move = stiffness * (s - gap) / (mass / (h * h) + 2 * stiffness);
    const positions = d.snapshot();
    [...patch(move), ...patch(s - move)].forEach((x, i) => expect(positions[i]).toBeCloseTo(x, 8));
    d.destroy();
  });
}
