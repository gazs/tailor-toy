import { unmirrored } from '../draft/sewingPlan';
import { apply, reflectAcross } from '../geom/mat';
import type { Point } from '../geom/types';
import type { FacingCut } from './garments';
import type { DrapeMesh } from './mesh';
import { vertexNormals, type Surface } from './glView';

export interface Facing {
  /** Each cut vertex is stitched to this shell vertex. The perimeter is
   * sewn and turned, interior pad stitches share the same motion. */
  readonly source: number[];
  readonly faces: Uint32Array;
  readonly rim: [number, number][];
  readonly flat: Float32Array;
  readonly facingId: Float32Array;
  readonly shellFaces: Uint8Array;
}

/** Cut a matching layer using the shell's stitch nodes. Edges shared
 * by two triangles cancel, leaving just the perimeter to turn under. */
function cutLayer(m: DrapeMesh, include: (v: number) => boolean): Facing {
  const count = m.panelOf.length;
  const ids = new Map<number, number>();
  const faces: number[] = [];
  const boundary = new Map<number, [number, number]>();
  const shellFaces = new Uint8Array(m.faces.length / 3);
  for (let i = 0; i < m.faces.length; i += 3) {
    const a = m.faces[i]!, b = m.faces[i + 1]!, c = m.faces[i + 2]!;
    if (!include(a) || !include(b) || !include(c)) continue;
    shellFaces[i / 3] = 1;
    for (let k = 0; k < 3; k++) {
      const v = m.faces[i + k]!, w = m.faces[i + (k + 1) % 3]!;
      if (!ids.has(v)) ids.set(v, ids.size);
      faces.push(ids.get(v)!);
      if (!boundary.delete(w * count + v)) boundary.set(v * count + w, [v, w]);
    }
  }
  const source = [...ids.keys()];
  const flat = new Float32Array(2 * source.length);
  const rim = [...boundary.values()].map(([a, b]): [number, number] => [ids.get(a)!, ids.get(b)!]);
  // Distinguish overlapping lapels, but keep the topcollar continuous
  // across the centre seam of its two underlying panels.
  const facingId = Float32Array.from(source, (v) => {
    const panel = m.panels[m.panelOf[v]!]!;
    return panel.includes('collar') ? 3 : panel === unmirrored(panel) ? 1 : 2;
  });
  return { source, facingId, faces: Uint32Array.from(faces), flat, shellFaces, rim };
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

/** Cut the turned fall, leaving the stand on the neck. The centre back
 * of the collar sets the grain. Its free end meets the back at the nape. */
export function cutTopcollar(m: DrapeMesh, faced: Uint8Array, cloth: Float32Array) {
  const piece = Object.keys(m.folds).find((label) => label.includes('collar') && label === unmirrored(label));
  if (!piece) return;
  const centre = m.seams.find((s) => s.a === piece && s.join === 'centreBackSeam');
  if (!centre || centre.pairs.length < 2) return;
  const layer = cutLayer(m, (v) => !!faced[v] && unmirrored(m.panels[m.panelOf[v]!]!) === piece);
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
  return { ...layer, piece, match: (p: Float32Array) => matches.forEach((apply) => apply(p)) };
}

/** The right side of the facing is opposite the shell's right side.
 * Offset by a cloth thickness and close the seam back to the shell. */
export function withFacing(shell: Surface & { flat: Float32Array; insideOut: Uint8Array }, facing: Facing, colour: readonly number[], sew: boolean) {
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
    for (let k = 0; k < normals.length; k += 3) {
      const h = (0.6 / 25.4) / (Math.hypot(normals[k]!, normals[k + 1]!, normals[k + 2]!) || 1);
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
