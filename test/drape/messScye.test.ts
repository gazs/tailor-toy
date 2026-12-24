import { crownWindows } from '../../src/drape/seamBending';
import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { backScyeStay } from '../../src/drape/interlining';
import { buildMesh, fittingStage } from '../../src/drape/mesh';

it.each([0.5, 0.75])('walks Diagram 48 from BP through 27/28 and 26 to FP at %s spacing', spacing => {
  const g = drapeGarment('cpg-mess-jacket');
  const mesh = buildMesh(g.plan, g.creases, spacing, g.folds, g.pleatFolds, g.fine);
  const bare = fittingStage(mesh, 'without-sleeves');
  const stay = backScyeStay(bare, 5/8, 1/4)!;
  for (const suffix of ['', ' mirrored']) {
    const run = (a: string, b: string) => mesh.seams.find(s => s.a === a + suffix && s.b === b + suffix)!;
    const bp = run('back', 'topsleeve').pairs.at(-1)!;
    const hind = mesh.seams.find(s => s.join === 'hindarmSeam' && s.a === 'topsleeve' + suffix)!.pairs[0]!;
    const lower = run('back', 'undersleeve');
    const blade = run('back', 'sidebody').pairs[0]!;
    const panel = run('sidebody', 'undersleeve');
    const side = run('sidebody', 'forepart').pairs[0]!;
    const front = run('forepart', 'undersleeve');
    expect(mesh.rest[2 * bp[0] + 1]).toBeCloseTo(-4.5, 7);
    expect(bp[0]).not.toBe(blade[0]);
    expect(bp[1]).toBe(hind[0]);
    expect(lower.lengthA).toBeGreaterThan(0.24);
    expect(lower.lengthB).toBeGreaterThan(0.24);
    expect(lower.pairs[0]).toEqual([bp[0], hind[1]]);
    expect(lower.pairs.at(-1)![1]).not.toBe(hind[1]);
    expect(lower.pairs.at(-1)![0]).toBe(blade[0]);
    expect(panel.pairs[0]).toEqual([blade[1], lower.pairs.at(-1)![1]]);
    expect(panel.pairs.at(-1)![0]).toBe(side[0]);
    expect(front.pairs[0]).toEqual([side[1], panel.pairs.at(-1)![1]]);
    expect(front.pairs.at(-1)![0]).toBe(run('forepart', 'topsleeve').pairs[0]![0]);
    // Use the measured Diagram 15 runs, including the short lower back.
    const ease = (piece: string) => mesh.seams.filter(s => s.join === 'armhole' && s.b === piece + suffix)
      .reduce((sum, s) => sum + s.lengthB - s.lengthA, 0);
    expect(ease('topsleeve')).toBeCloseTo(1.471, 3);
    expect(ease('undersleeve')).toBeCloseTo(0.567, 3);
    // With the sleeve removed, neither flat can remain as a free edge.
    for (const [a, b] of [['back', 'sidebody'], ['sidebody', 'forepart']] as const) {
      const first = bare.seams.find(s => s.a === a + suffix && s.b === b + suffix)!.pairs[0]!;
      for (const j of [0, 1] as const) {
        const v = run(a, b).pairs[0]![j], w = first[j];
        expect(bare.rest.slice(2*w, 2*w+2)).toEqual(mesh.rest.slice(2*v, 2*v+2));
      }
      expect(stay.open.some(edge => edge.at(-1) === first[0])).toBe(true);
      if (a === 'back') expect(stay.open.some(edge => edge[0] === first[1])).toBe(true);
    }
  }
});

it.each([
  ['cpg-mess-jacket', 'sidebody'],
  ['cpg-army-no1-jacket', 'sidebody'],
  ['mtoc-morning-coat', 'sidebody'],
  ['mtoc2-sb-panel-jacket', 'sidebody'],
  ['lab-lounge-jacket', 'sidebody'],
  ['muller-basic-jacket', 'side panel'],
] as const)('stays the full back scye of %s once per side, with or without sleeves', (key, side) => {
  const g = drapeGarment(key);
  const full = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const sewn = backScyeStay(full, 5/8, 1/4)!;
  for (const m of [full, fittingStage(full, 'without-sleeves')]) {
    const stay = backScyeStay(m, 5/8, 1/4)!;
    expect(stay.coverage.some(c => c > 0)).toBe(true);
    expect(backScyeStay(m, 5/8, 0)!.scale.every(s => s === 1)).toBe(true);
    const whole = !m.panels.includes('back mirrored');
    for (const suffix of ['', ' mirrored']) {
      const back = 'back' + (whole ? '' : suffix);
      const panel = side + suffix;
      const first = m.seams.find(s => s.a === panel && s.join === 'sideSeam')!.pairs[0]!;
      expect(stay.margin[first[0]]).toBeCloseTo(5/8);
      expect(stay.margin[first[1]]).toBeLessThan(0);
      const i = m.panels.indexOf(back), j = m.panels.indexOf(panel);
      const length = stay.lengths.get(i)! / (whole ? 2 : 1) + stay.lengths.get(j)!;
      if (key === 'cpg-mess-jacket') expect(length).toBeCloseTo(7.04, 2);
      expect(stay.scale[i]).toBe(stay.scale[j]);
      expect(length * (1 - stay.scale[i]!)).toBeCloseTo(1/4, 7);
      for (const label of [back, panel]) {
        expect(stay.lengths.get(m.panels.indexOf(label))).toBeCloseTo(sewn.lengths.get(full.panels.indexOf(label))!, 7);
      }
    }
  }
});

it.each(['mtoc-evening-dress-coat', 'mtoc-morning-coat', 'mtoc-lounge-jacket'])(
  'retains curvature across both shoulder stitches when removing the sleeves of %s', key => {
    const g = drapeGarment(key);
    const full = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    expect(fittingStage(full, 'without-collar').openScyes).toBeUndefined();
    for (const stage of ['bodice', 'without-sleeves'] as const) {
      const mesh = fittingStage(full, stage);
      const stitches = mesh.seams.flatMap(s => s.pairs);
      const windows = crownWindows([], () => true, mesh.openScyes, stitches);
      expect(mesh.openScyes).toHaveLength(4);
      for (const seam of mesh.seams.filter(s => s.join === 'shoulderSeam')) {
        const crosses = windows.filter(w => seam.pairs.some(([a,b]) =>
          w.body.some(([v]) => v === a) && w.body.some(([, v]) => v === b)));
        expect(crosses).toHaveLength(2);
      }
    }
  },
);
