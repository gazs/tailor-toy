import type { Point } from '../geom/types';
import { cross, dist, lerp, scale, sub } from '../geom/vec';
import { distanceToPolygon, distanceToSegment, insidePolygon, triangulateInside } from '../geom/triangulate';
import { CM_PER_IN } from '../units';
import { vertexNormals, type Surface } from './glView';
import type { DrapeMesh } from './mesh';
import { pocketCoordinates, type CoatPockets } from './pockets';

const step = 0.36; // inches

/** Cut the actual rounded outline, retaining the mouth as a row of stitches. */
function cut(points: readonly Point[], unit: number) {
  const ring = points.map(p => scale(p, 1 / unit));
  const outline = ring.flatMap((a, i) => {
    const b = ring[(i + 1) % ring.length]!;
    const count = Math.ceil(dist(a, b) / step);
    return Array.from({ length: count }, (_, j) => lerp(a, b, j / count));
  });
  const xs = ring.map((p) => p.x),
    ys = ring.map((p) => p.y);
  const interior: Point[] = [];
  for (let x = Math.min(...xs); x < Math.max(...xs); x += step) {
    for (let y = Math.min(...ys); y < Math.max(...ys); y += step) {
      const p = { x, y };
      if (insidePolygon(ring, p) && distanceToPolygon(ring, p) > step / 2) interior.push(p);
    }
  }
  return triangulateInside(outline, interior);
}

/** Sample the sewn front in pocket coordinates. In a dart gap use the
 * closest cloth edge, never extrapolate a skinny triangle across a cut. */
export function support(mesh: DrapeMesh, coords: Float32Array, side: number, vertices: Point[]) {
  const points = Array.from(mesh.panelOf.keys(), (i) => ({ x: coords[3 * i]!, y: coords[3 * i + 1]! }));
  const xs = vertices.map((p) => p.x),
    ys = vertices.map((p) => p.y);
  const left = Math.min(...xs) - 0.5,
    right = Math.max(...xs) + 0.5;
  const bottom = Math.min(...ys) - 0.5,
    top = Math.max(...ys) + 0.5;
  const faces: { a: number; b: number; c: number; ab: Point; ac: Point; det: number }[] = [];
  for (let i = 0; i < mesh.faces.length; i += 3) {
    const a = mesh.faces[i]!,
      b = mesh.faces[i + 1]!,
      c = mesh.faces[i + 2]!;
    if (coords[3 * a + 2] !== side) continue;
    const tri = [points[a]!, points[b]!, points[c]!];
    if (
      tri.every((p) => p.x < left) ||
      tri.every((p) => p.x > right) ||
      tri.every((p) => p.y < bottom) ||
      tri.every((p) => p.y > top)
    )
      continue;
    const ab = sub(points[b]!, points[a]!),
      ac = sub(points[c]!, points[a]!);
    const det = cross(ab, ac);
    if (Math.abs(det) > 1e-8) faces.push({ a, b, c, ab, ac, det });
  }
  if (!faces.length) return;
  return vertices.map((p) => {
    let best = Infinity;
    let anchor!: { a: number; b: number; c: number; u: number; v: number };
    for (const { a, b, c, ab, ac, det } of faces) {
      const d = sub(p, points[a]!);
      const u = cross(d, ac) / det,
        v = cross(ab, d) / det;
      if (u >= 0 && v >= 0 && u + v <= 1) return { a, b, c, u, v };
      const x = Math.max(0, u),
        y = Math.max(0, v),
        sum = x + y + Math.max(0, 1 - u - v);
      const gap = Math.hypot(d.x - (x * ab.x + y * ac.x) / sum, d.y - (x * ab.y + y * ac.y) / sum);
      if (gap < best) {
        best = gap;
        anchor = { a, b, c, u: x / sum, v: y / sum };
      }
    }
    return anchor;
  });
}

/** One continuous grain per flap, matched on the forepart even where
 * the flap bridges a sidebody seam. The coat drives the flap, so adding
 * the extra cloth cannot change the fitting or the cached solver mesh. */
export function cutFlaps(
  pockets: CoatPockets,
  metric: boolean,
  mesh: DrapeMesh,
  onCloth: (panel: number, point: Point) => [number, number],
  colours: Float32Array,
) {
  const unit = metric ? CM_PER_IN : 1;
  if (pockets.style !== 'flap') return;
  const coords = pocketCoordinates(mesh, Array.from(mesh.panelOf.keys()), mesh.panelOf.length);
  const hip: readonly Point[] = pockets.hip.map(([p]) => p);
  const hipCut = cut(hip, unit);
  const pieces = [
    { ...hipCut, ring: hip, mirror: false },
    { ...hipCut, ring: hip, mirror: true },
  ];
  if (pockets.breastFlap)
    pieces.push({ ...cut(pockets.breastFlap, unit), ring: pockets.breastFlap, mirror: false });

  const anchors: NonNullable<ReturnType<typeof support>> = [];
  const sewn: boolean[] = [], trianglesOut: number[] = [], rim: number[] = [], edge: number[] = [];
  const n = pieces.reduce((count, piece) => count + piece.vertices.length, 0);
  const size = n + pieces.reduce((count, piece) => count + piece.vertexOf.length, 0);
  const flat = new Float32Array(2 * size), colour = new Float32Array(3 * size);
  const front = mesh.panels.includes('forepart') ? 'forepart' : 'front';
  const links: { a: number; b: number; length: number; wa: number; wb: number }[] = [];
  for (const { vertices, triangles, vertexOf, ring, mirror } of pieces) {
    const off = anchors.length;
    const samples = support(mesh, coords, mirror ? -1 : 1, vertices);
    if (!samples) return;
    anchors.push(...samples);
    const panel = mesh.panels.indexOf(front + (mirror ? ' mirrored' : ''));
    const swatch = mesh.panelOf.indexOf(panel);
    for (const [a, b, c] of triangles) trianglesOut.push(a + off, (mirror ? b : c) + off, (mirror ? c : b) + off);
    vertices.forEach((p, i) => {
      const j = i + off;
      sewn.push(distanceToSegment(scale(p, unit), ring[0]!, ring[1]!) < 1e-5);
      flat.set(onCloth(panel, { x: mirror ? -p.x : p.x, y: p.y }), 2 * j);
      colour.set(colours.subarray(3 * swatch, 3 * swatch + 3), 3 * j);
    });
    const start = n + edge.length;
    vertexOf.forEach((v, i) => {
      const a = v + off, b = vertexOf[(i + 1) % vertexOf.length]! + off;
      const c = start + i, d = start + ((i + 1) % vertexOf.length);
      edge.push(a);
      flat.set(flat.subarray(2 * a, 2 * a + 2), 2 * c);
      for (let k = 0; k < 3; k++) colour[3 * c + k] = colour[3 * a + k]! * 0.45;
      rim.push(a, b, c, c, b, d);
    });
    // Brace each flap independently. Only its mouth is pinned.
    for (let a = off; a < anchors.length; a++)
      for (let b = a + 1; b < anchors.length; b++) {
        const length = dist(vertices[a - off]!, vertices[b - off]!);
        if (length > 1.1 || (sewn[a] && sewn[b])) continue;
        const strength = length < 0.55 ? 0.38 : 0.09;
        links.push({ a: 3 * a, b: 3 * b, length, wa: sewn[a] ? 0 : strength, wb: sewn[b] ? 0 : strength });
      }
  }
  const faces = Uint32Array.from(trianglesOut), extraFaces = Uint32Array.from(rim);
  const insideOut = new Uint8Array(size).fill(1);
  const base = new Float32Array(3 * n), normal = new Float32Array(3 * n);
  return (shell: Float32Array): Surface => {
    const positions = new Float32Array(3 * size);
    anchors.forEach(({ a, b, c, u, v }, i) => {
      for (let k = 0; k < 3; k++)
        base[3 * i + k] = (1 - u - v) * shell[3 * a + k]! + u * shell[3 * b + k]! + v * shell[3 * c + k]!;
    });
    vertexNormals(base, faces, normal);
    for (let i = 0; i < base.length; i += 3) {
      const len = Math.hypot(normal[i]!, normal[i + 1]!, normal[i + 2]!) || 1;
      for (let j = i; j < i + 3; j++) {
        normal[j] = normal[j]! / len;
        positions[j] = base[j]! + normal[j]! * (sewn[i / 3] ? 0.045 : 0.095);
      }
    }
    for (let pass = 0; pass < 4; pass++) {
      for (const { a, b, length, wa, wb } of links) {
        const dx = positions[b]! - positions[a]!,
          dy = positions[b + 1]! - positions[a + 1]!,
          dz = positions[b + 2]! - positions[a + 2]!;
        const correction = 1 - length / (Math.hypot(dx, dy, dz) || 1);
        for (let k = 0; k < 3; k++) {
          const delta = (positions[b + k]! - positions[a + k]!) * correction;
          positions[a + k] = positions[a + k]! + wa * delta;
          positions[b + k] = positions[b + k]! - wb * delta;
        }
      }
      for (let i = 0; i < base.length; i += 3) {
        if (sewn[i / 3]) continue;
        let gap = 0;
        for (let j = i; j < i + 3; j++) gap += (positions[j]! - base[j]!) * normal[j]!;
        if (gap < 0.075) for (let j = i; j < i + 3; j++) positions[j] = positions[j]! + (0.075 - gap) * normal[j]!;
      }
    }
    for (let i = 0; i < edge.length; i++) {
      const v = edge[i]!;
      for (let k = 0; k < 3; k++) positions[3 * (n + i) + k] = positions[3 * v + k]! - 0.055 * normal[3 * v + k]!;
    }
    return { positions, faces, extraFaces, colours: colour, flat, insideOut };
  };
}
