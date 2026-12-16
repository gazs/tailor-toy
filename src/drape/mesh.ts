/**
 * A sewing plan as a cloth mesh: each panel triangulated flat, the seams as stitches
 * between vertices, buttons as ties, pressed creases as runs of mesh edges.
 *
 * Inches and y up throughout, every panel in its own flat layout; `dress.ts` decides where
 * each starts in space and the solver works in metres.
 */

import type { Point } from '../geom/types';
import { distanceToPolygon, distanceToSegment, insidePolygon, triangulateInside } from '../geom/triangulate';
import type { SeamConstruction, SewingPlan, SewnJoin } from '../draft/sewingPlan';
import { unmirrored } from '../draft/sewingPlan';

/**
 * Mesh spacing, inches. The prototype's: fine enough that a trouser leg drapes round the
 * calf, coarse enough to run at a useful fraction of real time. Not a tailoring figure.
 */
export const MESH_SPACING = 0.75;

/** Keep every this-many seam pairs as a stitch: the plan samples every ¼in, so ¾in stitches. */
const KEEP = 3;

/** A `fine` piece's spacing, inches: the plan's own sampling. */
const FINE_SPACING = 0.25;

/** Two kept outline points closer than this share of the spacing are one too many. */
const MIN_OUTLINE_GAP = 0.4;

/** Interior points stand off the outline and off creases by this share of the spacing. */
const STAND_OFF = 0.45;

export interface MeshSeam {
  readonly construction?: SeamConstruction;
  readonly join: SewnJoin | 'ventTack';
  readonly a: string;
  readonly b: string;
  /** Vertex pairs, in seam order. */
  readonly pairs: readonly (readonly [number, number])[];
  readonly lengthA: number;
  readonly lengthB: number;
}

export interface DrapeMesh {
  /** Underlap corners as vertex ids, from the tack around to the hem. */
  readonly vents?: readonly { edge: number[]; underlap: number[] }[];
  /** Flat rest positions, x,y per vertex, inches, each panel in its own layout. */
  readonly rest: Float64Array;
  /** Vertex triples, counter-clockwise in the rest layout. */
  readonly faces: Uint32Array;
  /** Which panel each vertex belongs to, an index into `panels`. */
  readonly panelOf: Uint16Array;
  readonly panels: readonly string[];
  /** Every sewn seam and fastening, as vertex pairs: stitches, ties and the readout's lengths. */
  readonly seams: readonly MeshSeam[];
  /** The brace buttons' vertices, both sides. */
  readonly braces: readonly number[];
  /** Mesh edges that lie on a pressed crease, as vertex pairs. */
  readonly creaseEdges: readonly (readonly [number, number])[];
  /** Mesh edges on a fold: a lapel's crease, a collar's roll. */
  readonly foldEdges: readonly (readonly [number, number])[];
  /** Signed press per fold edge. Zero lets a physically turned lapel or collar choose its side. */
  readonly foldSides: Int8Array;
  /** Same pleats as the draft, in flat mesh coordinates (inches, y up). */
  readonly pleats: PleatFolds;
  /** Each fold as drawn, per panel, in the rest layout, not clipped to the panel. */
  readonly folds: Readonly<Record<string, readonly (readonly Point[])[]>>;
  /** Outline edges the triangulation failed to keep, per panel. Should be all zero. */
  readonly missing: Readonly<Record<string, number>>;
}

/**
 * Pressed creases, per panel label, as polylines in the plan's own coordinates (y down,
 * the plan's units). Clipped to the panel.
 */
export type Creases = Readonly<Record<string, readonly (readonly Point[])[]>>;

/** Each pleat carries its press direction through clipping and resampling. */
export interface PleatFold {
  readonly ridge: Point;
  readonly under: Point;
  readonly end: Point;
  readonly depth: number;
  readonly side: number;
}
export type PleatFolds = Readonly<Record<string, readonly PleatFold[]>>;

/**
 * `pleats`: each pleat's ridge and halfway return run up to waistband stitches.
 * `fine`: pieces too narrow for `spacing` (a collar stand, ⅝in), meshed
 * at the plan's own ¼in and stitched at every pair, both pieces of each seam they are in.
 */
export function buildMesh(plan: SewingPlan, creases: Creases = {}, outerSpacing: number | 'comparison' = MESH_SPACING, folds: Creases = {}, pleats: PleatFolds = {}, fine: readonly string[] = []): DrapeMesh {
  const isFine = (label: string): boolean => fine.includes(unmirrored(label));
  const scale = plan.units === 'cm' ? 1 / 2.54 : 1;
  // y up, inches.
  const flat = (p: Point): Point => ({ x: p.x * scale, y: -p.y * scale });

  const rest: number[] = [];
  const faces: number[] = [];
  const panelOf: number[] = [];
  const panels = plan.panels.map((p) => p.label);
  const missing: Record<string, number> = {};
  const creaseEdges: [number, number][] = [];
  const foldEdges: [number, number][] = [];
  const foldSides: number[] = [];
  const flatPleats: Record<string, PleatFold[]> = {};
  /** Per panel: outline index -> vertex id. */
  const vertexOf: Map<number, number>[] = [];
  /** Per panel: tie point key -> vertex id. */
  const tieVertex = new Map<string, number>();
  const tieKey = (label: string, p: Point): string => `${label}|${p.x.toFixed(6)},${p.y.toFixed(6)}`;

  // Which outline indices each panel must keep: the chosen stitches' ends.
  const chosen = plan.seams.map((s) => {
    const ks: number[] = [];
    // Multiple layers sew to the same band point. Taking every third
    // pair can drop a mouth entirely, leaving the pleat free to twist.
    const pleatedBand = s.join === 'waistband' && (pleats[s.b]?.length ?? 0) > 0;
    // Retain the lounge neckline samples on both lips. Every third
    // stitch would bridge the newly rounded shoulder junction.
    const neck = s.join === 'collar' && s.evenStitches;
    const keep = pleatedBand || neck || isFine(s.a) || isFine(s.b) ? 1 : KEEP;
    // Counted afresh from each balance mark, so a mark is always a stitch and the stitches
    // either side of it line up on both pieces as the marks do.
    const anchors = [0, ...(s.marks ?? []), s.pairs.length - 1];
    for (let j = 1; j < anchors.length; j += 1) {
      for (let k = anchors[j - 1]!; k < anchors[j]!; k += keep) ks.push(k);
    }
    ks.push(s.pairs.length - 1);
    return ks;
  });
  const pinned = plan.panels.map(() => new Set<number>());
  const onSeam = plan.panels.map(() => new Set<number>());
  plan.seams.forEach((s, si) => {
    const ia = panels.indexOf(s.a);
    const ib = panels.indexOf(s.b);
    for (const [a, b] of s.pairs) {
      onSeam[ia]!.add(a);
      onSeam[ib]!.add(b);
    }
    // Eased edges can have different sample counts. A skipped sample is
    // still on the seam. Keeping it as a free vertex would split one
    // lip between stitches and leave no edge for the pressed seam hinge.
    if (s.join === 'armhole' || s.evenStitches) {
      for (const side of [0, 1] as const) {
        const panel = side === 0 ? ia : ib;
        const count = plan.panels[panel]!.points.length;
        for (let j = 1; j < s.pairs.length; j++) {
          const from = s.pairs[j - 1]![side], to = s.pairs[j]![side];
          const ahead = (to - from + count) % count;
          const step = ahead < count / 2 ? 1 : -1;
          const span = Math.min(ahead, count - ahead);
          for (let k = 1; k < span; k++) onSeam[panel]!.add((from + k * step + count) % count);
        }
      }
    }
    for (const k of chosen[si]!) {
      const [a, b] = s.pairs[k]!;
      pinned[ia]!.add(a);
      pinned[ib]!.add(b);
    }
  });

  // Vent heads and triangulation must use the same stitch positions.
  const flatPanels = plan.panels.map(panel => panel.points.map(flat));
  plan.seams.forEach((s, si) => {
    if (!s.evenStitches) return;
    const anchors = [0, ...(s.marks ?? []), s.pairs.length - 1];
    for (let j = 1; j < anchors.length; j++) {
      const span = chosen[si]!.filter(k => k >= anchors[j - 1]! && k <= anchors[j]!);
      spreadEase(flatPanels[panels.indexOf(s.a)]!, span.map(k => s.pairs[k]![0]));
      spreadEase(flatPanels[panels.indexOf(s.b)]!, span.map(k => s.pairs[k]![1]));
    }
  });

  // Keep the free lapel corner between the notch and break even when
  // outline thinning skips it. Mirror panels have no drafted indices.
  for (const s of plan.seams) {
    if (!plan.sleevePitch || s.join !== 'collar' || unmirrored(s.b) !== 'forepart') continue;
    const pi = panels.indexOf(s.b);
    const pts = flatPanels[pi]!;
    const notch = pts[s.pairs.at(-1)![1]]!;
    for (let k = 1; k < pts.length - 1; k++) {
      const q = pts[k]!;
      if (onSeam[pi]!.has(k) || dist(q, notch) > 2) continue;
      const prev = pts[k - 1]!, next = pts[k + 1]!;
      const dot = (q.x - prev.x) * (next.x - q.x) + (q.y - prev.y) * (next.y - q.y);
      if (dot < 0.5 * dist(prev, q) * dist(next, q)) pinned[pi]!.add(k);
    }
  }

  // A body seam splits the scye, but is not a sleeve balance mark.
  // Walk the assembled body before placing the stitches on the sleeve.
  if (plan.sleevePitch) {
    for (const [panel, sleeve] of panels.entries()) {
      const name = unmirrored(sleeve);
      if (name !== 'undersleeve' && name !== 'topsleeve') continue;
      const cap = name === 'topsleeve';
      if (cap && plan.sleevePitch === 'B') {
        // Walk each half to its original shoulder match. Leave one stitch
        // plain either side of the shoulder. Build up ease from A and
        // level it out over the upper front. Share the back ease down to B.
        plan.seams.forEach((run, si) => {
          if (run.join !== 'armhole' || run.b !== sleeve) return;
          const front = unmirrored(run.a) === 'forepart';
          const body = flatPanels[panels.indexOf(run.a)]!;
          const pairs = chosen[si]!.map(k => run.pairs[k]!);
          if (pairs.length < 3) return;
          const walk = [0];
          for (let i = 1; i < pairs.length; i++) {
            walk.push(walk[i - 1]! + dist(body[pairs[i - 1]![0]]!, body[pairs[i]![0]]!));
          }
          const total = walk.at(-1)!;
          const start = front ? 0 : walk[1]!;
          const end = front ? walk.at(-2)! : total;
          spreadEase(flatPanels[panel]!, pairs.map(pair => pair[1]), length =>
            walk.map(x => {
              const t = Math.max(0, Math.min(1, (x - start) / (end - start)));
              // Integrate a linearly increasing rate from 0.4 to 1.6.
              // This puts 65% of the rear ease in the half nearest B.
              const rearShare = plan.easeTowardB ? t * (0.4 + 0.6 * t) : t;
              const share = front ? (plan.frontEase === 'toward-shoulder' ? t * t * t : frontCapEase(t)) : rearShare;
              return (x + (length - total) * share) / length;
            }));
        });
        continue;
      }
      const indices: number[] = [], lengths: number[] = [];
      let junction = 0, pitch = 0;
      for (const piece of cap ? ['forepart', 'back'] : ['back', 'forepart']) {
        const si = plan.seams.findIndex(s => s.join === 'armhole' && s.b === sleeve && unmirrored(s.a) === piece);
        const run = plan.seams[si];
        if (!run) throw Error('Missing sleeve run on ' + piece);
        const body = flatPanels[panels.indexOf(run.a)]!;
        let prev: Point | undefined;
        for (const k of chosen[si]!) {
          const [a, b] = run.pairs[k]!;
          if (prev || !indices.length) {
            indices.push(b);
            lengths.push(prev ? lengths.at(-1)! + dist(prev, body[a]!) : 0);
          } else if (b !== indices.at(-1)) {
            throw Error('Discontinuous armhole at ' + piece);
          }
          if (run.marks?.includes(k)) pitch = indices.length - 1;
          prev = body[a]!;
        }
        if (!junction) junction = lengths.at(-1)!;
      }
      if (cap) {
        if (!pitch) throw Error('Missing B on the dropped sleeve head');
        const B = lengths[pitch]!;
        // Diagram 24, Section A. Approximate P and S from the arrows
        // on the plate. Use four times as much fullness per inch between
        // the arrows as on the lightly eased ends. No fullness below B.
        const P = junction * 0.56, S = junction + (B - junction) * 0.55;
        const weight = (x: number) => 0.25 * x + 0.75 * Math.max(0, Math.min(x, S) - P);
        spreadEase(flatPanels[panel]!, indices, length => {
          const excess = length - lengths.at(-1)!;
          return lengths.map(x => (x + excess * weight(Math.min(x, B)) / weight(B)) / length);
        });
      } else {
        // Match the same fraction of each sewn run. E to A goes in
        // nearly plain. At B the shorter underarm takes up its length
        // difference over the whole seam, including the side junction.
        spreadEase(flatPanels[panel]!, indices, () => lengths.map(x => x / lengths.at(-1)!));
      }
    }
  }

  // Sew the diagonal head of each side underlap into the interior of
  // the back. The side seam already holds the first corner. Keep the
  // stitches off the free vertical edge and preserve the diagonal's
  // length. Lay the two side seams together at the last two stitches
  // before tracing the diagonal onto the back. The skirt flare makes
  // their directions different in the flat draft.
  const ventHeads = plan.seams.flatMap((s, si) => {
    if (s.join !== 'sideSeam') return [];
    const ia = panels.indexOf(s.a), ib = panels.indexOf(s.b);
    const back = plan.panels[ia]!, side = plan.panels[ib]!;
    if (!back.ventEdge || !side.underlap) return [];
    const [start, top] = side.underlap;
    const origin = flat(side.points[start]!);
    const tack = flat(back.points[back.ventEdge[0]]!);
    const [a, b] = s.pairs[chosen[si]!.at(-2)!]!;
    const direction = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x);
    const angle = direction(tack, flatPanels[ia]![a]!) - direction(origin, flatPanels[ib]![b]!);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const stitches: { point: Point; index: number; vertex: number }[] = [];
    for (let index = start + 1; index <= top; index++) {
      onSeam[ib]!.add(index);
      if (index !== top && (top - index) % 2 !== 0) continue;
      pinned[ib]!.add(index);
      const p = flat(side.points[index]!);
      const dx = p.x - origin.x, dy = p.y - origin.y;
      const point = { x: tack.x + cos * dx - sin * dy, y: tack.y + sin * dx + cos * dy };
      stitches.push({ point, index, vertex: -1 });
    }
    return [{ ia, ib, stitches }];
  });

  plan.panels.forEach((panel, pi) => {
    const pts = flatPanels[pi]!;
    for (const i of panel.ventEdge ?? []) pinned[pi]!.add(i);
    for (const i of panel.underlap ?? []) pinned[pi]!.add(i);
    // The comparison mesh preserves the stitch plan and roll sampling.
    // Keep detail on narrow pieces and where folded layers overlap.
    const comparison = outerSpacing === 'comparison';
    const coarse = panel.label.includes('collar') || pleats[panel.label]?.length ? 0.5
      : folds[panel.label]?.length ? 0.75 : 1;
    const pitch = comparison ? coarse : outerSpacing;
    const [spacing, keep] = isFine(panel.label) ? [Math.min(pitch, FINE_SPACING), 1] : [pitch, KEEP];
    const foldSpacing = comparison ? Math.min(spacing, 0.5) : spacing;
    const n = pts.length;
    // Where the outline comes back to a point it has visited, either a fish's two mouths
    // meet on an edge (CPG Diagram 1's waist), and are parted a hair along the outline so
    // the dart seam has two vertices to pull together; or a bridge runs out to a lens in
    // the middle of the piece and back (the waistcoat forepart), and its points stay
    // exactly together, one vertex each, the cloth continuous across it. A bridge's points
    // and the lens's tip are all kept, or a triangle would close the lens short.
    const bridge = new Set<number>();
    const outside = new Set<number>();
    for (const d of panel.darts) {
      if (d.apex !== undefined) pinned[pi]!.add(d.apex);
      if (d.omitTip) outside.add((d.from + d.to) / 2);
      for (let k = 1; d.from + k < d.to - k && dist(pts[d.from + k]!, pts[d.to - k]!) < 1e-4; k += 1) {
        bridge.add(d.from + k).add(d.to - k);
      }
      if (bridge.has(d.from + 1)) bridge.add(d.from).add(d.to);
    }
    // A fish can also be recorded as two consecutive dart legs. Where
    // they retrace the same line from the hem to the opening, keep that
    // run continuous just like a single dart's bridge. Separating those
    // coincident points independently can make the two edges cross.
    for (const first of panel.darts) {
      const second = panel.darts.find(d => d.from === first.to);
      if (!second || second.to <= first.from) continue;
      for (let k = 0; first.from + k < first.to && second.to - k > second.from; k++) {
        const a = first.from + k, b = second.to - k;
        if (dist(pts[a]!, pts[b]!) >= 1e-4) break;
        if (k > 0) bridge.add(first.from).add(second.to).add(a).add(b);
      }
    }
    const kept = new Set([...pinned[pi]!, ...bridge]);
    const held = (i: number): boolean => pinned[pi]!.has(i) || bridge.has(i);
    for (let i = 0; i < n; i += keep) if (!onSeam[pi]!.has(i) && !outside.has(i)) kept.add(i);
    // Thin: walk round, dropping any unpinned point too close to the one kept before it.
    const order: number[] = [];
    for (const i of [...kept].sort((a, b) => a - b)) {
      const last = order[order.length - 1];
      if (last !== undefined && !held(i) && dist(pts[i]!, pts[last]!) < MIN_OUTLINE_GAP * spacing) continue;
      order.push(i);
    }
    const first = order[0];
    const lastK = order[order.length - 1];
    if (first !== undefined && lastK !== undefined && first !== lastK && !held(lastK) && dist(pts[first]!, pts[lastK]!) < MIN_OUTLINE_GAP * spacing) order.pop();

    // An outline vertex lying on another stretch of the outline, a pocket's two lips meeting
    // at the mouth's inner end, gets a twin on that stretch, parted below like any pinch.
    const twins: [number, number][] = [];
    for (let a = 0; a < order.length; a += 1) {
      for (let s = 0; s < order.length; s += 1) {
        const t = (s + 1) % order.length;
        const [p, q, r] = [pts[order[a]!]!, pts[order[s]!]!, pts[order[t]!]!];
        if (dist(p, q) > 1e-4 && dist(p, r) > 1e-4 && distanceToSegment(p, q, r) < 1e-6) twins.push([s + 1, order[a]!]);
      }
    }
    // A twin has no plan index: a negative one, which no seam names.
    for (const [at, i] of twins.sort((x, y) => y[0] - x[0])) order.splice(at, 0, -1 - i);
    const outline = order.map((i) => ({ ...pts[i < 0 ? -1 - i : i]! }));
    for (let a = 0; a < outline.length; a += 1) {
      for (let b = a + 1; b < outline.length; b += 1) {
        if (dist(outline[a]!, outline[b]!) < 1e-4) {
          if (bridge.has(order[a]!) && bridge.has(order[b]!)) {
            outline[b] = outline[a]!;
            continue;
          }
          // Along the next edge; or, where that lies along `a`'s own edges (a pocket's two lips
          // meeting at the mouth's inner end), square off `b`'s edges, away from `a`'s.
          const len = outline.length;
          const [o, pa, na, pb, nb] = [outline[b]!, outline[(a + len - 1) % len]!, outline[(a + 1) % len]!, outline[(b + len - 1) % len]!, outline[(b + 1) % len]!];
          const d = dist(nb, o);
          const ahead = { x: o.x + (0.03 * (nb.x - o.x)) / d, y: o.y + (0.03 * (nb.y - o.y)) / d };
          if (Math.min(distanceToSegment(ahead, pa, o), distanceToSegment(ahead, o, na)) > 0.01) {
            outline[b] = ahead;
            continue;
          }
          const e = dist(nb, pb);
          const sign = (pb.y - nb.y) * (pa.x + na.x - 2 * o.x) + (nb.x - pb.x) * (pa.y + na.y - 2 * o.y) > 0 ? -1 : 1;
          outline[b] = { x: o.x + (sign * 0.03 * (pb.y - nb.y)) / e, y: o.y + (sign * 0.03 * (nb.x - pb.x)) / e };
        }
      }
    }

    // Interior: creases, ties, then a hex grid clear of all of them.
    const pressedLines = creases[panel.label] ?? [];
    const turned = (folds[panel.label] ?? []).map(line => line.map(flat));
    const lines = [...pressedLines.map(line => line.map(flat)), ...turned].map(line => clipInside(line, pts, foldSpacing));
    // The two halves of a collar roll must meet at a stitch. Clipping
    // alone leaves an uncreased strip bridging the stand and fall at CB.
    const supports: Point[] = [];
    const presses = new Map<number, { side: number; anchor: number }>();
    if (panel.label.includes('collar')) {
      const cb = plan.seams.find((s) => s.join === 'centreBackSeam' && (s.a === panel.label || s.b === panel.label));
      if (cb) {
        const indices = cb.pairs.map((pair) => pair[cb.a === panel.label ? 0 : 1]);
        const stitches = indices.slice(1, -1).map((i) => order.indexOf(i)).filter((i) => i >= 0);
        turned.forEach((line, i) => {
          const li = pressedLines.length + i;
          if (!stitches.length || !lines[li]!.length) return;
          for (const end of [line[0]!, line.at(-1)!]) {
            if (!indices.some((k, j) => j && distanceToSegment(end, pts[indices[j - 1]!]!, pts[k]!) < 0.03)) continue;
            const anchor = stitches.reduce((a, b) => dist(outline[a]!, end) < dist(outline[b]!, end) ? a : b);
            outline[anchor] = end;
            // Sample from the seam so the first hinge is short enough
            // to survive triangulation, whichever way the roll was drawn.
            if (dist(line[0]!, end) > 0) lines[li] = clipInside([...line].reverse(), pts, spacing);
            presses.set(li, { side: 0, anchor });
            break;
          }
        });
      }
    }
    for (const q of pleats[panel.label] ?? []) {
      const ridge = flat(q.ridge), under = flat(q.under), end = flat(q.end);
      const depth = q.depth * scale;
      (flatPleats[panel.label] ??= []).push({ ridge, under, end, depth, side: q.side });
      const mid = { x: (ridge.x + under.x) / 2, y: (ridge.y + under.y) / 2 };
      const dy = Math.sign(end.y - ridge.y) * depth;
      const dx = dy * (end.x - ridge.x) / (end.y - ridge.y);
      // Use the actual outline stitch at the top, never a coincident
      // interior vertex. An odd number of stitches can straddle the turn.
      const press = (from: Point, to: Point, side: number) => {
        const anchor = outline.reduce((best, v, i) => dist(v, from) < dist(outline[best]!, from) ? i : best, 0);
        presses.set(lines.length, { side, anchor });
        // Keep matching rows across the narrow return rising from a cuff.
        // A staggered first row can twist across the two opposing hinges.
        if (dy > 0) {
          const rows = Math.ceil(dy / Math.min(foldSpacing, 0.4));
          lines.push(Array.from({length: rows}, (_, i) => ({
            x: from.x + dx * (i+1) / rows, y: from.y + dy * (i+1) / rows,
          })));
        } else lines.push(clipInside([from, to], pts, foldSpacing));
      };
      // Continue the same rows on the underside to avoid skew triangles
      // that can buckle as the three layers are pressed together.
      if (dy > 0) {
        const rows = Math.ceil(dy / Math.min(foldSpacing, 0.4));
        for (let i = 1; i <= rows; i++) supports.push({x: under.x + dx*i/rows, y: under.y + dy*i/rows});
      }
      press(ridge, end, q.side);
      press(mid, { x: mid.x + dx, y: mid.y + dy }, -q.side);
    }
    const ties = plan.ties.flatMap((t) =>
      t.at.flatMap(([a, b]) => [...(t.a === panel.label ? [a] : []), ...(t.b === panel.label ? [b] : [])]),
    );
    const anchors = ventHeads.flatMap(head => head.ia === pi ? head.stitches : []);
    const fixed: Point[] = [...lines.flat(), ...ties.map(flat), ...anchors.map(a => a.point), ...supports];
    // Starting at minX on both sides gives a different grid phase on
    // the two shoulders. Reflect the grid, keeping each panel's own cuts.
    const reflect = ({ x, y }: Point): Point => ({ x: -x, y });
    const sample = (h: number) => plan.mirrorGrid && panel.label.endsWith(' mirrored')
      ? hexGrid(pts.map(reflect), h).map(reflect) : hexGrid(pts, h);
    const grid = sample(spacing).filter(
      (g) =>
        distanceToPolygon(outline, g) > STAND_OFF * spacing &&
        fixed.every((f) => dist(f, g) > STAND_OFF * spacing) &&
        lines.every((line) => line.every((q, k) => k === 0 || distanceToSegment(g, line[k - 1]!, q) > STAND_OFF * spacing)),
    );
    // A coarse triangle can cut through the shoulder even when all
    // three vertices clear the figure. Fill along the armhole locally.
    if (comparison && spacing > 0.5) {
      const armhole = plan.seams.flatMap((s) => s.join === 'armhole' && (s.a === panel.label || s.b === panel.label)
        ? s.pairs.map((pair) => pts[pair[s.a === panel.label ? 0 : 1]]!) : []);
      if (armhole.length) {
        const extra = sample(0.5).filter((g) =>
          armhole.some((p) => dist(p, g) < 1.25) && distanceToPolygon(outline, g) > 0.22 &&
          fixed.every((p) => dist(p, g) > 0.45) && grid.every((p) => dist(p, g) > 0.4));
        grid.push(...extra);
      }
    }
    const interior = [...fixed, ...grid];
    const { vertices, vertexOf: outlineVertex, triangles, missingOutlineEdges } = triangulateInside(outline, interior);
    missing[panel.label] = missingOutlineEdges;

    const base = rest.length / 2;
    for (const p of vertices) {
      rest.push(p.x, p.y);
      panelOf.push(pi);
    }
    for (const [a, b, c] of triangles) faces.push(base + a, base + b, base + c);
    vertexOf.push(new Map(order.map((i, k) => [i, base + outlineVertex[k]!])));
    let at = base + vertices.length - interior.length;
    for (const [li, line] of lines.entries()) {
      const press = presses.get(li);
      if (press && line.length > 0) {
        foldEdges.push([base + outlineVertex[press.anchor]!, at]);
        foldSides.push(press.side);
      }
      for (let k = 0; k < line.length; k += 1) {
        if (k > 0) {
          if (li < pressedLines.length) creaseEdges.push([at - 1, at]);
          else {
            foldEdges.push([at - 1, at]);
            foldSides.push(press?.side ?? 0);
          }
        }
        at += 1;
      }
    }
    for (const t of ties) tieVertex.set(tieKey(panel.label, t), at++);
    for (const anchor of anchors) anchor.vertex = at++;
  });

  const seams: MeshSeam[] = plan.seams.map((s, si) => {
    const ia = panels.indexOf(s.a);
    const ib = panels.indexOf(s.b);
    const pairs = chosen[si]!
      .map((k) => s.pairs[k]!)
      .map(([a, b]) => [vertexOf[ia]!.get(a)!, vertexOf[ib]!.get(b)!] as const)
      .filter(([a, b]) => a !== b);
    return { ...(s.construction && { construction: s.construction }), join: s.join, a: s.a, b: s.b, pairs, lengthA: s.lengthA * scale, lengthB: s.lengthB * scale };
  });
  for (const { ia, ib, stitches } of ventHeads) {
    const pairs = stitches.map(({ vertex, index }) => [vertex, vertexOf[ib]!.get(index)!] as const);
    const length = dist(stitches[0]!.point, stitches.at(-1)!.point);
    seams.push({ join: 'ventTack', a: panels[ia]!, b: panels[ib]!, pairs, lengthA: length, lengthB: length });
  }
  const braces: number[] = [];
  for (const t of plan.ties) {
    const pairs = t.at.map(([a, b]) => [tieVertex.get(tieKey(t.a, a))!, tieVertex.get(tieKey(t.b, b))!] as const);
    if (t.join === 'braces') {
      braces.push(...pairs.flat());
      continue;
    }
    seams.push({
      join: t.join,
      a: t.a,
      b: t.b,
      pairs,
      lengthA: 0,
      lengthB: 0,
    });
  }

  return {
    ...(plan.panels.some(p => p.underlap) && {
      vents: plan.seams.flatMap(s => {
        const ia = panels.indexOf(s.a), ib = panels.indexOf(s.b);
        const span = plan.panels[ia]!.ventEdge, lap = plan.panels[ib]!.underlap;
        if (!span || !lap || s.pairs.at(-1)![0] !== span[0]) return [];
        const edge: number[] = [];
        const step = Math.sign(span[1] - span[0]);
        for (let i = span[0]; i !== span[1] + step; i += step) {
          const v = vertexOf[ia]!.get(i);
          if (v !== undefined) edge.push(v);
        }
        return [{ edge, underlap: lap.map(i => vertexOf[ib]!.get(i)!) }];
      }),
    }),
    rest: Float64Array.from(rest),
    faces: Uint32Array.from(faces),
    panelOf: Uint16Array.from(panelOf),
    panels,
    seams,
    braces,
    creaseEdges,
    foldEdges,
    foldSides: Int8Array.from(foldSides),
    pleats: flatPleats,
    folds: Object.fromEntries(Object.entries(folds).map(([label, ls]) => [label, ls.map((l) => l.map(flat))])),
    missing,
  };
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function hexGrid(poly: readonly Point[], h: number): Point[] {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of poly) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const out: Point[] = [];
  const dy = (h * Math.sqrt(3)) / 2;
  let row = 0;
  for (let y = minY; y <= maxY + h; y += dy, row += 1) {
    for (let x = minX + (row % 2 ? h / 2 : 0); x <= maxX + h; x += h) {
      const p = { x, y };
      if (insidePolygon(poly, p)) out.push(p);
    }
  }
  return out;
}

/**
 * A crease polyline resampled a little closer than `h`, keeping only the stretch inside
 * the panel and standing off the outline, so its end vertices are interior.
 *
 * Closer, so that every crease edge is a Delaunay edge: at 0.7h–0.83h apart, the circle on
 * an edge has radius under 0.42h, and no grid point stands nearer the line than
 * `STAND_OFF`·h = 0.45h.
 */
function clipInside(line: readonly Point[], poly: readonly Point[], h: number): Point[] {
  const out: Point[] = [];
  for (let k = 1; k < line.length; k += 1) {
    const a = line[k - 1]!;
    const b = line[k]!;
    const steps = Math.max(1, Math.ceil(dist(a, b) / (h / 8)));
    for (let s = k === 1 ? 0 : 1; s <= steps; s += 1) {
      const p = { x: a.x + ((b.x - a.x) * s) / steps, y: a.y + ((b.y - a.y) * s) / steps };
      if (!insidePolygon(poly, p) || distanceToPolygon(poly, p) < STAND_OFF * h) continue;
      const last = out[out.length - 1];
      if (last === undefined || dist(last, p) >= 0.7 * h) out.push(p);
    }
  }
  return out;
}

/** Remove the collar, sleeves or both before dressing. Preserve
 * the sewn neckline and armholes on both halves. Only for the unvented lounge fitting sample. */
export function loungeFittingStage(mesh: DrapeMesh, stage: 'without-collar' | 'without-sleeves' | 'bodice'): DrapeMesh {
  const omit = stage === 'without-collar' ? [] : ['topsleeve', 'undersleeve'];
  if (stage !== 'without-sleeves') omit.push('collar');
  const keep = (label: string) => !omit.includes(unmirrored(label));
  const cut = cropMesh(mesh, Infinity, omit);
  const panels = mesh.panels.filter(keep);
  const panelIndex = mesh.panels.map(label => panels.indexOf(label));
  const retained = <T>(entries: Readonly<Record<string, T>>) =>
    Object.fromEntries(Object.entries(entries).filter(([label]) => keep(label)));
  return {
    ...cut,
    panels,
    panelOf: Uint16Array.from(cut.panelOf, i => panelIndex[i]!),
    folds: retained(cut.folds),
    pleats: retained(cut.pleats),
    missing: retained(cut.missing),
  };
}

/**
 * The mesh above a level: every face reaching below `y` (rest, inches) dropped, and the
 * vertices left in no face; seams keep the pairs whose two ends remain, their lengths the
 * rest length of what remains. The cut follows the triangles, so the new edge is ragged to
 * the mesh spacing.
 */
export function cropMesh(mesh: DrapeMesh, y: number, panels?: readonly string[]): DrapeMesh {
  const n = mesh.panelOf.length;
  const restY = (v: number): number => mesh.rest[2 * v + 1]!;
  const used = new Uint8Array(n);
  const faces: number[] = [];
  for (let f = 0; f < mesh.faces.length; f += 3) {
    const tri = [mesh.faces[f]!, mesh.faces[f + 1]!, mesh.faces[f + 2]!];
    const label = mesh.panels[mesh.panelOf[tri[0]!]!]!;
    if ((!panels || panels.includes(unmirrored(label))) && tri.some((v) => restY(v) < y)) continue;
    faces.push(...tri);
    for (const v of tri) used[v] = 1;
  }
  const index = new Int32Array(n).fill(-1);
  const rest: number[] = [];
  const panelOf: number[] = [];
  for (let v = 0; v < n; v += 1) {
    if (!used[v]) continue;
    index[v] = panelOf.length;
    rest.push(mesh.rest[2 * v]!, restY(v));
    panelOf.push(mesh.panelOf[v]!);
  }
  const length = (vs: readonly number[]): number =>
    vs.slice(1).reduce((s, v, i) => s + Math.hypot(mesh.rest[2 * v]! - mesh.rest[2 * vs[i]!]!, restY(v) - restY(vs[i]!)), 0);
  const seams: MeshSeam[] = [];
  for (const s of mesh.seams) {
    const kept = s.pairs.filter(([a, b]) => used[a] && used[b]);
    if (kept.length < (s.join === 'fastening' ? 1 : 2)) continue;
    const pairs = kept.map(([a, b]) => [index[a]!, index[b]!] as const);
    seams.push(s.join === 'fastening' ? { ...s, pairs } : { ...s, pairs, lengthA: length(kept.map(([a]) => a)), lengthB: length(kept.map(([, b]) => b)) });
  }
  return {
    rest: Float64Array.from(rest),
    faces: Uint32Array.from(faces, (v) => index[v]!),
    panelOf: Uint16Array.from(panelOf),
    panels: mesh.panels,
    seams,
    braces: mesh.braces.filter((v) => used[v]).map((v) => index[v]!),
    creaseEdges: mesh.creaseEdges.filter(([a, b]) => used[a] && used[b]).map(([a, b]) => [index[a]!, index[b]!] as const),
    foldEdges: mesh.foldEdges.filter(([a, b]) => used[a] && used[b]).map(([a, b]) => [index[a]!, index[b]!] as const),
    foldSides: mesh.foldSides.filter((_, i) => mesh.foldEdges[i]!.every((v) => used[v])),
    folds: mesh.folds,
    pleats: mesh.pleats,
    missing: mesh.missing,
  };
}

/**
 * Nearest ¼in samples can put a whole ¼in of fullness into a single stitch.
 * Walk the original outline on each lip independently, placing just the interior
 * stitches at the supplied fractions, evenly spaced by default. Keep the cut and both anchors fixed.
 */
function spreadEase(points: Point[], indices: number[], spacing?: (length: number) => readonly number[]): void {
  if (indices.length < 3) return;
  const start = indices[0]!, end = indices.at(-1)!;
  const n = points.length;
  const step = (indices[1]! - start + n) % n < n / 2 ? 1 : -1;
  const path = [points[start]!];
  const lengths = [0];
  for (let i = start; i !== end;) {
    i = (i + step + n) % n;
    lengths.push(lengths.at(-1)! + dist(path.at(-1)!, points[i]!));
    path.push(points[i]!);
  }
  const fractions = spacing?.(lengths.at(-1)!);
  let k = 1;
  for (let j = 1; j < indices.length - 1; j++) {
    const target = fractions ? lengths.at(-1)! * fractions[j]! : lengths.at(-1)! * j / (indices.length - 1);
    while (lengths[k]! < target) k++;
    const a = path[k - 1]!, b = path[k]!;
    const f = (target - lengths[k - 1]!) / (lengths[k]! - lengths[k - 1]!);
    points[indices[j]!] = { x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y) };
  }
}

/** Fraction of the front fullness sewn by fraction t of the eased run.
 * Integrate a smoothstep rate over its first three quarters, then hold
 * the rate constant. Normalising the area keeps the shoulder match fixed. */
function frontCapEase(t: number): number {
  const rise = 0.75;
  const u = Math.min(t / rise, 1);
  return (rise * u * u * u * (1 - u * 0.5) + Math.max(t - rise, 0)) / (1 - rise * 0.5);
}
