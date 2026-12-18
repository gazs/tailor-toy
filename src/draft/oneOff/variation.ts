/**
 * A ONE-OFF VARIATION: a base draft with its point table, edges, pieces and joins
 * patched — the document the viewer's ask box emits, the URL carries and a saved file
 * holds. Nothing here draws; `assemble.ts` does that over a `OneOffBase`.
 *
 * The books' own device, made askable: every variation in these books is *"exactly the
 * same as ... with the exception of ..."*, and `engine.ts#variantDefs` already builds a
 * point table that way. This document says the same thing for the edges, the rings and
 * the joins too, so that a peak lapel on the lounge or a sidebody cut into it is a
 * document rather than five files.
 *
 * A patched point carries NO `book:` line — there is no page behind it — and the
 * `reading` is whoever asked for it. `describePoints` prints an empty `book`, which is
 * what says so in the inspector and on the table.
 *
 * Point constructions are written in the drafting language (`lang/parse.ts`):
 * `"scale / 6 up from O"`, `"plumb from 30, level from 2"`, `"sweep 9 about 14 by 2½, anticlockwise"`.
 * A figure named in `figures` may be used by name in a construction, and each becomes a
 * slider in the viewer.
 */

import type { SeamFigure } from '../figures';
import type { StickId } from '../curveStick';
import { parse } from '../lang/parse';

/** A point patched in or replaced. `at` is the construction, in the drafting language. */
export interface OneOffPointDef {
  readonly id: string;
  readonly part: string;
  readonly reading: string;
  readonly at: string;
}

/**
 * A point ON one of the base's edges — where a new seam leaves an old one, which no
 * construction off the table can say because the edge is a drawn curve. Placed either a
 * fraction of the edge's length along it (`along`, 0 at the edge's start) or where the
 * edge passes nearest a point (`nearest`). Resolved after the table, before any edge the
 * document sets, so a document edge may start or end on it and a `portion` may stop at it.
 */
export interface OneOffEdgePoint {
  readonly id: string;
  readonly part: string;
  readonly reading: string;
  readonly edge: string;
  readonly along?: number | string; // fraction or the key of a dimensionless figure
  readonly nearest?: string;
}

/**
 * One leg of an edge, to a named point — `seams.ts#Stretch` as JSON.
 *
 * - `line`: ruled to the point.
 * - `curve`: one clothoid to the point, shaped by exactly two of: `depth` (a number, or
 *   the key of one of the document's figures so a slider moves it; with `toward`, a point
 *   id the bow is measured toward), `flat` at an end, `bearing` in degrees at an end
 *   (`bearingAt`, default `'start'`), or `smooth` (continue the previous stretch's
 *   arriving tangent).
 * - `placed`: a portion of one of the tailor's shapers laid between the run's current end
 *   and the point — the call the Shaper page prints, as data.
 * - `portion`: the stretch of one of the base's edges from where the run has got to, up to
 *   the point — both must lie on that edge (an `onEdge` point, or one of the edge's own
 *   ends). How a base edge is cut in two where a new seam meets it.
 */
export type OneOffStretch =
  | { readonly line: string }
  | {
      readonly curve: string;
      readonly depth?: number | string;
      readonly toward?: string;
      readonly flat?: 'start' | 'end';
      readonly bearing?: number;
      readonly bearingAt?: 'start' | 'end';
      readonly smooth?: true;
      readonly allowInflection?: true;
    }
  | {
      readonly placed: string;
      readonly stick: StickId;
      readonly from: number;
      readonly to: number;
      readonly flip?: boolean;
    }
  | { readonly portion: string; readonly to: string };

export interface OneOffEdge {
  readonly from: string;
  readonly stretches: readonly OneOffStretch[];
}

/**
 * A piece as a walk round its edges: each entry an edge name, `-` in front to walk it
 * backwards, optionally with the allowance that edge carries (the base's seam allowance
 * when omitted; `0` for a net edge).
 */
export interface OneOffWalk {
  readonly start: string;
  readonly walk: readonly (string | readonly [string, number])[];
}

/**
 * An ordinary two-piece join, in the terms `joins.ts` lays pieces flat by. Edge names
 * take the same `-` prefix as a walk. Mirror joins (a centre back sewn to its own
 * reflection) stay the base's — ponytail: nothing here has needed to add one.
 */
export interface OneOffJoin {
  readonly onto: readonly [piece: string, edge: string];
  readonly moving: readonly [piece: string, edge: string];
  /** The edge that runs into the seam on each side, for the break the crossing edge turns through. */
  readonly crossing: readonly [arriving: string, leaving: string];
  /**
   * The edge that LEAVES the seam's corner on each piece, for the sewing corner's inset —
   * where that is not the crossing edge itself: the lounge's side seam starts at the step,
   * so its corners are inset along the steps while the scye is what crosses. Absent means
   * the crossing edges, walked away from the corner.
   */
  readonly corners?: readonly [onto: string, moving: string];
  /** A point well inside each piece, so the join knows which side its body lies on. */
  readonly body: readonly [onto: string, moving: string];
  /** A landmark in the onto piece the moving one slides toward. */
  readonly toward: string;
  readonly lap?: 'seamed' | 'net';
  readonly crossingEdge?: string;
}

export interface OneOffLapel {
  readonly crease: readonly [foot: string, head: string];
  readonly point: string;
  readonly notch: string;
  readonly edges: readonly string[];
}

/** The document. `styles` are fragments merged in first, in order — `styles/index.ts`. */
export interface Variation {
  readonly base: string;
  readonly name: string;
  readonly styles?: readonly string[];
  readonly figures?: readonly SeamFigure[];
  /** Base controls whose constructions this style replaces. */
  readonly replacedFigures?: readonly string[];
  readonly points?: {
    readonly drop?: readonly string[];
    readonly replace?: readonly OneOffPointDef[];
    readonly insertAfter?: Readonly<Record<string, readonly OneOffPointDef[]>>;
    readonly onEdge?: readonly OneOffEdgePoint[];
  };
  readonly edges?: {
    readonly drop?: readonly string[];
    readonly set?: Readonly<Record<string, OneOffEdge>>;
  };
  /** A piece by label; `null` removes the base's. */
  readonly pieces?: Readonly<Record<string, OneOffWalk | null>>;
  /** A join by `joins.ts#JoinName`; `null` removes the base's. */
  readonly joins?: Readonly<Record<string, OneOffJoin | null>>;
  readonly lapel?: OneOffLapel | null;
  readonly marks?: { readonly buttons?: readonly string[]; readonly frontDartTopBelowChest?: number };
  /** What is still open, in the tailor's terms — shown with the base's own list. */
  readonly notes?: readonly string[];
}

/** A style fragment: a variation with no base of its own. */
export type Fragment = Omit<Variation, 'base' | 'styles'> & { readonly family: string };

/** Two documents as one, the second's entries over the first's. */
export function mergeVariation(a: Variation, b: Omit<Variation, 'base' | 'name'>): Variation {
  const insertAfter: Record<string, OneOffPointDef[]> = {};
  for (const src of [a.points?.insertAfter, b.points?.insertAfter]) {
    for (const [after, defs] of Object.entries(src ?? {})) (insertAfter[after] ??= []).push(...defs);
  }
  return {
    base: a.base,
    name: a.name,
    replacedFigures: [...(a.replacedFigures ?? []), ...(b.replacedFigures ?? [])],
    figures: [...(a.figures ?? []), ...(b.figures ?? [])],
    points: {
      drop: [...(a.points?.drop ?? []), ...(b.points?.drop ?? [])],
      replace: [...(a.points?.replace ?? []), ...(b.points?.replace ?? [])],
      insertAfter,
      onEdge: [...(a.points?.onEdge ?? []), ...(b.points?.onEdge ?? [])],
    },
    edges: {
      drop: [...(a.edges?.drop ?? []), ...(b.edges?.drop ?? [])],
      set: { ...a.edges?.set, ...b.edges?.set },
    },
    pieces: { ...a.pieces, ...b.pieces },
    joins: { ...a.joins, ...b.joins },
    ...(b.lapel !== undefined ? { lapel: b.lapel } : a.lapel !== undefined ? { lapel: a.lapel } : {}),
    ...(b.marks ?? a.marks ? { marks: { ...a.marks, ...b.marks } } : {}),
    notes: [...(a.notes ?? []), ...(b.notes ?? [])],
  };
}

/** What the base has to tell the validator: its point ids, edge names, piece labels. */
export interface BaseNames {
  readonly points: readonly string[];
  readonly edges: readonly string[];
  readonly pieces: readonly string[];
}

/** The edge name without its `-`. */
export function edgeName(entry: string): string {
  return entry.startsWith('-') ? entry.slice(1) : entry;
}

/**
 * Every complaint about a document, in the tailor's terms and naming the key, so that a
 * bad document is a sentence rather than a throw from `resolvePoints`. Empty means it
 * can be assembled — not that it can be DRAWN; the shaper has its own refusals.
 */
export function validateVariation(v: Variation, base: BaseNames): string[] {
  const out: string[] = [];
  const basePoints = new Set(base.points);
  const dropped = new Set(v.points?.drop ?? []);
  const known = new Set(base.points);
  for (const id of dropped) {
    if (!basePoints.has(id)) out.push(`points.drop names "${id}", which is not a point of ${v.base}`);
    known.delete(id);
  }
  const checkDef = (where: string, def: OneOffPointDef): void => {
    if (!def.id) out.push(`${where}: a point with no id`);
    if (!def.at) out.push(`${where}: point ${def.id} has no construction`);
    else {
      try {
        parse(def.at);
      } catch (e) {
        out.push(`${where}: point ${def.id} — ${(e as Error).message}`);
      }
    }
    if (!def.reading) out.push(`${where}: point ${def.id} has no reading — say in a sentence why it is where it is`);
  };
  for (const def of v.points?.replace ?? []) {
    checkDef('points.replace', def);
    if (!basePoints.has(def.id)) out.push(`points.replace names "${def.id}", which is not a point of ${v.base} — insert it instead`);
  }
  for (const [after, defs] of Object.entries(v.points?.insertAfter ?? {})) {
    if (!basePoints.has(after)) out.push(`points.insertAfter names "${after}", which is not a point of ${v.base}`);
    for (const def of defs) {
      checkDef(`points.insertAfter.${after}`, def);
      if (basePoints.has(def.id)) out.push(`points.insertAfter.${after}: "${def.id}" is already a point of ${v.base} — replace it instead`);
      known.add(def.id);
    }
  }
  for (const e of v.points?.onEdge ?? []) {
    if (!e.id) out.push('points.onEdge: a point with no id');
    if (known.has(e.id)) out.push(`points.onEdge: "${e.id}" is already a point — pick another id`);
    if ((e.along === undefined) === (e.nearest === undefined)) out.push(`points.onEdge.${e.id}: say either along (0 to 1) or nearest (a point id), not both`);
    if (typeof e.along === 'string') {
      const f = v.figures?.find(f => f.key === e.along);
      if (!f || f.unit !== 'x' || f.min < 0 || f.max > 1 || !(f.value >= 0 && f.value <= 1)) {
        out.push(`points.onEdge.${e.id}: along needs a declared fraction figure between 0 and 1`);
      }
    } else if (e.along !== undefined && !(e.along >= 0 && e.along <= 1)) out.push(`points.onEdge.${e.id}: along is a fraction of the edge, 0 to 1`);
    if (!e.reading) out.push(`points.onEdge.${e.id} has no reading`);
    known.add(e.id);
  }
  const point = (where: string, id: string): void => {
    if (!known.has(id)) out.push(`${where} names point "${id}", which the assembled table does not have`);
  };

  const edges = new Set(base.edges);
  for (const e of v.points?.onEdge ?? []) {
    if (!edges.has(e.edge)) out.push(`points.onEdge.${e.id} names edge "${e.edge}", which is not an edge of ${v.base}`);
    if (e.nearest !== undefined) point(`points.onEdge.${e.id}.nearest`, e.nearest);
  }
  for (const name of v.edges?.drop ?? []) {
    if (!edges.has(name)) out.push(`edges.drop names "${name}", which is not an edge of ${v.base}`);
    edges.delete(name);
  }
  for (const [name, edge] of Object.entries(v.edges?.set ?? {})) {
    edges.add(name);
    point(`edges.set.${name}.from`, edge.from);
    if (edge.stretches.length === 0) out.push(`edges.set.${name} has no stretches`);
    for (const s of edge.stretches) {
      if ('line' in s) point(`edges.set.${name}`, s.line);
      else if ('curve' in s) {
        point(`edges.set.${name}`, s.curve);
        if (s.toward !== undefined) point(`edges.set.${name}`, s.toward);
        const n = [s.depth !== undefined, s.flat !== undefined, s.bearing !== undefined, s.smooth === true].filter(Boolean).length;
        if (n !== 2) out.push(`edges.set.${name}: the curve to ${s.curve} needs exactly two of depth, flat, bearing, smooth (it has ${n})`);
        if (s.depth !== undefined && s.toward === undefined) out.push(`edges.set.${name}: a depth needs a point it is measured toward`);
        if (typeof s.depth === 'string' && !(v.figures ?? []).some((f) => f.key === s.depth)) out.push(`edges.set.${name}: depth names figure "${s.depth}", which the document does not declare`);
      } else if ('portion' in s) {
        point(`edges.set.${name}`, s.to);
        if (!base.edges.includes(s.portion)) out.push(`edges.set.${name}: portion names "${s.portion}", which is not an edge of ${v.base}`);
      } else point(`edges.set.${name}`, s.placed);
    }
  }
  const edge = (where: string, entry: string): void => {
    if (!edges.has(edgeName(entry))) out.push(`${where} names edge "${edgeName(entry)}", which the assembled draft does not have`);
  };

  const pieces = new Set(base.pieces);
  for (const [label, walk] of Object.entries(v.pieces ?? {})) {
    if (walk === null) {
      if (!pieces.has(label)) out.push(`pieces.${label} removes a piece ${v.base} does not have`);
      pieces.delete(label);
      continue;
    }
    pieces.add(label);
    point(`pieces.${label}.start`, walk.start);
    if (walk.walk.length === 0) out.push(`pieces.${label} walks no edges`);
    for (const entry of walk.walk) edge(`pieces.${label}`, typeof entry === 'string' ? entry : entry[0]);
  }
  for (const [name, join] of Object.entries(v.joins ?? {})) {
    if (join === null) continue;
    for (const [piece, e] of [join.onto, join.moving]) {
      if (!pieces.has(piece)) out.push(`joins.${name} names piece "${piece}", which the assembled draft does not have`);
      edge(`joins.${name}`, e);
    }
    for (const e of join.crossing) edge(`joins.${name}.crossing`, e);
    for (const e of join.corners ?? []) edge(`joins.${name}.corners`, e);
    for (const id of [...join.body, join.toward]) point(`joins.${name}`, id);
  }
  if (v.lapel) {
    for (const id of [...v.lapel.crease, v.lapel.point, v.lapel.notch]) point('lapel', id);
    for (const e of v.lapel.edges) edge('lapel', e);
  }
  const drop = v.marks?.frontDartTopBelowChest;
  if (drop !== undefined && (!Number.isFinite(drop) || drop < 0)) out.push('marks.frontDartTopBelowChest must be a nonnegative distance');
  for (const id of v.marks?.buttons ?? []) point('marks.buttons', id);
  for (const f of v.figures ?? []) {
    if (!f.key) out.push('figures: a figure with no key');
    if (typeof f.value !== 'number') out.push(`figures.${f.key}: no value`);
  }
  return out;
}
