/**
 * The S.B. Dinner Jacket, behind the `DraftModule` interface.
 *
 * Composition over the same `JacketMeasures` as the lounge and its variations — the same eight
 * measures and the same two scales — with the book's own worked example, which is the
 * lounge's with half an inch more length.
 *
 * **Three declared seam figures, all of them the front's, and the body's two are declared
 * on the lounge.** Those two are read once off Diagram 15 and shared by every coat here;
 * of these three the cutaway's sweep is read off Diagram 21, and the gorge's hollow and
 * the lapel edge's round are guessed.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { validateJacket, type JacketMeasures } from '../jacketMeasures';
import {
  DINNER_EXAMPLE_MEASURES,
  DINNER_LAPEL_FIGURES,
  DINNER_POINTS,
  STATED_LAPEL_WIDTH,
  draftDinner,
  lapelWidths,
  type DinnerPointId,
} from './dinnerJacket';
import { DINNER_JACKET_FIGURES } from './dinnerJacketSeams';
import { draftDinnerPieces } from './dinnerJacketPieces';
import { draftDinnerAnnotations } from './dinnerJacketAnnotations';
import { jacketJoinsOf } from './loungeJacketJoins';
import type { JacketPoints } from './loungeJacket';

/** One drafted point, for the `drawn` spans — short enough to read a span off in one line. */
const at = (m: JacketMeasures, id: DinnerPointId) => draftDinner(m).points[id];

export const DINNER_JACKET_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-dinner-jacket',
  name: 'S.B. Dinner Jacket',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 21, pp. 113–115',
    plate: 'docs/sources/mtoc/dinner-jacket/diagram-21.png',
  },
  note:
    'The lounge cut for evening: a straighter front (23 half an inch wider), a peaked lapel, ' +
    'and a link button at the waist that the whole chest rolls to',
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. Both scales come off this — see jacketMeasures.ts' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. Applied once across both pieces, from 5 to 32, plus 2½in as on the lounge' },
    { key: 'seat', label: 'Seat', hint: 'Seat girth. Used once, at 34, and only as its difference from the chest' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH, not a girth: nape to the natural waist. Plus ¼in for 2' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom of the coat. Plus ½in for 4. The book works 29½in, half an inch longer than the lounge' },
    { key: 'xBack', label: 'X-back', hint: 'Half the across-back. Plus ONE SEAM at 12 — "back seam sewn in the mark"' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's. Diagram 21 does not use it" },
    { key: 'toCuff', label: 'To cuff', hint: "The sleeve's. Diagram 21 does not use it either" },
  ],
  exampleMeasures: DINNER_EXAMPLE_MEASURES,
  validate: validateJacket,
  // This draft's own, read off Diagram 21, and the two its PEAKED lapel hangs off — style
  // the page leaves at "this may be varied according to taste". The body's two shapes —
  // the back shoulder's hollow and the front scye's bearing at SE — are the lounge's,
  // declared and moved THERE: a figure's buildable window belongs to the construction
  // around it, and this draft's 26 and SE both move. A slider that throws at its end is
  // worse than no slider.
  figures: [...DINNER_JACKET_FIGURES, ...DINNER_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES],
  // Diagram 21's frame is proved in the source README — 86.34 x 86.04 px/in over 39
  // landmarks, residuals 0.167in mean. So these are worth stating as distances, which on
  // an English engraving is the exception and not the rule.
  drawn: [
    { label: '1 -> 23  (the chest line\'s own construction)', drafted: (m) => at(m, '23').x - at(m, '1').x, plate: 16.78 },
    { label: '1 -> 22  (the MISPRINT: "¼ chest measure plus 2¾")', drafted: (m) => at(m, '22').x - at(m, '1').x, plate: 20.91 },
    { label: '21 -> 23 (⅙ working scale + 1in)', drafted: (m) => at(m, '23').x - at(m, '21').x, plate: 4.09 },
    { label: '24 -> 40 (⅙ working scale + ½in)', drafted: (m) => at(m, '24').y - at(m, '40').y, plate: 3.68 },
    { label: '40 -> L  (⅙ working scale + 1in)', drafted: (m) => at(m, 'L').x - at(m, '40').x, plate: 4.07 },
    { label: '5 -> 32  (½ waist + 2½in)', drafted: (m) => at(m, '32').x - at(m, '5').x, plate: 18.46 },
    { label: '41 out from the centre line (1in)', drafted: (m) => at(m, '41').x - at(m, '30').x, plate: 1.2 },
    { label: '41 above the waist line (¾in)', drafted: (m) => at(m, '41').y - at(m, '2').y, plate: 0.65 },
    { label: '20 -> W  (the dart\'s optional end)', drafted: (m) => at(m, '20').y - at(m, 'W').y, plate: 1.35 },
    { label: 'waist line -> bottom line', drafted: (m) => at(m, '2').y - at(m, '4').y, plate: 12.92 },
    {
      label: `the lapel at L, level (book: ${STATED_LAPEL_WIDTH}in "at the position of L")`,
      drafted: (m) => lapelWidths(draftDinner(m).points).atL,
      plate: 3.98,
    },
    {
      label: 'the lapel at the peak, level — the one that comes out at the book\'s figure',
      drafted: (m) => lapelWidths(draftDinner(m).points).atThePeak,
      plate: 4.45,
    },
  ],
  open: [
    'THE KEPT READINGS WORK DIAGRAM 15\'S EXAMPLE, not this page\'s. Every point this draft does not replace carries the lounge\'s record, and where that reading works a figure through it names Diagram 15. On this page\'s 29½in full length 4 is 30in below the top line (the lounge\'s 29½), and SE is ¼in below 18 where the lounge\'s is ⅜, so SS is ¼in down the shared side line. The coordinates in the table are this draft\'s; the arithmetic in those readings is the lounge\'s.',
    'THE ONE BUTTON IS AT 30 — on the centre line, ON the waist line, which is where Diagram 21 shows it (the tailor: "1 button is on waistline at point 30"). "The fronts fasten with a link button" and this front rolls to 41, but 41 is a point on the front EDGE: 1in out and ¾in above the waist is where the roll ends, not where the button sits. Diagram 21 also carries two horizontal ticks on the centre line, 2.93in below the chest line and 3.66in below the waist, which are not drafted here — the page\'s dash contours are the lounge\'s "(button-three style)" and its own rings are on Diagram 15.',
    'THE HIP POCKET IS JETTED — "the most usual side-pocket style is the jetted", this page’s one stated departure from the lounge’s flap — with a quarter-inch jet either side of the mouth, the tailor’s figure for a welt (Diagram 21 draws 0.44in of jets in all). The welted breast pocket the same paragraph calls general is not drawn: the plate does not draw one and no figure places it.',
    'The book prints "22 from 1 is ¼ chest measure plus 2¾″" and this draft reads the quarter as a MISPRINT for a half — ¼ chest + 2¾ is 11¾in, which puts the centre line behind the front of scye at 12¾in, and the plate draws 20.91in through a frame refitted without 22 itself. Confirm the correction before the pattern is cut.',
    'The EXTENDING under-arm dart (Section A, p. 115) is not built. This draft is the ordinary one the same page describes; the extended version cuts 20→P, cuts the pocket mouth and the front dart, and closes the front dart to swing the wedge out of the bottom edge. Which contour do you want at the hip — "close" (ordinary) or the fuller solid outline the plate draws?',
    'W is drafted but not used: the book offers it as an alternative end for the under-arm dart, "if a fuller effect is wanted at the front scye", and gives no figure. Drafted at the plate\'s 1⅜in below 20. Should the dart start there instead of at 20?',
    'The front dart\'s top is 2⅛in below the chest line, off the plate alone. The lounge\'s rule — "it ends at about the height of the top button" — cannot carry, because this front\'s only button is at the waist, half an inch above the dart\'s own suppression: it would draw a dart half an inch long at the top and three and a quarter at the bottom.',
    'The lapel peak is placed from the engraving (5.79in in front of 24, 0.90in below it) and its width is a consequence. The book says 4½in "at the position of L"; this construction gives 3.7in level at L and 4.44in level at the peak, and the engraving gives 3.98 and 4.45 — so the drawing supports the peak reading, not L\'s own height. Which did the book mean?',
    'The gorge dart is stated at ¼in but the page does not say whether it is OPENED (the reefer\'s ¼in) or seamed only (the lounge\'s). Drawn here as opened, on the reefer\'s placement — 0.6 of the way from 24 to L, 3in long.',
    'The pocket is the LOUNGE\'s construction — 36 ½in in front of 21, 37 9½in up from M, a 6½in mouth parallel to the hem — because this page never restates it. Diagram 21 draws its mouth about 0.9in higher, and 6.51in long, which is the closest drawing in the chapter to the 6½ taken. The style is this page\'s own: jetted, where the lounge\'s plate draws a flap.',
    'N and the collar stand are the lounge\'s: 1⅛in in front of 24, level. This page names neither, though the plate labels N and draws the crease line to 41.',
    'The engraving is drawn to about a 29in full length where the page prints 29½in — the drawn bottom line is 0.34in high relative to the waist. The text is followed; the two plate-read figures low on the draft (FR, RD) are measured against the drawn 31 and 35 instead.',
    'Two of the three declared figures — the gorge\'s 0.3in hollow and the cutaway\'s 0.58in sweep — are traced off Diagram 21 and are the drawing\'s, not the book\'s. Worth about the width of the ink. The third, the lapel edge round, is the tailor\'s own and stands above what the plate draws.',
    'THE GORGE HOLLOW IS THE TAILOR\'S, stated as a clearance rather than a bow: "from 40 diagonally where it would meet the curve, 1/8in closer". The run now passes 2.11in from 40 at its nearest where Diagram 21\'s own shaping passes 2.23, which takes 0.525in of hollow off the 24→L chord against the drawn 0.40. His to move again on the slider.',
    'The lapel edge\'s round is the TAILOR\'s 1.06in, not the plate\'s. Read off Diagram 21 at ten heights between the peak and 41 the drawn edge stands 1.10in off the LP→41 chord at its fullest, where the committed trace, which has no knot that low, reads 0.85. The figure is his to move; the profile is settled.',
    'The two figures that shape the BODY — the back shoulder\'s hollow and the front scye\'s bearing at SE — are the lounge\'s and are declared, swept and moved there, because they are one drawn shape read once off Diagram 15 and shared by the lounge\'s variations. They cannot be offered here as well: this draft\'s 26 and SE both move, so the window each builds in is not the lounge\'s.',
    'The FRONT EDGE is constructed, not traced. Diagram 15\'s own line was traced and deformed for the lounge; this front is a different shape (2½in of cutaway over fourteen, against the lounge\'s 4¼) so nothing was borrowed, and Diagram 21\'s line was not followed with `plate-follow.py`. Measured against twelve heights of traced ink the construction sits within 0.36in everywhere and 0.16in on average — inside the plate\'s own residuals, but its two bows are fullest at the middle of their chords where the engraver puts his at about a third.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftDinnerPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftDinnerAnnotations(draftDinner(m).points),
  points: (m) => describePoints(DINNER_POINTS, draftDinner(m).points),
  joins: (m) => {
    const { points, edges } = draftDinnerPieces(m);
    return jacketJoinsOf(points as unknown as JacketPoints, edges);
  },
  lapel: (m) => draftDinnerPieces(m).lapel,
};
