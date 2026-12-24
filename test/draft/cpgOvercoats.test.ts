import type { DraftModule } from '../../src/draft/registry';
import { it, expect } from 'vitest';
import { sleeve } from '../../src/draft/cpg/overcoats/sleeves';
import { CPG_OVERCOATS, sleeveExample } from '../../src/draft/cpg/overcoats';
import { ring, signedArea } from '../../src/geom/path';
import { segmentIntersect } from '../../src/geom/intersect';
import type { Point } from '../../src/geom/types';
import { dist } from '../../src/geom/vec';
import { body, example } from '../../src/draft/cpg/overcoats/body';

function checkOutline(raw: readonly Point[]) {
  const ps = raw.filter((q, i) => i === 0 || dist(q, raw[i - 1]!) > 1e-8);
  if (dist(ps[0]!, ps.at(-1)!) < 1e-8) ps.pop();
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 2; j < ps.length; j++) {
      if (i === 0 && j === ps.length - 1) continue;
      const a = ps[i]!,
        b = ps[i + 1]!,
        c = ps[j]!,
        d = ps[(j + 1) % ps.length]!;
      const x = segmentIntersect(a, b, c, d);
      if (x && [a, b, c, d].every((q) => dist(x, q) > 1e-6)) throw Error(JSON.stringify({ x, a, b, c, d }));
    }
  }
}

function verify<M extends { chest: number }>(mod: DraftModule<M>) {
  it(mod.name, () => {
    for (const chest of [mod.exampleMeasures.chest, 30, 34, 38, 44, 50]) {
      const m = {
        ...mod.exampleMeasures,
        chest,
        waist: chest + (mod.key.includes('corpulent') ? 2 : -3),
        seat: chest + 2,
      };
      const errors = mod.validate(m);
      expect(errors).toEqual([]);
      const points = mod.points(m);
      expect(new Set(points.map((q) => q.id)).size).toBe(points.length);
      const { pieces, annotations } = mod.draft(m);
      expect(annotations.length).toBeGreaterThanOrEqual(points.length);
      for (const piece of pieces) {
        expect(signedArea(piece.path)).toBeGreaterThan(0);
        expect(piece.path.start).toEqual(piece.path.segments.at(-1)!.to);
        try {
          checkOutline(ring(piece.path));
        } catch (e) {
          throw Error(chest + ' ' + piece.label + ' ' + String(e));
        }
      }
    }
  });
}
for (const mod of CPG_OVERCOATS) {
  if ('forearm' in mod.exampleMeasures)
    verify(mod as DraftModule<import('../../src/draft/cpg/overcoats/sleeves').SleeveMeasures>);
  else verify(mod as DraftModule<import('../../src/draft/cpg/overcoats/body').Measures>);
}

it('preserves the fitted Chesterfield half waist and back shoulder ease', () => {
  const { d, tip, shoulder } = body(33, example(33));
  const get = (id: number) => d.points.find((q) => q.id === String(id))!.at;
  expect(dist(get(5), get(34))).toBe(21);
  expect(dist(get(11), shoulder) - dist(get(21), tip)).toBeCloseTo(0.375, 1);
});

it.each([
  [33, 21, 49, 47, 50, 1],
  [43, 21, 43, 40, 41, 1],
  [44, 24, 46, 44, 45, 0.75],
] as const)(
  'continues the sloping gorge into the notch of Diagram %i',
  (id, origin, guide, throat, notch, length) => {
    const { d } = body(id, example(id));
    const get = (k: number) => d.points.find((q) => q.id === String(k))!.at;
    const segs = d.outline('forepart').segments;
    const i = segs.findIndex((s) => s.to === get(throat));
    expect(segs[i - 1]!.to).toEqual(get(notch));
    expect(dist(get(throat), get(notch))).toBeCloseTo(length, 7);
    if (id === 33) expect(segs[i + 1]!.to).toEqual(get(51));
    const hollow = segs[i + (id === 33 ? 2 : 1)]!;
    if (hollow.kind !== 'cubic') throw Error('Missing hollow');
    expect(hollow.to).toEqual(get(origin));
    const a = get(notch),
      b = get(guide);
    expect((hollow.c1.x - a.x) * (b.y - a.y) - (hollow.c1.y - a.y) * (b.x - a.x)).toBeCloseTo(0, 7);
  },
);

it('walks Diagram 34B through the crown guides and shares the lower hindarm and cuff rake', () => {
  const m = sleeveExample(34);
  const d = sleeve(34, m);
  const pt = (id: number | string) => d.points.find(q => q.id === String(id))!.at;
  const top = d.outline('topsleeve'), under = d.outline('undersleeve');
  expect(top.segments.slice(0, 8).map(s => s.to)).toEqual([12, 10, 17, 18, 6, 7, 8, 1].map(pt));
  expect(top.segments.at(-1)).toEqual({ kind: 'line', to: pt(3) });
  expect(under.segments[4]!.to).toEqual(pt(19));
  expect(under.segments[5]).toEqual({ kind: 'line', to: { x: pt(19).x + .25, y: pt(19).y + .25 } });
  expect(under.segments[6]!.to).toEqual({ x: pt(4).x - .25, y: pt(4).y + .25 });
  expect(under.segments[7]).toEqual({ kind: 'line', to: pt(4) });
  expect(under.segments.slice(0, 4).map(s => s.to)).toEqual([13, 15, 17, 18].map(pt));
  expect(under.segments[3]).toEqual(top.segments[3]);
  expect(pt(9).x - pt('A').x).toBeCloseTo(1);
  expect(dist(pt(10), pt(15)) + dist(pt(15), pt(17))).toBeCloseTo(dist(pt(10), pt(17)));
  expect(dist(pt(5), pt(7))).toBeCloseTo(m.scye / 12);
  expect(dist(pt('O'), pt(8))).toBeCloseTo(m.scye / 12);
  expect(d.markings.map(([a]) => a)).toEqual([pt(3), pt(4), pt(6), under.segments[4]!.to, pt(12), pt(13), pt(18)]);
});

it('uses the Diagram 33 shoulder guide and ends the underarm dart on the scye at 41', () => {
  const { d, low } = body(33, example(33));
  const get = (id: string) => d.points.find(q => q.id === id)!.at;
  expect(dist(get('26'), get('27'))).toBeCloseTo(1);
  expect(low).toEqual(get('41'));
  expect(low).toEqual({ x: get('32').x - 2, y: get('32').y });
  expect(get('P')).toEqual({ x: get('14').x - 0.625, y: get('14').y });
});

it('places Diagram 33 steps, lower vent, waist suppression and fastening rows', () => {
  const { d, vent, chest, waist, centreFront } = body(33, example(33));
  const pt = (id: number) => d.points.find(q => q.id === String(id))!.at;
  expect(vent.y).toBeCloseTo(pt(6).y - 2.5, 2);
  for (const part of ['back', 'forepart']) {
    const edges = d.outline(part).segments;
    expect(edges.some((e, i) => e.kind === 'line' && e.to.y === pt(31).y &&
      edges[i-1]?.to.y === pt(31).y && dist(e.to, edges[i-1]!.to) === 0.25)).toBe(true);
  }
  expect(pt(42).x).toBeLessThan(pt(41).x);
  expect(d.buttons.map(b => [centreFront - b.x, b.y - waist])).toEqual([[4.5, 5.75], [3.25, 0], [3.25, -5.75]]);
  expect(d.markings.some(([a,b]) => a.x === pt(14).x + 1.625 && a.y === chest + 1 && b.y === chest + 0.25)).toBe(true);
  expect(dist(pt(46), pt(47)) + dist(pt(47), pt(15))).toBeCloseTo(dist(pt(46), pt(15)));
  expect(dist(pt(51), pt(47))).toBeCloseTo(1);
  expect(dist(pt(51), pt(50))).toBeCloseTo(2);
});

it.each([32, 33, 35, 37, 40, 42, 43, 44] as const)('draws 40-ligne front buttons on Diagram %i', id => {
  const buttons = body(id, example(id)).d.annotations().filter(a => a.kind === 'button');
  expect(buttons.map(b => b.diameter)).toEqual(id === 37 ? [1, 1, 1, 1, 1] : [1, 1, 1]);
});

it.each([32, 33, 42, 43, 44] as const)('rounds Diagram %i through the Diagram 34 pitch and lowered scye', id => {
  const { d, pitch, tip, low, baseY, actualFront, actualBack, sideStep } = body(id, example(id));
  const fore = d.outline('forepart');
  const index = fore.segments.findIndex(s => s.to === tip) + 1;
  const [upper, lower, rise] = fore.segments.slice(index, index + 3);
  if (upper?.kind !== 'cubic' || lower?.kind !== 'cubic' || rise?.kind !== 'cubic') throw Error('Missing round');
  expect(upper.to).toEqual(pitch);
  expect(upper.c2.x).toBe(pitch.x);
  expect(lower.c1.x).toBe(pitch.x);
  expect(lower.to).toEqual(low);
  expect(lower.c2.y).toBe(baseY);
  expect(rise.c1.y).toBe(baseY);
  expect(rise.to).toEqual(actualFront);
  const P = d.points.find(q => q.id === 'P')!.at;
  expect(P.x).toBeCloseTo(pitch.x - 0.625);
  expect(P.y).toBeGreaterThan(baseY);
  expect(P.y).toBeLessThan(pitch.y);
  if (id === 32) expect(sideStep).toBe(0);
  else {
    expect(actualFront.x - actualBack.x).toBeCloseTo(0.5);
    expect(fore.segments[index + 3]!.to).toEqual(d.outline('back').segments[4]!.to);
  }
});

it('raises the ulster neck a quarter chest plus half an inch and extends the Guards shoulder from 25', () => {
  const m = example(42);
  const ulster = body(42, m).d.points;
  const guards = body(43, example(43)).d.points;
  const u = (id: string) => ulster.find(q => q.id === id)!.at;
  const g = (id: string) => guards.find(q => q.id === id)!.at;
  expect(u('18')).toEqual({ x: u('17').x, y: u('17').y + m.chest / 4 + 0.5 });
  expect(g('27')).toEqual({ x: g('25').x + 0.75, y: g('25').y });
});

it('advances 10 towards the forearm and carries the split through the elbow and cuff on Diagram 36', () => {
  const d = sleeve(36, sleeveExample(36));
  const pt = (id: string | number) => d.points.find(q => q.id === String(id))!.at;
  expect(pt(10)).toEqual({ x: pt(9).x + 1, y: pt(9).y });
  expect(pt(11)).toEqual({ x: pt(10).x, y: pt(10).y + 1.5 });
  for (const [a, b, c] of [[3, 12, 11], [13, 15, 14], [11, 17, 16], [15, 'A', 19], [17, 'B', 18]] as const) {
    expect(pt(b).x).toBeCloseTo((pt(a).x + pt(c).x) / 2, 8);
    expect(pt(b).y).toBeCloseTo((pt(a).y + pt(c).y) / 2, 8);
  }
  expect(dist(pt(17), pt(18))).toBeCloseTo(7.5, 8);
});

it('reflects 13 along the pivot cuff and shapes the edge through 18 and 19 on Diagram 41', () => {
  const d = sleeve(41, sleeveExample(41));
  const pt = (id: number) => d.points.find(q => q.id === String(id))!.at;
  expect(pt(13)).toEqual({ x: pt(10).x + 0.75, y: pt(10).y });
  expect(pt(16)).toEqual({ x: pt(11).x + 3.25, y: pt(10).y });
  expect(pt(17)).toEqual({ x: pt(12).x - 4.75, y: pt(10).y });
  expect(pt(18)).toEqual({ x: pt(12).x, y: pt(12).y - 0.5 });
  expect(pt(19)).toEqual({ x: pt(11).x, y: pt(11).y + 0.5 });
  const edge = d.outline('pivot sleeve').segments.map(s => s.to);
  const start = edge.indexOf(pt(17));
  expect(edge.slice(start, start + 6)).toEqual([17, 18, 10, 13, 19, 16].map(pt));
});
