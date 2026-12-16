/**
 * Corpulent Trousers, Diagram 2, as the 18th edition prints it: pp. 14–16 of
 * `docs/sources/cpg18/`.
 *
 * The 17th's draft with two figures moved, printed from the 17th's engraving block:
 *
 * - **22 is 3in above the top line**, where the 17th has 3½: the top of the underside's
 *   seat seam, so the back rise ½in lower;
 * - **13 takes one seam**, where the 17th takes ½in: the topside's bottom line, the leg
 *   ¼in shorter.
 *
 * The 19th prints both the same way. What the 19th adds (A, "Mark ¾in. back to D",
 * the narrower leg) is not here. And one sentence differs with nothing moved:
 * "26 from **2** equals 2ins.", which the plate settles as a dropped digit, as on
 * Diagram 1.
 *
 * So this table is `CORPULENT_TROUSER_POINTS` with those three records replaced.
 * Every other record's `book:` field is also the 18th's text, checked against the
 * photographs line by line.
 */

import { variantDefs } from '../engine';
import { SEAM_ALLOWANCE, type Measures } from '../measures';
import { down, onLineAtY } from '../bookGeometry';
import {
  CORPULENT_TROUSER_POINTS,
  type CorpulentDerived,
  type CorpulentTrouserPointId,
  type PointDef,
} from '../cpg/corpulentTrousers';

const base = (id: CorpulentTrouserPointId): PointDef => CORPULENT_TROUSER_POINTS.find((def) => def.id === id)!;

export const CPG18_CORPULENT_TROUSER_POINTS: readonly PointDef[] = variantDefs<
  CorpulentTrouserPointId,
  CorpulentTrouserPointId,
  Measures,
  CorpulentDerived
>(
  CORPULENT_TROUSER_POINTS,
  {
    replace: [
      {
        ...base('13'),
        book: '13 from 4 equals the leg length plus one seam.',
        reading:
          "Straight down from 4 — the bottom line, Diagram 1's point 10. **One seam, ¼in**, which is what Diagram 1 says in the same words (\"leg length plus a seam\"). The 17th prints ½in here.",
        resolve: (c) => down(c.p('4'), c.m.leg + SEAM_ALLOWANCE),
      },
      {
        ...base('22'),
        book: 'Draw the seat angle line from 19 through 20 to 22. 22 is 3 ins. above line 1 to 11.',
        reading:
          'On the 19–20 line **extended**, at 3in above the top line: the top of the underside\'s seat seam. The 17th\'s construction with its 3½ taken down to 3, so the back rise is ½in lower. The plate is the 17th\'s block and still draws 3½; an English plate is no evidence for a distance, and the text wins on a figure.',
        resolve: (c) => onLineAtY(c.p('19'), c.p('20'), c.p('1').y + 3),
      },
      {
        ...base('26'),
        book: 'Join 25 to 22. 26 from 2 equals 2ins.',
        reading:
          '2in from **22** along the 22–25 line the first clause draws. The page prints "from 2", a misprint: 2 is on the front line under 1, and the plate draws 26 on the fishtail just off 22, where the 17th\'s "26 from 22" puts it. A construction point only: with 27 squared off it, the two set out the fishtail step at the top of the back.',
      },
    ],
  },
  'cpg18 corpulent trousers',
);
