import { describe, expect, it } from 'vitest';
import { SIZE_CHARTS, suggestFromChart } from '../../src/draft/sizeCharts';

const chart = (key: string) => SIZE_CHARTS.find((c) => c.key === key)!;
const TROUSER_FIELDS = ['waist', 'seat', 'sideseam', 'leg', 'knee', 'bottom'];
const MULLER_FIELDS = ['waistband', 'hip', 'hem', 'sideLength', 'inseam'];

describe('suggestFromChart', () => {
  it('reads an exact column: MTOC at a 32 waist is the 36-chest column', () => {
    const s = suggestFromChart(chart('mtoc'), 'waist', 32, 'in', TROUSER_FIELDS)!;
    expect(s.values['seat']).toBe(38);
    expect(s.values['sideseam']).toBe(43);
    expect(s.values['leg']).toBe(31);
  });

  it('anchoring by chest lands on the same column as anchoring by that column\'s waist', () => {
    const byChest = suggestFromChart(chart('cpg'), 'chest', 36, 'in', TROUSER_FIELDS)!;
    const byWaist = suggestFromChart(chart('cpg'), 'waist', 32.5, 'in', TROUSER_FIELDS)!;
    expect(byWaist.values['seat']).toBe(byChest.values['seat']);
    expect(byWaist.values['sideseam']).toBe(byChest.values['sideseam']);
  });

  it('interpolates between columns, as proportionAt does', () => {
    const s = suggestFromChart(chart('mtoc'), 'chest', 37, 'in', TROUSER_FIELDS)!;
    expect(s.values['seat']).toBe(39);
  });

  it('clamps beyond the tabulated ends', () => {
    const s = suggestFromChart(chart('mtoc'), 'waist', 20, 'in', TROUSER_FIELDS)!;
    expect(s.values['seat']).toBe(33);
  });

  it('knee and bottom come as seat-ratio guesses, and say so', () => {
    const s = suggestFromChart(chart('mtoc'), 'waist', 32, 'in', TROUSER_FIELDS)!;
    // 0.605 and 0.5 of the 38 seat, rounded to eighths.
    expect(s.values['knee']).toBe(23);
    expect(s.values['bottom']).toBe(19);
    expect(s.guessed).toEqual(['knee', 'bottom']);
  });

  it('serves a Müller draft from its own chart, in centimeters', () => {
    const s = suggestFromChart(chart('muller'), 'hip', 102, 'cm', MULLER_FIELDS)!;
    expect(s.values['waistband']).toBe(88);
    expect(s.values['hem']).toBe(45);
    expect(s.values['inseam']).toBe(81);
    expect(s.guessed).toEqual([]);
  });

  it('converts across systems: an English waist against Müller\'s Wbg column', () => {
    // 32in = 81.28 cm, between Wbg 80 and 84 -> t = 0.32 into that segment;
    // Hg there is 94 + 0.32*4 = 95.28 cm = 37.51in -> 37 1/2 to the eighth.
    const s = suggestFromChart(chart('muller'), 'waist', 32, 'in', TROUSER_FIELDS)!;
    expect(s.values['seat']).toBe(37.5);
  });

  it('refuses a field with no mapping instead of guessing quietly', () => {
    const s = suggestFromChart(chart('mtoc'), 'waist', 32, 'in', ['waist', 'seat', 'small'])!;
    expect(s.values['small']).toBeUndefined();
    const none = suggestFromChart(chart('mtoc'), 'opening', 10, 'in', ['opening', 'chest']);
    expect(none).toBeNull();
  });
});
