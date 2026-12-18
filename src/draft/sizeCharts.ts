/**
 * The three size charts a picker can suggest measurements from, behind one shape.
 *
 * Each is a book's own printed table, transcribed whole — never a blend:
 *
 * - **CPG**: the Revised Table of Proportions already in `proportions.ts`,
 *   re-exposed here with its chest row made explicit.
 * - **MTOC**: the Revised Scale of Measures and Proportions, p. 33. Same
 *   lineage as CPG's row for row, not the same table — they differ in five
 *   cells (see `docs/sources/mtoc/README.md`).
 * - **Müller**: the standard size chart, p. 11, every row, in centimeters.
 *
 * A suggestion is looked up by **any field the chart carries**: the anchor
 * field's row is inverted to a fractional column, and every other mapped row
 * is read at that column. Values interpolate between columns and clamp at the
 * ends, like `proportionAt`.
 *
 * **The wrong-table discipline (`docs/mistakes.md` §10) lives in the mapping
 * tables below.** A draft field with no mapping gets no suggestion — that
 * absence is a refusal, not an oversight. Cross-system mappings (an English
 * draft read off Müller's chart, or the reverse) exist because the picker
 * labels every suggestion with the chart it came from and applies nothing
 * until clicked; the names still do not transfer (see `trouserCatalog.ts`'s
 * `figure`), and the mappings marked "tailor" below are open questions.
 */

import { CM_PER_IN, type Unit } from '../units';
import { BOTTOM_OF_SEAT, CHESTS, KNEE_OF_SEAT, TABLE } from './proportions';

export interface SizeChart {
  readonly key: 'cpg' | 'mtoc' | 'muller';
  /** Short label with the page, for the picker and for tagging suggestions. */
  readonly label: string;
  /** The unit every row is printed in. */
  readonly unit: Unit;
  /** Parallel columns; rows need not all be monotone (inside leg is not). */
  readonly rows: Record<string, readonly number[]>;
}

/**
 * MTOC p. 33, Revised Scale of Measures and Proportions, 30″–50″ chest.
 * Transcription and the CPG cross-check: `docs/sources/mtoc/README.md`.
 */
export const MTOC_ROWS = {
  chest: CHESTS,
  waist: [28, 29, 30, 32, 34, 37, 39, 42, 45, 48, 52],
  seat: [33, 35, 36, 38, 40, 42, 44, 46, 48, 50, 52],
  scyeDepth: [7.75, 8.125, 8.5, 9, 9.375, 9.75, 10, 10.375, 10.625, 10.875, 11.125],
  naturalWaist: [15.5, 16, 16.25, 16.5, 16.875, 17.25, 17.625, 18, 18.25, 18.25, 18.5],
  acrossBack: [7, 7.25, 7.5, 7.75, 8, 8.5, 8.75, 9, 9.25, 9.5, 9.5],
  sleeveLength: [30.5, 31, 31.5, 32, 32.5, 33, 33.25, 34, 34.5, 34.5, 34.25],
  frontShoulder: [11.75, 12, 12.5, 13, 13.375, 13.875, 14.25, 14.875, 15.5, 16, 16.5],
  overShoulder: [16, 16.25, 16.875, 17.75, 18.25, 18.75, 19.5, 20.25, 21, 22, 23],
  acrossChest: [6.5, 7, 7.5, 8, 8.5, 8.75, 9.125, 9.5, 9.875, 10.25, 10.625],
  outsideLeg: [39.5, 41, 42.5, 43, 43.5, 45, 46, 46.5, 47, 47.25, 47.5],
  insideLeg: [28.5, 29.5, 30.5, 31, 31.5, 32, 32.5, 32.5, 32.5, 32.25, 32],
  tightKnee: [12, 12.5, 13, 13.5, 14, 14.5, 14.75, 15.25, 15.75, 16, 16.5],
  tightSmall: [10.5, 11, 11.5, 11.75, 12, 13, 13.25, 13.75, 14, 14, 14.25],
  // At 34″ the book prints 13¾ in both scans — non-monotone between 12¼ and
  // 13½, where CPG's same-lineage table prints 12¾. Read as a misprint ("2"
  // set as "3") and carried as 12¾; see docs/sources/mtoc/README.md.
  tightCalf: [11.75, 12.25, 12.75, 13.5, 14, 14.5, 14.75, 15.25, 15.5, 15.5, 16],
  neck: [13.25, 14, 14.5, 15, 15.5, 16, 16.5, 17, 17.5, 18, 18.5],
};

/**
 * Müller p. 11, Standard Sizes for MENSWEAR, sizes 44–64, keyed by the book's
 * own abbreviations. Transcription: `docs/sources/muller/README.md` — which
 * also records that this chart and each chapter's own chart disagree (Sl, Br,
 * Hw at size 50); a chapter's own chart governs its draft.
 */
const MULLER_ROWS: Record<string, readonly number[]> = {
  Bh: [168, 171, 174, 177, 180, 182, 184, 186, 188, 190, 192],
  Cg: [88, 92, 96, 100, 104, 108, 112, 116, 120, 124, 128],
  Wg: [78, 82, 86, 90, 94, 98, 104, 110, 116, 122, 126],
  Hg: [90, 94, 98, 102, 106, 110, 116, 120, 124, 128, 132],
  Slg: [61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71],
  Nw: [7.4, 7.6, 7.8, 8, 8.2, 8.4, 8.6, 8.8, 9, 9.2, 9.4],
  Sd: [21.5, 22.2, 22.9, 23.6, 24.3, 24.9, 25.5, 26.1, 26.8, 27.4, 28],
  Bwl: [42, 42.8, 43.5, 44.3, 45, 45.5, 46, 46.5, 47, 47.5, 48],
  Bw: [19.6, 20.4, 21.2, 22, 22.4, 22.8, 23.2, 23.6, 24, 24.4, 24.8],
  Sw: [15.5, 16, 16.5, 17, 17.5, 18, 18.5, 19, 19.5, 20, 20.5],
  Cw: [20.1, 20.9, 21.7, 22.5, 23.3, 24.1, 24.9, 25.7, 26.5, 27.3, 28.1],
  Abw: [21, 22, 23, 24, 25, 26, 27.5, 29, 30, 32, 33],
  Sl: [102, 103.5, 105, 106.5, 108, 109.5, 111, 112.5, 114, 115.5, 117],
  Is: [78, 79, 80, 81, 82, 83, 83.5, 84, 84.5, 85, 85.5],
  Br: [24, 24.5, 25, 25.5, 26, 26.5, 27.5, 28.5, 29.5, 30.5, 31.5],
  Wbg: [76, 80, 84, 88, 92, 96, 102, 108, 114, 120, 124],
  Haw: [31.1, 31.4, 31.7, 32, 32.3, 32.6, 32.9, 33.2, 33.5, 33.8, 34],
  Hw: [42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52],
  Kng: [32, 33, 34, 35, 36, 37, 38, 39, 40, 40, 40],
  Cag: [35, 36, 37, 38, 39, 40, 41, 42, 43, 43, 43],
  Ang: [23, 24, 25, 26, 26.5, 27, 27.5, 28, 28.5, 29, 29.5],
  Ng: [37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47],
};

export const SIZE_CHARTS: readonly SizeChart[] = [
  { key: 'cpg', label: 'CPG Revised Table', unit: 'in', rows: { chest: CHESTS, ...TABLE } },
  { key: 'mtoc', label: 'MTOC p. 33', unit: 'in', rows: MTOC_ROWS },
  { key: 'muller', label: 'Müller p. 11', unit: 'cm', rows: MULLER_ROWS },
];

/**
 * Draft field → chart row, for the two English tables (their rows are named
 * identically). What is absent is refused, not forgotten:
 *
 * - `knee`/`bottom`/`hem` are garment widths; the tables' tightKnee/tightSmall
 *   are body girths. Knee and bottom get the ratio guesses below instead.
 * - `small` (breeches): whether it is the table's tight small is a question
 *   for the tailor; until answered, no suggestion.
 * - `opening`, `length`, `fullLength`: style lengths, no table row.
 * - `toElbow`, `toCuff`: the table's sleeveLength is one measure, these are
 *   two taken over the bent arm — which maps to which is a tailor question.
 */
const ENGLISH_FIELD_ROWS: Record<string, string> = {
  chest: 'chest',
  waist: 'waist',
  seat: 'seat',
  sideseam: 'outsideLeg',
  leg: 'insideLeg',
  naturalWaist: 'naturalWaist',
  acrossBack: 'acrossBack', // First Course waistcoat's direct measure
  xBack: 'acrossBack', // the jacket's name for the same measure
  // Cross-system: a Müller draft read off an English table, converted at
  // 2.54. Same word-mapping as trouserCatalog's figure(), same caveat.
  waistband: 'waist',
  hip: 'seat',
  sideLength: 'outsideLeg',
  inseam: 'insideLeg',
};

/**
 * Draft field → chart row for Müller's chart. Müller's own drafts read their
 * own book's names; the cross-system entries carry the same caveat as above,
 * in the other direction.
 *
 * `waist` is resolved in `rowFor` below: a trouser's waist is the waistband
 * girth (Wbg, as `trouserCatalog.figure` maps it), a body garment's is the
 * waist girth (Wg).
 */
const MULLER_FIELD_ROWS: Record<string, string> = {
  waistband: 'Wbg',
  hip: 'Hg',
  hem: 'Hw',
  sideLength: 'Sl',
  inseam: 'Is',
  bodyHeight: 'Bh',
  neckGirth: 'Ng',
  chest: 'Cg',
  // Cross-system, for the English drafts:
  seat: 'Hg',
  sideseam: 'Sl',
  leg: 'Is',
  bottom: 'Hw', // hem width; the period bottoms differ (44 cm vs the English 20″) but the row is the same quantity
  naturalWaist: 'Bwl', // back waist length, nape to waist — tailor: is this the English natural waist?
};

/** Whether this set of fields is a trouser-like draft (its waist is a waistband). */
const isTrouserLike = (fieldKeys: readonly string[]): boolean =>
  fieldKeys.some((k) => k === 'seat' || k === 'hip' || k === 'sideseam' || k === 'inseam');

function rowFor(chart: SizeChart, field: string, fieldKeys: readonly string[]): string | undefined {
  if (chart.key === 'muller') {
    if (field === 'sleeveLength' && fieldKeys.includes('neckGirth')) return 'Slg';
    if (field === 'waist') return isTrouserLike(fieldKeys) ? 'Wbg' : 'Wg';
    return MULLER_FIELD_ROWS[field];
  }
  return ENGLISH_FIELD_ROWS[field];
}

/** Suggestions for a draft's fields, all in the draft's native unit. */
export interface ChartSuggestions {
  readonly values: Readonly<Record<string, number>>;
  /** Fields whose value is a ratio guess rather than a table row. */
  readonly guessed: readonly string[];
}

/**
 * Read the chart at the column where `anchorField` (a draft field, given in
 * the draft's native unit) equals `anchorValue`, and return a value for every
 * requested field the chart maps.
 *
 * Returns null when the anchor itself has no row in this chart. Inversion
 * takes the first crossing of a row — the few non-monotone rows (inside leg,
 * sleeve length) make poor anchors but fine outputs.
 *
 * The English trouser `knee` and `bottom` have no table row anywhere; when the
 * chart yields a seat they get `proportions.ts`'s period ratio guesses
 * (0.605 and 0.5 of the seat), reported in `guessed`.
 */
export function suggestFromChart(
  chart: SizeChart,
  anchorField: string,
  anchorValue: number,
  nativeUnit: Unit,
  fieldKeys: readonly string[],
): ChartSuggestions | null {
  const anchorRow = rowFor(chart, anchorField, fieldKeys);
  if (anchorRow === undefined) return null;

  const toChart = nativeUnit === chart.unit ? 1 : nativeUnit === 'in' ? CM_PER_IN : 1 / CM_PER_IN;
  const t = invert(chart.rows[anchorRow]!, anchorValue * toChart);

  const values: Record<string, number> = {};
  const guessed: string[] = [];
  for (const field of fieldKeys) {
    if (field === anchorField) continue;
    const row = rowFor(chart, field, fieldKeys);
    if (row === undefined) continue;
    values[field] = roundTo(at(chart.rows[row]!, t) / toChart, nativeUnit);
  }

  if (chart.unit === 'in') {
    const seatRow = rowFor(chart, 'seat', fieldKeys);
    const seat = seatRow !== undefined ? at(chart.rows[seatRow]!, t) / toChart : undefined;
    if (seat !== undefined) {
      for (const [field, ratio] of [
        ['knee', KNEE_OF_SEAT],
        ['bottom', BOTTOM_OF_SEAT],
      ] as const) {
        if (fieldKeys.includes(field) && field !== anchorField) {
          values[field] = roundTo(seat * ratio, nativeUnit);
          guessed.push(field);
        }
      }
    }
  }

  return { values, guessed };
}

// MTOC Vol. II, 4th ed., p. 145 (PDF p. 153), Revised Scale of
// Proportionate Measures for Ladies. Inches. The armless form uses
// skirt waist, hip, half back and waist length. Forearm is a sleeve tape.
const ladiesRows = {
  bust: [32, 34, 36, 38, 40, 42, 44, 46, 48],
  skirtWaist: [24, 26, 28, 30, 32, 34, 36, 40, 42],
  hip: [36, 38, 40, 42, 44, 46, 48, 51, 53],
  halfBack: [6.5, 6.75, 7, 7.25, 7.75, 8, 8.25, 8.5, 8.75],
  forearm: [15.5, 16, 16.5, 17, 17, 17.5, 17, 17, 17],
  waistLength: [15.25, 15.5, 16, 16, 16.5, 16.5, 17, 16.75, 16.75],
};

export function ladiesProportions(bust: number) {
  const t = invert(ladiesRows.bust, bust);
  return {
    waist: at(ladiesRows.skirtWaist, t),
    seat: at(ladiesRows.hip, t),
    acrossBack: at(ladiesRows.halfBack, t),
    naturalWaist: at(ladiesRows.waistLength, t),
  };
}

export function cpgChestForSeat(seat: number) {
  return at(CHESTS, invert(TABLE.seat, seat));
}

/** Fractional column index where `row` first reaches `value`, clamped to the ends. */
function invert(row: readonly number[], value: number): number {
  if (!Number.isFinite(value) || value <= row[0]!) return 0;
  for (let i = 1; i < row.length; i++) {
    const lo = row[i - 1]!;
    const hi = row[i]!;
    if ((value > lo && value <= hi) || (value < lo && value >= hi)) {
      return i - 1 + (value - lo) / (hi - lo);
    }
  }
  return row.length - 1;
}

/** The row's value at fractional column `t`. */
function at(row: readonly number[], t: number): number {
  const i = Math.max(0, Math.min(row.length - 1, t));
  const lo = Math.floor(i);
  const hi = Math.min(lo + 1, row.length - 1);
  return row[lo]! + (i - lo) * (row[hi]! - row[lo]!);
}

/** Eighths for inches, tenths for centimeters — the resolution each trade marks. */
function roundTo(value: number, unit: Unit): number {
  return unit === 'cm' ? Math.round(value * 10) / 10 : Math.round(value * 8) / 8;
}
