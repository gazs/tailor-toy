import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const figures = JSON.parse(readFileSync('scripts/yaw-bodies.json', 'utf8'));
const distanceTest = process.argv.includes('--distance');
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const url = (process.argv[2] ?? 'http://127.0.0.1:5192') + '/arm-check.html';
  await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(url);
  await page.evaluate(async () => {
    const { loadPose } = await import('/src/photoFit/pose.ts');
    window.model = await loadPose();
  });
  const rows = [];
  for (const [id, body] of figures.slice(0, distanceTest ? 12 : 30).entries()) {
    const data = await page.evaluate(
      async ({ id, body, distanceTest }) => {
        const { mannequin, draw } = await import('/scripts/yaw-render.mjs');
        const { profile, inspectMask } = await import('/src/photoFit/fit.ts');
        const { assessYaw } = await import('/src/photoFit/camera.ts');
        const mesh = mannequin(body);
        const down = mannequin(body, 0)[2];
        const canvas = document.createElement('canvas');
        canvas.width = distanceTest ? 576 : 432;
        canvas.height = 768;
        const results = [];
        const width = (r) => r[1] - r[0];
        // 4:3 portrait, diagonal-equivalent focal length. Last case uses a fixed
        // main lens at 1.5 times the normal shooting distance.
        const sensor = Math.hypot(36, 24) * 0.8;
        const cameras = distanceTest
          ? [
              [13, 13],
              [24, 24],
              [48, 48],
              [72, 72],
              [24, 36],
            ]
          : [[0, 0]];
        for (const [mm, reference] of cameras)
          for (const angle of distanceTest ? [-10, 0, 10] : [0])
            for (const view of ['front', 'side']) {
              let truth;
              for (const [pose, parts] of [
                ['none', mesh.slice(0, 2)],
                ['down', [mesh[0], mesh[1], down]],
                ['away', mesh],
              ]) {
                const distance = reference ? reference / (sensor * 0.78) : 2;
                draw(canvas, parts, body.height, view, angle, distance, mm ? mm / sensor : 1.78);
                const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, 768).data;
                const exact = profile(
                  Uint8Array.from({ length: canvas.width * 768 }, (_, i) => +(pixels[i * 4] < 240)),
                  canvas.width,
                  768,
                  0.5,
                );
                if (!truth) {
                  truth = exact;
                  if (distanceTest) continue;
                }
                const result = window.model.detect(canvas);
                const band = (outline) => {
                  const deltas = outline
                    .slice(355, 425)
                    .map((r, i) => (width(r) - width(truth[355 + i])) * body.height * 0.0254);
                  return deltas.reduce((x, y) => x + y, 0) / deltas.length;
                };
                const row = [
                  id,
                  view,
                  pose,
                  ...(distanceTest ? [mm, distance * body.height * 0.0254, angle] : []),
                  band(exact),
                ];
                try {
                  const mask = result.segmentationMasks?.[0];
                  const yaw = assessYaw(result.worldLandmarks[0] ?? [], view).yaw;
                  row.push(yaw ?? '');
                  if (mask) {
                    try {
                      const { outline, clearance } = inspectMask(
                        mask.getAsFloat32Array(),
                        mask.width,
                        mask.height,
                        0.5,
                      );
                      row.push(band(outline), view === 'front' ? clearance : '');
                    } catch (e) {
                      row.push('', '');
                    }
                  } else row.push('', '');
                } finally {
                  result.close();
                }
                results.push(row);
              }
            }
        return results;
      },
      { id, body, distanceTest },
    );
    rows.push(...data);
    console.log(id);
  }
  await page.evaluate(() => window.model.close());
  writeFileSync(
    distanceTest ? 'scripts/distance-check.csv' : 'scripts/arm-check.csv',
    [
      'id,view,pose,' +
        (distanceTest ? 'focal_mm,distance_m,truth,' : '') +
        'exact_width_delta_mm,yaw,mask_width_delta_mm,front_clearance',
      ...rows.map((r) => r.join(',')),
    ].join('\n') + '\n',
  );
} finally {
  await browser.close();
}
