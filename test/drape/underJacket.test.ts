import { expect, it } from 'vitest';
import { formForHim } from '../../src/drape/body';
import { IN } from '../../src/drape/dress';
import { insideCoatSleeves, shirtUnderJacket, trousersUnderJacket } from '../../src/drape/underJacket';
import { threadSleeves } from '../../src/drape/layers';

it('takes up air over the back, retaining the collar and tails and the original drape', () => {
  const form = formForHim();
  const { chest, waist, nape } = form.levels;
  const p = Float32Array.from(
    [0, chest.y, chest.z - chest.b - 1, 0, nape.y, nape.z - 3, 0, waist.y - 1, waist.z + 5],
    (x) => x * IN,
  );
  const before = p.slice();
  const shell = { positions: p, faces: new Uint32Array() };
  const mesh = { panels: ['back', 'collar', 'front'], panelOf: Uint16Array.of(0, 1, 2) };
  const fit = shirtUnderJacket(shell, mesh, form);
  expect(p).toEqual(before);
  expect(fit.positions.slice(3)).toEqual(before.slice(3));
  const gap = (a: Float32Array) => form.distance({ x: a[0]! / IN, y: a[1]! / IN, z: a[2]! / IN });
  expect(gap(fit.positions)).toBeGreaterThan(0);
  expect(gap(fit.positions)).toBeLessThan(0.25 * gap(before));
});

it('compresses both hanging sleeves while keeping the cuffs full width and cap shape intact', () => {
  const form = formForHim();
  const pit = form.levels.armpit.y;
  const p: number[] = [],
    pieces: number[] = [];
  for (const side of [-1, 1])
    for (const d of [20, 18, 10, 2, 0]) {
      for (const x of [10, 14]) {
        p.push(side * x * IN, (pit - d) * IN, 0);
        pieces.push(d >= 18 ? 1 : 0);
      }
    }
  const shell = { positions: Float32Array.from(p), faces: new Uint32Array() };
  const fit = shirtUnderJacket(shell, { panels: ['sleeve', 'cuff'], panelOf: Uint16Array.from(pieces) }, form);
  for (const i of [0, 30]) {
    const width = (j: number) => Math.abs(fit.positions[i + j + 3]! - fit.positions[i + j]!) / IN;
    expect(width(0)).toBeCloseTo(4);
    expect(width(12)).toBeLessThan(3);
  }
  const inside = insideCoatSleeves(fit, form);
  expect(inside.slice(0, 12)).toEqual(fit.positions.slice(0, 12));
  expect(inside.every((p, i) => Math.abs(p - fit.positions[i]!) <= 0.00501)).toBe(true);
  const outer = { ...shell, sleeve: fit.sleeve!, positions: shell.positions.slice() };
  threadSleeves(outer, fit);
  expect(outer.positions[27]! - outer.positions[24]!).toBeCloseTo(shell.positions[27]! - shell.positions[24]!);
  expect(outer.positions[57]! - outer.positions[54]!).toBeCloseTo(shell.positions[57]! - shell.positions[54]!);
});

it('takes up a loose shirt back below the waist only when untucked, releasing the hem', () => {
  const form = formForHim();
  const { waist, fork } = form.levels;
  const positions = Float32Array.from([
    0, waist.y - 1, waist.z - waist.b - 2,
    0, fork.y - 1, waist.z - waist.b - 2,
  ], x => x * IN);
  const shell = { positions, faces: new Uint32Array() };
  const mesh = { panels: ['back'], panelOf: Uint16Array.of(0, 0) };
  const tucked = shirtUnderJacket(shell, mesh, form, true);
  const loose = shirtUnderJacket(shell, mesh, form, false);
  expect(tucked.positions).toEqual(positions);
  expect(loose.positions.slice(3)).toEqual(positions.slice(3));
  const [x, y, z] = loose.positions.map(v => v / IN);
  const gap = form.distance({ x: x!, y: y!, z: z! });
  expect(gap).toBeGreaterThan(0);
  expect(gap).toBeLessThan(0.5);
});

it('lets the waist yield under a coat without moving the legs or the original trouser drape', () => {
  const form = formForHim();
  const { waist, fork } = form.levels;
  const positions = Float32Array.from([
    0, waist.y, waist.z - waist.b - 1,
    2, fork.y - 2, -4,
  ], x => x * IN);
  const original = positions.slice();
  const shell = { positions, faces: new Uint32Array() };
  const fit = trousersUnderJacket(shell, form);
  expect(positions).toEqual(original);
  expect(fit.bridgeLegs).toBe(true);
  expect(fit.positions.slice(3)).toEqual(original.slice(3));
  expect(fit.positions[1]).toBe(original[1]);
  const gap = (p: Float32Array) => form.distance({ x: p[0]! / IN, y: p[1]! / IN, z: p[2]! / IN });
  expect(gap(fit.positions)).toBeGreaterThan(0);
  expect(gap(fit.positions)).toBeLessThan(gap(original));
});
