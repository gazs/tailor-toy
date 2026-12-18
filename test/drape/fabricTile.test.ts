import { FABRICS } from '../../src/drape/fabrics';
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

it('repeats the cream-edged claret boating stripe twice on a three-inch navy swatch', () => {
  const { pixels, size } = fabricTile(FABRICS.boating!.fabric!, 3);
  function colour(inches: number) {
    const i = 4 * Math.floor(inches * size / 3);
    const [r, g, b] = [pixels[i]!, pixels[i+1]!, pixels[i+2]!];
    return g > 140 ? 'cream' : r > b ? 'claret' : 'navy';
  }
  for (const x of [0, 1.5]) {
    expect([0, 0.23, 0.31, 0.4, 0.75, 1.19, 1.4].map(d => colour(x + d)))
      .toEqual(['claret', 'claret', 'cream', 'navy', 'navy', 'cream', 'claret']);
  }
});
