/**
 * The generic point-resolution engine shared by every draft.
 *
 * A draft is a table of points, each defined as a distance from an
 * already-resolved point (the book gives the distance; a diagram gives the
 * direction, which is what `resolve` writes down — see `bookGeometry.ts` and
 * `docs/reading-tailoring-drafts.md` §2). This file is the part of that
 * machinery with no dependency on which draft, which point ids, or which
 * measures are in play — `normalTrousers.ts` instantiates it at its own
 * `PointId`/`Measures`/`Derived`; a second draft instantiates it again at its
 * own.
 */

import type { Point } from '../geom/types';
import type { SeamTuning } from './figures';
import type { DraftedPoint } from './registry';

export type DraftPoints<Id extends string> = Record<Id, Point>;

export interface DraftCtx<Id extends string, M, D> {
  /** A previously resolved point. Throws if it has not been resolved yet. */
  readonly p: (id: Id) => Point;
  readonly m: M;
  readonly d: D;
  /**
   * The sliders' overrides, for a point the **draft** placed rather than the book — a
   * style figure read off a plate, which is exactly what a lapel's notch and point are.
   * `undefined` where the caller is not tuning, which is most of them, and every figure
   * then stands at its committed value.
   *
   * A point that resolves from a figure has to be able to see the tuning, because a
   * lapel drawn from the untuned table and a front cut from the tuned one would be two
   * different lapels on one piece of paper. `figureIn(FIGURES, key, c.t)` is how a rule
   * reads one — see `figures.ts`, and `loungeJacket.ts#LOUNGE_LAPEL_FIGURES` for the
   * first table to do it.
   */
  readonly t: SeamTuning | undefined;
}

export interface PointDef<Id extends string, M, D> {
  readonly id: Id;
  /** The book's instruction, verbatim. */
  readonly book: string;
  /** How that instruction was read. Correct this and `resolve` together. */
  readonly reading: string;
  readonly resolve: (c: DraftCtx<Id, M, D>) => Point;
  /** A grouping label for the printed table, e.g. 'topside' / 'underside'. */
  readonly part: string;
}

/**
 * Resolve every point, in book order.
 *
 * Points are stored as they are resolved and a rule may only reference points
 * already defined, so an accidental forward reference fails loudly here rather
 * than quietly producing `NaN` coordinates that render as an empty pattern.
 *
 * `label` names the draft in error messages (e.g. `'draftNormalTrousers'`).
 */
export function resolvePoints<Id extends string, M, D>(
  defs: readonly PointDef<Id, M, D>[],
  m: M,
  d: D,
  label: string,
  t?: SeamTuning,
): DraftPoints<Id> {
  // One redraft asks for the same table twenty times over — every drawn span's
  // `at(m, id)` resolves the whole draft — so the last answer per table is kept, keyed
  // on the measures and tuning objects themselves. `d` is a function of `m` in every
  // draft, and a resolved table is never written to.
  const last = LAST_RESOLVED.get(defs);
  if (last !== undefined && last.m === m && last.t === t) return last.points as DraftPoints<Id>;
  const points = resolveEach(defs, m, d, label, t);
  LAST_RESOLVED.set(defs, { m, t, points });
  return points;
}

const LAST_RESOLVED = new WeakMap<object, { m: unknown; t: SeamTuning | undefined; points: unknown }>();

/**
 * The same last-answer rule for a whole drafted-pieces function. A sleeve is measured on
 * its coat, and one load of it asks for the coat a dozen times over — every drawn span
 * drafts the sleeve and the sleeve drafts the coat — where shaping the edges (the shaper
 * solves) is most of the cost. Keyed on the measures and tuning objects by identity, as
 * above; nothing a draft returns is ever written to.
 */
export function lastAnswer<M, R>(draft: (m: M, t?: SeamTuning) => R): (m: M, t?: SeamTuning) => R {
  let last: { m: M; t: SeamTuning | undefined; r: R } | undefined;
  return (m, t) => {
    if (last !== undefined && last.m === m && last.t === t) return last.r;
    last = { m, t, r: draft(m, t) };
    return last.r;
  };
}

function resolveEach<Id extends string, M, D>(
  defs: readonly PointDef<Id, M, D>[],
  m: M,
  d: D,
  label: string,
  t?: SeamTuning,
): DraftPoints<Id> {
  const points: Partial<DraftPoints<Id>> = {};

  const ctx: DraftCtx<Id, M, D> = {
    m,
    d,
    t,
    p: (id) => {
      const value = points[id];
      if (value === undefined) {
        throw new Error(`${label}: point ${id} was used before it was defined — check the resolution order`);
      }
      return value;
    },
  };

  for (const def of defs) {
    const value = def.resolve(ctx);
    if (!Number.isFinite(value.x) || !Number.isFinite(value.y)) {
      throw new Error(`${label}: point ${def.id} resolved to a non-finite coordinate`);
    }
    points[def.id] = value;
  }

  return points as DraftPoints<Id>;
}

/**
 * A variation's point table, derived from its base draft's — the book's own device,
 * made mechanical.
 *
 * MTOC p. 98 introduces the reefer with *"Construction is exactly the same as that of
 * the lounge jacket draft, with the exception of the fronts"*, and every variation in
 * these books is stated that way: a base draft, a handful of points removed, replaced
 * or added, everything else carried verbatim. This helper is that sentence as code —
 * the variation names only its differences, and the base table remains the single
 * copy of everything shared, so correcting a misreading of the base page corrects
 * every variation built on it.
 *
 * - **`drop`** removes a base point outright (the lounge's 41 has no reefer counterpart).
 * - **`replace`** swaps a def in place, keeping its position in resolution order — for a
 *   point both drafts have but the variation reads differently (the reefer's H is ¾in
 *   where the lounge's is ½in). The replacement carries its **own** `book:` line, quoted
 *   from the variation's page.
 * - **`insertAfter`** adds the variation's new points at a named position, so they can
 *   resolve before base points that depend on them.
 *
 * Each name is checked against the base table and a misspelt id throws, so a variation
 * cannot silently fail to override anything. What is *not* checked statically: a kept
 * base def may only reference ids the variation keeps. That contract is enforced at
 * draft time — `resolvePoints` throws "used before it was defined" the first time a
 * kept def reaches for a dropped point — which is also why the result is typed at the
 * variation's own id union and the kept defs are cast into it.
 */
export function variantDefs<Id extends string, BaseId extends string, M, D>(
  base: readonly PointDef<BaseId, M, D>[],
  changes: {
    readonly drop?: readonly BaseId[];
    readonly replace?: readonly PointDef<Id, M, D>[];
    readonly insertAfter?: Readonly<Partial<Record<BaseId, readonly PointDef<Id, M, D>[]>>>;
  },
  label: string,
): readonly PointDef<Id, M, D>[] {
  const baseIds = new Set<string>(base.map((def) => def.id));
  const check = (id: string, what: string): void => {
    if (!baseIds.has(id)) throw new Error(`${label}: ${what} names '${id}', which is not in the base table`);
  };
  const drop = new Set<string>(changes.drop ?? []);
  for (const id of drop) check(id, 'drop');
  const replace = new Map<string, PointDef<Id, M, D>>();
  for (const def of changes.replace ?? []) {
    check(def.id, 'replace');
    replace.set(def.id, def);
  }
  for (const id of Object.keys(changes.insertAfter ?? {})) check(id, 'insertAfter');

  const out: PointDef<Id, M, D>[] = [];
  for (const def of base) {
    if (!drop.has(def.id)) {
      // The cast the header explains: a kept def that reaches for a dropped id fails
      // loudly in resolvePoints, not silently here.
      out.push(replace.get(def.id) ?? (def as unknown as PointDef<Id, M, D>));
    }
    const inserted = changes.insertAfter?.[def.id];
    if (inserted !== undefined) out.push(...inserted);
  }
  return out;
}

/**
 * A point table and its resolved coordinates, zipped into the flat form the app shell
 * reads — `registry.ts`'s `DraftedPoint`.
 *
 * `resolvePoints` deliberately throws the `PointDef`s away and returns only
 * `Record<Id, Point>`, because that is all the geometry needs. Everything a *person*
 * needs to check a draft — the book's words, the reading — lives in the defs, and this is
 * how the Inspect tool reaches them. It stays a projection rather than handing the table
 * out whole: `resolve` is the engine's to call, not the UI's.
 *
 * **Generic over `Id` on purpose**, and exactly what that does and does not buy:
 *
 * - A **mismatched pair** — one draft's table beside another's resolved points — is a
 *   compile error, because the two share `Id`. Typed loosely as `PointDef<string, any,
 *   any>` it would be accepted and would quietly produce nonsense.
 * - A **matched but wrong pair** — the plain-top table beside the plain-top points, in
 *   the *waistcoat's* module — type-checks perfectly. `DraftedPoint` is non-generic, so
 *   nothing downstream can tell; `tsc` reports at most an unused import.
 *
 * The second is caught in `test/draft/registry.test.ts`, by checking every id the
 * skeleton marks against the ids this returns. Both guards are needed; neither covers
 * the other.
 */
export function describePoints<Id extends string, M, D>(
  defs: readonly PointDef<Id, M, D>[],
  points: DraftPoints<Id>,
): DraftedPoint[] {
  return defs.map((def) => ({
    id: def.id,
    book: def.book,
    reading: def.reading,
    part: def.part,
    at: { x: points[def.id].x, y: points[def.id].y },
  }));
}
