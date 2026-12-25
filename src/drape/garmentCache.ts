import type { DrapeGarment } from './garments';
import { buildMesh, cropMesh, type DrapeMesh } from './mesh';

type Resolution = number | 'comparison';
interface Entry {
  key: string;
  inputs: string;
  mesh: DrapeMesh;
  saved: number;
}

// Keep the last few cuts ready for synchronous layer changes. IndexedDB
// preserves typed arrays, including double precision rest coordinates.
const limit = 6;
const recent = new Map<string, Entry>();
let db: IDBDatabase | undefined;

export async function restoreGarments() {
  try {
    const entries = await new Promise<Entry[]>((resolve, reject) => {
      const open = indexedDB.open('drape-geometry', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('cuts', { keyPath: 'key' });
      open.onerror = open.onblocked = () => reject();
      open.onsuccess = () => {
        db = open.result;
        db.onversionchange = () => { db?.close(); db = undefined; };
        const read = db.transaction('cuts').objectStore('cuts').getAll();
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      };
    });
    for (const entry of entries.sort((a, b) => a.saved - b.saved)) {
      if (!recent.has(entry.key)) recent.set(entry.key, entry);
    }
  } catch {
    // Storage may be unavailable in private browsing.
  }
}

function save(entry: Entry) {
  recent.delete(entry.key);
  recent.set(entry.key, entry);
  const expired: string[] = [];
  while (recent.size > limit) {
    const oldest = recent.keys().next().value!;
    recent.delete(oldest);
    expired.push(oldest);
  }
  try {
    if (!db) return;
    const store = db.transaction('cuts', 'readwrite').objectStore('cuts');
    for (const old of expired) store.delete(old);
    store.put(entry);
  } catch {
    // Losing persistent storage never prevents dressing the figure.
  }
}

// Apply the same making-up profile to live and precomputed coats. Leave
// the book plan intact, including its anchors and underarm divisions.
// Explicit fitting comparisons supply their own distribution.
export function garmentMesh(garment: DrapeGarment, pressed: boolean, resolution: Resolution, fittingPlan?: DrapeGarment['plan']) {
  const plan = fittingPlan ?? (garment.plan.panels.some(p => p.label === 'topsleeve')
    ? { ...garment.plan, frontEase: 'fine-taper' as const } : garment.plan);
  const { folds, pleatFolds, fine, cropBelowTopButton } = garment;
  const creases = pressed ? garment.creases : {};
  // Bump the revision for changes to triangulation or cropping. Compare the
  // actual inputs too, including pleat direction, so edits invalidate old cuts.
  const key = JSON.stringify([garment.key, pressed, resolution]);
  const inputs = JSON.stringify([20, plan, creases, folds, pleatFolds, fine, cropBelowTopButton]);
  const previous = recent.get(key);
  if (previous?.inputs === inputs) return { mesh: previous.mesh, cached: true };
  let mesh = buildMesh(plan, creases, resolution, folds, pleatFolds, fine);
  if (cropBelowTopButton !== undefined) {
    const button = mesh.seams.filter(s => s.join === 'fastening').flatMap(s => s.pairs.flat());
    mesh = cropMesh(mesh, Math.max(...button.map(v => mesh.rest[2*v + 1]!)) - cropBelowTopButton);
  }
  save({ key, inputs, mesh, saved: Date.now() });
  return { mesh, cached: false };
}
