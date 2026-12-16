/**
 * The Double-Breasted Reefer Jacket, behind the `DraftModule` interface.
 *
 * Pure composition over the same `JacketMeasures` as the lounge — p. 98: *"Similar
 * measures may be used and the two scales applied"* — so the fields are the lounge's,
 * and the one style note that touches a measure is in `fullLength`'s hint.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { JACKET_EXAMPLE_MEASURES, validateJacket, type JacketMeasures } from '../jacketMeasures';
import { REEFER_LAPEL_FIGURES, REEFER_POINTS, draftReefer } from './reeferJacket';
import { REEFER_JACKET_FIGURES } from './reeferJacketSeams';
import { draftReeferPieces } from './reeferJacketPieces';
import { jacketJoinsOf } from './loungeJacketJoins';
import { draftReeferAnnotations } from './reeferJacketAnnotations';
import type { JacketPoints } from './loungeJacket';

export const REEFER_JACKET_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-reefer-jacket',
  name: 'Double-Breasted Reefer Jacket',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 16, pp. 98–100',
    plate: 'docs/sources/mtoc/reefer-jacket/diagram-16.png',
  },
  note:
    'The lounge with double-breasted fronts — "Construction is exactly the same… with the exception of the fronts": ' +
    'a 3¾in overlap, button-two-show-three, a bold lapel with the gorge dart opened ¼in',
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. Both scales come off this — see jacketMeasures.ts' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. Applied once across both pieces, from 5 to 32' },
    { key: 'seat', label: 'Seat', hint: 'Seat girth. Used once, at 34, and only as its difference from the chest' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH, not a girth: nape to the natural waist. Plus ¼in for 2' },
    {
      key: 'fullLength',
      label: 'Full length',
      hint: 'Nape to the bottom of the coat. Plus ½in for 4. p. 98: "A little additional length may be an improvement—say, ¾″ to 1″" — add it here if wanted',
    },
    { key: 'xBack', label: 'X-back', hint: 'Half the across-back. Plus ONE SEAM at 12 — the centre back seam is sewn in the mark' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's. Diagram 16 does not use it" },
    { key: 'toCuff', label: 'To cuff', hint: "The sleeve's. Diagram 16 does not use it either" },
  ],
  exampleMeasures: JACKET_EXAMPLE_MEASURES,
  validate: validateJacket,
  // This draft's own: the gorge's hollow, the lapel edge's round and the notch and peak.
  // The two that shape the BODY — the back shoulder's hollow and the front scye's bearing
  // at SE — are the lounge's, declared and moved there; this draft takes their committed
  // values.
  figures: [...REEFER_JACKET_FIGURES, ...REEFER_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES],
  open: [
    'EVERY STACKED FRACTION ON p. 98 IS AN INK BLOB in both scans, the plus-fours’ p. 73 problem again. Each was settled by glyph shape against p. 95’s legible fractions and then checked against the plate: P from 22 at 3¾ (drawn 3.70), the buttons 5¼ to 6 apart (drawn rows 2.54 and 2.63 off the centre line), 40 to H at ¾ instead of ½ (corroborated by the lounge’s own "H from 40 is ½″"), the extra length ¾ to 1 (style, not drafted), and the gorge dart opened about ¼ (drawn 0.32). None is legible; all five are readings.',
    'THE FRONT HANG IS CARRIED, NOT READ. The text stops at "square down to 35" and never restates the lounge’s "35 from 31 is 1″" — its 35 is a different point. The plate draws the hem ending 1.13in below the bottom line at the front edge, so the lounge’s inch is carried over from this draft’s own base. Flagged as carried.',
    'THE BUTTON ROW’S PITCH AND THE SHOW BUTTON ARE PLATE-ONLY. The text gives the buttons’ lateral spacing and the centre button’s height ("just below the natural waist line", read as ¼in) and nothing else. The lower button is drafted 4½in below the centre one because the plate draws 4.52, and the show button 3⅞in out and 3in below the chest line because the plate flares it there. Style, and the tailor’s to move.',
    'THE LAPEL PEAK AND THE NOTCH ARE STYLE, measured off the plate as offsets from 24 — the peak 7.85in forward and 1.8in down, the notch 5.93in forward and 3.91in down, against the lounge’s notch at 3.3 and 2.65. That is the model description’s "fairly bold in design" turned into four numbers. The gorge still arrives on the book’s own square at H.',
    'THE GORGE DART’S PLACEMENT IS THE PLATE’S. The book gives the opening ("about ¼″ … This is the maximum amount") and nothing else; the mouth is drawn 0.6 of the way along the 24→LN chord with the tip 0.75in back and 3in below it (drawn 0.61, 0.77 and 3.03).',
    'THE GORGE HOLLOW IS THE TAILOR’S, NOT THE BOOK’S. p. 98 gives the gorge its slope (40 to H at ¾) and calls it "a style feature which may be varied as taste suggests"; how DEEP the run is hollowed between 24 and the notch it never says, and the lounge’s shaping — flat at 24, arriving on the square at H — draws only 0.36in of hollow off the 24→LN chord. The tailor asked for much deeper: "from where it’s closest to point 40, pull the line about 3/4 closer". That measures 1.11in of hollow; swept in front of the drawing he settled at 1.04, which passes 1.02in from 40 where the lounge’s shaping passes 1.71in. The flat start goes to pay for it — the square at H is kept — and the run inflects once, near the notch. A guess, with a slider.',
    'THE LAPEL EDGE ROUND IS THE TAILOR’S 0.98in AND IS DRAFTED TO BE LOST. p. 98: "The slight round made on the outer edge … is allowed there for making-up purposes; a certain amount is lost during padding and shaping." So the cut edge carries it and the finished edge should not. Diagram 16 draws 0.71in of it, fullest at the chest line; his figure is half as much again, and how much a maker can take out is his judgement and not this repo’s.',
    'THE HIP POCKET IS JETTED — "the pockets are jetted only—no flaps being attached in this case" — with a quarter-inch jet either side of the mouth, the tailor’s figure for a welt. Diagram 16 draws the jets 0.41in deep at the back of the mouth and 0.47in at the front, so the drawing agrees with the figure without stating one. The mouth itself is the lounge’s 6½in, laid parallel to this draft’s own hem (F → RD).',
    'AN OUTSIDE BREAST POCKET IS "usual in this type of jacket" (p. 98) and Diagram 16 does not draw one, so neither does this draft. Nor is the "little additional length … say, ¾″ to 1″" built in: it lives in the measures, as a longer `fullLength`.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftReeferPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftReeferAnnotations(draftReefer(m).points),
  points: (m) => describePoints(REEFER_POINTS, draftReefer(m).points),
  joins: (m) => {
    const { points, edges } = draftReeferPieces(m);
    return jacketJoinsOf(points as unknown as JacketPoints, edges);
  },
  lapel: (m) => draftReeferPieces(m).lapel,
};
