/**
 * Build a draft from a base and a document — or from the base alone, which is how the
 * base proves the assembler: `draftJacketPieces` IS `assemble(LOUNGE_BASE, null, m, t)`,
 * and `test/draft/oneOff.test.ts` holds that to what the hand-written assembly produced.
 */

import { reverseRun, startTangent } from '../../geom/path';
import { cubicLengthTo, runLength, runPointAtLength, trimRun } from '../../geom/arclen';
import { closestOnCubic } from '../../geom/bezier';
import type { Path, Point, Segment } from '../../geom/types';
import type { ShapeConstraint, ShapeOptions } from '../../geom/shaper';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing } from '../allowances';
import { toWorld } from '../annotations';
import { placeStick } from '../curveStick';
import { defsFromData } from '../dataTable';
import { describePoints, resolvePoints, variantDefs, type DraftPoints, type PointDef } from '../engine';
import type { SeamTuning } from '../figures';
import { breakAcross, insetCorner, joinSides, sewnFlat, type JoinDef, type JoinSide, type Joins } from '../joins';
import { lapelFoldedOver, type Lapel } from '../lapel';
import { copy, flipJoinSide, flipOutline, flipPoint, flipRing } from '../pieces';
import type { DraftedPoint } from '../registry';
import { buildRun, type SeamConstraint, type Stretch } from '../seams';
import type { Marks, OneOffBase } from './base';
import { edgeName, type OneOffEdge, type OneOffJoin, type OneOffWalk, type Variation } from './variation';

export interface Assembled {
  readonly pieces: Piece[];
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly annotations: Annotation[];
  readonly points: DraftPoints<string>;
  readonly described: readonly DraftedPoint[];
  /** Every edge that could be drawn, by name. */
  readonly edges: Readonly<Record<string, Path>>;
  readonly lapel?: Lapel;
  readonly joins: Joins;
  /** What a one-off should tell the tailor: base edges left undrawable, base joins lost. */
  readonly notes: readonly string[];
}

export function assemble<Id extends string, M, D>(base: OneOffBase<Id, M, D>, v: Variation | null, m: M, t?: SeamTuning): Assembled {
  const label = v ? `one-off over ${base.key}` : base.key;
  const notes: string[] = [];

  // -- points ---------------------------------------------------------------------
  const figures = Object.fromEntries((v?.figures ?? []).map((f) => [f.key, f.value]));
  const defs: readonly PointDef<string, M, D>[] = v
    ? variantDefs<string, Id, M, D>(
        base.points,
        {
          drop: (v.points?.drop ?? []) as readonly Id[],
          replace: defsFromData<string, M, D>(withBook(v.points?.replace ?? []), label, { figures }),
          insertAfter: Object.fromEntries(
            Object.entries(v.points?.insertAfter ?? {}).map(([after, rows]) => [after, defsFromData<string, M, D>(withBook(rows), label, { figures })]),
          ) as Readonly<Partial<Record<Id, readonly PointDef<string, M, D>[]>>>,
        },
        label,
      )
    : base.points;
  // A copy: the engine keeps the last resolved table by identity, and the points placed on
  // edges below must not leak into the base's own.
  const resolved: DraftPoints<string> = { ...resolvePoints(defs, m, base.derive(m), label, t) };
  const points: DraftPoints<string> = base.alter ? { ...base.alter(resolved as DraftPoints<Id>, m, t) } : resolved;

  // -- edges, lazily ----------------------------------------------------------------
  const thunks: Record<string, () => Path> = { ...base.edges(points as DraftPoints<Id>, t) };
  for (const name of v?.edges?.drop ?? []) delete thunks[name];
  const figureValue = (key: string): number => {
    if (!(key in figures)) throw new Error(`${label}: no figure called "${key}"`);
    return t?.[key] ?? figures[key]!;
  };
  for (const [name, spec] of Object.entries(v?.edges?.set ?? {})) thunks[name] = () => edgeFromDoc(name, spec, points, figureValue, edge);
  const drawn: Record<string, Path> = {};
  const edge = (name: string): Path => {
    const have = drawn[name];
    if (have !== undefined) return have;
    const thunk = thunks[name];
    if (thunk === undefined) throw new Error(`${label}: no edge called "${name}" — it has ${Object.keys(thunks).join(', ')}`);
    return (drawn[name] = thunk());
  };
  const along = (entry: string): Path => (entry.startsWith('-') ? reverseRun(edge(entry.slice(1))) : edge(entry));

  // -- points ON the base's edges, now that the edges can be asked for ----------------
  const onEdge = v?.points?.onEdge ?? [];
  for (const e of onEdge) {
    const path = edge(e.edge);
    const fraction = typeof e.along === 'string' ? figureValue(e.along) : e.along;
    const s = fraction !== undefined ? fraction * runLength(path.start, path.segments) : arcLengthNearest(path, points[e.nearest!]!);
    points[e.id] = runPointAtLength(path.start, path.segments, s);
  }

  // -- rings and pieces ---------------------------------------------------------------
  const walks: Record<string, OneOffWalk> = { ...base.walks };
  for (const [piece, walk] of Object.entries(v?.pieces ?? {})) {
    if (walk === null) delete walks[piece];
    else walks[piece] = walk;
  }
  const rings: Record<string, AllowedRing> = {};
  for (const [piece, walk] of Object.entries(walks)) {
    rings[piece] = {
      start: copy(points[walk.start]!),
      stretches: walk.walk.map((entry) => {
        const [name, by] = typeof entry === 'string' ? [entry, base.allowance] : entry;
        return { segments: along(name).segments, by };
      }),
    };
  }
  const pieces = Object.entries(rings).map(([piece, ring]) => makePiece(flipOutline(cutLine(ring)), { label: piece }));

  // -- the lapel ----------------------------------------------------------------------
  const lapelSpec = v?.lapel === undefined ? base.lapel : v.lapel ?? undefined;
  const lapel: Lapel | undefined = lapelSpec && {
    crease: [points[lapelSpec.crease[0]]!, points[lapelSpec.crease[1]]!],
    point: points[lapelSpec.point]!,
    notch: points[lapelSpec.notch]!,
    edges: lapelSpec.edges.map(edge),
  };

  // -- the rest of the base's edges, for whoever reads them by name -------------------
  for (const name of Object.keys(thunks)) {
    if (drawn[name] !== undefined) continue;
    try {
      edge(name);
    } catch (e) {
      notes.push(`the base's edge "${name}" is not drawn (no piece walks it): ${(e as Error).message}`);
    }
  }

  // -- joins --------------------------------------------------------------------------
  let joins: Joins = {};
  try {
    joins = base.joins(points as DraftPoints<Id>, drawn);
  } catch (e) {
    if (v === null) throw e;
    notes.push(`the base's joins could not be laid over these edges, so only the document's are shown: ${(e as Error).message}`);
  }
  for (const [name, spec] of Object.entries(v?.joins ?? {})) {
    if (spec === null) delete joins[name as keyof Joins];
    else joins[name as keyof Joins] = joinFromDoc(spec, points, along, base.allowance);
  }

  // -- marks --------------------------------------------------------------------------
  const marks: Marks | undefined = v?.marks && {
    ...(v.marks.buttons && { buttons: v.marks.buttons.map(id => points[id]!) }),
    ...(v.marks.frontDartTopBelowChest !== undefined && { frontDartTopBelowChest: v.marks.frontDartTopBelowChest }),
  };
  let annotations: Annotation[];
  try {
    annotations = base.annotations(points as DraftPoints<Id>, t, marks, m);
  } catch (e) {
    if (v === null) throw e;
    notes.push(`the base's marks could not be drawn over this table, so only the points are labelled: ${(e as Error).message}`);
    annotations = defs.map((def) => ({ kind: 'mark', at: toWorld(points[def.id]!), label: def.id }));
  }
  const baseIds = new Set(base.points.map((d) => d.id));
  for (const def of defs) {
    if (!baseIds.has(def.id as Id)) annotations.push({ kind: 'mark', at: toWorld(points[def.id]!), label: def.id });
  }
  for (const e of onEdge) annotations.push({ kind: 'mark', at: toWorld(points[e.id]!), label: e.id });
  const described: DraftedPoint[] = [
    ...describePoints(defs, points),
    ...onEdge.map((e) => ({ id: e.id, book: '', reading: e.reading, part: e.part, at: { ...points[e.id]! } })),
  ];
  if (lapel) annotations.push(...lapelFoldedOver(lapel));

  return {
    pieces,
    rings: Object.fromEntries(Object.entries(rings).map(([k, r]) => [k, flipRing(r)])),
    annotations,
    points,
    described,
    edges: drawn,
    ...(lapel ? { lapel } : {}),
    joins,
    notes,
  };
}

/** A one-off's rows carry no page. */
function withBook(rows: readonly { id: string; part: string; reading: string; at: string }[]) {
  return rows.map((r) => ({ ...r, book: '' }));
}

function edgeFromDoc(name: string, edge: OneOffEdge, p: DraftPoints<string>, figureValue: (key: string) => number, baseEdge: (name: string) => Path): Path {
  const at = (id: string): Point => {
    const q = p[id];
    if (q === undefined) throw new Error(`edge "${name}": no point called "${id}"`);
    return q;
  };
  let cursor = at(edge.from);
  const stretches: Stretch<string>[] = edge.stretches.map((s) => {
    if ('line' in s) {
      cursor = at(s.line);
      return { kind: 'line', to: s.line };
    }
    if ('portion' in s) {
      // The base edge between where the run is and the point, both located on it by arc
      // length — so an edge cut at an `onEdge` point yields exactly the two pieces of itself.
      const path = baseEdge(s.portion);
      const total = runLength(path.start, path.segments);
      const s0 = arcLengthNearest(path, cursor);
      const s1 = arcLengthNearest(path, at(s.to));
      const forward = s1 >= s0;
      const cut = trimRun(path.start, path.segments, Math.min(s0, s1), total - Math.max(s0, s1));
      cursor = at(s.to);
      return { kind: 'placed', to: s.to, segments: (forward ? cut : reverseRun(cut)).segments };
    }
    if ('placed' in s) {
      const to = at(s.placed);
      const segments: Segment[] = placeStick(s.stick, s.from, s.to, cursor, to, s.flip ?? false).segments;
      cursor = to;
      return { kind: 'placed', to: s.placed, segments };
    }
    const shape: SeamConstraint[] = [];
    if (s.smooth) shape.push({ kind: 'smooth', end: 'start' });
    if (s.flat !== undefined) shape.push({ kind: 'flat', end: s.flat });
    if (s.bearing !== undefined) {
      const rad = (s.bearing * Math.PI) / 180;
      const dir: ShapeConstraint = { kind: 'tangent', end: s.bearingAt ?? 'start', dir: { x: Math.cos(rad), y: Math.sin(rad) } };
      shape.push(dir);
    }
    if (s.depth !== undefined) shape.push({ kind: 'depth', by: typeof s.depth === 'string' ? figureValue(s.depth) : s.depth, toward: at(s.toward ?? s.curve) });
    cursor = at(s.curve);
    const opts: ShapeOptions | undefined = s.allowInflection ? { allowInflection: true } : undefined;
    return { kind: 'curve', to: s.curve, shape, ...(opts ? { opts } : {}) };
  });
  const run = buildRun(p, edge.from, stretches);
  return { start: copy(at(edge.from)), segments: run.segments };
}

/** How far along a run the point nearest `q` lies, by arc length. */
function arcLengthNearest(path: Path, q: Point): number {
  let from = path.start;
  let before = 0;
  let best = { dist: Infinity, s: 0 };
  for (const seg of path.segments) {
    if (seg.kind === 'line') {
      const dx = seg.to.x - from.x;
      const dy = seg.to.y - from.y;
      const len = Math.hypot(dx, dy);
      const u = len === 0 ? 0 : Math.max(0, Math.min(1, ((q.x - from.x) * dx + (q.y - from.y) * dy) / (len * len)));
      const d = Math.hypot(from.x + u * dx - q.x, from.y + u * dy - q.y);
      if (d < best.dist) best = { dist: d, s: before + u * len };
      before += len;
    } else {
      const c = { p0: from, c1: seg.c1, c2: seg.c2, p3: seg.to };
      const r = closestOnCubic(c, q);
      if (r.dist < best.dist) best = { dist: r.dist, s: before + cubicLengthTo(c, r.t) };
      before += cubicLengthTo(c, 1);
    }
    from = seg.to;
  }
  return best.s;
}

/** `loungeJacketJoins.ts#jacketJoinSet` and `toWorld`, for one join described as data. */
function joinFromDoc(spec: OneOffJoin, p: DraftPoints<string>, along: (entry: string) => Path, allowance: number): JoinDef {
  const sides = joinSides({ onto: along(spec.onto[1]), moving: along(spec.moving[1]) });
  const arriving = along(spec.crossing[0]);
  const leaving = along(spec.crossing[1]);
  const net = spec.lap === 'net';
  const seamBy = net ? 0 : allowance;
  const corner = (side: JoinSide, body: Point, crossing: Path): JoinSide => ({
    ...side,
    body,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, allowance),
  });
  // The corner is inset along the edge that LEAVES the seam's corner on each piece: the
  // arriving edge walked back on the onto side, the leaving edge on the moving side —
  // or the edges the document names for it, where the corner is not on the crossing edge.
  const onto = corner(sides.onto, p[spec.body[0]]!, spec.corners ? along(spec.corners[0]) : reverseRun(arriving));
  const moving = corner(sides.moving, p[spec.body[1]]!, spec.corners ? along(spec.corners[1]) : leaving);
  return {
    onto: { pieceLabel: spec.onto[0], side: flipJoinSide(onto) },
    moving: { pieceLabel: spec.moving[0], side: flipJoinSide(moving) },
    crossingEdge: spec.crossingEdge ?? `${edgeName(spec.crossing[0])} crosses here`,
    breakDeg: breakAcross(arriving, leaving, sewnFlat(onto, moving)),
    overlap: { by: net ? 0 : 2 * allowance, ontoAllowance: seamBy, toward: flipPoint(p[spec.toward]!) },
  };
}
