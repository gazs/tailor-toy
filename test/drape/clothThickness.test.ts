import { expect, it } from 'vitest';
import { clothDetail, clothEdges } from '../../src/drape/glView';
import { thicknessInches } from '../../src/drape/clothThickness';

it('uses both skins when a ply spans a device pixel, including on high-density displays', () => {
  const cloth = { colour: '#888' };
  const thickness = thicknessInches(14.25);
  expect(clothDetail(cloth, thickness, 30, false)).toBe('single');
  expect(clothDetail(cloth, thickness, 30 * 2, false)).toBe('solid');
  expect(clothDetail(cloth, thicknessInches(22), 30, false)).toBe('solid');
  expect(clothDetail(cloth, 0.025, 40, false)).toBe('solid');
  expect(clothDetail(cloth, thickness, 10, true)).toBe('solid');
});

it('keeps draft, panel and button geometry unoffset at every scale', () => {
  const colour = '#888';
  expect(clothDetail(undefined, 0.1, 100, true)).toBe('flat');
  expect(clothDetail({ colour, finish: 'draft' }, 0.1, 100, true)).toBe('flat');
  expect(clothDetail({ colour, button: 'horn' }, 0.1, 100, false)).toBe('flat');
});

it('closes both skins around the perimeter without a wall on the shared diagonal', () => {
  const edges = clothEdges(new Uint32Array([0, 1, 2, 2, 3, 0]), 4);
  expect([...edges]).toEqual([
    0, 4, 1, 1, 4, 5,
    1, 5, 2, 2, 5, 6,
    2, 6, 3, 3, 6, 7,
    3, 7, 0, 0, 7, 4,
  ]);
});

it.each([[5.94, 0.25], [10, 0.42], [14.25, 0.60], [22, 0.93], [17.5, 0.74]])(
  'estimates a %s oz ply at %s mm', (oz, mm) => {
    expect(thicknessInches(oz!) * 25.4).toBeCloseTo(mm!, 2);
  },
);

it('omits only the cut edge enclosed by a continuous facing', () => {
  const faces = new Uint32Array([0, 1, 2]);
  const edges = clothEdges(faces, 3, new Set([0, 1]));
  expect([...edges]).toEqual([1, 4, 2, 2, 4, 5, 2, 5, 0, 0, 5, 3]);
});
