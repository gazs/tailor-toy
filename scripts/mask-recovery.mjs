import { build } from 'esbuild';
import { isMainThread, Worker, workerData, parentPort } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
const bodies = JSON.parse(readFileSync('scripts/yaw-bodies.json', 'utf8'));
if (isMainThread) {
  const bundle = await build({
    stdin: { contents: "export * from './src/photoFit/fit';", resolveDir: process.cwd() },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
  });
  const jobs = bodies.flatMap((_, id) => [0, 1].map((lens) => ({ id, lens })));
  const results = [];
  await Promise.all(
    Array.from(
      { length: 4 },
      () =>
        new Promise((resolve, reject) => {
          const w = new Worker(new URL(import.meta.url), {
            workerData: { code: bundle.outputFiles[0].contents, args: process.argv.slice(2) },
          });
          w.on('error', reject);
          w.on('exit', (code) => (code ? reject(Error('worker failed')) : resolve()));
          w.on('message', (row) => {
            results.push(row);
            console.error(results.length, row.id, row.mm, row.mae ?? row.error);
            w.postMessage(jobs.shift() ?? null);
          });
          w.postMessage(jobs.shift());
        }),
    ),
  );
  const keys = Array.from(new Set(results.flatMap(Object.keys)));
  console.log(keys.join(','));
  for (const row of results.sort((a, b) => a.id - b.id || a.mm - b.mm))
    console.log(keys.map((k) => row[k]).join(','));
} else {
  const { fit, inspectMask, estimate, controls, minClearance } = await import(
    'data:text/javascript;base64,' + Buffer.from(workerData.code).toString('base64')
  );
  parentPort.on('message', (job) => {
    if (!job) return parentPort.close();
    const { id, lens } = job,
      body = bodies[id];
    const pair = JSON.parse(readFileSync('photo-fit.local/mask-' + id + '.json', 'utf8'))[lens];
    const { mm, distance } = pair;
    const row = { id, mm, yaw: pair.front.yaw };
    const tilt = { pitch: 0, roll: 0 };
    const sample = { height: body.height * 2.54, hints: {}, tilt: { front: tilt, side: tilt } };
    sample.distanceCm = Math.round((distance * sample.height + (id % 2 ? 5 : -5)) / 5) * 5;
    const tapes = Object.fromEntries(['chest', 'waist', 'seat'].map((k) => [k, body[k] * 2.54]));
    try {
      for (const view of ['front', 'side']) {
        const { mask, w, h, hint } = pair[view];
        const { outline, clearance } = inspectMask(Buffer.from(mask, 'base64'), w, h, 128);
        if (view === 'front') row.retake = +(clearance < minClearance);
        sample[view] = outline;
        sample.hints[view] = hint;
      }
      const guessed = estimate(sample);
      for (const k of Object.keys(tapes)) row[k] = (guessed[k] - tapes[k]) * 10;
      const { best } = fit(sample, workerData.args.includes('--estimate') ? undefined : tapes);
      row.outline = best.mae;
      for (const view of ['front', 'side']) row[view + 'Yaw'] = best[view].camera.yaw;
      for (const k of controls) row[k] = (best.values[k] - body[k]) * 25.4;
      row.mae = controls.reduce((a, k) => a + Math.abs(row[k]), 0) / controls.length;
    } catch (e) {
      row.error = e.message.replaceAll(',', ' ');
    }
    parentPort.postMessage(row);
  });
}
