import { expect, it } from 'vitest';
import { BREECHES } from '../../src/draft/cpg/riding';
import { applyToPath } from '../../src/geom/mat';
import { FLIP } from '../../src/draft/pieces';
import { runLength, runPointAtLength } from '../../src/geom/arclen';
import { dist } from '../../src/geom/vec';
import { onLineAtY } from '../../src/draft/bookGeometry';

const example = BREECHES.exampleMeasures;
const table = Object.fromEntries(BREECHES.points(example).map((row) => [row.id, row.at]));
const p = (id: number | string) => table[id]!;
const { pieces, annotations } = BREECHES.draft(example);
function walk(piece: number, from: number, to: string | number) {
  const path = applyToPath(FLIP, pieces[piece]!.path);
  const index = (id: string | number) => path.segments.findIndex((seg) => dist(seg.to, p(id)) < 1e-7) + 1;
  const start = dist(path.start, p(from)) < 1e-7 ? 0 : index(from),
    end = index(to);
  if (start === 0) expect(dist(path.start, p(from))).toBeLessThan(1e-7);
  expect(end).toBeGreaterThan(start);
  const segments = path.segments.slice(start, end);
  return { segments, length: runLength(p(from), segments) };
}
it('sets point 22 above the sloping 3–7 line and 23 inside the seat angle', () => {
  const waist = p(3).y + ((p(7).y - p(3).y) * (p(22).x - p(3).x)) / (p(7).x - p(3).x);
  expect(p(22).y - waist).toBeCloseTo(4.5);
  expect(p(23).x - onLineAtY(p(20), p(21), p(23).y).x).toBeCloseTo(0.375);
  expect(dist(p(23), p(24)) + dist(p(2), p(6))).toBeCloseTo(example.waist / 2 + 2);
  expect(dist(p(28), p(30))).toBeCloseTo(4.5);
  const dart = annotations!.filter((a) => a.kind === 'guide' && a.role === 'marking' && a.a.y < 0);
  expect(dart).toHaveLength(4);
  const [left, right] = [dart[0]!, dart[2]!];
  if (left.kind === 'guide' && right.kind === 'guide') expect(dist(left.b, right.b)).toBeCloseTo(0.5);
});
it('walks the 3 inch round and the balance marks before locating 41', () => {
  const front = walk(0, 5, 19),
    back = walk(1, 31, 39);
  const start = p(5),
    end = p(19),
    crest = front.segments[0]!.to;
  expect(
    Math.abs((end.x - start.x) * (crest.y - start.y) - (end.y - start.y) * (crest.x - start.x)) / dist(start, end),
  ).toBeCloseTo(3);
  expect(dist(runPointAtLength(start, front.segments, front.length - 4), p('A'))).toBeLessThan(1e-6);
  expect(dist(runPointAtLength(p(31), back.segments, front.length - 4), p('B'))).toBeLessThan(1e-6);
  expect(back.length + dist(p(39), p(41))).toBeCloseTo(walk(0, 5, 'T').length - 0.5, 6);
  expect(walk(1, 39, 40).length).toBeCloseTo(walk(2, 40, 41).length, 6);
});
it('leaves 5 and enters 19 vertically with continuous curvature at the round', () => {
  const [first, last] = walk(0, 5, 19).segments;
  if (first?.kind !== 'cubic' || last?.kind !== 'cubic') throw Error('Expected two cubic arcs');
  expect(first.c1.x).toBeCloseTo(p(5).x);
  expect(last.c2.x).toBeCloseTo(p(19).x);
  const crest = first.to;
  const height = (q: typeof crest) =>
    ((p(5).x - p(19).x) * (q.y - crest.y) - (p(5).y - p(19).y) * (q.x - crest.x)) / dist(p(5), p(19));
  expect(height(first.c2)).toBeCloseTo(0, 8);
  expect(height(last.c1)).toBeCloseTo(0, 8);
  expect(height(first.c1) / dist(crest, first.c2) ** 2).toBeCloseTo(
    height(last.c2) / dist(crest, last.c1) ** 2,
    8,
  );
});
it('keeps a continuous inward sweep from 31 to the turn at B', () => {
  const run = walk(1, 31, 'B');
  expect(run.length).toBeCloseTo(walk(0, 5, 19).length - 4, 6);
  const first = run.segments[0];
  if (first?.kind !== 'cubic') throw Error('Expected a swept side seam');
  expect(first.c1.x).toBeCloseTo(p(31).x);
  expect(first.c2.x).toBeGreaterThan(p('B').x);
  expect(p('B').x).toBeLessThan(p(36).x);
  const mid = runPointAtLength(p(31), run.segments, run.length / 2);
  expect(mid.x).toBeGreaterThan((p(31).x + p('B').x) / 2);
});
it('balances the three leg girths and continuation with one inch for seams', () => {
  for (const [a, b, c, d, girth] of [
    [16, 10, 33, 36, 13.5],
    [17, 11, 34, 37, 12.5],
    [18, 12, 35, 38, 14],
    ['E', 'C', 'F', 'G', 12.5],
  ] as const)
    expect(dist(p(a), p(b)) + dist(p(c), p(d))).toBeCloseTo(girth + 1);
  expect(dist(p(12), p('C'))).toBeCloseTo(3.5);
  expect(dist(p('F'), p('G'))).toBeCloseTo(dist(p(34), p(37)));
  expect(dist(p('D'), p('E'))).toBeCloseTo(example.small / 2);
});
