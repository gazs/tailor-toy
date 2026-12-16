/**
 * The Single-Breasted Blazer, behind the `DraftModule` interface.
 *
 * Composition over the same `JacketMeasures` as the lounge, the reefer and the hacking —
 * the same eight measures and the same two scales — with this page's own worked example,
 * which is two inches bigger in the chest and an inch longer than the lounge's.
 *
 * The `note` and the first entry of `open` both say the same thing on purpose: **the
 * engraving is not drawn to this page's measures**, so the overlay will not register
 * until the viewer's measures are set to the lounge's. It is the first thing anybody
 * looking at this draft against p. 111 will notice, and it is a finding rather than a
 * mistake in the reading.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { validateJacket, type JacketMeasures } from '../jacketMeasures';
import { BLAZER_EXAMPLE_MEASURES, BLAZER_LAPEL_FIGURES, BLAZER_POINTS, draftBlazer } from './singleBreastedBlazer';
import { BLAZER_JACKET_FIGURES } from './blazerSeams';
import { draftBlazerPieces } from './blazerPieces';
import { draftBlazerAnnotations } from './blazerAnnotations';
import { jacketJoinsOf } from './loungeJacketJoins';
import type { JacketPoints } from './loungeJacket';

export const BLAZER_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-single-breasted-blazer',
  name: 'Single-Breasted Blazer',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 20, pp. 110–112',
    plate: 'docs/sources/mtoc/single-breasted-blazer/diagram-20.png',
  },
  note:
    'The lounge cut easy and ample: patch pockets without flaps, one dart instead of two, a button-three front ' +
    'rolling to 2¼in below the chest line, and a centre back seam marked straight down the construction line for ' +
    'a striped cloth. ITS PLATE IS DRAWN ON THE LOUNGE\'S BODY, not on the 38in chest this page prints',
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. Both scales come off this — see jacketMeasures.ts. The book works 38in here, two more than the lounge' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. Applied once across both pieces, from 5 to 32, plus 2½in as in the lounge — and with a whole back the ½in between 2 and 5 stays in the coat' },
    { key: 'seat', label: 'Seat', hint: 'Seat girth. Used once, at 34: the difference between the ½ chest and the ½ seat' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH, not a girth: nape to the natural waist. Plus ¼in for 2' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom of the coat. Plus ½in for 4. The book works 30in; the engraving is drawn at 29' },
    { key: 'xBack', label: 'X-back', hint: 'Half the across-back. Plus ONE SEAM at 12 — the centre back seam is sewn in the mark' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's. Diagram 20 does not use it" },
    { key: 'toCuff', label: 'To cuff', hint: "The sleeve's. Diagram 20 does not use it either" },
  ],
  exampleMeasures: BLAZER_EXAMPLE_MEASURES,
  validate: validateJacket,
  // The two that shape the BODY — the back shoulder's hollow and the front scye's bearing
  // at SE — are the lounge's, declared there. This draft takes their committed values and
  // declares what is its own: the gorge's hollow, the lapel's round and style figures,
  // the front edge's round, and the patch.
  figures: [...BLAZER_JACKET_FIGURES, ...BLAZER_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES],
  open: [
    'THE ENGRAVING IS NOT DRAWN TO THIS PAGE\'S MEASURES, and it is the first thing to know before judging any figure against it. p. 110 prints a 38in chest and a 30in full length; Diagram 20\'s construction grid is the LOUNGE\'s 36in and 29in — six horizontals fit the lounge\'s heights within 0.06in, 1→22 is drawn 20.62in against this page\'s 21.75, and 11→20 is 4.58 against 4.75. The FRONT, the POCKET and 41 are this draft\'s own and they land on the drawing; three body points (7, 23, 40) are drawn at Diagram 15\'s figures rather than at this page\'s. Read as: the engraver reused the lounge\'s body and redrew the front, the pocket and the back seam. The text is followed throughout, as the precedence rule says; to lay the draft over the plate, set the measures to the lounge\'s.',
    'THE KEPT READINGS QUOTE THE LOUNGE\'S WORKED EXAMPLE, not this one\'s. Every point this draft does not replace carries Diagram 15\'s own record verbatim — the book: line is the same sentence on both pages, but the arithmetic worked through in the reading is a 36in chest\'s: "9in on the book\'s figures" at 1 is 9⅓ here, "20¾in from 1" at 22 is 21¾, "4½in in front of 11" at 20 is 4¾, and every "drawn …" is a measurement off Diagram 15\'s plate rather than this one\'s. The COORDINATES in the table are this draft\'s; the prose beside them is the parent\'s. This is the first variation in the chapter cut on a different body, which is why it is the first to say so.',
    'THE PAGE OFFERS TWO BACKS AND THIS DRAFT CUTS THE STRIPED ONE. "When the blazer is being cut from a material with a very prominent design (as the one shown here), it is better to mark the centre back-seam straight down in the construction line, as shown from 0 to 4. If the material is plain, or if the figure requires it, the contour of the lounge back-seam may be followed, as indicated by the dash lines 1-5-6." The plate draws the striped cloth and the straight seam solid, so the straight back is the model; 5 and 6 stay in the table as the tape\'s start and the dashed alternative. The half inch that leaves in the coat is the page\'s own note — "the ½″ existing between 2 and 5 need not be calculated when measuring up the ½ waist. The little extra ease will be an advantage in this type of garment" — and `blazerEase` measures the waist from the back line because of it. WHETHER THE PLAIN-CLOTH BACK SHOULD BE A SECOND VARIANT is open.',
    'THE UNDER-ARM DART IS A FLAT ½in AND THE WAIST DOES NOT COME TO A ROUND FIGURE. "An under-arm dart (½″) is taken out at 38. No front dart need be adopted in a garment of this type." The lounge\'s dart takes exactly what is left between E and 30 once the side seam has had two thirds of the surplus, so its coat closes on ½ waist + 2in to the thousandth; this one takes half an inch whatever is left and the remainder stays as ease. The draft table prints what that gives. E and 33 are still drafted the lounge\'s way, because this page prints those instructions unchanged.',
    'THE SCYE\'S ½in BOW AT 29 IS CARRIED FROM THE LOUNGE. p. 112 says only "Strike a guide line from 26 to 27 and shape the scye round to the ‘step’ at 18, as indicated" — the same chord, and no 28 or 29 named, where p. 95 marks 28 half-way along it and bows ½in to 29. The chord and the "as indicated" are taken as the lounge\'s construction; Diagram 20 draws the lounge\'s scye. The same sentence also drops the lounge\'s "and on to ⅜″ below the step", and that ⅜in is the ease worked into the back between 18 and the balance mark — kept, because the page still asks for balance marks.',
    'HOW HIGH THE DART IS SUPPRESSED IS THE LOUNGE\'S ¼in. This page gives no height at all, where p. 97 says "a little above the waist line at 38". Diagram 20 draws the pair of dots 0.10in above its waist line and Diagram 15 drew its own 0.29in above, so the drawing would say lower and the parent draft says ¼in. Carried, and flagged.',
    'THE GORGE HOLLOW IS A GUESS, as it is on every coat in this chapter. p. 112 gives the gorge its direction and nothing else — "connect H and 24, place angle of square at H, as a guide line for shaping the gorge" — and says nothing about how hollow the run between 24 and the notch is. Committed at 0.42in off that chord, which is what a flat start at 24 draws on this draft\'s own gorge corner (the lounge\'s same construction gives 0.376 and the hacking\'s 0.426). It has a slider.',
    'THE LAPEL IS ENTIRELY THE PLATE\'S. "Shape the lapel and front edge, as indicated" is all the page says, where the lounge\'s gives 4in at the top. Measured off Diagram 20: the gorge corner 2.27in in front of 24 and 2.61in below it (the lounge\'s 3.31 and 2.65), the lapel point a quarter inch BEHIND the break rather than in front of it, and the top edge falling 0.11in per inch. Square to the crease line that is a 3in lapel against the lounge\'s 3½. All four have sliders.',
    'THE LAPEL EDGE\'S ROUND IS THE DRAWN 0.22in, NOT THE TAILOR\'S UPLIFT. On the lounge the tailor took 0.43 where the plate drew 0.26, on the reefer page\'s own argument that "the finished edge of the lapel should be almost dead straight; this could not be accomplished if the round were not added". Nobody has yet said whether this 8¼in roll wants the same uplift; the drawn figure is committed and it has a slider.',
    'THE PATCH\'S SHAPE IS THE TAILOR\'S, ITS PLACING THE BOOK\'S. The page gives a depth ("about 8″ to 8½″") and a height ("the bottom of pocket is about 2″ above M") and nothing else — no width, no shaping. The tailor: "the patch pocket top and bottom should be parallel to the bottom hem. the front line of the patch pocket should be horizontal. the back should kick out maybe an 1in." So the mouth is the trade\'s 6½in parallel to the hem, the front edge hangs PLUMB (read as what "horizontal" means here — square to the level, not to the sloping mouth, which makes the patch a parallelogram like the hacking\'s slanted flap), and the PATCH BACK KICK is an inch against a flap\'s quarter. The "maybe" is the tailor\'s own, so it is a slider. Diagram 20 draws 6.33in of mouth, 7.63in of depth, both bottom corners turned on about ½in — and no kick at all, which is where the ruling and the drawing part.',
    'THE OUTSIDE BREAST POCKET IS NOT DRAFTED. "It is usual for an outside breast pocket to be added, the same style as the side pockets." Usual is not a construction and Diagram 20 draws none, which is how the hacking\'s ticket pocket is treated on the same grounds.',
    'THE BUTTONS ARE THE LOUNGE\'S FIGURES ON THIS PAGE\'S MODEL. "…is made to button three" is the whole of it: no pitch, no height, and Diagram 20 draws no rings at all where Diagrams 15 and 19 draw theirs. So the top button is half an inch below 41 and the three are 4⅛in apart, both carried from the lounge, on a break that is itself ¾in higher than the lounge\'s.',
    'THE FRONT EDGE IS ONE HIP CURVE WITH A TIGHT ROUND INTO THE HEM, AND ALL OF IT IS THE TAILOR\'S BUT THE TWO ENDS. Three rulings: "F - M - 35 are on a straight line. the front curve starts to curve a good 1 1/4in before 35"; "the front curve is drawn as a single continuous smooth curve (the shape of a hip curve) from 41 to the point you labelled RD"; and "make the connection at RD into a tight curve." So WHERE THE FRONT EDGE MEETS THE HEM is 1¼in back from 35, the hem is the book\'s straight line up to it, and above it the edge is one run in three stretches with no corner in any of them: the page\'s two figures at 41 and the waist, plumb at the waist as the engraving draws it, then a pure clothoid off zero curvature — the hip curve — and then THE ROUND INTO THE HEM at a 1¼in radius, tangent to the sweep above and the hem below. It follows the drawing closely through the middle (0.7° off plumb an inch under the waist against a drawn 3°, 9.1° at the seat line against 9°, 18.6° three inches up from the bottom against 19°) and parts from it only at the bottom, where the ruling puts the hem crossing 6½in later than the engraving does. The round\'s radius is the trade\'s, read twice: the front-edge ruler from the tailor\'s own school is tightest at 1.257in, and the lounge\'s traced front edge rounds at about 1.2in. WHAT IS LEFT: the lapel\'s own edge arrives at 41 leaning 3.6° back where this run leaves it leaning 4.2° forward, so the break carries a 7.8° corner. The lounge\'s own front carries 10.2° at the same point, so the chapter is consistent about it, but nobody has ruled on whether it should be there at all.',
    'THE WORKING SCALE IS ⅓ CHEST + 6 AND THE BOOK OFFERS TO ROUND IT. "(In a case of this kind, when the garment is to be cut on easy lines, 19″ may be taken as the working scale.)" — 18⅔ against 19. The derivation is used as printed — ⅓ chest + 6, which is 18⅔ at 38in where the page prints 18¾; the licence would move 1, 7, 17, 23 and 40 by a sixteenth to an eighth apiece. A scale offered to be fudged is rare.',
    'THE PAGE PRINTS THE WORKING SCALE AS 18¾in, AND ⅓ OF 38 PLUS 6 IS 18⅔in. The draft uses 18⅔, so 1 is 9⅓in below 0 where the page\'s printed figure gives 9⅜. Is the printed 18¾ the page rounding to the quarter, or a figure the cutter is meant to use?',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftBlazerPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftBlazerAnnotations(draftBlazer(m).points),
  points: (m) => describePoints(BLAZER_POINTS, draftBlazer(m).points),
  joins: (m) => {
    const { points, edges } = draftBlazerPieces(m);
    return jacketJoinsOf(points as unknown as JacketPoints, edges);
  },
  lapel: (m) => draftBlazerPieces(m).lapel,
};
