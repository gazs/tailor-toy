import { describe, it, expect } from 'vitest';
import { align, compare, level, orientation, render, surface } from '../../src/photoFit/camera';
import { customFigure } from '../../src/drape/customFigure';
import { solve } from '../../src/photoFit/solve';
import { synthetic, tapes, truth } from '../../src/photoFit/synthetic';
import { phoneTilt } from '../../src/photoFit/capture';
import { fit } from '../../src/photoFit/fit';

describe('camera-aware silhouette fitting', () => {
  it('reads gravity for portrait rear-camera shots and rejects missing or steep angles', () => {
    expect(phoneTilt(85, 0)).toEqual({ pitch: 5, roll: -0 });
    expect(phoneTilt(95, 0)).toEqual({ pitch: -5, roll: 0 });
    expect(phoneTilt(80, -90)).toEqual({ pitch: 0, roll: 10 });
    expect(phoneTilt(80, 90)).toEqual({ pitch: 0, roll: -10 });
    expect(phoneTilt(null, 0)).toBeUndefined();
    expect(phoneTilt(40, 0)).toBeUndefined();
    expect(phoneTilt(0, 0)).toBeUndefined();
  });
  it('uses image aspect ratio and ignores occluded landmark hints', () => {
    const l = Array.from({ length: 25 }, () => ({ x: 0.5, y: 0.65, z: 0, visibility: 1 }));
    l[11]!.x = 0.72;
    l[12]!.x = 0.32;
    l[11]!.y = l[12]!.y = 0.25;
    expect(orientation(l, 1000, 2000, 'front').roll).toBeCloseTo((Math.atan(0.025) * 180) / Math.PI);
    l[11]!.visibility = 0.1;
    expect(orientation(l, 1000, 2000, 'front')).toEqual({});
  });
  it('recovers image translation and supports both signs of roll', () => {
    const mesh = surface(customFigure(truth).form, truth.height);
    for (const roll of [-15, -10, -5, 5, 10, 15]) {
      const target = render(mesh, 'front', { ...level, roll });
      for (const row of target) {
        row[0] += 22;
        row[1] += 22;
      }
      const exact = compare(mesh, 'front', target, { ...level, roll })!;
      expect(exact.shift).toBeCloseTo(22);
      expect(exact.absolute).toBeCloseTo(0);
      // The coarse angular search spans 14 degrees. The joint solver refines it.
      const seed = align(mesh, 'front', target, level, {}, true, false);
      expect(Math.abs(seed.camera.roll - roll)).toBeLessThanOrEqual(1.5);
    }
  });
  it('loses the side yaw sign in the orthographic limit', () => {
    const mesh = surface(customFigure(truth).form, truth.height);
    const target = render(mesh, 'side', { ...level, yaw: 12 });
    expect(compare(mesh, 'side', target, { ...level, yaw: -12 })!.absolute).toBeGreaterThan(1);
    const far = { ...level, distance: 1e10 };
    const ortho = render(mesh, 'side', { ...far, yaw: 12 });
    expect(compare(mesh, 'side', ortho, { ...far, yaw: -12 })!.absolute).toBeCloseTo(0);
  });
  it('solves coupled parameters without assuming independent residuals', () => {
    const { x } = solve([0, 0], (x) => ({ x, error: [x[0]! + x[1]! - 5, x[0]! - x[1]! - 1] }));
    expect(x[0]).toBeCloseTo(3);
    expect(x[1]).toBeCloseTo(2);
  });
  it('fits different cameras to a shared torso without changing the tapes', () => {
    const s = synthetic({ roll: 5 }, { roll: -5 });
    const { best } = fit(s, tapes);
    expect(best.front.camera.roll).toBeCloseTo(5, 0);
    expect(Math.abs(best.side.camera.roll + 5)).toBeLessThan(2);
    expect(best.values.chest).toBeCloseTo(truth.chest);
    expect(best.values.waist).toBeCloseTo(truth.waist);
    expect(best.values.seat).toBeCloseTo(truth.seat);
    expect(best.mae).toBeLessThan(2);
  }, 60000);
});
