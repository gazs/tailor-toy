import { describe, it, expect } from 'vitest';
import { DRAFT_MODULES } from '../../src/draft/modules';
import { dist } from '../../src/geom/vec';
import { signedArea } from '../../src/geom/path';
import { runLength } from '../../src/geom/arclen';
import { FLIP } from '../../src/draft/pieces';
import { applyToPath } from '../../src/geom/mat';
import type { Path, Point } from '../../src/geom/types';

const cpg = DRAFT_MODULES.filter((m) => m.source.book === 'cpg');
const numberOf = (m: (typeof cpg)[number]) => Number(m.source.at.match(/\d+/)?.[0]);
function diagram(n: number) {
  return cpg.find((m) => numberOf(m) === n)!;
}
function points(n: number) {
  const mod = diagram(n);
  const table = Object.fromEntries(mod.points(mod.exampleMeasures).map((p) => [p.id, p.at]));
  return (id: number | string) => table[id]!;
}

it('covers the garments in the 17th edition and the backless and RAF sleeve variants', () => {
  // 8 is a collection of fly and pocket finishes. 55 and 57 are belt
  // details. 58 and 59 cover collars and posture changes.
  const numbers = Array.from({ length: 60 }, (_, i) => i + 1).filter((n) => ![8, 55, 57, 58, 59].includes(n));
  expect(cpg.map(numberOf).sort((a, b) => a - b)).toEqual([...numbers, 12, 34].sort((a, b) => a - b));
});
it.each(cpg)('$key has closed pieces with finite area at the printed measures', (mod) => {
  const m = mod.exampleMeasures;
  expect(mod.validate(m)).toEqual([]);
  for (const { path, label } of mod.draft(m).pieces) {
    // The existing straightBand strip closes implicitly across its 2¼in end.
    const gap = mod.key === 'cpg-pleated-trousers' && label === 'waistband' ? 2.25 : 0;
    expect(dist(path.start, path.segments.at(-1)!.to), label).toBeCloseTo(gap, 7);
    expect(Number.isFinite(signedArea(path)) && signedArea(path) > 0, label).toBe(true);
  }
});
describe('sports drafts', () => {
  it('lays both pleats into the Plus Fours waist and changes the fall at the hem', () => {
    const p = points(4);
    expect(dist(p(1), p(6)) - dist(p(16), p(17)) - dist(p(18), p(19))).toBeCloseTo(8);
    const mod = diagram(4);
    const end = (fall: number) =>
      mod.draft(mod.exampleMeasures, { fall }).pieces[0]!.path.segments.find((s) => s.to.x === p(10).x)!.to;
    expect(end(12).y - end(10).y).toBeCloseTo(2);
  });
  it.each([5, 6])('walks both edges of the Diagram %i knee gore', (n) => {
    const mod = diagram(n);
    const p = points(n);
    const pieces = mod.draft(mod.exampleMeasures).pieces;
    function walk(path: Path, a: Point, b: Point) {
      const run = applyToPath(FLIP, path);
      const start = dist(run.start, a) < 1e-7 ? 0 : run.segments.findIndex((s) => dist(s.to, a) < 1e-7) + 1;
      const end = run.segments.findIndex((s) => dist(s.to, b) < 1e-7) + 1;
      expect(end).toBeGreaterThan(start);
      return runLength(a, run.segments.slice(start, end));
    }
    const common = p(n === 5 ? 40 : 44);
    expect(walk(pieces[1]!.path, p(n === 5 ? 39 : 43), common)).toBeCloseTo(
      walk(pieces[2]!.path, common, p(n === 5 ? 41 : 47)),
      6,
    );
  });
  it('includes the two ski catches on the underside', () => {
    const p = points(7);
    expect(dist(p(8), p(31))).toBeCloseTo(3.5);
    expect(dist(p(28), p(32))).toBeCloseTo(3.5);
    expect(dist(p(10), p(11))).toBeCloseTo(11.5);
  });
});
it('uses the individual waistcoat construction rules', () => {
  expect(points(9)(5).x).toBeCloseTo(3.5);
  expect(points(10)(5).x).toBeCloseTo(points(9)(5).x);
  expect(points(11)(21).x - points(11)(11).x).toBeCloseTo(1.25);
  const mod = cpg.find((m) => m.key === 'cpg-backless-dress-waistcoat')!;
  expect(mod.draft(mod.exampleMeasures).pieces.map((p) => p.label)).toEqual([
    'neck strap',
    'forepart',
    'waist strap',
  ]);
});
