import { it, expect } from 'vitest';
import { CPG_UNIFORMS } from '../../src/draft/cpg/uniforms';
import { drapeGarment } from '../../src/drape/garments';
import { dist } from '../../src/geom/vec';
import { uniform } from '../../src/draft/cpg/uniforms/uniform';
import { buildMesh } from '../../src/drape/mesh';
import { dress, useLocalLap, neckPoints, torsoSupport } from '../../src/drape/dress';

it.each(CPG_UNIFORMS.map((m) => m.key))(
  'sews the measured body, fitted sleeve and collar for %s',
  (key) => {
    const garment = drapeGarment(key);
    const { plan } = garment;
    const body = plan.panels.map((p) => p.label);
    expect(body).toEqual(expect.arrayContaining(['back', 'forepart', 'collar', 'topsleeve', 'undersleeve']));
    const fastening = plan.ties.flatMap((t) => t.at);
    expect(fastening).toHaveLength(key === 'cpg-naval-greatcoat' ? 3 : 2);
    if (key === 'cpg-naval-greatcoat') {
      expect(fastening[1]![0].y - fastening[0]![0].y).toBeCloseTo(2.5);
      expect(fastening[0]![0].x).toBeCloseTo(fastening[1]![0].x);
    }
    for (const label of body) {
      expect(
        plan.seams.some((s) => s.a === label || s.b === label),
        label,
      ).toBe(true);
    }
    for (const join of ['shoulderSeam', 'sideSeam', 'armhole', 'forearmSeam', 'hindarmSeam', 'collar']) {
      const seams = plan.seams.filter((s) => s.join === join);
      expect(seams.length, join).toBeGreaterThanOrEqual(2);
      for (const seam of seams) expect(seam.pairs.length, join).toBeGreaterThan(1);
    }
    if (body.includes('skirt')) {
      expect(plan.seams.filter((s) => s.join === 'waistSeam')).toHaveLength(6);
      expect(plan.panels.find((p) => p.label === 'back')!.ventEdge).toBeDefined();
    }
    const mod = CPG_UNIFORMS.find((m) => m.key === key)!;
    const diagram = Number(/^Diagrams? (\d+)/.exec(mod.source.at)![1]);
    const { darts } = uniform(diagram, mod.exampleMeasures);
    expect(darts.length).toBeGreaterThan(0);
    for (const panel of plan.panels.filter((p) => /^(back|forepart)( mirrored)?$/.test(p.label))) {
      const marks = darts.filter((d) => (d.kind === 'back') === panel.label.startsWith('back'));
      const expected = marks.map((d) => d.width).sort((a, b) => a - b);
      const sewn = plan.seams.filter((s) => s.join === 'dart' && s.a === panel.label && s.b === panel.label);
      const intake = sewn
        .map((s) => Math.max(...s.pairs.map(([a, b]) => dist(panel.points[a]!, panel.points[b]!))))
        .sort((a, b) => a - b);
      expect(intake).toHaveLength(expected.length);
      // Width at a curved edge is a chord, slightly shorter than the walked mouth.
      intake.forEach((w, i) => expect(Math.abs(w - expected[i]!)).toBeLessThan(0.006));
      const joined = panel.darts.filter((d) => d.junction !== undefined);
      expect(joined).toHaveLength(marks.filter((d) => d.kind === 'underarm').length);
      for (const d of joined) {
        expect(panel.points[d.apex!]).toEqual(panel.points[d.junction!]);
        expect(
          plan.seams.some(
            (s) => s.a === panel.label && s.join === 'armhole' && s.marks?.some((k) => s.pairs[k]![0] === d.junction),
          ),
        ).toBe(true);
      }
      for (const s of plan.seams.filter((s) => s.join === 'waistSeam' || s.join === 'collar')) {
        const side = s.a === panel.label ? 0 : s.b === panel.label ? 1 : undefined;
        if (side === undefined) continue;
        expect(s.pairs.some((pair) => panel.darts.some((d) => pair[side] > d.from && pair[side] < d.to))).toBe(false);
      }
    }
    const mesh = buildMesh(plan, garment.creases, 'comparison', garment.folds);
    const { start } = dress(garment.family, mesh, garment.form, garment.waist, useLocalLap(garment));
    expect(start.every(Number.isFinite)).toBe(true);
    const neck = neckPoints(mesh, garment.form);
    expect(neck.vertices.length).toBeGreaterThan(0);
    expect(neck.targets.every(Number.isFinite)).toBe(true);
    torsoSupport(mesh, garment.form, start, true);
  },
  30000,
);
