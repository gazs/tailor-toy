// Paired clean silhouettes isolate perspective from the segmentation benchmark.
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
const bundle = await build({
  stdin: {
    contents:
      "export {fit,controls} from './src/photoFit/fit';export {surface,render,level} from './src/photoFit/camera';export {customFigure} from './src/drape/customFigure';",
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'esm',
});
const { fit, controls, surface, render, level, customFigure } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);
const bodies = JSON.parse(readFileSync('scripts/yaw-bodies.json', 'utf8')).slice(0, 12);
console.log('id,distance,front_fit,side_fit,outline_mm,mean_setting_mm');
for (const [id, body] of bodies.entries()) {
  const mesh = surface(customFigure(body).form, body.height, 36);
  const yaw = [-10, 0, 10][id % 3];
  const tilt = { pitch: 0, roll: 0 };
  const tapes = Object.fromEntries(['chest', 'waist', 'seat'].map((k) => [k, body[k] * 2.54]));
  for (const distance of [0.65, 0.89, 1.78]) {
    const sample = {
      height: body.height * 2.54,
      tilt: { front: tilt, side: tilt },
      front: render(mesh, 'front', { ...level, distance, yaw }),
      side: render(mesh, 'side', { ...level, distance, yaw: -yaw }),
    };
    if (process.argv.includes('--measured'))
      sample.distanceCm = Math.round((distance * sample.height + (id % 2 ? 5 : -5)) / 5) * 5;
    const { best } = fit(sample, tapes);
    const error =
      (controls.reduce((acc, k) => acc + Math.abs(best.values[k] - body[k]), 0) * 25.4) / controls.length;
    console.log(
      [id, distance, best.front.camera.distance, best.side.camera.distance, best.mae, error].join(','),
    );
  }
}
