import type { DraftModule } from '../../src/draft/registry';
import { it, expect } from 'vitest';
import { CPG_OVERCOATS } from '../../src/draft/cpg/overcoats';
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
    const hollow = segs[i + 1]!;
    if (hollow.kind !== 'cubic') throw Error('Missing hollow');
    expect(hollow.to).toEqual(get(origin));
    const a = get(notch),
      b = get(guide);
    expect((hollow.c1.x - a.x) * (b.y - a.y) - (hollow.c1.y - a.y) * (b.x - a.x)).toBeCloseTo(0, 7);
  },
);
