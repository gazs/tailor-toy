import { expect, it } from 'vitest';
import { dressedDistance, threadSleeves, type Shell } from '../../src/drape/layers';

const stand = (_x: number, _y: number, z: number) => z;
const panel = (z: number): Shell => ({
  positions: Float32Array.of(-0.009, -0.006, z, 0.009, -0.006, z, 0, 0.012, z),
  faces: Uint32Array.of(0, 1, 2),
});

it('keeps the bare stand exact outside the clothing', () => {
  expect(dressedDistance(stand, [])).toBe(stand);
  const dressed = dressedDistance(stand, [panel(0.01)]);
  expect(dressed(0.08, 0, 0.001)).toBe(0.001);
  expect(dressed(0, 0, -0.07)).toBe(-0.07);
});

it('builds outward from every worn shell, independently of face winding', () => {
  const inner = panel(0.006);
  const outer = panel(0.014);
  outer.faces.reverse();
  const first = dressedDistance(stand, [inner]);
  const both = dressedDistance(stand, [inner, outer]);
  expect(first(0, 0, 0.012)).toBeGreaterThan(0);
  expect(both(0, 0, 0.012)).toBeLessThan(0);
  expect(both(0, 0, 0.017)).toBeCloseTo(0, 5);
  expect(both(0, 0, 0.018)).toBeGreaterThan(0);
  // The solver uses finite differences to determine the direction to push.
  expect(both(0, 0, 0.014001) - both(0, 0, 0.013999)).toBeCloseTo(0.000002, 8);
});

it('threads both sleeves separately and leaves the coat body alone', () => {
  const sleeve = Uint8Array.of(1, 1, 1, 1, 0);
  const inner = { sleeve, positions: Float32Array.of(-0.3, 1, 0, -0.2, 1, 0, 0.2, 1, 0, 0.3, 1, 0, 0, 1, 0), faces: new Uint32Array() };
  const outer = { ...inner, positions: Float32Array.of(-0.5, 1, 0.1, -0.3, 1, 0.1, 0.3, 1, 0.1, 0.5, 1, 0.1, 0, 1, 0.1) };
  threadSleeves(outer, inner);
  const expected = [-0.35, 1, 0, -0.15, 1, 0, 0.15, 1, 0, 0.35, 1, 0, 0, 1, 0.1];
  expected.forEach((x, i) => expect(outer.positions[i]).toBeCloseTo(x));
});

it('pushes a coat hem out through a loose trouser front even behind the pleats', () => {
  const trousers = {
    bridgeLegs: true,
    positions: Float32Array.from([0.84, 0.92, 1].flatMap(y => [
      -0.06, y, 0.08, 0.06, y, 0.08, -0.06, y, -0.08, 0.06, y, -0.08,
    ])),
    faces: new Uint32Array(),
  };
  const dressed = dressedDistance(stand, [trousers]);
  expect(dressed(0, 0.92, 0.03)).toBeLessThan(0);
  expect(dressed(0, 0.92, 0.031)).toBeGreaterThan(dressed(0, 0.92, 0.03));
  expect(dressed(0, 0.92, 0.083)).toBeCloseTo(0, 5);
  expect(dressed(0, 1.1, 0.03)).toBe(0.03);
});
