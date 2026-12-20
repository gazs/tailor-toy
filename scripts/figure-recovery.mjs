// Run from the repository root. Each ID owns its RNG stream regardless of scheduling.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { build } from 'esbuild';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { simulateLandmarks } from './yaw-simulation.mjs';
const yawTest = isMainThread ? process.argv.includes('--yaw') : workerData.yawTest;
const measured = isMainThread ? yawTest || process.argv.includes('--tilt') : workerData.measured;
const retry = isMainThread ? yawTest || process.argv.includes('--retry') : workerData.retry;
const count = 300;
const seed = 20261220;
if (isMainThread) {
  const bundle = await build({
    stdin: {
      contents: `export {fit,controls,needsRetry} from './src/photoFit/fit';export {surface,render,level,torsoYaw} from './src/photoFit/camera';export {customFigure,figureValues} from './src/drape/customFigure';`,
      resolveDir: process.cwd(),
    },
    write: false,
    bundle: true,
    platform: 'node',
    format: 'esm',
  });
  const code = bundle.outputFiles[0].contents;
  const source = yawTest ? 'yaw-recovery.local' : measured ? 'tilt-recovery.local' : 'figure-recovery.local';
  const output =
    process.argv.slice(2).find((arg) => !arg.startsWith('--')) ?? (retry ? 'retry-' + source : source);
  const jobs = [];
  // Paired runs can reuse an unchanged first pass for cases below the
  // retry threshold. Only use this with results from this checkout.
  if (retry && !yawTest && process.argv.includes('--reuse')) {
    const { needsRetry } = await import(
      'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
    );
    const cases = readFileSync(source, 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line))
      .sort((a, b) => a.id - b.id);
    if (
      cases.length !== count ||
      cases.some((d, i) => d.id !== i || !!d.tilt !== measured) ||
      output === source
    )
      throw Error('Check first-pass file');
    for (const d of cases) jobs.push(needsRetry(d.outline) || d.error ? d.id : d);
  } else for (let i = 0; i < count; i++) jobs.push(i);
  writeFileSync(output, '');
  for (const job of jobs) if (typeof job === 'object') appendFileSync(output, JSON.stringify(job) + '\n');
  const todo = jobs.filter((job) => typeof job === 'number');
  console.log('Computing', todo.length, 'cases');
  let next = 0,
    done = 0;
  await Promise.all(
    Array.from(
      { length: Math.min(5, todo.length, availableParallelism()) },
      () =>
        new Promise((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), {
            workerData: { code, measured, retry, yawTest },
          });
          worker.on('error', reject);
          worker.on('exit', (n) => (n ? reject(Error('Worker exited ' + n)) : resolve()));
          worker.on('message', (result) => {
            appendFileSync(output, JSON.stringify(result) + '\n');
            if (++done % 10 === 0) console.log(new Date().toISOString(), done);
            worker.postMessage(next < todo.length ? todo[next++] : null);
          });
          worker.postMessage(todo[next++]);
        }),
    ),
  );
} else {
  const { fit, controls, surface, render, level, torsoYaw, customFigure, figureValues } = await import(
    'data:text/javascript;base64,' + Buffer.from(workerData.code).toString('base64')
  );
  function trial(id) {
    let state = (seed + Math.imul(id, 0x9e3779b9)) >>> 0;
    function uniform(a, b) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return a + ((b - a) * state) / 4294967296;
    }
    const limit = [0, 5, 15][id % 3];
    let rejected = 0;
    for (; rejected < 100; rejected++) {
      const height = uniform(63, 76),
        chest = uniform(34, 46),
        waist = chest + uniform(-8, 1),
        seat = chest + uniform(-1, 4);
      const base = figureValues({ height, chest, waist, seat });
      const rise = uniform(-1.25, 1.25);
      const body = {
        height,
        chest,
        waist,
        seat,
        stance: uniform(-1.5, 1.5),
        round: uniform(-0.8, 0.8),
        chestDepth: uniform(-1, 1),
        outsideLeg: base.outsideLeg + rise,
        naturalWaist: base.naturalWaist - rise,
        hollow: uniform(1, 3),
        abdomen: uniform(-1, 1.5),
        lowerAbdomen: uniform(-0.75, 1.5),
        seatShape: uniform(-1, 1),
      };
      let form;
      try {
        form = customFigure(body).form;
      } catch (e) {
        if (
          !/Cannot fit|must be between|Reduce the projection|Back length|Leave at least|Outside leg/.test(
            e.message,
          )
        )
          throw e;
        continue;
      }
      const camera = () => ({
        ...level,
        yaw: uniform(-limit, limit),
        pitch: uniform(-limit, limit),
        roll: uniform(-limit, limit),
        distance: uniform(1.5, 3),
      });
      const front = camera(),
        side = camera();
      const lines = surface(form, height, 36);
      const sample = {
        height: height * 2.54,
        front: render(lines, 'front', front),
        side: render(lines, 'side', side),
      };
      if (measured) {
        // Draw after both views so the original body and cameras stay identical.
        const reading = ({ pitch, roll }) => ({
          pitch: Math.round(pitch + uniform(-1, 1)),
          roll: Math.round(roll + uniform(-1, 1)),
        });
        sample.tilt = { front: reading(front), side: reading(side) };
        for (const view of Object.values(sample.tilt))
          for (const k of ['pitch', 'roll']) view[k] = Math.max(-15, Math.min(15, view[k]));
      }
      let landmarks;
      if (yawTest) {
        landmarks = {};
        sample.hints = {};
        for (const [view, camera] of Object.entries({ front, side })) {
          const { condition, points } = simulateLandmarks(id, view, camera);
          const reading = torsoYaw(points, view, sample.tilt[view]);
          const accepted = reading !== undefined && Math.abs(reading) <= 25;
          landmarks[view] = { condition, reading, accepted };
          if (accepted) sample.hints[view] = { yaw: reading };
        }
      }
      const result = {
        landmarks,
        tilt: sample.tilt,
        id,
        limit,
        rejected,
        body,
        front,
        side,
        defaults: Object.fromEntries(controls.map((k) => [k, base[k]])),
      };
      try {
        const { best } = fit(
          sample,
          { chest: chest * 2.54, waist: waist * 2.54, seat: seat * 2.54 },
          true,
          true,
          retry,
        );
        return {
          ...result,
          values: best.values,
          frontFit: best.front.camera,
          sideFit: best.side.camera,
          outline: best.mae,
        };
      } catch (e) {
        return { ...result, error: e.message };
      }
    }
    throw Error('Failed to generate valid figure');
  }
  parentPort.on('message', (id) => {
    if (id === null) parentPort.close();
    else parentPort.postMessage(trial(id));
  });
}
