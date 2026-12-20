import { it, expect } from 'vitest';
import { FrameSelector, frameQuality } from '../../src/photoFit/frame';

it('ranks distinct steady frames and restarts after movement, stale input or drift', () => {
  const selection = new FrameSelector();
  function add(time: number, sharpness: number, x = 0.4, yaw = 1, pitch = 0) {
    return selection.add({ time, sharpness, position: [x, x + 0.1], tilt: { pitch, roll: 0 }, yaw });
  }
  expect(add(100, 0.4)).toEqual({ count: 1, keep: true });
  expect(add(100, 0.6)).toEqual({ count: 1, keep: false });
  expect(add(350, 0.7)).toEqual({ count: 2, keep: true });
  expect(add(600, 0.5)).toEqual({ count: 3, keep: false });
  expect(add(850, 0.5, 0.45)).toEqual({ count: 1, keep: true });
  expect(add(1800, 0.4, 0.45)).toEqual({ count: 1, keep: true });
  expect(add(2100, 0.6, 0.45, -5).count).toBe(1);
  expect(add(2300, 0.6, 0.45, 0, 4).count).toBe(0);
  expect(add(2500, 0.6, 0.45, 7).count).toBe(0);
});
it('rejects cropped heads, missing arm gaps and low contrast', () => {
  const w = 120,
    h = 200;
  const mask = new Uint8Array(w * h),
    rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 20; y < 180; y++) {
    mask.fill(1, y * w + 43, y * w + 77);
  }
  const check = () => frameQuality(mask, w, h, rgba, 'front');
  expect(check()).toMatch(/arms/);
  for (let y = 60; y < 120; y++) {
    mask.fill(1, y * w + 27, y * w + 35);
    mask.fill(1, y * w + 85, y * w + 93);
  }
  expect(check()).toMatch(/light/);
  mask.forEach((v, i) => rgba.fill(200 * v, 4 * i, 4 * i + 4));
  expect(check()).toMatchObject({ sharpness: 1 });
  mask[60] = 1;
  expect(check()).toMatch(/Step back/);
});
