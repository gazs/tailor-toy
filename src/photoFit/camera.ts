import type { Form } from '../drape/body';
import type { Profile } from './fit';

export type View = 'front' | 'side';
export type Camera = {
  yaw: number;
  pitch: number;
  roll: number; // degrees
  distance: number; // multiples of stature
  zoom: number;
  offset: number; // residual scale and vertical registration
};
export const level: Camera = { yaw: 0, pitch: 0, roll: 0, distance: 2, zoom: 1, offset: 0 };
// Camera-to-centre distance, as a fraction of stature.
export const minDistance = 0.45;
export const maxDistance = 4;
// A measured shooting distance is approximate. Allow for a small step
// between views, and for the centre of the torso to move while turning.
export const distanceWeight = 40;
const rad = Math.PI / 180;
type Point = { x: number; y: number; z: number };
type Surface = Point[][];

// Express the torso in thousandths of stature. The fitted controls are
// symmetric, so sample one half and mirror it before rotating the camera.
export function surface(form: Form, height: number, divisions = 20): Surface {
  const unit = height / 1000;
  const lines: Surface = Array.from({ length: 2 * divisions }, () => []);
  for (let v = 115; v <= 555; v += 10) {
    const y = (1000 - v) * unit;
    if (y > form.levels.neckTop.y || y < form.levels.fork.y) continue;
    const centre = form.centres(y)[0]!.z;
    for (let i = 0; i <= divisions; i++) {
      const dx = Math.sin((i * Math.PI) / divisions),
        dz = Math.cos((i * Math.PI) / divisions);
      let lo = 0,
        hi = 16;
      for (let j = 0; j < 11; j++) {
        const r = (lo + hi) / 2;
        if (form.distance({ x: r * dx, y, z: centre + r * dz }) < 0) lo = r;
        else hi = r;
      }
      const p = { x: (lo * dx) / unit, y: 500 - v, z: (centre + lo * dz) / unit };
      lines[i]!.push(p);
      if (i > 0 && i < divisions) lines[2 * divisions - i]!.push({ ...p, x: -p.x });
    }
  }
  return lines;
}

// Pinhole camera aimed at mid-stature. Normalising the image by apparent
// height cancels focal length. Distance still affects perspective.
export function render(lines: Surface, view: View, c: Camera): Profile {
  const yaw = c.yaw * rad - (view === 'side' ? Math.PI / 2 : 0);
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(c.pitch * rad),
    sp = Math.sin(c.pitch * rad);
  const cr = Math.cos(c.roll * rad),
    sr = Math.sin(c.roll * rad);
  const D = c.distance * 1000;
  const mag = (c.zoom * (1 - ((500 * sp) / D) ** 2)) / (cp * cr);
  const base = 500 + c.offset + ((500 * 500 * sp) / D) * c.zoom;
  const rows: Profile = Array.from({ length: 1000 }, () => [Infinity, -Infinity]);
  // Intersect the projected meridians with horizontal image scanlines.
  for (const line of lines) {
    let px = 0,
      py = NaN;
    for (const p of line) {
      const u = cy * p.x - sy * p.z,
        depth = sy * p.x + cy * p.z;
      const v = sp * depth - cp * p.y;
      const k = (mag * D) / (D - cp * depth - sp * p.y);
      const x = k * (cr * u - sr * v),
        y = base + k * (sr * u + cr * v);
      for (let i = Math.max(0, Math.ceil(Math.min(py, y))); i <= Math.min(999, Math.max(py, y)); i++) {
        const q = py === y ? x : px + ((x - px) * (i - py)) / (y - py);
        const row = rows[i]!;
        if (q < row[0]) row[0] = q;
        if (q > row[1]) row[1] = q;
      }
      px = x;
      py = y;
    }
  }
  return rows;
}

export function compare(lines: Surface, view: View, target: Profile, camera: Camera) {
  const outline = render(lines, view, camera);
  const rows = [];
  let shift = 0;
  for (let pixel = view === 'front' ? 265 : 175; pixel <= 475; pixel += 10) {
    const [a, b] = target[pixel]!;
    if (view === 'front' && b - a >= 280) continue;
    const [left, right] = outline[pixel]!;
    if (!Number.isFinite(left + right + a + b)) return;
    shift += a + b - left - right;
    rows.push({ pixel, a, b, left, right });
  }
  if (rows.length < 6) return;
  shift /= 2 * rows.length;
  let loss = 0,
    absolute = 0,
    belly = 0,
    back = 0;
  for (const r of rows) {
    r.left += shift;
    r.right += shift;
    const l = Math.abs(r.left - r.a),
      h = Math.abs(r.right - r.b);
    const lumbar = view === 'side' && r.pixel <= 425;
    const abdomen = lumbar && r.pixel >= 335;
    if (lumbar) back = Math.max(back, l);
    if (abdomen) belly = Math.max(belly, h);
    absolute += l + h;
    loss += Math.min(l, 25) * l * (lumbar ? 2 : 1) + Math.min(h, 25) * h * (abdomen ? 3 : 1);
  }
  return { rows, shift, loss: loss / rows.length, absolute, belly, back, camera };
}

// A camera reference is independent of the wearer's pose. Keep it
// separate from shoulders/hips, which can tilt with the body.
export type Tilt = Pick<Camera, 'pitch' | 'roll'>;
export type Hint = { yaw?: number; roll?: number };
type Landmark = { x: number; y: number; z: number; visibility?: number };
// MediaPipe world points are in metres. Undo the image roll and pitch
// before comparing the shoulder and hip axes to the requested view.
// A compass heading alone cannot determine the turn relative to the wearer.
export function assessYaw(
  points: Landmark[],
  view: View,
  tilt: Tilt = { pitch: 0, roll: 0 },
): { state: 'missing' | 'twisted'; yaw: undefined } | { state: 'measured'; yaw: number } {
  const pitch = tilt.pitch * rad,
    roll = tilt.roll * rad;
  function axis(index: number) {
    const a = points[index],
      b = points[index + 1];
    if (!a || !b || Math.min(a.visibility ?? 1, b.visibility ?? 1) < 0.4) return;
    const x = a.x - b.x,
      y = a.y - b.y;
    const across = Math.cos(roll) * x + Math.sin(roll) * y;
    const down = Math.cos(roll) * y - Math.sin(roll) * x;
    const depth = Math.cos(pitch) * (b.z - a.z) + Math.sin(pitch) * down;
    if (!Number.isFinite(across + depth) || Math.hypot(across, depth) < 0.08) return;
    return Math.atan2(depth, across);
  }
  const shoulders = axis(11),
    hips = axis(23);
  if (shoulders === undefined || hips === undefined) return { state: 'missing', yaw: undefined };
  if (Math.cos(shoulders - hips) < Math.cos(20 * rad)) return { state: 'twisted', yaw: undefined };
  const angle = Math.atan2(Math.sin(shoulders) + Math.sin(hips), Math.cos(shoulders) + Math.cos(hips));
  const relative = angle / rad + (view === 'side' ? 90 : 0);
  return { state: 'measured', yaw: ((relative + 540) % 360) - 180 };
}

export function torsoYaw(points: Landmark[], view: View, tilt?: Tilt) {
  return assessYaw(points, view, tilt).yaw;
}

export function orientation(l: Landmark[], w: number, h: number, view: View): Hint {
  const a = l[11],
    b = l[12],
    u = l[23],
    v = l[24];
  if (!a || !b || !u || !v || [a, b, u, v].some((p) => (p.visibility ?? 1) < 0.4)) return {};
  const dx = (a.x + b.x - u.x - v.x) * w,
    dy = (u.y + v.y - a.y - b.y) * h;

  const roll = Math.atan2(dx, dy) / rad;
  return {
    ...(view === 'front' && Math.abs(roll) <= 20 ? { roll } : {}),
  };
}

export function align(
  lines: Surface,
  view: View,
  target: Profile,
  initial: Camera,
  hint: Hint,
  angles: boolean,
  calibrate: boolean,
  tilt?: Tilt,
  distance?: number,
) {
  function probe(camera: Camera) {
    const result = compare(lines, view, target, camera);
    if (!result) return;
    const penalty =
      0.025 * (camera.yaw - (hint.yaw ?? 0)) ** 2 +
      (tilt
        ? (camera.pitch - tilt.pitch) ** 2 + (camera.roll - tilt.roll) ** 2
        : 0.025 * camera.pitch ** 2 + 0.04 * (camera.roll - (hint.roll ?? 0)) ** 2) +
      1500 * (camera.zoom - 1) ** 2 +
      0.003 * camera.offset ** 2 +
      (distance === undefined
        ? 2 * (camera.distance - 2) ** 2
        : (distanceWeight * (camera.distance - distance)) ** 2);
    return { ...result, score: result.loss + penalty };
  }
  if (distance !== undefined) initial = { ...initial, distance };
  let best = probe({ ...initial, ...tilt }) ?? probe(initial);
  if (!best) throw Error('Cannot align the ' + view + ' torso. Check framing and arm clearance.');
  const moves: [keyof Camera, number, number, number][] = [];
  if (angles)
    moves.push(
      ['roll', 5, -15, 15],
      ['pitch', 5, -15, 15],
      ['yaw', 5, -15, 15],
      ['distance', 0.5, minDistance, maxDistance],
    );
  moves.push(['offset', 10, -40, 60]);
  if (calibrate) moves.push(['zoom', 0.03, 0.88, 1.12]);
  for (const step of [1, 1, 0.5, 0.2, 0.1]) {
    for (const [key, delta, min, max] of moves) {
      const start = best.camera;
      for (const direction of [-1, 1]) {
        const value = start[key] + direction * step * delta;
        if (value < min || value > max) continue;
        const candidate = probe({ ...start, [key]: value });
        if (candidate && candidate.score < best.score) best = candidate;
      }
    }
  }
  return best;
}
