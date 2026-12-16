import { waistcoatFit } from '../../src/drape/waistcoatFit';
import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { fittedWaistcoat, originalFit, toggleOriginalDart, withDarts } from '../../src/draft/muller/waistcoatAlteration';
import { dartEdges } from '../../src/draft/muller/waistcoatEdges';
import { dartProblem, waistcoatPlan, type AddedDart } from '../../src/draft/muller/waistcoatInsert';
import { dist } from '../../src/geom/vec';

const garment = drapeGarment('muller-basic-waistcoat');
const block = garment.waistcoatBlock!;
const plan = garment.plan;
const left = { side: 0, fraction: .4, tip: { x: 36, y: 36 }, intake: 10 } as const;
const tips = {
  shoulder: { x: 41, y: 14 }, armhole: { x: 45, y: 17 }, side: { x: 40, y: 37 },
  neckline: { x: 44, y: 19 }, point: { x: 49, y: 48 }, front: { x: 47, y: 36 },
};
const edges = Object.keys(tips) as (keyof typeof tips)[];
const cut = (side: keyof typeof tips, fraction = .5): AddedDart => ({ side, fraction, tip: tips[side], intake: 12 });

it.each(edges)('picks, cuts and sews a %s dart on both fronts', side => {
  const dart = cut(side);
  const run = dartEdges(block)[side];
  for (const fraction of [.2, .5, .8]) {
    expect(run.closest(run.at(fraction), p => p).fraction).toBeCloseTo(fraction, 9);
  }
  expect(dartProblem(block, dart)).toBeUndefined();
  const fit = withDarts(originalFit, [dart]);
  const front = fittedWaistcoat(block, fit).front;
  expect(front.segments.some(s => dist(s.to, dart.tip) < 1e-7)).toBe(true);
  expect(dist(front.start, front.segments.at(-1)!.to)).toBeLessThan(1e-7);
  const sewn = waistcoatPlan(plan, block, fit);
  expect(sewn.ties).toEqual(plan.ties);
  for (const panel of sewn.panels.filter(p => p.label.startsWith('front'))) {
    const { from, to, apex } = panel.darts[1]!;
    const p = panel.points[apex!]!;
    expect(dist(p, panel.points[from]!)).toBeCloseTo(dist(p, panel.points[to]!), 8);
    expect(dist(panel.points[from]!, panel.points[to]!)).toBeCloseTo(1.2, 8);
    expect(p.x).toBeCloseTo(panel.label === 'front' ? dart.tip.x : -dart.tip.x, 8);
  }
  for (const spacing of [.5, .75, 'comparison'] as const) {
    const mesh = buildMesh(sewn, {}, spacing);
    expect(Object.values(mesh.missing).every(n => !n)).toBe(true);
    expect(mesh.seams.filter(s => s.join === 'dart' && s.a.startsWith('front'))).toHaveLength(4);
  }
});

it.each(['shoulder', 'side'] as const)('preserves each closed %s stitch interval and back pairing', side => {
  const old = plan.seams.find(s => s.join === side + 'Seam' && s.b === 'front')!;
  const before = plan.panels.find(p => p.label === 'front')!.points;
  for (const fraction of [.25, .5, .531, .75]) {
    const next = waistcoatPlan(plan, block, withDarts(originalFit, [cut(side, fraction)]));
    const seam = next.seams.find(s => s.join === old.join && s.b === 'front')!;
    const panel = next.panels.find(p => p.label === 'front')!;
    const { from, to } = panel.darts[1]!;
    expect(seam.pairs.map(p => p[0])).toEqual(old.pairs.map(p => p[0]));
    const pts = panel.points;
    for (let i = 1; i < seam.pairs.length; i++) {
      const a = seam.pairs[i - 1]![1], b = seam.pairs[i]![1];
      const lo = Math.min(a, b), hi = Math.max(a, b);
      const length = lo <= from && hi >= to ? dist(pts[lo]!, pts[from]!) + dist(pts[to]!, pts[hi]!) : dist(pts[lo]!, pts[hi]!);
      expect(length).toBeCloseTo(dist(before[old.pairs[i-1]![1]]!, before[old.pairs[i]![1]]!), 9);
    }
  }
});

it('combines edges with an existing hem dart and a released original', () => {
  const fit = withDarts(toggleOriginalDart(originalFit), [cut('shoulder'), cut('side', .25), left, cut('neckline')]);
  const next = waistcoatPlan(plan, block, fit);
  const mesh = buildMesh(next, {}, .5);
  expect(Object.values(mesh.missing).every(n => !n)).toBe(true);
  expect(mesh.seams.filter(s => s.join === 'dart' && s.a.startsWith('front'))).toHaveLength(8);
  expect(fittedWaistcoat(block, fit).front.segments.some(s => dist(s.to, block.tip) < 1e-6)).toBe(false);
});

it('measures the V edge without sampling a stitched neckline dart', () => {
  const fit = withDarts(originalFit, [cut('neckline', .38)]);
  const mesh = buildMesh(waistcoatPlan(plan, block, fit), {}, .5);
  const positions = new Float32Array(3 * mesh.panelOf.length);
  for (const seam of mesh.seams) {
    if (seam.join === 'dart') for (const v of seam.pairs.slice(1).flat()) positions[3 * v] = 1;
  }
  const gaps = waistcoatFit(mesh, block).clearance(positions, { ...garment.form, distance: p => p.x });
  expect(gaps).toEqual([0, 0]);
});
