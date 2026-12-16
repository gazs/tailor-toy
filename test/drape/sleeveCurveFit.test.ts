import { expect, it } from 'vitest';
import { sleeveCurveFit } from '../../src/drape/sleeveCurveFit';
import type { Path } from '../../src/geom/types';

it('moves both mirrored panels near an edited curve and leaves distant cloth alone', () => {
  const line = (y: number): Path => ({ start: {x:0,y}, segments:[{kind:'line',to:{x:2,y}}] });
  const mesh = { rest: new Float64Array([1,0,-1,0,1,10]), panelOf: new Uint16Array([0,1,0]), panels:['forepart','forepart mirrored'] };
  const result = sleeveCurveFit(mesh, [line(0),line(0)], [line(1),line(0)]);
  expect(result[1]).toBeCloseTo(-1);
  expect(result[3]).toBeCloseTo(-1);
  expect(result[5]).toBe(10);
});
