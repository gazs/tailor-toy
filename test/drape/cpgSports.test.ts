import { expect, it } from 'vitest';
import { DRAFT_MODULES } from '../../src/draft/modules';
import { DRAPE_KEYS, drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { hemLayers } from '../../src/drape/shootingKit';
import { dress, neckPoints } from '../../src/drape/dress';

it('offers a 3D fitting for every Pocket CPG 17th edition entry', () => {
  const keys = DRAFT_MODULES.filter((m) => m.source.book === 'cpg').map((m) => m.key);
  expect(keys).toHaveLength(57);
  expect(DRAPE_KEYS.filter((k) => k.startsWith('cpg-')).sort()).toEqual(keys.sort());
});

for (const key of ['plus-fours', 'ski', 'jodhpurs', 'breeches']) {
  const band = key === 'plus-fours' || key === 'ski';
  it.each(band ? (['forward', 'reverse'] as const) : (['forward'] as const))(
    key + ' closes both legs (%s)',
    (lay) => {
      const g = drapeGarment('cpg-' + key + '-trousers', undefined, lay);
      const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds);
      const start = dress(g.family, m, g.form, g.waist);
      expect(start.start.every(Number.isFinite)).toBe(true);
      expect(m.seams.filter((s) => s.join === 'dart')).toHaveLength(
        key === 'plus-fours' ? 14 : key === 'ski' ? 4 : 2,
      );
      if (band) {
        expect(m.pleats.topside).toHaveLength(2);
        expect(m.seams.filter((s) => s.join === 'waistband')).toHaveLength(4);
        if (key === 'plus-fours') {
          expect(m.seams.filter((s) => s.join === 'garter')).toHaveLength(16);
          const buckles = m.seams.filter((s) => s.join === 'buckle');
          expect(buckles).toHaveLength(4);
          for (const { pairs } of buckles) {
            const [heel, throat] = pairs[0]!;
            expect(m.rest[2 * heel + 1]).toBeCloseTo(m.rest[2 * throat + 1]!);
          }
          const strip = g.plan.panels.find(p => p.label === 'garter')!;
          expect(Math.max(...strip.points.map(p => p.y))).toBeCloseTo(1.5);
          const { layer } = hemLayers(m, start.start, g.form);
          const returns = m.seams.filter(s => s.join === 'garter').flatMap(s => s.pairs.map(([, v]) => v));
          expect(returns.every(v => layer[v] === -1)).toBe(true);
          expect(m.creaseEdges.flat().every(v => layer[v] !== -1)).toBe(true);
        }
      } else {
        const gores = m.seams.filter((s) => s.join === 'kneeGore');
        expect(gores).toHaveLength(2);
        for (const { pairs } of gores) {
          const thigh = Math.min(...pairs.map(([v]) => start.start[3 * v + 1]!));
          const calf = Math.max(...pairs.map(([, v]) => start.start[3 * v + 1]!));
          expect(thigh - calf).toBeGreaterThan(2 / 25.4);
        }
        for (const label of ['underside calf', 'underside calf mirrored']) {
          expect(
            m.seams
              .filter((s) => s.b === label)
              .map((s) => s.join)
              .sort(),
          ).toEqual(['inseam', 'kneeGore', 'sideSeam']);
        }
      }
    },
  );
}
it.each(['sb', 'db', 'corpulent', 'dress', 'backless-dress'])(
  'sews the %s waistcoat with both shoulder seams and front fastenings',
  (style) => {
    const g = drapeGarment('cpg-' + style + '-waistcoat');
    const m = buildMesh(g.plan, g.creases, 0.5, g.folds);
    expect(dress(g.family, m, g.form, g.waist).start.every(Number.isFinite)).toBe(true);
    expect(neckPoints(m, g.form).vertices).toHaveLength(4);
    expect(m.seams.filter((s) => s.join === 'dart')).toHaveLength(2);
    expect(m.seams.some((s) => s.join === 'fastening')).toBe(true);
    if (style === 'db') {
      const ties = g.plan.ties.find((s) => s.join === 'fastening')!.at;
      expect(ties).toHaveLength(4);
      const [outside, inside] = ties[0]!;
      expect(Math.abs(outside.x + inside.x)).toBeCloseTo(4.75);
      expect(ties.at(-1)![0].x).toBeCloseTo(-inside.x);
    }
    if (style === 'backless-dress')
      expect(m.seams.some((s) => s.a === 'waist strap' && s.b === 'forepart')).toBe(true);
  },
);

it('fits the four Diagram 9 welts and fastens six buttons down the stand', () => {
  const g = drapeGarment('cpg-sb-waistcoat');
  const pockets = g.pockets!;
  expect(pockets.style).toBe('welts');
  const [a, b] = pockets.hip[0]!;
  const [c, d] = pockets.breast!;
  expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(4.75);
  expect(Math.hypot(c!.x - d!.x, c!.y - d!.y)).toBeCloseTo(4.25);
  expect(c!.y).toBeGreaterThan(a.y);
  const row = g.buttonMarks!;
  const ties = g.plan.ties.find((s) => s.join === 'fastening')!.at;
  expect(row).toHaveLength(6);
  expect(ties).toHaveLength(6);
  for (const mark of row) {
    expect(ties.some(([p]) => Math.abs(mark.y + p.y) < 1e-6)).toBe(true);
  }
});

it('shortens the Diagram 9 fitting at the front point only', () => {
  const key = 'cpg-sb-waistcoat';
  const fit = drapeGarment(key);
  const book = drapeGarment(key, { cpgSbFrontLength: 25.5 });
  const tip = (g: typeof fit) =>
    Math.max(...g.plan.panels.find((p) => p.label === 'forepart')!.points.map((q) => q.y));
  expect(tip(book) - tip(fit)).toBeCloseTo(1.125, 1);
  expect(fit.waist).toEqual(book.waist);
  expect(fit.buttonMarks).toEqual(book.buttonMarks);
  expect(fit.pockets).toEqual(book.pockets);
  expect(fit.plan.panels.find((p) => p.label === 'back')).toEqual(
    book.plan.panels.find((p) => p.label === 'back'),
  );
});

it('uses Diagram 10 welt and button positions in the fitting', () => {
  const g = drapeGarment('cpg-db-waistcoat');
  expect(g.pockets?.style).toBe('welts');
  expect(g.pockets?.breast).toHaveLength(4);
  expect(g.pockets?.hip).toHaveLength(4);
  expect(g.draftPrint?.forepart?.length).toBeGreaterThan(0);
  const row = g.buttonMarks!;
  expect(row).toHaveLength(6);
  for (const [i, width] of [4.75, 4.25, 3.5].entries()) {
    expect(row[i]!.x - row[i + 3]!.x).toBeCloseTo(width);
    expect(row[i]!.y).toEqual(row[i + 3]!.y);
  }
});

it('carries the backless waistcoat markings into the fitting', () => {
  const g = drapeGarment('cpg-backless-dress-waistcoat');
  expect(g.pockets?.hip).toHaveLength(4);
  expect(g.buttonMarks).toHaveLength(4);
  expect(g.draftPrint?.['waist strap']).toHaveLength(6);
  expect(g.draftPrint?.forepart?.length).toBeGreaterThan(0);
});
