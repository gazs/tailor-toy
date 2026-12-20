import { expect, it } from 'vitest';
import { estimate, inspectMask, minClearance, profile } from '../../src/photoFit/fit';

it('ignores detached arms and normalises a crop to subject height', () => {
  const mask = new Uint8Array(100 * 120);
  for (let y = 10; y < 110; y++) {
    const i = y * 100;
    mask.fill(255, i + 40, i + 60);
    mask.fill(255, i + 15, i + 22);
  }
  const front = profile(mask, 100, 120, 128);
  expect(front[500]).toEqual([-100, 100]);
  const side = [...front];
  for (let i = 230; i < 320; i++) front[i] = [-180, 180];
  const guess = estimate({ front, side, height: 170 });
  expect(guess.chest).toBeCloseTo(Math.PI * 34);
  expect(guess.waist).toBeCloseTo(guess.chest);
});

it('rejects an empty mask', () => {
  expect(() => profile(new Uint8Array(10000), 100, 100, 128)).toThrow('full-length');
});

it('requires sustained, bilateral separation at the front waist', () => {
  const mask = new Uint8Array(100 * 100);
  for (let y = 0; y < 100; y++) {
    const at = 100 * y;
    mask.fill(1, at + 40, at + 60);
    mask.fill(1, at + 29, at + 35);
    mask.fill(1, at + 65, at + 71);
  }
  const read = () => inspectMask(mask, 100, 100, 0.5);
  expect(read().clearance).toBe(1);
  expect(read().outline[380]).toEqual([-100, 100]);
  for (let y = 34; y <= 43; y++) mask.fill(1, 100 * y + 35, 100 * y + 40);
  expect(read().clearance).toBe(0);
  mask.fill(0, 3835, 3840);
  expect(read().clearance).toBeLessThan(minClearance);
});
