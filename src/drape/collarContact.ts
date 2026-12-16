type Edge = readonly [number, number];

export interface Contact {
  v: number;
  tri: [number, number, number];
  w: [number, number, number];
  n: [number, number, number];
  gap: number;
  /** Fraction along the first edge, zero for vertex-to-face contact. */
  edgeFraction?: number;
}

/** Interior closest points of AB and CD. Endpoints are handled by the
 * ordinary vertex/face search. Freeze the weights for one Newton step. */
export function edgeContact(P: Float64Array, a: number, b: number, c: number, d: number, gap: number): Contact | undefined {
  const ax = P[3*a]!, ay = P[3*a+1]!, az = P[3*a+2]!;
  const ux = P[3*b]! - ax, uy = P[3*b+1]! - ay, uz = P[3*b+2]! - az;
  const x = P[3*c]!, y = P[3*c+1]!, z = P[3*c+2]!;
  const vx = P[3*d]! - x, vy = P[3*d+1]! - y, vz = P[3*d+2]! - z;
  const rx = x - ax, ry = y - ay, rz = z - az;
  const uu = ux*ux + uy*uy + uz*uz, vv = vx*vx + vy*vy + vz*vz, uv = ux*vx + uy*vy + uz*vz;
  const den = uu*vv - uv*uv;
  if (den < 1e-15) return;
  const ru = rx*ux + ry*uy + rz*uz, rv = rx*vx + ry*vy + rz*vz;
  const s = (vv*ru - uv*rv)/den, t = (uv*ru - uu*rv)/den;
  if (s <= 0 || s >= 1 || t <= 0 || t >= 1) return;
  const nx = s*ux - rx - t*vx, ny = s*uy - ry - t*vy, nz = s*uz - rz - t*vz;
  const length = Math.hypot(nx, ny, nz);
  if (length > 4 * gap || length < 1e-10) return;
  // The four contact coefficients are (1-s, s, -(1-t), -t).
  return { v: a, tri: [b, c, d], w: [-s, 1-t, t], n: [nx/length, ny/length, nz/length], gap, edgeFraction: s };
}

/** The free fall can cross the raised shoulder seam between samples,
 * with all four endpoints still clear. Only test these two edge sets. */
export function collarContact(faces: Uint32Array, layer: Int8Array, shoulders: readonly number[], gap: number) {
  const fall: Edge[] = [], seam: Edge[] = [];
  const shoulder = new Set(shoulders);
  const seen = new Set<number>();
  for (let i = 0; i < faces.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = faces[i+j]!, b = faces[i+(j+1)%3]!;
    const edges = layer[a] === 2 && layer[b] === 2 ? fall : shoulder.has(a) && shoulder.has(b) ? seam : undefined;
    if (!edges) continue;
    const key = Math.min(a, b) * layer.length + Math.max(a, b);
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push([a, b]);
  }
  return (P: Float64Array, out: Contact[]) => {
    for (const [a, b] of fall) for (const [c, d] of seam) {
      const hit = edgeContact(P, a, b, c, d, gap);
      if (hit) out.push(hit);
    }
  };
}
