import { gunzipSync } from 'fflate';
import { surfaces } from './male/surfaces.generated';
import type { sampleForm } from './formGeometry';

// Drafts with exactly the same mannequin share a loader and a decoded mesh.
type Loader = (typeof surfaces)[string];
const loaded = new Map<Loader, ReturnType<typeof sampleForm>>();

export function precomputedForm(key: string) {
  const load = surfaces[key];
  return load && loaded.get(load);
}

export async function preloadForm(key: string) {
  const load = surfaces[key];
  if (!load || loaded.has(load)) return;
  try {
    const module = await load();
    const raw = atob(module.default);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const data = gunzipSync(bytes);
    const count = new DataView(data.buffer, data.byteOffset).getUint32(0, true);
    const positions = new Float32Array(data.buffer, data.byteOffset + 4, count);
    const faces = new Uint32Array(data.buffer, positions.byteOffset + positions.byteLength,
      (data.length - 4 - positions.byteLength) / 4);
    loaded.set(load, { positions, faces });
  } catch {
    // An unavailable chunk falls back to the original sampler.
  }
}
