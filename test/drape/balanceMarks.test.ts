import { describe, expect, test } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';

/**
 * The trousers are sewn mark to mark at the knee and seat lines. Below the knee both pieces
 * are drafted on the same verticals and the same bottom line, so there the two sides of each
 * seam should sit level, stitch for stitch: no fork ease carried down to the bottom.
 */
describe('balance marks', () => {
  for (const key of ['cpg-normal-trousers', 'cpg-pleated-trousers', 'muller-no-dart-trousers', 'muller-one-pleat-trousers']) {
    test(`${key}: the inseam and side seam sit level below the knee`, () => {
      const { plan } = drapeGarment(key);
      const inch = plan.units === 'cm' ? 2.54 : 1;
      for (const join of ['inseam', 'sideSeam'] as const) {
        const seam = plan.seams.find((s) => s.join === join && s.a === 'topside')!;
        const [a, b] = [plan.panels.find((p) => p.label === seam.a)!, plan.panels.find((p) => p.label === seam.b)!];
        const lower = seam.pairs.slice(Math.floor(seam.pairs.length * 0.75));
        const drift = Math.max(...lower.map(([i, j]) => Math.abs(a.points[i]!.y - b.points[j]!.y)));
        console.log(key, join, 'drift in lowest quarter, inches', (drift / inch).toFixed(3));
        // CPG Diagram 1's bottoms are shaped, the topside's hollowed and the underside's
        // rounded, so its ¼in hem meets each seam about ⅛in higher on one than the other.
        expect(drift / inch).toBeLessThan(key === 'cpg-normal-trousers' ? 3 / 16 : 1 / 16);
      }
    });
  }
});

describe('pleats', () => {
  for (const key of ['cpg-pleated-trousers', 'mtoc-west-end-trousers', 'muller-one-pleat-trousers']) {
    test(`${key}: folded flat into the band, toward the side seam forward and the fly reverse`, () => {
      const sides = (['forward', 'reverse'] as const).map((lay) => {
        const { plan } = drapeGarment(key, undefined, lay);
        const seam = plan.seams.find((s) => s.join === 'waistband' && s.b === 'topside')!;
        // Band points the topside is sewn to, more than once: where a pleat's layers lie.
        const counts = new Map<number, number>();
        for (const [b] of seam.pairs) counts.set(b, (counts.get(b) ?? 0) + 1);
        const doubled = [...counts].filter(([, n]) => n > 1).map(([b]) => b);
        expect(doubled.length).toBeGreaterThan(2);
        return doubled;
      });
      // The same pleats, laid the two ways: the layers sit on different band points.
      expect(sides[0]).not.toEqual(sides[1]);
    });
  }
});

describe('pleat folds', () => {
  for (const key of ['cpg-pleated-trousers', 'mtoc-west-end-trousers', 'muller-one-pleat-trousers']) {
    for (const lay of ['forward', 'reverse'] as const) {
      test(`${key}, ${lay}: folds pressed once sewn, never turned, clear of the crease`, () => {
        const g = drapeGarment(key, undefined, lay);
        const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds);
        const topside = m.panels.indexOf('topside');
        expect(m.foldEdges.filter(([a]) => m.panelOf[a] === topside).length).toBeGreaterThan(8);
        expect(Object.keys(m.folds)).not.toContain('topside');
        const onCrease = new Set(m.creaseEdges.flat());
        expect(m.foldEdges.flat().some((v) => onCrease.has(v))).toBe(false);
      });
    }
  }
});
