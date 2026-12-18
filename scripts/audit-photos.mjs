import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
const [phase, ...filter] = process.argv.slice(2);
if (!['before', 'after'].includes(phase)) throw Error('Specify before or after');
const dir = 'docs/draft-audit/' + phase;
mkdirSync(dir, { recursive: true });
const keys = filter.length
  ? [...filter]
  : Object.keys(JSON.parse(readFileSync('src/drape/menu.generated.json'))).map((k) =>
      ['muller-two-button-jacket', 'muller-roll-collar-jacket'].includes(k) ? k + '-sleeved' : k,
    );
const server = await createServer({
  server: { host: '127.0.0.1', port: 5198, watch: null },
  plugins: [
    {
      name: 'audit-view',
      transform(code, id) {
        if (id.endsWith('/drape/main.ts')) return code + '\nwindow.auditTurn = a => {view.azimuth=a;draw()};';
      },
    },
  ],
});
await server.listen();
const browser = await chromium.launch();
async function capture() {
  for (let key; (key = keys.shift());) {
    const path = dir + '/' + key;
    if (!filter.length && existsSync(path + '.txt') && readFileSync(path + '.txt', 'utf8').includes('settled:'))
      continue;
    const page = await browser.newPage({ viewport: { width: 1010, height: 780 } });
    page.on('console', (msg) => { if (msg.type() === 'error') console.error(key, msg.text().slice(0, 280)); });
    page.on('pageerror', (e) => console.error(key, e.message));
    try {
      await page.goto(server.resolvedUrls.local[0] + 'drape.html#' + key);
      await page.locator('#startup').waitFor({ state: 'detached' });
      await page.locator('#fitting-room').uncheck();
      if (await page.evaluate((k) => location.hash.slice(1).split('?')[0] !== k, key)) throw Error('Wrong garment');
      await page.waitForFunction(() => document.querySelector('#readout').textContent.includes('settled:'), null, {
        timeout: 180000,
      });
      const data = await page.locator('#readout').innerText();
      for (const [suffix, a] of [
        ['', -0.31],
        ['-back', Math.PI + 0.31],
      ]) {
        await page.evaluate((a) => window.auditTurn(a), a);
        await page.locator('#view').screenshot({ path: path + suffix + '.jpg', quality: 93 });
      }
      writeFileSync(path + '.txt', data);
      console.log(key, data.slice(-75));
    } catch (e) {
      console.error(key, e.message.slice(0, 220));
      process.exitCode = 1;
    } finally {
      await page.close();
    }
  }
}
try {
  await Promise.all(Array.from({ length: 3 }, capture));
} finally {
  await browser.close();
  await server.close();
}
