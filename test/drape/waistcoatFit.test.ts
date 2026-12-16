import { expect, it } from 'vitest';
import { dartGuide, dartStations, dartTravel } from '../../src/draft/muller/waistcoatDart';
import { dist, dot, sub } from '../../src/geom/vec';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { closestOnPath } from '../../src/geom/intersect';
import { pointAt } from '../../src/geom/path';
import { waistcoatDrawing } from '../../src/drape/waistcoatDrawing';
import { fittedWaistcoat, frontAlteration, originalFit, slashGeometry, slashLimits, wedgeStation } from '../../src/draft/muller/waistcoatAlteration';
import { waistcoatFit } from '../../src/drape/waistcoatFit';

const g = drapeGarment('muller-basic-waistcoat');
const { min: lowest, max: highest } = slashLimits(g.waistcoatBlock!);
const heights = [lowest, 50, 110, 190, highest];

it.each([0.375, 0.5, 0.75, 'comparison'] as const)('keeps the waistcoat sewable on the %s mesh', spacing => {
  const mesh = buildMesh(g.plan, g.creases, spacing);
  const { rest, faces, seams } = mesh;
  const saved = rest.slice();
  const fit = waistcoatFit(mesh, g.waistcoatBlock!);
  const buttons = seams.find(s => s.join === 'fastening')!.pairs;
  const dart = seams.find(s => s.a === 'front' && s.join === 'dart')!.pairs;
  const shoulder = seams.find(s => s.b === 'front' && s.join === 'shoulderSeam')!.pairs;
  const ease = fit.cut({ ...originalFit, ease: 10 });
  const balance = fit.cut({ ...originalFit, balance: -10 });
  const wedge = fit.cut({ ...originalFit, wedge: 10 });
  expect(buttons).toHaveLength(6);
  for (const [index, [v]] of buttons.entries()) {
    const mark = g.waistcoatBlock!.buttons[index]!;
    expect(rest[2 * v]! * 2.54).toBeCloseTo(mark.x, 6);
    expect(-rest[2 * v + 1]! * 2.54).toBeCloseTo(mark.y, 6);
  }
  for (const [i, v] of buttons[3]!.entries()) {
    expect((ease.rest[2 * v]! - rest[2 * v]!) * 25.4).toBeCloseTo(i ? -10 : 10);
  }
  for (const v of buttons[0]!) {
    expect(ease.rest[2 * v]).toBe(rest[2 * v]);
    expect(balance.rest[2 * v + 1]).toBe(rest[2 * v + 1]);
  }
  for (const [, v] of shoulder) {
    expect((balance.rest[2 * v + 1]! - rest[2 * v + 1]!) * 25.4).toBeCloseTo(-10);
  }
  const [a, b] = dart[0]!;
  const width = (r: Float64Array) => Math.abs(r[2 * b]! - r[2 * a]!);
  expect(width(wedge.rest)).toBeGreaterThan(width(rest));
  for (const balance of [-15, 15]) for (const ease of [0, 15]) for (const wedge of [0, 12]) for (const height of heights) {
    for (const dart of [-dartTravel, 0, dartTravel]) {
      const cut = fit.cut({ balance, ease, wedge, height, dart });
      expect(cut.faces).toBe(faces);
      expect(cut.seams).toBe(seams);
      let min = Infinity;
      for (let f = 0; f < faces.length; f += 3) {
        const a = 2 * faces[f]!, b = 2 * faces[f + 1]!, c = 2 * faces[f + 2]!;
        const area = (p: Float64Array) => (p[b]! - p[a]!) * (p[c + 1]! - p[a + 1]!)
          - (p[c]! - p[a]!) * (p[b + 1]! - p[a + 1]!);
        min = Math.min(min, area(cut.rest) / area(rest));
      }
      expect(min, JSON.stringify({ balance, ease, wedge, height, dart })).toBeGreaterThan(0);
    }
  }
  expect(fit.cut(originalFit).rest).toEqual(saved);
  expect(mesh.rest).toEqual(saved);
});

it('fits the editable curves to the same alteration used for the cloth', () => {
  const block = g.waistcoatBlock!;
  expect(fittedWaistcoat(block, originalFit).front).toBe(block.front);
  for (const fit of [{ ...originalFit, ease: 10, wedge: 10 }, ...heights.map(height => ({ ease: 15, balance: -15, wedge: 12, height, dart: dartTravel }))]) {
    const move = frontAlteration(block, fit);
    const cut = fittedWaistcoat(block, fit);
    expect(cut.front.segments.at(-1)!.to).toEqual(cut.front.start);
    expect(cut.back).toBe(block.back);
    expect(cut.buttons).toHaveLength(6);
    let worst = 0;
    block.front.segments.forEach((_, segIndex) => {
      for (let j = 0; j <= 40; j++) {
        const target = move(pointAt(block.front, { segIndex, t: j / 40 }));
        worst = Math.max(worst, closestOnPath(cut.front, target).dist);
      }
    });
    expect(worst * 10).toBeLessThan(0.05); // millimetres
    const svg = waistcoatDrawing(block, fit, false);
    expect(svg).not.toMatch(/NaN|Infinity|stroke-dasharray/);
    expect(svg).toMatch(/width="(\d+)0mm" height="(\d+)0mm" viewBox="0 0 \1 \2"/);
    expect(svg.match(/<path /g)).toHaveLength(2);
  }
});

it.each([0.375, 0.5, 0.75, 'comparison'] as const)('keeps draft and mesh buttons and dart mouths aligned at %s', spacing => {
  const mesh = buildMesh(g.plan, g.creases, spacing);
  const block = g.waistcoatBlock!;
  const fit = { ...originalFit, ease: 10, wedge: 10, dart: -dartTravel };
  const { rest } = waistcoatFit(mesh, block).cut(fit);
  const { buttons, front } = fittedWaistcoat(block, fit);
  const mouth = mesh.seams.find(s => s.a === 'front' && s.join === 'dart')!.pairs[0]!;
  const guide = dartGuide(block, frontAlteration(block, fit));
  for (const [index, v] of mouth.entries()) {
    const point = { x: rest[2 * v]! * 2.54, y: -rest[2 * v + 1]! * 2.54 };
    expect(dist(point, index ? guide.b : guide.a)).toBeLessThan(1e-7);
    expect(closestOnPath(front, point).dist).toBeLessThan(1e-6);
  }
  for (const [a, b] of mesh.seams.find(s => s.join === 'fastening')!.pairs) {
    const x = rest[2 * a]! * 2.54, y = -rest[2 * a + 1]! * 2.54;
    expect(rest[2 * b]).toBeCloseTo(-rest[2 * a]!, 9);
    expect(rest[2 * b + 1]).toBeCloseTo(rest[2 * a + 1]!, 9);
    expect(buttons.some(p => Math.hypot(x - p.x, y - p.y) < 1e-8)).toBe(true);
  }
});

it('moves the wedge along the original V without recutting until intake is applied', () => {
  const block = g.waistcoatBlock!;
  const probe = wedgeStation(block, 74);
  const positions = [50, 74, 110].map(height => {
    const guide = { ...originalFit, height };
    expect((block.top.y - wedgeStation(block, height).y) * 10).toBeCloseTo(height, 6);
    expect(fittedWaistcoat(block, guide).front).toBe(block.front);
    const cut = { ...guide, wedge: 10 };
    expect(waistcoatDrawing(block, cut, false)).toContain(height + ' mm above first button');
    return frontAlteration(block, cut)(probe).y;
  });
  expect(positions[0]).toBeGreaterThan(positions[1]!);
  expect(positions[1]).toBeGreaterThan(positions[2]!);
});

it('measures closure as arc length around the fixed dart apex across the V', () => {
  const block = g.waistcoatBlock!;
  const { min, max } = slashLimits(block);
  expect(min).toBe(10);
  expect(max).toBe(Math.floor(10 * (block.top.y - block.opening.start.y) + 1e-8));
  const radius = (p: typeof block.tip) => Math.hypot(p.x - block.tip.x, p.y - block.tip.y);
  for (const height of [min, 74, max]) {
    const fit = { ...originalFit, height, wedge: 7.5 };
    const { origin, rotated, turn } = slashGeometry(block, fit);
    expect(radius(rotated)).toBeCloseTo(radius(origin), 9);
    expect(turn * radius(origin) * 10).toBeCloseTo(fit.wedge, 9);
    expect(frontAlteration(block, fit)(block.tip)).toEqual(block.tip);
    expect(waistcoatDrawing(block, fit, true)).toContain('data-cut="slash"');
    expect(waistcoatDrawing(block, fit, false)).not.toContain('data-cut');
  }
});

it.each([-dartTravel, -15, 25, dartTravel])('moves the mouth %i mm without changing waist intake or apex', dart => {
  const block = g.waistcoatBlock!;
  const [left, right] = dartStations(block);
  for (const fit of [originalFit, { ...originalFit, ease: 10, wedge: 10 }]) {
    const before = frontAlteration(block, fit);
    const after = frontAlteration(block, { ...fit, dart });
    const start = dartGuide(block, before);
    const delta = sub(dartGuide(block, after).centre, start.centre);
    expect(dot(delta, start.direction) * 10).toBeCloseTo(dart, 8);
    expect(Math.hypot(delta.x, delta.y) * 10).toBeCloseTo(Math.abs(dart), 8);
    for (const p of [block.tip, left.corner, right.corner, ...block.buttons]) expect(after(p)).toEqual(before(p));
    const width = (move: typeof before) => dist(move(left.waist), move(right.waist));
    expect(width(after)).toBeCloseTo(width(before), 8);
    const change = (leg: typeof left) => dist(after(leg.waist), after(leg.mouth)) - dist(before(leg.waist), before(leg.mouth));
    expect(change(left)).toBeCloseTo(change(right), 8);
    for (const leg of [left, right]) {
      expect(dist(after(leg.waist), after(block.tip))).toBeCloseTo(dist(before(leg.waist), before(block.tip)), 8);
    }
    const svg = waistcoatDrawing(block, { ...fit, dart }, false);
    expect(svg).toContain('Dart moved ' + Math.abs(dart) + ' mm');
    expect(svg).not.toContain('data-cut');
  }
});
