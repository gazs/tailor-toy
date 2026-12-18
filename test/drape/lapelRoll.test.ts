import { expect, it } from 'vitest';
import { createNewtonDrape } from '../../src/drape/newton';
import { canvasLayers, canvasStack } from '../../src/drape/interlining';
import { foldSides, jacketLayers } from '../../src/drape/dress';
import { CANVAS_MM, canvasBending } from '../../src/drape/lapelRoll';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';

it('presses only the upper third on both lapels while retaining the facing and collar', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds);
  const { freeRoll, faced } = jacketLayers(m, true);
  expect(jacketLayers(m, true, true).freeRoll).toBeUndefined();
  let lapels = 0;
  for (const { on, along } of foldSides(m)) {
    if (m.panels[m.panelOf[on[0]!]!]!.includes('collar')) {
      expect(on.every(v => !freeRoll![v])).toBe(true);
      continue;
    }
    lapels++;
    expect(on.every(v => faced![v])).toBe(true);
    expect(on.some(v => freeRoll![v])).toBe(true);
    expect(on.some(v => !freeRoll![v])).toBe(true);
    for (const v of on) expect(!!freeRoll![v]).toBe(along(v) < 2 / 3);
  }
  expect(lapels).toBe(2);
});

it('scales only the canvas contribution to bending with thickness', () => {
  expect(canvasBending(20, 0)).toBe(1);
  expect(canvasBending(20, CANVAS_MM)).toBe(20);
  expect(canvasBending(20, CANVAS_MM / 2)).toBeCloseTo(1 + 19 / 8);
  expect(canvasBending(1, 2 * CANVAS_MM)).toBe(1);
});

it('counts the body canvas, chest shield and collar canvas separately on both sides', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds);
  const layers = canvasLayers(g, m);
  const settings = { canvasMM: 0.6, chestMM: 0.7, collarMM: 0.45 };
  const stack = canvasStack(m, layers, settings);
  const bare = canvasStack(m, layers, { canvasMM: 0, chestMM: 0, collarMM: 0 });
  expect(bare.density.every(x => x === 0)).toBe(true);
  expect(bare.loft.every(x => x === 0)).toBe(true);
  for (const suffix of ['', ' mirrored']) {
    const weights = (label: string) => new Set(Array.from(stack.density,
      (density, t) => m.panels[m.panelOf[m.faces[3*t]!]!] === label + suffix ? Math.round(density * 1000) : -1
    ).filter(n => n >= 0));
    expect(weights('forepart')).toEqual(new Set([0, 170, 420]));
    expect(weights('collar')).toEqual(new Set([175]));
    expect(weights('back')).toEqual(new Set([0]));
  }
  expect(Math.max(...stack.loft)).toBeCloseTo(0.0013, 6);
  const noChest = canvasStack(m, layers, { ...settings, chestMM: 0 });
  expect(Math.max(...noChest.loft)).toBeCloseTo(0.0006, 6);
  expect(noChest.density.every((x, t) => layers[t] !== 2 || Math.round(1000 * x) === 170)).toBe(true);
});

it('retains the canvas mass when adjusting shell weight without adding membrane stiffness', () => {
  const pose = (density: number, canvas: number) => {
    const cloth = { density: 0.3, mu: 30, lm: 6000, threads: 2000, bend: 2e-6, creaseStiffness: 1, stitch: 20000 };
    const drape = createNewtonDrape({
      rest: Float64Array.of(0, 0, 0.1, 0, 0, 0.1),
      start: Float32Array.of(0, 0, 0, 0.105, 0, 0, 0, 0.1, 0),
      faces: Uint32Array.of(0, 1, 2), panelOf: new Uint16Array(3),
      settle: true, interliningDensity: Float32Array.of(canvas),
      stitches: [], pins: [], creaseEdges: [], distance: () => 1,
    }, cloth, { sew: 0, release: 0 }, 0.01);
    try {
      drape.adjustCloth({ ...cloth, density });
      drape.step();
      return drape.snapshot();
    } finally { drape.destroy(); }
  };
  const backed = pose(0.25, 0.25);
  expect(backed).toEqual(pose(0.5, 0));
  expect(backed).not.toEqual(pose(0.25, 0));
});

it('curves both padded collar falls inward without pressing the stand or changing the roll line', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds);
  const { paddedShape, faced, collarLayer, rollAngle } = jacketLayers(m, true);
  const bare = jacketLayers(m, true, false, false);
  let halves = 0;
  for (const { on, side } of foldSides(m)) {
    const panel = m.panelOf[on[0]!]!;
    if (!m.panels[panel]!.includes('collar')) continue;
    halves++;
    expect(side.every(v => paddedShape![3*v + 2]! < 0 && bare.paddedShape![3*v + 2] === 0)).toBe(true);
    expect(on.every(v => Math.abs(paddedShape![3*v + 2]!) < 1e-6 && !rollAngle![v])).toBe(true);
    expect(m.panelOf.every((p, v) => p !== panel || collarLayer![v]! >= 0 || !faced![v])).toBe(true);
  }
  expect(halves).toBe(2);
});
