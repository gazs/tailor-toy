// Start Vite, then run node scripts/smoke-touch.mjs.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport: {width: 390, height: 800}, hasTouch: true, isMobile: true});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const client = await page.context().newCDPSession(page);
  const touch = (type, ...points) => client.send('Input.dispatchTouchEvent', {
    type, touchPoints: points.map(([x,y], id) => ({x,y,id})),
  });
  await page.goto(new URL('/drape.html#mtoc-lounge-jacket', process.env.BASE_URL ?? 'http://localhost:5173').href);
  await page.waitForFunction(() => document.querySelector('#fit-quality')?.textContent === 'Quick preview', null, { timeout: 180000 });
  const canvas = page.locator('#view');
  const a = [180,370], b = [245,415], c = [155,365], d = [269,432];
  const tap = point => page.touchscreen.tap(...point);
  const select = name => page.locator(name === 'measure' ? '.tool-strip label' : '[data-tool='+name+']').tap();
  const read = id => page.locator('#'+id).textContent();
  for (const name of ['orbit','drag','pinch','pin','cut','unpick','measure']) {
    await select(name);
    assert.ok(await page.locator('#cloth-hint').isHidden(), name+' showed a cloth hint');
    assert.ok(await page.locator('#ruler-readout').isHidden(), name+' showed a ruler hint');
    const previous = await canvas.screenshot();
    const hint = await read('cloth-hint');
    await touch('touchStart', a);
    await touch('touchStart', a,b);
    await touch('touchMove', c,d);
    assert.ok(!previous.equals(await canvas.screenshot()), name+' blocked camera motion');
    await touch('touchMove', a,b);
    await touch('touchEnd');
    assert.equal(await read('cloth-hint'),hint,name+' changed the tool');
    assert.equal(await read('cut-count'),'');
    assert.equal(await page.locator('#ruler-line circle').count(),0);
    console.log(name, 'camera OK');
  }
  await touch('touchStart', a);
  await touch('touchMove', [182,420]);
  await touch('touchEnd');
  const measurement = await read('ruler-readout');
  assert.ok(measurement.includes('"'));
  assert.ok(await page.locator('.measuring-tape').isVisible());
  await touch('touchStart', a);
  await touch('touchMove', [180,350]);
  await touch('touchStart', [180,350], b);
  await touch('touchMove', c,d);
  await touch('touchEnd');
  assert.equal(await read('ruler-readout'),measurement);
  await select('pin');
  await page.locator('#pin-tools label').tap();
  await touch('touchStart', a);
  await touch('touchMove', [180,350]);
  await touch('touchStart', [180,350], b);
  await touch('touchMove', c,d);
  await touch('touchEnd');
  assert.ok(await page.locator('#pin-undo').isDisabled());
  await tap(a);
  await page.locator('#pin-undo:enabled').waitFor({ timeout: 5000 });
  assert.equal(await read('pin-count'), '1 pin');
  await page.locator('#pin-undo').tap();
  assert.deepEqual(errors,[]);
  console.log('Single-touch editing and two-finger takeover OK');
} finally {
  await browser.close();
}
