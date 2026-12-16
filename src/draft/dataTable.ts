/**
 * A point table written in the drafting language, compiled to the `PointDef`s the engine
 * already eats.
 *
 * Used by a one-off's patched points (`oneOff/assemble.ts`); the committed tables are
 * closures. A table in the language produces the same `PointDef`s a table of closures
 * does, so `resolvePoints`, `describePoints` and `variantDefs` take either.
 */

import type { PointDef } from './engine';
import type { Expr } from './lang/ast';
import { parse } from './lang/parse';
import { evaluatePoint } from './lang/evaluate';
import type { Env } from './lang/evaluate';

export interface DataPointDef {
  readonly id: string;
  /** The draft's own grouping: 'back' / 'forepart', 'topside' / 'underside'. */
  readonly part: string;
  /** The book's instruction, verbatim. Never edited, never reformatted. */
  readonly book: string;
  /** How that instruction was read, in plain English. */
  readonly reading: string;
  /** How it is drawn, in the drafting language. */
  readonly at: string;
}

export interface TableOptions {
  /** This draft's named figures — the stated and the guessed alike. */
  readonly figures?: Readonly<Record<string, number>>;
}

/**
 * A point may share its name with a measure — Müller has both a point and a measure
 * called `hip` — because the slot the name sits in decides which is meant. The three
 * *numeric* channels have no such separator, so a word that is both a measure and a
 * figure really is ambiguous, and that is what this refuses. Checked once, on the first
 * resolve, when the measures and derived quantities actually exist.
 */
function assertNoCollisions(
  m: Readonly<Record<string, unknown>>,
  d: Readonly<Record<string, unknown>>,
  figures: Readonly<Record<string, number>>,
  label: string,
): void {
  const seen = new Map<string, string>();
  for (const [where, names] of [
    ['a measure', Object.keys(m)],
    ['a derived quantity', Object.keys(d)],
    ['a figure', Object.keys(figures)],
  ] as const) {
    for (const name of names) {
      const already = seen.get(name);
      if (already !== undefined) {
        throw new Error(
          `${label}: "${name}" is both ${already} and ${where}. Nothing in the grammar ` +
            `separates two numbers, so one of them has to be renamed.`,
        );
      }
      seen.set(name, where);
    }
  }
}

export function defsFromData<Id extends string, M, D>(
  table: readonly DataPointDef[],
  label: string,
  options: TableOptions = {},
): readonly PointDef<Id, M, D>[] {
  const figures = options.figures ?? {};

  // Parsed once, at module load, so a construction that will not read is a startup
  // failure rather than something the tailor meets halfway through a draft.
  const parsed: Expr[] = table.map((row) => {
    try {
      return parse(row.at);
    } catch (e) {
      throw new Error(`${label}: point ${row.id} — ${(e as Error).message}`);
    }
  });

  let checked = false;

  return table.map((row, i) => ({
    id: row.id as Id,
    part: row.part,
    book: row.book,
    reading: row.reading,
    construction: row.at,
    resolve: (c) => {
      const m = c.m as Readonly<Record<string, unknown>>;
      const d = c.d as Readonly<Record<string, unknown>>;
      if (!checked) {
        assertNoCollisions(m, d, figures, label);
        checked = true;
      }
      const env: Env = {
        point: (id) => {
          try {
            return c.p(id as Id);
          } catch {
            // Not a point of this draft, or not resolved yet — the name may still be a
            // measure. A genuine forward reference is caught by the engine's own order
            // check when the construction really does want a point.
            return undefined;
          }
        },
        measure: m as Readonly<Record<string, number>>,
        derived: d,
        // The viewer's sliders override a figure by key — `figures.ts#tuned`, for a table
        // whose figures are data rather than a `SeamFigure` list.
        figure: c.t === undefined ? figures : { ...figures, ...Object.fromEntries(Object.entries(c.t).filter(([k]) => k in figures)) },
      };
      try {
        return evaluatePoint(parsed[i]!, env);
      } catch (e) {
        throw new Error(`${label}: point ${row.id} — ${(e as Error).message}`);
      }
    },
  }));
}
