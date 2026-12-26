import { SEAM_ALLOWANCE } from '../draft/measures';
import { IN } from './dress';
import { CATCH, FLY_SETBACK, FLY_WIDTH } from './buttonFly';
import { unmirrored } from '../draft/sewingPlan';
import type { DrapeGarment } from './garments';
import { bandCoverage, edgeDistance } from './interlining';
import type { DrapeMesh } from './mesh';

// Release the iron over the last 2½″ of the plain front. This is a
// modelling choice. The pattern is y down, the mesh y up, both in inches.
// Sample at hinge midpoints so changing mesh spacing preserves the fade.
export function plainFrontPress(mesh: DrapeMesh, garment: DrapeGarment) {
  if (!mesh.braces.length || !mesh.creaseEdges.length || !garment.creases.topside) return;
  return Float32Array.from(mesh.creaseEdges, ([a,b]) => {
    const panel = mesh.panels[mesh.panelOf[a]!]!;
    if (unmirrored(panel) !== 'topside') return 1;
    const fork = -garment.creases[panel]![0]![0]!.y;
    const depth = fork - (mesh.rest[2*a+1]! + mesh.rest[2*b+1]!) / 2;
    const t = Math.max(0, Math.min(1, depth / 2.5));
    return t*t*(3 - 2*t);
  });
}

// Dellafera, MTOC I, XX, pp. 275–286. Work on the sewing lines in
// flat inches. Keep the original pairs for dressing and for the strip
// representing the pocket facing behind the open lips.
export function trouserMaking(mesh: DrapeMesh, garment: DrapeGarment, live = mesh.seams) {
  if (garment.family !== 'trousers' || /plus-fours|^muller-/.test(garment.key)) return;
  const { panels, panelOf, rest, faces } = mesh;
  const y = (v: number) => rest[2*v+1]!;
  const field = () => new Float64Array(panelOf.length).fill(-100);
  const bag = field(), waist = field(), fork = field(), fly = field(), pocket = field(), hem = field();
  const openings = new Set<number>(), stayedEdges: number[][] = [];
  const bagLips = new Map<number, number>();
  const sides = new Map<string, number[]>(), flies = new Map<string, number[]>();
  const down = (run: number[]) => y(run[0]!) < y(run.at(-1)!) ? run.reverse() : run;
  for (const seam of mesh.seams) {
    const { join, a, b, pairs } = seam;
    if (join === 'flySeam' && pairs.length) {
      const full = [...(mesh.flyOpening?.slice(0,-1) ?? []), ...pairs];
      flies.set(a, down(full.map(p => p[0])));
      flies.set(b, down(full.map(p => p[1])));
    }
    if (join !== 'sideSeam' || pairs.length < 3) {
      continue;
    }
    const ordered = y(pairs[0]![0]) < y(pairs.at(-1)![0]) ? [...pairs].reverse() : pairs;
    // The riding cuts have one continuous front and a separate back calf.
    // Keep both endpoints of the front side, but only open pockets at the hip.
    const side = [...(sides.get(a) ?? []), ...ordered.map(p => p[0])];
    sides.set(a, side.sort((u, v) => y(v) - y(u)));
    sides.set(b, ordered.map(p => p[1]));
    if (unmirrored(b) === 'underside calf') continue;
    // Diagram 77. Preserve both tacks at the nearest sampled stitches.
    const walk = [0];
    for (let i = 1; i < ordered.length; i++) {
      const u = ordered[i-1]![0], v = ordered[i]![0];
      walk.push(walk[i-1]! + Math.hypot(rest[2*u]! - rest[2*v]!, y(u) - y(v)));
    }
    const at = (d: number) => walk.reduce((best, s, i) =>
      Math.abs(s-d) < Math.abs(walk[best]! - d) ? i : best, 0);
    const first = Math.max(1, at(1)), last = at(7.5);
    if (last <= first + 1) continue;
    const attached = live.some(s => s.join === join && s.a === a && s.b === b);
    for (const [v, back] of ordered.slice(first+1, last)) {
      openings.add(v);
      if (attached) bagLips.set(v, back);
    }
    for (const lip of [0, 1] as const) stayedEdges.push(ordered.slice(first, last+1).map(p => p[lip]));
  }

  // Split surviving runs only. Unpicking a side seam must not put
  // back stitches or carry the pressed seam hinge across the opening.
  const pressed = { kind: 'pressedOpen' } as const;
  // Vincent's seat can fold into the hollow between the thighs even
  // with coincident stitches. Press the allowances apart and check form
  // contact along the edges of the adjacent triangles as well as vertices.
  const seatContact: number[] = [];
  const seams = live.flatMap(s => {
    if (s.join === 'seatSeam' && garment.key === 'vincent-fly-front-trousers') {
      seatContact.push(...s.pairs.flat());
      return [{ ...s, construction: s.construction ?? pressed }];
    }
    if (s.join === 'inseam') return [{ ...s, construction: s.construction ?? pressed }];
    if (s.join !== 'sideSeam') return [s];
    const runs: (readonly [number, number])[][] = [[]];
    for (const pair of s.pairs) {
      if (!openings.has(pair[0])) runs.at(-1)!.push(pair);
      else if (runs.at(-1)!.length) runs.push([]);
    }
    return runs.filter(run => run.length).map(pairs => ({ ...s, pairs, construction: s.construction ?? pressed }));
  });

  // Free boundary at the actual shaped bottom and the grown-on top.
  // Exclude side, rise and dart edges so the canvas follows the tails.
  const boundary = new Map<number, [number, number]>();
  const key = (a: number, b: number) => Math.min(a,b)*panelOf.length + Math.max(a,b);
  for (let i = 0; i < faces.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = faces[i+j]!, b = faces[i+(j+1)%3]!, k = key(a,b);
    if (!boundary.delete(k)) boundary.set(k, [a,b]);
  }
  for (const { pairs } of mesh.seams) for (let i = 1; i < pairs.length; i++) {
    for (const lip of [0, 1] as const) boundary.delete(key(pairs[i-1]![lip], pairs[i]![lip]));
  }
  const edges = panels.map(() => [] as [number, number][]);
  for (const edge of boundary.values()) edges[panelOf[edge[0]]!]!.push(edge);
  // A short facing follows the shaped ski hem and the catch edges.
  const turning = garment.key === 'cpg-ski-trousers' ? 0.5 : 2;
  const separate = panels.includes('waistband');
  panels.forEach((label, p) => {
    const side = sides.get(label), rise = flies.get(label);
    const leg = mesh.seams.find(s => s.join === 'inseam' && s.a === label)?.pairs.map(pair => pair[0]);
    const mouth = stayedEdges.find(run => panelOf[run[0]!] === p);
    const top = side && y(side[0]!), bottom = side && y(side.at(-1)!);
    const upper = edges[p]!.filter(([a,b]) => Math.min(y(a), y(b)) > (top ?? Infinity) - 1);
    const lower = edges[p]!.filter(([a,b]) => Math.max(y(a), y(b)) < (bottom ?? -Infinity) + 2);
    // Diagram 76 (8–9), folded. The empty pocket lies against the
    // topside from the waist seam down to the rounded bottom. Mirror
    // about the side seam, regardless of the draft's handedness.
    const front = mouth && openings.has(mouth[1]!);
    panelOf.forEach((panel, v) => {
      if (panel !== p) return;
      if (label === CATCH) fly[v] = 1;
      if (unmirrored(label) === 'waistband') waist[v] = 1;
      if (top === undefined || bottom === undefined) return;
      if (!separate && unmirrored(label) !== 'underside calf' && y(v) > top - 4)
        for (const e of upper) waist[v] = Math.max(waist[v]!, 2 - edgeDistance(mesh, v, e));
      if (!garment.turnUp && y(v) < bottom + 4)
        for (const e of lower) hem[v] = Math.max(hem[v]!, turning - edgeDistance(mesh, v, e));
      if (front && side) {
        const depth = top - y(v);
        const x = edgeDistance(mesh, v, side);
        const width = 5.25 + 1.5 * Math.min(1, Math.max(0, depth/7));
        const round = Math.hypot(Math.max(0, 3-x), Math.max(0, depth-10.5));
        bag[v] = Math.min(width-x, depth <= 10.5 ? 3 : 3-round);
      }
      if (mouth) pocket[v] = 0.625 - edgeDistance(mesh, v, mouth);
      if (!rise || y(v) < y(rise.at(-1)!) - 4) return;
      // Diagram 76. A 3½″ square folded diagonally. Follow the two
      // actual seam directions with the legs of the triangle.
      const tip = rise.at(-1)!;
      const toRise = edgeDistance(mesh, v, rise);
      if (leg && y(v) <= y(tip) + 5) fork[v] = 3.5 - toRise - edgeDistance(mesh, v, leg);
      if (!mesh.flyOpening) fly[v] = Math.min(FLY_WIDTH - toRise, y(v) - y(tip) - 2);
      else if (label === 'topside mirrored') {
        const above = y(v) - y(mesh.flyOpening.at(-1)![1]);
        fly[v] = Math.min(toRise - FLY_SETBACK, FLY_WIDTH - toRise, above - toRise*.75);
      }
    });
  });
  // Both pocketing plies share the front mesh in the body of an
  // empty bag. The second ply branches at the mouth to the underside
  // lip. Copy its crosswise and diagonal threads from the flat front,
  // never connecting one lip directly to the other.
  const threads: [number, number, number][] = [];
  const sideVertices = new Set([...sides.values()].flat());
  const seen = new Set<number>();
  for (let i = 0; i < faces.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = faces[i+j]!, back = bagLips.get(a);
      if (back === undefined) continue;
      for (const k of [1,2]) {
        const b = faces[i+(j+k)%3]!, id = key(a,b);
        if (seen.has(id) || bag[b]! < 0 || sideVertices.has(b)) continue;
        seen.add(id);
        threads.push([back, b, a]);
      }
    }
  }
  const bands = { bag: bandCoverage(mesh, bag), waist: bandCoverage(mesh, waist), fork: bandCoverage(mesh, fork),
    fly: bandCoverage(mesh, fly), pocket: bandCoverage(mesh, pocket), hem: bandCoverage(mesh, hem) };
  // Trial areal densities (kg/m²) for canvas, doubled linen, stay and
  // lining. The fly and plain turning also carry a ply of the chosen cloth.
  const density = Float32Array.from(bands.waist.coverage, (w, t) =>
    .20*w + .28*bands.fork.coverage[t]! + .22*bands.fly.coverage[t]! + .14*bands.pocket.coverage[t]! + 2*.10*bands.bag.coverage[t]!);
  const plies = Float32Array.from(bands.hem.coverage, (h, t) => h + (panels[panelOf[faces[3*t]!]!] === CATCH ? 0 : bands.fly.coverage[t]!));
  // Reserve the ¼in allowance as a contact margin around the fork,
  // where the sampled form bridges the narrow hollow between the thighs.
  // Fade it out up the rise. Mesh heights are inches, solver gaps metres.
  const seatLoft = seatContact.length ? new Float32Array(panelOf.length) : undefined;
  if (seatLoft) {
    const bottom = Math.min(...seatContact.map(y));
    for (const v of seatContact) seatLoft[v] = SEAM_ALLOWANCE * IN * Math.max(0, 1 - (y(v) - bottom) / 5);
  }
  return { bands, threads, density, plies, stayedEdges, seams, openings, seatContact, seatLoft };
}
