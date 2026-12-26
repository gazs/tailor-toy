import type { Point } from '../geom/types';
import { unmirrored } from '../draft/sewingPlan';
import type { DrapeMesh } from './mesh';

/** An edge worked with the iron before sewing. Points in inches in the flat cut, y up, on the unmirrored piece. */
export interface Ironwork {
  readonly piece: string;
  readonly run: readonly Point[];
  /** The part of its length worked in along the edge. Negative is stretched. */
  readonly take: number;
}

/** How far in from the edge the iron works before it fades out, inches. */
const DEPTH = 1.75;
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** Shorten or lengthen the relaxed cloth along each worked edge, fading into the piece and towards
 * the run's two ends. The cut, the stitch matches and the mass stay as they are. */
export function ironEdges(mesh: DrapeMesh, work: readonly Ironwork[], take: Float32Array) {
  const { faces, rest, panelOf, panels } = mesh;
  for (const { piece, run, take: amount } of work) {
    const lengths = [0];
    for (let i = 1; i < run.length; i++) lengths.push(lengths[i - 1]! + Math.hypot(run[i]!.x - run[i - 1]!.x, run[i]!.y - run[i - 1]!.y));
    const total = lengths.at(-1)!;
    for (let k = 0; k < faces.length; k += 3) {
      const label = panels[panelOf[faces[k]!]!]!;
      if (unmirrored(label) !== piece) continue;
      const hand = label === piece ? 1 : -1;
      const mean = (axis: number) => (rest[2 * faces[k]! + axis]! + rest[2 * faces[k + 1]! + axis]! + rest[2 * faces[k + 2]! + axis]!) / 3;
      const x = hand * mean(0), y = mean(1);
      let near = Infinity, along = 0, tx = 0, ty = 0;
      for (let i = 1; i < run.length; i++) {
        const a = run[i - 1]!, b = run[i]!, l = lengths[i]! - lengths[i - 1]!;
        if (!l) continue;
        const ux = (b.x - a.x) / l, uy = (b.y - a.y) / l;
        const t = Math.min(l, Math.max(0, (x - a.x) * ux + (y - a.y) * uy));
        const d = Math.hypot(x - a.x - t * ux, y - a.y - t * uy);
        if (d < near) [near, along, tx, ty] = [d, lengths[i - 1]! + t, hand * ux, uy];
      }
      if (near >= DEPTH) continue;
      const ends = Math.min(1, Math.min(along, total - along) / (0.25 * total));
      const w = amount * (1 - smooth(near / DEPTH)) * smooth(ends), gain = w / (1 - w);
      take[k]! += gain * tx * tx;
      take[k + 1]! += gain * tx * ty;
      take[k + 2]! += gain * ty * ty;
    }
  }
}
