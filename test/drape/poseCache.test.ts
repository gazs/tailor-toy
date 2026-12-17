import { expect, it } from 'vitest';
import { loadPose, poseKey, savePose } from '../../src/drape/poseCache';

it('matches equivalent setups and separates personal figures, cuts, topology and cloth', async () => {
  const setup = { figureInput: { chest: 40 }, rest: Float64Array.of(1, 2), faces: Uint32Array.of(0, 1, 2), bend: 1 };
  const key = await poseKey(setup);
  expect(key).toHaveLength(64);
  expect(await poseKey(structuredClone(setup))).toBe(key);
  for (const change of [{ figureInput: { chest: 41 } }, { rest: Float64Array.of(1, 2.01) },
    { faces: Uint32Array.of(0, 2, 1) }, { bend: 2 }]) {
    expect(await poseKey({ ...setup, ...change })).not.toBe(key);
  }
});

it('isolates stored baselines from edits and rejects corrupt or incompatible positions', async () => {
  const p = Float32Array.of(1, 2, 3);
  await savePose('fit', p);
  p[0] = NaN;
  await savePose('fit', p);
  expect(await loadPose('fit', 6)).toBeUndefined();
  const copy = await loadPose('fit', 3);
  copy![1] = 10;
  expect(await loadPose('fit', 3)).toEqual(Float32Array.of(1, 2, 3));
});
