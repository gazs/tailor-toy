/** Open each CPG fitting in the real viewer and retain its settled view and seam report.
 * node scripts/cpg-fittings.mjs [cpg-sb-waistcoat ...]
 */
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const menu = JSON.parse(await readFile(new URL('../src/drape/menu.generated.json', import.meta.url)));
const keys = process.argv.slice(2);
if (!keys.length) keys.push(...Object.keys(menu).filter((key) => key.startsWith('cpg-')));
for (const key of keys) if (!key.startsWith('cpg-') || !menu[key]) throw Error('Unknown CPG fitting ' + key);
const dir = 'dist/cpg-fittings';
await mkdir(dir, { recursive: true });
const server = await createServer({
  plugins: [
    {
      name: 'settled-frames',
      enforce: 'pre',
      transform(code, id) {
        // Omit intermediate paints in software WebGL. The viewer draws the final pose directly.
        if (id.endsWith('/drape/main.ts'))
          return code.replace(
            'scheduledDraw ??= requestAnimationFrame(draw);',
            'if (!running) scheduledDraw ??= requestAnimationFrame(draw);',
          );
      },
    },
  ],
  server: { host: '127.0.0.1', watch: null, hmr: false, open: false },
});
try {
  await server.listen();
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const key of keys) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      try {
        await page.goto(new URL('/drape.html#' + key, server.resolvedUrls.local[0]).href);
        await page.locator('#startup').waitFor({ state: 'detached', timeout: 60000 });
        await page.locator('#fitting-room').uncheck();
        await page.waitForFunction(
          () => /settled:|Error:/.test(document.querySelector('#readout').textContent),
          null,
          { timeout: 150000 },
        );
        const report = await page.locator('#readout').textContent();
        await writeFile(dir + '/' + key + '.txt', report);
        if (!report.includes('settled:') || errors.length) throw Error(report);
        await page.locator('#view').screenshot({ path: dir + '/' + key + '.jpg', quality: 90 });
        console.log(key, report.split('\n')[0]);
      } catch (error) {
        process.exitCode = 1;
        console.error(
          key,
          error.message,
          errors,
          await page
            .locator('#readout')
            .textContent({ timeout: 1000 })
            .catch(() => ''),
        );
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}

// Include prior successful checks when rerunning a single draft.
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const cards = [];
for (const [key, { name }] of Object.entries(menu)) {
  if (!key.startsWith('cpg-')) continue;
  const report = await readFile(dir + '/' + key + '.txt', 'utf8').catch(() => '');
  if (!report.includes('settled:')) continue;
  const metrics = report.split('\n').filter((line) => /^(points inside|stitches gaping|lowest point)/.test(line));
  const review = metrics.some((line) => /: [1-9]|through the floor/.test(line));
  cards.push(`<article><a href="${key}.jpg"><img src="${key}.jpg" loading="lazy" alt="${escape(name)}"></a>
  <div><h2>${escape(name)}</h2><p class="${review ? 'flag' : ''}">${metrics.map(escape).join('<br>')}</p>
  <details><summary>Seam report</summary><pre>${escape(report)}</pre></details></div></article>`);
}
await writeFile(
  dir + '/index.html',
  `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Pocket CPG fittings</title>
<style>
body{margin:4%;background:#f4f2eb;color:#203a35;font:16px/1.5 system-ui}
h1,h2{font-family:Georgia,serif;line-height:1.1}h1{font-size:clamp(32px,5vw,60px);margin-bottom:.25em}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));align-items:start;gap:24px}
article{background:white;min-width:0}div{padding:0 20px 20px}img{width:100%;display:block}pre{overflow:auto;font-size:12px}
summary{cursor:pointer;text-decoration:underline}p{font-size:14px}.flag{color:#913926}
</style><h1>Pocket CPG · 17th edition</h1>
<p>${cards.length} settled previews. Select a photo to enlarge it. Red text flags open stitches, cloth inside the figure or a hem below the floor. Check the fit before cutting.</p>
<main>${cards.join('\n')}</main></html>`,
);
