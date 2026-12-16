/** A binary min-heap of non-negative integers. */
class MinHeap {
  private items: number[] = [];

  push(x: number): void {
    const a = this.items;
    let i = a.push(x) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (a[up]! <= x) break;
      a[i] = a[up]!;
      i = up;
    }
    a[i] = x;
  }

  pop(): number {
    const a = this.items;
    const top = a[0]!;
    const last = a.pop()!;
    if (a.length > 0) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= a.length) break;
        if (c + 1 < a.length && a[c + 1]! < a[c]!) c += 1;
        if (a[c]! >= last) break;
        a[i] = a[c]!;
        i = c;
      }
      a[i] = last;
    }
    return top;
  }
}

// Count set bits in four parallel bytes, then sum the bytes.
function popcount(x: number): number {
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

function bitGraph(n: number, stride: number, degree: Int32Array) {
  const rows = new Uint32Array(n * stride);
  const words = new Uint32Array(stride);
  let count = 0;
  function add(a: number, b: number) {
    const i = a * stride + (b >>> 5);
    const bit = 1 << (b & 31);
    if (rows[i]! & bit) return;
    rows[i] = rows[i]! | bit;
    degree[a]! += 1;
  }
  function neighbours(v: number) {
    // Keep the nonempty words for all unions with this pivot row.
    count = 0;
    const around: number[] = [];
    for (let j = 0; j < stride; j++) {
      let bits = rows[v * stride + j]!;
      if (!bits) continue;
      words[count++] = j;
      while (bits) {
        around.push(32 * j + 31 - Math.clz32(bits & -bits));
        bits &= bits - 1;
      }
    }
    return around;
  }
  function remove(v: number, a: number, _around: number[], complete: boolean) {
    const offset = a * stride;
    rows[offset + (v >>> 5)]! &= ~(1 << (v & 31));
    degree[a]! -= 1;
    if (complete) return;
    // Union the pivot's neighbours into a's row, counting only new edges.
    // The union always adds a itself, so exclude that bit from the degree.
    let added = -1;
    for (let i = 0; i < count; i++) {
      const j = words[i]!;
      const fresh = rows[v * stride + j]! & ~rows[offset + j]!;
      if (!fresh) continue;
      rows[offset + j]! |= fresh;
      added += popcount(fresh);
    }
    rows[offset + (a >>> 5)]! &= ~(1 << (a & 31));
    degree[a]! += added;
  }
  return { add, neighbours, remove, finish() {} };
}

// Keep sparse storage for meshes whose quadratic bit table would be too large.
function sparseGraph(n: number, degree: Int32Array) {
  const graph = Array.from({ length: n }, () => new Set<number>());
  // Vertices last joined by the same elimination are already adjacent.
  const group = Uint32Array.from(graph, (_, v) => v);
  function add(a: number, b: number) {
    graph[a]!.add(b);
    degree[a] = graph[a]!.size;
  }
  function remove(v: number, a: number, around: number[], complete: boolean) {
    const row = graph[a]!;
    row.delete(v);
    if (!complete) for (const b of around) if (group[b] !== group[a]) row.add(b);
    degree[a] = row.size;
  }
  function finish(v: number, around: number[], k: number) {
    for (const a of around) group[a] = n + k;
    graph[v]!.clear();
  }
  return { add, neighbours: (v: number) => [...graph[v]!], remove, finish };
}

/** Cholesky column positions and their lower neighbours in original vertex IDs. */
export function eliminationPattern(n: number, faces: Uint32Array, links: Uint32Array, bitBudget = 16 * 1024 * 1024, preview = false) {
  const degree = new Int32Array(n);
  const stride = Math.ceil(n / 32);
  const { add, neighbours, remove, finish } = n * stride * 4 <= bitBudget
    ? bitGraph(n, stride, degree) : sparseGraph(n, degree);
  function link(a: number, b: number) {
    if (a === b) return;
    add(a, b);
    add(b, a);
  }
  for (let f = 0; f < faces.length; f += 3) for (let k = 0; k < 3; k += 1) link(faces[f + k]!, faces[f + ((k + 1) % 3)]!);
  for (let s = 0; s < links.length; s += 2) link(links[s]!, links[s + 1]!);

  const position = new Uint32Array(n);
  const below: number[][] = [];
  // Eliminating a vertex connects all its neighbours (a clique). Prefer vertices
  // where many of those connections already exist. If c neighbours form a known
  // clique, d² - c² counts the remaining ordered pairs, including the diagonal.
  // This estimates fill without recounting edges between neighbours at each step.
  const clique = new Uint32Array(n);
  // For the sparser preview stencil, weight the neighbours outside the
  // clique more heavily. Blend the count of triangular updates outside it
  // with 3*d*(d-c), an estimate that charges each such neighbour a full
  // column. Both terms vanish when the neighbourhood is already complete.
  const score = (v: number) => {
    const d = degree[v]!, c = clique[v]!;
    return preview ? (d - c) * (4 * d + c + 1) : d * d - c * c;
  };
  const heap = new MinHeap();
  for (let u = 0; u < n; u += 1) heap.push(score(u) * n + u);
  for (let k = 0; k < n; k += 1) {
    let v = -1;
    while (v < 0) {
      const top = heap.pop();
      const u = top % n;
      if (degree[u]! >= 0 && Math.floor(top / n) === score(u)) v = u;
    }
    position[v] = k;
    degree[v] = -1;
    const around = neighbours(v);
    below.push(around);
    // A complete neighbourhood needs no fill edges. In the dense tail,
    // its members also often keep the same score and existing heap entry.
    const complete = clique[v] === around.length;
    for (const a of around) {
      const previous = score(a);
      remove(v, a, around, complete);
      // The old clique lost at most v. The new one contains every other neighbour.
      clique[a] = Math.max(clique[a]! - 1, around.length - 1);
      const updated = score(a);
      if (updated !== previous) heap.push(updated * n + a);
    }
    finish(v, around, k);
  }
  return postorder(position, below);
}

/** Keep each branch together for the numeric factorisation. All rows below
 * a pivot are ancestors, so independent branches can move as units without
 * changing the fill graph. The order of floating-point updates can change. */
function postorder(position: Uint32Array, below: number[][]) {
  const n = position.length;
  // The first later neighbour is the parent. Each child already heads a
  // complete list ending with itself. Append it before its parent. Use n
  // as a common root for disconnected components and as the list terminator.
  const head = new Uint32Array(n + 1);
  const tail = new Uint32Array(n + 1);
  const next = new Uint32Array(n);
  for (let i = 0; i <= n; i++) head[i] = tail[i] = i;
  for (let i = 0; i < n; i++) {
    let parent = n;
    for (const v of below[i]!) parent = Math.min(parent, position[v]!);
    if (head[parent] === parent) head[parent] = head[i]!;
    else next[tail[parent]!] = head[i]!;
    tail[parent] = i;
    next[i] = parent;
  }
  // Once linked, reuse head for the old-to-new column map.
  const columns: number[][] = [];
  for (let i = head[n]!; i !== n; i = next[i]!) {
    head[i] = columns.length;
    columns.push(below[i]!);
  }
  for (let v = 0; v < n; v++) position[v] = head[position[v]!]!;
  return { position, below: columns };
}
