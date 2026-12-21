import { expect, it } from 'vitest';
import { drapeGarment, formSettings } from '../../src/drape/garments';
import { surfaces } from '../../src/drape/male/surfaces.generated';

it('hangs Diagram 24 on the women’s form and closes both folds, sides and four darts', () => {
  const key = 'mtoc2-basic-skirt';
  expect(formSettings(key)).toBe('women');
  expect(surfaces[key]).toBe(surfaces['mtoc2-sb-panel-jacket']);
  const { plan, family } = drapeGarment(key);
  expect(family).toBe('skirt');
  expect(plan.panels).toHaveLength(4);
  expect(plan.seams.filter(s => s.join === 'centreFold')).toHaveLength(2);
  expect(plan.seams.filter(s => s.join === 'sideSeam')).toHaveLength(2);
  expect(plan.seams.filter(s => s.join === 'dart' && s.a.startsWith('back'))).toHaveLength(4);
  for (const seam of plan.seams) expect(seam.pairs.length).toBeGreaterThan(1);
});
