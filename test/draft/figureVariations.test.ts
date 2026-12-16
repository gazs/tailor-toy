import { describe, expect, it } from 'vitest';

import { alteration } from '../../src/draft/alteration';
import { getDraftModule } from '../../src/draft/modules';
import { applyToPath } from '../../src/geom/mat';
import { ring } from '../../src/geom/path';

const lounge = getDraftModule('mtoc-lounge-jacket');
const e = lounge.exampleMeasures as Record<string, number>;
const at = (neck: number) => ({ ...e, neck }) as never;
const moves = (neck: number) => Object.fromEntries(alteration(lounge.points(at(0)), lounge.points(at(neck)), 1e-9).moved.map((m) => [m.id, m]));
/** The top of each piece, world y down. */
const tops = (neck: number) => lounge.draft(at(neck)).pieces.map((p) => Math.min(...ring(applyToPath(p.transform, p.path)).map((q) => q.y)));

describe('MTOC Ch. XIV, Section A on the lounge', () => {
  it('leaves the block as drafted at nought', () => {
    expect(alteration(lounge.points(e as never), lounge.points(at(0)), 1e-9).moved).toEqual([]);
  });

  it.each([0.5, -0.5])('drafts the neck points %sin higher, and what is drafted off them follows', (neck) => {
    const m = moves(neck);
    // The nape, the back neck point, the front neck point and the front curve to the lapel's end.
    for (const id of ['0', '8', '24', 'N', 'LN', 'NP', 'LP']) {
      expect(m[id]?.dx ?? 0).toBeCloseTo(0, 9);
      expect(m[id]?.dy).toBeCloseTo(neck, 9);
    }
    // The top line, the chest line and the front of the scye stay where the block puts them.
    for (const id of ['7', '25', '27', '1', '22', '23']) expect(m[id]).toBeUndefined();
  });

  it.each([0.5, -0.5])('keeps both shoulders their length at %sin, the ends in for a long neck and out for a short', (neck) => {
    const d = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
    const p = (n: number) => Object.fromEntries(lounge.points(at(n)).map((q) => [q.id, q.at]));
    const [b, x] = [p(0), p(neck)];
    expect(d(x['8']!, x['16']!)).toBeCloseTo(d(b['8']!, b['16']!), 9);
    expect(d(x['24']!, x['26']!)).toBeCloseTo(d(b['24']!, b['26']!), 9);
    // In is toward the centre back on the back (−x) and toward the neck on the forepart (+x).
    expect(Math.sign(x['16']!.x - b['16']!.x)).toBe(-Math.sign(neck));
    expect(Math.sign(x['26']!.x - b['26']!.x)).toBe(Math.sign(neck));
  });

  it('drafts across the range Thickett would use and beyond', () => {
    for (let k = -8; k <= 8; k++) expect(() => lounge.draft(at(k / 8))).not.toThrow();
  });

  it('raises the top of both pieces by the amount: the nape on the back, the neck point on the forepart', () => {
    tops(0.5).forEach((top, i) => expect(tops(0)[i]! - top).toBeCloseTo(0.5, 6));
  });
});

describe('MTOC Ch. XIV, Section C on the lounge: the erect figure', () => {
  const erect = (a: number) => ({ ...e, erect: a }) as never;
  const moved = (a: number) => Object.fromEntries(alteration(lounge.points(e as never), lounge.points(erect(a)), 1e-9).moved.map((m) => [m.id, m]));
  const folds = (a: number) => lounge.draft(erect(a)).annotations.filter((x) => x.kind === 'guide' && x.role === 'fold').length;

  it('shortens the back right across and raises the front shoulder by the amount', () => {
    const m = moved(0.5);
    for (const id of ['0', '8', '16']) {
      expect(m[id]!.dx).toBeCloseTo(0, 9);
      expect(m[id]!.dy).toBeCloseTo(-0.5, 9);
    }
    expect(m['26']!.dx).toBeCloseTo(0, 9);
    expect(m['26']!.dy).toBeCloseTo(0.5, 9);
    // 25 is the block's; 24 is raised, then taken back toward 14.
    expect(m['25']).toBeUndefined();
    expect(m['24']!.dy).toBeGreaterThan(0);
  });

  it('narrows the back scye at 13 and widens the across chest at 27 by the guessed multiples', () => {
    const m = moved(0.5);
    expect(m['13']!.dx).toBeCloseTo(-0.25, 9);
    expect(m['27']!.dx).toBeCloseTo(-0.25, 9);
  });

  it('opens the chest dart at LN into a vee, on its own line and point, only when there is an amount', () => {
    expect(folds(0.5) - folds(0)).toBe(1);
    const lines = (a: number) => lounge.draft(erect(a)).annotations.filter((x) => x.kind === 'guide' && x.role === 'fold');
    const tipOfBlock = lines(0).map((x) => (x.kind === 'guide' ? x.b : null));
    const vee = lines(0.5).filter((x) => x.kind === 'guide' && !lines(0).some((y) => JSON.stringify(y) === JSON.stringify(x)));
    // Both sides of the vee end on one point, and nothing new sits anywhere but the vee.
    const ends = vee.map((x) => (x.kind === 'guide' ? x.b : null));
    expect(ends).toHaveLength(2);
    expect(ends[0]!.x).toBeCloseTo(ends[1]!.x, 9);
    expect(ends[0]!.y).toBeCloseTo(ends[1]!.y, 9);
    expect(tipOfBlock.length).toBeGreaterThan(0);
  });

  it('drafts across the range, with the neck measure too', () => {
    for (let k = 0; k <= 8; k++) for (const neck of [-0.5, 0, 0.5]) expect(() => lounge.draft({ ...e, erect: k / 8, neck } as never)).not.toThrow();
  });
});

describe('MTOC Ch. XIV, Sections B and D on the lounge', () => {
  const moved = (k: 'stoop' | 'stocky', a: number) =>
    Object.fromEntries(alteration(lounge.points(e as never), lounge.points({ ...e, [k]: a } as never), 1e-9).moved.map((m) => [m.id, m]));

  it('stooping: raises the back and brings its top in half of it; drops the front neck point and carries it forward', () => {
    const m = moved('stoop', 0.5);
    for (const id of ['0', '8']) {
      expect(m[id]!.dx).toBeCloseTo(0.25, 9);
      expect(m[id]!.dy).toBeCloseTo(0.5, 9);
    }
    expect(m['16']!.dy).toBeCloseTo(0.5, 9);
    expect(m['24']!.dx).toBeCloseTo(0.5, 9);
    expect(m['24']!.dy).toBeCloseTo(-0.5, 9);
    expect(m['25']).toBeUndefined();
  });

  it('short stocky: advances the front scye by the amount from the shoulder seam and lowers the back neck', () => {
    const m = moved('stocky', 0.5);
    for (const id of ['26', '27']) {
      expect(m[id]!.dx).toBeCloseTo(0.5, 9);
      expect(m[id]!.dy).toBeCloseTo(0, 9);
    }
    expect(m['8']!.dy).toBeLessThan(0);
    expect(m['24']).toBeUndefined();
  });

  it('drafts every combination of the four', () => {
    for (const stoop of [0, 0.5, 1]) for (const stocky of [0, 0.5, 1]) for (const erect of [0, 0.5]) for (const neck of [-0.5, 0.5]) {
      expect(() => lounge.draft({ ...e, stoop, stocky, erect, neck } as never)).not.toThrow();
    }
  });
});
