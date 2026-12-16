import { expect, it } from 'vitest';
import { fabricTile } from '../../src/drape/fabricTile';

it('centres stripes on the repeat boundary and adds horizontal lines only for checks', () => {
  for (const across of [false, true]) {
    const { inches, pixels, size } = fabricTile({
      colour: '#000000',
      lines: { colour: '#ffffff', every: 0.5, width: 1/32, across },
    });
    expect(inches).toBe(0.5);
    const white = (x: number, y: number) => pixels[4 * (x + y * size)]! > 128;
    const row = Array.from({ length: size }, (_, i) => white(i, size/2));
    expect(row.filter(Boolean).length * inches / size).toBe(1/32);
    expect(row[0] && row[size-1]).toBe(true);
    expect(white(size/2, 0)).toBe(across);
  }
});

it('keeps the stripe count when garments share three-inch texture coordinates', () => {
  for (const every of [0.5, 0.75, 3]) {
    const { pixels, size } = fabricTile({
      colour: '#000000',
      lines: { colour: '#ffffff', every, width: 1/32 },
    }, 3);
    const row = Array.from({ length: size }, (_, i) => pixels[i*4]! > 128);
    expect(row.filter((on, i) => on && !row[(i+1) % size])).toHaveLength(3/every);
  }
});
