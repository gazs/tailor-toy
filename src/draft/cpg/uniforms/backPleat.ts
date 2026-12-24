// MTOC p. 197, sections E–F. D47 leaves the body-coat pleat to the maker.
// Fold the combined cloth in half, putting the seam ¼″ inside the return.
export const tailInlay = 1;
export const skirtInlay = 1.5;
export const pleatDepth = (tailInlay + skirtInlay) / 2;

// Diagram 51 gives the pleat extensions. Belt dimensions and the
// opening of the pressed fold are estimated from the engraving.
export const navalPleat = {
  start: 1.5, top: 3.5, hem: 6, waistPleat: 4, waistLength: 10,
  beltHalf: 6.75, beltWidth: 2.25, button: 6,
};

// Diagram 53, estimated from the hatched return and the half-belt on p.117.
export const armyPleat = {
  top: 2.25, waistLength: 6.5, intake: 1.25, ventDepth: 2,
  beltHalf: 7, beltWidth: 2, button: 6,
};

export const rafPleat = {
  top: 2.25, hem: 6.5, release: 3.75, waistLength: 7, intake: 1,
  beltHalf: 8.75, beltWidth: 2.5, button: 7.25,
};

export function isRafGreatcoat(key: string) {
  return key === 'cpg-raf-greatcoat' || key === 'cpg-raf-greatcoat-sleeve';
}

// Diagram 43, p. 96. Width is printed. Estimate the end five inches
// from the centre seam at x = ¾″, with the button an inch inside.
export const guardsBelt = { centre: 0.75, beltHalf: 5.75, beltWidth: 2.5, button: 4.75 };

export function greatcoatBelt(key: string) {
  if (key === 'cpg-guards-coat') return guardsBelt;
  if (key === 'cpg-naval-greatcoat') return navalPleat;
  if (key === 'cpg-army-greatcoat') return armyPleat;
  if (isRafGreatcoat(key)) return rafPleat;
  return undefined;
}
