/** Run with node scripts/drape-viewer-bench.mjs. Measures Run to settled
 * in Chromium, including the worker and viewer. Uses a fresh page per garment.
 * Append --profile to time the worker on three fresh pages per garment.
 * --search compares standard halving with accelerated preview backtracking.
 * --reuse compares one lagged Newton iteration after moves under 0.01
 * and 0.05 mm. Add --full-moves to test the less conservative policies.
 * Compare the position hashes across runs before interpreting timings.
 */
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { createHash } from 'node:crypto';

const search = process.argv.includes('--search');
const experiment = search || process.argv.includes('--reuse');
const profile = experiment || process.argv.includes('--profile');

// Instrument the Vite benchmark only. Record exclusive times so a
// fallback reassembly during factorisation is not counted twice.
const timers = {
  name: 'profile-newton-worker', enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('/drape/newton.ts')) return;
    // Only try the old factor once. If it stalls or fails the line
    // search, retry with a fresh Hessian without spending an iteration.
    if (search) {
      const hook = 'alpha = preview && alpha <= 1 / 8';
      if (!code.includes(hook)) throw Error('Missing backtracking hook');
      code = code.replace(hook, "alpha = globalThis.policy !== 'baseline' && preview && alpha <= 1 / 8");
    } else if (experiment) {
      code = code
      .replace('    iterations: for', '    let lag = false; const policy = globalThis.policy;\n    iterations: for')
      .replace('const assemble = it !== 0 || !reuse;', `
        const stale = lag;
        lag = false;
        const assemble = !stale && (it !== 0 || !reuse);`)
      .replace('if (pmax < TOLERANCE || !(slope < 0)) break;', `
        if (pmax < TOLERANCE || !(slope < 0)) {
          if (stale) { it--; continue; }
          break;
        }`)
      .replace('if (Et <= ceiling) {', `if (Et <= ceiling) {
        const ratio = (E-Et)/(-alpha*slope);
        if (stale && policy === 'full' && (alpha < 1 || ratio < 0.1)) { it--; continue iterations; }
        if (preview && !stale) {
          if (policy === 'full' || policy === 'damped') lag = alpha === 1 && pmax < 0.005 && ratio > 0.3 && ratio < 0.7;
          if (typeof policy === 'number') lag = alpha*pmax < policy*TOLERANCE;
        }`)
      .replace('if (alpha < 1e-4) break iterations;', 'if (alpha < 1e-4) { if (stale) { it--; continue iterations; } break iterations; }');
      for (const hook of ['const stale = lag', 'if (stale) { it--; continue;', 'const ratio = (E-Et)', 'if (stale) { it--; continue iterations;']) {
        if (!code.includes(hook)) throw Error('Missing adaptive reuse hook ' + hook);
      }
    }
    for (const [signature, label] of [
      ['function step()', "'other'"], ['function findContacts(', "'contacts'"],
      ['function evaluate(', "mode === 'energy' ? 'lineSearch' : 'assembly'"],
      ['factor(reassemble:', "this.kernel ? 'factorWasm' : 'factorTs'"],
      ['solve(b:', "'solve'"],
    ]) {
      const start = code.indexOf('\n  ' + signature);
      const open = code.indexOf('{', start);
      const close = code.indexOf('\n  }', open);
      if (start < 0 || open < start || close < open) throw Error('Missing profiling hook ' + signature);
      code = code.slice(0, open + 1) + 'const timer = beginTimer(' + label + '); try {'
        + code.slice(open + 1, close) + '\n    } finally { timer() }' + code.slice(close);
    }
    return code + `
      let parentTimer;
      function beginTimer(name) {
        const stats = globalThis.solverTimes ??= {};
        const item = stats[name] ??= { calls: 0, ms: 0 };
        const parent = parentTimer;
        const frame = parentTimer = { nested: 0 };
        const start = performance.now();
        return () => {
          const elapsed = performance.now() - start;
          item.calls++;
          item.ms += elapsed - frame.nested;
          if (parent) parent.nested += elapsed;
          parentTimer = parent;
        };
      }`;
  },
};

async function measure(browser, url, key, policy, reference) {
  const page = await browser.newPage({ viewport: { width: 760, height: 540 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error));
  try {
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype;
      for (const method of ['viewport', 'bufferData', 'bufferSubData']) {
        const original = gl[method];
        gl[method] = function (...args) {
          const stats = window.runStats;
          if (stats) {
            if (method === 'viewport') stats.draws++;
            else {
              const data = args[method === 'bufferData' ? 1 : 2];
              stats.uploadBytes += data.byteLength ?? data;
            }
          }
          return original.apply(this, args);
        };
      }
      window.Worker = class extends Worker {
        constructor(...args) {
          super(...args);
          this.addEventListener('message', ({ data }) => {
            if (data.type === 'ready') window.workerReady = true;
            const stats = window.runStats;
            if (!stats) return;
            if (data.type === 'frame') stats.frames++;
            if (data.type === 'positions') {
              stats.steps++;
              window.lastPositions = data.positions;
            }
          });
        }
        postMessage(...args) {
          if (window.runStats) window.runStats.commands++;
          return super.postMessage(...args);
        }
      };
    });
    await page.goto(new URL('/drape.html#' + key, url).href);
    await page.locator('#startup').waitFor({ state: 'detached', timeout: 60000 });
    await page.locator('#fitting-room').uncheck();
    await page.waitForFunction(() => window.workerReady);
    if (experiment) {
      const worker = page.workers().find(w => w.url().includes('newtonWorker.ts'));
      await worker.evaluate(mode => { self.policy = mode; }, policy);
    }
    await page.evaluate(() => {
      window.runStats = { draws: 0, uploadBytes: 0, commands: 0, frames: 0, steps: 0 };
      window.startedAt = performance.now();
      document.getElementById('run').click();
    });
    await page.waitForFunction(() => document.getElementById('readout').textContent.includes('settled:'), null, { timeout: 120000 });
    const { positions, ...stats } = await page.evaluate(() => ({
      elapsedMs: Math.round(performance.now() - window.startedAt),
      ...window.runStats,
      positions: Array.from(window.lastPositions),
    }));
    if (errors.length) throw errors[0];
    if (!positions.length || !positions.every(Number.isFinite)) throw new Error('Invalid final positions');
    const hash = createHash('sha256').update(Float32Array.from(positions)).digest('hex');
    if (!experiment) console.log(key, { ...stats, hash });
    if (profile) {
      const worker = page.workers().find(w => w.url().includes('newtonWorker.ts'));

      const times = await worker.evaluate(() => self.solverTimes);
      if (!times?.factorWasm || times.factorTs) throw Error('Expected WASM factorisation');
      const total = Object.values(times).reduce((sum, t) => sum + t.ms, 0);
      if (experiment) {
        let sum = 0, max = 0;
        if (reference && reference.length !== positions.length) throw Error('Mesh size changed');
        if (reference) for (let i = 0; i < positions.length; i += 3) {
          const d = 1000*Math.hypot(...[0,1,2].map(k => positions[i+k]-reference[i+k]));
          sum += d*d;
          max = Math.max(max,d);
        }
        return { positions, hash, ms: total, searchMs: times.lineSearch.ms, steps: stats.steps, factors: times.factorWasm.calls,
          trials: times.lineSearch.calls, rmsMm: Math.sqrt(3*sum/positions.length), maxMm: max };
      }
      console.table(Object.entries(times).map(([stage, t]) => ({
        stage, calls: t.calls, ms: +t.ms.toFixed(1), percent: +(100*t.ms/total).toFixed(1),
      })));
    }
    return hash;
  } finally {
    await page.close();
  }
}

const server = await createServer({ server: { host: '127.0.0.1', watch: null, hmr: false }, plugins: profile ? [timers] : [] });
try {
  await server.listen();
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const hashes = new Map();
    const references = new Map();
    const measurements = new Map();
    const policies = search ? ['baseline', 'accelerated'] : ['baseline', 1, 5];
    if (!search && process.argv.includes('--full-moves')) policies.push('full', 'damped');
    for (let run = 0; run < (profile ? 3 : 1); run++) {
      for (const key of ['muller-basic-waistcoat', 'muller-two-button-jacket-sleeved']) {
        if (experiment) {
          for (let i = 0; i < policies.length; i++) {
            const policy = policies[(i + run) % policies.length];
            const result = await measure(browser, server.resolvedUrls.local[0], key, policy, references.get(key));
            if (!references.has(key)) references.set(key, result.positions);
            const name = key + ' ' + policy;
            if (!measurements.has(name)) measurements.set(name, []);
            const samples = measurements.get(name);
            if (samples.length && samples[0].hash !== result.hash) throw Error('Changed positions for ' + name);
            samples.push(result);
          }
          continue;
        }
        const hash = await measure(browser, server.resolvedUrls.local[0], key);
        if (hashes.has(key) && hashes.get(key) !== hash) throw Error('Different positions for ' + key);
        hashes.set(key, hash);
      }
    }
    if (experiment) console.table(Array.from(measurements, ([name, samples]) => {
      const { steps, factors, trials, rmsMm, maxMm } = samples[0];
      const times = samples.map(s => Math.round(s.ms)).sort((a,b) => a-b);
      const searchMs = samples.map(s => s.searchMs).sort((a,b) => a-b);
      return { name, steps, factors, trials, lineSearchMs: +searchMs[1].toFixed(1), medianMs: times[1], minMs: times[0], maxMs: times[2],
        rmsMm: +rmsMm.toPrecision(4), maxMm: +maxMm.toPrecision(4) };
    }));
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
