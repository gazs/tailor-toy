import { inspectMask, minClearance } from './fit';
import type { Tilt, View } from './camera';

type Quality = { position: number[]; sharpness: number };
export type Candidate = Quality & { time: number; yaw: number; tilt: Tilt };

// Evaluate edges of the subject, so sharp background detail cannot win.
// Compare local contrast to the edge across a wider neighbourhood.
export function frameQuality(
  mask: ArrayLike<number>,
  w: number,
  h: number,
  rgba: Uint8ClampedArray,
  view: View,
): Quality | string {
  if (w >= h) return 'Turn the phone upright.';
  let top = h,
    bottom = -1,
    left = w,
    right = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x]! < 0.5) continue;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  const size = bottom - top + 1;
  if (size < h * 0.62) return 'Move closer until the whole person fills most of the frame.';
  if (top < h * 0.025 || bottom > h * 0.975 || left < w * 0.02 || right > w * 0.98)
    return 'Step back. Leave space above the head, below the feet and beside both arms.';
  let inspected;
  try {
    inspected = inspectMask(mask, w, h, 0.5);
  } catch {
    return 'Keep the whole body visible against a clear background.';
  }
  if (view === 'front' && inspected.clearance < minClearance)
    return 'Hold both arms slightly away from the waist.';
  const position = [top / h, bottom / h, left / h, right / h];
  let contrast = 0,
    count = 0;
  const gray = (i: number) => (rgba[i * 4]! + 2 * rgba[i * 4 + 1]! + rgba[i * 4 + 2]!) / 4;
  for (let row = 0; row < 36; row++) {
    const y = top + Math.floor(size * (0.23 + row * 0.01));
    let first = -1,
      last = -1;
    for (let x = 6; x < w - 6; x++) {
      const i = y * w + x;
      if (mask[i]! >= 0.5 === mask[i - 1]! >= 0.5) continue;
      if (first < 0) first = x;
      last = x;
      let peak = 0;
      for (let j = i - 3; j <= i + 3; j++) peak = Math.max(peak, Math.abs(gray(j) - gray(j - 1)));
      const span = Math.abs(gray(i - 5) - gray(i + 5));
      if (span >= 16) {
        contrast += Math.min(1, peak / span);
        count++;
      }
    }
    if (first < 0) return 'Keep the whole torso visible.';
    position.push(first / h, last / h);
  }
  if (count < 12 || contrast / count < 0.18) return 'Improve the light and hold still for a clearer outline.';
  return { position, sharpness: contrast / count };
}

// Keep only one full-resolution candidate. Invalidate the entire burst
// after a gap or a change in framing. Never mix the two views.
export class FrameSelector {
  private last: Candidate | undefined;
  private best = -Infinity;
  private headings: number[] = [];
  reset() {
    this.last = undefined;
    this.best = -Infinity;
    this.headings = [];
  }
  add(frame: Candidate) {
    const prior = this.last;
    const { time, position, yaw, tilt } = frame;
    if (
      !Number.isFinite(yaw + tilt.pitch + tilt.roll) ||
      Math.abs(yaw) > 5 ||
      Math.abs(tilt.pitch) > 2 ||
      Math.abs(tilt.roll) > 2
    ) {
      this.reset();
      return { keep: false, count: 0 };
    }
    if (prior && time <= prior.time) return { keep: false, count: this.headings.length };
    // Compare the box and silhouettes at matching relative heights.
    if (prior) {
      const old = prior.position;
      let movement = 0;
      for (let i = 0; i < position.length; i++) {
        movement += Math.abs(position[i]! - old[i]!);
      }
      if (
        time - prior.time > 750 ||
        movement / position.length > 0.009 ||
        Math.max(yaw, ...this.headings) - Math.min(yaw, ...this.headings) > 5
      )
        this.reset();
    }
    this.last = frame;
    this.headings.push(yaw);
    const score =
      frame.sharpness - 0.015 * Math.abs(yaw) - 0.025 * (Math.abs(tilt.pitch) + Math.abs(tilt.roll));
    const keep = score > this.best;
    if (keep) this.best = score;
    return { keep, count: this.headings.length };
  }
}
