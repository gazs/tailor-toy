import { sportsBelt } from '../../src/drape/sportsBelt';
import { it, expect } from 'vitest';
import { dress, turnFolds } from '../../src/drape/dress';
import { buildMesh } from '../../src/drape/mesh';
import { CPG_JACKETS } from '../../src/draft/cpg/jackets';
import { drapeGarment } from '../../src/drape/garments';

it.each(CPG_JACKETS)('sets both two-piece sleeves into $key', ({ key }) => {
  const { plan, waist } = drapeGarment(key);
  expect(waist).toBeLessThan(0);
  const labels = plan.panels.map((p) => p.label);
  for (const suffix of ['', ' mirrored']) {
    const top = 'topsleeve' + suffix,
      under = 'undersleeve' + suffix;
    for (const name of [top, under]) {
      expect(labels).toContain(name);
      expect(plan.seams.some((s) => s.join === 'armhole' && s.b === name)).toBe(true);
    }
    for (const join of ['hindarmSeam', 'forearmSeam'])
      expect(plan.seams.some((s) => s.join === join && s.a === top && s.b === under)).toBe(true);
  }
  for (const label of labels)
    expect(
      plan.seams.some((s) => s.a === label || s.b === label),
      label,
    ).toBe(true);
  expect(plan.panels.every((panel) => panel.points.every((p) => Number.isFinite(p.x + p.y)))).toBe(true);
});

it.each(['dress', 'morning', 'corpulent-dress', 'corpulent-morning'])(
  'walks the %s coat around the skirt waist',
  (name) => {
    const { plan } = drapeGarment('cpg-' + name + '-coat');
    expect(plan.seams.filter((s) => s.join === 'waistSeam' && s.b === 'skirt').map((s) => s.a)).toEqual([
      'sidebody',
      'forepart',
    ]);
    expect(plan.seams.some((s) => s.a === 'back' && s.b === 'skirt')).toBe(true);
  },
);

it('retains the full-chest division down to the hem', () => {
  const { plan } = drapeGarment('cpg-full-chested-jacket');
  expect(plan.seams.some((s) => s.a === 'side forepart' && s.b === 'centre forepart')).toBe(true);
});

it.each(['db-jacket', 'db-tuxedo', 'db-roll-collar-tuxedo'])(
  'fastens both sides of the %s overlap',
  (key) => {
    const { plan } = drapeGarment('cpg-' + key);
    const ties = plan.ties.find((s) => s.a === 'forepart')!.at;
    expect(ties).toHaveLength(2);
    const [[a, b], [c, d]] = ties as [(typeof ties)[number], (typeof ties)[number]];
    expect(a.x).toBeCloseTo(-d.x);
    expect(c.x).toBeCloseTo(-b.x);
    expect(Math.abs(a.x - c.x)).toBeCloseTo(key === 'db-tuxedo' ? 6.75 : 6);
  },
);

it('sews the D60 underarm at the scye and the front dart down to the hem', () => {
  const { plan } = drapeGarment('cpg-draped-sb-jacket');
  const front = plan.panels.find((p) => p.label === 'forepart')!;
  expect(front.darts).toHaveLength(2);
  expect(front.darts[0]!.junction).toBeDefined();
});

it('uses every morning-coat vent vertex in the fitted mesh', () => {
  const g = drapeGarment('cpg-morning-coat');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  expect(new Set(mesh.faces).size).toBe(mesh.rest.length / 2);
  expect(mesh.missing.back).toBe(0);
}, 20000);

it.each(['hacking-jacket', 'dress-coat', 'corpulent-dress-coat', 'morning-coat', 'corpulent-morning-coat'])(
  'cuts only one underlap at the centre vent of %s',
  (key) => {
    const { panels } = drapeGarment('cpg-' + key).plan;
    expect(panels.filter((p) => p.ventEdge).map((p) => p.label)).toEqual(['back']);
    expect(panels.filter((p) => p.underlap).map((p) => p.label)).toEqual(['back mirrored']);
  },
);

it('gathers the D26 blouse into its finished waistband and both cuffs', () => {
  const g = drapeGarment('cpg-blouse-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { start } = dress(g.family, mesh, g.form, g.waist);
  expect(new Set(mesh.faces).size).toBe(mesh.rest.length / 2);
  expect(start.every(Number.isFinite)).toBe(true);
  for (const side of ['', ' mirrored']) {
    const band = 'waistband' + side,
      cuff = 'cuff' + side;
    const waist = mesh.seams.filter((s) => s.join === 'waistband' && s.a === band);
    const wrist = mesh.seams.filter((s) => s.join === 'wrist' && s.b === cuff);
    expect(waist.map((s) => s.b)).toEqual(['back' + side, 'forepart' + side]);
    // The band gathers the level front hem, starting at the foot of the side seam.
    const hem = waist[1]!.pairs.map((pair) => pair[1]);
    const sideSeam = mesh.seams.find((s) => s.join === 'sideSeam' && s.b === 'forepart' + side)!;
    expect(hem[0]).toBe(sideSeam.pairs.at(-1)![1]);
    expect(new Set(hem.map((v) => mesh.rest[2 * v + 1])).size).toBe(1);
    expect(wrist.map((s) => s.a)).toEqual(['topsleeve' + side, 'undersleeve' + side]);
    expect(waist[0]!.pairs.at(-1)![0]).toBe(waist[1]!.pairs[0]![0]);
    expect(wrist[0]!.pairs.at(-1)![1]).toBe(wrist[1]!.pairs[0]![1]);
    expect(mesh.seams.some((s) => s.join === 'cuff' && s.a === cuff && s.b === cuff)).toBe(true);
    for (const label of [band, cuff]) {
      const pi = mesh.panels.indexOf(label);
      const vs = [...mesh.panelOf.keys()].filter((v) => mesh.panelOf[v] === pi);
      expect(Math.max(...vs.map((v) => Math.abs(mesh.rest[2 * v]!)))).toBeCloseTo(label === cuff ? 9 : 17.75);
      const heights = vs.map((v) => start[3 * v + 1]!);
      expect(Math.max(...heights) - Math.min(...heights)).toBeCloseTo(2);
      expect(
        vs.every(
          (v) => g.form.distance({ x: start[3 * v]!, y: start[3 * v + 1]!, z: start[3 * v + 2]! }) > 0,
        ),
      ).toBe(true);
    }
  }
  const button = mesh.seams.find((s) => s.join === 'fastening' && s.a === 'waistband')!;
  expect(mesh.rest[2 * button.pairs[0]![0]]).toBeCloseTo(16.5);
}, 20000);

it.each(
  CPG_JACKETS.filter(
    ({ key }) =>
      ![
        'cpg-casual-sports-jacket',
        'cpg-basis-jacket',
        'cpg-full-chested-jacket',
        'cpg-blouse-jacket',
        'cpg-sb-jacket',
        'cpg-jacket-sleeve',
      ].includes(key),
  ),
)('matches the facing and chest canvas to the lapel roll of $key', ({ key }) => {
  const g = drapeGarment(key);
  expect(g.facing?.piece).toBe('forepart');
  expect(g.canvas?.piece).toBe('forepart');
  for (const label of ['forepart', 'forepart mirrored']) {
    const [foot, neck] = g.folds[label]![0]!;
    expect(foot!.y).toBeGreaterThan(neck!.y);
  }
});

it('turns the blouse collar down at 3 and carries the patch and scalloped flap on the fronts', () => {
  const g = drapeGarment('cpg-blouse-jacket');
  expect(g.pockets?.style).toBe('patch');
  expect(g.pockets?.patchFlap?.slice(0, 2)).toEqual(g.pockets!.hip[0]);
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { start } = dress(g.family, mesh, g.form, g.waist);
  turnFolds(mesh, g.form, start);
  const centre = mesh.seams.find((s) => s.a === 'collar' && s.join === 'centreBackSeam')!;
  for (const side of [0, 1] as const) {
    const row = centre.pairs.map((pair) => pair[side]);
    const ridge = row.find((v) => mesh.foldEdges.some((edge) => edge.includes(v)))!;
    const neck = row[0]!,
      fall = row.at(-1)!;
    expect(Math.abs(mesh.rest[2 * ridge]! - mesh.rest[2 * neck]!)).toBeCloseTo(1.5);
    expect(start[3 * fall + 1]).toBeLessThan(start[3 * ridge + 1]!);
  }
});

it('buttons Diagram 25 high without a lapel and carries both flapped patches and belt', () => {
  const g = drapeGarment('cpg-casual-sports-jacket');
  expect(g.folds.forepart).toBeUndefined();
  const roll = g.folds.collar![0]!;
  const mid = roll[Math.floor(roll.length / 2)]!;
  expect(mid.y).toBeLessThan((roll[0]!.y + roll.at(-1)!.y) / 2 - 0.1);
  const seams = g.plan.seams.filter(s => s.a === 'collar' && s.join === 'collar');
  expect(seams.map(s => s.b)).toEqual(['back', 'forepart']);
  for (const seam of seams) expect(seam.lengthA).toBeCloseTo(seam.lengthB, 6);
  expect(g.plan.ties.find((t) => t.a === 'forepart')!.at).toHaveLength(3);
  expect(g.pockets?.breastFlap?.slice(0, 2)).toEqual(g.pockets!.breast!.slice(0, 2));
  expect(g.pockets?.patchFlap?.slice(0, 2)).toEqual(g.pockets!.hip[0]);
  expect(g.pockets?.belt).toHaveLength(4);
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { start } = dress(g.family, mesh, g.form, g.waist);
  turnFolds(mesh, g.form, start);
  const source = Array.from(mesh.panelOf, (_, i) => i);
  const { strap, hardware } = sportsBelt(mesh, Float32Array.from(start), source,
    g.pockets!.belt!, g.pockets!.buckle!, [1,1,1], 0.025)!;
  for (const surface of [strap, hardware]) {
    expect(surface.positions.every(Number.isFinite)).toBe(true);
    expect(Math.max(...surface.faces)).toBeLessThan(surface.positions.length / 3);
  }
  const z = strap.positions.filter((_, i) => i % 3 === 2);
  expect(Math.min(...z)).toBeLessThan(0);
  expect(Math.max(...z)).toBeGreaterThan(0);
  expect(hardware.positions.filter((_, i) => i % 3 === 2).every(d => d > 0)).toBe(true);
  expect(start.every(Number.isFinite)).toBe(true);
  expect(new Set(mesh.faces).size).toBe(mesh.rest.length / 2);
});

it('sews the Diagram 18 gorge cut and mirrors only the high show button', () => {
  const { plan, buttonMarks, pockets, waist } = drapeGarment('cpg-db-jacket');
  expect(plan.panels.find(p => p.label === 'forepart')!.darts).toHaveLength(3);
  expect(pockets?.breast).toHaveLength(4);
  expect(buttonMarks).toHaveLength(6);
  const holes = buttonMarks!.filter(b => b.buttonhole);
  expect(holes.map(b => b.y - waist!)).toEqual([0.625, -4.875]);
  const top = buttonMarks!.filter(b => b.y > waist! + 1);
  expect(top).toHaveLength(2);
  expect(top.filter(b => b.mirrored)).toHaveLength(1);
  expect(top[0]!.x).toBeLessThan(buttonMarks![1]!.x);
});

it('walks the dinner collar around both sides of the gorge dart without ease', () => {
  const { plan, pockets } = drapeGarment('cpg-sb-dinner-jacket');
  expect(pockets?.breast).toHaveLength(4);
  const runs = plan.seams.filter(s => s.a === 'collar' && s.b === 'forepart');
  expect(runs.map(s => s.join)).toEqual(['collar', 'gorge', 'gorge']);
  for (const run of runs) expect(run.lengthA).toBeCloseTo(run.lengthB, 6);
});

it('sews the Diagram 20 lapel dart and fastens only the lower row', () => {
  const { plan, buttonMarks, pockets, waist } = drapeGarment('cpg-db-tuxedo');
  expect(plan.panels.find(p => p.label === 'forepart')!.darts).toHaveLength(3);
  expect(pockets?.breast).toHaveLength(4);
  expect(pockets?.style).toBe('jets');
  expect(buttonMarks).toHaveLength(4);
  expect(buttonMarks!.filter(b => b.buttonhole).map(b => b.y - waist!)).toEqual([-0.75]);
  const show = buttonMarks!.filter(b => b.y > waist!);
  expect(show.map(b => b.y - waist!)).toEqual([4.25, 4.25]);
  expect(show.filter(b => b.mirrored)).toHaveLength(1);
  expect(show[0]!.x).toBeLessThan(buttonMarks![1]!.x);
});
