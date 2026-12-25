// Bump when solver, dressing or body semantics change without changing inputs.
const version = 11;
const limit = 12;
const recent = new Map<string, Float32Array>();

// Hash the complete physical setup, including personal measurements, without
// persisting the measurements themselves. Keep large typed arrays binary.
export async function poseKey(inputs: unknown): Promise<string | undefined> {
  try {
    const chunks: Uint8Array[] = [];
    const description = JSON.stringify([version, inputs], (_, value) => {
      if (!ArrayBuffer.isView(value)) return value;
      chunks.push(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
      return [value.constructor.name, value.byteLength];
    });
    const header = new TextEncoder().encode(description + '\0');
    const bytes = new Uint8Array(chunks.reduce((n, chunk) => n + chunk.length, header.length));
    let offset = 0;
    for (const chunk of [header, ...chunks]) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  } catch {
    return undefined;
  }
}

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('drape-poses', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('fits', { keyPath: 'key' }).createIndex('saved', 'saved');
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function remember(key: string, pose: Float32Array) {
  recent.delete(key);
  recent.set(key, pose);
  if (recent.size > limit) recent.delete(recent.keys().next().value!);
}

export async function savePose(key: string, positions: Float32Array) {
  if (!positions.length || !positions.every(Number.isFinite)) return false;
  const pose = positions.slice();
  remember(key, pose);
  try {
    const db = await database();
    const tx = db.transaction('fits', 'readwrite');
    db.close();
    const fits = tx.objectStore('fits');
    fits.put({ key, pose, saved: Date.now() });
    const cursor = fits.index('saved').openKeyCursor(null, 'prev');
    let count = 0;
    cursor.onsuccess = () => {
      const item = cursor.result;
      if (!item) return;
      if (++count > limit) fits.delete(item.primaryKey);
      item.continue();
    };
    return await new Promise<boolean>(resolve => {
      tx.oncomplete = () => resolve(true);
      tx.onabort = () => resolve(false);
    });
  } catch {
    return false; // Still usable in this tab when storage is unavailable.
  }
}

async function readPose(key: string) {
  const db = await database();
  const request = db.transaction('fits').objectStore('fits').get(key);
  db.close();
  return new Promise<unknown>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result?.pose);
    request.onerror = () => reject(request.error);
  });
}

export async function loadPose(key: string, length: number) {
  try {
    // A suspended storage request must never hold up Run.
    const pose = recent.get(key) ?? await Promise.race([
      readPose(key), new Promise<void>(resolve => setTimeout(resolve, 500)),
    ]);
    if (pose instanceof Float32Array && pose.length === length && pose.every(Number.isFinite)) {
      remember(key, pose);
      return pose.slice();
    }
  } catch {
    // Fall through to a fresh solve.
  }
}
