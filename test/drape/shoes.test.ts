import { expect, it } from 'vitest';
import { barefootDistance, formForHim, scaleGirth } from '../../src/drape/body';
import { withShoes } from '../../src/drape/shoes';

it.each([1, 1.2])('fits both shoes and the contact surface at girth scale %s', scale => {
  const form = scaleGirth(formForHim(), scale);
  const shoes = withShoes({
    positions: new Float32Array(), faces: new Uint32Array(), colours: new Float32Array(),
  }, form);
  expect(shoes.colours.length).toBe(shoes.positions.length);
  expect(Math.max(...shoes.faces)).toBeLessThan(shoes.positions.length / 3);
  for (const side of [-1, 1]) {
    const foot = [];
    for (let i = 0; i < shoes.positions.length; i += 3) {
      if (shoes.positions[i]! * side > 0) foot.push(shoes.positions[i + 2]!);
    }
    expect(Math.max(...foot)).toBeCloseTo(8.88 * scale);
    expect(Math.min(...foot)).toBeCloseTo(-1.91 * scale);
    const x = side * 3.75 * scale, z = 8.4 * scale;
    expect(barefootDistance(form, x, .8, z)).toBeGreaterThan(0);
    expect(form.distance({ x, y: .8, z })).toBeLessThan(0);
    expect(form.distance({ x, y: 2, z })).toBeGreaterThan(0);
  }
});

it('keeps room across the ball while tapering and lowering the toe', () => {
  const form = formForHim();
  const shoes = withShoes({
    positions: new Float32Array(), faces: new Uint32Array(), colours: new Float32Array(),
  }, form);
  function section(z: number) {
    const xs = [], ys = [];
    for (let i = 0; i < shoes.positions.length; i += 3) {
      if (shoes.positions[i]! < 0 || Math.abs(shoes.positions[i + 2]! - z) > .001) continue;
      xs.push(shoes.positions[i]!);
      ys.push(shoes.positions[i + 1]!);
    }
    return { width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) };
  }
  const ball = section(5.4), toe = section(8);
  expect(ball.width).toBeGreaterThan(3.73);
  expect(ball.width).toBeLessThan(4);
  expect(toe.width).toBeLessThan(.65 * ball.width);
  expect(toe.height).toBeLessThan(1.3);
  expect(toe.height).toBeGreaterThan(1);
});

it('uses the same plain shape for black and patent with matte heels', () => {
  const form = formForHim();
  const body = { positions: new Float32Array(), faces: new Uint32Array(), colours: new Float32Array() };
  const brown = withShoes(body, form);
  const black = withShoes(body, form, 'black');
  const patent = withShoes(body, form, 'patent');
  expect(patent.positions).toEqual(black.positions);
  expect(patent.faces).toEqual(black.faces);
  expect(black.colours[0]).toBeLessThan(brown.colours[0]!);
  expect(patent.gloss![0]).toBeGreaterThan(black.gloss![0]!);
  for (const [i, gloss] of patent.gloss!.entries()) {
    if (patent.positions[3*i + 1] === 0) expect(gloss).toBe(0);
  }
});

it.each(['brown', 'black', 'patent'] as const)('uses a cap only on brown shoes (%s)', finish => {
  const body = { positions: new Float32Array(), faces: new Uint32Array(), colours: new Float32Array() };
  const shoes = withShoes(body, formForHim(), finish);
  const atSeam = (v: number, i: number) => i % 3 === 2 && Math.abs(v - 5.92) < .001;
  expect(shoes.positions.some(atSeam)).toBe(finish === 'brown');
  expect(Math.max(...shoes.faces)).toBeLessThan(shoes.positions.length / 3);
  expect(shoes.gloss!.length).toBe(shoes.positions.length / 3);
});

it('follows the barefoot outline at the heel, little toe and big toe', () => {
  const form = formForHim();
  const shoes = withShoes({
    positions: new Float32Array(), faces: new Uint32Array(), colours: new Float32Array(),
  }, form, 'patent');
  // Measure the upper alone, excluding the projecting edge of the sole.
  for (const z of [-1.18, -.79, 5.4, 6.7, 7.45, 7.85]) {
    const xs = [];
    for (let i = 0; i < shoes.positions.length; i += 3) {
      if (shoes.gloss![i / 3] && shoes.positions[i]! > 0 && Math.abs(shoes.positions[i + 2]! - z) < .001)
        xs.push(shoes.positions[i]!);
    }
    const footprint = [];
    for (let x = 2; x < 7; x += .01) {
      for (let y = .3; y < 3; y += .1) {
        if (barefootDistance(form, x, y, z) <= 0) {
          footprint.push(x);
          break;
        }
      }
    }
    const inside = Math.min(...footprint) - Math.min(...xs);
    const outside = Math.max(...xs) - Math.max(...footprint);
    expect(Math.min(inside, outside), 'room at ' + z).toBeGreaterThan(0);
    expect(Math.max(inside, outside), 'excess at ' + z).toBeLessThan(z < 0 ? .25 : .4);
  }
});
