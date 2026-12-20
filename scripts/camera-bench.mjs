// Synthetic sensitivity test. Angles are withheld from the fitter.
// Each row is one pair of views with opposite rotations.
import { createServer } from 'vite';
const server = await createServer({ server: { middlewareMode: true, ws: false }, configFile: false });
try {
  const { fit } = await server.ssrLoadModule('/src/photoFit/fit.ts');
  const { synthetic, truth, tapes } = await server.ssrLoadModule('/src/photoFit/synthetic.ts');
  const axes = process.argv.slice(2);
  console.log(
    'axis,angle,correction,front_deg,side_deg,outline_mm,shape_mm,stance_mm,round_mm,abdomen_mm,lower_mm',
  );
  for (const axis of axes.length ? axes : ['roll', 'pitch', 'yaw']) {
    for (const degrees of [5, -5, 10, -10, 15, -15]) {
      const sample = synthetic({ [axis]: degrees }, { [axis]: -degrees });
      for (const correct of [true, false]) {
        const { best } = fit(sample, tapes, true, correct, false);
        const err = ['stance', 'round', 'abdomen', 'lowerAbdomen'].map(
          (k) => Math.abs(best.values[k] - truth[k]) * 25.4,
        );
        const metrics = [
          best.front.camera[axis],
          best.side.camera[axis],
          best.mae,
          err.reduce((a, b) => a + b) / err.length,
          ...err,
        ];
        console.log([axis, degrees, correct, ...metrics.map((v) => v.toFixed(2))].join(','));
      }
    }
  }
} finally {
  await server.close();
}
