import { describe, expect, it } from 'vitest';
import { bbox, isExplicitlyClosed } from '../../src/geom/path';
import { dist } from '../../src/geom/vec';
import { draftShirt, shirtExample } from '../../src/draft/muller/shirt';
import { MULLER_SHIRT_MODULE as shirt } from '../../src/draft/muller/shirtModule';
import { SIZE_CHARTS, suggestFromChart } from '../../src/draft/sizeCharts';

describe('Müller shirt, pp. 49–56 and 60', () => {
  it('reproduces the size 50 block and narrow sleeve to chart precision', () => {
    const { block, arm } = draftShirt(shirtExample);
    expect(block.width).toBe(55.5);
    expect(block.armhole).toBeCloseTo(46.8, 1);
    expect(arm.diagonal).toBeCloseTo(23.1, 1);
    expect(arm.height).toBeCloseTo(11.6, 1);
    expect(arm.drop).toBe(59);
    expect(arm.hemWidth).toBe(27.5);
    expect(arm.capLength - block.armhole).toBeGreaterThan(0);
    expect(arm.capLength - block.armhole).toBeLessThan(0.5);
  });

  it('rejects incomplete measures during draft selection before walking any curves', () => {
    expect(() => draftShirt({ ...shirtExample, neckGirth: NaN })).toThrow(/neckGirth/);
  });

  it.each([37, 40, 45])('walks the shoulder, stand and sleeve on neck size %i', (neckGirth) => {
    const chart = SIZE_CHARTS.find((c) => c.key === 'muller')!;
    const values = suggestFromChart(chart, 'neckGirth', neckGirth, 'cm', Object.keys(shirtExample))!.values;
    expect(values.chest).toBe(4 * neckGirth - 60);
    expect(values.sleeveLength).toBe(24 + neckGirth);
    const m = { ...shirtExample, ...values, neckGirth };
    expect(shirt.validate(m)).toEqual([]);
    const { sheet, block, arm, standLength } = draftShirt(m);
    const p = Object.fromEntries(sheet.points.map((q) => [q.id, q.at]));
    expect(dist(p.frontShoulder!, p.frontNeck!)).toBeCloseTo(dist(p.backShoulder!, p.backNeck!), 8);
    expect(block.neckline * 2).toBeCloseTo(neckGirth, 5);
    expect(standLength).toBeCloseTo(block.neckline, 5);
    expect(arm.diagonal).toBeCloseTo(block.armhole / 2 - 0.3, 8);
    expect(dist(p.slit!, p.slitTop!)).toBeCloseTo(12);
  });

  it('changes the sleeve for a custom cuff and keeps the slit overlap turnings outside its sewing line', () => {
    const m = { ...shirtExample, cuffWidth: 9, cuffLength: 25 };
    const { sheet, arm } = draftShirt(m);
    expect(arm.drop).toBe(58);
    expect(arm.hemWidth - 4 - 0.5).toBe(m.cuffLength);
    expect(Object.keys(sheet.paths)).toHaveLength(9);
    for (const path of Object.values(sheet.paths)) expect(isExplicitlyClosed(path)).toBe(true);
    const cuff = bbox(sheet.paths.cuff!);
    expect(cuff.max.x - cuff.min.x).toBe(27);
    expect(cuff.max.y - cuff.min.y).toBe(9);
    expect(dist(sheet.buttons[0]!, sheet.buttons[1]!)).toBeCloseTo(3);
    const overlap = bbox(sheet.paths['slit overlap']!);
    const seam = bbox(sheet.sewingLines['slit overlap']!);
    expect(overlap.max.x - overlap.min.x).toBe(7);
    expect(seam.max.x - seam.min.x).toBe(5);
    expect(overlap.max.y - overlap.min.y).toBe(20);
  });

  it('rejects a cuff too small for the fastenings or pleats', () => {
    expect(shirt.validate({ ...shirtExample, cuffWidth: 5, cuffLength: 18 })).toHaveLength(2);
  });
});
