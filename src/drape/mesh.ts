/**
 * A sewing plan as a cloth mesh: each panel triangulated flat, the seams as stitches
 * between vertices, buttons as ties, pressed creases as runs of mesh edges.
 *
 * Inches and y up throughout, every panel in its own flat layout; `dress.ts` decides where
 * each starts in space and the solver works in metres.
 */

import { buttonFly } from './buttonFly';
import { backSection } from './backPleat';
import { ROLL_END, ROW_COUNT, ROW_PITCH } from './lapelRoll';
import { crownRuns, isCoatFront } from './coatSleeves';
import type { Point } from '../geom/types';
import { add, dot, lerp, normalize, scale, sub } from '../geom/vec';
import { distanceToPolygon, distanceToSegment, insidePolygon, triangulateInside } from '../geom/triangulate';
import type { SeamConstruction, SewingPlan, SewnJoin } from '../draft/sewingPlan';
import { isCollarCentre, unmirrored } from '../draft/sewingPlan';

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
  /** Unsewn front edges, waist to tack, retained for wrapping and facing. */
  readonly flyOpening?: MeshSeam['pairs'];
  /** Body edges at a shoulder formerly joined by a continuous sleeve crown. */
  readonly openScyes?: readonly (readonly number[])[];
  /** A continuous topcollar and facing over the sewn gorge. */
  readonly shawlFacing?: boolean;
  readonly backPleat?: SewingPlan['backPleat'];
  /** Centre line of an open forepart, for placement without fastening the fronts. */
  readonly openFrontX?: number;
  /** Visible fall below the knee in inches, with the bottom turned back to a garter. */
  readonly fallBelowKnee?: number;
  /** Additional clearance at the raised underside fork, in inches. */
  readonly underForkEase?: number;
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

/** Seams that take their ease evenly between balance marks. The armhole and collar place their own. */
const LONG_SEAM = /^(sideSeam|waistSeam|shoulderSeam|centreBackSeam|forearmSeam|hindarmSeam|inseam)$/;

/**
 * `pleats`: each pleat's ridge and halfway return run up to waistband stitches.
 * `fine`: pieces too narrow for `spacing` (a collar stand, ⅝in), meshed
 * at the plan's own ¼in and stitched at every pair, both pieces of each seam they are in.
 */
export function buildMesh(plan: SewingPlan, creases: Creases = {}, outerSpacing: number | 'comparison' = MESH_SPACING, folds: Creases = {}, pleats: PleatFolds = {}, fine: readonly string[] = [],
  crownShare?: (distance: number, shoulder: number, total: number) => number,
  underShift?: (distance: number, side: number, total: number) => number): DrapeMesh {
  const isFine = (label: string): boolean => fine.includes(unmirrored(label));
  const scale = plan.units === 'cm' ? 1 / 2.54 : 1;
  // y up, inches.
  // JSON encodes both signs of zero as 0. Keep mirrored fold endpoints
  // on the axes identical in live meshes and the static catalogue.
  const flat = (p: Point): Point => ({ x: p.x * scale + 0, y: -p.y * scale + 0 });

  const rest: number[] = [];
  const faces: number[] = [];
  const panelOf: number[] = [];
  const panels = plan.panels.map((p) => p.label);
  const missing: Record<string, number> = {};
  const creaseEdges: [number, number][] = [];
  const foldEdges: [number, number][] = [];
  const foldSides: number[] = [];
  const waistTacks: MeshSeam[] = [];
  const lips: { label: string; vertices: number[] }[] = [];
  const flatPleats: Record<string, PleatFold[]> = {};
  /** Per panel: outline index -> vertex id. */
  const vertexOf: Map<number, number>[] = [];
  /** Per panel: tie point key -> vertex id. */
  const tieVertex = new Map<string, number>();
  const tieKey = (label: string, p: Point): string => `${label}|${p.x.toFixed(6)},${p.y.toFixed(6)}`;

  // Which outline indices each panel must keep: the chosen stitches' ends.
  const fineCap = plan.sleevePitch !== 'E' && (plan.frontEase === 'fine-shoulder' || plan.frontEase === 'fine-taper');
  const chosen = plan.seams.map((s) => {
    const ks: number[] = [];
    // Multiple layers sew to the same band point. Taking every third
    // pair can drop a mouth entirely, leaving the pleat free to twist.
    const pleatedBand = s.join === 'waistband' && (pleats[s.b]?.length ?? 0) > 0;
    // Retain the lounge neckline samples on both lips. Every third
    // stitch would bridge the newly rounded shoulder junction.
    const neck = s.join === 'collar' && s.evenStitches;
    const lower = !!underShift && s.join === 'armhole' && unmirrored(s.b) === 'undersleeve';
    const crown = fineCap && s.join === 'armhole' && unmirrored(s.b) === 'topsleeve';
    const keep = s.join === 'garter' || (plan.fallBelowKnee && s.join === 'fastening') || crown || lower || pleatedBand || neck || isFine(s.a) || isFine(s.b) ? 1 : KEEP;
    // Counted afresh from each balance mark, so a mark is always a stitch and the stitches
    // either side of it line up on both pieces as the marks do.
    const anchors = [0, ...(s.marks ?? []), s.pairs.length - 1];
    for (let j = 1; j < anchors.length; j += 1) {
      for (let k = anchors[j - 1]!; k < anchors[j]!; k += keep) ks.push(k);
    }
    ks.push(s.pairs.length - 1);
    // The CPG underarm can map two samples onto a single sleeve point.
    // Keep a single stitch there to avoid pinching the scye into a tuck.
    if (lower) return ks.filter((k,i) => !i || s.pairs[k]![1] !== s.pairs[ks[i-1]!]![1]);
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
    const foldedBand = s.join === 'waistband' && (pleats[s.b]?.length ?? 0) > 0;
    if (!foldedBand && s.join !== 'dart' && s.join !== 'fastening') {
      for (const side of [0, 1] as const) {
        const panel = side === 0 ? ia : ib;
        const count = plan.panels[panel]!.points.length;
        for (let j = 1; j < s.pairs.length; j++) {
          const from = s.pairs[j - 1]![side], to = s.pairs[j]![side];
          const ahead = (to - from + count) % count;
          const step = ahead < count / 2 ? 1 : -1;
          const span = Math.min(ahead, count - ahead);
          // At the waist only fill single skipped samples. Longer jumps
          // can cross a sewn dart whose outline must remain independent.
          if (s.join === 'waistband' && span > 2) continue;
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
    if (!s.evenStitches && !LONG_SEAM.test(s.join)) return;
    // A dart cut into the edge is sewn up before the seam. Stop at its mouth on either side.
    const mouths = ([s.a, s.b] as const).flatMap((label, side) =>
      (plan.panels[panels.indexOf(label)]!.darts ?? []).flatMap(({ from, to }) => {
        const inside = (k: number) => s.pairs[k]![side]! > Math.min(from, to);
        const i = chosen[si]!.findIndex((k, i, ks) => i > 0 && inside(k) !== inside(ks[i - 1]!));
        return i < 0 ? [] : [[chosen[si]![i - 1]!, chosen[si]![i]!] as const];
      }));
    const anchors = [...new Set([0, ...(s.marks ?? []), ...mouths.flat(), s.pairs.length - 1])].sort((a, b) => a - b);
    for (let j = 1; j < anchors.length; j++) {
      const span = chosen[si]!.filter(k => k >= anchors[j - 1]! && k <= anchors[j]!);
      const a = flatPanels[panels.indexOf(s.a)]!, b = flatPanels[panels.indexOf(s.b)]!;
      const left = span.map(k => s.pairs[k]![0]), right = span.map(k => s.pairs[k]![1]);
      if (plan.easeBackShoulder && s.join === 'shoulderSeam' && unmirrored(s.a) === 'back') {
        spreadEase(b, right);
        spreadEase(a, left, shoulderSpacing(b, right));
      } else {
        spreadEase(a, left);
        spreadEase(b, right);
      }
    }
  });

  // Transfer after spreading ease, when each stitch has its final position.
  const drawn = Object.fromEntries(Object.entries(folds).map(([label, ls]) => [label, ls.map(l => l.map(flat))]));
  const fittedFolds = plan.peakedLapel ? fittedPeakRoll(plan, flatPanels, drawn) : drawn;

  // From the last gorge stitch the front runs backwards to the lapel
  // tip and the collar runs forwards to its point. Keep sharp turns on
  // those free edges even between samples. Long peaks extend over 3 in.
  function keepPoint(label: string, start: number, step: number) {
    const pi = panels.indexOf(label);
    const pts = flatPanels[pi]!;
    let length = 0;
    for (let i = start; ; ) {
      const k = (i + step + pts.length) % pts.length;
      if (onSeam[pi]!.has(k)) return;
      const prev = pts[i]!, q = pts[k]!, next = pts[(k + step + pts.length) % pts.length]!;
      length += dist(prev, q);
      if (length > 5) return;
      const dot = (q.x - prev.x) * (next.x - q.x) + (q.y - prev.y) * (next.y - q.y);
      // Vincent's obtuse lapel turns just under 60 degrees.
      if (dot < (isCoatFront(label) ? 0.6 : 0.5) * dist(prev, q) * dist(next, q)) {
        pinned[pi]!.add(k);
        // On a stepped gorge the first corner may be the notch.
        // Continue along the free edge to retain the lapel tip too.
        if (!isCoatFront(label)) return;
      }
      i = k;
    }
  }
  for (const s of plan.seams) {
    // Müller sews the gorge separately, starting at the notch.
    if (s.join !== 'gorge' && s.join !== 'collar') continue;
    if (!isCoatFront(s.b)) continue;
    const [collar, front] = s.pairs[s.join === 'gorge' ? 0 : s.pairs.length - 1]!;
    keepPoint(s.b, front, -1);
    if (unmirrored(s.a) !== 'collar stand') keepPoint(s.a, collar, 1);
  }

  // A body seam splits the scye, but is not a sleeve balance mark.
  // Walk the assembled body before placing the stitches on the sleeve.
  if (plan.sleevePitch || fineCap || plan.walkUndersleeve || underShift) {
    const upper = new Set(crownRuns(plan.seams));
    for (const [panel, sleeve] of panels.entries()) {
      const name = unmirrored(sleeve);
      if (name !== 'undersleeve' && name !== 'topsleeve') continue;
      const cap = name === 'topsleeve';
      if (cap && !plan.sleevePitch && !fineCap) continue;
      if (cap && !crownShare && plan.sleevePitch !== 'E') {
        // Walk each upper run between its original matches. Apply the
        // profile to its own excess, leaving lower runs below the pitches
        // to the sewing plan (including Müller's side panel).
        plan.seams.forEach((run, si) => {
          if (run.b !== sleeve || !upper.has(run)) return;
          const front = isCoatFront(run.a);
          const body = flatPanels[panels.indexOf(run.a)]!;
          const pairs = chosen[si]!.map(k => run.pairs[k]!);
          if (pairs.length < 3) return;
          const walk = [0];
          for (let i = 1; i < pairs.length; i++) {
            walk.push(walk[i - 1]! + dist(body[pairs[i - 1]![0]]!, body[pairs[i]![0]]!));
          }
          const total = walk.at(-1)!;
          // Preserve the plain intervals of the coarser control in the
          // refined control. The taper trial eases right up to the match.
          const taper = plan.frontEase === 'fine-taper';
          const stride = fineCap ? KEEP : 1;
          const last = Math.floor((walk.length - 2) / stride) * stride;
          const start = front || taper ? 0 : walk[stride]!;
          const end = front && !taper ? walk[last]! : total;
          spreadEase(flatPanels[panel]!, pairs.map(pair => pair[1]), length =>
            walk.map(x => {
              const t = Math.max(0, Math.min(1, (x - start) / (end - start)));
              // Integrate a linearly increasing rate from 0.4 to 1.6.
              // This puts 65% of the rear ease in the half nearest B.
              const rearShare = plan.easeTowardB ? t * (0.4 + 0.6 * t) : t;
              // Build continuously to the shoulder on the front, with
              // a lighter start at A. The rear rate falls from 1.5 to
              // 0.5 times its mean. Each integral ends at one.
              const share = taper ? (front ? t*t*(0.3 + 0.7*t) : t*(1.5 - 0.5*t))
                : front ? (plan.frontEase ? t * t * t : frontCapEase(t)) : rearShare;
              return (x + (length - total) * share) / length;
            }));
        });
        continue;
      }
      if (!plan.sleevePitch && !plan.walkUndersleeve && !(cap ? crownShare : underShift)) continue;
      const indices: number[] = [], lengths: number[] = [];
      let junction = 0, pitch = 0;
      const pieces = cap ? ['forepart', 'back'] : underShift ? ['sidebody', 'forepart'] : ['back', 'forepart'];
      for (const piece of pieces) {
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
        if (piece === (cap ? 'forepart' : underShift ? 'sidebody' : 'back')) junction = lengths.at(-1)!;
      }
      if (cap && crownShare) {
        // Only the pitches anchor the sleeve. The shared shoulder stitch
        // is sampled once, at its new material coordinate along the cap.
        const total = lengths.at(-1)!;
        spreadEase(flatPanels[panel]!, indices, length =>
          lengths.map(x => (x + (length-total)*crownShare(x, junction, total)) / length));
      } else if (!cap && underShift) {
        // BP to FP. Walk the two continuous edges instead of inheriting
        // uneven rounding from the original nearest-sample pairings.
        const total = lengths.at(-1)!;
        spreadEase(flatPanels[panel]!, indices, length =>
          lengths.map(x => x/total + underShift(x, junction, total)/length));
      } else if (cap) {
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
    const ia = panels.indexOf(s.a), ib = panels.indexOf(s.b);
    const back = plan.panels[ia]!, side = plan.panels[ib]!;
    if (s.join === 'centreBackSeam' && back.ventHook && back.ventEdge && side.underlap) {
      // Tack the square head to the opposite tail. Both pieces already
      // share the centre stitch, and the long overlap is left loose.
      const start = back.ventEdge[0], [corner, foot] = back.ventHook;
      const step = Math.sign(corner - start);
      const origin = flat(back.points[start]!);
      const opposite = flat(side.points[side.underlap[0]]!);
      const stitches = [];
      pinned[ia]!.add(foot);
      for (let index = corner; index !== start; index -= step) {
        if ((corner - index) % 2) continue;
        pinned[ia]!.add(index);
        onSeam[ia]!.add(index);
        const p = flat(back.points[index]!);
        const point = { x: opposite.x + p.x - origin.x, y: opposite.y + p.y - origin.y };
        stitches.push({ index, point, vertex: -1 });
      }
      return [{ ia: ib, ib: ia, stitches, hook: true }];
    }
    if (s.join !== 'sideSeam') return [];
    if (!back.ventEdge || !side.underlap) return [];
    const [start, top] = side.underlap;
    const origin = flat(side.points[start]!);
    const tack = flat(back.points[back.ventEdge[0]]!);
    const [a, b] = s.pairs[chosen[si]!.at(-2)!]!;
    const direction = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x);
    const angle = direction(tack, flatPanels[ia]![a]!) - direction(origin, flatPanels[ib]![b]!);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const stitches: { point: Point; index: number; vertex: number }[] = [];
    // A two-piece jacket walks the forepart from hem to tack.
    const step = Math.sign(top - start);
    for (let index = start + step; index !== top + step; index += step) {
      onSeam[ib]!.add(index);
      if (index !== top && (top - index) % 2 !== 0) continue;
      pinned[ib]!.add(index);
      const p = flat(side.points[index]!);
      const dx = p.x - origin.x, dy = p.y - origin.y;
      const point = { x: tack.x + cos * dx - sin * dy, y: tack.y + sin * dx + cos * dy };
      stitches.push({ point, index, vertex: -1 });
    }
    return [{ ia, ib, stitches, hook: false }];
  });

  const sampled = plan.seams.map((s, si) => chosen[si]!.map(k => s.pairs[k]!));
  plan.panels.forEach((panel, pi) => {
    const pts = flatPanels[pi]!;
    if (unmirrored(panel.label) === 'garter') pts.forEach((_, i) => pinned[pi]!.add(i));
    for (const i of [...panel.ventEdge ?? [], ...panel.ventEdgeMirrored ?? []]) pinned[pi]!.add(i);
    for (const i of panel.underlap ?? []) pinned[pi]!.add(i);
    // The comparison mesh preserves the stitch plan and roll sampling.
    // Keep detail on narrow pieces and where folded layers overlap.
    const comparison = outerSpacing === 'comparison';
    const coarse = panel.label.includes('collar') || pleats[panel.label]?.length ||
      plan.backPleat && unmirrored(panel.label) === 'back' ? 0.5
      : folds[panel.label]?.length ? 0.75 : 1;
    // Keep the finer crown sampling local. The rest of the jacket,
    // especially the folded collar, keeps the selected mesh spacing.
    const pitch = comparison ? coarse : fineCap && unmirrored(panel.label) === 'topsleeve'
      ? Math.min(outerSpacing, 0.375) : outerSpacing;
    const [spacing, keep] = isFine(panel.label) ? [Math.min(pitch, FINE_SPACING), 1] : [pitch, KEEP];
    // The body-coat return runs just ¼″ inside the skirt seam. Keep
    // the press clear of the boundary even on the coarsest mesh.
    const skirtReturn = unmirrored(panel.label) === 'skirt' && creases[panel.label]?.length;
    const foldSpacing = skirtReturn ? Math.min(spacing, 0.4) : comparison ? Math.min(spacing, 0.5) : spacing;
    const n = pts.length;
    // Where the outline comes back to a point it has visited, either a fish's two mouths
    // meet on an edge (CPG Diagram 1's waist), and are parted a hair along the outline so
    // the dart seam has two vertices to pull together; or a bridge runs out to a lens in
    // the middle of the piece and back (the waistcoat forepart), and its points stay
    // exactly together, one vertex each, the cloth continuous across it. A bridge's points
    // and the lens's tip are all kept, or a triangle would close the lens short.
    const bridge = new Set<number>();
    for (const d of panel.darts) {
      if (d.apex !== undefined) {
        pinned[pi]!.add(d.apex);
        if (d.junction !== undefined) bridge.add(d.apex).add(d.junction);
      }
      // Keep the V between the last two stitches. A triangle across it
      // would hold the dart open at the tip.
      if (plan.fallBelowKnee && (d.from + d.to) % 2 === 0) pinned[pi]!.add((d.from + d.to) / 2);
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
    // An integral revers may run either way from the last gorge stitch.
    // Preserve the actual facing corner, including shallow turns.
    if (plan.lapelPoint && isCoatFront(panel.label)) {
      const { x, y } = plan.lapelPoint;
      const tip = pts.findIndex(p => Math.hypot(p.x - (panel.label.endsWith(' mirrored') ? -x : x), p.y - y) < 1e-6);
      if (tip >= 0) pinned[pi]!.add(tip);
    }
    const kept = new Set([...pinned[pi]!, ...bridge]);
    const held = (i: number): boolean => pinned[pi]!.has(i) || bridge.has(i);
    for (let i = 0; i < n; i += keep) if (!onSeam[pi]!.has(i)) kept.add(i);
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

    // LAB cuts both lips along the same straight line. Open a narrow gap
    // for triangulation only, otherwise each stitch produces a twin on
    // the opposite lip. Restore the drafted coordinates in the rest mesh.
    const boundary = [...pts];
    plan.seams.forEach((seam, si) => {
      if (seam.join !== 'pocket' || seam.a !== panel.label || seam.b !== panel.label) return;
      const pairs = sampled[si]!;
      const a = pts[pairs[0]![0]]!, b = pts[pairs.at(-1)![0]]!;
      const length = dist(a, b);
      if (!length || !pairs.every(([, i]) => {
        const p = pts[i]!;
        return Math.abs((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) < 1e-6 * length;
      })) return;
      for (const [i] of pairs) boundary[i] = { x: pts[i]!.x, y: pts[i]!.y + 0.01 };
    });

    // An outline vertex lying on another stretch of the outline, a pocket's two lips meeting
    // at the mouth's inner end, gets a twin on that stretch, parted below like any pinch.
    const twins: [number, number][] = [];
    for (let a = 0; a < order.length; a += 1) {
      for (let s = 0; s < order.length; s += 1) {
        const t = (s + 1) % order.length;
        const [p, q, r] = [boundary[order[a]!]!, boundary[order[s]!]!, boundary[order[t]!]!];
        if (dist(p, q) > 1e-4 && dist(p, r) > 1e-4 && distanceToSegment(p, q, r) < 1e-6) twins.push([s + 1, order[a]!]);
      }
    }
    // Use negative ids for twins so they cannot collide with plan indices.
    for (const [at, i] of twins.sort((x, y) => y[0] - x[0])) order.splice(at, 0, -1 - i);
    const outline = order.map((i) => ({ ...boundary[i < 0 ? -1 - i : i]! }));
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

    // At a pocket mouth the twin splits one sewn edge. Split the
    // opposite lip at the same fraction and stitch the two new points.
    let nextIndex = n;
    if (twins.length) plan.seams.forEach((s, si) => {
      if (s.join !== 'pocket' || s.a !== panel.label || s.b !== panel.label) return;
      const pairs = sampled[si]!;
      for (let k = pairs.length - 1; k > 0; k--) {
        const a = pairs[k - 1]!, b = pairs[k]!;
        for (const side of [0, 1] as const) {
          const from = order.indexOf(a[side]), to = order.indexOf(b[side]);
          const mid = (from + to) / 2;
          if (Math.abs(from - to) !== 2 || order[mid]! >= 0) continue;
          const twin = order[mid]!;
          const t = dist(outline[from]!, outline[mid]!) / dist(outline[from]!, outline[to]!);
          const u = order.indexOf(a[1 - side]!), v = order.indexOf(b[1 - side]!);
          if (Math.abs(u - v) !== 1) continue;
          const index = nextIndex++;
          const point = lerp(outline[u]!, outline[v]!, t);
          order.splice(Math.max(u, v), 0, index);
          outline.splice(Math.max(u, v), 0, point);
          pairs.splice(k, 0, side === 0 ? [twin, index] : [index, twin]);
          break;
        }
      }
    });

    // Interior: creases, ties, then a hex grid clear of all of them.
    const pressedLines = creases[panel.label] ?? [];
    const turned = fittedFolds[panel.label] ?? [];
    const lines = [...pressedLines.map(line => line.map(flat)), ...turned].map(line => clipInside(line, pts, foldSpacing));
    // The two halves of a collar roll must meet at a stitch. Clipping
    // alone leaves an uncreased strip bridging the stand and fall at CB.
    const supports: Point[] = [];
    const presses = new Map<number, { side: number; anchor: number }>();
    if (panel.label.includes('collar')) {
      const cb = plan.seams.find((s) => isCollarCentre(s) && (s.a === panel.label || s.b === panel.label));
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
    // Sample the bend on both sides of a straight lapel break. Align
    // stations so the longitudinal edges survive Delaunay triangulation.
    if (isCoatFront(panel.label)) turned.forEach((axis, index) => {
      if (axis.length !== 2) return;
      const [a, b] = [axis[0]!, axis[1]!];
      const step = ROW_PITCH / dist(a, b);
      const dx = (a.y - b.y) * step, dy = (b.x - a.x) * step;
      for (const p of lines[pressedLines.length + index]!) {
        if (dist(a, p) > dist(a, b) * ROLL_END + foldSpacing) continue;
        for (let j = 1; j <= ROW_COUNT; j++) {
          const pair = [-j, j].map(k => ({ x: p.x + k * dx, y: p.y + k * dy }));
          if (pair.some(q => !insidePolygon(outline, q) || distanceToPolygon(outline, q) < ROW_PITCH ||
            ties.some(t => dist(flat(t), q) < ROW_PITCH))) break;
          supports.push(...pair);
        }
      }
    });
    // Internal pleats need no slit to the hem. Match the rows on the
    // two hinges and keep the tacks on those same mesh vertices.
    const pleat = unmirrored(panel.label) === 'back' ? plan.backPleat : undefined;
    const firstPleatLine = lines.length;
    let beltRow = 0, smallRow = 0, releaseRow = -1;
    const topstitch: [number, number][] = [];
    if (pleat) {
      const sign = panel.label === 'back' ? 1 : -1;
      const { start, length, waist, waistLength, waistPleat, intake } = pleat;
      const levels = (a: number, b: number) => {
        const n = Math.ceil((b - a) / Math.min(foldSpacing, 0.5));
        return Array.from({ length: n }, (_, i) => a + (b - a) * i / n);
      };
      const neck = pleat.vent ? levels(start + 0.35, pleat.vent.release) : [];
      if (pleat.vent) releaseRow = neck.length;
      const upper = [...neck, ...levels(pleat.vent?.release ?? start + 0.35, waist)];
      const lower = [...levels(waist, length - 0.35), length - 0.35];
      const ys = [...upper, ...lower];
      beltRow = upper.length;
      const run = (rows: number[], fraction: number) => rows.map(y => {
        const { centre, width } = backSection(pleat, y);
        return { x: sign * (centre - fraction * width), y: -y };
      });
      if (!pleat.shortReturn) lines.push(run(ys, 0));
      if (pleat.shortReturn) {
        // Stop the two hinges inside the folded lower edge. The vent
        // facing turns on a single hinge, clear of the sewn centre.
        const rows = [...upper, ...levels(waist, pleat.shortReturn.end - 0.15)];
        lines.push(run(rows, 0), run(rows, 0.5), run(levels(pleat.shortReturn.vent + 0.25, length), 0));
      } else if (pleat.vent) {
        // Catch all three plies on the ⅝″ line down to the release.
        for (const y of [...neck, pleat.vent.release]) {
          const i = supports.length;
          for (const x of [0.625, -0.625, 0.625 - pleat.top]) supports.push({ x: sign*x, y: -y });
          topstitch.push([i, i+1], [i+1, i+2]);
        }
        // Do not press across the diagonal step between the two returns.
        lines.push(run(upper, 0.5), run(lower, 0.5), run(lower, 1));
      } else lines.push(run(ys, 0.5));
      const half = waistLength / 2;
      const up = levels(waist - half, waist);
      smallRow = up.length;
      const short = [...up, ...levels(waist, waist + half), waist + half];
      for (const offset of [intake / 2, intake])
        lines.push(short.map(y => ({ x: sign * (waistPleat + offset), y: -y })));
      supports.push({ x: sign * waistPleat, y: -waist });
    }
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
    // Halve the grid pitch in the upper sleeve near the crown. Keep
    // the original grid beyond the band and avoid slivers at its edge.
    if (fineCap && (unmirrored(panel.label) === 'topsleeve' ||
        (underShift && unmirrored(panel.label) === 'undersleeve'))) {
      const crown = plan.seams.flatMap(s => s.join === 'armhole' && s.b === panel.label
        ? s.pairs.map(([, v]) => pts[v]!) : []);
      const near = (g: Point) => crown.some(p => dist(p, g) < 1.6);
      const h = spacing / 2;
      // Follow the roll with parallel rows. A hex grid clipped against
      // the crown can put adjacent contacts on opposite sides of the
      // tight turn, folding a single triangle back through the shell.
      const rows: Point[] = [];
      if (underShift && unmirrored(panel.label) === 'topsleeve' && !comparison) {
        const runs = crownRuns(plan.seams).filter(s => s.b === panel.label);
        const front = runs.find(s => isCoatFront(s.a)), back = runs.find(s => !isCoatFront(s.a));
        if (front && back) {
          const edge = [...front.pairs, ...back.pairs.slice(1)].map(([,v]) => pts[v]!);
          const direction = edge[0]!.x < edge.at(-1)!.x ? 1 : -1;
          for (let row = 1; row <= 4; row++) {
            for (let j = 1; j < edge.length - 1; j++) {
              const a = edge[j-1]!, b = edge[j]!, c = edge[j+1]!;
              const dx = c.x-a.x, dy = c.y-a.y;
              const step = direction*h/Math.hypot(dx,dy);
              if (!Number.isFinite(step)) continue;
              const shift = row % 2 ? 0.5 : 0;
              const p = { x:b.x+shift*(c.x-b.x)+row*step*dy, y:b.y+shift*(c.y-b.y)-row*step*dx };
              if (!insidePolygon(outline,p) || distanceToPolygon(outline,p) < 0.7*h ||
                  fixed.some(q => dist(p,q)<0.8*h) || rows.some(q => dist(p,q)<0.72*h)) continue;
              rows.push(p);
            }
          }
        }
      }
      const outside = grid.filter(g => !near(g));
      const extra = sample(h).filter(g => near(g) && distanceToPolygon(outline, g) > STAND_OFF * h &&
        fixed.every(p => dist(p, g) > STAND_OFF * h) && outside.every(p => dist(p, g) > 0.8 * h));
      grid.splice(0, grid.length, ...outside, ...rows, ...extra.filter(p => rows.every(q => dist(p,q) >= 0.8*h)));
    }
    const interior = [...fixed, ...grid];
    const { vertices, vertexOf: outlineVertex, triangles, missingOutlineEdges } = triangulateInside(outline, interior);
    order.forEach((i, k) => {
      if (i >= 0 && i < n && boundary[i] !== pts[i]) vertices[outlineVertex[k]!] = pts[i]!;
    });
    missing[panel.label] = missingOutlineEdges;

    const base = rest.length / 2;
    for (const p of vertices) {
      rest.push(p.x, p.y);
      panelOf.push(pi);
    }
    for (const [a, b, c] of triangles) faces.push(base + a, base + b, base + c);
    vertexOf.push(new Map(order.map((i, k) => [i, base + outlineVertex[k]!])));
    let at = base + vertices.length - interior.length;
    const foldStarts: number[] = [];
    for (const [li, line] of lines.entries()) {
      if (li >= firstPleatLine) foldStarts.push(at);
      const press = presses.get(li);
      if (press && line.length > 0) {
        foldEdges.push([base + outlineVertex[press.anchor]!, at]);
        foldSides.push(press.side);
      }
      for (let k = 0; k < line.length; k += 1) {
        if (k > 0) {
          if (li < pressedLines.length || li >= firstPleatLine) creaseEdges.push([at - 1, at]);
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
    if (pleat) {
      // Catch the two outside folds together under the belt. Stitching
      // through to the buried centre seam would pull it through the return.
      const vertices = [foldStarts[0]! + beltRow];
      // Close the upper lips from the nape to the release mark.
      for (let i = 0; i <= releaseRow; i++) vertices.push(foldStarts[0]! + i);
      lips.push({ label: panel.label, vertices });
      // Each through-stitch catches interior plies independently. A
      // continuous seam here would also join one row to the next.
      waistTacks.push({ join: 'centreFold', a: panel.label, b: panel.label,
        pairs: [[foldStarts.at(-1)! + smallRow, at + supports.length - 1]], lengthA: 0, lengthB: 0 });
      for (const [a,b] of topstitch) waistTacks.push({
        join: 'centreFold', a: panel.label, b: panel.label,
        pairs: [[at+a, at+b]], lengthA: 0, lengthB: 0,
      });
    }
  });

  const seams: MeshSeam[] = plan.seams.map((s, si) => {
    const ia = panels.indexOf(s.a);
    const ib = panels.indexOf(s.b);
    const pairs = sampled[si]!
      .map(([a, b]) => [vertexOf[ia]!.get(a)!, vertexOf[ib]!.get(b)!] as const)
      .filter(([a, b]) => a !== b);
    return { ...(s.construction && { construction: s.construction }), join: s.join, a: s.a, b: s.b, pairs, lengthA: s.lengthA * scale, lengthB: s.lengthB * scale };
  });
  seams.push(...waistTacks);
  const [leftLip, rightLip] = lips;
  if (leftLip && rightLip) leftLip.vertices.forEach((v, i) => seams.push({
    join: 'centreFold', a: leftLip.label, b: rightLip.label,
    pairs: [[v, rightLip.vertices[i]!]], lengthA: 0, lengthB: 0,
  }));
  for (const { ia, ib, stitches, hook } of ventHeads) {
    const pairs = stitches.map(({ vertex, index }) => [vertex, vertexOf[ib]!.get(index)!] as const);
    const length = dist(stitches[0]!.point, stitches.at(-1)!.point);
    // The first panel covers the second in the contact solver.
    seams.push({ join: 'ventTack', a: panels[hook ? ib : ia]!, b: panels[hook ? ia : ib]!,
      pairs: hook ? pairs.map(([a,b]) => [b,a] as const) : pairs, lengthA: length, lengthB: length });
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

  const mesh: DrapeMesh = {
    ...(plan.shawlFacing && { shawlFacing: true }),
    ...(plan.backPleat && { backPleat: plan.backPleat }),
    ...(plan.panels.some(p => p.underlap) && {
      vents: plan.seams.flatMap(s => {
        const ia = panels.indexOf(s.a);
        // Under a side piece the lap is on the skirt, which the vent's seam never reaches.
        const ib = plan.panels[panels.indexOf(s.b)]!.underlap ? panels.indexOf(s.b)
          : plan.panels.findIndex(q => q.underlap && q.label.endsWith(' mirrored') === s.b.endsWith(' mirrored'));
        const { ventEdge, ventEdgeMirrored } = plan.panels[ia]!, lap = plan.panels[ib]?.underlap;
        const span = [ventEdge, ventEdgeMirrored].find(e => e && e[0] === s.pairs.at(-1)![0]);
        if (!span || !lap) return [];
        const edge: number[] = [];
        const step = Math.sign(span[1] - span[0]);
        for (let i = span[0]; i !== span[1] + step; i += step) {
          const v = vertexOf[ia]!.get(i);
          if (v !== undefined) edge.push(v);
        }
        return [{ edge, underlap: lap.map(i => vertexOf[ib]!.get(i)!) }];
      }),
    }),
    ...(plan.fallBelowKnee && { fallBelowKnee: plan.fallBelowKnee }),
    ...(plan.underForkEase && { underForkEase: plan.underForkEase }),
    rest: Float64Array.from(rest),
    faces: Uint32Array.from(faces),
    panelOf: Uint16Array.from(panelOf),
    panels,
    seams,
    braces,
    creaseEdges,
    foldEdges,
    ...(plan.openFrontX !== undefined && { openFrontX: plan.openFrontX * scale }),
    foldSides: Int8Array.from(foldSides),
    pleats: flatPleats,
    folds: fittedFolds,
    missing,
  };
  return plan.buttonFly ? buttonFly(mesh) : mesh;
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

const collarPanels = ['collar', 'collar stand', 'upper collar'];
const sleevePanels = ['sleeve', 'topsleeve', 'undersleeve', 'cuff'];

export function fittingParts(panels: readonly string[]) {
  const names = new Set(panels.map(unmirrored));
  return { collar: collarPanels.some(p => names.has(p)), sleeves: sleevePanels.some(p => names.has(p)) };
}

/** Remove whole pieces before dressing, preserving the sampled neckline and armholes. */
export function fittingStage(mesh: DrapeMesh, stage: 'without-collar' | 'without-sleeves' | 'bodice'): DrapeMesh {
  const omit = stage === 'without-collar' ? collarPanels : stage === 'without-sleeves' ? sleevePanels : [...collarPanels, ...sleevePanels];
  const keep = (label: string) => !omit.includes(unmirrored(label));
  // Keep the three edges on either side of the shoulder needed by the
  // four-point curvature stencil. Use the original sleeve match to avoid
  // guessing which free edges form an armhole on the reduced mesh.
  const openScyes: number[][] = [];
  if (stage !== 'without-collar') {
    const runs = crownRuns(mesh.seams);
    for (const front of runs.filter(s => isCoatFront(s.a))) {
      const tip = front.pairs.at(-1)![1];
      const back = runs.find(s => s.b === front.b && unmirrored(s.a) === 'back' && s.pairs[0]![1] === tip);
      if (back) openScyes.push(front.pairs.slice(-4).map(([v]) => v), back.pairs.slice(0, 4).map(([v]) => v));
    }
  }
  const cut = cropMesh(openScyes.length ? { ...mesh, openScyes } : mesh, Infinity, omit);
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
    if (kept.length && kept.length === s.pairs.length) {
      seams.push({ ...s, pairs: kept.map(([a, b]) => [index[a]!, index[b]!] as const) });
      continue;
    }
    if (kept.length < (s.join === 'fastening' || s.join === 'centreFold' ? 1 : 2)) continue;
    const pairs = kept.map(([a, b]) => [index[a]!, index[b]!] as const);
    seams.push(s.join === 'fastening' ? { ...s, pairs } : { ...s, pairs, lengthA: length(kept.map(([a]) => a)), lengthB: length(kept.map(([, b]) => b)) });
  }
  return {
    ...mesh,
    ...(mesh.openScyes && { openScyes: mesh.openScyes.filter(path => path.every(v => used[v]))
      .map(path => path.map(v => index[v]!)) }),
    rest: Float64Array.from(rest),
    faces: Uint32Array.from(faces, (v) => index[v]!),
    panelOf: Uint16Array.from(panelOf),
    ...(mesh.vents && { vents: mesh.vents.map(({ edge, underlap }) => ({
      edge: edge.filter(v => used[v]).map(v => index[v]!),
      underlap: underlap.filter(v => used[v]).map(v => index[v]!),
    })).filter(v => v.edge.length && v.underlap.length) }),
    seams,
    braces: mesh.braces.filter((v) => used[v]).map((v) => index[v]!),
    creaseEdges: mesh.creaseEdges.filter(([a, b]) => used[a] && used[b]).map(([a, b]) => [index[a]!, index[b]!] as const),
    foldEdges: mesh.foldEdges.filter(([a, b]) => used[a] && used[b]).map(([a, b]) => [index[a]!, index[b]!] as const),
    foldSides: mesh.foldSides.filter((_, i) => mesh.foldEdges[i]!.every((v) => used[v])),
  };
}

// Walk the crease onto the net stand. The cut gorge and the sewn edge
// differ by the allowances and any dart taken out of the front.
function fittedPeakRoll(plan: SewingPlan, panels: readonly Point[][], folds: DrapeMesh['folds']) {
  const seams = plan.seams.filter(s => s.join === 'collar' && s.evenStitches && s.a === 'collar' && isCoatFront(s.b) && !s.b.endsWith(' mirrored'));
  const label = seams[0]?.b;
  const crease = label && folds[label]?.[0], roll = folds.collar?.[0];
  if (!label || !crease || !roll || roll.length < 3 || !folds['collar mirrored']) return folds;
  const front = panels[plan.panels.findIndex(p => p.label === label)]!;
  const stand = panels[plan.panels.findIndex(p => p.label === 'collar')]!;
  // A crease across the gorge dart opens out at its legs. The stretch by the neck meets the collar.
  const origin = crease.at(-2)!, tip = crease.at(-1)!;
  const axis = normalize(sub(tip, origin));
  const offset = (v: number) => dot(sub(front[v]!, origin), { x: -axis.y, y: axis.x });
  const [shoulder, neck] = seams[0]!.pairs[0]!;
  for (const { pairs } of seams) for (let i = 1; i < pairs.length; i++) {
    const [a, u] = pairs[i - 1]!, [b, v] = pairs[i]!;
    const l = offset(u), r = offset(v);
    if (l * r > 0 || l === r) continue;
    const end = add(stand[a]!, scale(sub(stand[b]!, stand[a]!), l / (l - r)));
    const back = roll[0]!;
    const span = dist(back, end);
    const inward = scale({ x: end.y - back.y, y: back.x - end.x }, 1 / span);
    // Match the front's stand height at the shoulder without disturbing
    // the height or direction at centre back.
    const height = Math.min(...roll.map(p => dist(p, stand[shoulder]!)));
    const change = height - Math.abs(offset(neck));
    const line = roll.slice(0, -1).map(p => {
      const t = dist(back, p) / span;
      return add(p, scale(inward, change * Math.sin(Math.PI * t) ** 2));
    });
    line.push(end);
    return { ...folds, collar: [line], 'collar mirrored': [line.map(p => ({ x: -p.x, y: p.y }))] };
  }
  return folds;
}

// Vincent p. 39 calls for fulling the back in the hollow of the shoulder.
// Measure the front on its inset stitching line. A parabolic easing rate
// puts the surplus in the middle and falls to zero at the neck and scye.
function shoulderSpacing(front: Point[], indices: number[]) {
  let length = 0;
  const distances = indices.map((v, i) => {
    if (i) length += dist(front[indices[i - 1]!]!, front[v]!);
    return length;
  });
  return (back: number) => distances.map((x, i) => {
    if (back <= length || !length) return i / (indices.length - 1);
    const t = x / length;
    return (x + (back - length) * t * t * (3 - 2 * t)) / back;
  });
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

// A dart dividing the gorge has both lips sewn to the same collar
// stitch. Identify it by that shared stitch, including on mirrored fronts.
export function gorgeDarts(mesh: DrapeMesh) {
  const at = new Map<number, number>();
  for (const s of mesh.seams) {
    if (s.join !== 'collar' && s.join !== 'gorge') continue;
    if (!isCoatFront(s.b)) continue;
    for (const [collar, front] of s.pairs) at.set(front, collar);
  }
  return mesh.seams.filter(s => s.join === 'dart' && s.pairs.some(([a, b]) =>
    at.has(a) && at.get(a) === at.get(b)));
}
