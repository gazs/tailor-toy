import { isCollarCentre, unmirrored } from '../draft/sewingPlan';
import type { DrapeMesh } from './mesh';
import type { Facing } from './facing';

type V = [number, number, number];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V, t: number): V => [a[0] * t, a[1] * t, a[2] * t];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length = (a: V) => Math.sqrt(dot(a, a));
const unit = (a: V) => mul(a, 1 / Math.max(length(a), 1e-9));
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const mix = (a: V, b: V, t: number) => add(a, mul(sub(b, a), t));
const mm = 25.4;

// Allow for the turn beyond the felt, in inches along the flat edge.
// Both the topcloth springs and rendered rim use this same allowance.
export const turnAllowance = (run: number) => (1.5 + 1.6 * Math.exp(-(((run - 3) / 1.25) ** 2))) / mm;

function segment(p: V, a: V, b: V) {
  const d = sub(b, a);
  return clamp(dot(sub(p, a), d) / Math.max(dot(d, d), 1e-12));
}

function closest(p: V, [a, b, c]: [V, V, V]) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
  const u = dot(ab, ap), v = dot(ac, ap);
  if (u <= 0 && v <= 0) return a;
  const bp = sub(p, b), w = dot(ab, bp), x = dot(ac, bp);
  if (w >= 0 && x <= w) return b;
  const s = u * x - w * v;
  if (s <= 0 && u >= 0 && w <= 0) return mix(a, b, segment(p, a, b));
  const cp = sub(p, c), y = dot(ab, cp), z = dot(ac, cp);
  if (z >= 0 && y <= z) return c;
  const t = y * v - u * z;
  if (t <= 0 && v >= 0 && z <= 0) return mix(a, c, segment(p, a, c));
  const r = w * z - y * x;
  if (r <= 0 && x >= w && y >= z) return mix(b, c, segment(p, b, c));
  const det = r + s + t;
  return det > 1e-12 ? add(a, add(mul(ab, t / det), mul(ac, s / det))) : a;
}

// Spatial bins for the fixed coat. Distances beyond one cell are capped
// so a loose tip cannot dominate both shoulders in the fitting score.
function coatSurface(mesh: DrapeMesh, xyz: V[], high: number, low: number) {
  const bins = new Map<number, [V, V, V][]>();
  const cell = 32, bin = (x: number) => Math.floor(x / cell);
  const key = (x: number, y: number, z: number) => x + 4096 * (y + 4096 * z);
  const { faces, panels, panelOf } = mesh;
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i]!;
    if (panels[panelOf[a]!]!.includes('collar')) continue;
    const tri: [V, V, V] = [xyz[a]!, xyz[faces[i + 1]!]!, xyz[faces[i + 2]!]!];
    const [p, q, r] = tri;
    if (Math.max(p[1], q[1], r[1]) < low - 64 || Math.min(p[1], q[1], r[1]) > high + 64) continue;
    const min = (j: number) => bin(Math.min(p[j]!, q[j]!, r[j]!));
    const max = (j: number) => bin(Math.max(p[j]!, q[j]!, r[j]!));
    const x1 = max(0), y1 = max(1), z1 = max(2);
    for (let x = min(0); x <= x1; x++) for (let y = min(1); y <= y1; y++) for (let z = min(2); z <= z1; z++) {
      const k = key(x, y, z), list = bins.get(k);
      if (list) list.push(tri); else bins.set(k, [tri]);
    }
  }
  return (p: V) => {
    let d2 = cell * cell, point: V | undefined;
    const x = bin(p[0]), y = bin(p[1]), z = bin(p[2]);
    for (let i = x - 1; i <= x + 1; i++) for (let j = y - 1; j <= y + 1; j++) for (let k = z - 1; k <= z + 1; k++) {
      const list = bins.get(key(i, j, k));
      if (!list) continue;
      for (const tri of list) {
        const f = closest(p, tri), delta = sub(p, f), d = dot(delta, delta);
        if (d < d2) { d2 = d; point = f; }
      }
    }
    return { distance: Math.sqrt(d2), point };
  };
}

function arc(path: number[], points: V[]) {
  const s = [0];
  for (let i = 1; i < path.length; i++) s.push(s[i - 1]! + length(sub(points[path[i]!]!, points[path[i - 1]!]!)));
  return s;
}

/** Trace the free edge from centre back towards the gorge. A separate
 * stand and a centre fold are both valid constructions for a turned fall. */
export function collarPattern(mesh: DrapeMesh, layer: Int8Array, top: Facing & { piece: string }) {
  const { panelOf, panels, rest } = mesh;
  const centre = mesh.seams.find(s => isCollarCentre(s) && s.a === top.piece);
  if (!centre?.pairs.length) return;
  const flat = Array.from(panelOf, (_, v): V => [rest[2 * v]!, rest[2 * v + 1]!, 0]);
  const locked = new Set<number>();
  const vertices = [...new Set(top.source)];
  const ids = new Set(vertices);
  for (const seam of mesh.seams) if (seam !== centre)
    for (const [a, b] of seam.pairs) {
      if (ids.has(a)) locked.add(a);
      if (ids.has(b)) locked.add(b);
    }
  const adjacency = new Map<number, number[]>();
  const springs: [number, number][] = [];
  const counts = new Map<number, number>();
  for (let i = 0; i < mesh.faces.length; i += 3) {
    if (!ids.has(mesh.faces[i]!)) continue;
    for (let j = 0; j < 3; j++) {
      const a = mesh.faces[i + j]!, b = mesh.faces[i + (j + 1) % 3]!;
      const key = Math.min(a, b) * panelOf.length + Math.max(a, b);
      if (!counts.has(key)) springs.push([a, b]);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  for (const [a, b] of springs) if (counts.get(Math.min(a, b) * panelOf.length + Math.max(a, b)) === 1) {
    for (const [i, j] of [[a, b], [b, a]] as const) adjacency.set(i, [...adjacency.get(i) ?? [], j]);
  }
  const sides = [];
  for (const side of [0, 1] as const) {
    const seam = centre.pairs.map(pair => pair[side]);
    const start = seam.find(v => layer[v]! > 0 && adjacency.get(v)?.some(w => !seam.includes(w)));
    if (start === undefined) return;
    const panel = panelOf[start]!;
    const hem = [start];
    while (true) {
      const next = adjacency.get(hem.at(-1)!)?.find(v => !hem.includes(v) && !seam.includes(v) && layer[v]! > 0);
      if (next === undefined) break;
      hem.push(next);
      if (locked.has(next)) break;
    }
    const roll = [...new Set(mesh.foldEdges.filter(([a]) => panelOf[a] === panel).flat())];
    const neck = mesh.seams.find(s => s.join === 'collar' && s.b === (side ? 'back mirrored' : 'back') &&
      (s.a === panels[panel] || unmirrored(s.a) === 'collar stand'));
    if (hem.length < 3 || roll.length < 2 || !neck?.pairs.length) return;
    if (seam.includes(roll.at(-1)!)) roll.reverse();
    const shoulder = neck.pairs.at(-1)![0];
    const standJoin = mesh.seams.find(s => s.join === 'collarStand' && s.b === panels[panel]);
    const match = standJoin ? standJoin.pairs.reduce((best, pair) =>
      length(sub(flat[pair[0]]!, flat[shoulder]!)) < length(sub(flat[best[0]]!, flat[shoulder]!)) ? pair : best)[1] : shoulder;
    const along = arc(roll, flat), edge = arc(hem, flat);
    const at = roll.reduce((p, v, i) => length(sub(flat[v]!, flat[match]!)) < length(sub(flat[roll[p]!]!, flat[match]!)) ? i : p, 0);
    const station = along[at]!;
    if (!(station > 0 && edge.at(-1)! > 0)) return;
    sides.push({ hem, roll, along, edge, station, stand: length(sub(flat[roll[at]!]!, flat[match]!)) * mm, panel });
  }
  return { sides, flat, locked, vertices, springs, centre };
}

type Pattern = NonNullable<ReturnType<typeof collarPattern>>;
type Shape = { width: number; turn: number; front: number; rear: number; spring: number; centre: number; spread: number; lapel: number };

function sample(path: number[], s: number[], points: V[], at: number) {
  let i = 1;
  while (i + 1 < path.length && s[i]! < at) i++;
  return mix(points[path[i - 1]!]!, points[path[i]!]!, clamp((at - s[i - 1]!) / Math.max(s[i]! - s[i - 1]!, 1e-8)));
}

// The two paper panels meet 3/8 inch inside the roll. Lay their common
// curved seam out by arc length, then take the normal offset on each panel.
function banana(span: number) {
  const line: V[] = [];
  for (let i = 0; i <= 64; i++) {
    const u = i / 64;
    const y = 2.75 * (1 - 3 * u * u + 2 * u * u * u) - 6 * .84 * u * u * (u - 1);
    line.push([6 * u, y, 0]);
  }
  const path = line.map((_, i) => i), s = arc(path, line), scale = span / s.at(-1)!;
  return (along: number, across: number) => {
    const at = along / scale, end = s.at(-1)!;
    const tangent = unit(sub(sample(path, s, line, at + .05), sample(path, s, line, at - .05)));
    const seam = add(mul(sample(path, s, line, at), scale), mul(tangent, Math.max(0, at - end) * scale));
    const normal: V = [-tangent[1], tangent[0], 0];
    return add(seam, mul(normal, across + .375));
  };
}

function proposals(pattern: Pattern, xyz: V[], gaps: number[][]): Shape[] {
  const { sides, flat } = pattern;
  const first = sides[0]!, { hem, roll, station, edge } = first;
  const peak = Math.max(...gaps.flatMap(h => h.slice(100, 201)));
  const reach = Math.min(6, edge.at(-1)!);
  const drop = sides.reduce((d, s) => d + sample(s.hem, s.edge, xyz, .375 * reach)[1] - sample(s.hem, s.edge, xyz, .625 * reach)[1], 0) / 2;
  const slope = Math.atan2(drop, mm * reach / 4);
  let weight = 0, moment = 0;
  for (let i = 100; i <= 200; i++) {
    const w = ((gaps[0]![i]! + gaps[1]![i]!) / 2) ** 2 + 1e-6;
    weight += w; moment += w * reach * i / 320;
  }
  const lift = moment / weight;
  const depth = length(sub(flat[hem[0]!]!, flat[roll[0]!]!)) * mm;
  const stand = clamp(first.stand, 15, 65);
  const width = clamp(peak * 1.55 * (1 - slope), 0, depth * .22);
  const turn = -Math.min(.52, Math.atan2(peak * 1.68, stand));
  const centre = .38 * station + .62 * lift * .88;
  const flare = clamp((Math.max(...gaps.flatMap(h => h.slice(220, 300))) - peak) / 3);
  const rear = clamp(gaps.flatMap(h => h.slice(40, 100)).reduce((a, b) => a + b, 0) / 120 - .8, 0, 4);
  const spread = clamp(stand / 32, .95, 1.18) + .08 * Math.abs(station - lift) + .16 * flare;
  return ([[1, 1, 0], [1.12, 1.18, .08], [.9, .9, .16], [1.08, .92, -.16]] as const).map(([size, press, shift]) => ({
    width: width * size, turn: turn * press, centre: centre + shift, spread,
    front: 2 - 3 * flare, rear: rear + flare, spring: (-6 + 11 * flare) * Math.PI / 180, lapel: 8 * flare * Math.PI / 180,
  }));
}

/** Finish the bias fall on a sewn coat, in mm. The coat, stand and roll
 * are the boundary of this local solve. All motion is relative to them.
 * Positions supplied by Newton and the book pattern remain immutable. */
export function fitCollar(mesh: DrapeMesh, layer: Int8Array, pattern: Pattern, pose: Float32Array) {
  const { flat, sides, locked, vertices, springs, centre } = pattern;
  const xyz = Array.from(mesh.panelOf, (_, v): V => [pose[3 * v]! * 1000, pose[3 * v + 1]! * 1000, pose[3 * v + 2]! * 1000]);
  const heights = vertices.map(v => xyz[v]![1]);
  const surface = coatSurface(mesh, xyz, Math.max(...heights), Math.min(...heights));
  const free = new Set(vertices.filter(v => layer[v]! > 0 && !locked.has(v)));
  for (const [a, b] of centre.pairs) if (locked.has(a) || locked.has(b)) {
    free.delete(a);
    free.delete(b);
  }
  const gaps = (points: V[]) => sides.map(({ hem, edge }) => Array.from({ length: 321 }, (_, i) => {
    const p = sample(hem, edge, points, i * Math.min(6, edge.at(-1)!) / 320);
    return Math.max(0, surface(p).distance - .55);
  }));
  function score(h: number[][]) {
    const shoulder = h.flatMap(row => row.slice(100, 201));
    return shoulder.reduce((a, b) => a + b, 0) / shoulder.length + .5 * Math.max(...shoulder)
      + .12 * Math.max(...h.flatMap(row => row.slice(220)))
      + .08 * h.flatMap(row => row.slice(0, 100)).reduce((a, b) => a + b, 0) / 200;
  }
  const original = gaps(xyz);
  const field = sides.flatMap(({ panel, roll, along, hem, edge }, hand) => {
    const paper = banana(along.at(-1)!);
    return vertices.filter(v => mesh.panelOf[v] === panel).map(v => {
      let best = Infinity, j = 0, u = 0;
      for (let i = 0; i + 1 < roll.length; i++) {
        const a = flat[roll[i]!]!, b = flat[roll[i + 1]!]!;
        const t = segment(flat[v]!, a, b), d = length(sub(flat[v]!, mix(a, b, t)));
        if (d < best) { best = d; j = i; u = t; }
      }
      const a = roll[j]!, b = roll[j + 1]!, s = along[j]! + u * (along[j + 1]! - along[j]!);
      const tangent = unit(sub(xyz[roll[Math.min(j + 2, roll.length - 1)]!]!, xyz[roll[Math.max(j - 1, 0)]!]!));
      const vec = sub(xyz[v]!, mix(xyz[a]!, xyz[b]!, u));
      const raw = sub(vec, mul(tangent, dot(vec, tangent)));
      const direction = unit(sub(flat[v]!, mix(flat[a]!, flat[b]!, u)));
      const across = best * Math.sign(layer[v]!);
      const turn = hem.includes(v) ? turnAllowance(edge[hem.indexOf(v)]!) : 0;
      return { v, s, raw, tangent, direction, hand, across, paper, uv: paper(s, across + turn) };
    });
  });
  // The canvas and stitched topcloth share displacement at pad stitches.
  // Use the length of each panel up to the join, rather than spanning the
  // two pieces with a single straight grain spring.
  const byId = new Map(field.map(f => [f.v, f]));
  const links = springs.filter(([a, b]) => free.has(a) || free.has(b)).map(([a, b]) => {
    const i = byId.get(a)!, j = byId.get(b)!;
    const worn = length(sub(xyz[a]!, xyz[b]!));
    const crosses = (i.across + .375) * (j.across + .375) < 0;
    const fraction = crosses ? (-.375 - i.across) / (j.across - i.across) : 0;
    const join = i.paper(i.s + fraction * (j.s - i.s), -.375);
    const paper = mm * (crosses ? length(sub(i.uv, join)) + length(sub(j.uv, join)) : length(sub(i.uv, j.uv)));
    const top = clamp(paper, .94 * worn, 1.08 * worn);
    return { a, b, top };
  });
  const planes = new Map<number, { point: V; normal: V }>();
  for (const v of free) {
    const { point } = surface(xyz[v]!);
    if (point) planes.set(v, { point, normal: unit(sub(xyz[v]!, point)) });
  }
  // Test the turned edge between mesh nodes as well as at the stitches.
  // Freeze the outside half-space before trying any width or press.
  const between = sides.flatMap(({ hem }) => hem.slice(1).flatMap((b, i) => {
    const a = hem[i]!;
    if (!free.has(a) && !free.has(b)) return [];
    return [.25, .5, .75].flatMap(t => {
      const p = mix(xyz[a]!, xyz[b]!, t), { point } = surface(p);
      if (!point) return [];
      const left = free.has(a) ? 1 - t : 0, right = free.has(b) ? t : 0;
      return [{ a, b, t, left, right, point, normal: unit(sub(p, point)) }];
    });
  }));
  function relax(shape: Shape) {
    const rest = xyz.slice(), cut = mesh.rest.slice();
    let width = 0;
    for (const { v, s, raw, tangent, direction, hand, across } of field) {
      if (!free.has(v) || length(raw) < 1e-6) continue;
      const zone = (at: number, span: number) => Math.exp(-(((s - at) / span) ** 2));
      const w = zone(shape.centre, shape.spread), head = zone(3.95, 1.06);
      const amount = (shape.width * w + shape.front * head + shape.rear * zone(1.68, .67)) * clamp(across / 1.74);
      const angle = (shape.turn * w + shape.spring * head + shape.lapel * zone(4.58, .55)) * (hand ? -1 : 1);
      const rotated = add(mul(raw, Math.cos(angle)), mul(cross(tangent, raw), Math.sin(angle)));
      rest[v] = add(xyz[v]!, sub(mul(rotated, 1 + amount / length(raw)), raw));
      cut[2 * v] = flat[v]![0] + amount * direction[0] / mm;
      cut[2 * v + 1] = flat[v]![1] + amount * direction[1] / mm;
      width = Math.max(width, amount);
    }
    const edges = links.map(({ a, b, top }) => {
      const delta = sub(rest[b]!, rest[a]!);
      return { a, b, delta, target: (3 * length(delta) + .9 * top) / 3.9 };
    });
    const x = rest.slice();
    const contacts = new Map(planes);
    for (let iteration = 0; iteration < 32; iteration++) {
      // Project the local stretch and press springs. Only penetration
      // activates contact. There is no attraction to a shoulder point.
      for (const { a, b, target, delta } of edges) {
        const d = sub(x[b]!, x[a]!);
        const error = add(mul(sub(d, delta), .09), mul(d, .42 * (1 - target / Math.max(1e-6, length(d)))));
        const step = free.has(a) && free.has(b) ? mul(error, .5) : error;
        if (free.has(a)) x[a] = add(x[a]!, step);
        if (free.has(b)) x[b] = sub(x[b]!, step);
      }
      for (const [a, b] of centre.pairs) if (free.has(a) && free.has(b)) {
        const shift = mul(add(sub(x[a]!, xyz[a]!), sub(x[b]!, xyz[b]!)), .5);
        x[a] = add(xyz[a]!, shift); x[b] = add(xyz[b]!, shift);
      }
      for (const { a, b, t, left, right, point, normal } of between) {
        const gap = dot(sub(mix(x[a]!, x[b]!, t), point), normal);
        if (gap >= .55) continue;
        const repel = mul(normal, (.55 - gap) / (left * left + right * right));
        if (left) x[a] = add(x[a]!, mul(repel, left));
        if (right) x[b] = add(x[b]!, mul(repel, right));
      }
      for (const [v, plane] of contacts) {
        if (iteration % 8 === 7) {
          const { point } = surface(x[v]!);
          if (point) {
            const normal = unit(sub(x[v]!, point));
            if (dot(normal, plane.normal) > .75) contacts.set(v, { point, normal });
          }
        }
        const c = contacts.get(v)!;
        const gap = dot(sub(x[v]!, c.point), c.normal);
        if (gap < .55) x[v] = add(x[v]!, mul(c.normal, .55 - gap));
      }
    }
    return { x, width, cut };
  }
  let best = { x: xyz, width: 0, cut: mesh.rest, score: score(original), gaps: original };
  for (const shape of proposals(pattern, xyz, original)) {
    const result = relax(shape);
    // Reject a cut that would invert or collapse a small triangle near
    // the gorge. Other proposals and the original remain available.
    let valid = true;
    for (let i = 0; i < mesh.faces.length; i += 3) {
      const a = mesh.faces[i]!, b = mesh.faces[i + 1]!, c = mesh.faces[i + 2]!;
      if (!free.has(a) && !free.has(b) && !free.has(c)) continue;
      const area = (r: Float64Array) => (r[2 * b]! - r[2 * a]!) * (r[2 * c + 1]! - r[2 * a + 1]!)
        - (r[2 * c]! - r[2 * a]!) * (r[2 * b + 1]! - r[2 * a + 1]!);
      const normal = (p: V[]) => cross(sub(p[b]!, p[a]!), sub(p[c]!, p[a]!));
      if (!(area(result.cut) / area(mesh.rest) >= .1 && dot(normal(result.x), normal(xyz)) > 0)) { valid = false; break; }
    }
    if (!valid) continue;
    const h = gaps(result.x), cost = score(h);
    if (cost < best.score) best = { ...result, score: cost, gaps: h };
  }
  const positions = pose.slice();
  for (const v of free) positions.set(mul(best.x[v]!, .001), 3 * v);
  return { positions, cut: best.cut, width: best.width, original, gaps: best.gaps };
}
