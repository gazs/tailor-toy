import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { canvasLayers, canvasView, shoulderPads, sleeveContact } from '../../src/drape/interlining';

it('keeps both tapered wings clear of the underarm and against the bare shoulder', () => {
  const { form } = drapeGarment('mtoc-lounge-jacket');
  const bare = form.unpadded!;
  expect(shoulderPads(bare)).toBeUndefined();
  const pads = shoulderPads(form)!;
  expect(shoulderPads(form)).toBe(pads);
  const peak = [0, 0];
  let error = 0,
    bottom = Infinity;
  for (let i = 0; i < pads.positions.length; i += 6) {
    const p = { x: pads.positions[i]!, y: pads.positions[i + 1]!, z: pads.positions[i + 2]! };
    const q = { x: pads.positions[i + 3]!, y: pads.positions[i + 4]!, z: pads.positions[i + 5]! };
    const side = Number(p.x > 0);
    peak[side] = Math.max(peak[side]!, bare.distance(p));
    error = Math.max(error, Math.abs(bare.distance(q)), Math.abs(form.distance(p)));
    bottom = Math.min(bottom, p.y);
  }
  for (const loft of peak) expect(loft).toBeCloseTo(0.25, 1);
  expect(error).toBeLessThan(0.01);
  expect(bottom).toBeGreaterThan(form.levels.armpit.y + 3);
  expect(bottom).toBeLessThan(form.levels.nape.y - 4);
}, 15000);

it.each(['mtoc-lounge-jacket', 'muller-two-button-jacket-sleeved'])(
  'clips both canvas layers and follows the cloth in %s',
  (key) => {
    const g = drapeGarment(key);
    const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
    expect(new Set(canvasLayers(g, m))).toEqual(new Set([0, 1, 2]));
    const view = canvasView(m, g);
    const P = new Float32Array(3 * m.panelOf.length);
    const a = view(P);
    expect(a.faces.length).toBeGreaterThan(0);
    expect(view(P)).toBe(a);
    const b = view(P.map(() => 0.0254));
    expect(b.faces).toBe(a.faces);
    expect(b.positions.every((v) => Math.abs(v - 1) < 1e-5)).toBe(true);
  },
  15000,
);

it('ends both lounge canvas layers at the underarm dart on both halves', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const m = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const layers = canvasLayers(g, m);
  const flat = new Float32Array(m.panelOf.length * 3);
  for (let v = 0; v < m.panelOf.length; v++) {
    flat[3 * v] = m.rest[2 * v]! * 0.0254;
    flat[3 * v + 1] = m.rest[2 * v + 1]! * 0.0254;
  }
  // Point 20 on the worked lounge is 10½ inches from the origin.
  const { positions } = canvasView(m, g)(flat);
  const edges = [Infinity, Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i]!, side = Number(x > 0);
    edges[side] = Math.min(edges[side]!, Math.abs(x));
  }
  for (const x of edges) expect(x).toBeCloseTo(10.5, 4);
  const checks = [0, 0];
  for (const [t, layer] of layers.entries()) {
    const ids = m.faces.subarray(t * 3, t * 3 + 3);
    const label = m.panels[m.panelOf[ids[0]!]!]!;
    if (!label.startsWith('forepart')) continue;
    const x = ids.reduce((sum, v) => sum + Math.abs(m.rest[2 * v]!), 0) / 3;
    if (x >= 10.5) continue;
    const side = Number(label === 'forepart'); checks[side] = checks[side]! + 1;
    expect(layer).toBe(0);
  }
  for (const count of checks) expect(count).toBeGreaterThan(0);
});


it('includes both top sleeves in the extra form-contact sampling', () => {
  const g = drapeGarment('mtoc-lounge-jacket');
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  const seeds = new Set(sleeveContact(mesh));
  for (let v = 0; v < mesh.panelOf.length; v++) {
    const name = mesh.panels[mesh.panelOf[v]!]!;
    expect(seeds.has(v)).toBe(name === 'topsleeve' || name === 'topsleeve mirrored');
  }
});
