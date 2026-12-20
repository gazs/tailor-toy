// Standalone check of the live guide, separate from the single-photo fits.
import { build } from 'esbuild';
import { simulateLandmarks } from './yaw-simulation.mjs';
const bundle = await build({
  stdin: {
    contents: `export {Alignment} from './src/photoFit/capture';export {torsoYaw} from './src/photoFit/camera';`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
});
const { Alignment, torsoYaw } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);
const rows = [];
for (const view of ['front', 'side']) {
  for (let yaw = -15; yaw <= 15; yaw++) {
    for (let repeat = 0; repeat < 100; repeat++) {
      const id = 10000 + (yaw + 15) * 100 + repeat;
      const tilt = { pitch: 0, roll: 0 };
      const guide = new Alignment();
      const readings = [];
      let condition;
      for (let frame = 0; frame < 3; frame++) {
        const obs = simulateLandmarks(id, view, { ...tilt, yaw }, frame);
        condition = obs.condition;
        const reading = torsoYaw(obs.points, view, tilt);
        readings.push(reading);
        guide.update(reading, tilt, frame * 350);
      }
      rows.push({ condition, view, yaw, single: Math.abs(readings[2]) <= 5, steady: guide.ready });
    }
  }
}
for (const condition of ['noisy', 'hidden', 'twisted']) {
  const group = rows.filter((d) => d.condition === condition);
  for (const [label, filter] of [
    ['on target', (d) => Math.abs(d.yaw) <= 5],
    ['outside target', (d) => Math.abs(d.yaw) > 5],
  ]) {
    const cases = group.filter(filter);
    console.log(condition, label, {
      n: cases.length,
      single: cases.filter((d) => d.single).length,
      steady: cases.filter((d) => d.steady).length,
    });
  }
}
