import { barefootDistance, type Form } from './body';
import type { Camera } from './glView';

// Room dimensions in inches.
const halfWidth = 60;
const halfHeight = 48;

// Each mirror is a vertical plane. The wings pivot about the central frame.
const wing = 0.45;
const mirrors = [
  { x: 0, z: -56, angle: 0, width: 42 },
  ...[-1, 1].map(side => ({
    x: side * (21 + 16 * Math.cos(wing)), z: -56 + 16 * Math.sin(wing),
    angle: -side * wing, width: 32,
  })),
  { x: -59, z: -39, angle: Math.PI / 2, width: 34 },
];

// Sample the distance to the soles just above the carpet. The renderer
// uploads this single-channel texture once per figure and footwear shape.
export const footprint = { left: -14, back: -8, inches: 28, size: 224 };

export function sampleSoles(form: Form, barefoot: boolean) {
  const { left, back, inches, size } = footprint;
  const pixels = new Uint8Array(size * size);
  for (let j = 0; j < size; ++j) {
    for (let i = 0; i < size; ++i) {
      const x = left + (i + 0.5) * inches / size;
      const z = back + (j + 0.5) * inches / size;
      const gap = Math.max(0, barefoot ? barefootDistance(form, x, 0.2, z) : form.distance({ x, y: 0.2, z }));
      pixels[j * size + i] = 255 * (0.5 * Math.exp(-gap / 0.42) + 0.18 * Math.exp(-gap / 1.6));
    }
  }
  return pixels;
}

export function fittingRoom(cam: Camera, form: Form | undefined, barefoot: boolean) {
  // Parallel rays in technical views only need a direction toward the eye.
  const distance = cam.distance ?? 1;
  const horizontal = distance * Math.cos(cam.elevation);
  const eye = {
    x: -horizontal * Math.sin(cam.azimuth),
    y: (cam.distance ? cam.midY : 0) + distance * Math.sin(cam.elevation),
    z: horizontal * Math.cos(cam.azimuth),
    distance,
  };
  const panes = mirrors.filter(pane =>
    (eye.x - (cam.distance ? pane.x : 0)) * Math.sin(pane.angle) +
    (eye.z - (cam.distance ? pane.z : 0)) * Math.cos(pane.angle) > 1e-6);
  return { ...eye, panes, halfWidth, halfHeight, form, barefoot };
}

export type RoomEye = ReturnType<typeof fittingRoom>;
