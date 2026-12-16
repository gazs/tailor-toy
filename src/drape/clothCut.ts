import type { DrapeMesh } from './mesh';

export interface ClothPose {
  mesh: DrapeMesh;
  positions: Float32Array;
}

/** Walk interior edges near the requested line on the flat pattern. Split
 * each intermediate vertex's triangle fan into two independent lips. The
 * tips remain shared, so even a cut ending at a stitch keeps that stitch. */
export function traceCut(mesh: DrapeMesh, start: number, end: number, pinned: number[] = []) {
  const {faces, rest, panelOf} = mesh;
  const panel = panelOf[start];
  if (panel === undefined || panel !== panelOf[end]) throw new Error('Pick the other end on the same panel.');
  const n = panelOf.length;
  const blocked = new Set([...mesh.braces, ...pinned]);
  for (const s of mesh.seams) for (const [a,b] of s.pairs) { blocked.add(a); blocked.add(b); }
  for (const [a,b] of [...mesh.creaseEdges, ...mesh.foldEdges]) { blocked.add(a); blocked.add(b); }
  // In a CCW triangle the outgoing neighbour maps to the corner at v.
  const fans = new Map<number, Map<number,number>>();
  for (let i = 0; i < faces.length; i++) {
    const v = faces[i]!;
    if (panelOf[v] !== panel) continue;
    if (!fans.has(v)) fans.set(v, new Map());
    fans.get(v)!.set(faces[i - i%3 + (i+1)%3]!, i);
  }
  for (const [v,fan] of fans) for (const w of fan.keys()) {
    if (!fans.get(w)?.has(v)) { blocked.add(v); blocked.add(w); }
  }
  if (start === end || fans.get(start)?.has(end)) throw new Error('Pick a longer cut, at least two mesh edges apart.');
  const x = (v: number) => rest[2*v]!, y = (v: number) => rest[2*v+1]!;
  const dist = (v: number, w: number) => Math.hypot(x(v)-x(w), y(v)-y(w));
  const length = dist(start,end);
  if (!length) throw new Error('Pick two different spots.');
  const offset = (v: number) => Math.abs((x(v)-x(start))*(y(end)-y(start)) - (y(v)-y(start))*(x(end)-x(start))) / length;
  const cost = new Float64Array(n).fill(Infinity), parent = new Int32Array(n).fill(-1);
  const open = new Set([start]);
  cost[start] = 0;
  while (open.size) {
    let v = -1, best = Infinity;
    for (const w of open) {
      const score = cost[w]! + dist(w,end);
      if (score < best) { best = score; v = w; }
    }
    if (v === end) break;
    open.delete(v);
    for (const w of fans.get(v)?.keys() ?? []) {
      if (blocked.has(w) && w !== end) continue;
      const step = dist(v,w);
      if (offset(w) > step || dist(start,w) + dist(w,end) > length + step) continue;
      const next = cost[v]! + step + offset(w);
      if (next >= cost[w]!) continue;
      parent[w] = v;
      cost[w] = next;
      open.add(w);
    }
  }
  if (parent[end] === -1) throw new Error('Keep the cut inside the panel, clear of folds, stitches, pins and other cuts.');
  const path = [end];
  while (path[0] !== start) path.unshift(parent[path[0]!]!);
  return { path, fans };
}

export function cutCloth({mesh, positions}: ClothPose, start: number, end: number, pinned: number[] = []): ClothPose {
  const {path, fans} = traceCut(mesh, start, end, pinned);
  const {faces, rest, panelOf} = mesh;
  const panel = panelOf[start]!;
  const n = panelOf.length;
  const count = n + path.length - 2;
  const flat = new Float64Array(count*2), pose = new Float32Array(count*3), panels = new Uint16Array(count);
  flat.set(rest); pose.set(positions); panels.set(panelOf);
  const split = faces.slice();
  for (let i = 1; i < path.length-1; i++) {
    const v = path[i]!, copy = n+i-1;
    flat.set(rest.subarray(2*v,2*v+2),2*copy);
    pose.set(positions.subarray(3*v,3*v+3),3*copy);
    panels[copy] = panel;
    const fan = fans.get(v)!;
    let w = path[i+1]!;
    for (let j = 0; w !== path[i-1]; j++) {
      const corner = fan.get(w);
      if (corner === undefined || j >= fan.size) throw new Error('Pick a cut clear of the panel edge.');
      split[corner] = copy;
      w = faces[corner - corner%3 + (corner+2)%3]!;
    }
  }
  return { mesh: {...mesh, faces: split, rest: flat, panelOf: panels}, positions: pose };
}
