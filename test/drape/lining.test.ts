import { expect, it } from 'vitest';
import { feltUndercollar, liningBack } from '../../src/drape/fabrics';
import { drapeGarment } from '../../src/drape/garments';

it.each(['mtoc-single-breasted-waistcoat', 'muller-basic-waistcoat', 'muller-basic-waistcoat-cropped'])(
  'uses lining only on both back halves of %s', key => {
    const { plan } = drapeGarment(key);
    expect(plan.panels.map(p => p.label).filter(label => liningBack(key, label)).sort())
      .toEqual(['back', 'back mirrored']);
  },
);

it('keeps jacket backs in the main cloth', () => {
  expect(liningBack('mtoc-lounge-jacket', 'back')).toBe(false);
});

it('keeps both sides of the patrol stand in self cloth', () => {
  for (const panel of ['collar', 'collar mirrored']) {
    expect(feltUndercollar('mtoc2-no1-dress-jacket', panel)).toBe(false);
    expect(feltUndercollar('cpg-army-no1-jacket', panel)).toBe(false);
    expect(feltUndercollar('cpg-patrol-jacket', panel)).toBe(false);
    expect(feltUndercollar('cpg-clerical-frock-coat', panel)).toBe(false);
    expect(feltUndercollar('mtoc-lounge-jacket', panel)).toBe(true);
  }
});
