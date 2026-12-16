import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { waistcoatDrawing } from '../../src/drape/waistcoatDrawing';
import { addedDarts, fittedWaistcoat, originalFit, toggleOriginalDart, withDarts } from '../../src/draft/muller/waistcoatAlteration';
import { dartProblem, waistcoatPlan } from '../../src/draft/muller/waistcoatInsert';
import { dist } from '../../src/geom/vec';

const garment = drapeGarment('muller-basic-waistcoat');
const block = garment.waistcoatBlock!;
const left = { side: 0, fraction: .3, tip: { x: 35, y: 36 }, intake: 10 } as const;
const next = { ...left, fraction: .72, tip: { x: 39, y: 35 }, intake: 12 };
const right = { ...left, side: 1, fraction: .5, tip: { x: 48, y: 36 }, intake: 14 } as const;

it('rejects overlapping mouths and crossing legs before committing a cut', () => {
  expect(dartProblem(block, { ...left, fraction: .34 }, [left])).toMatch(/mouths/);
  expect(dartProblem(block, { ...next, tip: { x: 34, y: 36 } }, [left])).toMatch(/legs/);
  expect(() => waistcoatPlan(garment.plan, block, withDarts(originalFit, [left, left]))).toThrow(/mouths/);
});

it('keeps every added apex and stitch on both fronts in any insertion order', () => {
  for (const base of [originalFit, toggleOriginalDart(originalFit)]) {
    const fit = withDarts(base, [right, next, left]);
    const plan = waistcoatPlan(garment.plan, block, fit);
    const ordered = withDarts(base, [left, next, right]);
    expect(plan).toEqual(waistcoatPlan(garment.plan, block, ordered));
    expect(fittedWaistcoat(block, fit)).toEqual(fittedWaistcoat(block, ordered));
    expect(waistcoatDrawing(block, fit, false)).toContain('14 / 12 / 10');
    for (const panel of plan.panels.filter(p => p.label.startsWith('front'))) {
      for (const { tip } of addedDarts(fit)) {
        const point = panel.label === 'front' ? tip : { x: -tip.x, y: tip.y };
        expect(panel.darts.some(d => d.apex !== undefined && dist(panel.points[d.apex]!, point) < 1e-7)).toBe(true);
      }
    }
    for (const pitch of [.5, .75, 'comparison'] as const) {
      const mesh = buildMesh(plan, {}, pitch);
      expect(Object.values(mesh.missing).every(n => !n)).toBe(true);
      expect(mesh.seams.filter(s => s.join === 'dart' && s.a.startsWith('front'))).toHaveLength(base.released ? 6 : 8);
    }
    const removed = withDarts(fit, [left]);
    expect(removed).toEqual({ ...base, extra: left });
    expect(withDarts(removed, [])).toEqual(base);
  }
});
