/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
// @ts-expect-error - plain .mjs, because it is node-side and the repo carries no
// @types/node; `scripts/smoke.mjs` set that precedent. Its own header says why the
// picker needs a server at all.
import { platePicker } from './scripts/platePicker.mjs';
// @ts-expect-error - the same, for the one-off endpoints (save a document, ask for one in words).
import { oneOff } from './scripts/oneOff.mjs';

// @ts-expect-error - Node-side static page generation.
import { diary } from './scripts/diary.mjs';

export default defineConfig({
  // Dev only (`apply: 'serve'`), so `vite build` is index.html and the editor
  // alone. The picker is a checking instrument for whoever is reading a
  // plate, not something that ships.
  plugins: [diary(), platePicker(), oneOff(), {
    name: 'drape-isolation',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req as { url?: string }).url?.split('?')[0];
        if (path === '/drape.html' || path === '/src/drape/newtonWorker.ts' || path === '/src/drape/crownWorker.ts' || path === '/src/drape/factorWorker.ts') {
          res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
          res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
        }
        next();
      });
    },
  }],
  test: {
    environment: 'node',
    // Agent worktrees live under `.claude/worktrees/` and carry a full copy of the
    // suite. Without this, `npm test` runs every test twice — once here and once in
    // each worktree — and reports a doubled count that looks like nothing is wrong.
    exclude: ['**/node_modules/**', '**/dist/**', '.claude/**'],
  },
});
