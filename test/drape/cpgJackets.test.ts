import { construct } from '../../src/draft/cpg/jackets/construction';
import { dist } from '../../src/geom/vec';
import { lengthTo } from '../../src/geom/arclen';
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
      ...(name === 'corpulent-dress' ? [] : ['forepart']), // Continue past the waist dart.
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

it.each([36, 42])('constructs D60 at %i chest from the printed stations', (chest) => {
  const m = CPG_JACKETS.find(j => j.key === 'cpg-draped-sb-jacket')!.exampleMeasures;
  const g = construct(60, { ...m, chest, waist: chest - 3, seat: chest + 2 });
  const p = (id: number) => g.table.find(t => t.id === String(id))!.at;
  for (let i = 1; i <= 44; i++) expect(p(i)).toBeDefined();
  expect(dist(p(3), p(6))).toBeCloseTo(0.5);
  expect(dist(p(19), p(28))).toBeCloseTo(2);
  expect(dist(p(29), p(30))).toBeCloseTo(dist(p(31), p(33)));
  expect(dist(p(11), p(35))).toBeCloseTo(2);
  expect(p(36).x - p(35).x).toBeCloseTo(dist(p(30), p(13)));
  expect(dist(p(18), p(41))).toBeCloseTo(1);
  const path = g.paths.forepart!;
  expect(lengthTo({ start: p(40), segments: path.segments.slice(-1) }, p(43))).toBeCloseTo(2);
  const stand = path.segments.at(-4)!;
  expect(stand.kind).toBe('line');
  expect(stand.to).toEqual(p(44));
  expect(path.segments.at(-5)!.to.x).toBeCloseTo(p(13).x + 1.25);
  expect(p(44).x).toBeCloseTo(p(13).x + 1.25);
  const fish = g.darts.find(d => !d.underarm)!;
  expect(fish.width).toBeCloseTo(0.25);
  expect(fish.tipDown.y).toBeGreaterThan(p(14).y);
  expect(fish.tipDown.x).toBeCloseTo(p(38).x);
  const side = path.segments[g.armEnd + 3]!.to;
  expect(dist(side, p(38)) + dist(p(38), p(16))).toBeCloseTo(dist(side, p(16)), 6);
});

it('sews D60 on the ⅜″ body line and walks the collar along the uncut gorge', () => {
  const g = drapeGarment('cpg-draped-sb-jacket');
  const { plan } = g;
  for (const suffix of ['', ' mirrored']) {
    const front = plan.panels.find(p => p.label === 'forepart' + suffix)!;
    const back = plan.panels.find(p => p.label === 'back' + suffix)!;
    const stand = front.points.filter(p => Math.abs(p.x) > 22.75 && p.y > 14 && p.y < 26);
    expect(stand.length).toBeGreaterThan(2);
    for (const point of stand) expect(Math.abs(point.x)).toBeCloseTo(24 - 0.375);
    expect(Math.abs(back.points[0]!.x)).toBeCloseTo(0.375);
    expect(front.darts).toHaveLength(2);
    expect(front.darts[0]!.junction).toBeDefined();
    const collar = plan.seams.filter(s => s.a === 'collar' + suffix && ['collar', 'gorge'].includes(s.join));
    expect(collar.map(s => s.join)).toEqual(['collar', 'collar', 'gorge']);
    const panel = plan.panels.find(p => p.label === 'collar' + suffix)!;
    const roll = g.folds[panel.label]![0]![0]!;
    expect(dist(panel.points[0]!, roll)).toBeCloseTo(1);
    const rim = panel.points.filter(p => Math.abs(p.x) < 1e-6);
    expect(Math.max(...rim.map(p => dist(p, roll)))).toBeCloseTo(1.625);
    const notch = panel.points[collar.find(s => s.join === 'gorge')!.pairs[0]![0]]!;
    expect(panel.points.some(p => Math.abs(p.x - notch.x) < 1e-6 && Math.abs(notch.y - p.y - 1.5) < 1e-6)).toBe(true);
    for (const seam of collar) {
      const walk = (label: string, k: 0 | 1) => {
        const points = plan.panels.find(p => p.label === label)!.points;
        return seam.pairs.slice(1).reduce((v, pair, i) =>
          v + dist(points[seam.pairs[i]![k]]!, points[pair[k]]!), 0);
      };
      expect(Math.abs(walk(seam.a, 0) - walk(seam.b, 1))).toBeLessThan(0.01);
    }
  }
  const mesh = buildMesh(plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  expect(new Set(mesh.faces).size).toBe(mesh.rest.length / 2);
  expect(Object.values(mesh.missing).every(n => n === 0)).toBe(true);
  expect(dress(g.family, mesh, g.form, g.waist).start.every(Number.isFinite)).toBe(true);
}, 20000);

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

it('leaves the Diagram 18 gorge cut unsewn and mirrors only the high show button', () => {
  const { plan, buttonMarks, pockets, waist } = drapeGarment('cpg-db-jacket');
  expect(plan.panels.find(p => p.label === 'forepart')!.darts).toHaveLength(2);
  expect(pockets?.breast).toHaveLength(4);
  expect(buttonMarks).toHaveLength(6);
  const holes = buttonMarks!.filter(b => b.buttonhole);
  expect(holes.map(b => b.y - waist!)).toEqual([0.625, -4.875]);
  const top = buttonMarks!.filter(b => b.y > waist! + 1);
  expect(top).toHaveLength(2);
  expect(top.filter(b => b.mirrored)).toHaveLength(1);
  expect(top[0]!.x).toBeLessThan(buttonMarks![1]!.x);
});

it('walks the dinner collar along the uncut gorge without ease', () => {
  const { plan, pockets } = drapeGarment('cpg-sb-dinner-jacket');
  expect(pockets?.breast).toHaveLength(4);
  const runs = plan.seams.filter(s => s.a === 'collar' && s.b === 'forepart');
  expect(runs.map(s => s.join)).toEqual(['collar', 'gorge']);
  for (const run of runs) expect(run.lengthA).toBeCloseTo(run.lengthB, 6);
});

it('leaves the Diagram 20 lapel dart unsewn and fastens only the lower row', () => {
  const { plan, buttonMarks, pockets, waist } = drapeGarment('cpg-db-tuxedo');
  expect(plan.panels.find(p => p.label === 'forepart')!.darts).toHaveLength(2);
  expect(pockets?.breast).toHaveLength(4);
  expect(pockets?.style).toBe('jets');
  expect(buttonMarks).toHaveLength(4);
  expect(buttonMarks!.filter(b => b.buttonhole).map(b => b.y - waist!)).toEqual([-0.75]);
  const show = buttonMarks!.filter(b => b.y > waist!);
  expect(show.map(b => b.y - waist!)).toEqual([4.25, 4.25]);
  expect(show.filter(b => b.mirrored)).toHaveLength(1);
  expect(show[0]!.x).toBeLessThan(buttonMarks![1]!.x);
});

it.each([29, 31] as const)('walks the numbered waist cuts of Diagram %i', (n) => {
  const key = n === 29 ? 'cpg-corpulent-dress-coat' : 'cpg-corpulent-morning-coat';
  const d = construct(n, CPG_JACKETS.find(j => j.key === key)!.exampleMeasures);
  const p = Object.fromEntries(d.table.map(q => [q.id, q.at]));
  for (let i = 1; i <= (n === 29 ? 61 : 58); i++) expect(p[i], String(i)).toBeDefined();
  const side = d.paths.sidebody!.segments;
  expect(d.paths.back!.segments[3]).toEqual(side[0]);
  const waist = { start: d.paths.forepart!.segments[5]!.to, segments: [d.paths.forepart!.segments[6]!] };
  const { forepart, second } = d.waistCuts!;
  expect(lengthTo(waist, forepart.mouthB) - lengthTo(waist, forepart.mouthA)).toBeCloseTo(0.25, 4);
  if (n === 29) {
    expect(dist(p[48]!, p[46]!)).toBeCloseTo(7.5);
    expect(lengthTo(waist, second!.mouthB) - lengthTo(waist, second!.mouthA)).toBeCloseTo(0.5, 4);
    expect(d.paths.skirt!.segments[0]!.to).toEqual(p[49]);
  } else {
    expect(dist(p[33]!, p[44]!)).toBeCloseTo(1.5);
    expect(dist(p[45]!, p[47]!)).toBeCloseTo(0.75);
    expect(d.paths.skirt!.segments[0]!.to).toEqual(p[47]);
  }
  const { plan, pockets } = drapeGarment(key);
  expect(pockets!.breast).toHaveLength(4);
  expect(plan.panels.find(q => q.label === 'forepart')!.darts).toHaveLength(n === 29 ? 2 : 1);
});

it('sews the Diagram 17 wedge to the pocket and walks the collar along the uncut gorge', () => {
  const key = 'cpg-corpulent-sb-jacket';
  const { plan } = drapeGarment(key);
  const m = CPG_JACKETS.find(mod => mod.key === key)!.exampleMeasures;
  const { hemWedge, table } = construct(17, m);
  const point = (id: string) => table.find(p => p.id === id)!.at;
  for (const suffix of ['', ' mirrored']) {
    const panel = plan.panels.find(p => p.label === 'forepart' + suffix)!;
    const back = plan.panels.find(p => p.label === 'back' + suffix)!;
    expect(back.points[0]!.x).toBeCloseTo(0);
    expect(back.points[0]!.y).toBeCloseTo(0);
    expect(Math.max(...back.points.map(p => p.y))).toBeCloseTo(m.fullLength + 0.25);
    // The two side seams each consume ¼″ per half. Centre back stays net.
    const near = (points: typeof back.points, x: number) =>
      points.some(p => Math.abs(p.y - 17.75) < 0.02 && Math.abs(Math.abs(p.x) - x) < 0.01);
    expect(near(back.points, point('35').x - 0.25)).toBe(true);
    expect(near(panel.points, point('37').x + 0.25)).toBe(true);
    expect(panel.darts).toHaveLength(1);
    const tips = panel.darts.map(d => panel.points[d.apex!]!);
    expect(tips.some(p => dist({ x: Math.abs(p.x), y: -p.y }, hemWedge!.tip) < 0.01)).toBe(true);
    const runs = plan.seams.filter(s => s.a === 'collar' + suffix && s.b === panel.label);
    expect(runs.map(s => s.join)).toEqual(['collar', 'gorge']);
    const collar = plan.panels.find(p => p.label === 'collar' + suffix)!;
    for (const run of runs) {
      const walk = (points: typeof panel.points, side: 0 | 1) => run.pairs.slice(1).reduce(
        (sum, pair, i) => sum + dist(points[run.pairs[i]![side]]!, points[pair[side]]!), 0);
      expect(walk(collar.points, 0)).toBeCloseTo(walk(panel.points, 1), 3);
    }
  }
});
