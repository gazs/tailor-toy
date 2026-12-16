import type { DrapeMesh, MeshSeam } from './mesh';

export interface Stitch {
  seam: MeshSeam;
  index: number;
}

function canUnpick(seam: MeshSeam) {
  return seam.pairs.length >= 3 && seam.join !== 'fastening' && seam.join !== 'ventTack'
    && seam.join !== 'waistband' && !seam.a.startsWith('waistband') && !seam.b.startsWith('waistband');
}

/** Snap on either lip of the visible panel. Point, positions and radius
 * use the same units. Lock the second pick to the original sewn run. */
export function nearestStitch(mesh: DrapeMesh, positions: Float32Array, vertex: number,
  point: readonly number[], radius: number, lock?: MeshSeam): Stitch | undefined {
  const panel = mesh.panelOf[vertex];
  let result: Stitch | undefined;
  for (const seam of lock ? [lock] : mesh.seams) {
    if (!canUnpick(seam)) continue;
    for (let index = 0; index < seam.pairs.length; index++) {
      for (const v of seam.pairs[index]!) {
        if (mesh.panelOf[v] !== panel) continue;
        const d = Math.hypot(...[0,1,2].map(k => positions[3*v+k]! - point[k]!));
        if (d < radius) {
          radius = d;
          result = { seam, index };
        }
      }
    }
  }
  return result;
}

/** Keep both limit stitches. Separate runs prevent bending constraints
 * and the rendered seam strip from spanning the released interval. */
export function unpick(mesh: DrapeMesh, a: Stitch, b: Stitch): DrapeMesh {
  const {seam} = a;
  const lo = Math.min(a.index,b.index), hi = Math.max(a.index,b.index);
  if (seam !== b.seam || !mesh.seams.includes(seam) || !canUnpick(seam) ||
      !seam.pairs[lo] || !seam.pairs[hi]) throw new Error('Pick two points on the same sewn seam.');
  if (hi-lo < 2) throw new Error('Leave at least one stitch between the two points.');
  const run = (pairs: MeshSeam['pairs']): MeshSeam => {
    const length = (side: 0 | 1) => pairs.reduce((total, pair, i) => {
      if (!i) return total;
      const v = 2*pair[side], w = 2*pairs[i-1]![side];
      return total + Math.hypot(mesh.rest[v]! - mesh.rest[w]!, mesh.rest[v+1]! - mesh.rest[w+1]!);
    },0);
    return { ...seam, pairs, lengthA: length(0), lengthB: length(1) };
  };
  return { ...mesh, seams: mesh.seams.flatMap(s => s === seam
    ? [run(s.pairs.slice(0,lo+1)),run(s.pairs.slice(hi))] : [s]) };
}
