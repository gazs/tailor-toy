import { expect, it } from 'vitest';
import { CPG_JACKETS } from '../../src/draft/cpg/jackets';
import { dist } from '../../src/geom/vec';

it.each([13, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28, 29, 30, 31, 60])(
  'keeps Diagram %i on its neck guides',
  (n) => {
    const mod = CPG_JACKETS.find((m) => m.source.at.startsWith('Diagram ' + n + ','))!;
    const m = mod.exampleMeasures;
    const p = Object.fromEntries(mod.points(m).map(({ id, at }) => [id, at]));
    const guide = mod.points(m).find((pt) => pt.reading === 'Forward on the neck line to locate the gorge.')!;
    const notch = p[Number(guide.id) + 1]!;
    const extra = [17, 19, 20, 29, 30].includes(n) ? 0.5 : n === 28 ? 0.25 : 0;
    expect(dist(guide.at, notch)).toBeCloseTo((m.chest / 3 + 6) / 6 + extra, 7);
    const front = mod.draft(m).pieces.find((piece) => piece.label === 'forepart')!.path;
    const neck = front.segments[0]!;
    if (neck.kind !== 'cubic') throw Error('Expected front neck curve');
    const peakNotch: Record<number, number> = { 16: 40, 17: 47, 18: 45, 20: 43, 28: 50, 29: 57, 30: 55, 31: 57 };
    const id = peakNotch[n];
    const end = id ? p[id]! : notch;
    if (id) expect(dist(end, notch)).toBeCloseTo(0.75);
    expect(neck.to).toEqual({ x: end.x, y: -end.y });
    expect(neck.c1.y).toBeGreaterThan(front.start.y);
    if (n === 25) {
      const [, rise, chest] = front.segments;
      if (rise?.kind !== 'cubic' || chest?.kind !== 'cubic') throw Error('Expected curved stand');
      expect(neck.c2.y).toBe(neck.to.y);
      expect(rise.c1.y).toBe(neck.to.y);
      expect(rise.to.y).toBeLessThan(neck.to.y);
      expect(chest.c1.x).toBeGreaterThan(rise.to.x);
      expect(chest.c2.x).toBe(chest.to.x);
    } else expect(neck.c2.y).toBeLessThan(neck.to.y);
    if (n === 21 || n === 25) expect(dist(neck.to, front.segments[1]!.to)).toBeCloseTo(n === 21 ? 2.5 : 2);
  },
);
