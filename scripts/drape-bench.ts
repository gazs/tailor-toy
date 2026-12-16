/** Run with node_modules/.bin/vite-node scripts/drape-bench.ts.
 * Müller waistcoat, viewer defaults. Excludes drafting, rendering and worker messaging.
 */
import { seamBending } from '../src/drape/seamBending';
import { dress, IN, neckPoints } from '../src/drape/dress';
import { drapeGarment } from '../src/drape/garments';
import { buildMesh } from '../src/drape/mesh';
import { createNewtonDrape, NewtonMatrixCache, NEWTON_SCHEDULE } from '../src/drape/newton';

const garment = drapeGarment('muller-basic-waistcoat');
const mesh = buildMesh(garment.plan, garment.creases, 0.5, garment.folds, garment.pleatFolds, garment.fine);
const { start, pins } = dress(garment.family, mesh, garment.form, garment.waist);
const neck = neckPoints(mesh, garment.form);
const setup = {
  rest: Float64Array.from(mesh.rest, (v) => v * IN),
  start: Float32Array.from(start, (v) => v * IN),
  faces: mesh.faces,
  panelOf: mesh.panelOf,
  pins,
  creaseEdges: mesh.creaseEdges,
  seamBending: seamBending(mesh.seams),
  stitches: mesh.seams.filter((s) => s.join !== 'fastening').flatMap((s) => s.pairs),
  ties: mesh.seams.filter((s) => s.join === 'fastening').flatMap((s) => s.pairs),
  distance: (x: number, y: number, z: number) => garment.form.distance({ x: x / IN, y: y / IN, z: z / IN }) * IN,
};
const cloth = { density: 14.25 * 0.028349523125 / (36 * 58 * IN ** 2), mu: 30, lm: 6000, threads: 2000, bend: 2e-6, creaseStiffness: 200, stitch: 20000 };

function compare(p: Float32Array, q: Float32Array): number[] {
  return Array.from(mesh.panelOf, (_, v) => {
    const i = 3 * v;
    return Math.hypot(p[i]! - q[i]!, p[i + 1]! - q[i + 1]!, p[i + 2]! - q[i + 2]!);
  });
}

function mm(values: number[]) {
  return { rms: 1000 * Math.sqrt(values.reduce((s, v) => s + v * v, 0) / values.length), max: 1000 * Math.max(...values) };
}

async function run(settle: boolean, factorBackend: 'typescript' | 'wasm', cache?: NewtonMatrixCache) {
  const begin = performance.now();
  const d = createNewtonDrape({ ...setup, settle, factorBackend }, cloth, NEWTON_SCHEDULE, undefined, undefined, cache);
  d.pin(neck.vertices, Float32Array.from(neck.targets, (v) => v * IN), 300);
  const ready = performance.now();
  const releaseAt = NEWTON_SCHEDULE.sew + NEWTON_SCHEDULE.release;
  let held = true;
  let still = 0;
  let p = setup.start;
  let steps = 0;
  let stepMs = 0;
  while (still < 5 && steps < 100) {
    const t = performance.now();
    d.step();
    stepMs += performance.now() - t;
    steps += 1;
    const previous = p;
    p = await d.positions();
    if (held && d.time >= releaseAt) {
      d.pin(neck.vertices, new Float32Array(neck.targets.length), 0);
      held = false;
    }
    if (!p.every(Number.isFinite)) throw new Error('Non-finite position');
    const move = Math.max(...compare(p, previous));
    still = d.time > releaseAt + NEWTON_SCHEDULE.release && move < IN / 32 ? still + 1 : 0;
  }
  const { factorisations, skippedBending, blockUpdates, storedTargets, targetBytes, reusedMatrix } = d.diagnostics();
  d.destroy();
  if (still < 5) throw new Error('Did not settle in 100 steps');
  const seams = setup.stitches.map(([a, b]) => Math.hypot(...[0, 1, 2].map((k) => p[3 * a + k]! - p[3 * b + k]!)));
  const intrusion = Array.from(mesh.panelOf, (_, v) => Math.max(0, 0.0003 - setup.distance(p[3 * v]!, p[3 * v + 1]!, p[3 * v + 2]!)));
  console.log(factorBackend, settle ? 'Preview' : 'Full', { vertices: p.length / 3, setupMs: ready - begin, reusedMatrix, steps, stepMs, factorisations, skippedBending, blockUpdates, storedTargets, targetBytes, seamGapMm: mm(seams), clearanceIntrusionMm: mm(intrusion) });
  return { p, stepMs, steps };
}

// Reverse the order on the second pass to balance warm-up effects.
async function benchmark(settle: boolean) {
  const ts = await run(settle, 'typescript');
  const cache = new NewtonMatrixCache();
  const wasm = await run(settle, 'wasm', cache);
  const wasmSecond = await run(settle, 'wasm', cache);
  const tsSecond = await run(settle, 'typescript');
  for (const other of [wasm, wasmSecond, tsSecond]) {
    const difference = mm(compare(ts.p, other.p));
    if (difference.max !== 0 || ts.steps !== other.steps) {
      throw new Error(`Backend results differ by ${difference.max} mm or step count`);
    }
  }
  const tsMs = (ts.stepMs + tsSecond.stepMs) / 2;
  const wasmMs = (wasm.stepMs + wasmSecond.stepMs) / 2;
  console.log(settle ? 'Preview mean' : 'Full mean', { tsMs, wasmMs, wasmSpeedup: tsMs / wasmMs });
  return { p: wasm.p, stepMs: wasmMs };
}

const preview = await benchmark(true);
const full = await benchmark(false);
console.log({ speedup: full.stepMs / preview.stepMs, positionDifferenceMm: mm(compare(preview.p, full.p)) });
