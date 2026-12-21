/**
 * The zero surface of a signed distance as a triangle mesh (surface nets): one vertex per grid
 * cell the surface crosses, at the mean of its crossings; two triangles per crossed grid edge.
 * Faces wind counter-clockwise seen from outside (the positive side).
 */
export function surfaceNets(
  distance: (x: number, y: number, z: number) => number,
  min: readonly [number, number, number],
  max: readonly [number, number, number],
  cell: number,
): { positions: Float32Array; faces: Uint32Array } {
  const n = [0, 1, 2].map((a) => Math.max(1, Math.ceil((max[a]! - min[a]!) / cell))) as [number, number, number];
  const [nx, ny, nz] = [n[0] + 1, n[1] + 1, n[2] + 1];
  const node = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  const d = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k += 1)
    for (let j = 0; j < ny; j += 1)
      for (let i = 0; i < nx; i += 1) d[node(i, j, k)] = distance(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);

  // Cell (i, j, k) spans nodes i..i+1, j..j+1, k..k+1.
  const vertexOf = new Int32Array(n[0] * n[1] * n[2]).fill(-1);
  const cellOf = (i: number, j: number, k: number) => (k * n[1] + j) * n[0] + i;
  const positions: number[] = [];
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, (c >> 2) & 1] as const);
  const plane = nx * ny;
  const v = new Float32Array(8);
  // Test only the twelve edges, in corner order to keep the same sums.
  const edges = [[0,1], [0,2], [0,4], [1,3], [1,5], [2,3], [2,6], [3,7], [4,5], [4,6], [5,7], [6,7]] as const;
  for (let k = 0; k < n[2]; k += 1) {
    for (let j = 0; j < n[1]; j += 1) {
      for (let i = 0; i < n[0]; i += 1) {
        const o = node(i, j, k);
        // Most cells lie entirely inside or outside. Check signs before
        // collecting samples or interpolating any crossings.
        const inside = d[o]! < 0;
        if ((d[o+1]! < 0) === inside && (d[o+nx]! < 0) === inside && (d[o+nx+1]! < 0) === inside &&
            (d[o+plane]! < 0) === inside && (d[o+plane+1]! < 0) === inside &&
            (d[o+plane+nx]! < 0) === inside && (d[o+plane+nx+1]! < 0) === inside) continue;
        for (let l = 0; l < 8; l++) {
          const c = corners[l]!;
          v[l] = d[o + c[0] + c[1] * nx + c[2] * plane]!;
        }
        let sx = 0, sy = 0, sz = 0, count = 0;
        for (const [p, q] of edges) {
          if ((v[p]! < 0) === (v[q]! < 0)) continue;
          const t = v[p]! / (v[p]! - v[q]!);
          const a = corners[p]!, b = corners[q]!;
          sx += a[0] + t * (b[0] - a[0]);
          sy += a[1] + t * (b[1] - a[1]);
          sz += a[2] + t * (b[2] - a[2]);
          count++;
        }
        vertexOf[cellOf(i, j, k)] = positions.length / 3;
        positions.push(min[0] + (i + sx / count) * cell, min[1] + (j + sy / count) * cell, min[2] + (k + sz / count) * cell);
      }
    }
  }

  // Each crossed edge along axis a, away from the grid's border: the four cells round it.
  const faces: number[] = [];
  const nodeStride = [1, nx, plane];
  const cellStride = [1, n[0], n[0] * n[1]];
  for (let a = 0; a < 3; a += 1) {
    const step = nodeStride[a]!;
    const b = cellStride[(a + 1) % 3]!, c = cellStride[(a + 2) % 3]!;
    // Only interior edges have all four neighbouring cells.
    for (let k = a === 2 ? 0 : 1; k < n[2]; k++) {
      for (let j = a === 1 ? 0 : 1; j < n[1]; j++) {
        for (let i = a === 0 ? 0 : 1; i < n[0]; i++) {
          const o = node(i, j, k), d0 = d[o]!;
          if ((d0 < 0) === (d[o + step]! < 0)) continue;
          const cell = cellOf(i, j, k);
          const p = vertexOf[cell-b-c]!, q = vertexOf[cell-c]!, r = vertexOf[cell]!, s = vertexOf[cell-b]!;
          // Inside first along the axis: the surface faces down the axis.
          if (d0 < 0) faces.push(p, q, r, p, r, s);
          else faces.push(p, r, q, p, s, r);
        }
      }
    }
  }
  return { positions: Float32Array.from(positions), faces: Uint32Array.from(faces) };
}
