import { parallelFactor, sharedKernel } from './parallelFactor';
import encoded from './factor.generated';

export const CONTACT_STRIDE = 8; // doubles per Contact in contacts.c

let compiled: WebAssembly.Module | undefined;

export function instantiateDrapeKernel() {
  compiled ??= new WebAssembly.Module(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)));
  return new WebAssembly.Instance(compiled, { env: { atan2: Math.atan2 } });
}

/** Each matrix owns its memory. Only its factorisation helper can share it. */
export function wasmFactor(start: Uint32Array, rows: Uint32Array, updateStart: Uint32Array, count: number,
  faces = 0, hinges = 0, TargetArray: Uint8ArrayConstructor | Uint32ArrayConstructor = Uint32Array,
  spawn?: () => Worker) {
  if (spawn && TargetArray === Uint8Array) {
    try {
      return allocate(start, rows, updateStart, count, faces, hinges, TargetArray, { ...sharedKernel(), spawn });
    } catch {
      // Shared memory limits and WASM atomics support vary by browser.
    }
  }
  return allocate(start, rows, updateStart, count, faces, hinges, TargetArray);
}

function allocate(start: Uint32Array, rows: Uint32Array, updateStart: Uint32Array, count: number,
  faces: number, hinges: number, TargetArray: Uint8ArrayConstructor | Uint32ArrayConstructor,
  shared?: ReturnType<typeof sharedKernel> & { spawn: () => Worker }) {
  const instance = shared?.instance ?? instantiateDrapeKernel();
  const { memory, __heap_base, clear_blocks, factor, solve, membrane, bending, contact_energy } = instance.exports as {
    memory: WebAssembly.Memory;
    __heap_base: WebAssembly.Global;
    clear_blocks?: (values: number, count: number) => void;
    solve: (n: number, columns: number, rows: number, values: number, rhs: number) => void;
    factor: (n: number, columns: number, offsets: number, targets: number, values: number, bases: number) => void;
    membrane: (...args: number[]) => number;
    contact_energy: (...args: number[]) => number;
    bending: (...args: number[]) => number;
  };
  const n = start.length - 1;
  const length = 9 * start[n]!;
  let bytes = Number(__heap_base.value);
  function reserve(size: number) {
    const offset = bytes;
    bytes += size;
    return offset;
  }
  // Keep doubles aligned. Assembly reads positions from the RHS workspace,
  // which is free until the gradient is permuted for the linear solve.
  if (shared) reserve(65536); // Helper stack directly above __heap_base.
  let base = reserve(8 * length);
  const rhs = reserve(8 * 3 * n);
  const grad = reserve(8 * 3 * n);
  const inv = reserve(8 * 4 * faces);
  const weight = reserve(8 * faces);
  const rest = reserve(8 * hinges);
  const bend = reserve(8 * hinges);
  const stiffness = reserve(8 * n);
  const packed = reserve(8 * CONTACT_STRIDE * n);
  const materialOffset = reserve(4 * 8);
  const priorEnergy = reserve(8);
  const diagonal = reserve(4 * n);
  const rowOffset = reserve(rows.byteLength);
  const bases = TargetArray === Uint8Array ? reserve(rows.byteLength) : 0;
  const columns = reserve(start.byteLength);
  const offsets = reserve(updateStart.byteLength);
  const triangles = reserve(4 * 3 * faces);
  const edges = reserve(4 * 4 * hinges);
  const faceSlots = reserve(4 * 6 * faces);
  const hingeSlots = reserve(4 * 10 * hinges);
  // Byte targets come last so subsequent typed views never need padding.
  const targets = reserve(TargetArray.BYTES_PER_ELEMENT * count);
  if (bytes > memory.buffer.byteLength) memory.grow(Math.ceil((bytes - memory.buffer.byteLength) / 65536));
  const helper = shared && parallelFactor(shared.spawn, shared, start, rows, updateStart, columns, targets, base);
  const buffer = memory.buffer;
  const material = new Float64Array(buffer, materialOffset, 4);
  const running = new Float64Array(buffer, priorEnergy, 1);
  const batch = new Float64Array(buffer, packed, CONTACT_STRIDE * n);
  // One base per source block avoids chasing rows[b] through start on each pass.
  if (bases) {
    // The SIMD scratch space in factor.c has 256 slots including the diagonal.
    for (let k = 0; k < n; k++) {
      if (start[k + 1]! - start[k]! > 256) throw new RangeError('Column too deep for byte targets');
    }
    const dest = new Uint32Array(buffer, bases, rows.length);
    for (let b = 0; b < rows.length; b++) dest[b] = start[rows[b]!]!;
  }
  const solveRows = new Uint32Array(buffer, rowOffset, rows.length);
  solveRows.set(rows);
  new Uint32Array(buffer, columns, start.length).set(start);
  new Uint32Array(buffer, offsets, updateStart.length).set(updateStart);
  return {
    values: new Float64Array(buffer, base, length),
    baseBytes: bases ? rows.byteLength : 0,
    updates: new TargetArray(buffer, targets, count),
    rhs: new Float64Array(buffer, rhs, 3 * n),
    dispose: () => helper?.dispose(),
    clear: clear_blocks ? () => clear_blocks(base, length / 9) : undefined,
    run(rebuild?: (values: Float64Array) => void) {
      const status = helper?.run();
      if (status === 'done') return;
      if (status === 'rebuild') {
        // Worker termination is asynchronous. Abandon the old columns so
        // even a late write cannot race the serial retry. Shared memory
        // growth leaves existing assembly, target and RHS views valid.
        if (!rebuild) throw new Error('Interrupted factorisation requires reassembly');
        base = memory.grow(Math.ceil(8 * length / 65536)) * 65536;
        this.values = new Float64Array(memory.buffer, base, length);
        rebuild(this.values);
      }
      factor(n, columns, offsets, targets, base, bases);
    },
    // Only the solve reads this table. Factorisation keeps the original
    // elimination indices in its bases and contribution lists.
    setVertexOrder(position: Uint32Array) {
      const vertex = new Uint32Array(n);
      for (let v = 0; v < n; v++) vertex[position[v]!] = v;
      for (let b = 0; b < rows.length; b++) solveRows[b] = vertex[rows[b]!]!;
    },
    solve: () => solve(n, columns, rowOffset, base, rhs),
    assembly: {
      contactWorker: helper?.contacts,
      positions: new Float64Array(buffer, rhs, 3 * n),
      grad: new Float64Array(buffer, grad, 3 * n),
      faces: new Uint32Array(buffer, triangles, 3 * faces),
      hinges: new Uint32Array(buffer, edges, 4 * hinges),
      dinv: new Float64Array(buffer, inv, 4 * faces),
      weight: new Float64Array(buffer, weight, faces),
      rest: new Float64Array(buffer, rest, hinges),
      bend: new Float64Array(buffer, bend, hinges),
      faceSlots: new Int32Array(buffer, faceSlots, 6 * faces),
      hingeSlots: new Int32Array(buffer, hingeSlots, 10 * hinges),
      diagonal: new Uint32Array(buffer, diagonal, n),
      contactStiffness: new Float64Array(buffer, stiffness, n),
      // Stage once per step. Only stacks with more contacts than vertices
      // need to stream batches from the growable search memory on each trial.
      stageContacts(data: Float64Array) {
        if (data.buffer === memory.buffer || data.length > batch.length) return data;
        batch.set(data);
        return batch.subarray(0, data.length);
      },
      contact(data: Float64Array, derivatives: boolean, assemble: boolean) {
        // The parallel search already wrote the contacts into this memory.
        if (data.buffer === buffer || data.buffer === memory.buffer) {
          return contact_energy(data.length / CONTACT_STRIDE, data.byteOffset, triangles, rhs, stiffness,
            derivatives ? grad : 0, assemble ? base : 0, diagonal, 0);
        }
        let energy = 0;
        for (let i = 0; i < data.length; i += batch.length) {
          const size = Math.min(batch.length, data.length - i);
          batch.set(data.subarray(i, i + size));
          running[0] = energy;
          energy = contact_energy(size / CONTACT_STRIDE, packed, triangles, rhs, stiffness,
            derivatives ? grad : 0, assemble ? base : 0, diagonal, priorEnergy);
        }
        return energy;
      },
      // Pass material values through memory. The iPhone failure reproduces
      // when the low word of 0.002 is read as a signed integer (-755914244).
      membrane(derivatives: boolean, assemble: boolean, mu: number, lm: number, th: number, onset: number) {
        material[0] = mu;
        material[1] = lm;
        material[2] = th;
        material[3] = onset;
        return membrane(faces, triangles, inv, weight, faceSlots, rhs, grad, assemble ? base : 0, +derivatives, materialOffset);
      },
      bending: (derivatives: boolean, assemble: boolean) => bending(hinges, edges, rest, bend, hingeSlots, rhs, grad, assemble ? base : 0, +derivatives),
    },
  };
}
