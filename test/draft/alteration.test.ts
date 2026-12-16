import { describe, expect, it } from 'vitest';

import { alteration, describeMove } from '../../src/draft/alteration';
import { getDraftModule } from '../../src/draft/modules';
import { formatInches } from '../../src/units';

const lounge = getDraftModule('mtoc-lounge-jacket');
const at = (chest: number) => lounge.points({ ...lounge.exampleMeasures, chest } as never);

describe('alteration', () => {
  it('moves nothing between two drafts at the same measures', () => {
    const a = alteration(at(36), at(36), 1 / 32);
    expect(a.moved).toEqual([]);
    expect(a.still).toBe(at(36).length);
    expect([...a.added, ...a.gone]).toEqual([]);
  });

  it('takes the lounge centre line out by the inch two inches of chest add to the half chest', () => {
    // "22 from 1 is ½ chest measure plus 2¾"", and 30 and 31 are squared down from 22.
    const a = alteration(at(36), at(38), 1 / 32);
    for (const id of ['30', '31']) {
      const m = a.moved.find((x) => x.id === id)!;
      expect(m.dx).toBeCloseTo(1, 9);
      expect(m.dy).toBeCloseTo(0, 9);
    }
  });

  it('lists a point only one draft has as added or gone, never as a move', () => {
    const p = (id: string, x: number) => ({ id, book: '', reading: '', part: 'back', at: { x, y: 0 } });
    const a = alteration([p('1', 0), p('2', 0)], [p('1', 0.5), p('3', 0)], 1 / 32);
    expect(a.moved.map((m) => m.id)).toEqual(['1']);
    expect(a.added).toEqual(['3']);
    expect(a.gone).toEqual(['2']);
  });

  it('words a move the way it is marked on the pattern', () => {
    const f = (v: number) => formatInches(v);
    expect(describeMove({ id: '15', part: '', dx: -0.25, dy: 0.125 }, 1 / 32, f)).toBe(`${f(0.25)} left, ${f(0.125)} up`);
    expect(describeMove({ id: '15', part: '', dx: 0.5, dy: 0.01 }, 1 / 32, f)).toBe(`${f(0.5)} right`);
    expect(describeMove({ id: '15', part: '', dx: 0.03, dy: -0.025 }, 1 / 32, f)).toBe(`${f(0.03)} right`);
  });
});
