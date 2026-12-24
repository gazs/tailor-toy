import { expect, it } from 'vitest';
import { CPG_JACKETS } from '../../src/draft/cpg/jackets';
import { CPG_UNIFORMS } from '../../src/draft/cpg/uniforms';
import { dist } from '../../src/geom/vec';
import { drapeGarment } from '../../src/drape/garments';

const jackets = [...CPG_JACKETS, ...CPG_UNIFORMS.filter(m => !m.key.endsWith('-greatcoat'))];

it.each(jackets)('matches the sleeve and body seams of $key at both pitches', ({ key }) => {
  const { plan } = drapeGarment(key);
  // A whole back joins both sleeves, so select the side by the sleeve.
  const arm = plan.seams.filter(s => s.join === 'armhole' && !s.b.endsWith(' mirrored'));
  const top = arm.filter(s => s.b === 'topsleeve');
  const under = arm.filter(s => s.b === 'undersleeve');
  const panel = (name: string) => plan.panels.find(p => p.label === name)!;
  expect(top).toHaveLength(2);
  if (key === 'cpg-mess-jacket') {
    expect(under.map(s => s.a)).toEqual(['back', 'sidebody', 'forepart']);
    const side = plan.seams.find(s => s.join === 'sideSeam' && s.a === 'sidebody' && s.b === 'forepart')!;
    expect(side.pairs[0]).toEqual([under[1]!.pairs.at(-1)![0], under[2]!.pairs[0]![0]]);
  } else expect(under).toHaveLength(2);
  for (const half of [top, under]) {
    for (let i = 1; i < half.length; i++)
      expect(half[i - 1]!.pairs.at(-1)![1]).toBe(half[i]!.pairs[0]![1]);
  }
  expect(top[0]!.pairs[0]![0]).toBe(under.at(-1)!.pairs.at(-1)![0]);
  for (const [join, sleeveEnds] of [
    ['forearmSeam', [top[0]!.pairs[0]![1], under.at(-1)!.pairs.at(-1)![1]]],
    ['hindarmSeam', [top[1]!.pairs.at(-1)![1], under[0]!.pairs[0]![1]]],
  ] as const) {
    expect(plan.seams.find(s => s.join === join && s.a === 'topsleeve')!.pairs[0]).toEqual(sleeveEnds);
  }
  if (under[0]!.a === 'back') {
    expect(top[1]!.pairs.at(-1)![0]).toBe(under[0]!.pairs[0]![0]);
    const side = plan.seams.find(s => s.join === 'sideSeam' && s.a === 'back')!;
    expect(side.pairs[0]![0]).toBe(under[0]!.pairs.at(-1)![0]);
  }
  if (key === 'cpg-blouse-jacket') return; // Diagram 26 has a pivot and a separate cuff.
  const crown = panel('topsleeve').drafted![3]!.cut;
  const bottom = panel('undersleeve').drafted!;
  // Diagram 15 sets 7 at one twelfth of the sewn armhole and copies
  // the sewn P–22 run onto the 14–21 diagonal, before the two turnings.
  expect(-12 * crown.y).toBeCloseTo(arm.reduce((sum, s) => sum + s.lengthA, 0), 5);
  expect(dist(bottom[0]!.cut, bottom[4]!.cut)).toBeCloseTo(under.reduce((sum, s) => sum + s.lengthA, 0), 5);
});

it('walks the tuxedo a quarter inch inside both cut outlines', () => {
  const { plan } = drapeGarment('cpg-db-tuxedo');
  const arm = plan.seams.filter(s => s.join === 'armhole' && !s.b.endsWith(' mirrored'));
  expect(arm.reduce((sum, s) => sum + s.lengthA, 0)).toBeCloseTo(18.431, 3);
  expect(arm.reduce((sum, s) => sum + s.lengthB, 0)).toBeCloseTo(20.886, 3);
});

it('keeps the RAF sleeve preview on the dedicated greatcoat sleeve', () => {
  const sleeves = (key: string) => drapeGarment(key).plan.panels.filter(p => p.label.endsWith('sleeve'));
  expect(sleeves('cpg-raf-greatcoat-sleeve')).toEqual(sleeves('cpg-raf-greatcoat'));
});
