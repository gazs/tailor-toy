import { describe, expect, it } from 'vitest';
import { insidePolygon } from '../../src/geom/triangulate';
import { dress, foldSides, jacketLayers } from '../../src/drape/dress';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { createNewtonDrape } from '../../src/drape/newton';

describe.each([
  ['mtoc-db-dinner-jacket', 1],
  ['mtoc-shawl-dinner-jacket', 1],
  ['mtoc-reefer-jacket', 1],
  ['tc-db-reefer-jacket', 1],
  ['mtoc-db-overcoat', 2],
] as const)('%s', (key, working) => {
  it('canvasses both chests and gives each lapel a rounded roll opening towards the gorge', () => {
    const g = drapeGarment(key);
    const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    const { paddedShape, rollAngle } = jacketLayers(m);
    expect(g.canvas?.piece).toBe('forepart');
    for (const { on, side, across } of foldSides(m)) {
      const panel = m.panelOf[on[0]!]!;
      const label = m.panels[panel]!;
      if (label.includes('collar')) {
        expect(on.every((v) => !rollAngle![v])).toBe(true);
        continue;
      }
      const first = rollAngle![on[0]!]!, last = rollAngle![on.at(-1)!]!;
      expect(first).toBeGreaterThan(last);
      expect(first).toBeLessThan(Math.PI);
      expect(last).toBeGreaterThan(Math.PI / 2);
      expect(on.every((v) => Math.abs(paddedShape![3 * v + 2]!) < 1e-6)).toBe(true);
      expect(side.some((v) => Math.abs(across(v)) > 1 && paddedShape![3 * v + 2]! < 0)).toBe(true);
      const coverage = new Set<number>();
      m.panelOf.forEach((piece, v) => {
        if (piece !== panel || rollAngle![v]) return;
        const p = { x: label === 'forepart' ? m.rest[2 * v]! : -m.rest[2 * v]!, y: m.rest[2 * v + 1]! };
        coverage.add(!insidePolygon(g.canvas!.main, p) ? 0 : insidePolygon(g.canvas!.chest, p) ? 2 : 1);
      });
      expect(coverage).toEqual(new Set([0, 1, 2]));
    }
  });

  it('wraps the working buttons and the inside waist button onto their eyes', () => {
    const g = drapeGarment(key);
    const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    const pairs = mesh.seams.filter((s) => s.join === 'fastening').flatMap((s) => s.pairs);
    expect(pairs).toHaveLength(working + 1);
    const { start } = dress(g.family, mesh, g.form, g.waist);
    const { frontLayer, faced } = jacketLayers(mesh);
    const [eye, button] = pairs[0]!;
    const [inside, innerEye] = pairs[working]!;
    expect(mesh.rest[2 * eye]).toBeCloseTo(-mesh.rest[2 * innerEye]!);
    expect(mesh.rest[2 * button]).toBeCloseTo(-mesh.rest[2 * inside]!);
    expect(mesh.rest[2 * eye + 1]).toBeCloseTo(mesh.rest[2 * inside + 1]!);
    expect(start[3 * eye]! * start[3 * inside]!).toBeLessThan(0);
    for (const [a, b] of pairs) {
      expect(Math.abs(start[3 * a]! - start[3 * b]!)).toBeLessThan(0.01);
      expect(start[3 * a + 1]).toBeCloseTo(start[3 * b + 1]!);
      expect(start[3 * a + 2]).toBeGreaterThan(start[3 * b + 2]!);
      expect(frontLayer![a]).toBeGreaterThan(frontLayer![b]!);
    }

    const turned = new Set(foldSides(mesh).flatMap((f) => f.side));
    for (const [a, b] of mesh.foldEdges) {
      expect(turned.has(a) || turned.has(b)).toBe(false);
      expect(faced![a] && faced![b]).toBe(1);
    }
  });
});

it('keeps the 1938 reefer armhole open alongside its two waist darts', () => {
  const g = drapeGarment('tc-db-reefer-jacket');
  for (const label of ['forepart', 'forepart mirrored']) {
    const panel = g.plan.panels.find(p => p.label === label)!;
    expect(panel.darts).toHaveLength(2);
    const armhole = g.plan.seams.filter(s => s.join === 'armhole' && s.a === label);
    expect(armhole).toHaveLength(2);
    for (const seam of armhole) {
      expect(seam.pairs.every(([i]) => panel.darts.every(d => i < d.from || i > d.to))).toBe(true);
    }
  }
  expect(g.buttonMarks?.filter(mark => mark.buttonhole)).toHaveLength(1);
});

it('restores front order after an outer triangle crosses the underlap', async () => {
  const drape = createNewtonDrape({
    rest: Float64Array.of(0, 0, .02, 0, 0, .02, 0, 0, .02, 0, 0, .02),
    start: Float32Array.of(0, 0, 0, .02, 0, 0, 0, .02, 0, 0, 0, -.001, .02, 0, -.001, 0, .02, -.001),
    faces: Uint32Array.of(0, 1, 2, 3, 4, 5),
    panelOf: Uint16Array.of(0, 0, 0, 1, 1, 1),
    frontLayer: Uint8Array.of(1, 1, 1, 3, 3, 3),
    stitches: [], pins: [], creaseEdges: [], distance: () => 1,
  }, { density: 0.3, mu: 30, lm: 6000, bend: 2e-6, creaseStiffness: 1, stitch: 0 }, { sew: 1, release: 0.2 });
  drape.step();
  const p = await drape.positions();
  for (const i of [2, 5, 8]) expect(p[i + 9]!).toBeGreaterThan(p[i]!);
});
