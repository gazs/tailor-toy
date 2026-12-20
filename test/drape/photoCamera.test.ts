import { describe, it, expect } from 'vitest';
import {
  assessYaw,
  align,
  compare,
  level,
  orientation,
  render,
  surface,
  torsoYaw,
} from '../../src/photoFit/camera';
import { customFigure } from '../../src/drape/customFigure';
import { solve } from '../../src/photoFit/solve';
import { synthetic, tapes, truth } from '../../src/photoFit/synthetic';
import { Alignment, phoneTilt, turnPrompt } from '../../src/photoFit/capture';
import { fit } from '../../src/photoFit/fit';

describe('camera-aware silhouette fitting', () => {
  it('reads gravity for unmirrored portrait selfie shots and rejects missing or steep angles', () => {
    expect(phoneTilt(85, 0)).toEqual({ pitch: -5, roll: 0 });
    expect(phoneTilt(95, 0)).toEqual({ pitch: 5, roll: -0 });
    expect(phoneTilt(80, -90)).toEqual({ pitch: -0, roll: -10 });
    expect(phoneTilt(80, 90)).toEqual({ pitch: -0, roll: 10 });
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

describe('person-relative yaw', () => {
  function pose(yaw: number, pitch = 0, roll = 0) {
    const [a, p, r] = [yaw, pitch, roll].map((n) => (n * Math.PI) / 180) as [number, number, number];
    const pts = Array.from({ length: 25 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 }));
    for (const i of [11, 23]) {
      const w = i === 11 ? 0.4 : 0.3;
      pts[i] = {
        x: w * (Math.cos(r) * Math.cos(a) - Math.sin(r) * Math.sin(p) * Math.sin(a)),
        y: w * (Math.sin(r) * Math.cos(a) + Math.cos(r) * Math.sin(p) * Math.sin(a)),
        z: -w * Math.cos(p) * Math.sin(a),
        visibility: 1,
      };
    }
    return pts;
  }
  it('measures deviation from the requested front or right-facing side view', () => {
    for (const yaw of [-15, -5, 0, 5, 15]) {
      expect(torsoYaw(pose(yaw, 6, -4), 'front', { pitch: 6, roll: -4 })).toBeCloseTo(yaw);
      expect(torsoYaw(pose(yaw - 90, 6, -4), 'side', { pitch: 6, roll: -4 })).toBeCloseTo(yaw);
    }
    expect(Math.abs(torsoYaw(pose(90), 'side')!)).toBeCloseTo(180);
  });
  it('does not report a good angle for missing, hidden or twisted landmarks', () => {
    const pts = pose(0);
    pts[23] = pose(40)[23]!;
    expect(torsoYaw(pts, 'front')).toBeUndefined();
    expect(assessYaw(pts, 'front').state).toBe('twisted');
    expect(orientation(pts, 360, 640, 'front').yaw).toBeUndefined();
    pts[23] = pose(0)[23]!;
    pts[11]!.visibility = 0.2;
    expect(torsoYaw(pts, 'front')).toBeUndefined();
    expect(torsoYaw([], 'side')).toBeUndefined();
    expect(assessYaw(pts, 'front').state).toBe('missing');
  });
});

describe('capture guidance', () => {
  it('requires three stable estimates and drops stale or interrupted sequences', () => {
    const guide = new Alignment();
    const tilt = { pitch: 0, roll: 0 };
    for (const t of [100, 400, 700]) guide.update(3, tilt, t);
    expect(guide.ready).toBe(true);
    guide.update(-4, tilt, 1000);
    expect(guide.ready).toBe(false);
    guide.update(-3, tilt, 1300);
    guide.update(-4, tilt, 1600);
    expect(guide.ready).toBe(true);
    guide.update(-4, tilt, 2700);
    expect(guide.ready).toBe(false);
    guide.update(-3, tilt, 3000);
    guide.update(0, { roll: 0, pitch: 3 }, 3300);
    guide.update(0, tilt, 3600);
    guide.update(0, tilt, 3900);
    expect(guide.ready).toBe(false);
    guide.update(undefined, tilt, 4200);
    expect(guide.ready).toBe(false);
  });
  it('describes corrections relative to the target image', () => {
    expect(turnPrompt('front', 10)).toContain('right');
    expect(turnPrompt('front', -8)).toContain('left');
    expect(turnPrompt('side', 10)).toContain('away');
    expect(turnPrompt('side', -8)).toContain('towards');
    expect(turnPrompt('side', 180)).toContain('right edge');
  });
});

it('uses a measured distance for close phone shots and rejects impossible distances', () => {
  const sample = synthetic({ distance: 0.83, yaw: 5 }, { distance: 0.83, yaw: -5 });
  sample.distanceCm = sample.height * 0.83;
  const { best } = fit(sample, tapes);
  for (const view of ['front', 'side'] as const) {
    expect(Math.abs(best[view].camera.distance - 0.83)).toBeLessThan(0.06);
  }
  expect(() => fit({ ...sample, distanceCm: 10 }, tapes)).toThrow(/phone distance/);
}, 60000);
