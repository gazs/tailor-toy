import { expect, it, vi } from 'vitest';
// @ts-expect-error The browser project doesn't include Node types.
import { Worker as NodeWorker } from 'node:worker_threads';
import { factorLane, type FactorJob } from '../../src/drape/parallelFactor';
import { wasmContacts } from '../../src/drape/wasmContacts';
import { wasmFactor } from '../../src/drape/wasmFactor';

// Columns 0 and 1 both feed column 2 and share a suffix of the target table.
const start = Uint32Array.of(0, 3, 6, 8, 9);
const rows = Uint32Array.of(0, 2, 3, 1, 2, 3, 2, 3, 3);
const offsets = Uint32Array.of(0, 0, 2, 3);
const targets = Uint8Array.of(0, 1, 0);

function startHelper() {
  // Run the second WASM instance on a real thread. Signal readiness via
  // parentPort so the test never depends on a fixed worker startup delay.
  const worker = new NodeWorker(`
    const { parentPort } = require('node:worker_threads');
    parentPort.once('message', job => {
      const run = (${factorLane})(job);
      const c = job.control;
      Atomics.store(c, 1, 1);
      parentPort.postMessage('ready');
      for (let epoch = 1; ; epoch++) {
        Atomics.wait(c, 0, epoch - 1);
        if (!run(epoch)) throw Error('lane timed out');
        Atomics.store(c, 1, epoch + 1);
        Atomics.notify(c, 1);
      }
    });
  `, { eval: true });
  const ready = new Promise((resolve, reject) => {
    worker.once('message', resolve);
    worker.once('error', reject);
  });
  return { worker, ready };
}

it('matches every serial block across consecutive parallel factorisations', async () => {
  const serial = wasmFactor(start, rows, offsets, targets.length, 0, 0, Uint8Array);
  serial.updates.set(targets);

  const { worker, ready } = startHelper();
  const shared = wasmFactor(start, rows, offsets, targets.length, 0, 0, Uint8Array, () => worker);
  // Use a non-self-inverse permutation. Only the solve's row addresses
  // change. The factor must still match every block in elimination order.
  const position = Uint32Array.of(2, 0, 3, 1);
  shared.setVertexOrder(position);
  function clothOrder(rhs: Float64Array) {
    const result = new Float64Array(rhs.length);
    position.forEach((k, v) => result.set(rhs.subarray(3 * k, 3 * k + 3), 3 * v));
    return result;
  }
  const { values } = shared;
  shared.updates.set(targets);
  try {
    expect(values.buffer).toBeInstanceOf(SharedArrayBuffer);
    expect(values.buffer).toBe(shared.assembly.grad.buffer);
    expect(values.buffer).toBe(shared.rhs.buffer);
    await ready;
    for (let epoch = 1; epoch <= 5; epoch++) {
      for (let i = 0; i < values.length; i++) values[i] = ((i * 67) % 173 - 86) * epoch * 1e-4;
      for (const b of start.subarray(0, 4)) values[9 * b] = values[9 * b + 4] = values[9 * b + 8] = 2;
      serial.values.set(values);
      serial.run();
      shared.run();
      expect(shared.values).toBe(values);
      // Only off-diagonal blocks of the shared factor use paired rows.
      const expected = serial.values.slice();
      for (let k = 0; k < start.length - 1; k++) {
        for (let b = start[k]! + 1; b < start[k + 1]!; b++) {
          const i = 9 * b;
          const a = serial.values;
          expected.set([a[i + 3]!, a[i + 1]!, a[i + 4]!, a[i + 2]!], i + 1);
        }
      }
      expect(values).toEqual(expected);
      // A reused factor must stay readable for both triangular solves.
      for (const scale of [epoch, -0.5]) {
        for (let i = 0; i < serial.rhs.length; i++) serial.rhs[i] = scale * (i + 1);
        shared.rhs.set(clothOrder(serial.rhs));
        shared.solve();
        serial.solve();
        expect(shared.rhs).toEqual(clothOrder(serial.rhs));
        expect(values).toEqual(expected);
      }
    }
  } finally {
    shared.dispose();
  }
});

it('runs serially during startup and rebuilds away from a stalled helper', () => {
  let control!: Int32Array;
  const terminate = vi.fn();
  const worker = { terminate, postMessage(job: FactorJob) { control = job.control; } };
  const shared = wasmFactor(start, rows, offsets, targets.length, 0, 0, Uint8Array,
    () => worker as unknown as Worker);
  shared.updates.set(targets);
  const original = shared.values;
  const assemble = (values: Float64Array) => {
    for (let i = 0; i < values.length; i++) values[i] = (i - 45) * 1e-4;
    for (const b of start.subarray(0, 4)) values[9 * b] = values[9 * b + 4] = values[9 * b + 8] = 2;
  };
  const serial = wasmFactor(start, rows, offsets, targets.length, 0, 0, Uint8Array);
  serial.updates.set(targets);
  assemble(serial.values);
  serial.run();
  serial.rhs.fill(1);
  serial.solve();
  assemble(original);
  shared.run();
  const expected = original.slice();
  shared.rhs.fill(1);
  shared.solve();
  expect(shared.rhs).toEqual(serial.rhs);

  // The helper claims readiness but never publishes column 1. Lane 0
  // has already overwritten column 0 when it stalls at their shared parent.
  Atomics.store(control, 1, 1);
  assemble(original);
  shared.run(assemble);
  expect(terminate).toHaveBeenCalledOnce();
  expect(shared.values.byteOffset).not.toBe(original.byteOffset);
  original.fill(NaN); // Simulate a late write from the terminated worker.
  expect(shared.values).toEqual(expected);
  shared.rhs.fill(1);
  shared.solve();
  expect(shared.rhs).toEqual(serial.rhs);
  shared.clear!();
  expect(shared.values.every(x => x === 0)).toBe(true);
  expect(original.every(Number.isNaN)).toBe(true);
  assemble(shared.values);
  shared.run();
  expect(shared.values).toEqual(expected);
});

it('keeps face order through a parallel contact buffer resize and a subsequent factorisation', async () => {
  const layers = 25, n = layers * 3;
  const mesh = {
    faces: Uint32Array.from({ length: n }, (_, i) => i),
    panelOf: new Uint16Array(n),
    collarLayer: Int8Array.from({ length: n }, (_, i) => i < 30 ? 1 : -1),
  };
  const near = Array.from(mesh.faces, v => new Set([v]));
  const positions = new Float64Array(3 * n);
  for (let i = 0; i < layers; i++) {
    const z = i / 4096;
    positions.set([0, 0, z, 1 / 64, 0, z, 0, 1 / 64, z], 9 * i);
  }
  const serial = wasmContacts(mesh, near, 9, 0.02, 0.003, 0.001);
  const { worker, ready } = startHelper();
  // Diagonal matrix so the test can alternate jobs on the same worker.
  const columns = Uint32Array.from({ length: n + 1 }, (_, i) => i);
  const kernel = wasmFactor(columns, mesh.faces, new Uint32Array(n), 0, layers, 0, Uint8Array, () => worker);
  try {
    const helper = kernel.assembly.contactWorker!;
    const search = wasmContacts(mesh, near, 9, 0.02, 0.003, 0.001, helper);
    await ready;
    const memory = helper.instance.exports.memory as WebAssembly.Memory;
    const initial = memory.buffer.byteLength;
    for (const turned of [false, true]) {
      const data = search(positions, turned)!;
      expect(helper.active).toBe(true);
      expect(memory.buffer.byteLength).toBeGreaterThan(initial);
      expect(data.buffer).toBe(memory.buffer);
      expect(kernel.assembly.stageContacts(data)).toBe(data);
      expect(data).toEqual(serial(positions, turned));
      kernel.values.fill(0);
      for (let i = 0; i < n; i++) kernel.values[9 * i] = kernel.values[9 * i + 4] = kernel.values[9 * i + 8] = 4;
      kernel.run();
      expect(kernel.values[9]).toBe(2);
      expect(helper.active).toBe(true);
    }
    kernel.dispose();
    expect(search(positions, false)).toEqual(serial(positions, false));
  } finally {
    kernel.dispose();
  }
});

it('discards a partial contact search and retries privately if the helper stalls', () => {
  const mesh = { faces: Uint32Array.of(0, 1, 2, 3, 4, 5), panelOf: new Uint16Array(6) };
  const near = Array.from(mesh.faces, v => new Set([v]));
  const positions = Float64Array.of(0, 0, 0, .01, 0, 0, 0, .01, 0,
    0, 0, .001, .01, 0, .001, 0, .01, .001);
  const serial = wasmContacts(mesh, near, 5, .02, .003, .001);
  const worker = {
    terminate: vi.fn(),
    postMessage(job: FactorJob) { Atomics.store(job.control, 1, 1); },
  };
  const columns = Uint32Array.of(0, 1, 2, 3, 4, 5, 6);
  const kernel = wasmFactor(columns, mesh.faces, new Uint32Array(6), 0, 2, 0, Uint8Array,
    () => worker as unknown as Worker);
  const search = wasmContacts(mesh, near, 5, .02, .003, .001, kernel.assembly.contactWorker);
  const wait = vi.spyOn(Atomics, 'wait').mockReturnValue('timed-out');
  try {
    const result = search(positions, false)!;
    expect(wait).toHaveBeenCalledOnce();
    expect(worker.terminate).toHaveBeenCalledOnce();
    expect(result.buffer).toBeInstanceOf(ArrayBuffer);
    expect(result.length).toBeGreaterThan(0);
    expect(result).toEqual(serial(positions, false));
    expect(search(positions, true)).toEqual(serial(positions, true));
  } finally {
    wait.mockRestore();
    kernel.dispose();
  }
});
