// node scripts/drape-gpu-bench.mjs [garment-key] [coarse-regions, default 64] [reuse-iterations] [dispatch|layout|vectors|rows|stripes|smooth|smoothR|adaptive|adaptiveR|warm|warmR|levels|levelsR|patches|patchesR|resident|residentR|assembly|assemblyR]
// assembly and assemblyR measure GPU membrane and hinge Hessians using
// captured external terms, gradients and f64 preconditioner inputs.
// The hybrid variant switches to GPU assembly after sewing. Static
// topology setup, initial WASM assembly and validation readback are
// excluded from timings. These are linear-solve replays, not frame times.
// resident and residentR compare re-uploading the cached hierarchy to
// retaining GPU buffers across three successive systems. Append holdout.
// patches and patchesR compare rebuilding the middle level against
// reusing it for the lifetime of the coarse partition (up to 3 solves).
// Examples: muller-two-button-jacket-sleeved 64 288 patches
//           muller-basic-waistcoat 32 224 patchesR holdout
// levels and levelsR add an intermediate patch correction to the
// adaptive striped V-cycle. Append holdout for the alternate windows.
// warm and warmR replay adaptive solves from zero, the previous GPU
// direction, and its energy-minimising multiple. Append holdout as below.
// adaptive and adaptiveR compare a fixed weighted solve with early stopping.
// Append holdout to either to sample steps 1, 2 and 5 instead of 0, 3 and 7.
// Examples: muller-two-button-jacket-sleeved 64 288 adaptive
//           muller-basic-waistcoat 32 224 adaptiveR
// smooth (translation) and smoothR (rotation) test stronger smoothing
// on the striped layout. Optional trailing budgets set the number of PCG
// iterations for a weighted single sweep and two sweeps respectively.
// e.g. muller-basic-waistcoat 32 192 smoothR 160 112
// Append stripes to also interleave the sorted blocks in 32-row slices.
// Append rows to compare CSR order and workgroup-local length sorting.
// Separate PCG vector planes are the default. Append vectors for an
// interleaved baseline against the same fused kernel with separate planes.
// Append layout to compare padded and compact sparse blocks, both fused.
// Append dispatch to compare separate and fused GPU reductions using
// the delayed cache policy, with the same PCG budget for both.
// Supply a fixed PCG iteration budget (e.g. 320) to compare fresh and
// cached V-cycles over three consecutive assemblies at each sample point.
// Age zero includes building and storing the cache. Later solves still
// upload the cached data and always refresh the fine matrix and smoother.
// Delayed estimates use fresh solves for the window starting at step zero.
// Replay the same Newton systems on WASM and WebGPU without feeding the
// approximate GPU solution into the viewer. The Vite hook is benchmark-only.
// GPU labels give vertices per Jacobi patch or a two-level V-cycle (V translates each
// region, R adds infinitesimal rotation around its centroid), then
// PCG iterations. packMs includes aggregation and the coarse inverse. It is
// included in ms, as are group selection, numerical setup and transfer.
// maxErrorMm compares individual Newton coordinates, before line search.
import { installAssembly } from './drape-gpu-assembly.mjs';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { readFile } from 'node:fs/promises';

const shader = await readFile(new URL('./drape-pcg.wgsl', import.meta.url), 'utf8');
const expandCode = await readFile(new URL('./drape-expand.wgsl', import.meta.url), 'utf8');
const garment = process.argv[2] ?? 'muller-two-button-jacket-sleeved';
const regionCount = Number(process.argv[3] ?? 64);
if (!Number.isInteger(regionCount) || regionCount < 1 || regionCount > 128)
  throw Error('Expected a coarse region count from 1 to 128');
const budget = Number(process.argv[4] ?? 0);
if (!Number.isInteger(budget) || budget < 0 || budget > 1024)
  throw Error('Expected an iteration budget from 1 to 1024 or 0 for the standard sweep');
const compare = process.argv[5] ?? '';
if (!['', 'dispatch', 'layout', 'vectors', 'rows', 'stripes', 'smooth', 'smoothR', 'adaptive', 'adaptiveR', 'warm', 'warmR', 'levels', 'levelsR', 'patches', 'patchesR', 'resident', 'residentR', 'assembly', 'assemblyR'].includes(compare)) throw Error('Expected dispatch, layout, vectors, rows, stripes, smooth, smoothR, adaptive, adaptiveR, warm, warmR, levels, levelsR, patches, patchesR, resident, residentR, assembly or assemblyR');
if (compare && !budget) throw Error('GPU comparison requires a fixed iteration budget');
const smoothCounts = [Number(process.argv[6] ?? Math.ceil(0.75 * budget)),
  Number(process.argv[7] ?? Math.ceil(0.5 * budget))];
if (compare.startsWith('smooth') && smoothCounts.some(n => !Number.isInteger(n) || n < 1 || n > 1024))
  throw Error('Expected smoothing iteration counts from 1 to 1024');
const assembling = compare.startsWith('assembly');
const holdout = (assembling || compare.startsWith('adaptive') || compare.startsWith('warm') || compare.startsWith('levels') || compare.startsWith('patches') || compare.startsWith('resident')) && process.argv[6] === 'holdout';
const server = await createServer({
  server: { host: '127.0.0.1', watch: null, hmr: false },
  plugins: [{
    name: 'capture-newton-systems', enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/drape/newton.ts')) return;
      const before = 'if (assemble) matrix.factor(';
      if (!code.includes(before)) throw Error('Newton factorisation hook changed');
      return code.replace(before, `
        // Capture sewing, release and settling once each. Reused factors
        // have no fresh matrix, so take the next assembled system.
        const samples = globalThis.systems ??= [];
        const span = ${budget ? 3 : 1};
        const age = samples.length % span;
        if (assemble && matrix.factorisations >= 1 && steps >= ${holdout ? '[1, 2, 5]' : '[0, 3, span > 1 ? 7 : 10]'}[Math.floor(samples.length / span)]) {
          const saved = matrix.values.slice(), load = grad.slice();
          let external;
          if (${assembling}) {
            // Replay only external terms into cleared storage. Restore
            // both the original matrix and gradient before factorisation.
            matrix.clear();
            vertexEnergy(X, ph, true, true);
            contact(X, true, true);
            springs(0, X, ph, true, true);
            const diagonal = new Float64Array(9*n);
            for (let i=0; i<n; i++) {
              const b = 9*matrix.start[i];
              diagonal.set(matrix.values.subarray(b,b+9),9*i);
            }
            const springBlocks = new Set([...stitchSlots,...tieSlots,...bastingSlots].map(s=>s>>2));
            external = {
              faces, hinges, faceSlots, hingeSlots, dinv, weight, diagonal,
              springs: Array.from(springBlocks,b=>[b,matrix.values[9*b]]),
              material: [cloth.mu, cloth.lm, cloth.threads ?? 0, THREAD_ONSET],
              bend: hingeWeight.slice(),
            };
            matrix.values.set(saved);
            grad.set(load);
          }
          samples.push({
            matrix, age, settling: steps * timestep >= schedule.sew, iteration: it, step: steps, number: matrix.factorisations + 1,
            values: saved, rhs: load, external, points: X.slice(),
          });
        }
        ${before}`);
    },
  }],
});
try {
  await server.listen();
  const args = process.platform === 'darwin' ? ['--use-angle=metal', '--enable-unsafe-webgpu'] : [];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage();
    page.on('pageerror', error => console.error(error.message));
    await page.goto(new URL('/drape.html#' + garment, server.resolvedUrls.local[0]).href);
    await page.locator('#startup').waitFor({ state: 'detached', timeout: 60000 });
    await page.locator('#fitting-room').uncheck();
    await page.locator('#run').click();
    await page.waitForFunction(() => document.querySelector('#readout')?.textContent.includes('settled:'),
      null, { timeout: 120000 });
    const worker = page.workers().find(w => w.url().includes('newtonWorker.ts'));
    if (!worker) throw Error('No active Newton worker');
    if (assembling) await worker.evaluate(installAssembly, await readFile(new URL('./drape-assemble.wgsl', import.meta.url), 'utf8'));
    const result = await worker.evaluate(replay, { code: shader, expandCode, regionCount, budget, compare, smoothCounts });
    console.log(garment, result.adapter, regionCount, 'coarse regions');
    console.table(result.rows);
    if (budget) {
      const summary = [];
      function summarise(backend, samples) {
        const mean = key => (samples.reduce((total, row) => total + Number(row[key]), 0) / samples.length).toFixed(2);
        summary.push({ backend, systems: samples.length,
          ...(assembling && samples[0].uploadKB ? { assembled: samples.filter(row => row.matrixError !== '-').length } : {}),
          ...(samples[0].uploadKB ? { meanKiB: mean('uploadKB'), samePattern: samples.filter(row => row.same).length } : {}),
          ...(samples[0].hit !== undefined ? { hits: samples.filter(row => row.hit).length } : {}),
          ...(samples[0].iterations ? { meanIterations: mean('iterations') } : {}), meanMs: mean('ms'), meanPackMs: mean('packMs'),
          worstMm: Math.max(...samples.map(row => row.maxErrorMm)), misses: samples.filter(row => row.miss).length });
      }
      for (const backend of new Set(result.rows.map(row => row.backend))) {
        const samples = result.rows.filter(row => row.backend === backend);
        summarise(backend, samples);
        // Estimate a delayed start from the paired measurements. Switch
        // only at window boundaries so the first cache build is included.
        if (backend.includes(' cached')) {
          const fresh = backend.replace(' cached', '');
          let reuse = false;
          summarise(backend.replace(' cached', ' delayed'), samples.map(row => {
            if (!row.age) reuse = row.step > 0;
            return reuse ? row : result.rows.find(r => r.factor === row.factor && r.backend === fresh);
          }));
        }
      }
      console.table(summary);
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}

// Runs in the actual solver worker, after settling. No GPU or CPU solver
// state from this experiment is subsequently used for simulation.
async function replay({ code, expandCode, regionCount, budget, compare, smoothCounts }) {
  if (!self.systems?.length) throw Error('No captured systems');
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter || adapter.info.isFallbackAdapter) throw Error('A hardware WebGPU adapter is required');
  const device = await adapter.requestDevice();
  const rows = [];
  try {
    const module = device.createShaderModule({ code });
    const compilation = await module.getCompilationInfo();
    for (const m of compilation.messages) {
      if (m.type === 'error') throw Error('WGSL line ' + m.lineNum + ' ' + m.message);
    }
    const layout = device.createBindGroupLayout({ entries: Array.from({ length: 8 }, (_, binding) => ({
      binding, visibility: GPUShaderStage.COMPUTE,
      buffer: { type: binding < 4 ? 'read-only-storage' : 'storage' },
    })) });
    const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] });
    const variants = new Map();
    const coarsePasses = ['smoothResidual', 'restrictResidual', 'coarseSolve'];
    const iteration = ['multiply', 'stepSize', 'update', 'ratio', 'direction'];
    const widths = [1, 2, 4]; // Each must divide the 128-lane workgroup.
    const maxWidth = Math.max(...widths);
    const warm = compare.startsWith('warm');
    const assembling = compare.startsWith('assembly');
    const createAssembly = assembling ? await self.createAssembly(device) : null;
    const residency = assembling || compare.startsWith('resident');
    const expand = residency ? await device.createComputePipelineAsync({
      layout: 'auto', compute: { module: device.createShaderModule({ code: expandCode }), entryPoint: 'expand' },
    }) : null;
    const patches = residency || compare.startsWith('patches');
    const levels = patches || compare.startsWith('levels');
    const middleWeight = name => (patches || (levels && name.endsWith(' three'))) ? 0.6 : 0;
    const adaptive = levels || warm || compare.startsWith('adaptive');
    const smoothing = adaptive || compare === 'smooth' || compare === 'smoothR';
    const base = compare.endsWith('R') ? 'R' : 'V';
    const weights = name => {
      if (name.endsWith(' twice')) return [0.30, 1.22];
      if (adaptive || name.endsWith(' weighted')) return [0.60, 0];
      return [0.33, 0];
    };
    const methods = budget ? ['V', 'R'] : [...widths, 'V', 'R'];
    const alternate = ({ layout: 'compact', vectors: 'planar', rows: 'sorted', stripes: 'striped' })[compare] ?? '';
    const kernels = assembling ? [base + ' resident', base + ' assembly', base + ' hybrid'] :
      residency ? [base + ' upload', base + ' resident'] :
      patches ? [base + ' rebuild', base + ' reuse'] :
      levels ? [base + ' two', base + ' three'] :
      warm ? [base + ' cold', base + ' previous', base + ' projected'] :
      adaptive ? [base + ' fixed', base + ' adaptive'] : smoothing ? [base, base + ' weighted', base + ' twice'] : alternate ? [...methods, 'V ' + alternate, 'R ' + alternate] : methods;
    const sortRows = smoothing || compare === 'rows' || compare === 'stripes';
    for (const method of compare === 'layout' || sortRows ? kernels : methods) {
      const multigrid = typeof method === 'string';
      const compact = multigrid && method.endsWith(' compact');
      const striped = smoothing || (multigrid && method.endsWith(' striped'));
      const [damping, second] = multigrid ? weights(method) : [0.33, 0];
      const scheduled = striped || (multigrid && method.endsWith(' sorted'));
      const rigid = multigrid && method.startsWith('R');
      const width = multigrid ? 1 : method;
      const pipelines = {};
      const extra = multigrid ? [...coarsePasses, 'initialCorrection', 'correction'] : [];
      if (levels && middleWeight(method)) extra.push('middleSolve');
      if (second) extra.push('extraSweep', 'extraCorrection');
      if (compare) extra.push('fusedUpdate', 'fusedDirection');
      for (const entryPoint of ['initialise', 'initialRho', ...iteration, ...extra]) {
        pipelines[entryPoint] = await device.createComputePipelineAsync({
          layout: pipelineLayout, compute: { module, entryPoint, constants: { width, multigrid, rigid, compact, scheduled, striped, damping, second, middleWeight: middleWeight(method) } },
        });
      }
      variants.set(method, pipelines);
    }
    const cache = new Map();
    let middleCache, gpu;
    function releaseGPU() {
      if (!gpu) return;
      gpu.cloth?.destroy();
      for (const buffer of [...gpu.buffers, gpu.lower, gpu.targets]) buffer.destroy();
      gpu = undefined;
    }
    const history = new Map();
    if (budget && self.systems.length !== 9) throw Error('Incomplete Newton sequence at steps ' + self.systems.map(s => s.step));
    let delayed = false;
    for (const sample of self.systems) {
      if (!sample.age) {
        releaseGPU();
        cache.clear();
        middleCache = undefined;
        history.clear();
        delayed = sample.step > 0;
      }
      await measure(sample, delayed);
    }
    releaseGPU();
    return { adapter: [adapter.info.vendor, adapter.info.architecture].join(' '), rows };

    async function measure({ matrix, number, step, age, iteration: newton, values, rhs, points, external, settling }, delayed) {
      const { n, start, position, rows: rowIds } = matrix;
      const median = times => times.sort((a, b) => a - b)[Math.floor(times.length / 2)];
      const wasm = [];
      let reference;
      for (let i = 0; i < 7; i++) {
        matrix.values.set(values);
        const t = performance.now();
        matrix.factor(() => matrix.values.set(values));
        const solution = matrix.solve(rhs);
        if (i >= 2) wasm.push(performance.now() - t);
        reference = solution.slice();
      }

      // Optimistic GPU baseline: cache an exact sparsity pattern per sample.
      // Signed 1-based block IDs encode whether to transpose the lower block.
      const adjacency = Array.from({ length: n }, () => []);
      for (let k = 0; k < n; k++) {
        for (let b = start[k]; b < start[k + 1]; b++) {
          let nonzero = false;
          for (let j = 0; j < 9; j++) if (values[9 * b + j] !== 0) nonzero = true;
          if (!nonzero) continue;
          const r = rowIds[b];
          adjacency[r].push([k, b + 1]);
          if (r !== k) adjacency[k].push([r, -b - 1]);
        }
      }
      const regions = Math.min(regionCount, n);
      const offsets = new Uint32Array(2 * n + 2 + regions);
      const region = offsets.subarray(n + 1, 2 * n + 1);
      const starts = offsets.subarray(2 * n + 1);
      for (let k = 0; k < n; k++) offsets[k + 1] = offsets[k] + adjacency[k].length;
      const columns = new Uint32Array(offsets[n] + 4 * n);
      // Keep the patch permutation after the CSR indices so all variants
      // fit the same eight storage bindings.
      const order = columns.subarray(offsets[n], offsets[n] + n);
      const arms = new Float32Array(columns.buffer, order.byteOffset + order.byteLength, 3 * n);
      const centre = new Float64Array(3 * regions);
      const sources = new Int32Array(offsets[n]);
      let index = 0;
      for (const entries of adjacency) for (const [col, source] of entries) {
        columns[index] = col;
        sources[index++] = source;
      }
      const packed = new Float32Array(12 * sources.length);
      const inverse = new Float32Array(12 * Math.max(n * maxWidth, n + 4 * regions * regions + (levels ? n : 0)));
      const input = new Float32Array(4 * n);
      const output = new Float64Array(rhs.length);
      const groups = Math.ceil(n / 128);
      const { STORAGE, COPY_DST, COPY_SRC, MAP_READ } = GPUBufferUsage;
      const schedule = new Uint32Array(sortRows ? n : 0);
      const sliceStart = new Uint32Array(smoothing || compare === 'stripes' ? n : 0);
      const keys = new Uint32Array(128);
      function scheduleRows() {
        // Sort within each group by nonzero block count, breaking ties
        // by lane to retain locality. Leave the CSR and coarse basis intact.
        for (let base = 0; base < n; base += 128) {
          const size = Math.min(128, n - base);
          for (let lane = 0; lane < size; lane++) {
            const i = base + lane;
            keys[lane] = 128 * (offsets[i+1] - offsets[i]) + lane;
          }
          keys.subarray(0, size).sort();
          for (let lane = 0; lane < size; lane++) schedule[base + lane] = base + (keys[lane] & 127);
        }
      }
      function sliceRows() {
        let next = 0;
        for (let base = 0; base < n; base += 32) {
          const end = Math.min(n, base + 32);
          for (let k = base; k < end; k++) sliceStart[k] = next + k - base;
          const longest = schedule[end - 1];
          next += 32 * (offsets[longest + 1] - offsets[longest]);
        }
        return next;
      }
      // Size scratch buffers once. Both sorting and slice construction
      // are repeated inside the timed path, along with the index upload.
      if (sliceStart.length) scheduleRows();
      const capacity = sliceStart.length ? sliceRows() : 0;
      const neighbours = new Uint32Array(capacity);
      const stripes = new Float32Array(12 * capacity);
      const middle = new Uint32Array(levels ? 2*n + 1 : 0);
      const members = middle.subarray(0, n);
      const boundaries = middle.subarray(n);
      const patchId = new Int32Array(levels ? n : 0);
      let patchCount = 0;
      const indexBytes = middle.byteLength + columns.byteLength + neighbours.byteLength + sliceStart.byteLength + schedule.byteLength;
      const sizes = [offsets.byteLength, indexBytes, Math.max(packed.byteLength, stripes.byteLength),
        inverse.byteLength, (n + 2 * regions) * (levels ? 80 : 64), input.byteLength, groups * 4, 20];
      function allocate(retain) {
        const buffers = sizes.map((bytes, binding) => {
          const size = retain && (binding === 1 || binding === 2) ? 2 ** Math.ceil(Math.log2(bytes)) : bytes;
          return device.createBuffer({ size, usage: STORAGE | COPY_DST | (binding === 5 ? COPY_SRC : 0) });
        });
        const bind = device.createBindGroup({ layout, entries: buffers.map((buffer, binding) =>
          ({ binding, resource: { buffer } })) });
        if (!retain) return { buffers, bind, matrix };
        const space = Math.floor(buffers[2].size / 48);
        const lower = device.createBuffer({ size: 36*space, usage: STORAGE | COPY_DST | COPY_SRC });
        const targets = device.createBuffer({ size: 4*(1+2*space), usage: STORAGE | COPY_DST });
        const scatter = device.createBindGroup({ layout: expand.getBindGroupLayout(0),
          entries: [lower, targets, buffers[2]].map((buffer, binding) => ({ binding, resource: { buffer } })) });
        return { buffers, bind, matrix, lower, targets, scatter };
      }
      const fresh = allocate(false);
      const readback = device.createBuffer({ size: input.byteLength * (adaptive ? 2 : 1), usage: COPY_DST | MAP_READ });
      if (residency && (!gpu || gpu.matrix !== matrix || sizes.some((size,i) => size > gpu.buffers[i].size))) {
        releaseGPU();
        gpu = allocate(true);
      }
      // A fixed sparsity pattern is normally prepared outside the timing.
      // In the residency comparison charge both paths for every index upload.
      if (!residency) {
        device.queue.writeBuffer(fresh.buffers[0], 0, offsets.subarray(0, n + 1));
        device.queue.writeBuffer(fresh.buffers[1], 0, columns.subarray(0, offsets[n]));
      }
      const last = gpu?.pattern;
      function samePattern() {
        if (!last || last.number + 1 !== number || last.sources.length !== sources.length) return false;
        // Signed original block IDs identify both endpoints in this matrix.
        for (let j = 0; j < sources.length; j++) if (last.sources[j] !== sources[j]) return false;
        return true;
      }
      if (assembling && !samePattern()) {
        gpu.cloth?.destroy();
        gpu.cloth = createAssembly(gpu.lower, sources, matrix, external);
      }
      const useAssembly = name => assembling && (name.endsWith(' assembly') || (settling && name.endsWith(' hybrid')));
      let matrixError;
      // Diagnostic only. Never infer unchanged numeric blocks from sparsity.
      let changed = 0;
      if (last) for (const src of sources) {
        const b = 9 * (Math.abs(src)-1);
        for (let i = b; i < b+9; i++) if (values[i] !== last.values[i]) { changed++; break; }
      }
      const used = new Uint8Array(n);
      const strength = new Float64Array(sources.length);
      const scale = new Float64Array(n);
      const lower = new Float64Array((3 * Math.max(maxWidth, 2 * regions)) ** 2);
      const work = new Float64Array(3 * Math.max(maxWidth, 2 * regions));
      const distance = new Uint32Array(n);
      const queue = new Uint32Array(n);
      const cursor = new Uint32Array(regions);


      // Score couplings relative to the two diagonal blocks. Grow each
      // patch along its strongest unused edge, starting with the first
      // unassigned vertex. Disconnected leftovers form independent blocks.
      function group(width) {
        used.fill(0);
        for (let k = 0; k < n; k++) {
          const d = 9 * start[k];
          scale[k] = 1 / (values[d] + values[d + 4] + values[d + 8]);
        }
        for (let k = 0; k < n; k++) for (let j = offsets[k]; j < offsets[k+1]; j++) {
          const b = 9 * (Math.abs(sources[j]) - 1);
          let norm = 0;
          for (let i = 0; i < 9; i++) norm += values[b+i] ** 2;
          strength[j] = norm * scale[k] * scale[columns[j]];
        }
        let next = 0;
        for (let i = 0; i < n; i++) {
          let best = -1, score = 0;
          for (let t = i - i % width; t < i; t++) {
            const v = order[t];
            for (let j = offsets[v]; j < offsets[v+1]; j++) {
              if (!used[columns[j]] && strength[j] > score) {
                best = columns[j];
                score = strength[j];
              }
            }
          }
          if (best < 0) {
            while (used[next]) next++;
            best = next;
          }
          used[best] = 1;
          order[i] = best;
        }
      }

      // Factor each small principal submatrix in double precision. Solve
      // against unit vectors to pack its inverse as WGSL column-major blocks.
      function invertGroups(width) {
        group(width);
        for (let base = 0; base < n; base += width) {
          const size = Math.min(width, n - base);
          const dim = 3 * size;
          lower.fill(0, 0, dim * dim);
          for (let i = 0; i < size; i++) {
            const row = order[base+i];
            for (let j = offsets[row]; j < offsets[row+1]; j++) {
              let col = 0;
              while (col <= i && order[base+col] !== columns[j]) col++;
              if (col > i) continue;
              const b = 9 * (Math.abs(sources[j]) - 1);
              for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
                lower[(3*i+r)*dim + 3*col+c] = values[b + (sources[j] > 0 ? 3*r+c : 3*c+r)];
              }
            }
          }
          invert(dim, base * width, width);
        }
      }

      // Write the inverse of the symmetric lower triangle into a block
      // row of either the fine patch table or the dense coarse matrix.
      function invert(dim, out, stride) {
        for (let r = 0; r < dim; r++) for (let c = 0; c <= r; c++) {
          let d = lower[r*dim+c];
          for (let k = 0; k < c; k++) d -= lower[r*dim+k] * lower[c*dim+k];
          if (r === c && !(d > 0)) throw Error('Non-positive patch pivot');
          lower[r*dim+c] = r === c ? Math.sqrt(d) : d / lower[c*dim+c];
        }
        for (let c = 0; c < dim; c++) {
          for (let r = c; r < dim; r++) {
            let d = +(r === c);
            for (let k = c; k < r; k++) d -= lower[r*dim+k] * work[k];
            work[r] = d / lower[r*dim+r];
          }
          for (let r = dim - 1; r >= c; r--) {
            let d = work[r];
            for (let k = r+1; k < dim; k++) d -= lower[k*dim+r] * work[k];
            const value = work[r] = d / lower[r*dim+r];
            const i = Math.floor(r/3), j = Math.floor(c/3);
            inverse[12*(out+i*stride+j)+4*(c%3)+r%3] = value;
            inverse[12*(out+j*stride+i)+4*(r%3)+c%3] = value;
          }
        }
      }

      // Incremental multi-source BFS. Each new seed splits the region
      // farthest in graph hops from the existing seeds. The graph includes
      // stitches, but proximity in space alone never creates a connection.
      function aggregate() {
        distance.fill(n);
        for (let g = 0; g < regions; g++) {
          let seed = 0;
          for (let k = 1; k < n; k++) if (distance[k] > distance[seed]) seed = k;
          region[seed] = g;
          distance[seed] = 0;
          queue[0] = seed;
          let end = 1;
          for (let i = 0; i < end; i++) {
            const v = queue[i];
            const next = distance[v] + 1;
            for (let j = offsets[v]; j < offsets[v + 1]; j++) {
              const u = columns[j];
              if (distance[u] <= next) continue;
              distance[u] = next;
              region[u] = g;
              queue[end++] = u;
            }
          }
        }
        if (distance.includes(n)) throw Error('More disconnected components than coarse vertices');
        starts.fill(0);
        for (let i = 0; i < n; i++) starts[region[i] + 1]++;
        for (let i = 0; i < regions; i++) starts[i + 1] += starts[i];
        cursor.set(starts.subarray(0, regions));
        for (let i = 0; i < n; i++) order[cursor[region[i]]++] = i;
      }

      // Nested graph patches. Build only the diagonal 3x3 blocks of
      // Q^T A Q, where Q repeats one translation per patch. Keep this
      // basis independent of the cached coarse inverse and its ordering.
      function buildMiddle(count) {
        patchId.fill(-1);
        patchCount = 0;
        let end = 0;
        for (let seed = 0; seed < n; seed++) {
          if (patchId[seed] !== -1) continue;
          const first = end;
          boundaries[patchCount] = first;
          members[end++] = seed;
          patchId[seed] = patchCount;
          for (let p = first; p < end && end-first < 32; p++) {
            const k = members[p];
            for (let j = offsets[k]; j < offsets[k+1] && end-first < 32; j++) {
              const u = columns[j];
              if (patchId[u] !== -1 || region[u] !== region[seed]) continue;
              members[end++] = u;
              patchId[u] = patchCount;
            }
          }
          lower.fill(0, 0, 9);
          for (let p = first; p < end; p++) {
            const k = members[p];
            for (let j = offsets[k]; j < offsets[k+1]; j++) {
              if (patchId[columns[j]] !== patchCount) continue;
              const src = sources[j], b = 9 * (Math.abs(src)-1);
              const r = src > 0 ? 3 : 1, c = 4-r;
              lower[0] += values[b];
              lower[3] += values[b+r];
              lower[4] += values[b+4];
              lower[6] += values[b+2*r];
              lower[7] += values[b+4+r];
              lower[8] += values[b+8];
            }
          }
          invert(3, n + count*count + patchCount, 1);
          patchCount++;
        }
        boundaries[patchCount] = end;
      }

      function momentArms() {
        centre.fill(0);
        for (let v = 0; v < n; v++) {
          const g = region[position[v]];
          for (let j = 0; j < 3; j++) centre[3*g+j] += points[3*v+j];
        }
        for (let v = 0; v < n; v++) {
          const k = position[v], g = region[k];
          for (let j = 0; j < 3; j++) {
            arms[3*k+j] = points[3*v+j] - centre[3*g+j] / (starts[g+1] - starts[g]);
          }
        }
      }

      // Assemble P^T A P in f64. The first regions blocks translate,
      // the optional second set rotates via omega cross (point - centre).
      function coarseInverse(rigid, count) {
        aggregate();
        if (rigid) momentArms();
        const dim = 3 * count, shift = 3 * regions;
        lower.fill(0, 0, dim * dim);
        for (let v = 0; v < n; v++) {
          const row = 3 * region[v];
          for (let j = offsets[v]; j < offsets[v + 1]; j++) {
            const u = columns[j], col = 3 * region[u];
            if (!rigid && col > row) continue;
            const b = 9 * (Math.abs(sources[j]) - 1);
            const stride = sources[j] > 0 ? 1 : 3;
            for (let r = 0; r < 3; r++) {
              const start = b + r * (4 - stride);
              const x = values[start], y = values[start+stride], z = values[start+2*stride];
              const t = (row+r)*dim + col;
              lower[t] += x;
              lower[t+1] += y;
              lower[t+2] += z;
              if (!rigid) continue;
              // Only the lower triangle is factored. Accumulate both
              // rotation-translation and rotation-rotation blocks.
              const a = (r+1)%3, c = (r+2)%3;
              const i1 = (shift+row+a)*dim + col, i2 = (shift+row+c)*dim + col;
              const f = arms[3*v+c], h = -arms[3*v+a];
              const X = arms[3*u], Y = arms[3*u+1], Z = arms[3*u+2];
              const rx = Y*z-Z*y, ry = Z*x-X*z, rz = X*y-Y*x;
              lower[i1] += f*x; lower[i1+1] += f*y; lower[i1+2] += f*z;
              lower[i2] += h*x; lower[i2+1] += h*y; lower[i2+2] += h*z;
              lower[i1+shift] += f*rx; lower[i1+shift+1] += f*ry; lower[i1+shift+2] += f*rz;
              lower[i2+shift] += h*rx; lower[i2+shift+1] += h*ry; lower[i2+shift+2] += h*rz;
            }
          }
        }
        invert(dim, n, count);
      }

      const tight = compare === 'layout' ? new Float32Array(36 * Math.ceil(sources.length / 4)) : null;

      function packCompact() {
        for (let j = 0; j < sources.length; j++) {
          const source = sources[j], b = 9 * (Math.abs(source) - 1);
          const tile = (j >>> 2) * 36, lane = j & 3, t = tile + 8 * lane;
          const r = source > 0 ? 3 : 1, c = 4 - r;
          tight[t] = values[b];
          tight[t+1] = values[b+r];
          tight[t+2] = values[b+2*r];
          tight[t+3] = values[b+c];
          tight[t+4] = values[b+4];
          tight[t+5] = values[b+4+r];
          tight[t+6] = values[b+2*c];
          tight[t+7] = values[b+4+c];
          tight[tile+32+lane] = values[b+8];
        }
      }

      function packPadded() {
        for (let j = 0; j < sources.length; j++) {
          const source = sources[j], b = 9 * (Math.abs(source) - 1);
          const t = 12 * j, r = source > 0 ? 3 : 1, c = 4 - r;
          packed[t] = values[b];
          packed[t+1] = values[b+r];
          packed[t+2] = values[b+2*r];
          packed[t+4] = values[b+c];
          packed[t+5] = values[b+4];
          packed[t+6] = values[b+4+r];
          packed[t+8] = values[b+2*c];
          packed[t+9] = values[b+4+c];
          packed[t+10] = values[b+8];
        }
      }

      // Reuse the scatter map only if the signed source list matches.
      // Build it from the same stripe ordering used by the full upload.
      const unique = (sources.length + n) / 2;
      const triangle = new Float32Array(residency ? 9 * unique : 0);
      const destinations = new Uint32Array(residency ? 1 + 2 * unique : 0);
      const lookup = new Uint32Array(residency ? values.length / 9 : 0);
      const gather = new Uint32Array(residency ? unique : 0);
      function packTriangle(reuseRows, assemble) {
        if (!reuseRows) {
          sliceRows();
          let count = 0;
          for (let j = 0; j < sources.length; j++) if (sources[j] > 0) {
            const block = sources[j] - 1;
            lookup[block] = count;
            gather[count++] = 9 * block;
          }
          if (count !== unique) throw Error('Invalid lower triangle size');
          destinations[0] = count;
          for (let k = 0; k < n; k++) {
            const i = schedule[k];
            let target = sliceStart[k];
            for (let j = offsets[i]; j < offsets[i+1]; j++, target += 32) {
              neighbours[target] = columns[j];
              const src = sources[j], pair = 1 + 2 * lookup[Math.abs(src)-1];
              destinations[pair + (src < 0 ? 1 : 0)] = target;
              if (columns[j] === i) destinations[pair+1] = target;
            }
          }
        }
        if (assemble) return;
        const indices = reuseRows ? last.gather : gather;
        for (let i = 0; i < unique; i++) {
          const b = indices[i];
          for (let j = 0; j < 9; j++) triangle[9*i+j] = values[b+j];
        }
      }

      function packStripes() {
        sliceRows();
        for (let k = 0; k < n; k++) {
          const i = schedule[k];
          let target = sliceStart[k];
          for (let j = offsets[i]; j < offsets[i+1]; j++, target += 32) {
            neighbours[target] = columns[j];
            const t = 4 * ((target >>> 5) * 96 + (target & 31));
            const source = sources[j], b = 9 * (Math.abs(source) - 1);
            const r = source > 0 ? 3 : 1, c = 4 - r;
            stripes[t] = values[b];
            stripes[t+1] = values[b+r];
            stripes[t+2] = values[b+2*r];
            stripes[t+128] = values[b+c];
            stripes[t+129] = values[b+4];
            stripes[t+130] = values[b+4+r];
            stripes[t+256] = values[b+2*c];
            stripes[t+257] = values[b+4+c];
            stripes[t+258] = values[b+8];
          }
        }
      }

      // Solve A delta = b - A x0. Form the residual in double precision
      // using only nonzero blocks, then add x0 back after GPU readback.
      const prior = warm ? new Float64Array(rhs.length) : null;
      const product = warm ? new Float64Array(rhs.length) : null;
      const adjusted = warm ? new Float64Array(rhs.length) : null;
      function project(entry, rescale) {
        if (entry.matrix !== matrix || entry.factor + 1 !== number) throw Error('Nonconsecutive warm start');
        const x = entry.x;
        for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) prior[3*position[k]+j] = x[3*k+j];
        for (let k = 0; k < n; k++) {
          let ax = 0, ay = 0, az = 0;
          for (let j = offsets[k]; j < offsets[k+1]; j++) {
            const src = sources[j], b = 9 * (Math.abs(src)-1), u = 3 * columns[j];
            const r = src > 0 ? 3 : 1, c = 4-r;
            const a = prior[u], d = prior[u+1], e = prior[u+2];
            ax += values[b]*a + values[b+c]*d + values[b+2*c]*e;
            ay += values[b+r]*a + values[b+4]*d + values[b+4+c]*e;
            az += values[b+2*r]*a + values[b+4+r]*d + values[b+8]*e;
          }
          product[3*k] = ax;
          product[3*k+1] = ay;
          product[3*k+2] = az;
        }
        let scale = 1;
        if (rescale) {
          // Minimise 0.5 (s x)^T A (s x) - b^T (s x) over scalar s.
          let dot = 0, energy = 0;
          for (let i = 0; i < x.length; i++) {
            dot += x[i]*rhs[i];
            energy += prior[i]*product[i];
          }
          scale = energy > 0 && Number.isFinite(dot/energy) ? dot/energy : 0;
        }
        for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) {
          adjusted[3*k+j] = rhs[3*k+j] - scale*product[3*position[k]+j];
        }
        return scale;
      }

      function pack(width, compact, striped, load, resident, reuseRows, assemble) {
        if (resident) packTriangle(reuseRows, assemble);
        else if (striped) packStripes();
        else if (compact) packCompact();
        else packPadded();
        for (let k = 0; k < n; k++) {
          for (let j = 0; j < 3; j++) input[4 * position[k] + j] = load[3 * k + j];
        }
        if (width > 1) return invertGroups(width);
        for (let k = 0; k < n; k++) {
          order[k] = k;
          // Block Jacobi preconditioner. Invert the symmetric diagonal in f64.
          const o = 9 * start[k];
          const a = values[o], b = values[o + 3], c = values[o + 6];
          const d = values[o + 4], e = values[o + 7], f = values[o + 8];
          const det = a * (d*f-e*e) + b * (c*e-b*f) + c * (b*e-c*d);
          if (!(det > 0)) throw Error('Non-positive diagonal block');
          const t = 12 * k;
          inverse[t] = (d*f-e*e) / det;
          inverse[t+1] = inverse[t+4] = (c*e-b*f) / det;
          inverse[t+2] = inverse[t+8] = (b*e-c*d) / det;
          inverse[t+5] = (a*f-c*c) / det;
          inverse[t+6] = inverse[t+9] = (b*c-a*e) / det;
          inverse[t+10] = (a*d-b*b) / det;
        }
      }

      // Keep strides in the scalar buffer so both layouts run identical
      // compiled arithmetic. Changing shader specialisation can perturb PCG.
      const separate = new Uint32Array([1, n + 2 * regions]);
      const interleaved = new Uint32Array([4, 1]);
      let validating = false;
      async function solve(variant, count, replayFixed = false) {
        const assemble = useAssembly(variant);
        const resident = assembling || (residency && variant.endsWith(' resident'));
        const { buffers, bind } = resident ? gpu : fresh;
        const intermediate = levels && middleWeight(variant) > 0;
        const early = !replayFixed && (levels || warm || (adaptive && variant.endsWith(' adaptive')));
        const seeded = warm && age && !variant.endsWith(' cold');
        const seed = seeded ? history.get(variant) : null;
        const compact = compare === 'layout' && variant.endsWith(' compact');
        const twice = smoothing && variant.endsWith(' twice');
        const fused = smoothing || !!alternate || (compare && variant.endsWith(' fused'));
        const cached = compare ? delayed :
          typeof variant === 'string' && variant.endsWith(' cached');
        const method = typeof variant === 'string' ? variant[0] : variant;
        const planar = compare !== 'vectors' || variant.endsWith(' planar');
        const striped = smoothing || (compare === 'stripes' && variant.endsWith(' striped'));
        const scheduled = striped || (compare === 'rows' && variant.endsWith(' sorted'));
        const pipelines = variants.get(compact || scheduled ? variant : method);
        const multigrid = typeof method === 'string';
        const width = multigrid ? 1 : method;
        const t = performance.now();
        const reuseRows = resident && samePattern();
        if (reuseRows) schedule.set(last.schedule);
        else if (scheduled) scheduleRows();
        const scale = seeded ? project(seed, variant.endsWith(' projected')) : 0;
        pack(width, compact, striped, seeded ? adjusted : rhs, resident, reuseRows, assemble);
        const rigid = method === 'R';
        const coarseBlocks = rigid ? 2 * regions : regions;
        // Freeze the basis together with its Galerkin inverse. The sparse
        // pattern can change, so restore only the tails after the CSR data.
        const stay = resident && cached && age > 0 && !!last;
        if (cached && age) {
          const entry = cache.get(method);
          if (entry.matrix !== matrix || entry.factor + age !== number) throw Error('Invalid coarse cache sequence');
          if (!stay || validating) {
            offsets.set(entry.partition, n + 1);
            columns.set(entry.members, offsets[n]);
            inverse.set(entry.coarse, 12 * n);
          }
        } else if (multigrid) {
          coarseInverse(rigid, coarseBlocks);
          if (cached) cache.set(method, {
            matrix, factor: number, partition: offsets.slice(n + 1),
            members: columns.slice(offsets[n], offsets[n] + (rigid ? 4 : 1) * n),
            coarse: inverse.slice(12 * n, 12 * (n + coarseBlocks * coarseBlocks)),
          });
        }
        // Both benchmark variants share the coarse partition, but only
        // the reuse variant writes this cache. Never reuse across a coarse
        // rebuild (including the initial sewing window).
        const keepMiddle = patches && cached && (residency || variant.endsWith(' reuse'));
        const hit = keepMiddle && age > 0;
        if (intermediate) {
          const first = 12 * (n + coarseBlocks * coarseBlocks);
          if (hit) {
            if (middleCache?.factor + age !== number) throw Error('Invalid intermediate cache sequence');
            patchCount = middleCache.count;
            if (!stay || validating) {
              middle.set(middleCache.indices);
              inverse.set(middleCache.blocks, first);
            }
          } else {
            buildMiddle(coarseBlocks);
            if (keepMiddle) middleCache = {
              factor: number, count: patchCount,
              indices: middle.slice(0, n + patchCount + 1),
              blocks: inverse.slice(first, first + 12 * patchCount),
              // Reference to the captured system for untimed validation only.
              source: values,
            };
          }
        }
        const packedAt = performance.now();
        let uploaded = 0;
        function upload(binding, offset, data) {
          uploaded += data.byteLength;
          device.queue.writeBuffer(buffers[binding], offset, data);
        }
        const tail = buffers[1].size - schedule.byteLength;
        if (residency && !reuseRows) upload(0, 0, offsets.subarray(0, n+1));
        if (striped) {
          const pos = tail - sliceStart.byteLength;
          if (!reuseRows) {
            upload(1, columns.byteLength, neighbours);
            upload(1, pos, sliceStart);
          }
          if (intermediate && !stay) upload(1, pos - middle.byteLength, middle.subarray(0, n + patchCount + 1));
        }
        if (scheduled && !reuseRows) upload(1, tail, schedule);
        upload(7, 12, planar ? separate : interleaved);
        if (resident) {
          if (!reuseRows) {
            device.queue.writeBuffer(gpu.targets, 0, destinations);
            uploaded += destinations.byteLength;
          }
          if (assemble) uploaded += gpu.cloth.upload(points, external);
          else {
            device.queue.writeBuffer(gpu.lower, 0, triangle);
            uploaded += triangle.byteLength;
          }
        } else upload(2, 0, striped ? stripes : compact ? tight : packed);
        if (multigrid && !stay) upload(0, region.byteOffset, offsets.subarray(n + 1));
        // Coarse membership starts immediately after the variable CSR prefix.
        if ((width > 1 || multigrid) && (!stay || last.sources.length !== sources.length))
          upload(1, order.byteOffset, stay ? cache.get(method).members : rigid ? columns.subarray(offsets[n]) : order);
        const inverseCount = stay ? n : multigrid ? n + coarseBlocks * coarseBlocks + (intermediate ? patchCount : 0) : n * width;
        upload(3, 0, inverse.subarray(0, 12 * inverseCount));
        upload(5, 0, input);
        let pass;
        let dispatches = 0;
        function dispatch(name, last = false) {
          dispatches++;
          pass.setPipeline(pipelines[name]);
          const single = name === 'initialRho' || name === 'stepSize' || name === 'ratio';
          const coarse = name === 'restrictResidual' || name === 'coarseSolve';
          pass.dispatchWorkgroups(name === 'middleSolve' ? patchCount : single ? 1 : coarse ? coarseBlocks : groups);
          if (!last && multigrid && (name === 'initialise' || name === 'update' || name === 'fusedUpdate')) {
            if (twice) dispatch('extraSweep');
            for (const stage of coarsePasses) {
              dispatch(stage);
              if (intermediate && stage === 'smoothResidual') dispatch('middleSolve');
            }
            if (twice) dispatch('extraCorrection');
            dispatch(name === 'initialise' ? 'initialCorrection' : 'correction');
          }
        }
        let iterations = 0;
        // Avoid synchronising during the large initial corrections.
        // Check every 32 steps in the final third, leaving at least
        // 16 iterations to save. Keep both snapshots in one submission.
        // The intermediate correction can reach tolerance a batch earlier.
        const firstCheck = Math.max(32, Math.ceil((2 * count / 3) / 32) * 32 - (intermediate ? 32 : 0));
        while (iterations < count) {
          const encoder = device.createCommandEncoder();
          if (resident && !iterations) {
            if (assemble) {
              gpu.cloth.encode(encoder);
              dispatches += 2;
            }
            const build = encoder.beginComputePass();
            build.setPipeline(expand);
            build.setBindGroup(0, gpu.scatter);
            build.dispatchWorkgroups(Math.ceil(unique / 128));
            build.end();
            dispatches++;
          }
          pass = encoder.beginComputePass();
          pass.setBindGroup(0, bind);
          if (!iterations) {
            dispatch('initialise');
            dispatch('initialRho');
          }
          const next = iterations ? iterations + 32 : firstCheck;
          const end = early && next <= count - 16 ? next : count;
          for (; iterations < end; iterations++) {
            if (end < count && iterations === end - 16) {
              pass.end();
              encoder.copyBufferToBuffer(buffers[5], 0, readback, input.byteLength, input.byteLength);
              pass = encoder.beginComputePass();
              pass.setBindGroup(0, bind);
            }
            if (fused) {
              dispatch('multiply');
              // Keep the next search direction alive across checkpoints.
              dispatch('fusedUpdate', iterations + 1 === count);
              if (iterations + 1 < count) dispatch('fusedDirection');
            } else {
              for (const name of iteration) dispatch(name);
            }
          }
          pass.end();
          encoder.copyBufferToBuffer(buffers[5], 0, readback, 0, input.byteLength);
          device.queue.submit([encoder.finish()]);
          await readback.mapAsync(GPUMapMode.READ, 0, input.byteLength * (end < count ? 2 : 1));
          const mapped = readback.getMappedRange(0, input.byteLength * (end < count ? 2 : 1));
          const x = new Float32Array(mapped, 0, input.length);
          // This measures drift of the Newton direction, not its true error.
          // Use only GPU iterates. The WASM reference is for scoring later.
          if (early && iterations < count) {
            const previous = new Float32Array(mapped, input.byteLength, input.length);
            let delta = 0;
            for (let i = 0; i < x.length; i += 4) {
              delta = Math.max(delta, Math.abs(x[i]-previous[i]),
                Math.abs(x[i+1]-previous[i+1]), Math.abs(x[i+2]-previous[i+2]));
            }
            // Empirical 0.0035 mm threshold, calibrated on these garments.
            if (!(1000 * delta <= 0.0035)) {
              readback.unmap();
              continue;
            }
          }
          for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) output[3*k+j] = x[4*position[k]+j];
          readback.unmap();
          if (seeded) for (let i = 0; i < output.length; i++) output[i] += scale * seed.x[i];
          break;
        }
        return { uploaded, reuseRows, hit, scale, iterations, dispatches, ms: performance.now() - t, packMs: packedAt - t };
      }

      // Recompute ||Ax-b|| / ||b|| using the original double-precision
      // blocks, independently of the GPU packing and recurrence.
      function multiply(x, patch, source = values) {
        const v = new Float64Array(rhs.length);
        const r = new Float64Array(rhs.length);
        for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) v[3*position[k]+j] = x[3*k+j];
        for (let k = 0; k < n; k++) for (let b = start[k]; b < start[k+1]; b++) {
          const row = rowIds[b];
          if (patch && patch[row] !== patch[k]) continue;
          for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
            const a = source[9*b+3*i+j];
            r[3*row+i] += a * v[3*k+j];
            if (row !== k) r[3*k+j] += a * v[3*row+i];
          }
        }
        for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) v[3*k+j] = r[3*position[k]+j];
        return v;
      }

      function residual(x, patch, load = rhs) {
        const product = multiply(x, patch);
        let norm = 0, error = 0;
        for (let i = 0; i < rhs.length; i++) {
          norm += load[i] ** 2;
          error += (product[i] - load[i]) ** 2;
        }
        return Math.sqrt(error / norm);
      }

      try {
        const label = budget ? { step, newton, factor: number, age } : { step, factor: number, vertices: n };
        rows.push({ ...label, backend: 'WASM', ms: median(wasm).toFixed(2), packMs: 0,
          residual: residual(reference).toExponential(2), maxErrorMm: 0 });
        const tested = smoothing || alternate ? kernels : compare ? ['V', 'R', 'V fused', 'R fused'] : budget ? ['V', 'R', 'V cached', 'R cached'] : methods;
        validating = true;
        for (const method of tested) await verify(method);
        validating = false;
        // Rotate the first variant to spread warm-up and load across methods.
        for (const count of budget ? [budget] : [32, 128, 192, 256, 320, 384, 512]) {
          const active = budget ? tested : count > 128 && count < 512 ? ['V', 'R'] : methods;
          const paired = new Map();
          const times = new Map(active.map(w => [w, []]));
          for (let round = 0; round < 5; round++) {
            for (let j = 0; j < active.length; j++) {
              const method = active[(round + j) % active.length];
              const samples = times.get(method);
              const iterations = adaptive || !smoothing || method === base ? count :
                smoothCounts[method.endsWith(' twice') ? 1 : 0];
              samples.push(await solve(method, iterations));
              if (round !== 4) continue;
              if (levels || warm || (adaptive && method.endsWith(' adaptive'))) {
                const stopped = samples[0].iterations;
                if (samples.some(s => s.iterations !== stopped)) throw Error('Inconsistent stopping iteration');
                // Untimed replay checks that splitting command passes preserves PCG state.
                const candidate = output.slice();
                await solve(method, stopped, true);
                if (output.some((v, i) => v !== candidate[i])) throw Error('Checkpoint changed the solution');
              }
              // Advance only after the last timed repeat. No warmup, WASM
              // reference or competing variant may seed a later system.
              if (warm && !method.endsWith(' cold')) history.set(method, { matrix, factor: number, x: output.slice() });
              if ((residency && !assembling) || (compare && !smoothing)) {
                const other = paired.get(method[0]);
                if (!other) paired.set(method[0], output.slice());
                else if (output.some((v, i) => v !== other[i])) {
                  const gap = output.reduce((m,v,i)=>Math.max(m,1000*Math.abs(v-other[i])),0);
                  throw Error('Paired output differs for ' + method + ' at factor ' + number + ' by ' + gap + ' mm');
                }
              }
              let max = 0;
              for (let i = 0; i < rhs.length; i++) max = Math.max(max, Math.abs(output[i] - reference[i]));
              if (!Number.isFinite(max)) throw Error('Non-finite PCG solution');
              rows.push({ ...label, backend: 'GPU ' + (typeof method === 'string' ? method : method + 'v') + ' ' + iterations,
                ...(assembling ? { matrixError: useAssembly(method) ? matrixError.toExponential(2) : '-' } : {}),
                ...(residency ? { uploadKB: Math.round(samples[0].uploaded / 1024), same: samples[0].reuseRows,
                  changedPct: last ? Math.round(100 * changed / sources.length) : '-' } : {}),
                ...(patches ? { hit: samples[0].hit } : {}),
                ...(warm ? { scale: +samples[0].scale.toPrecision(4) } : {}),
                ...(adaptive ? { iterations: samples[0].iterations } : {}),
                ...(compare ? { dispatches: samples[0].dispatches } : {}),
                ms: median(samples.map(t => t.ms)).toFixed(2),
                packMs: median(samples.map(t => t.packMs)).toFixed(2),
                ...(budget ? { miss: 1000 * max > 0.01 } : {}), residual: residual(output).toExponential(2), maxErrorMm: +(1000 * max).toPrecision(4) });
            }
          }
        }
      } finally {
        if (residency) gpu.pattern = { sources, schedule, values, number, gather: samePattern() ? last.gather : gather };
        for (const buffer of [...fresh.buffers, readback]) buffer.destroy();
      }

      // Independent f64 residual and correction checks in cloth order.
      function referenceCycle(z, method, stale, load) {
        const rigid = method.startsWith('R');
        const count = rigid ? 2 * regions : regions;
        const [damping, second] = weights(method);
        function sweep(x, weight) {
          const ax = multiply(x);
          for (let v = 0; v < n; v++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
            x[3*v+i] += weight * inverse[12*position[v]+4*j+i] * (load[3*v+j] - ax[3*v+j]);
          }
        }
        const restrict = fine => {
          const coarse = new Float64Array(3 * count);
          for (let v = 0; v < n; v++) for (let j = 0; j < 3; j++) {
            const k = position[v], g = region[k];
            coarse[3*g+j] += fine[3*v+j];
            const a = (j+1)%3, c = (j+2)%3;
            if (rigid) coarse[3*(regions+g)+j] += arms[3*k+a]*fine[3*v+c] - arms[3*k+c]*fine[3*v+a];
          }
          return coarse;
        };
        const pre = z.map(x => damping * x);
        if (second) sweep(pre, second);
        const az = multiply(pre);
        const remaining = load.map((v, i) => v - az[i]);
        const b = restrict(remaining);
        const coarse = new Float64Array(b.length);
        for (let i = 0; i < count; i++) for (let j = 0; j < count; j++) {
          const block = 12 * (n + i * count + j);
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
            coarse[3*i+r] += inverse[block + 4*c+r] * b[3*j+c];
          }
        }
        const e = new Float64Array(rhs.length);
        for (let v = 0; v < n; v++) for (let j = 0; j < 3; j++) {
          const k = position[v], g = region[k];
          e[3*v+j] = coarse[3*g+j];
          const a = (j+1)%3, c = (j+2)%3, w = 3*(regions+g);
          if (rigid) e[3*v+j] += coarse[w+a]*arms[3*k+c] - coarse[w+c]*arms[3*k+a];
        }
        const ae = multiply(e);
        const check = restrict(ae);
        const norm = b.reduce((s, x) => s + x*x, 0);
        const err = check.reduce((s, x, i) => s + (x - b[i]) ** 2, 0);
        // A stale inverse solves the earlier coarse system. Its application
        // is still checked against the CPU V-cycle on the current RHS.
        if (!stale && !(err <= 1e-6 * norm)) throw Error('Coarse solve relative residual ' + Math.sqrt(err / norm));
        if (middleWeight(method)) {
          // Reconstruct membership from the actual uploaded lists, even
          // when this sample never built the patches itself.
          patchId.fill(-1);
          for (let g = 0; g < patchCount; g++) {
            for (let p = boundaries[g]; p < boundaries[g+1]; p++) {
              const k = members[p];
              if (patchId[k] !== -1 || region[k] !== region[members[boundaries[g]]])
                throw Error('Invalid intermediate partition');
              patchId[k] = g;
            }
          }
          if (patchId.includes(-1)) throw Error('Incomplete intermediate partition');
          const local = new Float64Array(3 * patchCount);
          const correction = new Float64Array(rhs.length);
          for (let v = 0; v < n; v++) for (let j = 0; j < 3; j++) {
            local[3*patchId[position[v]]+j] += remaining[3*v+j];
          }
          for (let v = 0; v < n; v++) {
            const g = patchId[position[v]], off = 12*(n + count*count + g);
            for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
              correction[3*v+i] += inverse[off+4*j+i]*local[3*g+j];
            }
          }
          // Check each diagonal Galerkin block against the original
          // unpermuted matrix with cross-patch couplings excluded.
          const reused = patches && stale && (residency || method.endsWith(' reuse'));
          const applied = multiply(correction, patchId, reused ? middleCache.source : values);
          const difference = local.slice();
          for (let v = 0; v < n; v++) for (let j = 0; j < 3; j++) {
            difference[3*patchId[position[v]]+j] -= applied[3*v+j];
            e[3*v+j] += middleWeight(method) * correction[3*v+j];
          }
          const squared = a => a.reduce((s,x) => s + x*x, 0);
          if (!(squared(difference) <= 1e-6*squared(local))) throw Error('Incorrect intermediate inverse');
        }
        const result = pre.map((x, i) => x + e[i]);
        if (second) sweep(result, second);
        sweep(result, damping);
        return result;
      }

      async function verify(method) {
        const multigrid = typeof method === 'string';
        const width = multigrid ? 1 : method;
        device.pushErrorScope('validation');
        await solve(method, 32);
        if (useAssembly(method)) matrixError = await gpu.cloth.check(values);
        const error = await device.popErrorScope();
        if (error) throw Error(error.message);
        // Verify the initial residual independently against the original
        // matrix. The first increment is proportional to its preconditioned
        // value, including when the initial direction is nonzero.
        const { scale } = await solve(method, 1);
        const seed = history.get(method);
        const load = seed ? multiply(seed.x).map((v,i) => rhs[i] - scale*v) : rhs;
        if (seed) {
          const diff = adjusted.reduce((m,v,i) => Math.max(m,Math.abs(v-load[i])),0);
          if (!(diff < 1e-8 * (1 + load.reduce((m,v) => Math.max(m,Math.abs(v)),0)))) throw Error('Incorrect warm residual');
        }
        let z = new Float64Array(rhs.length);
        const patch = new Uint32Array(n);
        const vertex = new Uint32Array(n);
        for (let v = 0; v < n; v++) vertex[position[v]] = v;
        const permutation = multigrid ? Uint32Array.from({ length: n }, (_, i) => i) : order;
        for (let row = 0; row < n; row++) {
          patch[permutation[row]] = Math.floor(row / width);
          const base = row - row % width;
          for (let col = 0; col < width && base + col < n; col++) {
            const b = 12 * (row * width + col);
            for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
              z[3*vertex[permutation[row]]+i] += inverse[b+4*j+i] * load[3*vertex[permutation[base+col]]+j];
            }
          }
        }
        // Check the inverse against the original f64 matrix restricted to
        // the patches, independently of the CSR packing and shader.
        const errorNorm = residual(z, patch, load);
        if (!(errorNorm < 1e-3)) throw Error('Patch inverse relative residual ' + errorNorm);
        const dot = (a, b) => a.reduce((total, x, i) => total + x * b[i], 0);
        if (multigrid) z = referenceCycle(z, method, age && (compare ? delayed : method.endsWith(' cached')), load);
        const alpha = dot(z, load) / dot(z, multiply(z));
        const difference = output.map((v, i) => v - (seed ? scale*seed.x[i] : 0) - alpha * z[i]);
        if (!(dot(difference, difference) < 1e-8 * dot(output, output))) {
          throw Error('GPU iteration one disagrees with the f64 reference');
        }
      }
    }
  } finally {
    device.destroy();
  }
}
