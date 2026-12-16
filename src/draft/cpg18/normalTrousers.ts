/**
 * Normal Trousers, Diagram 1, as the 18th edition prints it: pp. 13–14 of
 * `docs/sources/cpg18/`.
 *
 * The 17th's draft, word for word and figure for figure, printed from the 17th's
 * engraving block. One sentence differs: "26 from **2** equals 1½ins." where the 17th
 * prints "26 from 22". On the plate, the 17th's block, 26 is 1½in along the
 * underside's top line from 22, with 27 squared up off it; 2 is on the topside's
 * front line, nowhere near. A dropped digit, read as the 19th's draft reads the same
 * misprint. The geometry is the 17th's exactly.
 *
 * So this table is `NORMAL_TROUSER_POINTS` with the two records that quote that
 * sentence carrying the 18th's words. Everything else is the 17th's record, and
 * the `book:` field it prints is also the 18th's text, checked against the
 * photographs line by line.
 */

import { variantDefs } from '../engine';
import type { Derived, Measures } from '../measures';
import { NORMAL_TROUSER_POINTS, type NormalTrouserPointId, type PointDef } from '../cpg/normalTrousers';

const base = (id: NormalTrouserPointId): PointDef => NORMAL_TROUSER_POINTS.find((def) => def.id === id)!;

export const CPG18_NORMAL_TROUSER_POINTS: readonly PointDef[] = variantDefs<NormalTrouserPointId, NormalTrouserPointId, Measures, Derived>(
  NORMAL_TROUSER_POINTS,
  {
    replace: [
      {
        ...base('26'),
        book: '26 from 2 equals 1½ins.',
        reading:
          '1½in from **22** along the 22–25 line. The page prints "from 2", a misprint: 2 is on the fly line two inches below the top of the topside, and the plate (the 17th\'s block) draws 26 on the fishtail between 22 and 27. The 17th prints "26 from 22" for the same construction on the same drawing. The figure is the text\'s; the point it is measured from comes off the diagram.',
      },
      {
        ...base('27'),
        book: '26 from 2 equals 1½ins. shape up 1½ins. and complete waist run.',
      },
    ],
  },
  'cpg18 normal trousers',
);
