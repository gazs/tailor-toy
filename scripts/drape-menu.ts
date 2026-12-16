// Regenerate with node_modules/.bin/vite-node scripts/drape-menu.ts
import { writeFileSync } from 'node:fs';
import { DRAFT_MODULES } from '../src/draft/modules';
import { DRAPE_KEYS, drapeDraft } from '../src/drape/garments';

// Preserve the Drafts page order without loading the whole editor registry in Drape.
const keys = new Set(DRAPE_KEYS.map(drapeDraft));
const menu = DRAFT_MODULES.filter(m => keys.has(m.key)).map(m => [m.key, { name: m.name, book: m.source.bookTitle }]);
writeFileSync('src/drape/menu.generated.json', JSON.stringify(Object.fromEntries(menu), null, 2) + '\n');
