import type { DrapeMesh } from './mesh';

// Aim for 3% extension locally so neighbouring corrections can settle
// below 8% without having to converge all the way to the target.
const TARGET = 1.03;
const SETTLED = 1.08;

/**
 * A leg and a seat wrap on different axes. Blending them, following the
 * stitches across pleats and pushing cloth off the form can all pull
 * neighbouring vertices apart. Share that displacement across the panel
 * before fixing any sewing pins. Leave compressed edges (folds) alone.
 */
export function relaxWrap(mesh: DrapeMesh, start: Float64Array, clearVertex: (v: number) => void): void {
  const { faces, rest } = mesh;
  const n = start.length / 3;
  // Each shared edge gets one correction per sweep. Store coordinate
  // offsets and squared pattern length together for the inner loop.
  const edges: number[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < faces.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = faces[i + j]!, b = faces[i + (j + 1) % 3]!;
      const id = Math.min(a, b) * n + Math.max(a, b);
      if (seen.has(id)) continue;
      seen.add(id);
      const x = rest[2*a]! - rest[2*b]!, y = rest[2*a + 1]! - rest[2*b + 1]!;
      edges.push(3*a, 3*b, x*x + y*y);
    }
  }

  // Multiple layers of a folded pleat share a waistband stitch. Keep
  // those layers together without pulling the band down onto the waist.
  for (const seam of mesh.seams) {
    if (seam.join !== 'waistband' || !mesh.pleats[seam.b]?.length) continue;
    const first = new Map<number, number>();
    for (const [band, v] of seam.pairs) {
      const other = first.get(band);
      if (other === undefined) first.set(band, v);
      else if (other !== v) edges.push(3*other, 3*v, 0.05 ** 2);
    }
  }

  // Leave room under the 10% ceiling for neighbouring corrections. Test
  // convergence after body clearance, which can stretch an edge again.
  function stretched(): boolean {
    for (let i = 0; i < edges.length; i += 3) {
      const a = edges[i]!, b = edges[i+1]!;
      const x = start[a]! - start[b]!, y = start[a+1]! - start[b+1]!, z = start[a+2]! - start[b+2]!;
      if (x*x + y*y + z*z > SETTLED ** 2 * edges[i+2]!) return true;
    }
    return false;
  }

  const moved = new Uint8Array(n);
  // Bound work on unusual figures where the constraints may conflict.
  for (let round = 0; round < 60 && stretched(); round++) {
    moved.fill(0);
    for (let pass = 0; pass < 8; pass++) {
      for (let i = 0; i < edges.length; i += 3) {
        const a = edges[i]!, b = edges[i+1]!, rest2 = edges[i+2]!;
        const x = start[a]! - start[b]!, y = start[a+1]! - start[b+1]!, z = start[a+2]! - start[b+2]!;
        const length2 = x*x + y*y + z*z;
        if (length2 <= TARGET ** 2 * rest2) continue;
        // Move both endpoints equally towards the pattern length.
        const k = (1 - TARGET * Math.sqrt(rest2 / length2)) / 2;
        start[a] = start[a]! - k*x;
        start[a+1] = start[a+1]! - k*y;
        start[a+2] = start[a+2]! - k*z;
        start[b] = start[b]! + k*x;
        start[b+1] = start[b+1]! + k*y;
        start[b+2] = start[b+2]! + k*z;
        moved[a/3] = moved[b/3] = 1;
      }
    }
    for (let v = 0; v < n; v++) if (moved[v]) clearVertex(v);
  }
}
