/**
 * What the Szabószaklap jacket and its sleeve are cut to, in centimetres.
 *
 * The page also states a height of 172cm and never uses it, so it is not a field here.
 */
export interface MagyarosMeasures {
  /** Mellbőség, the full girth. */
  readonly chest: number;
  /** Hasbőség: the girth over the belly, 86/43. The page's only waist measure. */
  readonly belly: number;
  readonly waistLength: number;
  readonly fullLength: number;
  readonly backHeight: number;
  readonly scyeDepth: number;
  /** Half, "varrással együtt": with its seam. */
  readonly acrossBack: number;
  readonly neck: number;
  /** From the centre back, across the back and down the arm. */
  readonly sleeveLength: number;
  /** The full girth at the hand. */
  readonly hand: number;
}

export const MAGYAROS_EXAMPLE_MEASURES: MagyarosMeasures = {
  chest: 96, belly: 86, waistLength: 43, fullLength: 74, backHeight: 23, scyeDepth: 25,
  acrossBack: 19, neck: 45, sleeveLength: 80, hand: 29,
};

/** What the waist line has over half the belly and "7 cm varrásokra és kényelemre". */
export const waistSurplus = (m: MagyarosMeasures): number =>
  (m.chest / 8 + 2) + 1.5 + m.belly / 4 + m.acrossBack - (m.belly / 2 + 7);

export function validateMagyaros(m: MagyarosMeasures): string[] {
  const bad = Object.entries(m).filter(([, v]) => !Number.isFinite(v) || v <= 0).map(([k]) => k);
  if (bad.length) return [`Enter a positive length in centimetres: ${bad.join(', ')}.`];
  const out: string[] = [];
  if (m.waistLength <= m.backHeight + 5) out.push('The waist length must run at least 5 cm below the back height.');
  if (m.fullLength <= m.waistLength + 15) out.push('The full length must run at least 15 cm below the waist, past the pocket.');
  if (m.sleeveLength <= m.acrossBack + 30) out.push('The sleeve length is taken from the centre back, across the back.');
  if (waistSurplus(m) < 1) out.push('The belly leaves nothing to take out at the waist. The page gives no corpulent draft.');
  return out;
}
