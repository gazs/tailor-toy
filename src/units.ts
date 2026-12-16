/**
 * Fractional-inch parsing and formatting.
 *
 * World units are inches (see `geom/types.ts`), and tailoring works in halves,
 * quarters, eighths and sixteenths — never decimals. A cutter reading
 * `10.375` has to stop and translate; `10 3/8"` is the number they already
 * have in their head. So every inch value shown to a human goes through
 * `formatInches`, and every inch value typed by one comes back through
 * `parseInches`.
 *
 * This module is a dependency-free leaf so both the editor chrome (`ui/`) and
 * the drafter (`draft/`) can use it without either depending on the other.
 */

/** Denominator for display: sixteenths is as fine as a tailor's rule goes. */
const DEFAULT_DENOM = 16;

/**
 * Format inches as a mixed fraction: `10 3/8"`, `1/2"`, `-2 1/4"`, `3"`.
 *
 * Rounds to the nearest `1/denom`, then reduces, so `0.3751` shows as `3/8"`
 * rather than a long decimal. A value that rounds to a whole number loses the
 * fraction entirely — `15.999` at sixteenths is `16"`, not `15 16/16"`.
 */
export function formatInches(value: number, denom: number = DEFAULT_DENOM): string {
  if (!Number.isFinite(value)) return '—';

  const ticks = Math.round(Math.abs(value) * denom);
  // Signed only if something is left after rounding: no `-0"`.
  const sign = value < 0 && ticks > 0 ? '-' : '';
  const whole = Math.floor(ticks / denom);
  let num = ticks % denom;

  if (num === 0) return `${sign}${whole}"`;

  let den = denom;
  const g = gcd(num, den);
  num /= g;
  den /= g;

  return whole === 0 ? `${sign}${num}/${den}"` : `${sign}${whole} ${num}/${den}"`;
}

/**
 * Parse a human-written inch measurement.
 *
 * Accepts everything a tailor might type: `10 3/8`, `10-3/8`, `3/8`, `10.375`,
 * `10`, each optionally signed and optionally suffixed `"`, `in` or `ins`.
 *
 * Returns `null` rather than `NaN` for anything it cannot read, because the
 * caller is almost always validating a text input and needs to distinguish
 * "empty or malformed" from a real number. `NaN` propagates silently into
 * geometry and produces an invisible broken draft.
 */
export function parseInches(text: string): number | null {
  const cleaned = text
    .trim()
    // Longest alternative first, so `19ins` loses `ins` rather than `in`.
    // No leading \b: there is no word boundary between the `9` and the `i`.
    .replace(/(?:"|''|inches|ins|in)\s*$/i, '')
    .trim();
  if (cleaned === '') return null;

  const signed = /^([+-])?\s*(.*)$/.exec(cleaned);
  if (signed === null) return null;
  const sign = signed[1] === '-' ? -1 : 1;
  const body = signed[2] ?? '';

  // `10 3/8` or `10-3/8` — a whole part and a fraction.
  const mixed = /^(\d+)\s*[-\s]\s*(\d+)\s*\/\s*(\d+)$/.exec(body);
  if (mixed !== null) {
    const den = Number(mixed[3]);
    if (den === 0) return null;
    return sign * (Number(mixed[1]) + Number(mixed[2]) / den);
  }

  // A bare fraction, `3/8`.
  const frac = /^(\d+)\s*\/\s*(\d+)$/.exec(body);
  if (frac !== null) {
    const den = Number(frac[2]);
    if (den === 0) return null;
    return (sign * Number(frac[1])) / den;
  }

  // A plain number, whole or decimal.
  const plain = /^\d+(?:\.\d+)?$|^\.\d+$/.exec(body);
  if (plain !== null) return sign * Number(body);

  return null;
}

function gcd(a: number, b: number): number {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

// ---------------------------------------------------------------------------
// CENTIMETERS — the Müller book's unit.
// ---------------------------------------------------------------------------

/** The unit a draft (or a value shown to a human) is in. Inches unless said. */
export type Unit = 'in' | 'cm';

/** Inches to centimeters, for carrying a figure between the two systems. */
export const CM_PER_IN = 2.54;

/**
 * Format centimeters as the metric trade writes them: one decimal, `26.5 cm`,
 * `0.7 cm`. Müller states every figure this way — halves and tenths of a
 * centimeter, never fractions.
 */
export function formatCm(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.round(value * 10) / 10;
  // No negative zero, and no trailing `.0` on whole values.
  const shown = Object.is(rounded, -0) ? 0 : rounded;
  return `${Number.isInteger(shown) ? shown : shown.toFixed(1)} cm`;
}

/**
 * Parse a human-written centimeter measurement: `26.5`, `26,5` (the German
 * decimal comma), optionally suffixed `cm`. Same null-not-NaN contract as
 * `parseInches`.
 */
function parseCm(text: string): number | null {
  const cleaned = text
    .trim()
    .replace(/cm\s*$/i, '')
    .trim()
    .replace(',', '.');
  if (cleaned === '') return null;
  const plain = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.exec(cleaned);
  return plain === null ? null : Number(cleaned);
}

/** `formatInches` or `formatCm`, by unit. */
export function formatLength(value: number, unit: Unit): string {
  return unit === 'cm' ? formatCm(value) : formatInches(value);
}

/** `parseInches` or `parseCm`, by unit. */
export function parseLength(text: string, unit: Unit): number | null {
  return unit === 'cm' ? parseCm(text) : parseInches(text);
}

// ---------------------------------------------------------------------------
// THE ACTIVE DISPLAY UNIT
// ---------------------------------------------------------------------------

/**
 * What unit the world's coordinates are in, and what unit the human wants.
 *
 * World units are unitless in the geometry and "the book's unit" by
 * convention — inches for the English drafts, centimeters for Müller; the app
 * sets `setWorldUnit` when a draft loads. The readouts that print a raw world
 * length (the measure tool, the cursor, the move status) have no draft in
 * hand to ask, and threading one through the whole view layer for a
 * formatting decision would put a draft dependency in files that otherwise
 * have none — so they go through `formatWorldLength`.
 *
 * The *display* unit usually matches, but the measures panel lets the tailor
 * read an English draft in centimeters or a Müller one in inches; when the
 * two differ, `formatWorldLength` converts at 2.54. Conversion happens here,
 * at the formatting edge, and nowhere upstream.
 *
 * Display state only: nothing geometric may ever read it.
 */
let activeWorldUnit: Unit = 'in';
let activeDisplayUnit: Unit = 'in';

export function setWorldUnit(unit: Unit): void {
  activeWorldUnit = unit;
}

export function setDisplayUnit(unit: Unit): void {
  activeDisplayUnit = unit;
}

/** Format a raw world length in the display unit, converting if it differs. */
export function formatWorldLength(value: number): string {
  const shown =
    activeWorldUnit === activeDisplayUnit
      ? value
      : activeWorldUnit === 'in'
        ? value * CM_PER_IN
        : value / CM_PER_IN;
  return formatLength(shown, activeDisplayUnit);
}
