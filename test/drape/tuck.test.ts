import { expect, it } from 'vitest';
import { formForHim } from '../../src/drape/body';
import { IN } from '../../src/drape/dress';
import { bandTargets } from '../../src/drape/tuck';

it('keeps the waistband at the requested height without burying pins or removing ease', () => {
  const form = formForHim();
  const { waist } = form.levels;
  const positions = Float32Array.from([
    0, waist.y - 1, waist.z - waist.b + 1,
    0, waist.y - 1, waist.z + waist.b + 1,
  ], v => v * IN);
  const p = bandTargets(form, positions, [0, 1], IN);
  expect(p[1]! / IN).toBeCloseTo(waist.y);
  expect(p[4]! / IN).toBeCloseTo(waist.y);
  expect(form.distance({ x: p[0]! / IN, y: p[1]! / IN, z: p[2]! / IN })).toBeGreaterThan(0);
  expect(p[5]).toBe(positions[5]);
});
