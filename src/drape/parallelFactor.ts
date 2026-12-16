import encoded from './parallel.generated';

export interface FactorJob {
  module: WebAssembly.Module;
  memory: WebAssembly.Memory;
  // Requested epoch, acknowledged epoch + 1, contact job flag, helper count.
  control: Int32Array;
  args: number[];
  contactArgs: Float64Array;
}

export function factorLane({ module, memory, args, contactArgs, control }: FactorJob) {
  const { parallel, find_contacts, __stack_pointer, __heap_base } = new WebAssembly.Instance(module,
    { env: { memory, atan2: Math.atan2 } }).exports;
  // The primary instance uses the linker's stack below __heap_base.
  (__stack_pointer as WebAssembly.Global).value = (__heap_base as WebAssembly.Global).value + 65536;
  const factor = parallel as (...params: number[]) => number;
  const search = find_contacts as (...params: number[]) => number;
  return (epoch: number) => {
    if (!control[2]) return factor(...args, 1, epoch);
    control[3] = search(...contactArgs);
    return 1;
  };
}

let compiled: WebAssembly.Module | undefined;

export function sharedKernel() {
  compiled ??= new WebAssembly.Module(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)));
  const memory = new WebAssembly.Memory({ initial: 3, maximum: 16384, shared: true });
  const instance = new WebAssembly.Instance(compiled, { env: { memory, atan2: Math.atan2 } });
  return { module: compiled, instance, memory };
}

export function parallelFactor(spawn: () => Worker, kernel: ReturnType<typeof sharedKernel>,
  start: Uint32Array, rows: Uint32Array, offsets: Uint32Array, columns: number, targets: number, base: number) {
  let worker: Worker | undefined;
  function dispose() {
    worker?.terminate();
    worker = undefined;
  }
  try {
    const n = start.length - 1;
    const contributions = rows.length - n;
    const { module, memory, instance } = kernel;
    const search = instance.exports.find_contacts as (...params: number[]) => number;
    const header = 16 + 8 * search.length;
    const bytes = header + start.byteLength + 12 * contributions + 4 * n;
    const begin = memory.grow(Math.ceil(bytes / 65536)) * 65536;
    const buffer = memory.buffer;
    const control = new Int32Array(buffer, begin, 4);
    const contactArgs = new Float64Array(buffer, begin + 16, search.length);
    const ptr = new Uint32Array(buffer, begin + header, n + 1);
    const list = new Uint32Array(buffer, ptr.byteOffset + ptr.byteLength, 3 * contributions);
    const ready = new Int32Array(buffer, list.byteOffset + list.byteLength, n);

    // Transpose the symbolic update schedule once. Keep the original offsets
    // into the compressed target table, including any shared suffixes.
    for (let k = 0; k < n; k++) {
      for (let b = start[k]! + 1; b < start[k + 1]!; b++) ptr[rows[b]! + 1]!++;
    }
    for (let k = 0; k < n; k++) ptr[k + 1]! += ptr[k]!;
    const cursor = ptr.slice();
    for (let k = 0; k < n; k++) {
      const end = start[k + 1]!;
      let offset = offsets[k]!;
      for (let b = start[k]! + 1; b < end; b++) {
        const i = 3 * cursor[rows[b]!]!++;
        list[i] = k;
        list[i + 1] = b;
        list[i + 2] = offset;
        offset += end - b;
      }
    }

    const args = [n, columns, ptr.byteOffset, list.byteOffset, targets, base, ready.byteOffset];
    const job: FactorJob = { module, memory, control, args, contactArgs };
    const run = instance.exports.parallel as (...params: number[]) => number;
    worker = spawn();
    worker.onerror = event => {
      event.preventDefault(); // Keep helper failures local to this matrix.
      dispose();
    };
    worker.onmessageerror = dispose;
    worker.postMessage(job);
    let epoch = 0;
    // Only one job can be outstanding. The epoch publishes its arguments,
    // and the acknowledgement publishes either columns or a contact count.
    function dispatch(local: (epoch: number) => number, contacts?: number[]): 'serial' | 'done' | 'failed' {
      if (!worker) return 'serial';
      const ack = Atomics.load(control, 1);
      if (!ack) return 'serial'; // Worker is still starting.
      if (ack !== epoch + 1 || epoch === 0x7ffffffe) {
        dispose();
        return 'serial';
      }
      try {
        control[2] = contacts ? 1 : 0;
        if (contacts) contactArgs.set(contacts);
        Atomics.store(control, 0, ++epoch);
        Atomics.notify(control, 0);
        if (local(epoch)) {
          Atomics.wait(control, 1, epoch, 500);
          if (Atomics.load(control, 1) === epoch + 1) return 'done';
        }
      } catch {
        // A partial job must never be published to the solver.
      }
      dispose();
      return 'failed';
    }
    return {
      dispose,
      run() {
        const status = dispatch(epoch => run(...args, 0, epoch));
        return status === 'failed' ? 'rebuild' : status;
      },
      contacts: {
        instance,
        // The active matrix lease owns the tail of memory. Reuse it on
        // resets. Once disposed, a late helper may still touch this region.
        base: buffer.byteLength,
        get active() { return !!worker; },
        run(first: number[], second: number[]) {
          let count = 0;
          const status = dispatch(() => {
            count = search(...first);
            return 1;
          }, second);
          if (status === 'failed') return undefined;
          if (status === 'serial') return [search(...first), search(...second)] as const;
          return [count, control[3]!] as const;
        },
      },
    };
  } catch {
    dispose();
    return undefined;
  }
}
