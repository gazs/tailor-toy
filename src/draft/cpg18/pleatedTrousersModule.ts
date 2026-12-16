/**
 * The 18th edition's Pleated Trousers, behind the `DraftModule` interface: the 17th's
 * module over this edition's table (see `pleatedTrousers.ts` for what moved). The
 * plate under it is the 17th's 600 dpi scan of the same engraving block, which still
 * draws the 17th's figures.
 */

import type { DraftModule } from '../registry';
import type { Measures } from '../measures';
import { pleatedTrousersModule } from '../cpg/pleatedTrousersModule';
import { CPG18_PLEATED_FIGURES, CPG18_PLEATED_TROUSER_POINTS } from './pleatedTrousers';

const base = pleatedTrousersModule(CPG18_PLEATED_TROUSER_POINTS);

export const CPG18_PLEATED_TROUSERS_MODULE: DraftModule<Measures> = {
  ...base,
  key: 'cpg18-pleated-trousers',
  source: {
    book: 'cpg18',
    bookTitle: "Cutter's Practical Guide, Pocket Ed., 18th",
    at: 'Diagram 3, pp. 16–17',
    // The 18th prints the 17th's engraving block, reduced; this is the 17th's scan of it.
    plate: 'docs/sources/cpg/diagram-3-pleated/diagram-3.png',
  },
  figures: [...(base.figures ?? []), ...CPG18_PLEATED_FIGURES],
  note: "The 17th's draft with the knee an inch higher, the seat closer and the underside waist ½in fuller",
  open: [
    'THE UNDERSIDE WAIST TAKES HALF WAIST PLUS 2½in, where the 17th and the 19th both print 2in, checked at full resolution on page 17. The dart is still "Shape 1in. out", so the underside waist comes out ½in bigger than the 17th\'s. A deliberate allowance or a misprint? The page alone does not say.',
    'THE SEAT WIDTH IS A RANGE. "Measure from 2 to 4 and apply from 20 to 22, half seat measure plus 3 to 4ins.": the topside across the seat line (2 to 4) and the underside (20 to 22) together make half the seat plus 3 to 4in. A slider over the page\'s range — "Seat: half seat plus (the page\'s range)" — drafted at the midpoint, 3½in.',
    'THE UNDERSIDE\'S SIDE SEAM RUNS OUT TO THE WAIST. With 2½in at 23 and the seat at 3½in, the underside is 10½in across the waist, dart and seams in, against 11½in at the seat line; the 17th\'s is 10 against 12. So an inch of shaping over the hip where the 17th has two, and 23 stands ¾in outside 22 while 22 falls 5/16in inside the topside\'s 4: the side seam S-bends above the seat line. The two side seams leave their waist corners on bearings 10.2° apart; the 17th\'s, by the same measure, 2.0°. At the top of the seat range (4in) 22 lands where the 17th\'s does and 23 still stands ¼in outside it. As printed, or is the 2½ a misprint?',
    'THE PLATE IS THE 17TH\'S BLOCK AND DRAWS THE 17TH\'S FIGURES: the knee an inch lower than the 18th\'s, the seat wider. Those differences are the edition, not a misreading.',
    // The 17th's list, measured on the 17th's geometry, less its side-seam item, which
    // the one above replaces for this edition.
    ...(base.open ?? []).filter((item) => !item.startsWith('THE TWO SIDE SEAMS LEAVE THEIR CORNERS')),
  ],
};
