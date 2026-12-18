import { expect, it } from 'vitest';
import { formForHim } from '../../src/drape/body';
import { sampleForm } from '../../src/drape/formGeometry';
import { garmentMesh } from '../../src/drape/garmentCache';
import { drapeForm, drapeGarment, DRAPE_KEYS } from '../../src/drape/garments';
import { surfaces } from '../../src/drape/male/surfaces.generated';
import { buildMesh } from '../../src/drape/mesh';
import { precomputedForm, preloadForm } from '../../src/drape/precomputedForm';

it('covers the draft list and shares repeated forms', () => {
  expect(Object.keys(surfaces).sort()).toEqual(['outfit', ...DRAPE_KEYS].sort());
  expect(surfaces['muller-dart-trousers']).toBe(surfaces['muller-no-dart-trousers']);
});

it.each(['outfit', 'muller-dart-trousers', 'mtoc-lounge-jacket', 'mtoc2-sb-panel-jacket', 'cpg-corpulent-trousers'])('matches the live surface for %s', async key => {
  await preloadForm(key);
  const cached = precomputedForm(key)!;
  const live = sampleForm(key === 'outfit' ? formForHim() : drapeForm(key));
  expect(cached.positions.length).toBe(live.positions.length);
  expect(cached.faces.length).toBe(live.faces.length);
  expect(cached.positions.every((v, i) => v === live.positions[i])).toBe(true);
  expect(cached.faces.every((v, i) => v === live.faces[i])).toBe(true);
});

it('reuses a cut while respecting pleats, pressing and spacing', () => {
  const key = 'cpg-pleated-trousers';
  const draft = drapeGarment(key);
  const first = garmentMesh(draft, true, 0.75);
  expect(first.cached).toBe(false);
  const again = garmentMesh(drapeGarment(key), true, 0.75);
  expect(again.cached).toBe(true);
  expect(again.mesh).toBe(first.mesh);
  expect(again.mesh).toEqual(buildMesh(draft.plan, draft.creases, 0.75, draft.folds, draft.pleatFolds, draft.fine));
  expect(garmentMesh(draft, false, 0.75).cached).toBe(false);
  expect(garmentMesh(draft, true, 'comparison').cached).toBe(false);
  expect(garmentMesh(drapeGarment(key, undefined, 'reverse'), true, 0.75).cached).toBe(false);
}, 15000);
