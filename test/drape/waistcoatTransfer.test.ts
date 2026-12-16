import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { waistcoatDrawing } from '../../src/drape/waistcoatDrawing';
import { waistcoatFit } from '../../src/drape/waistcoatFit';
import { fittedWaistcoat, frontAlteration, originalFit } from '../../src/draft/muller/waistcoatAlteration';
import { waistcoatPlan } from '../../src/draft/muller/waistcoatInsert';
import { transferGeometry } from '../../src/draft/muller/waistcoatTransfer';
import { dist } from '../../src/geom/vec';

const garment = drapeGarment('muller-basic-waistcoat');
const block = garment.waistcoatBlock!;
const left = { side: 0, fraction: .5, tip: { x: 37, y: 36 }, intake: 12 } as const;
const right = { ...left, side: 1, tip: { x: 48, y: 36 } } as const;

it.each([left, right])('preserves fitted waist and mouth intake on side $side', spec => {
  for (const base of [originalFit, { ...originalFit, ease: 10, wedge: 10, balance: 5, dart: 5 }]) {
    const move = frontAlteration(block, base);
    const before = transferGeometry(block, spec, move);
    for (const transfer of [25, 50, 99, 100]) {
      const extra = { ...spec, transfer };
      const fit = { ...base, extra };
      const cut = transferGeometry(block, extra, move);
      expect(cut.problem).toBeUndefined();
      for (const i of [0, 1] as const) {
        const width = (d: typeof cut.old) => dist(d[i], d[4 - i]!);
        expect(width(cut.old)).toBeCloseTo(width(before.old) * (1 - transfer / 100), 9);
        expect(width(cut.added) + width(cut.old)).toBeCloseTo(width(before.old) + width(before.added), 9);
        expect(dist(cut.added[i], cut.added[i+1]!)).toBeCloseTo(dist(cut.added[4-i]!, cut.added[3-i]!), 9);
      }
      const pattern = fittedWaistcoat(block, fit);
      const plan = waistcoatPlan(garment.plan, block, fit);
      expect(plan.ties[0]!.at.map(pair => pair[0])).toEqual(pattern.buttons);
      expect(waistcoatDrawing(block, fit, false)).toContain(`Transferred ${transfer}%`);
      for (const p of cut.outline) {
        expect(pattern.front.segments.some(s => dist(s.to, p) < 1e-6)).toBe(true);
        for (const panel of plan.panels.filter(p => p.label.startsWith('front'))) {
          expect(panel.darts).toHaveLength(transfer === 100 ? 1 : 2);
          const point = panel.label === 'front' ? p : { x: -p.x, y: p.y };
          expect(panel.points.some(q => dist(q, point) < 1e-6)).toBe(true);
        }
      }
      const mesh = buildMesh(plan, {}, .5);
      expect(waistcoatFit(mesh, block).cut(fit)).toBe(mesh);
      expect(Object.values(mesh.missing).every(n => !n)).toBe(true);
      expect(mesh.seams.filter(s => s.join === 'dart' && s.a.startsWith('front'))).toHaveLength(transfer === 100 ? 2 : 4);
    }
  }
});

it('rejects short darts and transfers that run off the free hem', () => {
  for (const extra of [{ ...left, tip: { x: 37, y: 45 } }, { ...left, fraction: .15 }, { ...left, transfer: 101 }]) {
    expect(() => waistcoatPlan(garment.plan, block, { ...originalFit, extra: { transfer: 100, ...extra } })).toThrow();
  }
});
