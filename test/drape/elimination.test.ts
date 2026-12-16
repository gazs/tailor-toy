import { expect, it } from 'vitest';
import { eliminationPattern } from '../../src/drape/elimination';

it('preserves the sparse ordering and fill across word boundaries', () => {
  // A triangulated patch, duplicate and reversed edges, a self-link,
  // a separate triangle and an isolated vertex.
  const faces = [96, 97, 98];
  for (let v = 0; v < 84; v++) {
    if (v % 12 !== 11) faces.push(v, v + 1, v + 12, v + 1, v + 13, v + 12);
  }
  const triangles = Uint32Array.from(faces);
  const links = Uint32Array.of(0, 31, 31, 0, 31, 31, 31, 32, 63, 64, 32, 95, 63, 0);
  const sparse = eliminationPattern(100, triangles, links, 0);
  const packed = eliminationPattern(100, triangles, links);
  expect(packed.position).toEqual(sparse.position);
  expect(packed.below).toEqual(sparse.below.map(row => row.sort((a, b) => a - b)));
});

it('breaks complete clique ties by vertex ID even at the sign bit', () => {
  const links = [];
  for (let i = 0; i < 64; i++) for (let j = i + 1; j < 64; j++) links.push(i, j);
  const { position, below } = eliminationPattern(64, new Uint32Array(), Uint32Array.from(links));
  expect([...position]).toEqual(Array.from({ length: 64 }, (_, i) => i));
  expect(below.map(row => row.length)).toEqual(Array.from({ length: 64 }, (_, i) => 63 - i));
});

it('reduces preview updates on a triangulated cloth patch with either graph representation', () => {
  const side = 32, n = side * side;
  const faces = [];
  for (let i = 0; i < n - side; i++) {
    if (i % side !== side - 1) faces.push(i, i + 1, i + side, i + 1, i + side + 1, i + side);
  }
  const triangles = Uint32Array.from(faces), links = new Uint32Array();
  const full = eliminationPattern(n, triangles, links);
  const preview = eliminationPattern(n, triangles, links, undefined, true);
  const sparse = eliminationPattern(n, triangles, links, 0, true);
  const updates = (rows: number[][]) => rows.reduce((sum, row) => sum + row.length * (row.length + 1) / 2, 0);
  expect(updates(preview.below)).toBeLessThan(updates(full.below));
  expect(preview.position).toEqual(sparse.position);
  expect(preview.below).toEqual(sparse.below.map(row => row.sort((a, b) => a - b)));
});

it('keeps full-solve subtrees contiguous and preserves the exact fill graph', () => {
  // Interleaved components with cycles, a branch and an isolated vertex.
  const n = 21;
  const links: number[] = [];
  for (let i = 0; i < 16; i++) links.push(i, i + 2);
  links.push(0, 8, 4, 12, 7, 13, 1, 17, 18, 4, 19, 7);
  const { position, below } = eliminationPattern(n, new Uint32Array(), Uint32Array.from(links));
  const vertices = Array.from(position.keys()).sort((a, b) => position[a]! - position[b]!);
  const graph = vertices.map(() => new Set<number>());
  for (let i = 0; i < links.length; i += 2) {
    const a = links[i]!, b = links[i + 1]!;
    graph[a]!.add(b);
    graph[b]!.add(a);
  }
  // Independently eliminate in the reported order. Each parent receives
  // whole subtrees, with the parent itself immediately after its children.
  const descendants = Array.from({ length: n + 1 }, () => [] as number[]);
  vertices.forEach((v, k) => {
    expect(position[v]).toBe(k);
    const row = graph[v]!;
    expect(new Set(below[k])).toEqual(row);
    let parent = n;
    for (const a of row) {
      parent = Math.min(parent, position[a]!);
      graph[a]!.delete(v);
      for (const b of row) if (a !== b) graph[a]!.add(b);
    }
    const subtree = descendants[k]!;
    subtree.push(k);
    expect(subtree[0]).toBe(k + 1 - subtree.length);
    descendants[parent]!.push(...subtree);
  });
});
