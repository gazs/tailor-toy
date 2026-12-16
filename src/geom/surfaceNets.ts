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
  for (let k = 0; k < n[2]; k += 1) {
    for (let j = 0; j < n[1]; j += 1) {
      for (let i = 0; i < n[0]; i += 1) {
        const v = corners.map(([a, b, c]) => d[node(i + a, j + b, k + c)]!);
        let [sx, sy, sz, count] = [0, 0, 0, 0];
        for (let p = 0; p < 8; p += 1) {
          for (let q = p + 1; q < 8; q += 1) {
            // Edges join corners differing in one axis.
            const diff = p ^ q;
            if ((diff & (diff - 1)) !== 0 || v[p]! < 0 === v[q]! < 0) continue;
            const t = v[p]! / (v[p]! - v[q]!);
            const [a, b] = [corners[p]!, corners[q]!];
            sx += a[0] + t * (b[0] - a[0]);
            sy += a[1] + t * (b[1] - a[1]);
            sz += a[2] + t * (b[2] - a[2]);
            count += 1;
          }
        }
        if (count === 0) continue;
        vertexOf[cellOf(i, j, k)] = positions.length / 3;
        positions.push(min[0] + (i + sx / count) * cell, min[1] + (j + sy / count) * cell, min[2] + (k + sz / count) * cell);
      }
    }
  }

  // Each crossed edge along axis a, away from the grid's border: the four cells round it.
  const faces: number[] = [];
  const at = [0, 0, 0];
  for (let a = 0; a < 3; a += 1) {
    const [b, c] = [(a + 1) % 3, (a + 2) % 3];
    for (let k = 0; k < nz; k += 1) {
      for (let j = 0; j < ny; j += 1) {
        for (let i = 0; i < nx; i += 1) {
          at[0] = i;
          at[1] = j;
          at[2] = k;
          if (at[a]! >= n[a]! || at[b]! === 0 || at[c]! === 0) continue;
          const d0 = d[node(i, j, k)]!;
          const next = [i, j, k];
          next[a]! += 1;
          const d1 = d[node(next[0]!, next[1]!, next[2]!)]!;
          if (d0 < 0 === d1 < 0) continue;
          const around = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ].map(([db, dc]) => {
            const q = [i, j, k];
            q[b] = q[b]! - 1 + db!;
            q[c] = q[c]! - 1 + dc!;
            if (q[b]! >= n[b]! || q[c]! >= n[c]!) return -1;
            return vertexOf[cellOf(q[0]!, q[1]!, q[2]!)]!;
          });
          if (around.some((v) => v < 0)) continue;
          const [p, q, r, s] = around as [number, number, number, number];
          // Inside first along the axis: the surface faces down the axis.
          if (d0 < 0) faces.push(p, q, r, p, r, s);
          else faces.push(p, r, q, p, s, r);
        }
      }
    }
  }
  return { positions: Float32Array.from(positions), faces: Uint32Array.from(faces) };
}
