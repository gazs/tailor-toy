import { expect, it } from 'vitest';
import { JODHPURS } from '../../src/draft/cpg/riding';
import { FLIP } from '../../src/draft/pieces';
import { applyToPath } from '../../src/geom/mat';
import { evalCubic } from '../../src/geom/bezier';
import { dist } from '../../src/geom/vec';
import { runLength } from '../../src/geom/arclen';

it.each([38, 44])('drops vertically from 5 with three inches of round on 5–26 at seat %i', (seat) => {
  const m = { ...JODHPURS.exampleMeasures, seat, waist: seat - 6 };
  const points = Object.fromEntries(JODHPURS.points(m).map(({ id, at }) => [id, at]));
  const p = (id: number | string) => points[id]!;
  const paths = JODHPURS.draft(m).pieces.map((piece) => applyToPath(FLIP, piece.path));
  function walk(piece: number, from: number, to: number | string) {
    const path = paths[piece]!;
    const index = (id: number | string) => path.segments.findIndex((s) => dist(s.to, p(id)) < 1e-7) + 1;
    const start = dist(path.start, p(from)) < 1e-7 ? 0 : index(from);
    if (!start) expect(dist(path.start, p(from))).toBeLessThan(1e-7);
    expect(index(to)).toBeGreaterThan(start);
    const segments = path.segments.slice(start, index(to));
    return { segments, length: runLength(p(from), segments) };
  }
  const [side] = walk(0, 5, 26).segments;
  if (side?.kind !== 'cubic') throw Error('Expected a curved thigh');
  const a = p(5), b = p(26);
  expect(side.c1.x).toBeCloseTo(a.x, 8);
  const mid = evalCubic({ p0: a, c1: side.c1, c2: side.c2, p3: b }, 0.5);
  expect(((b.x - a.x) * (mid.y - a.y) - (b.y - a.y) * (mid.x - a.x)) / dist(a, b)).toBeCloseTo(3, 8);
  expect(walk(1, 43, 44).length).toBeCloseTo(walk(2, 44, 47).length, 6);
  const back = walk(1, 46, 43).length + dist(p(43), p(47));
  expect(walk(0, 5, 'T').length - back).toBeCloseTo(0.5, 6);
});

it('distinguishes the plate’s 1″ hollow from the provisional height above 11', () => {
  const table = JODHPURS.points(JODHPURS.exampleMeasures);
  const g = table.find(t => t.id === 'G')!;
  expect(g.book).toBe('1″');
  expect(g.at.y - table.find(t => t.id === '11')!.at.y).toBeCloseTo(1.25, 8);
  expect(JODHPURS.open?.join(' ')).toContain('1¼″ above 11');
});
