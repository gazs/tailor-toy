import { expect, it } from 'vitest';
import { CPG_JACKETS } from '../../src/draft/cpg/jackets';
import { construct } from '../../src/draft/cpg/jackets/construction';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { dist, lerp } from '../../src/geom/vec';

const key = 'cpg-semi-fitting-hacking-jacket';
const m = CPG_JACKETS.find(j => j.key === key)!.exampleMeasures;
const d = construct(24, m);
const p = Object.fromEntries(d.table.map(q => [q.id, q.at]));

it('rolls from 44 to the upper button level and turns the quarter short of 18', () => {
  expect(d.buttons).toHaveLength(2);
  expect(d.buttons[0]!.y).toBeCloseTo(p[15]!.y + 1.25);
  expect(d.buttons[1]!.y).toBeCloseTo(p[15]!.y - 3);
  expect(p[42]).toEqual({ x: d.buttons[0]!.x + 1.25, y: d.buttons[0]!.y });
  expect(p[44]!.x - p[20]!.x).toBeCloseTo(1);
  const front = d.paths.forepart!.segments;
  expect(dist(front.at(-5)!.to, p[18]!)).toBeCloseTo(1.5);
  expect(front.at(-4)!.to).toEqual(p[42]);
  expect(dist(p[45]!, p[41]!)).toBeCloseTo(1);
});

it('leans 39 back towards the sloping flap and carries the tall breast flap', () => {
  const [a, b] = d.weltPockets!.hip[0]!;
  expect(dist(a, b)).toBeCloseTo(6.5);
  expect(lerp(a, b, 0.5).x).toBeCloseTo(p[13]!.x);
  expect(lerp(a, b, 0.5).y).toBeCloseTo(p[13]!.y - 11.75);
  const fish = d.darts[1]!;
  expect(fish.belly).toEqual(p[39]);
  expect(fish.tipUp.x - fish.tipDown.x).toBeCloseTo(0.875);
  for (const { tipDown: q } of d.darts)
    expect(q.y - lerp(a, b, (q.x - a.x) / (b.x - a.x)).y).toBeCloseTo(0.5);
  const { pockets } = drapeGarment(key);
  expect(pockets!.style).toBe('flap');
  expect(pockets!.breast).toBeUndefined();
  const [rear, fore, bottom] = pockets!.breastFlap!;
  expect(rear!.y - fore!.y).toBeCloseTo(0.75);
  expect(fore!.y - bottom!.y).toBeCloseTo(1.75);
});

it('carries the side slit folds through 33 and 35 and flares both feet', () => {
  const back = d.paths.back!.segments.slice(6, 10);
  const front = d.paths.forepart!.segments.slice(d.armEnd + 2, d.armEnd + 6);
  for (const [run, seat, sign] of [[back, p[33]!, 1], [front, p[35]!, -1]] as const) {
    const [tack, head, bottom, foot] = run.map(s => s.to);
    expect(tack!.y - foot!.y).toBeCloseTo(6.5);
    expect(head!.x - tack!.x).toBeCloseTo(sign * 1.25);
    expect(bottom!.x - foot!.x).toBeCloseTo(sign * 1.25);
    expect((foot!.x - seat.x) * sign).toBeGreaterThan(0);
    expect(dist(tack!, seat) + dist(seat, foot!)).toBeCloseTo(dist(tack!, foot!), 8);
  }
});

it('squares the collar point to the notch and shortens the fall', () => {
  const { plan } = drapeGarment(key);
  const collar = plan.panels.find(q => q.label === 'collar')!;
  const corners = collar.drafted!;
  const notch = corners.reduce((a, b) => a.cut.x >= b.cut.x ? a : b);
  const tip = corners[corners.indexOf(notch) + 1]!;
  expect(tip.cut.x).toBeCloseTo(notch.cut.x);
  expect(notch.cut.y - tip.cut.y).toBeCloseTo(1.5);
  const edge = collar.points.slice(tip.index, corners.at(-2)!.index + 1);
  const fall = edge.slice(1).reduce((length, q, i) => length + dist(edge[i]!, q), 0);
  expect(fall).toBeCloseTo(8.92, 1);
});

it('sews the notched collar around the dart and tacks each underlap to the back', () => {
  const g = drapeGarment(key);
  const collar = g.plan.seams.filter(s => s.a === 'collar' && s.b === 'forepart');
  expect(collar.map(s => s.join)).toEqual(['collar', 'gorge', 'gorge']);
  for (const seam of collar) expect(seam.lengthA).toBeCloseTo(seam.lengthB, 6);
  expect(g.plan.panels.find(q => q.label === 'forepart')!.darts).toHaveLength(3);
  expect(g.buttonMarks!.map(q => q.mirrored)).toEqual([false, true]);
  const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
  expect(mesh.vents).toHaveLength(2);
  const tacks = mesh.seams.filter(s => s.join === 'ventTack');
  expect(tacks).toHaveLength(2);
  for (const vent of mesh.vents!)
    expect(tacks.some(s => s.pairs.some(([, v]) => v === vent.underlap[1]))).toBe(true);
  expect(new Set(mesh.faces).size).toBe(mesh.rest.length / 2);
});
