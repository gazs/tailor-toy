import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport:{width:1600,height:1000}});
  page.on('pageerror', e => console.error(e.message));
  page.setDefaultTimeout(15000);
  await page.goto('http://localhost:5173/index.html#mtoc-lounge-jacket');
  const viewer = page.locator('.ve-select');
  const drape = page.locator('#draft');
  const link = name => page.getByRole('link',{name,exact:true});
  for (const [draft, garment] of [['cpg18-sb-jacket','cpg18-sb-jacket'],['muller-two-button-jacket','muller-two-button-jacket-sleeved']]) {
    await viewer.selectOption(draft);
    assert.equal(await link('Drape').getAttribute('href'), '/drape.html#'+draft);
    await link('Drape').click();
    assert.equal(await drape.inputValue(),garment);
    await page.waitForSelector('.layer.active');
    await link('Viewer').click();
    assert.equal(await viewer.inputValue(),draft);
    console.log('Passed',draft);
  }
  await link('Drape').click();
  await page.waitForSelector('.layer.active');
  await drape.selectOption('cpg18-sb-jacket');
  await page.waitForSelector('a[href="/index.html#cpg18-sb-jacket"]');
  await link('Viewer').click();
  assert.equal(await viewer.inputValue(), 'cpg18-sb-jacket');
  console.log('Passed Drape picker change');
} finally { await browser.close(); }
