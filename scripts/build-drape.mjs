// npm run build:drape produces a standalone static site in dist/drape.
// Vite's SSR loader runs the same TypeScript drafting and dressing code as the viewer.
import { diary } from './diary.mjs';
import { build, createServer } from 'vite';
import { deepStrictEqual } from 'node:assert';
import { gzipSync } from 'node:zlib';
import { copyFile, readFile, writeFile } from 'node:fs/promises';

const server = await createServer({
  configFile: false, appType: 'custom',
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
});
const chunks = new Map();
let viewerData;
function viewerTable() {
  return {
    name: 'drape-viewer-data',
    enforce: 'pre',
    // Check the static imports of both entry points, including shared chunks.
    generateBundle(_, bundle) {
      const visited = new Set();
      const check = chunk => {
        if (!chunk || chunk.type !== 'chunk' || visited.has(chunk)) return;
        visited.add(chunk);
        if (chunk.moduleIds.some(id => id.endsWith('/drape/garments.ts'))) {
          this.error('Drape startup imports the live drafting engine through ' + chunk.fileName);
        }
        for (const name of chunk.imports) check(bundle[name]);
      };
      for (const chunk of Object.values(bundle)) if (chunk.isEntry) check(chunk);
    },
    load(id) {
      if (id.endsWith('/drape/viewerData.ts')) return 'export const viewerData = ' + viewerData + ';';
    },
  };
}
try {
  const load = name => server.ssrLoadModule('/src/drape/' + name + '.ts');
  const { DRAPE_KEYS, drapeGarment } = await load('garments');
  const { garmentMesh } = await load('garmentCache');
  const { formForHim } = await load('body');
  const { formFromSettings } = await load('customFigure');
  viewerData = JSON.stringify((await load('viewerData')).viewerData);
  const settings = JSON.parse(viewerData);
  const { dress, useLocalLap } = await load('dress');
  const { decodeCut } = await load('staticCut');
  const shared = formForHim();
  for (const key of DRAPE_KEYS) {
    const garment = drapeGarment(key);
    const { form, ...pattern } = garment;
    const restored = formFromSettings(settings[key].form);
    deepStrictEqual(restored.stretch, form.stretch);
    deepStrictEqual(restored.levels, form.levels);
    const { mesh } = garmentMesh(garment, true, 0.5);
    const single = dress(pattern.family, mesh, form, pattern.waist, useLocalLap(pattern));
    const cut = { pattern, mesh, single };
    if (pattern.family === 'trousers' && JSON.stringify(form.stretch) !== JSON.stringify(shared.stretch)) {
      cut.outfit = dress(pattern.family, mesh, shared, pattern.waist);
    }
    const json = JSON.stringify(cut, (_, v) => ArrayBuffer.isView(v)
      ? Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') : v);
    // The catalogue includes entire meshes. Compress each lazy chunk separately
    // and test the same decoding path used when the viewer opens that garment.
    const packed = gzipSync(json).toString('base64');
    const decoded = decodeCut(packed);
    deepStrictEqual(decoded.mesh, mesh);
    deepStrictEqual(decoded.single, single);
    deepStrictEqual(decoded.outfit, cut.outfit);
    chunks.set('cut/' + key, packed);
    console.log(key, mesh.faces.length / 3, 'triangles');
  }
} finally {
  await server.close();
}

await build({
  configFile: false,
  base: './',
  define: { __DRAPE_STANDALONE__: 'true' },
  worker: { plugins: () => [viewerTable()] },
  plugins: [diary(), viewerTable(), {
    name: 'static-drape',
    generateBundle() {
      // Static hosts supporting _headers can enable shared WASM memory.
      this.emitFile({ type: 'asset', fileName: '_headers', source:
        '/*\n  Cross-Origin-Opener-Policy: same-origin\n  Cross-Origin-Embedder-Policy: require-corp\n' +
        '/assets/*\n  Cross-Origin-Embedder-Policy: require-corp\n' });
    },
    enforce: 'pre',
    resolveId(id) { if (chunks.has(id)) return '\0' + id; },
    load(id) {
      if (id.endsWith('/drape/staticCatalogue.ts')) {
        console.log('Bundling', chunks.size, 'static garments');
        const entries = [...chunks.keys()].map(id =>
          JSON.stringify(id.slice(4)) + ': () => import(' + JSON.stringify(id) + ')');
        return 'export const catalogue = {' + entries.join(',') + '};';
      }
      if (id.startsWith('\0cut/')) return 'export default ' + JSON.stringify(chunks.get(id.slice(1))) + ';';
    },
    transform(code, id) {
      // Vite recognises worker entries when the URL is inline.
      if (id.endsWith('/drape/newton.ts') && code.includes('new Worker(url,')) {
        return code.replace("const url = new URL('./newtonWorker.ts', import.meta.url);", '')
          .replace('new Worker(url,', "new Worker(new URL('./newtonWorker.ts', import.meta.url),");
      }
    },
  }],
  build: {
    outDir: 'dist/drape',
    rollupOptions: { input: 'drape.html', output: { chunkFileNames: 'assets/chunk-[hash].js' } },
  },
});
await copyFile('dist/drape/drape.html', 'dist/drape/index.html');

// Keep diagnostics out of the normal viewer and reuse the same built bundles.
// A classic script at the end of body runs before the deferred viewer module.
const html = await readFile('dist/drape/index.html', 'utf8');
const trace = await readFile(new URL('./drape-trace.js', import.meta.url), 'utf8');
await writeFile('dist/drape/trace.html', html.replace('</body>', () => '<script>' + trace + '</script></body>'));
