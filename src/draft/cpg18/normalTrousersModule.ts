/**
 * The 18th edition's Normal Trousers, behind the `DraftModule` interface: the 17th's
 * module over this edition's table. Its geometry is the 17th's exactly (see
 * `normalTrousers.ts`), so every figure, drawn span and open question is the 17th's
 * too, and the plate under it is the 17th's 600 dpi scan of the same engraving block.
 */

import type { DraftModule } from '../registry';
import type { Measures } from '../measures';
import { normalTrousersModule } from '../cpg/normalTrousersModule';
import { CPG18_NORMAL_TROUSER_POINTS } from './normalTrousers';

const base = normalTrousersModule(CPG18_NORMAL_TROUSER_POINTS);

export const CPG18_NORMAL_TROUSERS_MODULE: DraftModule<Measures> = {
  ...base,
  key: 'cpg18-normal-trousers',
  source: {
    book: 'cpg18',
    bookTitle: "Cutter's Practical Guide, Pocket Ed., 18th",
    at: 'Diagram 1, pp. 13–14',
    // The 18th prints the 17th's engraving block, reduced; this is the 17th's scan of it.
    plate: 'docs/sources/cpg/diagram-1-normal/diagram-1.png',
  },
  note: "The 17th's draft: the 18th reprints its text word for word, with one misprinted numeral at 26",
};
