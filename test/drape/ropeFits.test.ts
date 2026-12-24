import { expect, it } from 'vitest';
import { RopeFits } from '../../src/drape/ropeFits';

it('compares against the last distinct settled setting, including off', () => {
  const fits = new RopeFits();
  const p = Float32Array.of(1,2,3);
  fits.remember(0,p);
  expect(fits.reference).toBeUndefined();
  p[0] = 4;
  fits.remember(0.25,p);
  fits.remember(0.25,p);
  expect(fits.previous).toBe(0);
  expect(fits.reference?.[0]).toBe(1);
  const restored = fits.recall(0)!;
  restored[0] = 8;
  expect(fits.reference?.[0]).toBe(1);
  fits.remember(0, fits.recall(0)!);
  expect(fits.previous).toBe(0.25);
  expect(fits.reference?.[0]).toBe(4);
  expect(fits.recall(0.375)).toBeUndefined();
});
