import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const figures = JSON.parse(readFileSync('scripts/yaw-bodies.json', 'utf8'));
if (figures.length !== 30) throw Error('Expected 30 mannequins');
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto((process.argv[2] ?? 'http://127.0.0.1:5192') + '/photo-fit.html');
  await page.evaluate(async () => {
    const { loadPose } = await import('/src/photoFit/pose.ts');
    window.model = await loadPose(false);
  });
  const rows = [];
  for (const [id, body] of figures.entries()) {
    const { results, examples } = await page.evaluate(
      async ({ id, body }) => {
        const { mannequin, draw } = await import('/scripts/yaw-render.mjs');
        const { assessYaw } = await import('/src/photoFit/camera.ts');
        const canvas = document.createElement('canvas');
        canvas.width = 432;
        canvas.height = 768;
        const mesh = mannequin(body);
        const results = [],
          examples = [];
        for (const variant of ['form', 'complete']) {
          for (const view of ['front', 'side']) {
            for (const yaw of [-15, -10, -5, 0, 5, 10, 15]) {
              draw(canvas, variant === 'form' ? mesh.slice(0, 1) : mesh, body.height, view, yaw);
              const result = window.model.detect(canvas);
              try {
                const points = result.worldLandmarks[0];
                const reading = assessYaw(points ?? [], view);
                results.push([
                  id,
                  variant,
                  view,
                  yaw,
                  points ? reading.state : 'undetected',
                  reading.yaw ?? '',
                ]);
                if (!id && !yaw) examples.push([variant + '-' + view, canvas.toDataURL()]);
              } finally {
                result.close();
              }
            }
          }
        }
        return { results, examples };
      },
      { id, body },
    );
    for (const [name, url] of examples)
      writeFileSync('photo-fit.local/' + name + '.png', Buffer.from(url.split(',')[1], 'base64'));
    rows.push(...results);
    console.log(id, results.filter((r) => r[4] === 'measured').length);
    if (!id) console.table(results);
  }
  await page.evaluate(() => window.model.close());
  writeFileSync(
    'scripts/mediapipe-yaw.csv',
    ['id,variant,view,truth,state,estimate', ...rows.map((r) => r.join(','))].join('\n') + '\n',
  );
} finally {
  await browser.close();
}
