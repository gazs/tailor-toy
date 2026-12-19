// Start Vite or serve dist/drape, then run node scripts/smoke-mobile-jacket.mjs.
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
async function checkJacket(key) {
  const page = await browser.newPage({ ...devices['iPhone 15'], viewport: { width: 390, height: 717 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', ({ data }) => {
          if (window.breakPose && data.type === 'positions') data.positions[7] = NaN;
        });
      }
    };
  });
  await page.goto(new URL('/drape.html#' + key, process.env.BASE_URL ?? 'http://localhost:5173').href);
  await page.waitForFunction(() => document.querySelector('#fit-quality')?.textContent === 'Preview',
    null, { timeout: 180000 });
  const canvas = page.locator('#view');
  await canvas.evaluate(view => {
    const gl = view.getContext('webgl2');
    if (view.width !== Math.round(view.clientWidth * devicePixelRatio) ||
        view.height !== Math.round(view.clientHeight * devicePixelRatio)) throw new Error('Unexpected drawing resolution');
    if (devicePixelRatio >= 3 && gl.getContextAttributes().antialias) throw new Error('Unexpected high-density multisampling');
  });
  const settled = await canvas.screenshot();
  await canvas.evaluate(view => new Promise(resolve => {
    const extension = view.getContext('webgl2').getExtension('WEBGL_lose_context');
    view.addEventListener('webglcontextlost', () => setTimeout(() => extension.restoreContext(), 50), { once: true });
    view.addEventListener('webglcontextrestored', () => resolve(), { once: true });
    extension.loseContext();
  }));
  assert.ok(settled.equals(await canvas.screenshot()), 'Restoring graphics changed the settled view');
  await page.evaluate(() => { window.breakPose = true; });
  await page.locator('#mobile-run').click();
  await page.waitForFunction(() => document.querySelector('#readout').textContent.includes('Invalid cloth positions'));
  assert.ok(settled.equals(await canvas.screenshot()), 'An invalid step replaced the last valid view');
  assert.deepEqual(errors, []);
  await page.close();
  console.log(key, 'survived context loss and a corrupt solver step.');
}

try {
  await checkJacket('mtoc-hacking-jacket');
  await checkJacket('mtoc-lounge-jacket');
} finally {
  await browser.close();
}
