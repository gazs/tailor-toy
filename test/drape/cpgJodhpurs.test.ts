import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { JODHPURS } from '../../src/draft/cpg/riding';
import { flipPoint } from '../../src/draft/pieces';
import { dist } from '../../src/geom/vec';

const { plan } = drapeGarment(JODHPURS.key);
const points = Object.fromEntries(JODHPURS.points(JODHPURS.exampleMeasures).map(({ id, at }) => [id, flipPoint(at)]));
const panel = (label: string) => plan.panels.find((p) => p.label === label)!;

it('balances the jodhpurs at the fork and mid-thigh before easing into the knee', () => {
  const side = plan.seams.find((s) => s.join === 'sideSeam' && s.b === 'underside')!;
  const heights = [points[5]!.y, (points[5]!.y + points[26]!.y) / 2];
  expect(side.marks).toHaveLength(2);
  side.marks!.forEach((index, i) => {
    const [a, b] = side.pairs[index]!;
    expect(Math.abs(panel(side.a).points[a]!.y - heights[i]!)).toBeLessThan(0.15);
    expect(Math.abs(panel(side.b).points[b]!.y - heights[i]!)).toBeLessThan(0.15);
  });
});

it('sews the gore on the drawn edges and takes seams on the calf', () => {
  const gore = plan.seams.find((s) => s.join === 'kneeGore' && s.a === 'underside')!;
  expect(gore.b).toBe('underside calf');
  expect(gore.lengthA).toBeCloseTo(gore.lengthB, 6);
  for (const label of [gore.a, gore.b]) {
    expect(panel(label).points.some((q) => dist(q, points[45]!) < 1e-6)).toBe(true);
  }
  const inside = plan.seams.find((s) => s.join === 'inseam' && s.b === gore.b)!;
  expect(inside.lengthA).toBeCloseTo(inside.lengthB, 6);
  expect(inside.pairs[0]![1]).toBe(gore.pairs[0]![1]);
  const outside = plan.seams.find((s) => s.join === 'sideSeam' && s.b === gore.b)!;
  expect(outside.pairs[0]![1]).toBe(gore.pairs.at(-1)![1]);
  const bottom = panel(gore.b).points[inside.pairs.at(-1)![1]]!;
  expect(bottom.x - points[38]!.x).toBeCloseTo(0.25, 1);
});
