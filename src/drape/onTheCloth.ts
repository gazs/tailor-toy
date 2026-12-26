/**
 * Where each vertex of a drape mesh falls on the cloth, inches, x across and y up the warp:
 * each piece turned so its grainline runs up, then slid as a cutter lays it to match a check.
 *
 * Lay out straight grain first, then distribute the horizontal check differences
 * from paired stitches into the neighbouring cloth. Only the drawing coordinates
 * change. The draft, seam lengths and rest positions stay fixed.
 */

import { unmirrored } from '../draft/sewingPlan';
import { isCoatFront } from './coatSleeves';
import { WINDOWPANE_REPEAT } from './fabrics';
import { distanceToSegment } from '../geom/triangulate';
import type { Form } from './body';
import type { Creases, DrapeMesh } from './mesh';

/** Inches from each panel's own outseam in the flat cut. Measuring to
 * segments keeps the braid continuous between stitches, even at the hip.
 * Both sides of the sewn strip have distance zero. */
export function outseamDistance(m: DrapeMesh, source: readonly number[]): Float32Array {
  const point = (v: number) => ({ x: m.rest[2 * v]!, y: m.rest[2 * v + 1]! });
  const distance = new Float32Array(m.panelOf.length).fill(100);
  for (const seam of m.seams) {
    if (seam.join !== 'sideSeam') continue;
    for (const side of [0, 1] as const) {
      const edge = seam.pairs.map((pair) => point(pair[side]));
      const panel = m.panels.indexOf(side === 0 ? seam.a : seam.b);
      for (let v = 0; v < distance.length; v++) {
        if (m.panelOf[v] !== panel) continue;
        const p = point(v);
        let nearest = distance[v]!;
        for (let i = 1; i < edge.length; i++) {
          nearest = Math.min(nearest, distanceToSegment(p, edge[i - 1]!, edge[i]!));
        }
        distance[v] = nearest;
      }
    }
  }
  return Float32Array.from(source, (v) => distance[v]!);
}

/**
 * @param grain each piece's grainline, plan coordinates (y down, the plan's units)
 * @param scale the plan's units to inches
 * @param matchAt the height the across bars are matched at, drafting y, inches
 * @param sleeve where a sleeve's across bars are matched to the body's: a point on the sleeve,
 *   drafting space, inches; the armhole stitch nearest it on the sleeve or its mirror image
 * @param matchChecks centre a pane at the nape and match both ends of the sleeve crown
 */
export function onTheCloth(m: DrapeMesh, grain: Creases, scale: number, matchAt?: number, sleeve?: { piece: string; at: { x: number; y: number } }, matchChecks = false): Float32Array {
  return clothLayout(m, grain, scale, matchAt, sleeve, matchChecks).uv;
}

/** Keep the panel transforms for matching a facing to a point between
 * vertices of the front, independently of mesh spacing and stripe pitch. */
export function clothLayout(...[m, grain, scale, matchAt, sleeve, matchChecks]: Parameters<typeof onTheCloth>) {
  const lines = m.panels.map((label) => {
    const line = grain[label]?.[0];
    return line === undefined || line.length < 2 ? undefined : line;
  });
  const turn = lines.map((line) => {
    if (line === undefined) return [1, 0] as const;
    // The plan is y down, the rest layout y up.
    const a = Math.PI / 2 - Math.atan2(line[0]!.y - line[1]!.y, line[1]!.x - line[0]!.x);
    return [Math.cos(a), Math.sin(a)] as const;
  });
  const turned = (panel: number, x: number, y: number): [number, number] => {
    const [c, s] = turn[panel]!;
    return [c * x - s * y, s * x + c * y];
  };
  const at = (v: number): [number, number] => turned(m.panelOf[v]!, m.rest[2 * v]!, m.rest[2 * v + 1]!);

  const off = [m.panels.map(() => NaN), m.panels.map(() => NaN)] as [number[], number[]];
  lines.forEach((line, p) => {
    if (line !== undefined) off[0][p] = -turned(p, line[0]!.x * scale, -line[0]!.y * scale)[0];
  });

  // A full pane on centre front. At a DB fastening the button and eye
  // straddle centre, so reflect the underlap back into the outer front's
  // draft and bisect the two positions. Use the row nearest the waist.
  const body = !m.panels.includes('yoke') && m.panels.includes('back');
  if (body) for (const s of m.seams) {
    if (s.join !== 'fastening' || !isCoatFront(s.a) || !s.pairs.length) continue;
    const distance = (v: number) => Math.abs(m.rest[2 * v + 1]! - (matchAt ?? 0));
    const [a, b] = s.pairs.reduce((best, q) => distance(q[0]) < distance(best[0]) ? q : best);
    const centre = (at(a)[0] - at(b)[0]) / 2;
    off[0][m.panelOf[a]!] = WINDOWPANE_REPEAT / 2 - centre;
    off[0][m.panelOf[b]!] = centre - WINDOWPANE_REPEAT / 2;
  }

  // The two lips of the dart cut meet one stitch on the sidebody. Only
  // the lower lip shares the skirt's cloth. Use its seam in preference to
  // the waist match above the cut, on both halves of LAB and Müller.
  const entries = new Set(m.seams.filter(s => s.join === 'pocket').flatMap(s => s.pairs.map(([, v]) => v)));

  type Stitch = readonly [number, number];
  const pitches: { front: Stitch; back: Stitch; under: number }[] = [];
  // Each seam between two pieces, which way it runs on the cloth, and the stitch it is matched at.
  const seams = m.seams
    .filter((s) => s.a !== s.b && s.join !== 'inseam' && s.pairs.length > 0)
    .map((s, order) => {
      if (s.join === 'sideSeam' && entries.has(s.pairs[0]![1])) {
        const match = s.pairs[s.pairs.length >> 1]!;
        const [side, front] = match;
        const a = m.panelOf[side]!, b = m.panelOf[front]!;
        off[0][a] = off[0][b]! + at(front)[0] - at(side)[0];
        return { s, match, rank: -1, off: 0, order, across: true };
      }
      const match =
        matchAt === undefined
          ? s.pairs[s.pairs.length >> 1]!
          : s.pairs.reduce((best, q) => (Math.abs(m.rest[2 * q[0] + 1]! - matchAt) < Math.abs(m.rest[2 * best[0] + 1]! - matchAt) ? q : best));
      // A seam sewn in parts between marks: the part nearest the match level first.
      const distance = matchAt === undefined ? 0 : Math.abs(m.rest[2 * match[0] + 1]! - matchAt);
      return { s, match, rank: s.join === 'sideSeam' ? 0 : s.b === `${s.a} mirrored` ? 1 : 2, off: distance, order, across: false };
    })
    .concat(sleeveMatches())
    .sort((x, y) => x.rank - y.rank || x.off - y.off || x.order - y.order)
    .map(({ s, match, across }) => {
      // The coordinate a seam runs along at the stitch it is matched at, on each side: the bars
      // of the other cross it there. Read off the stitches either side, as a curved seam (an
      // armhole) runs every way between its ends.
      const i = s.pairs.indexOf(match);
      const [before, after] = [s.pairs[Math.max(0, i - 2)]!, s.pairs[Math.min(s.pairs.length - 1, i + 2)]!];
      const along = (side: 0 | 1): 0 | 1 => {
        if (across) return 1;
        const [p, q] = [at(before[side]), at(after[side])];
        return Math.abs(q[1] - p[1]) >= Math.abs(q[0] - p[0]) ? 1 : 0;
      };
      return { a: m.panels.indexOf(s.a), b: m.panels.indexOf(s.b), ka: along(0), kb: along(1), match, mirror: s.b === `${s.a} mirrored` };
    });

  // The armhole stitch on the sleeve, or its mirror image, nearest the sleeve's match point,
  // matched for the across bars only, ahead of every seam but the side seams and centre backs.
  function sleeveMatches() {
    if (sleeve === undefined) return [];
    return [sleeve.piece, `${sleeve.piece} mirrored`].flatMap((label, k) => {
      const target = { x: k === 0 ? sleeve.at.x : -sleeve.at.x, y: sleeve.at.y };
      const near = (v: number) => Math.hypot(m.rest[2 * v]! - target.x, m.rest[2 * v + 1]! - target.y);
      const found = m.seams
        .filter((s) => s.join === 'armhole' && s.b === label && s.pairs.length > 0)
        .map((s) => ({ s, match: s.pairs.reduce((best, q) => (near(q[1]) < near(best[1]) ? q : best)) }));
      if (found.length === 0) return [];
      const best = found.reduce((x, y) => (near(y.match[1]) < near(x.match[1]) ? y : x));
      if (matchChecks && sleeve.piece === 'topsleeve' && isCoatFront(best.s.a)) {
        // The back run walks from shoulder to back pitch.
        const back = found.find(({ s }) => unmirrored(s.a) === 'back')?.s.pairs.at(-1);
        const under = m.panels.indexOf(k ? 'undersleeve mirrored' : 'undersleeve');
        if (back) pitches.push({ front: best.match, back, under });
      }
      // ...and the sleeve's other half to it, on the half of the seam between them nearer the
      // same point: the halves sew level from the head to the first balance mark, so the check
      // matches there, carries on into the body's at the pitch, and takes the ease between the
      // marks below. At the stitch whose two sides' bars differ by the median over that half,
      // so neither the corner, where the two halves' steps leave the seam, nor a stitch the mesh
      // pairs out of level sets the whole half.
      const halves = m.seams.filter((s) => s.a !== s.b && (s.a === label || s.b === label) && s.join !== 'armhole' && s.pairs.length > 3);
      const other = halves.slice(0, 1).map((s) => {
        const side = s.a === label ? 0 : 1;
        const n = s.pairs.length;
        const nearer = near(s.pairs[0]![side]) < near(s.pairs[n - 1]![side]) ? s.pairs.slice(1, n >> 1) : s.pairs.slice(n - (n >> 1), n - 1);
        const differ = (q: readonly [number, number]) => at(q[1])[1] - at(q[0])[1];
        const sorted = [...nearer].sort((x, y) => differ(x) - differ(y));
        return { s, match: sorted[sorted.length >> 1]! };
      });
      return [{ ...best, rank: 1.5, off: 0, order: -1, across: true }, ...other.map(({ s, match }) => ({ s, match, rank: 1.6, off: 0, order: -1, across: true }))];
    });
  }

  // Slide each back on the cloth to put the nape halfway between
  // stripes, just as on the one-piece topcollar. Keep the grain straight.
  if (matchChecks && body && !m.shawlFacing) {
    for (const s of m.seams) {
      if (s.join !== 'collar' || unmirrored(s.b) !== 'back' || !s.pairs.length) continue;
      const v = s.pairs[0]![1];
      off[0][m.panelOf[v]!] = WINDOWPANE_REPEAT / 2 - at(v)[0];
    }
  }

  // A bar on the line a piece meets its own reflection along, where its grain has not placed one.
  for (const s of seams) {
    if (!s.mirror || !Number.isNaN(off[0][s.a]!)) continue;
    off[0][s.a] = -at(s.match[0])[0];
    off[0][s.b] = -at(s.match[1])[0];
  }

  // A band cut lengthwise meets the leg along its length: the band's bars across it carry on the
  // leg's bars up, so a seam matches one coordinate on one side to the other's on the other.
  // One piece at a time, by the first seam in order that reaches it, so a side seam carries the
  // bars wherever it can before any other seam does.
  for (;;) {
    const s = seams.find((q) => Number.isNaN(off[q.ka][q.a]!) !== Number.isNaN(off[q.kb][q.b]!));
    if (s !== undefined) {
      const [oa, ob] = [off[s.ka], off[s.kb]];
      const [va, vb] = s.match;
      if (Number.isNaN(ob[s.b]!)) ob[s.b] = at(va)[s.ka] + oa[s.a]! - at(vb)[s.kb];
      else oa[s.a] = at(vb)[s.kb] + ob[s.b]! - at(va)[s.ka];
      continue;
    }
    const k = off[0].some((x) => Number.isNaN(x)) ? 0 : 1;
    const free = off[k].findIndex((x) => Number.isNaN(x));
    if (free < 0) break;
    off[k][free] = 0;
  }

  // Group both edges of a leg or sleeve on the same panel. Work from
  // the forepart outwards, retaining the lower lip at a pocket cut.
  const shifts = new Map<number, (x: number, y: number) => number>();
  const height = (v: number) => {
    const panel = m.panelOf[v]!;
    return at(v)[1] + off[1][panel]! + (shifts.get(panel)?.(m.rest[2 * v]!, m.rest[2 * v + 1]!) ?? 0);
  };
  // A closed pocket cut has two front stitches at the same sidebody
  // stitch. Keep the lower lip (and flap) fixed, easing the upper lip to it.
  for (const s of m.seams) {
    if (s.join !== 'pocket' || !s.pairs.length) continue;
    const pins = new Map<number, number>();
    for (const [upper, lower] of s.pairs) {
      pins.set(upper, height(lower) - height(upper));
      pins.set(lower, 0);
    }
    shifts.set(m.panelOf[s.pairs[0]![0]]!, pocketEase(m, pins));
  }

  // Once the body bars are fixed, turn the pitch-to-pitch chord to give
  // it the body's rise. Keep its length and handedness, pivoting at front.
  function turnSleeves() {
    for (const { front: [a, f], back: [b, r], under } of pitches) {
      const [x, y] = at(f);
      const dx = at(r)[0] - x, dy = at(r)[1] - y;
      const length2 = dx * dx + dy * dy, rise = height(b) - height(a);
      if (!length2 || rise * rise > length2) continue;
      const run = (dx < 0 ? -1 : 1) * Math.sqrt(length2 - rise * rise);
      const cos = (dx * run + dy * rise) / length2;
      const sin = (dx * rise - dy * run) / length2;
      const top = m.panelOf[f]!;
      for (const panel of [top, under]) {
        if (panel < 0) continue;
        const [c, s] = turn[panel]!;
        turn[panel] = [c * cos - s * sin, s * cos + c * sin];
      }
      off[0][top] = off[0][top]! + x - at(f)[0];
      off[1][top] = height(a) - at(f)[1];
      const pivot = lines[under]?.[0];
      if (pivot) off[0][under] = -turned(under, pivot.x * scale, -pivot.y * scale)[0];
    }
  }

  // Each course runs straight across the panel between the two matched
  // edges. Carry a single matched edge across to the back or side seam.
  for (const piece of ['underside', 'underside calf', 'waist strap', 'side forepart', 'side panel', 'sidebody', 'back', 'undersleeve']) {
    // At the morning coat's three-way junction the sidebody and
    // skirt meet the same back stitch. Match their bars after easing
    // the sidebody and before carrying both runs across the back.
    if (piece === 'back' && m.panels.includes('skirt')) {
      for (const seam of m.seams) {
        if (seam.join !== 'waistSeam' || unmirrored(seam.a) !== 'sidebody') continue;
        const [side, skirt] = seam.pairs[0]!;
        const panel = m.panelOf[skirt]!;
        off[1][panel] = off[1][panel]! + height(side) - height(skirt);
        // A folded tail has two different skirt vertices at the same
        // back height. Carry the bar across the entire horizontal tack,
        // including the lip turned under the skirt.
        const tack = m.seams.find(s => s.join === 'centreFold' && s.b === seam.b && unmirrored(s.a) === 'back');
        if (tack) {
          const pins = new Map<number, number>();
          for (const s of m.seams) {
            if (s.join !== 'centreFold' || s.b !== seam.b) continue;
            for (const pair of s.pairs) for (const v of pair)
              if (m.panelOf[v] === panel) pins.set(v, height(side) - height(v));
          }
          shifts.set(panel, pocketEase(m, pins));
        }
      }
    }
    if (piece === 'undersleeve') turnSleeves();
    const edges = new Map<number, Map<string, Map<number, number>>>();
    const limb = piece.startsWith('underside') || piece === 'undersleeve';
    for (const s of m.seams) {
      if (!s.pairs.length || unmirrored(limb ? s.b : s.a) !== piece) continue;
      if (piece === 'undersleeve') {
        if (s.join !== 'forearmSeam' && s.join !== 'hindarmSeam') continue;
      } else if (piece.startsWith('underside')) {
        if (s.join !== 'inseam' && s.join !== 'sideSeam') continue;
      } else if (!body || s.join !== 'sideSeam') continue;

      const panel = m.panels.indexOf(limb ? s.b : s.a);
      const runs = edges.get(panel) ?? new Map<string, Map<number, number>>();
      const pins = runs.get(s.join) ?? new Map<number, number>();
      const waist = matchAt ?? Infinity;
      const distance = (v: number) => Math.abs(m.rest[2 * v + 1]! - waist);
      const nearest = s.pairs.reduce((best, q) => distance(q[0]) < distance(best[0]) ? q : best);
      for (const pair of s.pairs) {
        const v = pair[limb ? 1 : 0], source = pair[limb ? 0 : 1];
        if (!limb && pair !== nearest && m.rest[2 * v + 1]! > waist) continue;
        pins.set(v, height(source) - height(v));
      }
      runs.set(s.join, pins);
      edges.set(panel, runs);
    }
    for (const [panel, runs] of edges) {
      const [left, right] = Array.from(runs.values(), pins => edgeShifts(m, pins));
      shifts.set(panel, (x, y) => {
        const a = left!(y);
        if (!right) return a.shift;
        const b = right(y);
        const t = Math.max(0, Math.min(1, (x - a.x) / (b.x - a.x || 1)));
        return a.shift + t * (b.shift - a.shift);
      });
    }
  }

  const point = (panel: number, p: { x: number; y: number }): [number, number] => {
    const [x, y] = turned(panel, p.x, p.y);
    return [x + off[0][panel]!, y + off[1][panel]! + (shifts.get(panel)?.(p.x, p.y) ?? 0)];
  };
  const uv = new Float32Array(m.rest.length);
  for (let v = 0; v < m.panelOf.length; v++) {
    uv.set(point(m.panelOf[v]!, { x: m.rest[2 * v]!, y: m.rest[2 * v + 1]! }), 2 * v);
  }
  return { uv, point, grainRotation: turn };
}

// Interpolate between consecutive stitches in the flat draft.
function edgeShifts(m: DrapeMesh, pins: ReadonlyMap<number, number>) {
  const points = Array.from(pins, ([v, shift]) => ({ x: m.rest[2 * v]!, y: m.rest[2 * v + 1]!, shift }))
    .sort((a, b) => a.y - b.y);
  return (y: number) => {
    const i = points.findIndex(p => p.y >= y);
    if (i < 0) return points[points.length - 1]!;
    if (i === 0) return points[0]!;
    const a = points[i - 1]!, b = points[i]!;
    const t = (y - a.y) / (b.y - a.y);
    return { x: a.x + t * (b.x - a.x), shift: a.shift + t * (b.shift - a.shift) };
  };
}

// Fade the local adjustment at the pocket mouth into the surrounding cloth.
function pocketEase(m: DrapeMesh, pins: ReadonlyMap<number, number>) {
  const samples = Array.from(pins, ([v, shift]) => ({ x: m.rest[2 * v]!, y: m.rest[2 * v + 1]!, shift }));
  const radius = 4;
  return (x: number, y: number) => {
    let sum = 0, weight = 0, nearest = radius;
    for (const p of samples) {
      const d2 = (x - p.x) ** 2 + (y - p.y) ** 2;
      if (d2 >= radius ** 2) continue;
      if (d2 < 1e-12) return p.shift;
      const d = Math.sqrt(d2);
      nearest = Math.min(nearest, d);
      const w = (1 / d - 1 / radius) ** 2;
      sum += w * p.shift;
      weight += w;
    }
    const t = nearest / radius;
    return weight ? sum / weight * (1 - t * t * (3 - 2 * t)) : 0;
  };
}

/**
 * Which pieces show their inside where they are drawn as the draft lays them, 1 for those:
 * a draft lays the topside and the underside as seen from opposite faces of the cloth (it is
 * cut double, so each leg gets one of each), and the band as either.
 *
 * Sewn edge to edge, two pieces show the same face where their outlines run opposite ways
 * along the seam, as two faces of one surface do; so the seams say which pieces agree and
 * which are drawn from the other face. Which of the two is the outside is judged where the
 * pieces are put on the form, before they hang: the face pointing away from it, summed over
 * the pieces sewn together, so the body's pieces outvote a sleeve's under half, which faces
 * the body. A piece with a fold (a lapel, a collar's fall) is drawn as the draft lays it, as
 * its turned side points the other way.
 *
 * @param P x,y,z per vertex, inches, as dressed on the form
 */
export function insideOut(m: DrapeMesh, P: Float32Array, form: Form): Uint8Array {
  const n = m.panels.length;
  const facing = m.panels.map(() => 0);
  for (let f = 0; f < m.faces.length; f += 3) {
    const [a, b, c] = [3 * m.faces[f]!, 3 * m.faces[f + 1]!, 3 * m.faces[f + 2]!];
    const u = [P[b]! - P[a]!, P[b + 1]! - P[a + 1]!, P[b + 2]! - P[a + 2]!] as const;
    const w = [P[c]! - P[a]!, P[c + 1]! - P[a + 1]!, P[c + 2]! - P[a + 2]!] as const;
    const nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]] as const;
    const q = { x: (P[a]! + P[b]! + P[c]!) / 3, y: (P[a + 1]! + P[b + 1]! + P[c + 1]!) / 3, z: (P[a + 2]! + P[b + 2]! + P[c + 2]!) / 3 };
    const h = 0.05;
    const d = (dx: number, dy: number, dz: number): number => form.distance({ x: q.x + dx, y: q.y + dy, z: q.z + dz });
    const out = [d(h, 0, 0) - d(-h, 0, 0), d(0, h, 0) - d(0, -h, 0), d(0, 0, h) - d(0, 0, -h)] as const;
    const p = m.panelOf[m.faces[f]!]!;
    // Counter-clockwise in the rest layout and facing into the form is how the view draws the outside.
    facing[p] = facing[p]! + (nrm[0] * out[0] + nrm[1] * out[1] + nrm[2] * out[2]) / (Math.hypot(...out) || 1);
  }

  // Each boundary edge, the way the face it bounds runs along it.
  const forward = new Set<string>();
  for (let f = 0; f < m.faces.length; f += 3) {
    for (let k = 0; k < 3; k += 1) forward.add(`${m.faces[f + k]},${m.faces[f + ((k + 1) % 3)]}`);
  }
  const way = (u: number, v: number): number => (forward.has(`${u},${v}`) ? 1 : forward.has(`${v},${u}`) ? -1 : 0);
  // +1 where two pieces show the same face, −1 where opposite: the vote of the stitches whose
  // neighbours on both sides are an edge of the cloth.
  const links: { a: number; b: number; same: number }[] = [];
  for (const s of m.seams) {
    // Buttons join overlapping faces. Adjacent button sites can share a
    // triangle edge, but its direction says nothing about the cloth side.
    if (s.join === 'fastening') continue;
    const [a, b] = [m.panelOf[s.pairs[0]![0]]!, m.panelOf[s.pairs[0]![1]]!];
    if (a === b) continue;
    let vote = 0;
    for (let k = 1; k < s.pairs.length; k += 1) vote += -way(s.pairs[k - 1]![0], s.pairs[k]![0]) * way(s.pairs[k - 1]![1], s.pairs[k]![1]);
    // The shirt fall turns down over the outside of its separate stand.
    // The visible face changes at this seam, unlike a jacket's roll line.
    if (s.join === 'collarStand' && m.panels.includes('yoke')) vote = -vote;
    if (vote !== 0) links.push({ a, b, same: Math.sign(vote) });
  }
  // Each set of pieces sewn together, the side of each against the first; then the set turned
  // so its pieces, area for area, face away from the form.
  const side = m.panels.map(() => 0);
  const flip = new Uint8Array(n);
  for (let root = 0; root < n; root += 1) {
    if (side[root] !== 0) continue;
    side[root] = 1;
    const group = [root];
    for (let i = 0; i < group.length; i += 1) {
      const p = group[i]!;
      for (const l of links) {
        const q = l.a === p ? l.b : l.b === p ? l.a : -1;
        if (q < 0 || side[q] !== 0) continue;
        side[q] = side[p]! * l.same;
        group.push(q);
      }
    }
    const vote = group.reduce((sum, p) => sum + side[p]! * facing[p]!, 0);
    for (const p of group) flip[p] = side[p]! * vote > 0 ? 1 : 0;
  }
  const folded = new Set(Object.keys(m.folds));
  return Uint8Array.from(m.panelOf, (p) => (!folded.has(m.panels[p]!) && flip[p] === 1 ? 1 : 0));
}
