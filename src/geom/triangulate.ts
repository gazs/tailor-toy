/**
 * Delaunay triangulation of a point set (Bowyer–Watson), and the filter that keeps a
 * triangulation inside an outline.
 *
 * O(n·t): every insertion scans every triangle. Fine at the few hundred to couple of
 * thousand points a pattern piece meshes to.
 */

import type { Point } from './types';

export type Triangle = readonly [number, number, number];

/** Delaunay triangles over `points`, as index triples, counter-clockwise in a y-up frame. */
export function delaunay(points: readonly Point[]): Triangle[] {
  const n = points.length;
  if (n < 3) return [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  // A triangle far round everything, its three corners appended after the real points.
  const pts: Point[] = [
    ...points,
    { x: cx - 20 * span, y: cy - 10 * span },
    { x: cx + 20 * span, y: cy - 10 * span },
    { x: cx, y: cy + 20 * span },
  ];

  interface Tri {
    readonly v: [number, number, number];
    readonly cx: number;
    readonly cy: number;
    readonly r2: number;
  }
  const make = (a: number, b: number, c: number): Tri => {
    const A = pts[a]!;
    const B = pts[b]!;
    const C = pts[c]!;
    const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
    const a2 = A.x * A.x + A.y * A.y;
    const b2 = B.x * B.x + B.y * B.y;
    const c2 = C.x * C.x + C.y * C.y;
    const ux = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d;
    const uy = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d;
    return { v: [a, b, c], cx: ux, cy: uy, r2: (A.x - ux) ** 2 + (A.y - uy) ** 2 };
  };

  const tris: Tri[] = [make(n, n + 1, n + 2)];
  for (let i = 0; i < n; i += 1) {
    const p = pts[i]!;
    // Compact survivors in place, preserving insertion order. Each edge of
    // the cavity belongs to one removed triangle. Shared edges are internal.
    let kept = 0;
    const boundary = new Map<number, [number, number] | null>();
    for (const t of tris) {
      if ((p.x - t.cx) ** 2 + (p.y - t.cy) ** 2 < t.r2 * (1 + 1e-12)) {
        for (let k = 0; k < 3; k++) {
          const a = t.v[k]!, b = t.v[(k + 1) % 3]!;
          const key = Math.min(a, b) * (n + 3) + Math.max(a, b);
          boundary.set(key, boundary.has(key) ? null : [a, b]);
        }
      } else tris[kept++] = t;
    }
    tris.length = kept;
    for (const edge of boundary.values()) if (edge) tris.push(make(edge[0], edge[1], i));
  }

  const out: Triangle[] = [];
  for (const t of tris) {
    const [a, b, c] = t.v;
    if (a >= n || b >= n || c >= n) continue;
    const A = points[a]!;
    const B = points[b]!;
    const C = points[c]!;
    const cross = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
    if (Math.abs(cross) < 1e-12) continue;
    out.push(cross > 0 ? [a, b, c] : [a, c, b]);
  }
  return out;
}

/** Even–odd point-in-polygon. */
export function insidePolygon(poly: readonly Point[], p: Point): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Distance from `p` to the nearest edge of a closed polygon. */
export function distanceToPolygon(poly: readonly Point[], p: Point): number {
  let best = Infinity;
  for (let i = 0; i < poly.length; i += 1) best = Math.min(best, distanceToSegment(p, poly[i]!, poly[(i + 1) % poly.length]!));
  return best;
}

export function distanceToSegment(p: Point, a: Point, b: Point): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const len2 = abx * abx + aby * aby;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2));
  return Math.hypot(p.x - (a.x + t * abx), p.y - (a.y + t * aby));
}

/**
 * Triangulate a piece: its outline (in order) plus interior points, keeping only the
 * triangles whose centroid is inside the outline.
 *
 * The outline may visit a point twice: a hole reached by a **bridge**, walked out and back
 * along the same line, so the hole is part of the one ring. Repeated points become one
 * vertex and the cloth is continuous across the bridge. `vertexOf` maps each outline
 * position to its vertex; interior points follow the outline's vertices in order.
 *
 * Outline edges the Delaunay triangulation crosses are flipped in (`recoverEdge`): a slit
 * narrower than the outline's sampling, a pocket's two lips, keeps both its lips.
 * `missingOutlineEdges` counts any still missing, the bridge's excepted.
 */
export function triangulateInside(
  outline: readonly Point[],
  interior: readonly Point[],
): { vertices: Point[]; vertexOf: number[]; triangles: Triangle[]; missingOutlineEdges: number } {
  const vertices: Point[] = [];
  const seen = new Map<string, number>();
  const vertexOf = outline.map((p) => {
    const key = `${p.x},${p.y}`;
    const found = seen.get(key);
    if (found !== undefined) return found;
    vertices.push(p);
    seen.set(key, vertices.length - 1);
    return vertices.length - 1;
  });
  vertices.push(...interior);
  const all = delaunay(vertices).map((t): [number, number, number] => [...t]);
  // Only the edges the triangulation lacks: no edge crosses one it already has.
  const V = vertices.length;
  const key = (a: number, b: number) => Math.min(a, b) * V + Math.max(a, b);
  function edgesOf(tris: readonly Triangle[]) {
    const edges = new Set<number>();
    for (const [a, b, c] of tris) {
      edges.add(key(a, b));
      edges.add(key(b, c));
      edges.add(key(c, a));
    }
    return edges;
  }
  let present = edgesOf(all);
  for (let i = 0; i < outline.length; i += 1) {
    const [u, v] = [vertexOf[i]!, vertexOf[(i + 1) % outline.length]!];
    if (u === v || present.has(key(u, v))) continue;
    recoverEdge(vertices, all, u, v);
    present = edgesOf(all);
  }
  const triangles = all.filter(([a, b, c]) => {
    const A = vertices[a]!;
    const B = vertices[b]!;
    const C = vertices[c]!;
    return insidePolygon(outline, { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 });
  });
  const edges = edgesOf(triangles);
  const walked = new Map<number, number>();
  const outlineEdges = outline.map((_, i) => key(vertexOf[i]!, vertexOf[(i + 1) % outline.length]!));
  for (const e of outlineEdges) walked.set(e, (walked.get(e) ?? 0) + 1);
  const missing = outlineEdges.filter((e) => walked.get(e) === 1 && !edges.has(e)).length;
  return { vertices, vertexOf, triangles, missingOutlineEdges: missing };
}

const orient = (p: Point, q: Point, r: Point): number => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
const crosses = (a: Point, b: Point, c: Point, d: Point): boolean =>
  orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0;

/**
 * Make u–v an edge of the counter-clockwise triangles `tris`, in place: flip any edge that
 * crosses it and is the diagonal of a convex quad, until none crosses (Sloan 1993).
 *
 * ponytail: every flip scans every triangle; fine for the few edges a piece is missing, which
 * are all it is called for.
 */
function recoverEdge(P: readonly Point[], tris: [number, number, number][], u: number, v: number): void {
  if (u === v) return;
  for (let guard = 0; guard < 10000; guard += 1) {
    const owner = new Map<string, number>();
    let flipped = false;
    let crossing = false;
    for (let t = 0; t < tris.length && !flipped; t += 1) {
      for (let k = 0; k < 3 && !flipped; k += 1) {
        const a = tris[t]![k]!;
        const b = tris[t]![(k + 1) % 3]!;
        owner.set(`${a},${b}`, t);
        if (!crosses(P[a]!, P[b]!, P[u]!, P[v]!)) continue;
        crossing = true;
        const s = owner.get(`${b},${a}`) ?? tris.findIndex((q) => q.some((x, j) => x === b && q[(j + 1) % 3] === a));
        if (s < 0) continue;
        const c = tris[t]![(k + 2) % 3]!;
        const d = tris[s]!.find((x) => x !== a && x !== b)!;
        if (!crosses(P[a]!, P[b]!, P[c]!, P[d]!)) continue;
        tris[t] = [a, d, c];
        tris[s] = [d, b, c];
        flipped = true;
      }
    }
    if (!crossing || !flipped) return;
  }
}
