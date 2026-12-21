import { gunzipSync, strFromU8 } from 'fflate';
import type { Dressing } from './dress';
import type { DrapeGarment } from './garments';
import type { DrapeMesh } from './mesh';
import { catalogue } from './staticCatalogue';

export interface StaticCut {
  pattern: Omit<DrapeGarment, 'form'>;
  mesh: DrapeMesh;
  single: Dressing;
  outfit?: Dressing;
}

// Binary arrays preserve signed zero and every bit of the rest coordinates.
function bytes(value: string) {
  const raw = atob(value);
  const data = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
  return data.buffer;
}

type Encoded<T> = { [K in keyof T]: NonNullable<T[K]> extends ArrayBufferView ? string : T[K] };

export function decodeCut(data: string): StaticCut {
  // Continue to accept plain JSON from older builds and development tools.
  const json = data.startsWith('H4sI') ? strFromU8(gunzipSync(new Uint8Array(bytes(data)))) : data;
  const { pattern, mesh, single, outfit } = JSON.parse(json) as {
    pattern: StaticCut['pattern']; mesh: Encoded<DrapeMesh>;
    single: Encoded<Dressing>; outfit?: Encoded<Dressing>;
  };
  const dressing = (d: Encoded<Dressing>): Dressing => ({
    start: new Float64Array(bytes(d.start)),
    pins: d.pins,
    ...(d.pleatOf && { pleatOf: new Uint8Array(bytes(d.pleatOf)) }),
  });
  return {
    pattern,
    mesh: {
      ...mesh,
      rest: new Float64Array(bytes(mesh.rest)),
      faces: new Uint32Array(bytes(mesh.faces)),
      panelOf: new Uint16Array(bytes(mesh.panelOf)),
      foldSides: new Int8Array(bytes(mesh.foldSides)),
    },
    single: dressing(single),
    ...(outfit && { outfit: dressing(outfit) }),
  };
}

const cuts = new Map<string, StaticCut>();
export function staticCut(key: string) { return cuts.get(key); }

export async function preloadCut(key: string) {
  const load = catalogue[key];
  if (!load || cuts.has(key)) return cuts.get(key);
  try {
    const module = await Promise.race([
      load(),
      new Promise<undefined>(resolve => setTimeout(resolve, 3000)),
    ]);
    if (!module) return;
    const cut = decodeCut(module.default);
    if (cut.pattern.key !== key) return;
    if (cuts.size >= 6) cuts.delete(cuts.keys().next().value!);
    cuts.set(key, cut);
    return cut;
  } catch {
    // An old link or missing chunk can still use the local mesh builder.
  }
}
