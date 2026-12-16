import type { ToWorker } from './newton';

type Init = Extract<ToWorker, { type: 'init' }>;
type Change = Extract<ToWorker, { type: 'pin' | 'turn' | 'adjustCloth' }>;

// Worker messages are structured clones of plain records, arrays and typed
// arrays. Compare their contents, including signed zero and NaN in support maps.
function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || a.constructor !== b.constructor) return false;
  if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b)) {
    if (a.byteLength !== b.byteLength) return false;
    const x = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    const y = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
    return true;
  }
  if (Array.isArray(a)) return a.length === (b as unknown[]).length && a.every((v, i) => same(v, (b as unknown[])[i]));
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k =>
    Object.hasOwn(b, k) && same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

/** One worker's most recent sewing prefix. Inputs belong to the worker and
 * stay immutable. A changed command invalidates that step and all later ones. */
export class SewingCache {
  private init?: Init;
  private recording = false;
  private changes: Change[] = [];
  private frames: { changes: Change[]; positions: Float64Array; pairs: number }[] = [];

  begin(init: Init) {
    if (!same(this.init, init)) this.frames.length = 0;
    this.init = init;
    this.recording = true;
    this.changes = [];
  }

  change(command: Change) {
    if (this.recording) this.changes.push(command);
  }

  lookup(step: number, sewing: boolean) {
    this.recording = sewing && step < 3;
    if (!this.recording) {
      this.changes = [];
      return undefined;
    }
    const frame = this.frames[step];
    if (!frame || !same(frame.changes, this.changes)) {
      this.frames.length = step;
      return undefined;
    }
    this.changes = [];
    return frame;
  }

  save(positions: Float64Array, pairs: number) {
    if (!this.recording) return;
    this.frames.push({ changes: this.changes, positions: positions.slice(), pairs });
    this.changes = [];
  }
}
