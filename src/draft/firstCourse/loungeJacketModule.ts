/**
 * The First Course lounge jacket, behind the `DraftModule` interface.
 *
 * Pure composition, as the other First Course modules are. It takes
 * `jacketMeasures.ts` unchanged — this book's measure line for the coat is MTOC's, in the
 * same order, with two figures moved — so the second coat from a second book cost nothing
 * at this boundary either.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import {
  FC_JACKET_EXAMPLE_MEASURES,
  validateJacket,
  type JacketMeasures,
} from '../jacketMeasures';
import {
  FC_JACKET_POINTS,
  FC_LOUNGE_LAPEL_FIGURES,
  draftFcJacket,
  type FcJacketPointId,
} from './loungeJacket';
import { FC_LOUNGE_FIGURES } from './loungeJacketSeams';
import { draftFcJacketPieces } from './loungeJacketPieces';
import { fcJacketJoins } from './loungeJacketJoins';
import { draftFcJacketAnnotations } from './loungeJacketAnnotations';

/** One drafted point, for the `drawn` spans — short enough to read a span off in one line. */
const at = (m: JacketMeasures, id: FcJacketPointId) => draftFcJacket(m).points[id];

export const FC_LOUNGE_JACKET_MODULE: DraftModule<JacketMeasures> = {
  key: 'first-course-lounge-jacket',
  name: 'Lounge Jacket (First Course)',
  source: {
    book: 'first-course',
    bookTitle: "A First Course in Gentlemen's Garment Cutting (A. A. Whife)",
    at: 'pp. 69–72 — "Lounge Jacket—Preliminary" and "Lounge Jacket—Full Draft"',
    plate: 'docs/sources/first-course/lounge-jacket/diagram-p72.png',
  },
  note: "MTOC's lounge twenty years on, from the same house: the same two pieces on the same body, with the numbering shuffled and a dozen figures moved — and drafted over two chapters, the back first and the forepart second",
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. Both scales come off this — see jacketMeasures.ts' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. Applied once across both pieces, measured BACK from B to A' },
    { key: 'seat', label: 'Seat', hint: 'Seat girth. Used once, at 27, and only as its difference from the chest' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH, not a girth: nape to the natural waist. Plus ¼in for 2' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom of the coat. Plus ½in for 4' },
    { key: 'xBack', label: 'X-back', hint: 'Half the across-back. Plus ¼in at 10 — the centre back seam is sewn in the mark' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's. These four pages do not use it" },
    { key: 'toCuff', label: 'To cuff', hint: "The sleeve's. These four pages do not use it either" },
  ],
  exampleMeasures: FC_JACKET_EXAMPLE_MEASURES,
  validate: validateJacket,
  figures: [...FC_LOUNGE_FIGURES, ...FC_LOUNGE_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES],
  // What p. 72 draws, through the committed frame — 140.65 px/in across, 136.83 down,
  // proven off the plate's own construction lines. The cumulative spans are good to 0.2in
  // and the local ones scatter to 0.4in; two are past that and both are the plate's rather
  // than the draft's — the seat line and 18.
  drawn: [
    { label: '0 -> 2   the waist line (natural waist + ¼in)', drafted: (m) => at(m, '0').y - at(m, '2').y, plate: 16.82 },
    { label: '0 -> 4   the bottom line (full length + ½in)', drafted: (m) => at(m, '0').y - at(m, '4').y, plate: 29.93 },
    { label: '2 -> 3   the seat line (8in) — THE PLATE IS 1.15in OUT', drafted: (m) => at(m, '2').y - at(m, '3').y, plate: 9.15 },
    { label: '0 -> 8   the back neck (⅙ working + ¼in)', drafted: (m) => at(m, '8').x - at(m, '0').x, plate: 3.35 },
    { label: '5 -> 10  the across back (+ one seam)', drafted: (m) => at(m, '10').x - at(m, '5').x, plate: 8.22 },
    { label: '1 -> 20  the centre line (½ chest + 2¾in)', drafted: (m) => at(m, '20').x - at(m, '1').x, plate: 20.83 },
    { label: '17 -> 18 (2¼in) — 18 IS DRAWN ⅜in FORWARD', drafted: (m) => at(m, '18').x - at(m, '17').x, plate: 2.64 },
    { label: '18 -> 19 (⅙ working + ¾in)', drafted: (m) => at(m, '19').x - at(m, '18').x, plate: 3.86 },
    { label: '20 -> 23 the front edge (1½in)', drafted: (m) => at(m, '23').x - at(m, '20').x, plate: 1.47 },
    { label: '21 -> 33 the collar stand (1¼in)', drafted: (m) => at(m, '33').x - at(m, '21').x, plate: 1.37 },
    { label: '21 -> 31 (⅙ working − 1in)', drafted: (m) => at(m, '21').y - at(m, '31').y, plate: 1.85 },
    { label: '23 -> D  the break (2¾in)', drafted: (m) => at(m, '23').y - at(m, 'D').y, plate: 2.94 },
    { label: '6X -> 26 the side seam\'s share of the waist (⅔ surplus)', drafted: (m) => at(m, '26').x - at(m, '6X').x, plate: 1.15 },
    { label: '15 -> 27 the seat-line crossing (½ seat − ½ chest)', drafted: (m) => at(m, '15').x - at(m, '27').x, plate: 1.12 },
    { label: '29 -> R  the front edge at the bottom line ("about 1in.")', drafted: (m) => at(m, '29').x - at(m, 'R').x, plate: 0.92 },
  ],
  open: [
    'THE WAIST AMOUNTS DO NOT ADD UP, BY ⅙in. The surplus 6→A is 1¾in; the book takes two-thirds of it at the side seam (1.167in, drawn 1.15) and then says "The remaining amount of the waist surplus is ¾in.; of this, ½in. is taken out at 34 and ¼in. at 35" — but the remaining third is 0.583in, not ¾in. The stated ½ and ¼ are drafted, so the coat finishes ⅙in under the tape. ¾in would be a true third of the surplus measured from 2 rather than from 6, i.e. counting the centre back seam\'s own ½in as surplus; the side seam\'s share is plainly measured from 6. Which end is right?',
    'THE SQUARE AT 31. "Place the angle of square on 31 and push it back ⅝in. behind the line 19-21" is a rotation, and how far the arm has been pushed depends where along it you measure. The only length the sentence gives is the 2in from 21 to 31, and read that way the guide comes out at 17.35° and lands 32 within 0.2in of the drawing. Over the 7in down to 19 instead it is 5.1° and 32 is three quarters of an inch high. Is the square pushed back over the 2in, or over some length of its own?',
    'THE PLATE TURNS AT 32 WHERE THE SQUARE DOES NOT. The square\'s second arm puts 31, 32 and H on one straight line, drafted at 17.35° to level. The engraving draws 31→32 at 16.7° and 32→H at 22.5°, a 5.8° turn at 32 — over the 2in to H that is about 0.2in of drop at the lapel point. Is the lapel point on the straight line, or does the line turn down at 32 as the plate draws it?',
    'THE BACK SHOULDER IS DRAWN STRAIGHT HERE AND HOLLOWED IN MTOC. Traced at three heights this plate\'s 9→12 seam sits on its own chord to within 0.016in; Diagram 15\'s is hollowed 0.10in and the tailor, shown it, said "yes, it\'s got a slight hollow". Drawn straight, as this book draws it. Should it carry the hollow anyway?',
    'THE ARMHOLE BREAKS 36° AT THE UNDERARM AND NOTHING PAYS FOR IT. The forepart\'s scye leaves SE at 36° off plumb where the back\'s arrives at 13 near plumb — both measured off p. 72. MTOC\'s plate draws the same break at 40°, but its draft puts the two ends ⅜in apart along the seam and eases the difference in; these four pages never mention ease. Should the two ends be drawn level in direction as well as in height, or is the ⅜in of MTOC\'s meant to be understood here too?',
    'THE SIDE SEAMS ARE DRAWN AS STRAIGHTS WITH CORNERS AT THE STATIONS, NOT AS FAIR CURVES. Traced row by row, p. 72 draws the back\'s seam as ONE ruled line from the step through 10X to 6X — five samples on a step-to-6X straight to 0.026in over ten inches — and the forepart\'s below the waist as two ruled lines and a bend, 0.24in of travel per inch of drop below 26 and 0.09 into 27. The stations are where the ink turns: about 6° at 6X, 16° at 26, 5° at 27. Drafted the same way it comes out 5½°, 19½° and 6½°, the extra being that 27 is drafted 1½in behind 15 where the plate draws 1.10. Should those corners be rounded away on the pattern, or is a shaper laid between the stations what the drawing means?',
    'THE FRONT DART\'S POINT is not in the book. "Draw a line from G to 31" gives the line and 31 is up on the gorge\'s guide, three inches above the chest line, where no dart runs. The tailor\'s rule already carried by MTOC\'s draft is used — the point sits at the top buttonhole\'s height — and the engraving draws it at y = −13.0 against −12.25 here.',
    'THE BUTTONS\' HEIGHT. The pitch (4¼in) and the count (three) are the book\'s; "the centre hole is placed just above the waist line" is not a figure. A quarter inch is drafted, because it puts the top hole exactly ½in below D — which is where both MTOC plates put their own top button below the break. A guess with a reason.',
    'THE POCKET IS FLAPPED, on the tailor\'s standard rather than this book\'s: p. 71 gives the mouth (6¼in, 9¼in up from M) and draws two tacks and nothing else. The flap\'s three figures — 2in deep, the front corner rounded, the back end kicked out ¼in — are read off MTOC\'s Diagram 15, which draws one on the same garment.',
    'THE NOTCH IS THE TAILOR\'S RULE AND NOTHING ELSE. This page draws no notch at all: its gorge runs 21 → 32 → H and the lapel\'s edge comes straight back down from H, so the two edges meet at a point. NP is placed 1⅝in back along the gorge, which is his figure for a single-breasted coat.',
    'THE LAPEL EDGE\'S ROUND is the plate\'s 0.35in. The tailor sets MTOC\'s at 0.43in above a drawn 0.37, on the grounds that "a certain amount is lost during padding and shaping" — so the drawing is probably the floor here too rather than the answer.',
    'THE PLATE ON P. 72 IS OUT IN TWO PLACES and both are recorded rather than smoothed over. The seat line is drawn 1.15in below where 8in puts it — and the other engraving is what says so, because p. 70 draws the same four lines and puts 2→3 at 8.12in. What both plates share is the gap below it: 3→4 is drawn about 4in against a stated 5¼, so p. 72 drops the seat and p. 70 lifts the hem, and the two disagree by an inch about the length of the coat. And 18 is drawn ⅜in too far forward (17→18 reads 2.64 against 2¼ and 19→20 reads 3.87 against 4¼, and the two cancel, which is what says the fault is the dot). Everything else on the page lands within 0.4in.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftFcJacketPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftFcJacketAnnotations(draftFcJacket(m).points),
  points: (m) => describePoints(FC_JACKET_POINTS, draftFcJacket(m).points),
  joins: (m) => fcJacketJoins(m),
  lapel: (m) => draftFcJacketPieces(m).lapel,
};
