/**
 * The Morning Coat, behind the `DraftModule` interface.
 *
 * Pure composition, as every module here is. It takes `JacketMeasures` unchanged — the
 * eight measures p. 133 prints are p. 95's eight, in the same order and on the same two
 * scales — so the body-coat costs nothing at this boundary.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { validateJacket, type JacketMeasures } from '../jacketMeasures';
import {
  MORNING_COAT_EXAMPLE_MEASURES,
  MORNING_LAPEL_FIGURES,
  MORNING_POINTS,
  draftMorningCoat,
  type MorningPointId,
} from './morningCoat';

/** The book's own worked example, p. 133 — declared beside the point table it is drafted by. */
export { MORNING_COAT_EXAMPLE_MEASURES };
import { MORNING_COAT_FIGURES } from './morningCoatSeams';
import { draftMorningCoatPieces, sidebodyOpening } from './morningCoatPieces';
import { morningCoatJoins } from './morningCoatJoins';
import { draftMorningCoatAnnotations } from './morningCoatAnnotations';

/** One drafted point, for the `drawn` spans — short enough to read a span off in one line. */
const at = (m: JacketMeasures, id: MorningPointId) => draftMorningCoat(m).points[id];

export const MORNING_COAT_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-morning-coat',
  name: 'Morning Coat',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 27, pp. 132–136',
    plate: 'docs/sources/mtoc/morning-coat/diagram-27.png',
  },
  note: "MTOC's body-coat — \"a Frock Coat with the tails cut away\": four pieces a side, a fashion waist ¾in below the natural one, and a skirt seamed on at it",
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. Both scales come off this — see jacketMeasures.ts' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. Applied once, from 5 to 28, on the NATURAL waist line' },
    { key: 'seat', label: 'Seat', hint: 'Seat girth. Diagram 27 does not use it: 34 is a flat 1in. p. 136 gives a prominent-seat rule that would — ¹⁄₁₂ half seat less ½in' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH, not a girth: nape to the natural waist. Plus ¼in for 2; the FASHION waist is ¾in below that' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom of the skirt. Plus ½in for 4' },
    { key: 'xBack', label: 'X-back', hint: 'Half the across-back. Plus ONE SEAM at 11 — the upper part of centre back is sewn in the mark' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's. Diagram 27 does not use it" },
    { key: 'toCuff', label: 'To cuff', hint: "The sleeve's. Diagram 27 does not use it either" },
  ],
  exampleMeasures: MORNING_COAT_EXAMPLE_MEASURES,
  validate: validateJacket,
  // The twelve seam figures this draft decided, the four its LAPEL hangs off, and the
  // shared rule for where a lapel edge is fullest. Four of the twelve are `guessed`.
  figures: [...MORNING_COAT_FIGURES, ...MORNING_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES],
  // Diagram 27's plate measures true — the source README has nineteen spans that prove
  // its frame — so these are worth stating as distances.
  drawn: [
    { label: '1 -> 21  (the construction frame)', drafted: (m) => at(m, '21').x - at(m, '1').x, plate: 20.71 },
    { label: '19 -> 20 (2¼in)', drafted: (m) => at(m, '20').x - at(m, '19').x, plate: 2.27 },
    { label: '20 -> 22 (⅙ working scale + ½in)', drafted: (m) => at(m, '22').x - at(m, '20').x, plate: 3.55 },
    { label: 'chest line -> natural waist line', drafted: (m) => at(m, '1').y - at(m, '2').y, plate: 7.61 },
    { label: '23 -> C  (the collar stand)', drafted: (m) => at(m, 'C').x - at(m, '23').x, plate: 1.04 },
    { label: '37 below the fashion waist line (⅝in)', drafted: (m) => at(m, '3').y - at(m, '37').y, plate: 1.05 },
    { label: '39 from 36 (about 12in)', drafted: (m) => at(m, '39').x - at(m, '36').x, plate: 12.33 },
    {
      // The book's own ¼in, and a consequence here rather than an input: both seams take
      // the blade seam's scoop and NX stands ⅝in in front of N — see morningCoatSeams.ts.
      label: 'the sidebody\'s rear seam, opened at NX (¼in)',
      drafted: (m) => {
        const { points, edges } = draftMorningCoatPieces(m);
        return sidebodyOpening(points, edges);
      },
      plate: 0.21,
    },
  ],
  open: [
    'HOW IS IT SEWN? The coat is cut across at the waist, and the assembly is read off the plate rather than told: the BACK runs full length and is NOT cut at the waist, its tail a 2in strap plumb down from 5X to the bottom line; the sidebody and the forepart stop at the waist seam; the skirt hangs from that seam. What the skirt\'s back edge (32-35-36) is sewn to is the part that needs saying out loud. The two edges are within half an inch of the same LENGTH — 23.4in of skirt against 23.75in of tail — but not the same line: the tail is plumb and the skirt\'s edge slants 2.9in inward, so the skirt has to swing as it is sewn on, which is how a body-coat skirt is set. p. 133\'s "pockets in the pleats" go at the top of that seam. Is that the order, and does the skirt swing?',
    'THE TAIL IS A 2in STRAP, AND ITS HEM HAS NO STATED DEPTH. The page never describes the back below the waist. The engraving draws it DASHED — plumb down from 5X, with a dashed hem squared back from its foot to 6 — and against the drawn centre back it holds a constant width at ten heights: 2.08, 2.13, 2.07, 2.09, 2.03, 2.02, 2.00, 2.00, 1.99, 1.97. So it carries 5X\'s own "2″ from 5" the whole way down. Two heavy lines do converge at 6 — the centre back seam and the SKIRT\'s back edge, which is drawn ACROSS the tail rather than sewn along it — and read as the tail they would taper it to a point; the tailor reads the dashed line as the tail. What is still open is the hem: 2in of edge the book gives no turning for, drafted at Ch X\'s ¼in like everything else. How deep should it be?',
    'THE WAIST AMOUNTS DO NOT ADD UP, AND THE PLATE AGREES WITH THE TEXT. 27-28 is 1¾in of surplus; "just under half" at each of the two vertical seams is 1.68in and the dart at R takes ½in more, so 2.18in is suppressed. The coat finishes 0.43in tighter in the half-waist than 28 marks it — 0.86in on the girth. The engraving draws all three amounts (0.87, 0.82, 0.54), so this is the book\'s own draft. Should the ½in at R be INSIDE the two shares rather than on top of them?',
    'THE ⅝in AT 37 IS THE ONE SPAN THIS PLATE MISSES. "37 is ½″ out from the centre line and ⅝″ below the level of the fashion waist line" — the drawing puts it 1.05in below, four tenths outside this plate\'s own ±0.2in scatter and its worst disagreement anywhere. 42 is placed off 37 and comes back right, so the two move together and only the drop is in question. The text is drafted; is ⅝in right, or is the engraving?',
    'R AND S ARE PLACED OFF THE PLATE, BECAUSE THE BOOK PLACES THEM NOWHERE. It gives R its intake ("about ½″") and S its alternative ("¼″"), and marks both on the drawing without a word about where. R is drafted 0.44in in front of 19 and S 2.16in in FRONT OF 20, both measured, S where the tailor reads the cut line\'s angle off the drawn piece. R runs 3½in above the natural waist line and dies ON the waist seam: the drawn legs have met a third of an inch below the waist line and the seam passes under that, so the dart is the forepart\'s and none of it runs into the skirt.',
    'THE ALTERNATIVE DART ARRANGEMENT IS DRAWN AND NOT PERFORMED. "If preferred, a ¼″ dart can be taken out at R and a front dart of ¼″ taken at S… the pattern will be cut along the line from S and pleated over in the scye between 20 and 26." That is `slashRotate.ts`\'s manipulation, which Müller\'s waistcoat does and no MTOC draft here does. The cut line is drawn on the forepart so it can be seen; nothing rotates.',
    'THE SMALL SKIRT DART IS NOT DRAFTED EITHER. "It is sometimes an advantage to take out a small dart in the skirt section, just below 29–30. This should be about ½″." The page offers it and does not draw it, and p. 136 says the skirt\'s waist edge is meant to be a little the longer either way — "if the dart is not used, a little more of the skirt can be eased in here". `morningCoatPieces.ts#waistSeamLengths` measures the two sides and the test asserts p. 136\'s check on them. The dart at R contributes nothing to it: its point is on the seam, so it is shut before the seam reaches it.',
    'THREE OF THE SHAPE FIGURES ARE GUESSES, and each ships at its first honest value with a slider under it rather than being settled here. They are: THE BACK SHOULDER, hollowed by a tenth (Diagram 15\'s traced figure, not this page\'s); THE FRONT SCYE at the step, 20° off plumb (Diagram 15 measured 40° at the same place and this underarm cannot be built that flat); and THE FOREPART\'S WAIST SEAM, dipping by 0.12in (the book describes the sidebody\'s bottom and never this one). The other thirteen seam figures and the seven lapel figures are READ off the plate: the blade seam scoops 0.72in off its chord, the sidebody\'s rear seam 0.95in, the lapel\'s round is 0.75in against the lounge\'s 0.43in, and the gorge is 0.45in. THE SIDEBODY\'S BOTTOM, traced at nine columns, leaves 32 LEVEL and hangs 0.27in below its own chord. THE CUT-AWAY BELOW THE BUTTON is a line and not a figure: traced at nine heights between the two drawn dots it is straight to within 0.024in. Are the three guesses right?',
    'THE CHEST DART IS OPENED HERE AND SHUT IN DIAGRAM 15. What the engraving cuts below the gorge\'s end is not a notch — a peaked lapel has none — but a chest dart: a V half an inch wide at the gorge, 2½in deep, leaning back 0.31in per inch, with the lapel\'s top edge leaving its front leg. Diagram 15 draws the same dart in the same place and leaves it a bare line — "a small dart is taken out, as shown; it is not opened—seamed only" — and this page draws it open, so the forepart\'s ring walks down one leg and up the other. Is half an inch right, and should Diagram 15\'s be opened too?',
    'THE ARMHOLE BREAKS ABOUT NINE DEGREES AT THE SHOULDER SEAM, AND THE DRAWING BREAKS IT TOO. Leaving 25 along its own 25-26 chord puts an INFLECTION in the hollow — the run bends forward out of the shoulder point and back again at SH, an S in an armhole, which the tailor reads off the drawn piece. Traced, the drawn run leaves 25 at 31.4 degrees off plumb and stands 0.64in off its chord where the page says "hollowing about ½″". Carrying the back scye\'s arrival at 15 across the seam instead — the lounge\'s construction, and the one that keeps an armhole from cornering where it is sewn edge to edge — gives 23.4 degrees, which is too flat to reach the half inch without the S coming back. So the trace wins and the seam carries the break; the drawing has one of about the same size. Should the hollow be the drawn 0.64in rather than the book\'s half, which would let more of the corner be carried?',
    'H IS DRAWN ABOVE THE LINE THE PAGE PUTS IT ON, AND D PAYS FOR IT. "Place one arm of the square at 23 and move the angle back ¾″ to H" — the engraving draws the dot 0.66in back from 41 and 0.16in ABOVE it, a rise the sentence does not mention. The ¾in is drafted, as a printed figure always is. The cost lands on D: square to H→23 outright the arm runs 16.7° below the horizontal and D comes out 0.37in low, which the tailor read off the drawn piece as half an inch. The drawn D is 5.00in from the drafted H — the book\'s figure exactly — at 12.5°, so `dOffTheSquare` opens the arm by the 4.2° between them. Should H carry the rise instead, and the square then be taken literally?',
    'THE LAPEL IS PEAKED AND ENTIRELY STYLE. "Shape and width of the lapel are largely matters of style and taste", and the only figure the page gives is a check: "the width of the lapel at the position of D is 4″ from the crease line, C–42". The peak is drafted from the plate — 12.8in up the crease from 42, standing 4.2in off it — and D is the book\'s own construction (5in from H, square to H-23), which the drawing confirms to a tenth of an inch. Read that way its three peaked-lapel spans sit beside Diagram 21\'s: a top edge of 3⁷⁄₁₆in against the dinner jacket\'s 3³⁄₁₆in, a corner ⅞in off the crease against 2in, and 3¹¹⁄₁₆in down the crease against 4¹⁄₁₆in.',
    'THERE IS NO SIDE POCKET TO PLACE. "There is usually an outside breast-pocket, and there are pockets in the pleats" is the whole of what p. 133 says, and Diagram 27 draws neither. The pleat pockets are a making-up matter; the breast pocket has no position in the book and none is invented here.',
    'THE CENTRE BACK IS DRAFTED NET FOR ITS WHOLE LENGTH, and the book says "(The UPPER PART of centre back is sewn in the mark.)" — a sharper statement than Diagram 15\'s, and one that may mean the seam below the waist is an ordinary ¼in seam. It is drawn as one edge, so it carries one allowance; should the lower half carry a turning?',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftMorningCoatPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftMorningCoatAnnotations(draftMorningCoat(m).points),
  points: (m) => describePoints(MORNING_POINTS, draftMorningCoat(m).points),
  joins: (m) => morningCoatJoins(m),
  lapel: (m) => draftMorningCoatPieces(m).lapel,
};
