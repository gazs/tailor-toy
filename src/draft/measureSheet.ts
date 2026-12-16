/**
 * A customer's measure sheet: who, when, which draft, the measures, the figures moved and
 * the fitting's notes, as one JSON file the Viewer saves and opens. The order book's page,
 * kept between visits.
 *
 * A file and not the URL or browser storage: a customer's measures are theirs, and a file
 * is what the tailor files, backs up and hands on. Measures are in the draft's own unit,
 * as every draft computes them; `units` says which, and a sheet whose unit is not its
 * draft's is refused rather than converted.
 */

import type { Variation } from './oneOff/variation';
import type { DraftModule } from './registry';

export interface MeasureSheet {
  readonly kind: 'measure-sheet';
  readonly version: 1;
  readonly customer: string;
  /** The day the measures were taken, `YYYY-MM-DD`. */
  readonly taken: string;
  /** The draft's key, or the base's key when `doc` is a one-off on it. */
  readonly draft: string;
  readonly doc?: Variation;
  readonly units: 'in' | 'cm';
  readonly measures: Readonly<Record<string, number>>;
  /** Figures moved off their drafted values, by figure key. */
  readonly figures: Readonly<Record<string, number>>;
  readonly notes: string;
}

export type ReadSheet =
  | { readonly ok: false; readonly problems: readonly string[] }
  | {
      readonly ok: true;
      readonly sheet: MeasureSheet;
      /** Every field of the draft: the sheet's, and the example's where the sheet has none. */
      readonly measures: Record<string, number>;
      /** What was filled in or left out, for the status line. */
      readonly warnings: readonly string[];
    };

/**
 * Read a parsed sheet against its draft. `lookup` finds a draft module by key: the
 * registered list, or the one-off built from the sheet's `doc`.
 */
export function readSheet(raw: unknown, lookup: (sheet: MeasureSheet) => DraftModule<any> | undefined): ReadSheet {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  if (r.kind !== 'measure-sheet') return { ok: false, problems: ['not a measure sheet'] };
  if (r.version !== 1) return { ok: false, problems: [`measure sheet version ${String(r.version)}, this reads 1`] };
  const text = (v: unknown): string => (typeof v === 'string' ? v : '');
  const numbers = (v: unknown): Record<string, number> =>
    Object.fromEntries(
      Object.entries(typeof v === 'object' && v !== null ? v : {}).filter(([, x]) => typeof x === 'number' && Number.isFinite(x)),
    ) as Record<string, number>;
  const sheet: MeasureSheet = {
    kind: 'measure-sheet',
    version: 1,
    customer: text(r.customer),
    taken: text(r.taken),
    draft: text(r.draft),
    ...(typeof r.doc === 'object' && r.doc !== null ? { doc: r.doc as Variation } : {}),
    units: r.units === 'cm' ? 'cm' : 'in',
    measures: numbers(r.measures),
    figures: numbers(r.figures),
    notes: text(r.notes),
  };
  const mod = lookup(sheet);
  if (mod === undefined) return { ok: false, problems: [`no draft '${sheet.draft}'`] };
  const unit = mod.units ?? 'in';
  if (sheet.units !== unit) return { ok: false, problems: [`the sheet is in ${sheet.units}, ${mod.key} drafts in ${unit}`] };
  const example = mod.exampleMeasures as Record<string, number>;
  const keys = mod.fields.map((f) => f.key as string);
  const missing = keys.filter((k) => sheet.measures[k] === undefined);
  const unknown = Object.keys(sheet.measures).filter((k) => !keys.includes(k));
  const measures = Object.fromEntries(keys.map((k) => [k, sheet.measures[k] ?? example[k]!]));
  const problems = mod.validate(measures as never);
  if (problems.length > 0) return { ok: false, problems };
  const figureKeys = (mod.figures ?? []).map((f) => f.key);
  const strayFigures = Object.keys(sheet.figures).filter((k) => !figureKeys.includes(k));
  return {
    ok: true,
    sheet: { ...sheet, figures: Object.fromEntries(Object.entries(sheet.figures).filter(([k]) => figureKeys.includes(k))) },
    measures,
    warnings: [
      ...(missing.length > 0 ? [`the book's example for ${missing.join(', ')}`] : []),
      ...([...unknown, ...strayFigures].length > 0 ? [`not this draft's, left out: ${[...unknown, ...strayFigures].join(', ')}`] : []),
    ],
  };
}

/** A file name a tailor can find again: `j-smith-mtoc-lounge-jacket-2026-11-03.json`. */
export function sheetFileName(sheet: MeasureSheet): string {
  const slug = (s: string): string =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  return [slug(sheet.customer) || 'customer', slug(sheet.draft), sheet.taken].filter(Boolean).join('-') + '.json';
}
