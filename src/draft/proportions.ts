/**
 * The Revised Table of Proportions, indexed by chest size.
 *
 * Used to fill in a measure the customer has not given. It describes a
 * *proportional* figure — a real customer's measures always win, and the table
 * is only ever consulted for what is missing.
 *
 * The table gives **body** measurements. The trouser draft's knee and bottom
 * are **garment** widths and are not in it, so they fall back to proportions of
 * the seat rather than to a table row.
 *
 * OCR'd from CPG's scan; `docs/sources/mtoc/README.md` compares it with MTOC's own
 * Revised table, row for row. Every value is in inches.
 */

import type { Measures } from './measures';

/**
 * The trouser's garment widths as fractions of the seat, for want of a table row: 23in on a
 * 38 seat is 0.605 of the seat, and 19in is 0.5 of it.
 */
export const KNEE_OF_SEAT = 0.605;
export const BOTTOM_OF_SEAT = 0.5;

/** Chest sizes the table is tabulated at. */
export const CHESTS: readonly number[] = [30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50];

/** One row per measurement, aligned with `CHESTS`. */
export const TABLE = {
  waist: [28, 29, 30, 32.5, 34, 37, 39, 42, 45, 48, 52],
  seat: [33, 35, 36, 38, 40, 42, 44, 46, 48, 50, 52],
  scyeDepth: [7.75, 8.125, 8.5, 9, 9.375, 9.75, 10, 10.375, 10.625, 10.875, 11.125],
  naturalWaist: [15.5, 16, 16.25, 16.5, 16.875, 17.25, 17.625, 18, 18.25, 18.25, 18.5],
  acrossBack: [7.25, 7.5, 7.75, 8, 8.25, 8.5, 8.75, 9, 9.25, 9.5, 9.5],
  sleeveLength: [30.5, 31, 31.5, 32, 32.5, 33, 33.25, 34, 34.5, 34.5, 34.25],
  frontShoulder: [11.75, 12, 12.25, 13, 13.375, 13.875, 14.25, 14.875, 15.5, 16, 16.5],
  overshoulder: [16, 16.25, 16.875, 17.75, 18.25, 18.75, 19.5, 20.25, 21, 22, 23],
  acrossChest: [6.5, 7, 7.5, 8, 8.5, 8.75, 9.125, 9.5, 9.875, 10.25, 10.625],
  outsideLeg: [39.5, 41, 42.5, 43, 43.5, 45, 46, 46.5, 47, 47.25, 47.5],
  insideLeg: [28.5, 29.5, 30.5, 31, 31.5, 32, 32.5, 32.5, 32.5, 32.25, 32],
  tightKnee: [12, 12.625, 13, 13.5, 14, 14.5, 14.75, 15.25, 15.75, 16, 16.5],
  tightSmall: [10.5, 11, 11.5, 11.75, 12, 13, 13.25, 13.75, 14, 14, 14.25],
  tightCalf: [11.75, 12.25, 12.75, 13.5, 14, 14.5, 14.75, 15.25, 15.5, 15.5, 16],
  neck: [13.25, 14, 14.5, 15, 15.5, 16, 16.5, 17, 17.5, 18, 18.5],
} satisfies Record<string, readonly number[]>;

type ProportionKey = keyof typeof TABLE;

/**
 * A measurement read off the table at `chest`, interpolating between columns
 * and clamping outside the tabulated range.
 *
 * Interpolating rather than snapping to the nearest column matters: a 37 chest
 * is a perfectly ordinary customer, and rounding them to 36 or 38 would shift
 * every derived value by a step of the table rather than by the half inch they
 * actually differ by.
 */
export function proportionAt(key: ProportionKey, chest: number): number {
  return atChest(TABLE[key], chest);
}

function atChest(row: readonly number[], chest: number): number {
  const first = CHESTS[0]!;
  const last = CHESTS[CHESTS.length - 1]!;

  if (!Number.isFinite(chest)) return row[0]!;
  if (chest <= first) return row[0]!;
  if (chest >= last) return row[row.length - 1]!;

  for (let i = 1; i < CHESTS.length; i++) {
    const hi = CHESTS[i]!;
    if (chest > hi) continue;
    const lo = CHESTS[i - 1]!;
    const t = (chest - lo) / (hi - lo);
    return row[i - 1]! + t * (row[i]! - row[i - 1]!);
  }
  return row[row.length - 1]!;
}

/** Every tabulated measurement at `chest`. */
export function proportionsForChest(chest: number, table: typeof TABLE = TABLE): Record<ProportionKey, number> {
  const out = {} as Record<ProportionKey, number>;
  for (const key of Object.keys(TABLE) as ProportionKey[]) out[key] = atChest(table[key], chest);
  return out;
}

/**
 * Fill in whichever trouser measures are missing, from the table at `chest`.
 *
 * Anything the caller supplied is returned untouched — this only ever adds.
 * `knee` and `bottom` are garment widths with no table row, so they come from
 * proportions of the seat: roughly the usual trouser of the period, and
 * obvious to override.
 */
export function fillMissing(
  partial: Partial<Measures>,
  chest: number,
): { measures: Measures; filled: (keyof Measures)[] } {
  const p = proportionsForChest(chest);
  const filled: (keyof Measures)[] = [];

  const take = (key: keyof Measures, fallback: number): number => {
    const given = partial[key];
    if (given !== undefined && Number.isFinite(given) && given > 0) return given;
    filled.push(key);
    return fallback;
  };

  const seat = take('seat', p.seat);
  return {
    measures: {
      waist: take('waist', p.waist),
      seat,
      sideseam: take('sideseam', p.outsideLeg),
      leg: take('leg', p.insideLeg),
      knee: take('knee', round8(seat * KNEE_OF_SEAT)),
      bottom: take('bottom', round8(seat * BOTTOM_OF_SEAT)),
    },
    filled,
  };
}

/** Round to the nearest eighth — the resolution a draft is actually marked to. */
function round8(v: number): number {
  return Math.round(v * 8) / 8;
}
