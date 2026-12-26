import { CLOTH_INCHES } from './clothThickness';
import { isCollarCentre, unmirrored } from '../draft/sewingPlan';
import { apply, reflectAcross } from '../geom/mat';
import type { Point } from '../geom/types';
import type { FacingCut } from './garments';
import { foldSides, IN } from './dress';
import { gorgeDarts, type DrapeMesh } from './mesh';
import { vertexNormals, type Surface } from './glView';

export interface Facing {
  /** Each cut vertex is stitched to this shell vertex. The perimeter is
   * sewn and turned, interior pad stitches share the same motion. */
  readonly source: number[];
  /** The collar fall is sewn to the two legs of a darted revers. */
  readonly sewnRevers?: boolean;
  /** Ordered shell vertices from the nape to the collar point. */
  readonly fallEdges?: readonly (readonly number[])[];
  /** Shared outer stitch and its partner on the two felt halves. */
  readonly centreStitches?: readonly [number, number][];
  readonly faces: Uint32Array;
  /** Three topcloth samples per roll stitch and the oriented edge of the fall. */
  readonly roll?: readonly [fall: number, crown: number, stand: number, a: number, b: number][];
  readonly rim: [number, number][];
  readonly flat: Float32Array;
  readonly facingId: Float32Array;
  readonly shellFaces: Uint8Array;
  /** Canvas between the shell and facing, inches per facing vertex. */
  readonly interlining?: Float32Array;
}

function perimeter(faces: ArrayLike<number>, count: number) {
  const boundary = new Map<number, [number, number]>();
  for (let i = 0; i < faces.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = faces[i + j]!, b = faces[i + (j + 1) % 3]!;
    if (!boundary.delete(b * count + a)) boundary.set(a * count + b, [a, b]);
  }
  return [...boundary.values()];
}

/** One outer cloth over the shawl. The seam and the closed dart belong
 * to the shell only. Share vertices across both before turning the rim. */
export function shawlFacing(m: DrapeMesh, top: Facing, lapel: Facing, pose?: Float32Array): Facing {
  const source = [...top.source];
  const ids = new Map<number, number>();
  // The first copy along the roll is the fall, facing the lapel.
  source.forEach((v, i) => { if (!ids.has(v)) ids.set(v, i); });
  for (const seam of m.seams) {
    if (seam.join !== 'collar' || unmirrored(seam.b) !== 'forepart') continue;
    for (const [a, b] of seam.pairs) if (ids.has(a)) ids.set(b, ids.get(a)!);
  }
  // Only the forepart is darted. Bridge both lips wherever the
  // facing covers them, including the return beyond the roll.
  const covered = new Set(lapel.source);
  for (const { pairs } of gorgeDarts(m)) for (const [a, b] of pairs) {
    if (!covered.has(a) || !covered.has(b)) continue;
    if (!ids.has(a)) ids.set(a, source.push(a) - 1);
    ids.set(b, ids.get(a)!);
  }
  const index = lapel.source.map(v => {
    if (!ids.has(v)) ids.set(v, source.push(v) - 1);
    return ids.get(v)!;
  });
  // Ease can put several collar stitches on one facing stitch. Split
  // the facing triangle along the corresponding rim instead of leaving
  // a slit or drawing a second turned edge over the gorge.
  const faces = [...top.faces];
  const next = new Map(top.rim);
  const joined = new Set(index);
  for (let i = 0; i < lapel.faces.length; i += 3) {
    const tri = Array.from(lapel.faces.subarray(i, i + 3), v => index[v]!);
    if (new Set(tri).size < 3) continue;
    const k = tri.findIndex((a, j) => a < top.source.length && tri[(j+1)%3]! < top.source.length);
    if (k < 0) { faces.push(...tri); continue; }
    const a = tri[k]!, b = tri[(k+1)%3]!, c = tri[(k+2)%3]!;
    let v = b;
    const fan: number[] = [];
    while (v !== a && next.has(v) && fan.length < 3 * top.rim.length) {
      const w = next.get(v)!;
      if (w !== a && joined.has(w)) break;
      fan.push(w, v, c);
      v = w;
    }
    if (v === a) faces.push(...fan);
    else faces.push(...tri);
  }
  const flat = new Float32Array(2 * source.length);
  // Lay each half out as one piece of cloth. The separate collar's
  // back-neck stripe match has no place on a continuous shawl. Carry
  // the facing grain through the gorge using the shared stitches.
  const facingIndex = new Map(lapel.source.map((v, i) => [v, i]));
  for (const suffix of ['', ' mirrored']) {
    const panel = m.panels.indexOf('collar' + suffix);
    const stitches = m.seams.filter(s => s.join === 'collar' && s.b === 'forepart' + suffix)
      .flatMap(s => s.pairs).filter(([, b]) => facingIndex.has(b));
    if (!stitches.length) {
      // With this half unpicked there is no facing grain to follow.
      top.source.forEach((w, i) => {
        if (m.panelOf[w] === panel) flat.set(top.flat.subarray(2*i, 2*i+2), 2*i);
      });
      continue;
    }
    // Each shared stitch gives the displacement from the reflected
    // collar draft to the facing. Blend those offsets into the fall,
    // averaging the two lips where the forepart dart closes.
    const anchors = stitches.map(([a, b]) => {
      const i = facingIndex.get(b)!;
      const x = m.rest[2*a]!, y = m.rest[2*a+1]!;
      return { x, y, du: lapel.flat[2*i]! + x, dv: lapel.flat[2*i+1]! - y };
    });
    top.source.forEach((w, i) => {
      if (m.panelOf[w] !== panel) return;
      const x = m.rest[2*w]!, y = m.rest[2*w+1]!;
      let du = 0, dv = 0, sum = 0;
      for (const q of anchors) {
        const weight = 1 / ((x - q.x) ** 2 + (y - q.y) ** 2 + 0.2 ** 2);
        du += weight * q.du;
        dv += weight * q.dv;
        sum += weight;
      }
      flat[2*i] = du / sum - x;
      flat[2*i+1] = dv / sum + y;
    });
  }
  const interlining = new Float32Array(source.length);
  if (top.interlining) interlining.set(top.interlining);
  index.forEach((v, i) => {
    if (v < top.source.length) return;
    flat.set(lapel.flat.subarray(2*i, 2*i+2), 2*v);
    interlining[v] = lapel.interlining?.[i] ?? 0;
  });
  const facingId = Float32Array.from(source, v => m.panels[m.panelOf[v]!]!.endsWith(' mirrored') ? 2 : 1);
  const rim = perimeter(faces, source.length);
  const cloth = { ...top, source, faces: Uint32Array.from(faces), flat, interlining, facingId, rim,
    shellFaces: top.shellFaces.map((v, i) => v | lapel.shellFaces[i]!) };
  if (pose) settleShawlGrain(cloth, pose);
  return cloth;
}

// Distribute the ease at the gorge using mean value coordinates on the
// dressed cloth. Keep the perimeter and roll fixed so the checks stay
// registered at the edge. This runs when building the surface, not per frame.
function settleShawlGrain({ source, faces, flat, rim, roll }: Facing, pose: Float32Array) {
  const fixed = new Set(rim.flat());
  for (const [a,b,c] of roll ?? []) { fixed.add(a); fixed.add(b); fixed.add(c); }
  const rings = new Map<number, [number, number][]>();
  const length = (i: number, j: number) => {
    const a = 3*source[i]!, b = 3*source[j]!;
    return Math.hypot(pose[a]! - pose[b]!, pose[a+1]! - pose[b+1]!, pose[a+2]! - pose[b+2]!);
  };
  for (let i = 0; i < faces.length; i += 3) for (let j = 0; j < 3; j++) {
    const v = faces[i+j]!, a = faces[i+(j+1)%3]!, b = faces[i+(j+2)%3]!;
    if (fixed.has(v)) continue;
    const x = length(v,a), y = length(v,b), z = length(a,b);
    if (x*y < 1e-10) continue;
    const cos = (x*x + y*y - z*z) / (2*x*y);
    const tan = Math.sqrt(Math.max(0, 1-cos) / Math.max(1e-6, 1+cos));
    if (!rings.has(v)) rings.set(v, []);
    rings.get(v)!.push([a,tan/x], [b,tan/y]);
  }
  for (let pass = 0; pass < 16; pass++) for (const [v, ring] of rings) {
    let s = 0, t = 0, weight = 0;
    for (const [i,w] of ring) {
      s += w*flat[2*i]!;
      t += w*flat[2*i+1]!;
      weight += w;
    }
    if (weight) { flat[2*v] = s/weight; flat[2*v+1] = t/weight; }
  }
}

/** Cut a matching layer using the shell's stitch nodes. Edges shared
 * by two triangles cancel, leaving just the perimeter to turn under. */
function cutLayer(m: DrapeMesh, include: (corners: readonly number[]) => boolean, fall?: Uint8Array, centre?: readonly (readonly [number, number])[]): Facing {
  const count = m.panelOf.length;
  const ids = new Map<number, number>();
  const source: number[] = [], faces: number[] = [];
  const shellFaces = new Uint8Array(m.faces.length / 3);
  const index = (v: number, part: number) => {
    const key = part * count + v;
    if (!ids.has(key)) ids.set(key, source.push(v) - 1);
    return ids.get(key)!;
  };
  // A folded collar shares stitch positions but needs independent normals
  // on each side of the roll. Averaging them can bury the cloth in the felt.
  const fold = new Set<number>();
  if (fall) for (const [a, b] of m.foldEdges) {
    fold.add(a * count + b);
    fold.add(b * count + a);
  }
  const edges: [number, number][] = [];
  for (let i = 0; i < m.faces.length; i += 3) {
    const a = m.faces[i]!, b = m.faces[i + 1]!, c = m.faces[i + 2]!;
    if (!include([a, b, c])) continue;
    shellFaces[i / 3] = 1;
    const stand = fall && !(fall[a] && fall[b] && fall[c]) ? 1 : 0;
    for (let k = 0; k < 3; k++) {
      const v = m.faces[i + k]!, w = m.faces[i + (k + 1) % 3]!;
      faces.push(index(v, stand));
      if (fall && !stand && fold.has(v * count + w)) edges.push([v, w]);
    }
  }
  const roll: [number, number, number, number, number][] = [];
  const seen = new Set<number>();
  for (const [v, w] of edges) {
    const a = index(v, 0), b = index(w, 0);
    const u = index(v, 1), t = index(w, 1);
    const c = index(v, 2), d = index(w, 2);
    faces.push(b, a, c, b, c, d, d, c, u, d, u, t);
    if (!seen.has(v)) roll.push([a, c, u, a, b]);
    if (!seen.has(w)) roll.push([b, d, t, a, b]);
    seen.add(v);
    seen.add(w);
  }
  const flat = new Float32Array(2 * source.length);
  // Keep both source lists for fitting the felt, but share the outer
  // triangles and normals before finding the edges to turn under.
  const centreStitches: [number, number][] = [];
  if (centre) {
    const shared = new Map<number, number>();
    for (const [a, b] of centre) for (const part of [0, 1, 2]) {
      const i = ids.get(part * count + a), j = ids.get(part * count + b);
      if (i === undefined || j === undefined) continue;
      shared.set(j, i);
      centreStitches.push([i, j]);
    }
    for (let i = 0; i < faces.length; i++) faces[i] = shared.get(faces[i]!) ?? faces[i]!;
    for (let i = roll.length - 1; i >= 0; i--) {
      const stitch = roll[i]!;
      if (shared.has(stitch[0])) roll.splice(i, 1);
      else {
        stitch[3] = shared.get(stitch[3]) ?? stitch[3];
        stitch[4] = shared.get(stitch[4]) ?? stitch[4];
      }
    }
  }
  const rim = perimeter(faces, source.length);
  // Distinguish overlapping lapels, but keep the topcollar continuous
  // across the centre seam of its two underlying panels.
  const facingId = Float32Array.from(source, (v) => {
    const panel = m.panels[m.panelOf[v]!]!;
    return panel.includes('collar') ? 3 : panel === unmirrored(panel) ? 1 : 2;
  });
  return { source, roll, centreStitches, facingId, faces: Uint32Array.from(faces), flat, shellFaces, rim };
}

/** Both lapels cut separately from the fronts. Use the same triangulation
 * to eliminate the stitch constraints exactly, with no extra solver unknowns. */
export function cutFacings(m: DrapeMesh, cut: FacingCut, roll: Float32Array, onCloth: (panel: number, p: Point) => [number, number]): Facing {
  // Cover each triangle with a corner turned past the crease. A short stretch between a dart and
  // the gorge may have no row of crease vertices, and its triangles then turn on two corners.
  // Anything further would show through the front that stays flat.
  const turned = new Set(foldSides(m).flatMap((f) => f.side).filter((v) => roll[v]));
  const facing = cutLayer(m, (corners) => corners.some((v) => turned.has(v)));
  const { source, flat } = facing;
  const ids = new Map(source.map((v, i) => [v, i]));
  const rim = facing.rim.map(([a, b]) => [source[a]!, source[b]!] as const);
  const at = (v: number) => ({ x: m.rest[2 * v]!, y: m.rest[2 * v + 1]! });
  for (const mirror of [false, true]) {
    const label = cut.piece + (mirror ? ' mirrored' : '');
    const panel = m.panels.indexOf(label);
    const axis = m.folds[label]?.[0];
    if (!axis || axis.length < 2) continue;
    const vertices = source.filter((v) => m.panelOf[v] === panel);
    if (!vertices.length) continue;
    const sign = mirror ? -1 : 1;
    const foot = axis[0]!, tip = { x: sign * cut.point.x, y: cut.point.y };
    const distance = (v: number, p: Point) => Math.hypot(at(v).x - p.x, at(v).y - p.y);
    const seam = rim.map(([v]) => v).filter((v) => m.panelOf[v] === panel);
    const nearest = (p: Point) => seam.reduce((a, b) => distance(a, p) < distance(b, p) ? a : b);
    // Follow the actual seam from break to point, excluding the top edge
    // and gorge. Mirroring reverses the direction around the boundary.
    const next = new Map(rim.map(([a, b]) => mirror ? [b, a] : [a, b]));
    const start = nearest(foot), end = nearest(tip);
    const edge: Point[] = [];
    for (let v: number | undefined = start; v !== undefined && edge.length < seam.length; v = next.get(v)) {
      edge.push(at(v));
      if (v === end) break;
    }
    if (edge.length < 2) edge.splice(0, edge.length, foot, tip);
    // In a frame along the lapel chord, shift each crosswise row of
    // cloth by the belly of the edge. This is the effect of working the
    // stripe round the curve, without changing the finished seam length.
    const length = Math.hypot(tip.x - foot.x, tip.y - foot.y);
    const dx = (tip.x - foot.x) / length, dy = (tip.y - foot.y) / length;
    const up = (p: Point) => (p.x - foot.x) * dx + (p.y - foot.y) * dy;
    const across = (p: Point) => (p.x - foot.x) * dy - (p.y - foot.y) * dx;
    const fold = reflectAcross(foot, axis[1]!);
    const lerp = (a: Point, b: Point, t: number) => ({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
    // Match the stripe and the cross bar to the cloth *under* the edge
    // after turning. A short roll may start above the chest line.
    let match = edge[0]!;
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1]!, b = edge[i]!;
      const y = apply(fold, a).y, h = apply(fold, b).y - y;
      const q = lerp(a, b, h === 0 ? 0 : Math.max(0, Math.min(1, (cut.chest - y) / h)));
      if (Math.abs(apply(fold, q).y - cut.chest) < Math.abs(apply(fold, match).y - cut.chest)) match = q;
    }
    const [stripe, bar] = onCloth(panel, apply(fold, match));
    for (const v of vertices) {
      const q = at(v), s = up(q);
      let j = 1;
      while (j < edge.length - 1 && up(edge[j]!) < s) j++;
      const l = edge[j - 1]!, r = edge[j]!;
      const t = Math.max(0, Math.min(1, (s - up(l)) / (up(r) - up(l) || 1)));
      const i = ids.get(v)!;
      flat[2 * i] = stripe + across(lerp(l, r, t)) - across(q);
      flat[2 * i + 1] = bar + s - up(match);
    }
  }
  return facing;
}

/** Cut the topcloth continuously across the roll to the neckline. The centre back
 * of the collar sets the grain. Its free end meets the back at the nape. */
export function cutTopcollar(m: DrapeMesh, faced: Uint8Array, cloth: Float32Array) {
  const piece = Object.keys(m.folds).find((label) => label.includes('collar') && label === unmirrored(label));
  if (!piece) return;
  const centre = m.seams.find((s) => s.a === piece && isCollarCentre(s));
  if (!centre || centre.pairs.length < 2) return;
  const layer = cutLayer(m, ([v]) => unmirrored(m.panels[m.panelOf[v!]!]!) === piece, faced, m.shawlFacing ? undefined : centre.pairs);
  const matches: ((p: Float32Array) => void)[] = [];
  const rest = m.rest;
  const at = (v: number) => ({ x: rest[2 * v]!, y: rest[2 * v + 1]! });
  for (const half of [0, 1] as const) {
    const suffix = half === 0 ? '' : ' mirrored';
    const panel = m.panels.indexOf(piece + suffix);
    // On a whole back both neck runs land on the same panel.
    const neck = m.seams.find(s => s.join === 'collar' && unmirrored(s.b) === 'back'
      && s.a.endsWith(' mirrored') === (half === 1));
    if (!neck || neck.pairs.length < 2) return;
    const cb = neck.pairs[0]![1];
    const first = centre.pairs[0]!, last = centre.pairs.at(-1)!;
    const [outer, inner] = faced[first[half]] ? [first, last] as const : [last, first] as const;
    const edge = at(outer[half]), base = at(inner[half]);
    const height = Math.hypot(base.x - edge.x, base.y - edge.y);
    if (!height) return;
    const dx = (base.x - edge.x) / height, dy = (base.y - edge.y) / height;
    const across = (p: Point) => (p.x - edge.x) * dy - (p.y - edge.y) * dx;
    const backRow = neck.pairs.map(([, w]) => w);
    const span = cloth[2 * backRow.at(-1)!]! - cloth[2 * cb]!;
    const roll = m.folds[piece + suffix]?.[0];
    if (!roll?.length || !span) return;
    const far = roll.reduce((a, b) => Math.abs(across(a)) > Math.abs(across(b)) ? a : b);
    const sign = Math.sign(across(far) * span);
    const depth = (p: Point) => (p.x - edge.x) * dx + (p.y - edge.y) * dy;
    const origin = m.shawlFacing ? cloth[2 * cb]! : 0;
    const centreLine = centre.pairs.map(pair => at(pair[half])).sort((a, b) => depth(a) - depth(b));
    // Straighten the shaped centre of the felt onto the fold of the cloth.
    function offset(p: Point) {
      if (m.shawlFacing) return sign * across(p);
      const y = depth(p);
      let j = 1;
      while (j < centreLine.length - 1 && depth(centreLine[j]!) < y) j++;
      const a = centreLine[j-1]!, b = centreLine[j]!;
      const t = Math.max(0, Math.min(1, (y - depth(a)) / (depth(b) - depth(a) || 1)));
      return sign * (across(p) - (1 - t) * across(a) - t * across(b));
    }
    // Walk the outer edge up to the turn towards the gorge. A constant
    // texture coordinate along this curve bends the crossbars with the fall.
    const hem = [{ x: 0, y: 0 }];
    if (!m.shawlFacing) {
      const start = layer.source.indexOf(outer[0]);
      const forward = layer.rim.some(([a, b]) => a === start && m.panelOf[layer.source[b]!] === panel);
      const path = new Map(layer.rim.map(([a, b]) => forward ? [a, b] : [b, a]));
      for (let i = path.get(start); i !== undefined && i !== start; i = path.get(i)) {
        const v = layer.source[i]!;
        if (!faced[v] || m.panelOf[v] !== panel) break;
        const x = Math.abs(offset(at(v))), y = depth(at(v)), prev = hem.at(-1)!;
        // Stop when the edge doubles back or climbs more than 35 degrees.
        if (x <= prev.x || y - prev.y > 0.7 * (x - prev.x)) break;
        hem.push({ x, y });
      }
    }
    function rise(x: number) {
      const j = hem.findIndex(p => p.x > x);
      if (j < 1) return hem.at(-1)!.y;
      const a = hem[j-1]!, b = hem[j]!;
      return a.y + (x - a.x) * (b.y - a.y) / (b.x - a.x);
    }
    // Centre a crossbar on the visible fall at the nape.
    const fold = centre.pairs.filter(pair => faced[pair[half]]).reduce((a, b) =>
      depth(at(a[half])) > depth(at(b[half])) ? a : b, outer);
    const fallDepth = depth(at(fold[half]));
    const bar = m.shawlFacing ? cloth[2 * cb + 1]! : -fallDepth / 2;
    const indices: number[] = [];
    layer.source.forEach((v, i) => {
      if (m.panelOf[v] !== panel) return;
      indices.push(i);
      const p = at(v);
      const u = offset(p);
      layer.flat[2 * i] = origin + u;
      layer.flat[2 * i + 1] = bar + depth(p) - rise(Math.abs(u));
    });
    const cutGrain = indices.map(i => layer.flat[2 * i]!);
    const cutBars = indices.map(i => layer.flat[2 * i + 1]!);
    // Once the coat hangs, match the stripe directly below each point
    // on the fall. Ease back to the cut grain as the neck turns away.
    matches.push((p) => {
      const x = (v: number) => (p[3 * v]! - p[3 * cb]!) * (half ? -1 : 1);
      const width = x(backRow.at(-1)!);
      // The shaped felt can dip at its centre seam. Carry the crossbar
      // level through the nape, easing into the curved edge on both sides.
      const height = ([a, b]: readonly [number, number]) => (p[3 * a + 1]! + p[3 * b + 1]!) / 2;
      const bottom = height(outer), drop = height(fold) - bottom;
      for (const [k, i] of indices.entries()) {
        const v = layer.source[i]!;
        const d = Math.max(0, x(v));
        const cut = cutGrain[k]!;
        layer.flat[2 * i] = cut;
        const y = cutBars[k]!;
        layer.flat[2 * i + 1] = y;
        if (!m.shawlFacing && faced[v] && drop > fallDepth * IN / 2) {
          const level = bar + (p[3 * v + 1]! - bottom) / IN;
          const blend = Math.max(0, Math.min(1, 2 * (1 - Math.abs(cut) / fallDepth)));
          layer.flat[2 * i + 1] = y + blend * (level - y);
        }
        if (width <= 0 || (!m.shawlFacing && Math.abs(cut) < 1e-6)) continue;
        const coverage = Math.abs((cut - origin) / span);
        if (coverage >= 1) continue;
        for (let j = 1; j < backRow.length; j++) {
          const a = backRow[j - 1]!, b = backRow[j]!;
          if (d > x(b) || x(b) <= x(a)) continue;
          const t = (d - x(a)) / (x(b) - x(a));
          const stripe = origin + cloth[2 * a]! - cloth[2 * cb]! + t * (cloth[2 * b]! - cloth[2 * a]!);
          const w = Math.min(1, 4 * (1 - d / width), 4 * (1 - coverage));
          layer.flat[2 * i] = cut + w * (stripe - cut);
          break;
        }
      }
    });
  }
  const sewnRevers = m.seams.filter(s => s.join === 'gorge' && s.a === piece && s.b === 'forepart').length > 1;
  const felt = new Float32Array(m.panelOf.length);
  // The felt covers the entire underside, including the shared rim.
  for (const v of layer.source) felt[v] = 1;
  // One full pane straddles the fold. Translate the entire topcloth
  // together so neither half changes the spacing of the check.
  function checkedFlat(repeat: number) {
    if (m.shawlFacing) return layer.flat;
    return layer.flat.map((value, k) => k % 2 ? value : value + repeat / 2);
  }
  return { ...layer, piece, felt, sewnRevers, checkedFlat, match: (p: Float32Array) => matches.forEach((apply) => apply(p)) };
}

/** The right side of the facing is opposite the shell's right side.
 * Offset by a cloth thickness and close the seam back to the shell. */
export function withFacing(shell: Surface & { flat: Float32Array; insideOut: Uint8Array }, facing: Facing, colour: readonly number[], sew: boolean, thickness = CLOTH_INCHES) {
  const n = shell.positions.length / 3, start = n + facing.source.length;
  // Turn the facing print down the rim. Interpolating to the shell's
  // unrelated grain crosses several stripes in a fraction of a millimetre.
  const edge = new Map<number, number>();
  if (sew) for (const [a] of facing.rim) if (!edge.has(a)) edge.set(a, start + edge.size);
  // Subdivide the same boundary on the shell, topcloth and turned rim.
  // Build this small stencil once. Cached frames only evaluate positions.
  const base = start + edge.size;
  const samples: { prev: number; a: number; b: number; next: number }[] = [];
  const strideKey = base + 3 * facing.source.length;
  const splits = new Map<number, number>();
  function refine(row: readonly number[]) {
    for (let i = 1; i < row.length; i++) {
      const a = row[i-1]!, b = row[i]!;
      const mid = base + samples.length;
      splits.set(a * strideKey + b, mid);
      splits.set(b * strideKey + a, mid);
      samples.push({ prev: row[i-2] ?? a, a, b, next: row[i+1] ?? b });
    }
  }
  if (sew && facing.fallEdges?.length) {
    const local = new Map(facing.source.map((v, i) => [v, i]));
    for (const [i, j] of facing.centreStitches ?? []) local.set(facing.source[j]!, i);
    for (const row of facing.fallEdges) {
      const ids = row.map(v => local.get(v)!);
      if (ids.some(i => !edge.has(i))) continue;
      refine(row);
      refine(ids.map(i => n + i));
      refine(ids.map(i => edge.get(i)!));
    }
  }
  const size = base + samples.length;
  const facingId = new Float32Array(size);
  if (shell.facingId) facingId.set(shell.facingId);
  facingId.set(facing.facingId, n);
  const tailoring = new Float32Array(size);
  if (shell.tailoring) tailoring.set(shell.tailoring);
  const positions = new Float32Array(3 * size);
  positions.set(shell.positions);
  const colours = new Float32Array(3 * size);
  colours.set(shell.colours);
  const flat = new Float32Array(2 * size);
  flat.set(shell.flat);
  flat.set(facing.flat, 2 * n);
  const insideOut = new Uint8Array(size);
  insideOut.set(shell.insideOut);
  insideOut.fill(1, n);
  const faces = new Uint32Array(shell.faces.length + facing.faces.length);
  faces.set(shell.faces);
  for (let i = 0; i < facing.faces.length; i++) faces[shell.faces.length + i] = n + facing.faces[i]!;
  for (let i = n; i < start; i++) colours.set(colour, 3 * i);
  for (const [i, j] of edge) {
    facingId[j] = facing.facingId[i]!;
    flat.set(facing.flat.subarray(2 * i, 2 * i + 2), 2 * j);
    colours.set(colour, 3 * j);
  }
  for (const [i, { a, b }] of samples.entries()) {
    const m = base + i;
    for (const [attr, stride] of [[flat, 2], [colours, 3], [tailoring, 1], [facingId, 1]] as const)
      for (let k = 0; k < stride; k++) attr[stride*m+k] = (attr[stride*a+k]! + attr[stride*b+k]!) / 2;
    insideOut[m] = insideOut[a]!;
  }
  // Only the offset along the current normal changes as the cloth moves.
  // Update this layer in the combined shell, including any turned rim.
  const normals = new Float32Array(3 * facing.source.length);
  function deform(p: Float32Array) {
    const copy = (a: number, b: number) => {
      for (let k = 0; k < 3; k++) p[3 * b + k] = p[3 * a + k]!;
    };
    for (let i = 0; i < facing.source.length; i++) copy(facing.source[i]!, n + i);
    for (const [i, j] of facing.centreStitches ?? []) for (let k = 0; k < 3; k++) {
      p[3*(n+i)+k] = (p[3*(n+i)+k]! + p[3*(n+j)+k]!) / 2;
    }
    vertexNormals(p.subarray(3 * n, 3 * start), facing.faces, normals);
    // Bisect the two unit normals. Near a closed fold use the outward
    // direction perpendicular to its edge, where the normals cancel.
    for (const [i, crown, stand, a, b] of facing.roll ?? []) {
      const unit = (v: number) => {
        const x = normals[3*v]!, y = normals[3*v+1]!, z = normals[3*v+2]!;
        const length = Math.hypot(x, y, z) || 1;
        return [x / length, y / length, z / length] as const;
      };
      const [u, v, w] = unit(i), [r, s, t] = unit(stand);
      const j = 3 * (n + a), k = 3 * (n + b);
      const x = p[k]! - p[j]!, y = p[k+1]! - p[j+1]!, z = p[k+2]! - p[j+2]!;
      const out = [y*w-z*v, z*u-x*w, x*v-y*u];
      const closed = u*r + v*s + w*t < -0.85;
      normals.set(closed ? out : [u+r, v+s, w+t], 3*crown);
    }
    for (let k = 0; k < normals.length; k += 3) {
      const h = (thickness + (facing.interlining?.[k / 3] ?? 0)) / (Math.hypot(normals[k]!, normals[k + 1]!, normals[k + 2]!) || 1);
      for (let j = 0; j < 3; j++) p[3 * n + k + j] = p[3 * n + k + j]! + h * normals[k + j]!;
    }
    for (const [i, j] of edge) copy(facing.source[i]!, j);
    // Catmull–Rom midpoint with a one-sided tangent at either end.
    for (let i = 0; i < samples.length; i++) {
      const { prev, a, b, next } = samples[i]!;
      for (let k = 0; k < 3; k++) {
        const x = p[3*a+k]!, y = p[3*b+k]!;
        const left = prev === a ? 0 : x - p[3*prev+k]! + x - y;
        const right = next === b ? 0 : y - p[3*next+k]! + y - x;
        p[3*(base+i)+k] = (x+y)/2 + (left+right)/16;
      }
    }
  }
  deform(positions);
  const rim = sew ? facing.rim.flatMap(([a, b]) => [edge.get(a)!, edge.get(b)!, n + a, n + a, edge.get(b)!, n + b]) : [];
  const extraFaces = new Uint32Array((shell.extraFaces?.length ?? 0) + rim.length);
  if (shell.extraFaces) extraFaces.set(shell.extraFaces);
  extraFaces.set(rim, extraFaces.length - rim.length);
  // Only triangles with two boundary vertices can contain a split.
  // Copy the rest in contiguous runs, keeping the original draw order.
  const boundary = new Uint8Array(samples.length ? base : 0);
  for (const { a, b } of samples) boundary[a] = boundary[b] = 1;
  function subdivide(triangles: Uint32Array) {
    if (!splits.size) return triangles;
    const result: number[] = [];
    const offsets: number[] = [];
    function triangle(a: number, b: number, c: number) {
      const ab = splits.get(a * strideKey + b);
      if (ab !== undefined) { triangle(a, ab, c); triangle(ab, b, c); return; }
      const bc = splits.get(b * strideKey + c);
      if (bc !== undefined) { triangle(b, bc, a); triangle(bc, c, a); return; }
      const ca = splits.get(c * strideKey + a);
      if (ca !== undefined) { triangle(c, ca, b); triangle(ca, a, b); return; }
      result.push(a, b, c);
    }
    for (let i = 0; i < triangles.length; i += 3) {
      const a = triangles[i]!, b = triangles[i+1]!, c = triangles[i+2]!;
      if (boundary[a]! + boundary[b]! + boundary[c]! < 2) continue;
      offsets.push(i, result.length);
      triangle(a, b, c);
    }
    if (!offsets.length) return triangles;
    const refined = new Uint32Array(triangles.length + result.length - 3 * offsets.length / 2);
    let src = 0, dst = 0;
    for (let i = 0; i < offsets.length; i += 2) {
      const at = offsets[i]!;
      if (at > src) refined.set(triangles.subarray(src, at), dst);
      dst += at - src;
      src = at + 3;
      const end = offsets[i+3] ?? result.length;
      for (let j = offsets[i+1]!; j < end; j++) refined[dst++] = result[j]!;
    }
    refined.set(triangles.subarray(src), dst);
    return refined;
  }
  const coveredSeam = new Set<number>();
  for (const [i, j] of facing.centreStitches ?? []) {
    coveredSeam.add(facing.source[i]!);
    coveredSeam.add(facing.source[j]!);
  }
  return { positions, coveredSeam, faces: subdivide(faces), colours, flat, insideOut, extraFaces: subdivide(extraFaces), facingId, tailoring, deform };
}
