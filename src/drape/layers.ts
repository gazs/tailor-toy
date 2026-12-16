/** A frozen, sewn shell in solver coordinates (metres). */
export interface Shell {
  positions: Float32Array;
  faces: Uint32Array;
  sleeve?: Uint8Array;
  /** A coat skirt hangs around both trouser legs together. */
  bridgeLegs?: boolean;
  /** Effective spacing to the garment above, in metres. */
  clearance?: number;
  /** Transition from a free sleeve to the shoulder of the stand, in metres. */
  shoulder?: number;
}

/** The stand stops at the shoulder. Below it use the centre of each
 * hanging sleeve as a local axis, both to thread the next sleeve onto
 * it and to distinguish inward from outward at the forearm. */
function sleeveAxis({ positions: p, sleeve }: Shell) {
  const bands = new Map<number, { left: number; right: number; front: number; back: number }>();
  const band = (x: number, y: number) => Math.sign(x) * (1 + Math.round(y / 0.025));
  for (let v = 0; sleeve && v < sleeve.length; v++) {
    if (!sleeve[v]) continue;
    const x = p[3 * v]!, y = p[3 * v + 1]!, z = p[3 * v + 2]!;
    for (const offset of [-1, 0, 1]) {
      const id = band(x, y) + offset;
      const b = bands.get(id);
      if (!b) bands.set(id, { left: x, right: x, front: z, back: z });
      else {
        b.left = Math.min(b.left, x);
        b.right = Math.max(b.right, x);
        b.front = Math.max(b.front, z);
        b.back = Math.min(b.back, z);
      }
    }
  }
  return (x: number, y: number) => {
    const b = bands.get(band(x, y));
    return b && { x: (b.left + b.right) / 2, z: (b.front + b.back) / 2 };
  };
}

export function threadSleeves(outer: Shell, inner: Shell) {
  const axis = sleeveAxis(inner);
  const start = sleeveAxis(outer);
  const { positions: p, sleeve } = outer;
  for (let v = 0; sleeve && v < sleeve.length; v++) {
    if (!sleeve[v]) continue;
    const x = p[3 * v]!, y = p[3 * v + 1]!;
    // Avoid chasing the narrowing shirt cap with the top of the coat.
    // Translate its whole head together from the last full sleeve section.
    const level = inner.shoulder === undefined ? y : Math.min(y, inner.shoulder - 0.12);
    const a = start(x, level);
    const b = axis(x, level);
    if (!a || !b) continue;
    p[3 * v] = x + b.x - a.x;
    p[3 * v + 2] = p[3 * v + 2]! + b.z - a.z;
  }
}

type Distance = (x: number, y: number, z: number) => number;

// A loose trouser front can stand farther from the body than the contact
// balls reach. Their inner sides then pull a coat hem into the gap. Use
// solid convex sections instead, so even a deep overlap pushes outwards.
function trouserEnvelope({ positions: p, clearance = 0.003 }: Shell): Distance {
  const step = 0.012;
  const directions = 32;
  const nx = Float64Array.from({ length: directions }, (_, i) => Math.cos(2 * Math.PI * i / directions));
  const nz = nx.map((_, i) => Math.sin(2 * Math.PI * i / directions));
  let bottom = Infinity, top = -Infinity;
  for (let i = 1; i < p.length; i += 3) {
    bottom = Math.min(bottom, p[i]!);
    top = Math.max(top, p[i]!);
  }
  const rows = Math.ceil((top - bottom) / step) + 2;
  const support = new Float64Array(rows * directions).fill(-Infinity);
  // Stamp each vertex into both bounding sections, then limit the slope
  // between sections to bridge sparse rows and soften individual pleats.
  for (let i = 0; i < p.length; i += 3) {
    const row = Math.floor((p[i + 1]! - bottom) / step);
    for (let j = 0; j < directions; j++) {
      const d = nx[j]! * p[i]! + nz[j]! * p[i + 2]! + clearance;
      const k = row * directions + j;
      support[k] = Math.max(support[k]!, d);
      support[k + directions] = Math.max(support[k + directions]!, d);
    }
  }
  for (let i = directions; i < support.length; i++)
    support[i] = Math.max(support[i]!, support[i - directions]! - step);
  for (let i = support.length - directions - 1; i >= 0; i--)
    support[i] = Math.max(support[i]!, support[i + directions]! - step);

  return (x, y, z) => {
    const end = Math.max(bottom - y, y - top) - clearance;
    if (end > 0.01) return Infinity;
    const level = Math.max(0, Math.min(top - bottom, y - bottom)) / step;
    const row = Math.floor(level), t = level - row;
    let d = end;
    for (let j = 0; j < directions; j++) {
      const k = row * directions + j;
      const extent = (1 - t) * support[k]! + t * support[k + directions]!;
      d = Math.max(d, nx[j]! * x + nz[j]! * z - extent);
    }
    return d;
  };
}

/**
 * Approximate the dressed stand by a union of inward-facing balls tangent
 * to the inner cloth, plus 3 mm for thickness and facings. Use the body's
 * gradient rather than winding: mirrored panels and turned lapels both
 * need to push the next garment away from the body. This smooths creases
 * and leaves loose hems open. Sample once, not on every Newton trial.
 */
export function dressedDistance(body: Distance, shells: Shell[]): Distance {
  if (!shells.length) return body;
  const envelopes = shells.filter(shell => shell.bridgeLegs && shell.positions.length).map(trouserEnvelope);
  if (envelopes.length) {
    const rest = dressedDistance(body, shells.filter(shell => !shell.bridgeLegs));
    return (x, y, z) => {
      let d = rest(x, y, z);
      for (const envelope of envelopes) d = Math.min(d, envelope(x, y, z));
      return d;
    };
  }
  const cell = 0.006;
  const radius = 0.024;
  const reach = 6;
  // Sparse blocks of 8³ grid nodes, including only the neighbourhood of cloth.
  const blocks = new Map<number, Float32Array>();
  const key = (x: number, y: number, z: number) => ((x >> 3) * 1024 + (y >> 3)) * 1024 + (z >> 3);
  const index = (x: number, y: number, z: number) => (x & 7) * 64 + (y & 7) * 8 + (z & 7);
  const far = 0.009;
  function stamp(x: number, y: number, z: number, clearance: number, axis?: { x: number; z: number }) {
    const e = 0.0001;
    const nx = axis ? x - axis.x : body(x + e, y, z) - body(x - e, y, z);
    const ny = axis ? 0 : body(x, y + e, z) - body(x, y - e, z);
    const nz = axis ? z - axis.z : body(x, y, z + e) - body(x, y, z - e);
    const scale = (radius - clearance) / (Math.hypot(nx, ny, nz) || 1);
    const a = (x - nx * scale) / cell, b = (y - ny * scale) / cell, c = (z - nz * scale) / cell;
    for (let i = Math.ceil(a - reach); i <= a + reach; i++) {
      for (let j = Math.ceil(b - reach); j <= b + reach; j++) {
        const r = (i - a) ** 2 + (j - b) ** 2;
        if (r >= reach ** 2) continue;
        for (let k = Math.ceil(c - reach); k <= c + reach; k++) {
          const d = Math.sqrt(r + (k - c) ** 2) * cell - radius;
          if (d >= far) continue;
          const id = key(i, j, k);
          let block = blocks.get(id);
          if (!block) blocks.set(id, block = new Float32Array(512).fill(far));
          const n = index(i, j, k);
          if (d < block[n]!) block[n] = d;
        }
      }
    }
  }
  for (const shell of shells) {
    const { positions: p, faces, sleeve } = shell;
    const axis = sleeveAxis(shell);
    function sample(i: number, x: number, y: number, z: number) {
      const tube = sleeve?.[i / 3] && (shell.shoulder === undefined || y < shell.shoulder);
      stamp(x, y, z, tube ? 0.003 : shell.clearance ?? 0.003, tube ? axis(x, y) : undefined);
    }
    for (let i = 0; i < p.length; i += 3) sample(i, p[i]!, p[i + 1]!, p[i + 2]!);
    for (let i = 0; i < faces.length; i += 3) {
      const a = 3 * faces[i]!, b = 3 * faces[i + 1]!, c = 3 * faces[i + 2]!;
      const centre = (k: number) => (p[a + k]! + p[b + k]! + p[c + k]!) / 3;
      sample(a, centre(0), centre(1), centre(2));
    }
  }
  const at = (i: number, j: number, k: number) => blocks.get(key(i, j, k))?.[index(i, j, k)] ?? far;
  return (x, y, z) => {
    const a = x / cell, b = y / cell, c = z / cell;
    const i = Math.floor(a), j = Math.floor(b), k = Math.floor(c);
    const row = (u: number, v: number) => (1 - (c - k)) * at(u, v, k) + (c - k) * at(u, v, k + 1);
    const plane = (u: number) => (1 - (b - j)) * row(u, j) + (b - j) * row(u, j + 1);
    const d = (1 - (a - i)) * plane(i) + (a - i) * plane(i + 1);
    const bare = body(x, y, z);
    return d >= far - 1e-8 ? bare : Math.min(bare, d);
  };
}
