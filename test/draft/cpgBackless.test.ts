import { expect, it } from 'vitest';
import { WAISTCOATS } from '../../src/draft/cpg/waistcoats';
import { dist } from '../../src/geom/vec';
const mod = WAISTCOATS.find((m) => m.key === 'cpg-backless-dress-waistcoat')!;
it.each([32, 40, 48])('matches the backless dress straps at chest %i', (chest) => {
  const m = { ...mod.exampleMeasures, chest, waist: chest - 3 };
  const points = Object.fromEntries(mod.points(m).map(({ id, at }) => [id, at]));
  const p = (id: string | number) => points[id]!;
  if (chest === 40) expect(dist(p('O'), p(1))).toBeCloseTo(9.75);
  for (const [a, b, d] of [
    [19, 36, 3],
    [6, 37, dist(p(12), p(36))],
    ['O', 38, 1.75],
    [6, 39, 0.5],
    ['O', 40, 0.5],
    [3, 'strapBack', 1.5],
    [27, 'strapSide', 2.25],
    [26, 'strapJoin', 2.25],
    [12, 29, m.length! + 1.25 - dist(p('O'), p(5))],
    [28, 29, 0.75],
    [26, 30, 1.75],
    [30, 31, 0.75],
    [3, 32, 2.25],
    [33, 34, 3],
  ] as const)
    expect(dist(p(a), p(b))).toBeCloseTo(d, 7);
  const { annotations, pieces } = mod.draft(m);
  expect(pieces.map((p) => p.label)).toEqual(['neck strap', 'forepart', 'waist strap']);
  expect(annotations.filter((a) => a.kind === 'button')).toHaveLength(4);
  const darts = annotations.flatMap((a) =>
    a.kind === 'guide' && 'detail' in a && a.detail === 'darts' ? [a] : [],
  );
  expect(darts).toHaveLength(4);
  expect(dist(darts[0]!.b, darts[2]!.b)).toBeCloseTo(0.25);
});

it('keeps the rounded front opening common to the two Diagram 12 styles', () => {
  const full = WAISTCOATS.find((m) => m.key === 'cpg-dress-waistcoat')!;
  const fore = (m: typeof mod) => m.draft(m.exampleMeasures).pieces[1]!.path;
  expect(fore(full).start).toEqual(fore(mod).start);
  expect(fore(full).segments[0]).toEqual(fore(mod).segments[0]);
});
