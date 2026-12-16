import { expect, it } from 'vitest';
import { DRAFT_MODULES, getDraftModule } from '../../src/draft/modules';
import { DRAPE_KEYS, drapeDraft } from '../../src/drape/garments';
import menu from '../../src/drape/menu.generated.json';

it('keeps the Drape menu in sync with Drafts (regenerate with vite-node scripts/drape-menu.ts)', () => {
  const keys = new Set(DRAPE_KEYS.map(drapeDraft));
  expect(Object.keys(menu)).toEqual(DRAFT_MODULES.map(m => m.key).filter(key => keys.has(key)));
  for (const key of keys) {
    const m = getDraftModule(key);
    expect(menu[key as keyof typeof menu]).toEqual({ name: m.name, book: m.source.bookTitle });
  }
});
