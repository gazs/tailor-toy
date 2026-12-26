import type { Camera } from './glView';
import { IN } from './dress';

/** Move in the camera plane, keeping depth fixed. Targets use solver metres. */
export function moveGrip(start: Float32Array, dx: number, dy: number, cam: Camera) {
  const x = dx * IN / cam.scale, y = -dy * IN / cam.scale;
  const ca = Math.cos(cam.azimuth), sa = Math.sin(cam.azimuth), se = Math.sin(cam.elevation);
  const delta = [ca * x + sa * se * y, Math.cos(cam.elevation) * y, sa * x - ca * se * y];
  const moved = start.slice();
  for (let i = 0; i < start.length; i += 3) {
    const z = se * (start[i+1]! / IN - cam.midY) +
      Math.cos(cam.elevation) * (ca * start[i+2]! - sa * start[i]!) / IN;
    const factor = cam.distance ? 1 - z / cam.distance : 1;
    for (let k = 0; k < 3; k++) moved[i+k] = start[i+k]! + delta[k]! * factor;
  }
  return moved;
}

/** Gather towards the midpoint, leaving room for the two layers. */
export function pinchGrip(p: Float32Array, a: number, b: number) {
  const left = p.slice(3*a, 3*a+3), right = p.slice(3*b, 3*b+3);
  const delta = right.map((v, k) => v - left[k]!);
  const fraction = Math.max(0, 1 - .003 / Math.hypot(...delta)) / 2;
  return Float32Array.from([...left, ...right], (x, k) => x + (k < 3 ? 1 : -1) * fraction * delta[k % 3]!);
}

/** Limit the spring's reach each step, not the distance between picks.
 * If the form blocks either point, its pulling force stays bounded. */
export function gripStep(p: Float32Array, held: readonly number[], goal: Float32Array, dragging = false) {
  const next = goal.slice();
  held.forEach((v, i) => {
    const a = 3 * v, b = 3 * i;
    const distance = Math.hypot(goal[b]! - p[a]!, goal[b+1]! - p[a+1]!, goal[b+2]! - p[a+2]!);
    // Keep pinches and unattended pins gentle even when widely separated.
    const reach = dragging && held.length === 1 ? 1.5 * IN : IN / 2;
    if (distance > reach) {
      for (let k = 0; k < 3; k++) {
        const x = p[a+k]!;
        next[b+k] = x + (goal[b+k]! - x) * reach / distance;
      }
    }
  });
  return next;
}

/** Bounded preview parameters in the renderer's inches, without changing the solver state. */
export function gripPreview(p: Float32Array, held: readonly number[], goal: Float32Array) {
  const next = gripStep(p, held, goal, true);
  const centres = new Float32Array(held.length * 3), deltas = new Float32Array(centres.length);
  held.forEach((v, i) => {
    const at = 3 * v, to = 3 * i;
    for (let k = 0; k < 3; k++) {
      centres[to + k] = p[at + k]! / IN;
      deltas[to + k] = (next[to + k]! - p[at + k]!) / IN;
    }
  });
  return { centres, deltas };
}

/** Pixels the trail keeps behind the pointer: long enough that a shaky hand still draws one way. */
const TRAIL = 16;

/** Which way a stroke draws, a unit vector in the solver's axes across the view; nothing until the pointer has gone `TRAIL`. */
export function strokePull(trail: readonly [number, number], x: number, y: number, cam: Camera) {
  const dx = x - trail[0], dy = y - trail[1], far = Math.hypot(dx, dy);
  if (far < TRAIL) return;
  const { distance: _, ...flat } = cam;
  const [px, py, pz] = moveGrip(new Float32Array(3), dx / far * cam.scale / IN, dy / far * cam.scale / IN, flat);
  return {
    trail: [x - dx * TRAIL / far, y - dy * TRAIL / far] as [number, number],
    pull: [px!, py!, pz!] as [number, number, number],
  };
}
