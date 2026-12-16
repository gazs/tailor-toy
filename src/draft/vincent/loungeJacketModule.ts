/**
 * The Vincent lounge behind the `DraftModule` interface.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { dist } from '../bookGeometry';
import { VINCENT_LOUNGE_EXAMPLE_MEASURES, validateVincentLounge, type VincentLoungeMeasures } from './loungeMeasures';
import { VINCENT_JACKET_POINTS, VINCENT_LOUNGE_FIGURES, draftVincentJacket, type VincentJacketPointId } from './loungeJacket';
import { VINCENT_SHAPE_FIGURES } from './loungeJacketSeams';
import { draftVincentJacketPieces } from './loungeJacketPieces';
import { vincentJacketJoins } from './loungeJacketJoins';
import { draftVincentJacketAnnotations } from './loungeJacketAnnotations';

const at = (m: VincentLoungeMeasures, id: VincentJacketPointId) => draftVincentJacket(m).points[id];

export const VINCENT_LOUNGE_JACKET_MODULE: DraftModule<VincentLoungeMeasures> = {
  key: 'vincent-lounge-jacket',
  name: 'S.B. Lounge (Vincent & Iley)',
  source: {
    book: 'vincent',
    bookTitle: "A Beginner's First Course in Cutting, Part I (W. D. F. Vincent and J. T. Iley)",
    at: 'Lessons 12–14, pp. 24–31 — "The Lounge System in Brief", p. 30, on the plate on p. 31',
    plate: 'docs/sources/vincent/lounge-jacket/plate-p31.png',
  },
  note: "The Tailor and Cutter Elementary Class's lounge, by CPG's author: a direct-measure system — depth of scye, across back and across chest taken on the figure, the neck and shoulder points found by the front-shoulder and over-shoulder sweeps. Two pieces, an underarm cut, button two",
  fields: [
    { key: 'breast', label: 'Breast', hint: 'Breast girth. Used at 20½ (half + 2½in), the neck widths and the back waist' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. Half plus 2½in, measured across the cloth to 20½ at the waist' },
    { key: 'scyeDepth', label: 'Depth of scye', hint: 'Nape to the level of the bottom of the armpits, on the back seam — measured' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'Nape to the natural waist. A length' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom of the coat, taken bare' },
    { key: 'xBack', label: 'Across back', hint: 'Half back. Plus ½in for two seams on line 5, plus ⅞in on line 3, both from the back seam' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's" },
    { key: 'toCuff', label: 'Full length of sleeve', hint: "The sleeve's" },
    { key: 'frontShoulder', label: 'Front shoulder', hint: 'Nape over the front of the shoulder to the bottom of the armhole. Swept from 12½ less the back neck, and from 20½ an inch more' },
    { key: 'overShoulder', label: 'Over-shoulder', hint: 'Centre back at the scye, up over the shoulder, down to the scye level in front. Less A → B, swept from 1½ above 12½' },
    { key: 'xChest', label: 'Across chest', hint: 'Half. Measured back from 20½ to fix the front of scye, 12½' },
  ],
  exampleMeasures: VINCENT_LOUNGE_EXAMPLE_MEASURES,
  validate: validateVincentLounge,
  figures: [...VINCENT_LOUNGE_FIGURES, ...VINCENT_SHAPE_FIGURES, ...LAPEL_EDGE_FIGURES],
  // What p. 31 draws, through its committed frame (101.7 px/in across, 99.8 down, proved off
  // the lines O, 9, 17, 32 and the breast line's tick).
  drawn: [
    { label: 'X -> Y (1/12 breast − ½in)', drafted: (m) => at(m, 'Y').x - at(m, 'X').x, plate: 2.46 },
    { label: 'Y -> Z (1/12 breast + ¼in, "3¼ in this case")', drafted: (m) => dist(at(m, 'Y'), at(m, 'Z')), plate: 3.29 },
    { label: '9 -> 12.5 the front of scye', drafted: (m) => at(m, '12.5').x - at(m, '9').x, plate: 12.85 },
    { label: 'SS -> U the cut\'s top, 3in in', drafted: (m) => at(m, 'U').x - at(m, 'SS').x, plate: 2.9 },
    { label: 'UB -> UF the cut at the waist (¾in)', drafted: (m) => at(m, 'UF').x - at(m, 'UB').x, plate: 0.74 },
    { label: '20.5 -> 22 the button stand (1½in)', drafted: (m) => at(m, '22').x - at(m, '20.5').x, plate: 1.85 },
    { label: 'FH -> BH across the hem (the plate prints 2¾)', drafted: (m) => at(m, 'BH').x - at(m, 'FH').x, plate: 2.7 },
    { label: '32 -> RH the fronts dropped (1in)', drafted: (m) => at(m, '32').y - at(m, 'RH').y, plate: 0.95 },
    { label: 'the neck point X, across', drafted: (m) => at(m, 'X').x, plate: 15.53 },
    { label: 'the forepart shoulder point FS, across', drafted: (m) => at(m, 'FS').x, plate: 9.33 },
    { label: 'the lapel point LP, across', drafted: (m) => at(m, 'LP').x, plate: 21.63 },
  ],
  open: [
    'THE FOREPART SIDE SEAM\'S ROUND BELOW THE WAIST (FW → FH). Lesson 12: "a ¼in. of round"; p. 31 prints ⅜ on it. ¼ is drafted (`forepartSideRound`); the back\'s ¼ agrees in both.',
    '20½ FROM THE CONSTRUCTION LINE OR THE BACK SEAM? "On depth of scye line measure out half the breast plus 2½ inches to 20½" — drafted from 9, on the construction line. p. 28 says the back\'s widths are measured from the actual back seam, which is 0.26in in at the depth of scye; taken from there the chest grows ½in round.',
    'THE TOP OF THE CREASE LINE (CR, where the roll line reaches the neck) and THE NOTCH (NP) come from the collar system, p. 32, which is not drafted: B "1 inch from hollow of gorge" is taken 1in forward of X on X → Y (the plate\'s crease crosses it at 0.95); and "the step, which is invariably fixed at 1½in." is read as the notch 1½in back along the gorge from the lapel point. p. 31 draws no notch. Are those the readings?',
    'THE POCKET\'S PLACE ACROSS. "Arranged to be about 1 inch nearer sideseam than centre line of fronts" is read as the gap from the flap\'s back end to the side seam an inch less than from its front end to the centre line. p. 31 draws the two gaps equal, 3.4 and 3.55, so the drafted flap sits ½in further back than the drawn one. Is there another reading?',
    'THE SIDE SEAMS ABOVE THE WAIST spend their curvature near SS and arrive at the waist on the direction the stretch below leaves on (back 4°, forepart 11° off plumb, as p. 31 draws them below the waist), so the waist turns no corner. p. 31 draws them 13° off plumb below SS on the back and plumb from 13in to the waist, so its waist has a slight corner; Lesson 12 says "avoid making it too rounded towards the top". Too much near SS?',
    'THE BACK SEAM is two ruled lines, O → CW (½in in at 17) → 32 back on the construction line, as drawn, with a 3.6° corner at CW. Round it?',
    'THE ARMHOLE crosses both seams on one direction: the front scye leaves FS at 44° below level (`scyeAtFS`; p. 31 draws 49, past what the back scye takes) and the back scye takes that across the shoulder seam at 7⅞, so the back now bends a little below 7⅞ where p. 31 draws it nearly plumb; at SS the front takes the back\'s direction across the side seam. Neither version mentions a step or underarm ease: both scyes end at SS. If the trade eases the back into the forepart there, as MTOC does, the front scye\'s end at SS would come off the side seam.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftVincentJacketPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftVincentJacketAnnotations(draftVincentJacket(m).points),
  points: (m) => describePoints(VINCENT_JACKET_POINTS, draftVincentJacket(m).points),
  joins: (m) => vincentJacketJoins(m),
  lapel: (m) => draftVincentJacketPieces(m).lapel,
};
