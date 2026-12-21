import { describe, it, expect } from 'vitest';
import { CPG_UNIFORMS } from '../../src/draft/cpg/uniforms';
import { edges, signedArea } from '../../src/geom/path';
import { segmentIntersect } from '../../src/geom/intersect';
import { dist } from '../../src/geom/vec';

for (const mod of CPG_UNIFORMS)
  describe(mod.name, () => {
    const m = mod.exampleMeasures;
    it('places each labelled instruction once, with the printed chest and waist depths', () => {
      expect(mod.validate(m)).toEqual([]);
      const table = mod.points(m);
      expect(new Set(table.map((t) => t.id)).size).toBe(table.length);
      const get = (id: string) => table.find((t) => t.id === id)!.at;
      expect(get('1').y).toBeCloseTo(-(m.chest / 3 + 6) / 2 - (mod.key.includes('greatcoat') ? 0.5 : 0));
      expect(get('2').y).toBeCloseTo(-m.naturalWaist - 0.25);
      for (const t of table) expect(t.reading.length, t.id).toBeGreaterThan(20);
    });
    it('closes and winds each piece without crossing it at the example and changed sizes', () => {
      for (const d of [0, 2, -2, 6, -6]) {
        const { pieces } = mod.draft({
          ...m,
          chest: m.chest + d,
          waist: m.waist + d,
          ...(m.seat ? { seat: m.seat + d } : {}),
        });
        expect(pieces.map((t) => t.label)).toEqual(expect.arrayContaining(['back', 'forepart']));
        for (const { path, label } of pieces) {
          const ring = edges(path);
          expect(dist(path.start, path.segments.at(-1)!.to)).toBeLessThan(1e-8);
          expect(signedArea(path), label).toBeGreaterThan(0);
          for (let i = 0; i < ring.length; i++)
            for (let j = i + 2; j < ring.length - (i === 0 ? 1 : 0); j++) {
              const a = ring[i]!,
                b = ring[j]!;
              const hit = segmentIntersect(a.a, a.b, b.a, b.b);
              if (hit && [a.a, a.b, b.a, b.b].every((pt) => dist(pt, hit) > 1e-7))
                expect.fail(`${label} crosses at ${JSON.stringify(hit)} on chest ${m.chest + d} edges ${i},${j}`);
            }
        }
      }
    });
  });

function example(key: string) {
  const mod = CPG_UNIFORMS.find((candidate) => candidate.key === 'cpg-' + key)!;
  const table = mod.points(mod.exampleMeasures);
  const get = (id: number | string) => table.find((t) => t.id === String(id))!.at;
  return { get, pieces: mod.draft(mod.exampleMeasures).pieces };
}

it('distinguishes the two frocks by their printed skirt spring', () => {
  for (const [key, spring] of [
    ['hunt-frock-coat', 2.5],
    ['clerical-frock-coat', 1],
  ] as const) {
    const { get } = example(key);
    expect(dist(get(44), get(45))).toBeCloseTo(spring);
    expect(dist(get(45), get(46))).toBeCloseTo(0.5);
  }
});

it('measures the hunting coat lapel from 56 and the reefer lapel from 40', () => {
  const tail = example('hunt-tail-coat');
  const naval = example('naval-reefer-jacket');
  expect(dist(tail.get(56), tail.get(57))).toBeCloseTo(3);
  expect(dist(naval.get(40), naval.get(43))).toBeCloseTo(3);
  expect(tail.pieces.map((p) => p.label)).toContain('lapel');
});

it('applies the linen collar deduction and the direct shoulder reduction on the Army No. 1', () => {
  const { get } = example('army-no1-jacket');
  expect(dist(get(32), get(35))).toBeCloseTo(15 / 6 - 0.25);
  expect(dist(get(7), get(12)) - dist(get(32), get(33))).toBeCloseTo(0.25);
});

it('includes the attachment pieces from 55 and half-belt from 57', () => {
  const jacket = example('raf-service-jacket');
  const coat = example('raf-greatcoat');
  function area(pieces: typeof jacket.pieces, label: string) {
    return signedArea(pieces.find((p) => p.label === label)!.path);
  }
  expect(area(jacket.pieces, 'belt loop')).toBeCloseTo(1.5 * 0.375);
  expect(area(jacket.pieces, 'belt runner')).toBeCloseTo(2.5 * 0.5);
  expect(area(coat.pieces, 'half-belt')).toBeCloseTo(coat.get(13).x * 2 * 2.5);
});

for (const mod of CPG_UNIFORMS) {
  it(mod.name + ' rounds the front neck off the shoulder and into the gorge', () => {
    const fore = mod.draft(mod.exampleMeasures).pieces.find((piece) => piece.label === 'forepart')!.path;
    const start = fore.segments[3]!.to;
    const neck = fore.segments[4]!;
    if (neck.kind !== 'cubic') throw Error('Missing front neck curve');
    expect(neck.c1.y).toBeGreaterThan(start.y);
    expect(neck.c1.x).toBeGreaterThan(start.x);
    expect(neck.c2.x).toBeLessThan(neck.to.x);
    const n = Number(mod.source.at.match(/\d+/)![0]);
    if ([45, 46, 48, 50, 51, 54].includes(n)) {
      const end = fore.segments[5]!.to;
      expect((neck.to.x - neck.c2.x) * (end.y - neck.to.y)).toBeCloseTo(
        (neck.to.y - neck.c2.y) * (end.x - neck.to.x),
        7,
      );
    }
  });
}
it('walks the sloping 27–28 on the RAF greatcoat', () => {
  const { get } = example('raf-greatcoat');
  expect(dist(get(27), get(28))).toBeCloseTo(dist(get(20), get(27)) - 0.375, 7);
});
