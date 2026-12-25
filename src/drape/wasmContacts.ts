import type { parallelFactor } from './parallelFactor';
import type { NewtonSetup } from './newton';
import { CONTACT_STRIDE, instantiateDrapeKernel } from './wasmFactor';

type ContactMesh = Pick<NewtonSetup, 'faces' | 'panelOf' | 'frontLayer' | 'collarLayer' | 'pleatOf'>;

type ContactWorker = NonNullable<ReturnType<typeof parallelFactor>>['contacts'];
/** `ordered` false leaves the fronts to the closest-side rule. */
type Search = (P: Float64Array, turned: boolean, ordered?: boolean) => Float64Array | undefined;

export function wasmContacts(setup: ContactMesh, neighbours: Set<number>[] | (() => Set<number>[]), bits: number,
  reach: number, gap: number, half: number, worker?: ContactWorker): Search {
  // The viewer passes a factory so a possible retry doesn't keep thousands
  // of JS sets alive after the neighbours have been packed into WASM.
  const near = () => typeof neighbours === 'function' ? neighbours() : neighbours;
  const privateSearch = () => createSearch(setup, near(), bits, reach, gap, half);
  if (!worker?.active || setup.faces.length < 6) return privateSearch();
  let search: Search, fallback: Search | undefined;
  try {
    search = createSearch(setup, near(), bits, reach, gap, half, worker);
  } catch (error) {
    if (error instanceof RangeError) return privateSearch();
    throw error;
  }
  return (P, turned, ordered) => {
    if (fallback) return fallback(P, turned, ordered);
    const result = worker.active ? search(P, turned, ordered) : undefined;
    if (worker.active) return result;
    // A timed-out worker may still be reading the grid. Retry privately.
    fallback = privateSearch();
    return fallback(P, turned, ordered);
  };
}

function createSearch(setup: ContactMesh, near: Set<number>[], bits: number,
  reach: number, gap: number, half: number, worker?: ContactWorker): Search {
  const instance = worker?.instance ?? instantiateDrapeKernel();
  const { memory, __heap_base, contact_grid, find_contacts } = instance.exports as {
    contact_grid: (...args: number[]) => number;
    memory: WebAssembly.Memory;
    __heap_base: WebAssembly.Global;
    find_contacts: (...args: number[]) => number;
  };
  const { faces, panelOf, frontLayer, collarLayer, pleatOf } = setup;
  const n = near.length;
  let bytes = worker?.base ?? Number(__heap_base.value);
  function reserve(size: number) {
    const offset = bytes;
    bytes += size;
    return offset;
  }
  const settings = reserve(3 * 8);
  const positions = reserve(24 * n);
  const triangles = reserve(faces.byteLength);
  const offsets = reserve(4 * (n + 1));
  const entries = near.reduce((total, row) => total + row.size, 0);
  const neighbours = reserve(4 * entries);
  const heads = reserve(4 * 2 ** bits);
  const next = reserve(4 * n);
  const keys = reserve(4 * n);
  const panels = reserve(2 * n);
  const layers = frontLayer ? reserve(n) : 0;
  const collar = collarLayer ? reserve(n) : 0;
  const pleats = pleatOf ? reserve(n) : 0;
  const output = Math.ceil(bytes / 8) * 8;
  const stride = CONTACT_STRIDE;
  function ensureCapacity(count: number) {
    const extra = output + count * stride * 8 - memory.buffer.byteLength;
    if (extra > 0) memory.grow(Math.ceil(extra / 65536));
  }
  ensureCapacity(worker ? 2 * n : n);
  const buffer = memory.buffer;
  new Float64Array(buffer, settings, 3).set([reach, gap, half]);
  new Uint32Array(buffer, triangles, faces.length).set(faces);
  new Uint16Array(buffer, panels, n).set(panelOf);
  if (frontLayer) new Uint8Array(buffer, layers, n).set(frontLayer);
  if (collarLayer) new Int8Array(buffer, collar, n).set(collarLayer);
  if (pleatOf) new Uint8Array(buffer, pleats, n).set(pleatOf);
  const start = new Uint32Array(buffer, offsets, n + 1);
  const ids = new Uint32Array(buffer, neighbours, entries);
  let at = 0;
  for (let v = 0; v < n; v++) {
    start[v] = at;
    for (const u of near[v]!) ids[at++] = u;
  }
  start[n] = at;

  return (P: Float64Array, turned: boolean, ordered = true) => {
    new Float64Array(memory.buffer, positions, 3 * n).set(P);
    if (!contact_grid(n, positions, bits, heads, next, keys, settings)) return undefined;
    const end = faces.length / 3;
    const args = [positions, triangles, panels, ordered ? layers : 0, turned ? collar : 0, pleats, +turned,
      offsets, neighbours, bits, heads, next, keys, settings];
    const lanes = worker ? 2 : 1;
    for (;;) {
      const capacity = Math.floor((memory.buffer.byteLength - output) / (stride * 8));
      const limit = Math.floor(capacity / lanes);
      const mid = worker ? Math.floor(end / 2) : end;
      const first = [0, mid, ...args, output, limit];
      const counts = worker
        ? worker.run(first, [mid, end, ...args, output + limit * stride * 8, limit])
        : [find_contacts(...first), 0] as const;
      if (!counts) return undefined;
      const [left, right] = counts;
      if (left < 0 || right < 0) return undefined;
      if (left <= limit && right <= limit) {
        // The lanes visit consecutive face ranges. Close the unused gap
        // between outputs without sorting or changing any face indices.
        const data = new Float64Array(memory.buffer, output, capacity * stride);
        if (right) data.copyWithin(left * stride, limit * stride, (limit + right) * stride);
        return data.subarray(0, (left + right) * stride);
      }
      try {
        ensureCapacity(lanes * Math.max(left, right));
      } catch (error) {
        // No partial results have been published. JS can retry this step.
        if (error instanceof RangeError) return undefined;
        throw error;
      }
    }
  };
}
