import { expect, it } from 'vitest';
import { CPG_JACKETS } from '../../src/draft/cpg/jackets';
import { construct } from '../../src/draft/cpg/jackets/construction';
import { lengthTo } from '../../src/geom/arclen';
import { dist } from '../../src/geom/vec';
import { drapeGarment } from '../../src/drape/garments';

const key = 'cpg-hacking-jacket';
const m = CPG_JACKETS.find(j => j.key === key)!.exampleMeasures;
const d = construct(23, m);
const p = Object.fromEntries(d.table.map(q => [q.id, q.at]));

it('swings 26 to 27 using the remaining overshoulder from 13', () => {
  const shoulder = dist(p[10]!, p[25]!) - 0.375;
  for (const id of [26, 27]) expect(dist(p[19]!, p[id]!)).toBeCloseTo(shoulder, 7);
  expect(dist(p.A!, p.B!) + dist(p[13]!, p[27]!) + 0.5).toBeCloseTo(18.75, 7);
  expect(p[19]!.y - p[27]!.y).toBeCloseTo(2.75, 1);
  expect(p[27]!.y).toBeLessThan(p[26]!.y);
});

it('turns the quarter short of 18 and leans both darts towards the sloping flap', () => {
  const front = d.paths.forepart!.segments;
  expect(dist(front.at(-5)!.to, p[18]!)).toBeCloseTo(2.375);
  expect(front.at(-4)!.to).toEqual(p[42]);
  expect(lengthTo({ start: p[40]!, segments: [front.at(-1)!] }, p[44]!)).toBeCloseTo(1, 4);
  const [under, fish] = d.darts;
  expect(under!.tipUp).toEqual(p[36]);
  expect(under!.tipDown.x).toBeGreaterThan(under!.tipUp.x);
  expect(under!.width).toBeCloseTo(dist(p[30]!, p[15]!) / 3);
  expect(fish!.belly).toEqual(p[38]);
  expect(fish!.width).toBe(0.25);
  expect(fish!.tipDown.x).toBeLessThan(fish!.tipUp.x);
  const [a, b] = d.weltPockets!.hip[0]!;
  for (const { tipDown: q } of d.darts)
    expect(q.y - a.y - (q.x - a.x) * (b.y - a.y) / (b.x - a.x)).toBeCloseTo(0.5);
});

it('continues both seat tangents into the skirt and slopes the vent head', () => {
  const back = d.paths.back!.segments;
  for (const [seat, foot] of [[back[6]!, back[7]!], d.paths.forepart!.segments.slice(d.armEnd + 2, d.armEnd + 4)]) {
    if (seat?.kind !== 'cubic') throw Error('Expected a shaped side seam');
    const q = seat.to;
    expect(dist(seat.c2, foot!.to)).toBeCloseTo(dist(seat.c2, q) + dist(q, foot!.to), 8);
  }
  expect(back[8]!.to).toEqual(p[4]);
  expect(back[10]!.to.y - p[45]!.y).toBeCloseTo(0.375);
});

it('sews the notched collar around 44 and closes the upper of two buttons', () => {
  const { plan, buttonMarks, pockets } = drapeGarment(key);
  const seams = plan.seams.filter(s => s.a === 'collar' && s.b === 'forepart');
  expect(seams.map(s => s.join)).toEqual(['collar', 'gorge', 'gorge']);
  for (const seam of seams) expect(seam.lengthA).toBeCloseTo(seam.lengthB, 6);
  const collar = plan.panels.find(q => q.label === 'collar')!;
  const corners = collar.drafted!;
  const tip = corners.reduce((a, b) => a.cut.x > b.cut.x ? a : b);
  const notch = corners[corners.indexOf(tip) - 1]!;
  expect(tip.cut.x - notch.cut.x).toBeCloseTo(0.25);
  const edge = collar.points.slice(tip.index, corners.at(-2)!.index + 1);
  const fall = edge.slice(1).reduce((length, q, i) => length + dist(edge[i]!, q), 0);
  expect(fall).toBeCloseTo(9.47, 1);
  expect(plan.panels.find(q => q.label === 'forepart')!.darts).toHaveLength(3);
  expect(buttonMarks!.map(q => q.mirrored)).toEqual([false, true]);
  expect(pockets?.style).toBe('flap');
  expect(pockets?.breast).toHaveLength(4);
});
