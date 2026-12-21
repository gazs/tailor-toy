import { expect, it } from 'vitest';
import { WAISTCOATS } from '../../src/draft/cpg/waistcoats';
import { dist } from '../../src/geom/vec';
import { runLength } from '../../src/geom/arclen';
import type { Path } from '../../src/geom/types';

const mod = WAISTCOATS.find((m) => m.key === 'cpg-db-waistcoat')!;
it.each([32, 36, 42, 50])('constructs Diagram 10 on a %i inch chest', (chest) => {
  const m = { ...mod.exampleMeasures, chest, waist: chest - 3 };
  const { pieces, annotations } = mod.draft(m);
  const table = Object.fromEntries(mod.points(m).map(({ id, at }) => [id, { x: at.x, y: -at.y }]));
  const p = (id: string | number) => table[id]!;
  const s = chest <= 36 ? chest / 2 : chest / 3 + 6;
  for (const [a, b, d] of [
    ['O', 1, s / 2],
    ['O', 2, m.naturalWaist + 0.25],
    ['O', 5, s / 6 + 0.5],
    ['A', 10, chest / 2 + 1.75],
    [5, 6, 1],
    [7, 12, 1.75],
    [6, 18, dist(p(17), p(19))],
    [19, 20, 0.25],
    [11, 23, 3],
    [3, 24, m.waist / 2 + 1.75],
    [25, 27, 2.5],
    [26, 28, 3.25],
    [3, 29, 3],
    [23, 31, 2.5],
    [8, 32, 0.5],
    [32, 33, 0.375],
  ] as const)
    expect(dist(p(a), p(b))).toBeCloseTo(d, 7);
  expect(p(30).x - p(11).x).toBeCloseTo(3.5);
  expect(dist(p(25), p(26))).toBeCloseTo(dist(p(11), p(24)));
  expect(dist(p(25), p(22))).toBeCloseTo(dist(p(26), p(22)));
  function walk(path: Path, a: number, b: number) {
    const index = (id: number) => path.segments.findIndex((seg) => dist(seg.to, p(id)) < 1e-7);
    expect(index(a)).toBeGreaterThanOrEqual(0);
    expect(index(b)).toBeGreaterThan(index(a));
    return runLength(p(a), path.segments.slice(index(a) + 1, index(b) + 1));
  }
  const neck = pieces[0]!.path.segments[0]!;
  if (neck.kind !== 'cubic') throw Error('Missing back neck curve');
  expect(neck.to).toEqual(p(6));
  expect(neck.c1.y).toBeCloseTo(p('O').y);
  const front = pieces[1]!.path;
  expect(walk(pieces[0]!.path, 33, 28) - walk(front, 27, 32)).toBeCloseTo(0.375, 2);
  expect(front.segments.slice(0, 6).map((seg) => seg.to)).toEqual([10, 30, 31, 23, 'cut', 27].map(p));
  const marks = annotations!.flatMap((g) => (g.kind === 'guide' && g.role === 'marking' ? [g] : []));
  const darts = marks.filter((g) => 'detail' in g && g.detail === 'darts');
  expect(darts).toHaveLength(4);
  expect(darts[0]!.b).toEqual(darts[1]!.b);
  expect(darts[2]!.b).toEqual(darts[3]!.b);
  expect(dist(darts[0]!.a, darts[1]!.a)).toBeCloseTo(0.375, 3);
  expect(dist(darts[2]!.a, darts[3]!.a)).toBeCloseTo(0.125, 6);
  expect(annotations.filter((a) => a.kind === 'button')).toHaveLength(3);
  const lapel = marks.filter((g) => 'detail' in g && g.detail === 'lapel');
  expect(lapel.some((g) => dist(g.a, p(17)) < 1e-7 && dist(g.b, p(10)) < 1e-7)).toBe(true);
  expect(lapel.some((g) => dist(g.a, p(10)) < 1e-7 && dist(g.b, p(30)) < 1e-7)).toBe(true);
  expect(marks.filter((g) => Math.abs(dist(g.a, g.b) - 0.875) < 1e-7)).toHaveLength(3);
  for (const width of [4, 4.75])
    expect(marks.filter((g) => Math.abs(dist(g.a, g.b) - width) < 1e-7)).toHaveLength(2);
});

it('uses the same back neck as Diagram 9 at the worked scale', () => {
  const sb = WAISTCOATS.find((m) => m.key === 'cpg-sb-waistcoat')!;
  const back = mod.draft(mod.exampleMeasures).pieces[0]!.path;
  const reference = sb.draft(sb.exampleMeasures).pieces[0]!.path;
  expect(back.start).toEqual(reference.start);
  expect(back.segments[0]).toEqual(reference.segments[0]);
});
