import { expect, it, vi } from 'vitest';
import { createNewtonDrape, NEWTON_SCHEDULE, type NewtonSetup } from '../../src/drape/newton';
import { wasmFactor } from '../../src/drape/wasmFactor';

function create(factorBackend: NewtonSetup['factorBackend'], settle: boolean, extra: Partial<NewtonSetup> = {}) {
  const setup: NewtonSetup = {
    ...(factorBackend ? { factorBackend } : {}), settle,
    rest: Float64Array.of(0, 0, .02, 0, 0, .02, .02, .02),
    start: Float32Array.of(0, .01, 0, .02, .01, 0, 0, .01, .02, .02, .015, .02),
    faces: Uint32Array.of(0, 1, 2, 2, 1, 3),
    panelOf: new Uint16Array(4),
    stitches: [], pins: [0, 1], creaseEdges: [], distance: (_, y) => y,
    ...extra,
  };
  return createNewtonDrape(setup, {
    density: .3, mu: 30, lm: 6000, threads: 2000, bend: 2e-6, creaseStiffness: 1, stitch: 20000,
  }, NEWTON_SCHEDULE);
}

it('matches TypeScript at every step with independent WASM matrices', async () => {
  const pairs = [true, false].map(settle => ({
    ts: create('typescript', settle), wasm: create('wasm', settle),
  }));
  for (let step = 0; step < 8; step++) {
    for (const { ts, wasm } of pairs) {
      ts.step();
      wasm.step();
      const expected = await ts.positions();
      expect(expected.every(Number.isFinite)).toBe(true);
      expect(await wasm.positions()).toEqual(expected);
    }
  }
  for (const { ts, wasm } of pairs) {
    ts.destroy();
    wasm.destroy();
  }
});

it('falls back to TypeScript when the browser disables WASM', async () => {
  const ts = create('typescript', false);
  vi.stubGlobal('WebAssembly', undefined);
  try {
    const automatic = create(undefined, false);
    ts.step();
    automatic.step();
    expect(await automatic.positions()).toEqual(await ts.positions());
    automatic.destroy();
  } finally {
    vi.unstubAllGlobals();
    ts.destroy();
  }
});

it('solves multiple right-hand sides with one factor and a nonsymmetric off-diagonal block', () => {
  // A = [8I Bᵀ; B 8I]. The only Schur update goes to the last block.
  const kernel = wasmFactor(Uint32Array.of(0, 2, 3), Uint32Array.of(0, 1, 1), Uint32Array.of(0, 1), 1);
  const diagonal = [8, 0, 0, 0, 8, 0, 0, 0, 8];
  kernel.values.set([...diagonal, 1, 2, 0, 0, 1, 3, 2, 0, 1, ...diagonal]);
  kernel.updates[0] = 2;
  kernel.run();
  for (const expected of [[1, 2, 3, 4, 5, 6], [-2, 0, 1, 3, -1, 2]] as const) {
    const [a, b, c, d, e, f] = expected;
    kernel.rhs.set([
      8 * a + d + 2 * f, 8 * b + 2 * d + e, 8 * c + 3 * e + f,
      a + 2 * b + 8 * d, b + 3 * c + 8 * e, 2 * a + c + 8 * f,
    ]);
    kernel.solve();
    expected.forEach((v, i) => expect(kernel.rhs[i]).toBeCloseTo(v, 12));
  }
});

it('applies canvas bending on the first step without setting the initial wrinkle', async () => {
  const faceBending = Float32Array.of(20, 50);
  const plain = create('typescript', false);
  const canvas = create('typescript', false, { faceBending });
  const fused = create('typescript', false, { faceBending, fused: true });
  for (const d of [plain, canvas, fused]) d.step();
  expect(await canvas.positions()).not.toEqual(await plain.positions());
  expect(await canvas.positions()).toEqual(await fused.positions());
  for (const d of [plain, canvas, fused]) d.destroy();
});

it('matches WASM with turned folds and reinforced cloth', async () => {
  for (const extra of [
    { foldEdges: [[1, 2]] as const, rollAngle: Float32Array.of(0, .6, .6, 0) },
    { faceBending: Float32Array.of(20, 35), faceStiffness: Float32Array.of(2, 1) },
  ]) {
    const ts = create('typescript', false, extra);
    const wasm = create('wasm', false, extra);
    for (const d of [ts, wasm]) {
      d.step();
      if (extra.foldEdges) d.turn!(await d.positions(), Int8Array.of(-1));
    }
    for (let i = 0; i < 5; i++) {
      ts.step();
      wasm.step();
      const expected = await ts.positions();
      expect(expected.every(Number.isFinite)).toBe(true);
      expect(await wasm.positions()).toEqual(expected);
    }
    ts.destroy();
    wasm.destroy();
  }
});

it.each(['typescript', 'wasm'] as const)('shares nested target lists without dropping %s updates', backend => {
  // The full hinge connects all four vertices. Columns of depths 3, 2, 1
  // visit 6 + 3 + 1 targets, all already present in the first column.
  const d = create(backend, false);
  expect(d.diagnostics()).toMatchObject({ blockUpdates: 10, storedTargets: 6 });
  d.destroy();
});

it('applies the shared target suffix in a dense three-block solve', () => {
  // Lower block columns [0,1,2], [1,2], [2]. The second uses the last
  // target of the first. Each coordinate solves the same scalar system.
  const kernel = wasmFactor(Uint32Array.of(0, 3, 5, 6), Uint32Array.of(0, 1, 2, 1, 2, 2), Uint32Array.of(0, 2, 3), 3);
  kernel.updates.set([3, 4, 5]);
  [6, 1, 2, 7, 3, 8].forEach((value, i) => {
    for (const j of [0, 4, 8]) kernel.values[9 * i + j] = value;
  });
  kernel.rhs.set([14, 28, 42, 24, 48, 72, 32, 64, 96]);
  kernel.run();
  kernel.solve();
  [1, 2, 3, 2, 4, 6, 3, 6, 9].forEach((v, i) => expect(kernel.rhs[i]).toBeCloseTo(v, 12));

  // Reuse the same factor with both input and output in cloth order.
  kernel.setVertexOrder(Uint32Array.of(1, 2, 0));
  kernel.rhs.set([24, 48, 72, 32, 64, 96, 14, 28, 42]);
  kernel.solve();
  [2, 4, 6, 3, 6, 9, 1, 2, 3].forEach((v, i) => expect(kernel.rhs[i]).toBeCloseTo(v, 12));
});

it.each([false, true])('recovers all nine entries of a nonsymmetric Schur update exactly (packed %s)', packed => {
  // Construct A = LLᵀ with identity diagonal blocks and integer off-diagonals.
  // Unlike a diagonal target, block (2,1) needs both halves of the product.
  const kernel = wasmFactor(Uint32Array.of(0, 3, 5, 6), Uint32Array.of(0, 1, 2, 1, 2, 2),
    Uint32Array.of(0, 2, 3), 3, 0, 0, packed ? Uint8Array : Uint32Array);
  expect(kernel.updates.byteLength).toBe(packed ? 3 : 12);
  kernel.updates.set(packed ? [0, 1, 0] : [3, 4, 5]);
  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const p = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const q = [2, 3, -1, 4, -2, 7, 5, 6, 8];
  const r = [-3, 7, 1, 5, -4, 9, 2, 8, 6];
  function addProduct(base: number[], a: number[], b: number[]) {
    return base.map((v, index) => {
      const i = 3 * Math.floor(index / 3), j = 3 * (index % 3);
      for (let k = 0; k < 3; k++) v += a[i + k]! * b[j + k]!;
      return v;
    });
  }
  kernel.values.set([
    ...identity, ...p, ...q, ...addProduct(identity, p, p),
    ...addProduct(r, q, p), ...addProduct(addProduct(identity, q, q), r, r),
  ]);
  kernel.run();
  expect(Array.from(kernel.values)).toEqual([...identity, ...p, ...q, ...identity, ...r, ...identity]);
});

it('matches unblocked updates when a two-column panel skips a destination row', () => {
  // Columns 0 and 1 share a suffix. Their updates to columns 2 and 3
  // must skip row 4, which belongs only to the trailing clique.
  const columns = [[0, 1, 2, 3, 5, 6], [1, 2, 3, 5, 6], [2, 3, 4, 5, 6],
    [3, 4, 5, 6], [4, 5, 6], [5, 6], [6]];
  const rows = Uint32Array.from(columns.flat());
  const start = Uint32Array.of(0, 6, 11, 16, 20, 23, 25, 26);
  const offsets = Uint32Array.of(0, 5, 15, 25, 31, 34, 35);
  function factor(width: Uint8ArrayConstructor | Uint32ArrayConstructor) {
    const kernel = wasmFactor(start, rows, offsets, 35, 0, 0, width);
    columns.forEach((column, k) => {
      let cursor = offsets[k]!;
      for (let i = 1; i < column.length; i++) {
        const dest = column[i]!;
        for (const row of column.slice(i)) {
          const relative = columns[dest]!.indexOf(row);
          kernel.updates[cursor++] = width === Uint8Array ? relative : start[dest]! + relative;
        }
      }
    });
    const a = kernel.values;
    for (let i = 0; i < a.length; i++) a[i] = Math.sin(i) * 0.01;
    for (const b of start.slice(0, -1)) a[9 * b] = a[9 * b + 4] = a[9 * b + 8] = 2;
    kernel.run();
    return a;
  }
  expect(factor(Uint8Array)).toEqual(factor(Uint32Array));
});

it('matches the wide factor at the last SIMD scratch slot', () => {
  // In a clique the first column's targets cover every subsequent column.
  const n = 256;
  const start = new Uint32Array(n + 1);
  const rows: number[] = [];
  for (let j = 0; j < n; j++) {
    for (let i = j; i < n; i++) rows.push(i);
    start[j + 1] = rows.length;
  }
  const offsets = start.slice(1).map(s => s - n);
  const count = rows.length - n;
  const factor = (width: Uint8ArrayConstructor | Uint32ArrayConstructor) => {
    const kernel = wasmFactor(start, Uint32Array.from(rows), offsets, count, 0, 0, width);
    for (let j = 1; j < n; j++) {
      for (let b = start[j]!; b < start[j + 1]!; b++) {
        kernel.updates[b - n] = width === Uint8Array ? b - start[j]! : b;
      }
    }
    const a = kernel.values;
    for (let i = 0; i < a.length; i++) a[i] = ((i * 67) % 173 - 86) * 1e-6;
    for (const b of start.subarray(0, n)) a[9 * b] = a[9 * b + 4] = a[9 * b + 8] = 2;
    kernel.run();
    return a;
  };
  const compact = factor(Uint8Array), wide = factor(Uint32Array);
  expect(compact.every((x, i) => Number.isFinite(x) && Object.is(x, wide[i]))).toBe(true);
});

it.each([256, 257])('selects safe target offsets for a clique of %i vertices', n => {
  // The deepest column has n - 1 lower blocks. Use the TS path to isolate
  // the width limit from the WASM base table's separate space check.
  const ties: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) ties.push([i, j]);
  const d = create('typescript', false, {
    rest: new Float64Array(2 * n), start: new Float32Array(3 * n),
    faces: new Uint32Array(), panelOf: new Uint16Array(n), ties,
  });
  const { storedTargets, targetBytes } = d.diagnostics();
  expect(storedTargets).toBe(n * (n - 1) / 2);
  expect(targetBytes).toBe(storedTargets * (n === 256 ? 1 : 4));
  d.destroy();
});

it('selects the thread response independently for warp and weft', () => {
  // A unit triangle with no background membrane stiffness isolates both
  // thread directions. Dyadic strains hit the onset exactly.
  const kernel = wasmFactor(Uint32Array.of(0, 3, 5, 6), Uint32Array.of(0, 1, 2, 1, 2, 2),
    Uint32Array.of(0, 2, 3), 3, 1);
  const a = kernel.assembly;
  a.faces.set([0, 1, 2]);
  a.dinv.set([1, 0, 0, 1]);
  a.weight[0] = 1;
  a.faceSlots.set([2, 4, 14, 8, 16, 22]);
  const onset = 1 / 8;
  // [stretch, energy, force, stiffness] for slack, ramp, onset and taut.
  const cases = [
    [-1 / 8, 0, 0, 0],
    [1 / 16, 1 / 1536, 1 / 32, 1],
    [1 / 8, 1 / 192, 1 / 8, 2],
    [1 / 4, 7 / 192, 3 / 8, 2],
  ] as const;
  for (const [x, ex, fx, kx] of cases) for (const [y, ey, fy, ky] of cases) {
    kernel.values.fill(0);
    a.grad.fill(0);
    a.positions.set([0, 0, 0, 1 + x, 0, 0, 0, 1 + y, 0]);
    const energy = a.membrane(false, false, 0, 0, 2, onset);
    expect(energy).toBeCloseTo(ex + ey, 14);
    expect(a.membrane(true, true, 0, 0, 2, onset)).toBe(energy);
    expect(a.grad[3]).toBeCloseTo(fx, 14);
    expect(a.grad[7]).toBeCloseTo(fy, 14);
    expect(kernel.values[9 * 3]).toBeCloseTo(kx, 14);
    expect(kernel.values[9 * 5 + 4]).toBeCloseTo(ky, 14);
  }
});

it('preserves the production thread onset across repeated trial and derivative calls', () => {
  const kernel = wasmFactor(Uint32Array.of(0, 3, 5, 6), Uint32Array.of(0, 1, 2, 1, 2, 2),
    Uint32Array.of(0, 2, 3), 3, 1);
  const a = kernel.assembly;
  a.faces.set([0, 1, 2]);
  a.dinv.set([1, 0, 0, 1]);
  a.weight[0] = 1;
  a.faceSlots.set([2, 4, 14, 8, 16, 22]);
  const strain = 1 / 64;
  a.positions.set([0, 0, 0, 1 + strain, 0, 0, 0, 1, 0]);
  for (let i = 0; i < 128; i++) {
    // Vary the material on the same matrix so stale parameters also fail.
    a.membrane(false, false, 0, 0, 2, 0.125);
    kernel.values.fill(0);
    a.grad.fill(0);
    const energy = a.membrane(true, true, 30, 6000, 2000, 0.002);
    const elastic = (30 + 6000) * strain * strain / 2;
    const thread = 1000 * (strain * strain - 0.002 * strain + 0.002 ** 2 / 3);
    expect(energy).toBeCloseTo(elastic + thread, 12);
    expect(a.grad[3]).toBeCloseTo(6030 * strain + 1000 * (2 * strain - 0.002), 12);
  }
});
