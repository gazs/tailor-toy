import { CLOTH_INCHES } from './clothThickness';
import { unmirrored } from '../draft/sewingPlan';
import { apply, reflectAcross } from '../geom/mat';
import { distanceToSegment } from '../geom/triangulate';
import type { Point } from '../geom/types';
import type { FacingCut } from './garments';
import type { DrapeMesh } from './mesh';
import { vertexNormals, type Surface } from './glView';

export interface Facing {
  /** Each cut vertex is stitched to this shell vertex. The perimeter is
   * sewn and turned, interior pad stitches share the same motion. */
  readonly source: number[];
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

/** Cut a matching layer using the shell's stitch nodes. Edges shared
 * by two triangles cancel, leaving just the perimeter to turn under. */
function cutLayer(m: DrapeMesh, include: (v: number) => boolean, fall?: Uint8Array): Facing {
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
    if (!include(a) || !include(b) || !include(c)) continue;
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
  const boundary = new Map<number, [number, number]>();
  for (let i = 0; i < faces.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = faces[i + j]!, b = faces[i + (j + 1) % 3]!;
    if (!boundary.delete(b * source.length + a)) boundary.set(a * source.length + b, [a, b]);
  }
  const flat = new Float32Array(2 * source.length);
  const rim = [...boundary.values()];
  // Distinguish overlapping lapels, but keep the topcollar continuous
  // across the centre seam of its two underlying panels.
  const facingId = Float32Array.from(source, (v) => {
    const panel = m.panels[m.panelOf[v]!]!;
    return panel.includes('collar') ? 3 : panel === unmirrored(panel) ? 1 : 2;
  });
  return { source, roll, facingId, faces: Uint32Array.from(faces), flat, shellFaces, rim };
}

/** Both lapels cut separately from the fronts. Use the same triangulation
 * to eliminate the stitch constraints exactly, with no extra solver unknowns. */
export function cutFacings(m: DrapeMesh, cut: FacingCut, roll: Float32Array, onCloth: (panel: number, p: Point) => [number, number]): Facing {
  const facing = cutLayer(m, (v) => !!roll[v]);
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
  const centre = m.seams.find((s) => s.a === piece && s.join === 'centreBackSeam');
  if (!centre || centre.pairs.length < 2) return;
  const layer = cutLayer(m, (v) => unmirrored(m.panels[m.panelOf[v]!]!) === piece, faced);
  const matches: ((p: Float32Array) => void)[] = [];
  const rest = m.rest;
  const at = (v: number) => ({ x: rest[2 * v]!, y: rest[2 * v + 1]! });
  for (const half of [0, 1] as const) {
    const suffix = half === 0 ? '' : ' mirrored';
    const panel = m.panels.indexOf(piece + suffix);
    const back = 'back' + suffix;
    const neck = m.seams.find((s) => s.join === 'collar' && s.b === back);
    if (!neck || neck.pairs.length < 2) return;
    const cb = neck.pairs[0]![1];
    const ends = [centre.pairs[0]![half], centre.pairs.at(-1)![half]];
    if (!faced[ends[0]!]) ends.reverse();
    const edge = at(ends[0]!), base = at(ends[1]!);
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
    const indices: number[] = [];
    layer.source.forEach((v, i) => {
      if (m.panelOf[v] !== panel) return;
      indices.push(i);
      const p = at(v);
      layer.flat[2 * i] = cloth[2 * cb]! + sign * across(p);
      layer.flat[2 * i + 1] = cloth[2 * cb + 1]! + (p.x - edge.x) * dx + (p.y - edge.y) * dy;
    });
    // Once the coat hangs, match the stripe directly below each point
    // on the fall. Ease back to the cut grain as the neck turns away.
    matches.push((p) => {
      const x = (v: number) => (p[3 * v]! - p[3 * cb]!) * (half ? -1 : 1);
      const width = x(backRow.at(-1)!);
      if (width <= 0) return;
      for (const i of indices) {
        const v = layer.source[i]!;
        const d = Math.max(0, x(v));
        const cut = cloth[2 * cb]! + sign * across(at(v));
        const coverage = Math.abs((cut - cloth[2 * cb]!) / span);
        if (coverage >= 1) continue;
        for (let j = 1; j < backRow.length; j++) {
          const a = backRow[j - 1]!, b = backRow[j]!;
          if (d > x(b) || x(b) <= x(a)) continue;
          const t = (d - x(a)) / (x(b) - x(a));
          const stripe = cloth[2 * a]! + t * (cloth[2 * b]! - cloth[2 * a]!);
          const w = Math.min(1, 4 * (1 - d / width), 4 * (1 - coverage));
          layer.flat[2 * i] = cut + w * (stripe - cut);
          break;
        }
      }
    });
  }
  // The topcloth turns under the perimeter before the felt begins.
  // Interpolate distance in the paper pattern, independent of drape.
  // The two halves join at centre back, with no return down that seam.
  const cb = new Set(centre.pairs.flat());
  const hem = layer.rim.map(([a,b]) => [layer.source[a]!, layer.source[b]!] as const)
    .filter(([a,b]) => a !== b && !(cb.has(a) && cb.has(b)));
  const returnWidth = 0.25; // estimated inches
  const felt = new Float32Array(m.panelOf.length);
  for (const v of new Set(layer.source)) {
    const q = at(v);
    let d = Infinity;
    for (const [a,b] of hem) if (m.panelOf[a] === m.panelOf[v])
      d = Math.min(d, distanceToSegment(q, at(a), at(b)));
    // The material boundary in the cloth shader is 0.5.
    felt[v] = Math.min(1, d / (2 * returnWidth));
  }
  return { ...layer, piece, felt, match: (p: Float32Array) => matches.forEach((apply) => apply(p)) };
}

/** The right side of the facing is opposite the shell's right side.
 * Offset by a cloth thickness and close the seam back to the shell. */
export function withFacing(shell: Surface & { flat: Float32Array; insideOut: Uint8Array }, facing: Facing, colour: readonly number[], sew: boolean, thickness = CLOTH_INCHES) {
  const n = shell.positions.length / 3, start = n + facing.source.length;
  // Turn the facing print down the rim. Interpolating to the shell's
  // unrelated grain crosses several stripes in a fraction of a millimetre.
  const edge = new Map<number, number>();
  if (sew) for (const [a] of facing.rim) if (!edge.has(a)) edge.set(a, start + edge.size);
  const size = start + edge.size;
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
  faces.set(facing.faces.map((v) => n + v), shell.faces.length);
  facing.source.forEach((_, i) => colours.set(colour, 3 * (n + i)));
  for (const [i, j] of edge) {
    facingId[j] = facing.facingId[i]!;
    flat.set(facing.flat.subarray(2 * i, 2 * i + 2), 2 * j);
    colours.set(colour, 3 * j);
  }
  // Only the offset along the current normal changes as the cloth moves.
  // Update this layer in the combined shell, including any turned rim.
  const normals = new Float32Array(3 * facing.source.length);
  function deform(p: Float32Array) {
    const copy = (a: number, b: number) => {
      for (let k = 0; k < 3; k++) p[3 * b + k] = p[3 * a + k]!;
    };
    facing.source.forEach((v, i) => copy(v, n + i));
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
  }
  deform(positions);
  const rim = sew ? facing.rim.flatMap(([a, b]) => [edge.get(a)!, edge.get(b)!, n + a, n + a, edge.get(b)!, n + b]) : [];
  const extraFaces = new Uint32Array((shell.extraFaces?.length ?? 0) + rim.length);
  if (shell.extraFaces) extraFaces.set(shell.extraFaces);
  extraFaces.set(rim, extraFaces.length - rim.length);
  return { positions, faces, colours, flat, insideOut, extraFaces, facingId, tailoring, deform };
}
