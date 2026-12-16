/**
 * The West End S.B. Lounge Jacket, behind the `DraftModule` interface.
 *
 * Pure composition, on `JacketMeasures` — the same eight Diagram 15 and First Course's
 * lounge take, because it is the same garment on the same body. The lounges run off
 * one set of numbers, which is what lets them be laid over each other.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { validateJacket, type JacketMeasures } from '../jacketMeasures';
import { WEST_END_EXAMPLE_MEASURES, WEST_END_POINTS, draftWestEnd, type WestEndPointId } from './westEndLounge';
import { WEST_END_FIGURES } from './westEndLoungeSeams';
import { draftWestEndPieces } from './westEndLoungePieces';
import { westEndJoins } from './westEndLoungeJoins';
import { draftWestEndAnnotations } from './westEndLoungeAnnotations';

/** One drafted point, for the `drawn` spans — short enough to read a span off in one line. */
const at = (m: JacketMeasures, id: WestEndPointId) => draftWestEnd(m).points[id];

export const WEST_END_LOUNGE_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-west-end-sb-lounge',
  name: 'S.B. Lounge Jacket (West End)',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 71, pp. 267–268',
    plate: 'docs/sources/mtoc/west-end-sb-lounge/diagram-71.png',
  },
  note: 'Diagram 15\'s lounge cut FULLER — a deeper scye, a closer back seam, and the two pieces overlapping an inch at the underarm, which the page calls the drape',
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. The page\'s one scale — it calls ½ chest "working" — comes off this' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. ⅙ of it plus 1in at 14, and ½ of it plus 3in in the page\'s own check' },
    { key: 'seat', label: 'Seat', hint: 'Seat girth. Diagram 71 does not use it — the page prints it and never reads it' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH, not a girth: nape to the waist. The page calls it the "fashion waist" and takes it BARE at 2, where Diagram 15 adds ¼in' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom of the coat, taken BARE at 3 — Diagram 15 adds ½in, so this coat finishes ½in shorter on the same tape' },
    { key: 'xBack', label: 'X-back', hint: 'Half the across-back. The page calls it the "half-back" and adds ⅛in at 8 — half a seam, where Diagram 15 adds a whole one and says why' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's. Diagram 71 does not use it, and neither does Diagram 15" },
    { key: 'toCuff', label: 'To cuff', hint: "The sleeve's. Diagram 71 does not use it either" },
  ],
  exampleMeasures: WEST_END_EXAMPLE_MEASURES,
  validate: validateJacket,
  // Everything this draft decided that the page did not print, plus the lapel's edges.
  // One of them is an argument with the engraving over a printed figure — see its `why`.
  figures: [...WEST_END_FIGURES, ...LAPEL_EDGE_FIGURES],
  // The frame of this plate measures true (101.94 px/in across, 101.40 down, worst
  // station 0.070in), so these spans are worth stating as distances. Its small SHAPING
  // figures are not, and none is listed here — the source README has those.
  drawn: [
    { label: '8 from the back construction line  (½-back + ⅛in)', drafted: (m) => at(m, '8').x, plate: 7.97 },
    { label: '18 from the back-seam at 1  (½ chest + 2¾in)', drafted: (m) => at(m, '18').x - at(m, 'BS1').x, plate: 20.71 },
    { label: '14 from 2x  (⅙ waist + 1in)', drafted: (m) => at(m, '14').x - at(m, '2x').x, plate: 6.35 },
    { label: 'A from 13  (¾in)', drafted: (m) => at(m, 'A').x - at(m, '13').x, plate: 0.74 },
    { label: 'A to the top of the back side-seam  (the ¼in "step")', drafted: (m) => at(m, 'SS').x - at(m, 'A').x, plate: 0.29 },
    { label: '13 above the chest line  (2¼in)', drafted: (m) => at(m, '13').y - at(m, '1').y, plate: 2.24 },
    { label: 'the chest line below 0  (½ scale + ½in)', drafted: (m) => -at(m, '1').y, plate: 9.51 },
    { label: '26 below 25  (1in)', drafted: (m) => at(m, '25').y - at(m, '26').y, plate: 1.1 },
    // Three of the six the plate and the page disagree about, printed so the disagreement
    // is on the table rather than in a comment. Of the other three, the drop at 20 is a
    // slider, the dart suppression is on the open list, and 15's 7in is drawn 7.19; all
    // six are in the source README.
    { label: '22 from 14  ("about" 1⅛in)', drafted: (m) => at(m, '22').x - at(m, '14').x, plate: 1.41 },
    { label: 'the front dart, forward of B  (2¼in)', drafted: (m) => at(m, 'FD').x - at(m, 'B').x, plate: 2.74 },
    { label: '17 from 16  (⅙ scale + ¾in)', drafted: (m) => at(m, '17').x - at(m, '16').x, plate: 3.86 },
    // The lapel, which the page shapes with one guide and one drop. The plate draws the
    // crease and draws it dead straight, so these two ARE evidence.
    { label: 'the crease head, in front of the neck point', drafted: (m) => at(m, 'CH').x - at(m, 'NP').x, plate: 0.9 },
    { label: 'the step, below 27  (¾in)', drafted: (m) => at(m, '27').y - at(m, 'LS').y, plate: 0.94 },
  ],
  open: [
    'THE FOREPART SHOULDER IS RULED STRAIGHT, where Diagram 15\'s and the morning coat\'s are rounded by what their backs are hollowed (the tailor: "the front shoulder should have a similar curve to the back curve"). Left straight here because THIS draft\'s back shoulder is a ruled line too — "Join 7–12 for the shoulder-seam", and the plate\'s own ink agrees to 0.06in — so there is no hollow for a round to answer. The engraving does draw 0.08in of round on the front, by a method that reads Diagram 15\'s traced 0.10in hollow as 0.18: worth the tailor\'s eye before it goes in.',
    'THE SCYE AT 21. "curve the scye ½″ inside this point" — inside the FOREPART, whose cloth lies in front of the armhole here, so the curve passes the printed ½in in front of 21: the side the plate draws it (⅓ to ½in in front), and the reading the tailor confirms against the diagram. Read into the armhole, it draws the scye an inch too small. The magnitude is the printed ½ against a drawn ⅓; `scyeAt21` is the slider.',
    'THE FRONT SCYE IS ONE FAIR CURVE, 20 → SF → SR → SB → SE, bowed ½in off the 20→SF chord as the plate draws it and as Diagram 15 prints its 29, with the base 1.4in behind 21 where the plate draws it lowest. Its two end directions are the only ones pinned: 35° off plumb arriving at SE, read off the plate\'s first 45 rows below 13, and 35° leaving 20 — a GUESS, `scyeLeaving20`: the bearing at which the run leaves the shoulder point with no curvature, the ruler lifting there, where the plate\'s own rows read 32° ± 4 through ink the shoulder seam merges into. The shoulder crossing is reported at 5.5° and not pinned.',
    'THE DROP AT 20 — SETTLED by the tailor: the front shoulder is dropped the USUAL amount from 20, the house\'s ½in, where the page prints ⅛in; the plate draws 0.44in, siding with the usual figure. The ⅛ stands verbatim in the point\'s `book:`. Slider: `shoulderDropAt20`.',
    'THE FRONT DART at 2¼in forward of B is drawn 2.74in forward, and 22 at "about" 1⅛in from 14 is drawn 1.41in. Both printed figures are what is drafted; both drawn ones are half an inch and a quarter inch out, on a plate whose frame is true to a tenth.',
    'THE DART SUPPRESSION, "about ⅜″, or according to taste" — the page hands it back in the same sentence. Drawn 0.65in at the front dart and 0.73in at the under-arm one. At ⅜in each the page\'s own waist check leaves 2¼in of plain ease over the half waist, which is a lot even for a drape coat; at the drawn widths it leaves 1⅝in. Which?',
    'THE BACK SEAM below the waist is not one ruled line — "through 2x to the bottom" names the run\'s stations. Per the tailor, "the center back seam on this flares out a little", and traced row by row it comes back toward the construction line by 0.18in between 2x and the hem, 0.10 against the drawn construction line, which drifts the same way. Drafted at 0.15 (`backSeamFlareAtHem`). Produced straight from 0 through 2x instead, the seam puts its bottom ½in forward and 15 and 23 with it',
    'THE SIDE SEAMS, per the tailor: the forepart\'s is 13–10–22–23 and the back\'s runs from the ¼in step beyond A through 14 to 15, so the two pieces OVERLAP an inch at the underarm, which is the drape. BOTH pieces carry the usual ¼in step, per the tailor: the back\'s beyond A, and the forepart\'s at 13 — its scye ends at SE, a step in front of its own seam top, as both of Diagram 15\'s pieces do. Above the waist the back seam is construction, per the tailor\'s two shape calls — flare over the blade, never concave below it: plumb off the step, bowing back and easing upright to arrive plumb at 14 (about 0.18in proud of its chord at the fullest, the backmost point AT the waist). BELOW THE WAIST both seams are curves read off the plate\'s rows: the back\'s stands 0.25in off its 14→15 chord at the fullest (`backHipSpring`) and arrives at 15 3° behind plumb, and the forepart\'s leaves 22 11° behind plumb (`forepartSeamLeaving22`), hollowed about ¼in; the two cross about 5in below the waist. The blade\'s fullness above the waist comes out of the two plumb ends and is not traced against the drawn ink — is it right?',
    'THE LAPEL IS "as shown" AND NOTHING ELSE. The page gives the gorge one guide (27) and the step one drop (¾in below 27) and shapes nothing. What settles the rest is the ENGRAVING, which draws the crease line and draws it dead straight — a line fitted to eleven of its own rows is right to 0.009in over twelve — and draws the lapel\'s top edge straight from LN to the step, with the collar notch 1⅝in back from the step, to 0.006in over three. The crease\'s foot is FE, where the drawn one meets the drawn front edge within 0.07in of the waist; its head is a collar-stand in front of the neck point, level with it, which is Diagram 15\'s own rule in this same book and which the drawing puts 0.23in behind. Both are sliders. So is the button-two: "The style is button-two" and no positions, and the drawn rings sit 0.56in and 3.90in below the waist.',
    'THE GORGE ARRIVES ON THE LINE TO 27. "27 … is used as a guide for the run of gorge" is the line the run arrives at LN on — LN sits on the near-level line toward 27 — so the gorge leaves the neck point steeply and sags about 0.4in below its chord, as the engraving draws it. Read as the DEPARTURE at the neck point instead, it bows the run 0.3in the other side of the chord and cannot be built beside the drawing; the tailor checks this reading against the diagram. `gorgeHollow` is the slider.',
    'THE FRONT CORNER IS CUT AWAY, as Diagram 15\'s is: "The fronts have a gradual curve below the lower button", and the round is the ENGRAVING\'S OWN DRAWN LINE — traced with plate-follow.py and deformed onto the draft between FE and 23, clipped at the book\'s hem line (`westEndLoungeFromPlate.ts`), the same instrument Diagram 15\'s front edge uses. It blends into the hem tangent, per the tailor ("a bigger curve at FH"), and FH — where it settles onto the hem, 3.4in behind 26 — is COMPUTED from the trace, so it has no slider. A clothoid cannot make this turn and arrives at FH with a kink.',
    'THE BACK NECK is not shaped by this page at all — it never even says to shape it. The sag is traced off the drawn neck at 0.27in, which is DEEPER than the run can be built: the tangent at 0 is pinned square to a back seam that leans forward, and the whole window is 0.12in to 0.235in. Committed at the top of it.',
    'THE POCKET is the tailor\'s over the page\'s one sentence — "Side pockets are jetted, with flaps." 6½in mouth, parallel to the hem, its front end 2½in in front of the front dart\'s line — the house\'s ½in moved forward 2in on the tailor\'s instruction for this coat, the direction the engraving also draws (its mouth\'s front end 1.6in in front of its own dart) — with Diagram 15\'s flap figures; the height is the plate\'s 3in below the waist, read the way the buttons are. Both darts die on it.',
    'THE DART ANGLES are the tailor\'s: the under-arm dart runs from the pocket mouth ALL THE WAY TO SB, the base of the scye — its tip is SB itself, as Diagram 15\'s hangs from its own scye bottom, and the plate\'s drawn axis produced very nearly reaches it — its front leg on the 16→B guide at the waist; the front dart POINTS TOWARDS THE CHEST, its axis leaning forward to aim at the chest line. How far in front of its own waist station it aims is a guess off the plate\'s ink, about 0.3in: `FRONT_DART_AIM_AHEAD_AT_CHEST`.',
    'THE ⅛in AT 8. The page adds it to the half-back and says nothing; Diagram 15 adds a whole seam to the same measure and says why ("the centre back seam is sewn in the mark"). This page ALSO calls its back seam sewn in the mark. Is the ⅛ meant as half of that seam, or as something else?',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftWestEndPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftWestEndAnnotations(draftWestEnd(m).points),
  points: (m) => describePoints(WEST_END_POINTS, draftWestEnd(m).points),
  joins: (m) => westEndJoins(m),
  lapel: (m) => draftWestEndPieces(m).lapel,
};
