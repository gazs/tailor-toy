import { seamBending } from '../../src/drape/seamBending';
import { expect, it } from 'vitest';
import { drapeGarment, defaultVent, type DrapeGarment } from '../../src/drape/garments';
import { hisJacketMeasures } from '../../src/drape/body';
import { buildMesh } from '../../src/drape/mesh';
import { dress, torsoSupport } from '../../src/drape/dress';
import { pleatLighting } from '../../src/drape/glView';
import { unmirrored } from '../../src/draft/sewingPlan';

function tacks(g: DrapeGarment, join: 'sideSeam' | 'centreBackSeam') {
  const scale = g.plan.units === 'cm' ? 2.54 : 1;
  return g.plan.seams.filter(s => s.join === join && unmirrored(s.a) === 'back').map(s => {
    const points = g.plan.panels.find(p => p.label === s.a)!.points;
    return points[s.pairs.at(-1)![0]]!.y / scale;
  });
}

it('keeps the hacking slits at the seat and closes them for a centre vent or plain back', () => {
  const key = 'mtoc-hacking-jacket';
  const drafted = drapeGarment(key);
  const plain = drapeGarment(key, undefined, 'forward', 'none');
  const centre = drapeGarment(key, undefined, 'forward', 'centre');
  expect(drafted.vent).toBe('side');
  const seat = hisJacketMeasures().naturalWaist + 0.25 + 8;
  expect(tacks(drafted, 'sideSeam')).toEqual([expect.closeTo(seat, 1), expect.closeTo(seat, 1)]);
  expect(tacks(plain, 'sideSeam')).toEqual([expect.closeTo(30, 0), expect.closeTo(30, 0)]);
  expect(tacks(centre, 'sideSeam')).toEqual(tacks(plain, 'sideSeam'));
  expect(tacks(centre, 'centreBackSeam')[0]).toBeCloseTo(tacks(plain, 'centreBackSeam')[0]! - 11, 1);
});

it.each([0.5, 'comparison'] as const)('starts both No. 1 vent covers outside their underlaps at %s spacing', spacing => {
  const g = drapeGarment('cpg-army-no1-jacket');
  const mesh = buildMesh(g.plan, g.creases, spacing, g.folds);
  const { start } = dress(g.family, mesh, g.form, g.waist);
  const radius = (v: number) => Math.hypot(start[3 * v]!, start[3 * v + 2]! - g.form.levels.chest.z);
  expect(mesh.vents).toHaveLength(2);
  for (const { edge, underlap } of mesh.vents!) {
    // Both the tack and hem must start on the outside. Once the layers
    // cross, temporary basting can trap the facing behind a puckered fold.
    expect(radius(edge[0]!)).toBeGreaterThan(radius(underlap[0]!));
    expect(radius(edge.at(-1)!)).toBeGreaterThan(radius(underlap.at(-1)!));
  }
});

it('folds the patrol vents on the sidebody and tacks the forepart underneath', () => {
  const g = drapeGarment('mtoc2-no1-dress-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { start } = dress(g.family, mesh, g.form, g.waist);
  const support = torsoSupport(mesh, g.form, start);
  expect(mesh.vents).toHaveLength(2);
  expect(mesh.seams.filter(s => s.join === 'ventTack')).toHaveLength(2);
  const sewn = new Set(mesh.seams.flatMap(s => s.pairs.flat()));
  for (const { edge, underlap } of mesh.vents!) {
    const [tack, top, bottom, foot] = underlap as [number, number, number, number];
    const piece = (v: number) => unmirrored(mesh.panels[mesh.panelOf[v]!]!);
    expect(piece(edge[0]!)).toBe('sidebody');
    expect(piece(tack)).toBe('forepart');
    expect(Math.abs(mesh.rest[2 * bottom]! - mesh.rest[2 * foot]!)).toBeCloseTo(0.75);
    expect(sewn.has(top)).toBe(true);
    expect(sewn.has(bottom)).toBe(false);
    expect(edge.slice(1).every(v => !sewn.has(v))).toBe(true);
    expect(support.ventBasting.some(([, v]) => v === bottom)).toBe(true);
  }
});

it('opens the marked overcoat vent by default', () => {
  const coat = drapeGarment('mtoc-db-overcoat');
  expect(coat.vent).toBe('centre');
  expect(tacks(coat, 'centreBackSeam')[0]).toBeCloseTo(46.25 - 17.5, 1);
});

it('opens both Müller back seams in inches without disturbing the front side panel joins', () => {
  const key = 'muller-three-button-jacket';
  const plain = drapeGarment(key);
  const side = drapeGarment(key, undefined, 'forward', 'side');
  expect(plain.vent).toBe('none');
  expect(plain.plan.panels.some(p => p.underlap)).toBe(false);
  const hem = tacks(plain, 'sideSeam')[0]!;
  expect(tacks(side, 'sideSeam')).toEqual([expect.closeTo(hem - 11, 1), expect.closeTo(hem - 11, 1)]);
  const other = (g: DrapeGarment) => g.plan.seams.filter(s => s.join !== 'sideSeam' || unmirrored(s.a) !== 'back');
  expect(other(side)).toEqual(other(plain));
  expect(defaultVent('mtoc-single-breasted-waistcoat')).toBeUndefined();
  expect(defaultVent('muller-no-dart-trousers')).toBeUndefined();
});


it.each([
  ['mtoc-hacking-jacket', 'side', 1],
  ['mtoc-lounge-jacket', 'centre', 1.45],
  ['mtoc-lounge-jacket', 'side', 1.45],
  ['muller-three-button-jacket', 'side', 1.45],
] as const)('meshes a continuous underlap on %s and keeps the covering edge free', (key, style, width) => {
  const g = drapeGarment(key, undefined, 'forward', style);
  const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
  const { start } = dress(g.family, mesh, g.form, g.waist);
  const support = torsoSupport(mesh, g.form, start);
  const pressed = mesh.seams.filter(s => s.join === 'sideSeam' || s.join === 'forearmSeam' ||
    s.join === 'hindarmSeam' || (s.join === 'centreBackSeam' &&
      (s.a === 'back' || (key.startsWith('mtoc-') && s.a === 'collar'))));
  const runs = seamBending(mesh.seams);
  expect(runs.filter(s => s.multiplier === 80).map(s => s.pairs)).toEqual(pressed.map(s => s.pairs));
  const bendingVertices = new Set(runs.flatMap(s => s.pairs.flat()));
  const heads = mesh.seams.filter(s => s.join === 'ventTack');
  expect(heads).toHaveLength(style === 'side' ? 2 : 0);
  const light = pleatLighting(mesh, Array.from(mesh.panelOf.keys()))!;
  const lip = light(Float32Array.from(start));
  const sewn = new Set(mesh.seams.flatMap(s => s.pairs.flat()));
  const cloth = new Set(mesh.faces);
  expect(mesh.vents).toHaveLength(style === 'side' ? 2 : 1);
  for (const { edge, underlap } of mesh.vents!) {
    const [tack, top, bottom, hem] = underlap as [number, number, number, number];
    const x = (v: number) => mesh.rest[2 * v]!;
    expect(Math.abs(x(top) - x(tack))).toBeCloseTo(width);
    expect(Math.abs(x(bottom) - x(hem))).toBeCloseTo(width);
    expect(underlap.every(v => cloth.has(v))).toBe(true);
    expect(sewn.has(tack)).toBe(true);
    expect(sewn.has(bottom)).toBe(false);
    expect(edge.slice(1).some(v => bendingVertices.has(v))).toBe(false);
    expect(underlap.slice(1).some(v => bendingVertices.has(v))).toBe(false);
    if (style === 'side') {
      const back = mesh.panels[mesh.panelOf[edge[0]!]!]!;
      const head = heads.find(s => s.a === back)!;
      expect(head.pairs.length).toBeGreaterThanOrEqual(2);
      expect(head.pairs.at(-1)![1]).toBe(top);
      const seam = mesh.seams.find(s => s.join === 'sideSeam' && s.a === back)!;
      const y = (v: number) => mesh.rest[2 * v + 1]!;
      const direction = (a: number, b: number) => Math.atan2(y(b) - y(a), x(b) - x(a));
      const angle = (i: 0 | 1) => {
        const corner = seam.pairs.at(-1)![i];
        return direction(corner, head.pairs.at(-1)![i]) - direction(corner, seam.pairs.at(-2)![i]);
      };
      expect(angle(0)).toBeCloseTo(angle(1), 8);
      if (key === 'mtoc-hacking-jacket') {
        const fold = direction(edge[0]!, edge.at(-1)!);
        for (const v of edge.slice(1)) expect(direction(edge[0]!, v)).toBeCloseTo(fold, 8);
        for (let v = top + 1; v < bottom; v++) {
          expect(direction(top, v)).toBeCloseTo(direction(top, bottom), 8);
        }
      }
      for (const [a, b] of head.pairs) {
        expect(cloth.has(a) && cloth.has(b)).toBe(true);
        expect(mesh.panels[mesh.panelOf[a]!]).toBe(back);
        expect(edge.includes(a)).toBe(false);
        expect(support.ventTacks).toContainEqual([b, back === 'back' ? 1 : -1]);
      }
      expect(support.ventBasting.some(([, v]) => v === bottom)).toBe(true);
      expect(support.ventBasting.some(([v]) => v === edge.at(-1))).toBe(true);
    }
    expect(edge.length).toBeGreaterThan(3);
    expect(edge.slice(1).every(v => !sewn.has(v))).toBe(true);
    expect(lip[4 * edge.at(-1)! + 3]).toBe(1);
    if (style === 'centre') expect(start[3 * bottom]!).toBeGreaterThan(0);
  }
});

it.each(['muller-basic-shirt', 'muller-basic-waistcoat', 'mtoc-single-breasted-waistcoat'])(
  'leaves the side seams of %s free of coat reinforcement', key => {
    const g = drapeGarment(key);
    const mesh = buildMesh(g.plan, g.creases, 'comparison', g.folds, g.pleatFolds, g.fine);
    const runs = seamBending(mesh.seams);
    const sides = mesh.seams.filter(s => s.join === 'sideSeam');
    expect(sides.length).toBeGreaterThanOrEqual(2);
    for (const side of sides) expect(runs.find(r => r.pairs === side.pairs)?.multiplier).toBe(key === 'muller-basic-shirt' ? 8 : 2);
    const backs = mesh.seams.filter(s => s.join === 'centreBackSeam' && s.a === 'back');
    expect(runs.filter(s => s.multiplier === 80).map(s => s.pairs)).toEqual(backs.map(s => s.pairs));
  },
);

it('bastes the interior of both lounge underlaps up to the diagonal tack and out to the curved edge', () => {
  const g = drapeGarment('mtoc-lounge-jacket', undefined, 'forward', 'side');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const { start } = dress(g.family, mesh, g.form, g.waist, true);
  const { ventBasting } = torsoSupport(mesh, g.form, start);
  const x = (v: number) => mesh.rest[2 * v]!;
  const y = (v: number) => mesh.rest[2 * v + 1]!;
  expect(mesh.vents).toHaveLength(2);
  for (const { edge, underlap } of mesh.vents!) {
    const [tack, top, bottom, foot] = underlap as [number, number, number, number];
    const guided = new Set(ventBasting.filter(([a]) => mesh.panelOf[a] === mesh.panelOf[edge[0]!]!).map(([, b]) => b));
    let head = 0, curve = 0;
    mesh.panelOf.forEach((panel, v) => {
      if (panel !== mesh.panelOf[tack] || v >= tack && v <= bottom) return;
      if (y(v) <= y(foot) || y(v) >= y(top)) return;
      const t = (y(v) - y(tack)) / (y(foot) - y(tack));
      const inset = (x(tack) + t * (x(foot) - x(tack)) - x(v)) / (x(foot) - x(bottom));
      if (t < 0 && inset > 0 && inset < 1) head++;
      else if (inset > 1) curve++;
      else return;
      expect(guided.has(v)).toBe(true);
    });
    expect(head).toBeGreaterThan(0);
    expect(curve).toBeGreaterThan(0);
  }
});

it.each(['side', 'centre', 'none'] as const)('sews both hacking jacket darts across their width with %s vents', vent => {
  const g = drapeGarment('mtoc-hacking-jacket', undefined, 'forward', vent);
  const { seams, rest } = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  for (const panel of ['forepart', 'forepart mirrored']) {
    const darts = seams.filter(s => s.a === panel && s.join === 'dart');
    expect(darts).toHaveLength(2);
    for (const dart of darts) {
      const spans = dart.pairs.map(([a, b]) =>
        Math.hypot(rest[2*a]! - rest[2*b]!, rest[2*a+1]! - rest[2*b+1]!));
      expect(Math.max(...spans)).toBeLessThan(1);
    }
  }
});

it('opens the morning coat tails at the fashion waist and sews both waist sections to each skirt', () => {
  const g = drapeGarment('mtoc-morning-coat');
  expect(tacks(g, 'centreBackSeam')[0]).toBeCloseTo(17.75, 1);
  for (const side of ['', ' mirrored']) {
    const waist = g.plan.seams.filter(s => s.join === 'waistSeam' && s.b === 'skirt' + side);
    expect(waist.map(s => s.a)).toEqual(['sidebody' + side, 'forepart' + side]);
    expect(waist[0]!.pairs.at(-1)![1]).toBe(waist[1]!.pairs[0]![1]);
    expect(g.plan.panels.find(p => p.label === 'sidebody' + side)!.darts).toHaveLength(0);
    expect(g.plan.panels.find(p => p.label === 'forepart' + side)!.darts).toHaveLength(1);
  }
});

it('turns the vincent lounge vent at 32 with one underlap below VT', () => {
  const g = drapeGarment('vincent-lounge-jacket');
  const back = g.plan.panels.find(p => p.label === 'back')!;
  const [tack, hem] = back.ventEdge!;
  expect(back.points[hem]!.y - back.points[tack]!.y).toBeCloseTo(10.5, 1);
  expect(g.plan.panels.filter(p => p.underlap)).toHaveLength(1);
});
