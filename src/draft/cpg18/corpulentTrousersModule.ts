/**
 * The 18th edition's Corpulent Trousers, behind the `DraftModule` interface: the
 * 17th's module over this edition's table (see `corpulentTrousers.ts` for the two
 * figures that moved). The plate under it is the 17th's 600 dpi scan of the same
 * engraving block, which still draws the 17th's figures.
 */

import type { DraftModule } from '../registry';
import type { Measures } from '../measures';
import { corpulentTrousersModule } from '../cpg/corpulentTrousersModule';
import { CPG18_CORPULENT_TROUSER_POINTS } from './corpulentTrousers';

const base = corpulentTrousersModule(CPG18_CORPULENT_TROUSER_POINTS);

export const CPG18_CORPULENT_TROUSERS_MODULE: DraftModule<Measures> = {
  ...base,
  key: 'cpg18-corpulent-trousers',
  source: {
    book: 'cpg18',
    bookTitle: "Cutter's Practical Guide, Pocket Ed., 18th",
    at: 'Diagram 2, pp. 14–16',
    // The 18th prints the 17th's engraving block, reduced; this is the 17th's scan of it.
    plate: 'docs/sources/cpg/diagram-2-corpulent/diagram-2.png',
  },
  note: "The 17th's draft with the back rise ½in lower at the seat seam (22 at 3in) and one seam on the leg length",
  open: [
    'THE PLATE IS THE 17TH\'S BLOCK AND DRAWS THE 17TH\'S FIGURES. 22 is drafted 3in above the top line as the 18th prints it; the engraving still stands it at the 17th\'s 3½. The half inch between them is the edition, not a misreading.',
    // The 17th's list, measured on the 17th's geometry.
    ...(base.open ?? []),
  ],
};
