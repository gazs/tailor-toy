import { unmirrored } from '../draft/sewingPlan';
import { surfaceNets } from '../geom/surfaceNets';
import { insidePolygon } from '../geom/triangulate';
import { CM_PER_IN } from '../units';
import type { Form } from './body';
import type { DrapeGarment } from './garments';
import { rgb, type Surface } from './glView';
import type { DrapeMesh } from './mesh';

export const interliningColours = { canvas: '#e4c48f', chest: '#b87848', pads: '#47828a' };

/** Assign stiffness per cloth triangle using its centre on the flat cut. */
export function canvasLayers(garment: DrapeGarment, mesh: DrapeMesh) {
  const canvas = garment.canvas;
  const scale = garment.plan.units === 'cm' ? CM_PER_IN : 1;
  return Array.from({ length: mesh.faces.length / 3 }, (_, t) => {
    const a = mesh.faces[3 * t]!,
      b = mesh.faces[3 * t + 1]!,
      c = mesh.faces[3 * t + 2]!;
    const label = mesh.panels[mesh.panelOf[a]!]!;
    if (!canvas || unmirrored(label) !== canvas.piece) return 0;
    const x =
      ((mesh.rest[2 * a]! + mesh.rest[2 * b]! + mesh.rest[2 * c]!) / 3) * scale * (label === canvas.piece ? 1 : -1);
    const y = ((mesh.rest[2 * a + 1]! + mesh.rest[2 * b + 1]! + mesh.rest[2 * c + 1]!) / 3) * scale;
    if (!insidePolygon(canvas.main, { x, y })) return 0;
    return insidePolygon(canvas.chest, { x, y }) ? 2 : 1;
  });
}

type CutPoint = { x: number; y: number; weights: number[] };
type Point = { x: number; y: number };

// Split convex fragments along each outline edge. This also works for a
// concave canvas and leaves every new vertex attached to its cloth triangle.
function split(poly: CutPoint[], a: Point, b: Point) {
  const side = poly.map((p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
  if (Math.min(...side) >= -1e-8 || Math.max(...side) <= 1e-8) return [poly];
  const left: CutPoint[] = [],
    right: CutPoint[] = [];
  poly.forEach((p, i) => {
    const j = (i + 1) % poly.length,
      q = poly[j]!;
    const d = side[i]!,
      e = side[j]!;
    if (d >= 0) left.push(p);
    if (d <= 0) right.push(p);
    if (d * e < 0) {
      const t = d / (d - e);
      const v = {
        x: p.x + t * (q.x - p.x),
        y: p.y + t * (q.y - p.y),
        weights: p.weights.map((w, k) => w + t * (q.weights[k]! - w)),
      };
      left.push(v);
      right.push(v);
    }
  });
  return [left, right];
}

export function canvasView(mesh: DrapeMesh, garment: DrapeGarment) {
  const canvas = garment.canvas!;
  const scale = garment.plan.units === 'cm' ? CM_PER_IN : 1;
  const source: { ids: number[]; weights: number[] }[] = [],
    faces: number[] = [],
    colours: number[] = [];
  const palette = [rgb(interliningColours.canvas), rgb(interliningColours.chest)];
  const seen = new Map<string, number>();
  const lines = [canvas.main, canvas.chest].flatMap((loop) =>
    loop.map((a, i) => [a, loop[(i + 1) % loop.length]!] as const),
  );
  function prepare() {
    for (let t = 0; t < mesh.faces.length; t += 3) {
      const ids = [mesh.faces[t]!, mesh.faces[t + 1]!, mesh.faces[t + 2]!];
      const label = mesh.panels[mesh.panelOf[ids[0]!]!]!;
      if (unmirrored(label) !== canvas.piece) continue;
      let fragments = [
        ids.map((v, i) => ({
          x: mesh.rest[2 * v]! * scale * (label === canvas.piece ? 1 : -1),
          y: mesh.rest[2 * v + 1]! * scale,
          weights: ids.map((_, j) => Number(i === j)),
        })),
      ];
      for (const [a, b] of lines) fragments = fragments.flatMap((poly) => split(poly, a, b));
      for (const poly of fragments) {
        const centre = {
          x: poly.reduce((s, p) => s + p.x, 0) / poly.length,
          y: poly.reduce((s, p) => s + p.y, 0) / poly.length,
        };
        if (!insidePolygon(canvas.main, centre)) continue;
        const layer = Number(insidePolygon(canvas.chest, centre));
        const vertices = poly.map((p) => {
          const key =
            layer +
            '|' +
            ids
              .flatMap((id, k) => (p.weights[k]! > 1e-8 ? [id + '@' + p.weights[k]!.toFixed(8)] : []))
              .sort()
              .join(',');
          if (!seen.has(key)) {
            seen.set(key, source.length);
            source.push({ ids, weights: p.weights });
            colours.push(...palette[layer]!);
          }
          return seen.get(key)!;
        });
        for (let j = 2; j < vertices.length; j++) faces.push(vertices[0]!, vertices[j - 1]!, vertices[j]!);
      }
    }
    seen.clear();
    return { colours: Float32Array.from(colours), faces: Uint32Array.from(faces) };
  }
  let fixed: ReturnType<typeof prepare> | undefined;
  let previous: Float32Array | undefined;
  let surface: Surface;
  return (P: Float32Array) => {
    if (P !== previous) {
      fixed ??= prepare();
      const positions = new Float32Array(3 * source.length);
      source.forEach(({ ids, weights }, i) => {
        for (let k = 0; k < 3; k++)
          positions[3 * i + k] = ids.reduce((s, v, j) => s + weights[j]! * P[3 * v + k]!, 0) / (CM_PER_IN / 100);
      });
      surface = { ...fixed, positions };
      previous = P;
    }
    return surface;
  };
}

const pads = new WeakMap<Form, Surface>();

/** Sample the padded surface, keeping just the region lifted off the bare shoulder.
 * Pair each outer vertex with its projection on the wearer. Sampling the two skins
 * separately preserves the taper where the pad is thinner than one grid cell. */
export function shoulderPads(form: Form): Surface | undefined {
  const bare = form.unpadded;
  if (!bare) return;
  const cached = pads.get(form);
  if (cached) return cached;
  const { nape, armpit } = form.levels;
  const width = Math.max(13, 2 * armpit.a + 2);
  const { positions: points, faces: triangles } = surfaceNets(
    (x, y, z) => form.distance({ x, y, z }),
    [-width, armpit.y - 0.5, armpit.z - armpit.b - 3],
    [width, nape.y + 2, armpit.z + armpit.b + 3],
    0.14,
  );
  const positions: number[] = [],
    faces: number[] = [];
  const index = new Map<number, number>();
  const colour = rgb(interliningColours.pads);
  for (let k = 0; k < points.length; k += 3) {
    const p = { x: points[k]!, y: points[k + 1]!, z: points[k + 2]! };
    if (bare.distance(p) - form.distance(p) <= 0.001) continue;
    // Surface nets average crossing points and can sink below a thin tip.
    let outer = form.closest(p).point;
    // At the steep trimmed edge the gradient projection may oscillate.
    // Bracket the crossing along the skin normal there.
    if (Math.abs(form.distance(outer)) > 0.005) {
      const { normal: n } = bare.closest(p);
      let lo = -0.15, hi = 0.15;
      for (let i = 0; i < 12; i++) {
        const t = (lo + hi) / 2;
        outer = { x: p.x + t * n.x, y: p.y + t * n.y, z: p.z + t * n.z };
        if (form.distance(outer) < 0) lo = t;
        else hi = t;
      }
    }
    const q = bare.closest(outer).point;
    index.set(k / 3, positions.length / 3);
    positions.push(outer.x, outer.y, outer.z, q.x, q.y, q.z);
  }
  const border = new Map<number, [number, number]>();
  function edge(a: number, b: number) {
    const key = Math.min(a, b) * positions.length + Math.max(a, b);
    if (!border.delete(key)) border.set(key, [a, b]);
  }
  for (let k = 0; k < triangles.length; k += 3) {
    const a = index.get(triangles[k]!),
      b = index.get(triangles[k + 1]!),
      c = index.get(triangles[k + 2]!);
    if (a === undefined || b === undefined || c === undefined) continue;
    faces.push(a, b, c, c + 1, b + 1, a + 1);
    edge(a, b);
    edge(b, c);
    edge(c, a);
  }
  for (const [a, b] of border.values()) faces.push(b, a, a + 1, b, a + 1, b + 1);
  const colours = new Float32Array(positions.length);
  for (let k = 0; k < colours.length; k += 3) colours.set(colour, k);
  const result = { positions: Float32Array.from(positions), faces: Uint32Array.from(faces), colours };
  pads.set(form, result);
  return result;
}

/** Sample contact between cloth vertices over the front wing of each pad.
 * Measure on the cut so the same edges stay active as the wearer moves. */
export function shoulderContact(mesh: DrapeMesh): number[] {
  const shoulder = mesh.seams.filter(s => s.join === 'shoulderSeam' && unmirrored(s.b) === 'forepart')
    .flatMap(s => s.pairs.map(([, v]) => v));
  const seeds: number[] = [];
  const r = mesh.rest;
  mesh.panelOf.forEach((panel, v) => {
    if (shoulder.some(w => panel === mesh.panelOf[w] &&
        Math.hypot(r[2*v]! - r[2*w]!, r[2*v+1]! - r[2*w+1]!) < 4)) seeds.push(v);
  });
  return seeds;
}

/** Check form contact across both top sleeves, including edges away from the scye. */
export function sleeveContact(mesh: DrapeMesh): number[] {
  const vertices: number[] = [];
  mesh.panelOf.forEach((panel, v) => {
    if (unmirrored(mesh.panels[panel]!) === 'topsleeve') vertices.push(v);
  });
  return vertices;
}
