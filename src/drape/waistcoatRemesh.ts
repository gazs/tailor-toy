import type { DrapeMesh } from './mesh';

/** Carry the displayed pose across a change of triangulation. Work in the
 * unaltered material coordinates on the same panel. When filling a removed
 * dart, points in the former notch use the nearest boundary segment. */
export function transferWaistcoatPose(old: DrapeMesh, next: DrapeMesh, pose: Float32Array) {
  const out = new Float32Array(3 * next.panelOf.length);
  const { rest, faces } = old;
  const panels = old.panels.map(() => [] as number[]);
  for (let i = 0; i < faces.length; i += 3) panels[old.panelOf[faces[i]!]!]!.push(i);
  for (let v = 0; v < next.panelOf.length; v++) {
    const panel = old.panels.indexOf(next.panels[next.panelOf[v]!]!);
    const x = next.rest[2 * v]!, y = next.rest[2 * v + 1]!;
    let best = Infinity;
    let found = false;
    for (const i of panels[panel]!) {
      const a = faces[i]!, b = faces[i + 1]!, c = faces[i + 2]!;
      const ax = rest[2 * a]!, ay = rest[2 * a + 1]!;
      const bx = rest[2 * b]!, by = rest[2 * b + 1]!;
      const cx = rest[2 * c]!, cy = rest[2 * c + 1]!;
      if (x < Math.min(ax, bx, cx) - 1e-8 || x > Math.max(ax, bx, cx) + 1e-8 ||
          y < Math.min(ay, by, cy) - 1e-8 || y > Math.max(ay, by, cy) + 1e-8) continue;
      const dx = x - ax, dy = y - ay;
      const det = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      const u = (dx * (cy - ay) - dy * (cx - ax)) / det;
      const w = (dy * (bx - ax) - dx * (by - ay)) / det;
      if (u >= -1e-8 && w >= -1e-8 && u + w <= 1 + 1e-8) {
        for (let k = 0; k < 3; k++) out[3 * v + k] = (1 - u - w) * pose[3 * a + k]! + u * pose[3 * b + k]! + w * pose[3 * c + k]!;
        found = true;
        break;
      }
    }
    if (found) continue;
    for (const i of panels[panel]!) {
      for (let j = 0; j < 3; j++) {
        const l = faces[i + j]!, r = faces[i + (j + 1) % 3]!;
        const px = rest[2 * l]!, py = rest[2 * l + 1]!;
        const ex = rest[2 * r]! - px, ey = rest[2 * r + 1]! - py;
        const t = Math.max(0, Math.min(1, ((x - px) * ex + (y - py) * ey) / (ex * ex + ey * ey)));
        const d = (x - px - t * ex) ** 2 + (y - py - t * ey) ** 2;
        if (d >= best) continue;
        best = d;
        for (let k = 0; k < 3; k++) out[3 * v + k] = (1 - t) * pose[3 * l + k]! + t * pose[3 * r + k]!;
      }
    }
  }
  return out;
}
