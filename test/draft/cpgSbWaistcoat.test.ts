import { expect, it } from 'vitest';
import { WAISTCOATS } from '../../src/draft/cpg/waistcoats';
import { dist, lerp } from '../../src/geom/vec';
import { runLength } from '../../src/geom/arclen';
import { evalCubic } from '../../src/geom/bezier';

const mod = WAISTCOATS.find((m) => m.key === 'cpg-sb-waistcoat')!;
const example = mod.exampleMeasures;
function draft(m: typeof example) {
  const { pieces, annotations } = mod.draft(m);
  const table = Object.fromEntries(mod.points(m).map(({ id, at }) => [id, { x: at.x, y: -at.y }]));
  const p = (id: string | number) => table[id]!;
  return { p, back: pieces[0]!.path, front: pieces[1]!.path, annotations };
}

it('uses the estimated front length for Diagram 9', () => {
  expect(example.length).toBe(24.375);
});

it.each([example, { ...example, length: 25.5 }, { ...example, chest: 42, waist: 38, opening: 13.5, length: 27 }])(
  'walks the back neck before applying the $opening inch opening and $length inch length',
  (m) => {
    const { p, back, front } = draft(m);
    const neck = runLength(back.start, [back.segments[0]!]);
    for (const [id, length] of [
      [26, m.opening!],
      [24, m.length!],
    ] as const) {
      expect(neck + dist(p(17), p(id))).toBeCloseTo(length + 1.25, 7);
    }
    expect(p(24).x).toBeCloseTo(p(10).x, 7);
    expect(p('opening').x).toBeCloseTo(p(10).x, 7);
    expect(p('opening').y).toBeLessThan(p(26).y);
    expect(front.segments[0]!.to).toEqual(p('opening'));
    expect(dist(p(24), p(25))).toBeCloseTo(1);
    for (const i of [26, 27]) expect(p(i).x - p(10).x).toBeCloseTo(0.75);
    expect(dist(p(3), p(30)) + dist(p(29), p(11))).toBeCloseTo(m.waist / 2 + 1.75);
    expect(dist(p(29), p(23))).toBeCloseTo(dist(p(23), p(30)));
  },
);

it('preserves the printed hem lengths and shoulder stations after shaping', () => {
  const { p } = draft(example);
  for (const [a, b, d] of [
    [29, 31, 2.25],
    [30, 32, 3],
    [3, 33, 2.5],
    [31, 34, 4],
    [6, 18, dist(p(17), p(19))],
    [19, 20, 0.25],
    [22, 35, 0.375],
  ] as const)
    expect(dist(p(a), p(b))).toBeCloseTo(d, 7);
});
it('rounds the upper forepart armhole half an inch from its chord', () => {
  const { p, front } = draft(example);
  const i = front.segments.findIndex((s) => dist(s.to, p(21)) < 1e-6);
  const seg = front.segments[i + 1]!;
  if (seg.kind !== 'cubic') throw Error('Missing upper scye');
  expect(seg.to).toEqual(p(20));
  const mid = evalCubic({ p0: p(21), c1: seg.c1, c2: seg.c2, p3: seg.to }, 0.5);
  expect(dist(mid, lerp(p(21), p(20), 0.5))).toBeCloseTo(0.5, 7);
});
it('marks the opening and waist cut and draws the two printed welt lengths', () => {
  const { p, annotations } = draft(example);
  const marks = annotations!.flatMap((g) => (g.kind === 'guide' && g.role === 'marking' ? [g] : []));
  expect(marks).toHaveLength(10);
  expect(dist(lerp(marks[0]!.a, marks[0]!.b, 0.5), p('opening'))).toBeLessThan(1e-7);
  expect(marks[1]!.a).toEqual(p(34));
  for (const [i, length] of [
    [2, 4.25],
    [6, 4.75],
  ] as const) {
    for (const seg of [marks[i]!, marks[i + 2]!]) expect(dist(seg.a, seg.b)).toBeCloseTo(length, 7);
    expect(marks[i + 3]!.b).toEqual(marks[i]!.a);
  }
});

it('turns into the vertical stand near breast level on the worked example', () => {
  const { p, front } = draft(example);
  expect(Math.abs(p(26).y - p(10).y)).toBeLessThan(1 / 64);
  const turn = front.segments[1]!;
  if (turn.kind !== 'cubic') throw Error('Missing turn at 26');
  expect(turn.to).toEqual(p(26));
  expect(turn.c2.x).toBeCloseTo(p(26).x);
  expect(front.segments[2]!.to).toEqual(p(27));
});
