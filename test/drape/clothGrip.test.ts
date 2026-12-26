import { expect, it } from 'vitest';
import { moveGrip, pinchGrip, gripStep, gripPreview, strokePull } from '../../src/drape/clothGrip';
import { IN } from '../../src/drape/dress';
import { onScreen } from '../../src/drape/glView';

it.each([{}, { distance: 120 }])('moves both grips by the screen drag at constant depth after orbit and zoom %j', projection => {
  const cam = { ...projection, azimuth: 2.5, elevation: 0.7, scale: 51, midY: 45, panX: 39, panY: 30 };
  const canvas = { clientWidth: 720, clientHeight: 640 } as HTMLCanvasElement;
  const start = Float32Array.of(.1, 1.3, .15, .08, 1.2, .1);
  const moved = moveGrip(start, 25, -38, cam);
  for (const i of [0, 3]) {
    const project = (p: Float32Array) => onScreen(cam, canvas, p[i]! / IN, p[i+1]! / IN, p[i+2]! / IN);
    const a = project(start), b = project(moved);
    expect(b[0] - a[0]).toBeCloseTo(25, 3);
    expect(b[1] - a[1]).toBeCloseTo(-38, 3);
    expect(b[2]).toBeCloseTo(a[2], 4);
  }
});

it('pinches symmetrically and leaves space between the two layers', () => {
  const p = Float32Array.of(0, 0, 0, .04, .03, 0);
  const q = pinchGrip(p, 0, 1);
  expect(q[0]! + q[3]!).toBeCloseTo(.04, 6);
  expect(q[1]! + q[4]!).toBeCloseTo(.03, 6);
  expect(Math.hypot(q[0]! - q[3]!, q[1]! - q[4]!)).toBeCloseTo(.003, 6);
  expect(pinchGrip(p, 0, 0).every(Number.isFinite)).toBe(true);
});

it('allows distant picks and advances each spring gradually', () => {
  const p = Float32Array.of(0, 0, 0, 12 * IN, 0, 0);
  const target = pinchGrip(p, 0, 1);
  const step = gripStep(p, [0, 1], target);
  expect(step[0]).toBeCloseTo(IN / 2, 6);
  expect(step[3]).toBeCloseTo(11.5 * IN, 6);
  expect(gripStep(target, [0, 1], target)).toEqual(target);
});

it('previews a bounded local movement without changing the solver positions', () => {
  const p = Float32Array.of(0, 0, 0, IN, 0, 0, 4 * IN, 0, 0);
  const q = gripPreview(p, [0, 1], Float32Array.of(0, IN * 4, 0, IN, IN / 4, 0));
  expect(q.centres[3]).toBeCloseTo(1, 6);
  expect(q.deltas[1]).toBeCloseTo(.5, 6);
  expect(q.deltas[4]).toBeCloseTo(.25, 6);
  expect(p[1]).toBe(0);
});

it('lets a single dragged point move farther while keeping the preview and spring bounded', () => {
  const p = Float32Array.of(0, 0, 0);
  const goal = Float32Array.of(3 * IN, 4 * IN, 0);
  const step = gripStep(p, [0], goal, true);
  const preview = gripPreview(p, [0], goal);
  expect(Math.hypot(...step)).toBeCloseTo(1.5 * IN, 6);
  expect(preview.deltas[0]).toBeCloseTo(.9, 6);
  expect(preview.deltas[1]).toBeCloseTo(1.2, 6);
  expect(Math.hypot(...gripStep(p, [0], goal))).toBeCloseTo(IN / 2, 6);
});

it('draws a stroke across the view the way the pointer goes, once it has gone far enough', () => {
  const cam = { azimuth: Math.PI, elevation: 0, scale: 51, midY: 45, panX: 39, panY: 30, distance: 120 };
  expect(strokePull([100, 100], 104, 100, cam)).toBeUndefined();
  // Seen from behind, a stroke to the right runs towards negative x.
  const right = strokePull([100, 100], 140, 100, cam)!;
  expect(right.pull[0]).toBeCloseTo(-1, 5);
  expect(right.trail).toEqual([124, 100]);
  expect(strokePull([100, 100], 100, 140, cam)!.pull[1]).toBeCloseTo(-1, 5);
});
