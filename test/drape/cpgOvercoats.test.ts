import { it, expect } from 'vitest';
import { CPG_OVERCOATS } from '../../src/draft/cpg/overcoats';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { dress, neckPoints, torsoSupport } from '../../src/drape/dress';

it.each(CPG_OVERCOATS.map((m) => m.key))(
  'bastes the coat, vent and paired sleeves of %s',
  (key) => {
    const g = drapeGarment(key);
    const { plan } = g;
    expect(plan.panels).toHaveLength(10);
    expect(plan.ties[0]!.at.length).toBeGreaterThanOrEqual(2);
    expect(plan.panels.find((p) => p.label === 'back')?.ventEdge).toBeDefined();
    for (const name of ['forearmSeam', 'hindarmSeam', 'sideSeam', 'armhole', 'collar']) {
      const seams = plan.seams.filter((s) => s.join === name);
      expect(seams.length).toBeGreaterThanOrEqual(2);
      for (const seam of seams) expect(seam.pairs.length).toBeGreaterThan(1);
    }
    const mesh = buildMesh(plan, g.creases, 'comparison', g.folds);
    expect(new Set(mesh.faces).size).toBe(mesh.rest.length / 2);
    const { start } = dress(g.family, mesh, g.form, g.waist);
    expect(start.every(Number.isFinite)).toBe(true);
    expect(neckPoints(mesh, g.form).targets.every(Number.isFinite)).toBe(true);
    // A split raglan's front and back halves meet along the outside
    // of the shoulder. A quarter turn here traps the sleeve behind the back.
    if (mesh.seams.some(s => s.join === 'collar' && s.b === 'undersleeve')) {
      for (const suffix of ['', ' mirrored']) {
        const meanX = (join: string) => {
          const run = mesh.seams.find(s => s.join === join && s.a === 'topsleeve' + suffix)!;
          return run.pairs.reduce((sum, [v]) => sum + Math.abs(start[3*v]!), 0) / run.pairs.length;
        };
        expect(meanX('hindarmSeam')).toBeGreaterThan(meanX('forearmSeam'));
      }
    }
    torsoSupport(mesh, g.form, start, true);
  },
  30000,
);

it.each([
  'cpg-raglan-overcoat',
  'cpg-three-piece-raglan-sleeve',
  'cpg-two-piece-raglan-sleeve',
  'cpg-deep-scye-raglan',
  'cpg-pivot-raglan-sleeve',
])('runs the %s sleeve through to the neck', key => {
  const { seams } = drapeGarment(key).plan;
  expect(seams.some(s => s.join === 'shoulderSeam')).toBe(false);
  for (const side of ['', ' mirrored']) {
    const horns = seams.filter(s => s.join === 'collar' && s.a === 'collar' + side && s.b.includes('sleeve'));
    expect(horns).toHaveLength(2);
    expect(horns[0]!.pairs.at(-1)![0]).toBe(horns[1]!.pairs[0]![0]);
    const top = 'topsleeve' + side;
    // Diagram 38's seam from crown to neck is a dart in the joined
    // upper panel. Sewing it twice also distorts the cloth alignment.
    if (key === 'cpg-raglan-overcoat' || key === 'cpg-three-piece-raglan-sleeve') {
      expect(seams.filter(s => s.a === top && s.b === top).map(s => s.join)).toEqual(['dart']);
    }
  }
});
