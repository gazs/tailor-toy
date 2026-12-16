import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { transferWaistcoatPose } from '../../src/drape/waistcoatRemesh';
import { waistcoatDrawing } from '../../src/drape/waistcoatDrawing';
import { waistcoatFit } from '../../src/drape/waistcoatFit';
import { fittedWaistcoat, originalFit, toggleOriginalDart } from '../../src/draft/muller/waistcoatAlteration';
import { addedDart, addDartToPlan, dartProblem, waistcoatPlan } from '../../src/draft/muller/waistcoatInsert';
import { dist } from '../../src/geom/vec';

const g = drapeGarment('muller-basic-waistcoat');
const block = g.waistcoatBlock!;
const left = { side: 0, fraction: .5, tip: { x: 37, y: 36 }, intake: 12 } as const;
const right = { ...left, side: 1, tip: { x: 48, y: 36 } } as const;

it('rejects a tip outside the cloth, crossing the existing dart, or touching a button', () => {
  for (const tip of [{ x: 12, y: 30 }, { x: 49, y: 41 }, block.middle]) {
    expect(dartProblem(block, { ...left, tip })).toBeTruthy();
  }
  expect(dartProblem(block, { ...left, fraction: .01 })).toBeTruthy();
  expect(dartProblem(block, { ...right, intake: 0 })).toBeTruthy();
});

it.each([left, right])('cuts the same notch into the SVG outline and both sewing plans on side $side', extra => {
  const { a, tip, b } = addedDart(block, extra);
  const fit = { ...originalFit, extra };
  expect(dist(a, tip)).toBeCloseTo(dist(b, tip), 9);
  expect(dist(a, b) * 10).toBeCloseTo(extra.intake, 9);
  const outline = fittedWaistcoat(block, fit).front;
  const i = outline.segments.findIndex(s => s.to === tip);
  expect(outline.segments[i - 1]!.to).toEqual(a);
  expect(outline.segments[i + 1]!.to).toEqual(b);
  expect(waistcoatDrawing(block, fit, false)).toContain('Additional hem dart');
  const plan = addDartToPlan(g.plan, block, extra);
  for (const label of ['front', 'front mirrored']) {
    const panel = plan.panels.find(p => p.label === label)!;
    const darts = plan.seams.filter(s => s.a === label && s.join === 'dart');
    expect(darts).toHaveLength(2);
    const copy = (p: typeof tip) => ({ x: label === 'front' ? p.x : -p.x, y: p.y });
    const [l, r] = darts[1]!.pairs[0]!;
    expect(panel.points[l]).toEqual(copy(a));
    expect(panel.points[r]).toEqual(copy(b));
    expect(panel.points[panel.darts[1]!.apex!]).toEqual(copy(tip));
    expect(g.plan.panels.find(p => p.label === label)!.darts).toHaveLength(1);
  }
  for (const [index, old] of g.plan.seams.entries()) {
    const seam = plan.seams[index]!;
    for (const side of [0, 1] as const) {
      const name = side === 0 ? old.a : old.b;
      const before = g.plan.panels.find(p => p.label === name)!;
      const after = plan.panels.find(p => p.label === name)!;
      expect(seam.pairs.map(p => after.points[p[side]])).toEqual(old.pairs.map(p => before.points[p[side]]));
    }
  }
});

it.each([.375, .5, .75, 'comparison'] as const)('sews both mirrored cuts and keeps positive faces at %s', spacing => {
  for (const spec of [left, right]) for (const intake of [6, 20]) {
    const extra = { ...spec, intake };
    const mesh = buildMesh(addDartToPlan(g.plan, block, extra), {}, spacing);
    expect(Object.values(mesh.missing).every(n => n === 0)).toBe(true);
    const added = mesh.seams.filter(s => s.join === 'dart' && s.a.startsWith('front')).slice(2);
    expect(added).toHaveLength(2);
    const fitting = waistcoatFit(mesh, block);
    for (const dart of [-45, 0, 45]) {
      const { rest, faces } = fitting.cut({ ...originalFit, extra, ease: 15, wedge: 12, dart });
      let min = Infinity;
      for (let i = 0; i < faces.length; i += 3) {
        const a = 2 * faces[i]!, b = 2 * faces[i+1]!, c = 2 * faces[i+2]!;
        min = Math.min(min, (rest[b]! - rest[a]!) * (rest[c+1]! - rest[a+1]!)
          - (rest[c]! - rest[a]!) * (rest[b+1]! - rest[a+1]!));
      }
      expect(min, JSON.stringify({ extra, dart })).toBeGreaterThan(0);
    }
  }
});

it('transfers a sewn pose by material position and keeps panels separate', () => {
  const old = buildMesh(g.plan, {}, .5);
  const next = buildMesh(addDartToPlan(g.plan, block, left), {}, .5);
  const pose = Float32Array.from({ length: 3 * old.panelOf.length }, (_, i) => {
    const v = Math.floor(i / 3);
    return i % 3 === 2 ? old.panelOf[v]! : old.rest[2*v + i%3]!;
  });
  const mapped = transferWaistcoatPose(old, next, pose);
  expect(mapped.length).toBe(3 * next.panelOf.length);
  for (let v = 0; v < next.panelOf.length; v++) expect(mapped[3*v+2]).toBe(next.panelOf[v]);
  for (const dart of next.seams.filter(s => s.join === 'dart').slice(-2)) {
    for (const v of dart.pairs[2]!) {
      expect(mapped[3*v]).toBeCloseTo(next.rest[2*v]!, 4);
      expect(mapped[3*v+1]).toBeCloseTo(next.rest[2*v+1]!, 4);
    }
  }
});

it('releases the original dart independently of the other fitting controls', () => {
  const fit = { ...originalFit, dart: 35, wedge: 10, height: 110, balance: -7, ease: 9, extra: left };
  const released = toggleOriginalDart(fit);
  expect(released).toMatchObject({ dart: 0, wedge: 0, balance: -7, ease: 9, extra: left });
  expect(toggleOriginalDart(released)).toEqual(fit);
  expect(toggleOriginalDart({ ...released, ease: 3 })).toEqual({ ...fit, ease: 3 });
  expect(waistcoatDrawing(block, released, true)).not.toContain('data-cut');
  expect(waistcoatDrawing(block, released, false)).toContain('Original front dart released');
});

it.each([undefined, left, right])('fills the original opening and keeps the other seams with %j', extra => {
  const fit = toggleOriginalDart({ ...originalFit, ...(extra && { extra }) });
  const plan = waistcoatPlan(g.plan, block, fit);
  const { front } = fittedWaistcoat(block, fit);
  expect(front.segments.some(s => dist(s.to, block.tip) < 1e-6)).toBe(false);
  if (extra) expect(front.segments.some(s => s.to === extra.tip)).toBe(true);
  expect(plan.ties).toBe(g.plan.ties);
  for (const label of ['front', 'front mirrored']) {
    const panel = plan.panels.find(p => p.label === label)!;
    const seams = plan.seams.filter(s => s.join === 'dart' && s.a === label);
    expect(seams).toHaveLength(extra ? 1 : 0);
    expect(panel.darts).toHaveLength(seams.length);
    const original = g.plan.panels.find(p => p.label === label)!;
    const { from, to } = original.darts[0]!;
    expect(panel.points.some(p => dist(p, { x: label === 'front' ? block.tip.x : -block.tip.x, y: block.tip.y }) < .1)).toBe(false);
    for (const index of [from, to]) {
      expect(panel.points.some(p => dist(p, original.points[index]!) < 1e-6)).toBe(true);
    }
    if (extra) {
      const [a, b] = seams[0]!.pairs[0]!;
      expect(dist(panel.points[a]!, panel.points[b]!) * 10).toBeCloseTo(extra.intake, 8);
    }
  }
  expect(plan.seams.filter(s => s.join === 'dart' && s.a.startsWith('back'))).toEqual(
    g.plan.seams.filter(s => s.join === 'dart' && s.a.startsWith('back')));
  for (const spacing of [.375, .5, .75, 'comparison'] as const) {
    const mesh = buildMesh(plan, {}, spacing);
    expect(Object.values(mesh.missing).every(n => !n)).toBe(true);
    expect(mesh.seams.filter(s => s.join === 'dart' && s.a.startsWith('front'))).toHaveLength(extra ? 2 : 0);
    for (const seam of mesh.seams) for (const pair of seam.pairs) {
      if (pair.some(i => !Number.isInteger(i) || i < 0 || i >= mesh.panelOf.length)) throw Error('Invalid stitch');
    }
  }
});
