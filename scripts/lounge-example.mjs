import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const body = JSON.parse(readFileSync('scripts/yaw-bodies.json', 'utf8'))[0];
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const url = (process.argv[2] ?? 'http://127.0.0.1:5192') + '/example-input.html';
  await page.route(url, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(url);
  const data = await page.evaluate(async (body) => {
    const { mannequin, draw } = await import('/scripts/yaw-render.mjs');
    const { assessYaw, orientation } = await import('/src/photoFit/camera.ts');
    const { loadPose } = await import('/src/photoFit/pose.ts');
    const { fit, estimate, inspectMask } = await import('/src/photoFit/fit.ts');
    const { figureValues } = await import('/src/drape/customFigure.ts');
    const mesh = mannequin(body),
      side = [mesh[0], mesh[1], mannequin(body, 0)[2]];
    const canvas = document.createElement('canvas');
    canvas.width = 576;
    canvas.height = 768;
    const f = 24 / (0.8 * Math.hypot(36, 24)),
      distance = f / 0.78;
    const images = {},
      tilt = { pitch: 0, roll: 0 },
      sample = { height: body.height * 2.54, hints: {}, tilt: { front: tilt, side: tilt } };
    sample.distanceCm = Math.round((distance * sample.height - 5) / 5) * 5;
    const model = await loadPose();
    const meta = {};
    for (const view of ['front', 'side']) {
      const yaw = view === 'front' ? -10 : 10;
      draw(canvas, view === 'front' ? mesh : side, body.height, view, yaw, distance, f);
      images[view] = canvas.toDataURL();
      const image = await createImageBitmap(await (await fetch(images[view])).blob());
      const result = model.detect(image);
      try {
        const mask = result.segmentationMasks[0];
        const hint = orientation(result.landmarks[0] ?? [], canvas.width, canvas.height, view);
        const reading = assessYaw(result.worldLandmarks[0] ?? [], view);
        if (reading.yaw !== undefined && Math.abs(reading.yaw) <= 25) hint.yaw = reading.yaw;
        const pixels = mask.getAsFloat32Array();
        const { outline, clearance } = inspectMask(pixels, mask.width, mask.height, 0.5);
        sample[view] = outline;
        sample.hints[view] = hint;
        const ctx = canvas.getContext('2d'),
          seg = ctx.createImageData(mask.width, mask.height);
        for (let i = 0; i < pixels.length; i++)
          seg.data.set(pixels[i] >= 0.5 ? [43, 79, 83, 255] : [245, 245, 245, 255], 4 * i);
        ctx.putImageData(seg, 0, 0);
        images[view + '-mask'] = canvas.toDataURL();
        meta[view] = { yaw, reading, clearance };
      } finally {
        result.close();
        image.close();
      }
    }
    model.close();
    const tapes = Object.fromEntries(['chest', 'waist', 'seat'].map((k) => [k, body[k] * 2.54]));
    const guesses = estimate(sample);
    const results = {};
    for (const mode of ['tape', 'photo']) {
      try {
        const { best, stanceSpread } = fit(sample, mode === 'tape' ? tapes : undefined);
        const { values, mae, bellyMax, backMax } = best;
        results[mode] = { values, mae, bellyMax, backMax, stanceSpread, front: best.front, side: best.side };
      } catch (e) {
        results[mode] = { error: e.message };
      }
    }
    return {
      images,
      meta,
      tapes,
      guesses,
      results,
      distanceCm: sample.distanceCm,
      original: body,
      neutral: figureValues({ height: body.height, chest: body.chest }),
    };
  }, body);
  for (const [name, url] of Object.entries(data.images))
    writeFileSync('scripts/lounge-example/' + name + '.png', Buffer.from(url.split(',')[1], 'base64'));
  delete data.images;
  console.log(
    data.meta,
    data.tapes,
    data.guesses,
    data.results.tape.values,
    data.results.photo.values ?? data.results.photo.error,
  );
  writeFileSync('scripts/lounge-example/result.json', JSON.stringify(data, null, 2) + '\n');
} finally {
  await browser.close();
}
