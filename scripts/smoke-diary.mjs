// Exercise real Markdown and image output without adding sample posts to the site.
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import sharp from 'sharp';
import { diary } from './diary.mjs';

const dir = await mkdtemp(join(tmpdir(), 'diary-'));
const root = join(dir, 'diary');
const entry = join(root, '2026-12-19');
await mkdir(entry, { recursive: true });
await mkdir(join(root, '2026-12-18'));
await writeFile(join(root, '2026-12-18/index.md'), 'An untitled entry.');
await writeFile(join(entry, 'index.md'), '# Checking the lapel\n\n![Side view](<Side view.png>)\n\n*After pressing.*');
await sharp({ create: { width: 1400, height: 700, channels: 3, background: '#39574a' } })
  .png().toFile(join(entry, 'Side view.png'));
const server = await createServer({ configFile: false, root: dir, plugins: [diary('../index.html', root)] });
let browser;
try {
  await server.listen();
  browser = await chromium.launch();
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.goto(server.resolvedUrls.local[0] + 'diary/');
  assert.deepEqual(await page.locator('time').allTextContents(), ['19 December 2026', '18 December 2026']);
  assert.equal(await page.locator('h2').innerText(), 'Checking the lapel');
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true);
    await page.locator('article img').click();
    await page.locator('dialog img').evaluate(img => img.decode());
    assert.equal(await page.locator('dialog img').evaluate(img => img.naturalWidth), 1400);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog').isVisible(), false);
  }
  await page.locator('time').first().click();
  assert.equal(await page.locator('article').count(), 1);
  await page.getByText('All entries').click();
  assert.equal(await page.locator('article').count(), 2);
  console.log('Diary smoke test passed');
} finally {
  await browser?.close();
  await server.close();
  await rm(dir, { recursive: true, force: true });
}
