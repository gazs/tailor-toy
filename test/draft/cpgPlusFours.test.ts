import { expect, it } from 'vitest';
import { PLUS_FOURS as draft } from '../../src/draft/cpg/sports';
import { construct } from '../../src/draft/cpg/plusFours';
import { withJoins } from '../../src/draft/cpg/sportsSeams';
import { dist } from '../../src/geom/vec';
import { runPointAtLength, runLength } from '../../src/geom/arclen';

const example = draft.exampleMeasures;
it('defaults to the minimum printed fall', () => {
  const p = construct(example).points;
  expect(dist(p[8]!, p[9]!)).toBeCloseTo(10);
  const outlines = (fall?: number) =>
    draft.draft(example, fall === undefined ? {} : { fall }).pieces.map((piece) => piece.path);
  expect(outlines()).toEqual(outlines(10));
});

it.each([11, 12.5, 15])('Diagram 4 closes to the %s inch small across the bottom construction line', (small) => {
  const m = { ...example, small };
  const p = construct(m).points;
  const { pieces, annotations } = draft.draft(m);
  const mouths = annotations!.flatMap((a) =>
    a.kind === 'guide' && a.role === 'marking' && a.b.y > 20 ? [a.a] : [],
  );
  expect(mouths).toHaveLength(12);
  let intake = 0;
  for (let i = 0; i < mouths.length; i += 2) intake += mouths[i + 1]!.x - mouths[i]!.x;
  expect(intake).toBeCloseTo(5);
  const width = dist(p[10]!, p[11]!) + dist(p[29]!, p[30]!);
  expect(width - intake - 4 * 0.25).toBeCloseTo(small);
  const strap = pieces[2]!.path;
  expect(dist(strap.start, strap.segments[0]!.to)).toBeCloseTo(2);
  expect(Math.max(...strap.segments.map((s) => s.to.y)) - strap.start.y).toBeCloseTo(small + 0.5 + 4);
});

it.each([10, 11, 12])('retains the hollow and round at a %s inch fall', (fall) => {
  const p = construct(example, { fall }).points;
  const { pieces } = draft.draft(example, { fall });
  expect(dist(p[8]!, p[9]!)).toBeCloseTo(fall);
  for (const [i, from, to, depth] of [
    [0, 10, 11, -0.5],
    [1, 29, 30, 0.25],
  ] as const) {
    const path = pieces[i]!.path;
    const start = path.segments.findIndex((s) => s.to.x === p[from]!.x && s.to.y === -p[from]!.y);
    const a = path.segments[start]!.to,
      arc = [path.segments[start + 1]!];
    expect(arc[0]!.to.x).toBeCloseTo(p[to]!.x);
    const mid = runPointAtLength(a, arc, runLength(a, arc) / 2);
    expect(mid.x).toBeCloseTo(p[9]!.x);
    expect(mid.y - a.y).toBeCloseTo(depth);
  }
});

it('squares the two fork curves when laid on the inseam chord', () => {
  expect(withJoins(4, draft).joins!(example).inseam!.breakDeg).toBeCloseTo(0, 6);
});
