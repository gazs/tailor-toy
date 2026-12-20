// Cache model outputs separately from fitting so comparisons see identical pixels.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const figures = JSON.parse(readFileSync('scripts/yaw-bodies.json', 'utf8'));
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const url = (process.argv[2] ?? 'http://127.0.0.1:5192') + '/mask-samples.html';
  await page.route(url, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(url);
  await page.evaluate(async () => {
    const { loadPose } = await import('/src/photoFit/pose.ts');
    window.model = await loadPose();
  });
  for (const [id, body] of figures.entries()) {
    const data = await page.evaluate(
      async ({ id, body }) => {
        const { mannequin, draw } = await import('/scripts/yaw-render.mjs');
        const { assessYaw, orientation } = await import('/src/photoFit/camera.ts');
        const mesh = mannequin(body),
          side = [mesh[0], mesh[1], mannequin(body, 0)[2]];
        const canvas = document.createElement('canvas');
        canvas.width = 576;
        canvas.height = 768;
        const out = [];
        for (const mm of [24, 48]) {
          const f = mm / (0.8 * Math.hypot(36, 24)),
            distance = f / 0.78;
          const pair = { id, mm, distance };
          for (const view of ['front', 'side']) {
            const yaw = [-10, 0, 10][id % 3] * (view === 'front' ? 1 : -1);
            draw(canvas, view === 'front' ? mesh : side, body.height, view, yaw, distance, f);
            const result = window.model.detect(canvas);
            try {
              const mask = result.segmentationMasks?.[0];
              if (!mask) throw Error('No mask for ' + id + view);
              const hint = orientation(result.landmarks[0] ?? [], canvas.width, canvas.height, view);
              const reading = assessYaw(result.worldLandmarks[0] ?? [], view);
              if (reading.yaw !== undefined && Math.abs(reading.yaw) <= 25) hint.yaw = reading.yaw;
              const pixels = mask.getAsFloat32Array();
              // Store confidence in bytes, retaining the exact 0.5 decision.
              const chunks = [];
              for (let i = 0; i < pixels.length; i += 16384)
                chunks.push(
                  String.fromCharCode(
                    ...Uint8Array.from(pixels.subarray(i, i + 16384), (x) => Math.round(255 * x)),
                  ),
                );
              pair[view] = { yaw, hint, w: mask.width, h: mask.height, mask: btoa(chunks.join('')) };
            } finally {
              result.close();
            }
          }
          out.push(pair);
        }
        return out;
      },
      { id, body },
    );
    writeFileSync('photo-fit.local/mask-' + id + '.json', JSON.stringify(data));
    console.log(id);
  }
  await page.evaluate(() => window.model.close());
} finally {
  await browser.close();
}
