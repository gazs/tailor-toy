import { expect, it } from 'vitest';
import { invalidMeasureKeys } from '../../src/draft/measures';
import { validateBreeches } from '../../src/draft/breechesMeasures';

it('checks required keys even if absent and leaves the field order to the draft', () => {
  const m = { a: 0, b: NaN, c: Infinity, d: -1, e: 1 };
  expect(invalidMeasureKeys(m, ['missing', 'e', 'd', 'a', 'c', 'b'])).toEqual(['missing', 'd', 'a', 'c', 'b']);
});

it('reports both breeches proportions after basic validation succeeds', () => {
  const m = { waist: 40, seat: 38, leg: 30, sideseam: 30, small: 14 };
  expect(validateBreeches(m)).toEqual([expect.stringContaining('bodyrise'), expect.stringContaining('seat')]);
  expect(validateBreeches({ ...m, small: 0 })).toEqual(['small must be a positive measurement']);
});
