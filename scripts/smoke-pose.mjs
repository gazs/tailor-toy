// Start Vite, then run node scripts/smoke-pose.mjs in a fresh browser context.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const ready = () => page.waitForSelector('#startup', { state: 'detached' });
  const click = selector => page.locator(selector).evaluate(el => el.click());
  const wait = (text, timeout = 15000) => page.waitForFunction(
    expected => document.querySelector('#readout').textContent.includes(expected), text, { timeout });
  const apply = chest => page.locator('#figure-editor input[name=chest]').evaluate((field, value) => {
    field.value = value;
    field.form.requestSubmit();
  }, chest);
  await page.goto(new URL('/drape.html#muller-basic-waistcoat', process.env.BASE_URL ?? 'http://localhost:5173').href);
  await ready();
  const toggle = () => page.locator('label').filter({ hasText: 'Fast preview' }).locator('input').evaluate(el => el.click());
  await toggle();
  await apply('37');
  await wait('Full fit saved locally', 240000);
  await toggle();
  await wait('Saved full fit');
  await page.reload();
  await ready();
  await apply('38');
  await wait('largest move');
  await apply('37');
  await wait('Saved full fit');
  const quality = state => page.waitForFunction(
    state => document.querySelector('#fit-quality').textContent.startsWith(state), state, { timeout: 180000 });
  const shear = () => page.locator('label').filter({ hasText: 'Shear, N/m' }).locator('input').evaluate(el => {
    el.stepUp();
    el.dispatchEvent(new Event('input'));
    el.dispatchEvent(new Event('change'));
  });
  assert.equal(await page.isChecked('#auto-refine'), false);
  await click('#auto-refine');
  await shear();
  await wait('Adjusted in place');
  await quality('Refining');
  console.log('Refining the first edit');
  const preview = await page.locator('#readout').textContent();
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#readout').textContent(), preview);
  await shear();
  assert.equal(await page.locator('#fit-quality').textContent(), 'Draping');
  await quality('Refining');
  console.log('Refining the second edit');
  await quality('Refined full fit');
  await wait('Refined full fit');
  await page.reload();
  await ready();
  await shear();
  await shear();
  await apply('37');
  await wait('Saved full fit');
  await page.reload();
  await ready();
  await apply('37');
  await wait('Saved full fit');
  await click('#reset');
  await click('#run');
  await wait('largest move');
  assert.deepEqual(errors, []);
  console.log('Full fit, personal figure matching, preview adjustment, background cancellation, refinement, reload and fresh reset passed.');
} finally {
  await browser.close();
}
