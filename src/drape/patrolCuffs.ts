import { pocketTexture, type CoatPockets } from './pockets';
import type { DrapeMesh } from './mesh';

// Diagram 71. Measure up from each sloping cuff edge in the flat cut.
// Register the two halves at their sewn edges so the trim follows the
// sleeve through folds, and use the same coordinates on the other arm.
const height = 8;
export function patrolCuffCoordinates(mesh: DrapeMesh, source: readonly number[], size: number) {
  const { rest, seams, panels, panelOf } = mesh;
  const uv = new Float32Array(3 * size);
  const x = (v: number) => rest[2 * v]!;
  const y = (v: number) => rest[2 * v + 1]!;
  for (const side of ['', ' mirrored']) {
    const seam = (join: 'forearmSeam' | 'hindarmSeam') =>
      seams.find(s => s.join === join && s.a === 'topsleeve' + side)?.pairs;
    const fore = seam('forearmSeam'), hind = seam('hindarmSeam');
    if (!fore?.length || !hind?.length) continue;
    const heights = ([0, 1] as const).map(half => {
      const f = fore.at(-1)![half], h = hind.at(-1)![half];
      const dx = x(h) - x(f), dy = y(h) - y(f);
      const width = Math.hypot(dx, dy);
      return (v: number) => ((y(v) - y(f)) * dx - (x(v) - x(f)) * dy) * Math.sign(dx) / width;
    });
    for (const half of [0, 1] as const) {
      const panel = panels.indexOf((half ? 'undersleeve' : 'topsleeve') + side);
      const above = heights[half]!;
      // Follow the curved forearm and hindarm instead of projecting the
      // point onto a rectangle that would drift around the wrist.
      const edge = (pairs: typeof fore) => {
        // Average the two heights at each stitch, then interpolate the
        // correction across the panel so the trim doesn't kink at the join.
        const row = pairs.map(pair => ({
          x: x(pair[half]), d: above(pair[half]),
          shared: (heights[0]!(pair[0]) + heights[1]!(pair[1])) / 2,
        })).reverse();
        return (d: number) => {
          const i = row.findIndex(q => q.d >= d);
          if (i <= 0) return row[0]!;
          const a = row[i - 1]!, b = row[i]!;
          const t = (d - a.d) / (b.d - a.d);
          return { x: a.x + t * (b.x - a.x), shared: a.shared + t * (b.shared - a.shared) };
        };
      };
      const front = edge(fore), back = edge(hind);
      source.forEach((v, i) => {
        if (panelOf[v] !== panel) return;
        const d = Math.min(height, above(v));
        const left = front(d), right = back(d);
        const u = Math.max(0, Math.min(1, (x(v) - left.x) / (right.x - left.x)));
        const shared = left.shared + u * (right.shared - left.shared);
        uv[3*i] = u;
        uv[3*i+1] = Math.max(0.1, 1 - shared / height);
        uv[3*i+2] = half ? -1 : 1;
      });
    }
  }
  return uv;
}

// Use the same fabric modulation as the pocket welts. The first half
// carries the mitre on the outer arm, the return is straight underneath.
function cuffTexture(mesh: DrapeMesh, source: readonly number[], size: number, army: boolean) {
  const atlas = document.createElement('canvas');
  const resolution = 64, width = 6.5, rise = army ? 6 : 2.5;
  atlas.width = 2 * width * resolution;
  atlas.height = height * resolution;
  const ctx = atlas.getContext('2d')!;
  ctx.scale(resolution, resolution);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 2 * width, height);
  const edge = new Path2D();
  edge.moveTo(-1, height - rise);
  if (!army) {
    edge.lineTo(0, height - rise);
    edge.bezierCurveTo(1.3, height - rise, 2.65, 3.55, 3.12, height - 6);
    edge.lineTo(3.38, height - 6);
    edge.bezierCurveTo(3.85, 3.55, 5.2, height - rise, width, height - rise);
  }
  edge.lineTo(2 * width + 1, height - rise);
  const cuff = new Path2D(edge);
  cuff.lineTo(2 * width + 1, height + 1);
  cuff.lineTo(-1, height + 1);
  cuff.closePath();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = resolution * 0.1;
  ctx.shadowOffsetY = -resolution * 0.08;
  ctx.fillStyle = '#898989';
  ctx.fill(cuff);
  ctx.shadowColor = 'transparent';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#393939';
  ctx.lineWidth = 0.085;
  ctx.stroke(edge);
  ctx.translate(0, 0.07);
  ctx.strokeStyle = '#bcbcbc';
  ctx.lineWidth = 0.06;
  ctx.stroke(edge);
  ctx.translate(0, 0.1);
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 0.025;
  ctx.setLineDash([0.08, 0.045]);
  ctx.stroke(edge);
  return { atlas, uv: patrolCuffCoordinates(mesh, source, size) };
}

// The shader has one tailoring atlas, split horizontally by side.
// Stack the cuff above the pockets, preserving the two halves of each.
export function uniformTexture(pockets: CoatPockets, mesh: DrapeMesh, source: readonly number[], size: number, raised: boolean) {
  const body = pocketTexture(pockets, false, mesh, source, size, raised);
  const cuff = cuffTexture(mesh, source, size, !pockets.patrol);
  const atlas = document.createElement('canvas');
  atlas.width = body.atlas.width;
  atlas.height = body.atlas.height + cuff.atlas.height;
  const ctx = atlas.getContext('2d')!;
  ctx.drawImage(cuff.atlas, 0, 0, atlas.width, cuff.atlas.height);
  ctx.drawImage(body.atlas, 0, cuff.atlas.height);
  const uv = body.uv;
  const split = cuff.atlas.height / atlas.height;
  for (let i = 0; i < uv.length; i += 3) {
    if (cuff.uv[i+2]) {
      uv[i] = cuff.uv[i]!;
      uv[i+1] = cuff.uv[i+1]! * split;
      // Both halves of the straight turnback use the same atlas tile.
      // Opposite signs would make the shader skip the bridging seam strip.
      uv[i+2] = pockets.patrol ? cuff.uv[i+2]! : 1;
    } else if (uv[i+2]) {
      uv[i+1] = split + (1 - split) * Math.max(0.001, uv[i+1]!);
    }
  }
  return { atlas, uv };
}
