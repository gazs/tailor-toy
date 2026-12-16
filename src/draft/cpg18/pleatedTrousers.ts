/**
 * Pleated Trousers, Diagram 3, as the 18th edition prints it: pp. 16–17 of
 * `docs/sources/cpg18/`.
 *
 * The 17th's draft with three figures moved and one word changed, printed from the
 * 17th's engraving block:
 *
 * - **the knee line, half leg less 2in** where the 17th takes 1in: the knee an inch
 *   higher, as the 19th has it;
 * - **the underside's seat width, half seat plus 3 to 4in** where the 17th gives 3½ to
 *   4½ and the 19th 2 to 2½: half an inch closer at each end of the range;
 * - **the underside's waist, half waist plus 2½in** where both the 17th and the 19th
 *   print 2in. The dart is still "Shape 1in. out", so the underside waist comes out
 *   ½in bigger than the 17th's. The 18th's own figure, on the tailor's list;
 * - 3 and 4 say **"seat"** where the 17th says "hip" and "hips". The 17th's draft
 *   already reads "hip" as the seat measure, and the figures are the 17th's, so the
 *   topside is the 17th's width at both lines.
 *
 * So this table is `PLEATED_TROUSER_POINTS` with those five records replaced. Every
 * other record's `book:` field is also the 18th's text, checked against the
 * photographs line by line.
 */

import { variantDefs } from '../engine';
import { figureIn, type SeamFigure } from '../figures';
import type { Derived, Measures } from '../measures';
import { dist, down, onHorizontal } from '../bookGeometry';
import { PLEAT_EASE, PLEATED_TROUSER_POINTS, type PleatedTrouserPointId, type PointDef } from '../cpg/pleatedTrousers';

/**
 * The seat's room is a range, "half seat measure plus 3 to 4ins., depending on the style
 * of trousers required": a slider over the page's own range, drafted at its midpoint, as
 * the 17th's draft takes the midpoint of its own 3½ to 4½. The tailor: "yes, müller also
 * gives you a range of how much ease you can put there".
 */
export const CPG18_PLEATED_FIGURES: readonly SeamFigure[] = [
  {
    key: 'seatEase',
    label: 'Seat: half seat plus (the page\'s range)',
    value: 3.5,
    min: 3,
    max: 4,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: '"half seat measure plus 3 to 4ins., depending on the style of trousers required" — the page\'s own range, drafted at the midpoint',
  },
];

const base = (id: PleatedTrouserPointId): PointDef => PLEATED_TROUSER_POINTS.find((def) => def.id === id)!;

export const CPG18_PLEATED_TROUSER_POINTS: readonly PointDef[] = variantDefs<PleatedTrouserPointId, PleatedTrouserPointId, Measures, Derived>(
  PLEATED_TROUSER_POINTS,
  {
    replace: [
      {
        ...base('3'),
        book: '3 from O equals one-fourth of seat measure plus 1¼ins.',
        reading:
          "Right from O along the fork line — the topside's side-seam position on the fork line (Normal Trousers' point 5's role). The 17th says \"hip measure\" here with the same figure, and its draft reads that as the seat.",
      },
      {
        ...base('4'),
        book: '4 from 2 equals one-fourth of seat plus 1½ins.',
        reading:
          "Right from 2 (seat line height) — the seat line's side point (Normal Trousers' point 6's role), measured independently of 3 rather than matched to it. The 17th says \"hips\", same figure.",
      },
      {
        ...base('8'),
        book: '8 is half leg less 2in. from 6.',
        reading:
          'Down from 6 by half the leg measure itself, less 2in — the knee line, an inch higher than the 17th\'s "less 1in". Read as leg/2, not half the 6-to-7 distance, as the 17th\'s draft reads it.',
        resolve: (c) => down(c.p('6'), c.m.leg / 2 - 2),
      },
      {
        ...base('22'),
        book: 'Measure from 2 to 4 and apply from 20 to 22, half seat measure plus 3 to 4ins., depending on the style of trousers required.',
        reading:
          "At the seat line, the topside's width (2 to 4) and the underside's (20 to 22) together make half the seat plus a figure the style decides. Drafted at 3½in, the midpoint of the range, on a slider (`seatEase`).",
        resolve: (c) => {
          const total = c.m.seat / 2 + figureIn(CPG18_PLEATED_FIGURES, 'seatEase', c.t);
          const topsideShare = dist(c.p('2'), c.p('4'));
          return onHorizontal(c.p('20'), c.p('2').y, total - topsideShare);
        },
      },
      {
        ...base('23'),
        book: 'Measure from 1 to 5 less pleats and apply half the waist measure from 21 to 23, plus 2½ins. for seams and waist dart.',
        reading:
          "At the waist, the 17th's construction with 2½in where it prints 2: the topside's net width is the 1-to-5 distance less the pleat allowance folded into 5 (`PLEAT_EASE`), and the underside takes the rest of half the waist plus 2½in. The dart still takes 1in, so the extra half inch stays in the waist. As printed — checked at full resolution — and on the tailor's list.",
        resolve: (c) => {
          const total = c.m.waist / 2 + 2.5;
          const topsideShare = dist(c.p('1'), c.p('5')) - PLEAT_EASE;
          return onHorizontal(c.p('21'), c.p('1').y, total - topsideShare);
        },
      },
    ],
  },
  'cpg18 pleated trousers',
);
