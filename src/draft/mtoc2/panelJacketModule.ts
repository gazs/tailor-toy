/**
 * The S.B. panel jacket, behind the `DraftModule` interface. Pure composition.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import {
  LADIES_JACKET_EXAMPLE_MEASURES,
  validateLadiesJacket,
  type LadiesJacketMeasures,
} from './ladiesMeasures';
import { PANEL_JACKET_POINTS, PANEL_JACKET_STYLE_FIGURES, draftPanelJacket, type PanelJacketPointId } from './panelJacket';
import { PANEL_JACKET_FIGURES } from './panelJacketSeams';
import { draftPanelJacketPieces, panelJacketSeamPairs } from './panelJacketPieces';
import { panelJacketBreaks, panelJacketJoins } from './panelJacketJoins';
import { draftPanelJacketAnnotations } from './panelJacketAnnotations';

const at = (m: LadiesJacketMeasures, id: PanelJacketPointId) => draftPanelJacket(m).points[id];

export const MTOC2_SB_PANEL_JACKET_MODULE: DraftModule<LadiesJacketMeasures> = {
  key: 'mtoc2-sb-panel-jacket',
  name: "S.B. Panel Jacket, ladies' (MTOC Vol. II)",
  source: {
    book: 'mtoc2',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. II',
    at: 'Diagram 39, pp. 131–133',
    plate: 'docs/sources/mtoc2/sb-panel-jacket/diagram-39.png',
  },
  note: "The first ladies' coat here and the first with FOUR body pieces a side: a back, a side-body, a side panel and a front panel, the last two parted by a panel seam from the shoulder over the bust point to the hem. Net — every drafted line is a sewing line — on Vol. I's working scale under the name of the bust",
  fields: [
    { key: 'bust', label: 'Bust', hint: 'Bust girth, applied net at the bust line. The working scale is ⅓ of it + 6' },
    { key: 'waistLength', label: 'Waist length', hint: 'Nape to waist, down the back — 0 to 3' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom — 0 to 5' },
    { key: 'halfBack', label: 'Half back', hint: 'Half the across-back, from the centre back seam on the bust line to 8. The page prints no figure for its 36in body; 6¾ is about what the plate draws' },
  ],
  exampleMeasures: LADIES_JACKET_EXAMPLE_MEASURES,
  validate: validateLadiesJacket,
  figures: [...PANEL_JACKET_FIGURES, ...PANEL_JACKET_STYLE_FIGURES, ...LAPEL_EDGE_FIGURES],
  drawn: [
    { label: '0 -> 2   the bust line (¼ scale + 3)', drafted: (m) => at(m, '0').y - at(m, '2').y, plate: 7.53 },
    { label: '0 -> 3   the waist line', drafted: (m) => at(m, '0').y - at(m, '3').y, plate: 15.51 },
    { label: '3 -> 4   the hip line (7in)', drafted: (m) => at(m, '3').y - at(m, '4').y, plate: 7.22 },
    { label: '0 -> 5   the bottom line', drafted: (m) => at(m, '0').y - at(m, '5').y, plate: 26.34 },
    { label: '0 -> 14  front of scye from the LINE (the text: 11 from the seam)', drafted: (m) => at(m, '14').x, plate: 11.0 },
    { label: '0 -> 15  half bust from the LINE (the text: 18 from the seam)', drafted: (m) => at(m, '15').x, plate: 18.0 },
    { label: '0 -> 8   across-back from the line', drafted: (m) => at(m, '8').x, plate: 6.84 },
    { label: '1 -> 10  (⅓ scale)', drafted: (m) => at(m, '10').x, plate: 5.76 },
    { label: '8-9 line -> shoulder point (⅚, doubtful)', drafted: (m) => at(m, 'SP').x - at(m, '8').x, plate: 0.54 },
    { label: '9 -> D   (2¼)', drafted: (m) => at(m, '9').y - at(m, 'D').y, plate: 2.38 },
    { label: 'D -> 25  (1½)', drafted: (m) => at(m, 'D').y - at(m, '25').y, plate: 1.38 },
    { label: '8 -> 8x  (2)', drafted: (m) => at(m, '8X').y - at(m, '8').y, plate: 1.83 },
    { label: '16 -> 17 (⅛ scale − ½)', drafted: (m) => at(m, '16').x - at(m, '17').x, plate: 2.09 },
    { label: '17 -> 18 (1¼)', drafted: (m) => Math.hypot(at(m, '18').x - at(m, '17').x, at(m, '18').y - at(m, '17').y), plate: 1.38 },
    { label: 'H -> 21  (⅙ scale + ½)', drafted: (m) => Math.hypot(at(m, '21').x - at(m, 'H').x, at(m, '21').y - at(m, 'H').y), plate: 3.57 },
    { label: '15 -> 19 (2¼)', drafted: (m) => at(m, '15').x - at(m, '19').x, plate: 2.49 },
    { label: '14 -> 23 (1¼ up)', drafted: (m) => at(m, '23').y - at(m, '14').y, plate: 1.34 },
    { label: '14 -> 24 (2¼ back)', drafted: (m) => at(m, '14').x - at(m, '24').x, plate: 2.10 },
    { label: '12 -> 26 (1½)', drafted: (m) => at(m, '26').x - at(m, '12').x, plate: 1.41 },
    { label: '28 -> 30 (1¼, doubtful)', drafted: (m) => at(m, '30').x - at(m, '28').x, plate: 1.36 },
    { label: '29 -> 31 (1, back)', drafted: (m) => at(m, '29').x - at(m, '31').x, plate: 1.05 },
    { label: 'B -> C   (½, doubtful)', drafted: (m) => at(m, 'C').x - at(m, 'B').x, plate: 0.13 },
    { label: 'C -> front edge (1½)', drafted: (m) => at(m, 'FW').x - at(m, 'C').x, plate: 1.39 },
    { label: '16 -> 32 (about 3½)', drafted: (m) => at(m, '16').y - at(m, '32').y, plate: 3.24 },
    { label: 'the armhole across the side seam once sewn, deg — that join is withheld from the list below, so its break is printed here', drafted: (m) => panelJacketBreaks(m).sideSeam, plate: 0 },
    { label: 'the back shoulder against the two fronts\' together, sewn to each other (the back eased)', drafted: (m) => panelJacketSeamPairs(m)[0]!.a, plate: () => panelJacketSeamPairs()[0]!.b },
    { label: 'the side seam\'s two edges, the same', drafted: (m) => panelJacketSeamPairs(m)[1]!.a, plate: () => panelJacketSeamPairs()[1]!.b },
    { label: 'the side panel seam\'s two edges', drafted: (m) => panelJacketSeamPairs(m)[2]!.a, plate: () => panelJacketSeamPairs()[2]!.b },
    { label: 'the panel seam\'s two edges', drafted: (m) => panelJacketSeamPairs(m)[3]!.a, plate: () => panelJacketSeamPairs()[3]!.b },
  ],
  open: [
    'THE SHOULDER POINT\'S FRACTION: ⅚″ OR ⅝″ OUTSIDE THE LINE 8–9? Montaged beside the page\'s own "⅙ scale" and "⅜ in front of 8x", the denominator is a 6 and not an 8 — but ⅚ is an odd figure in a page of quarters and eighths, and the plate draws 0.54in, nearer ⅝. Drafted at ⅚ as read; the back shoulder is 5.20in at ⅚ and 5.00 at ⅝.',
    '30 FROM 28: 1¼″ OR 1½″? The denominator reads as a 4 at ×10, and the plate draws 1.36 — halfway. Drafted at 1¼. It is the side-body/side-panel seam\'s waist suppression, and the whole net waist moves with it.',
    'C FROM B: ½″? The glyph is a 2 beside the page\'s other halves, and the plate draws B and C only ⅛in apart. Drafted at ½, the text\'s figure; it throws the centre front line forward ½in at the waist and the revers with it.',
    'THE ACROSS-BACK IS NOT PRINTED. "8 from the back-seam at 2 is the across-back measure" and no figure follows for the 36in body; p. 137\'s full figure calls the same measure "half back". The example takes 6¾, which is where the plate draws 8 from the construction line (6.6 from the seam). It moves the back shoulder point, D, 25, the step and the whole side seam.',
    'THREE WIDTHS ARE MEASURED FROM THE SEAM, AND THE PLATE MEASURES THEM FROM THE LINE. 8, 14 and 15 are "from the back-seam at 2", which stands ¼in in front of the construction line at the bust; p. 130 says the half bust is applied "from the centre back seam". Drafted from the seam. The plate draws 14 at 11.00 and 15 at 18.00 from the LINE, exactly, so either the engraver measured from the line or the text means the line. A quarter inch on the half bust.',
    'THE SHOULDER DART IS CLOSED ON THE BUST POINT, AND THAT IS THE PLATE\'S READING. "Whatever is the difference is taken out between 18 and 22" gives the amount and not the construction. On the plate 22 is as far from 19 as 18 is and stands 0.7in above the 17–H line, so it is drafted as the far leg of a wedge on 19: a tape from 21 of the back shoulder less the ease less 17→18, swung to the arc about 19 through 18. Is that the trade\'s way, or does 22 sit on the line with the dart taken out flat?',
    '18 IS DRAFTED ALONG THE SHOULDER LINE 17 → 21, AND THE PLATE DRAWS 17 → 18 LEVEL. Along the line, the two front shoulders lie on one line once the dart is closed; level, the sewn shoulder would have a corner at 18 of about 20°. Drafted for the sewn shoulder. The plate also draws 16 → 17 at 2.09in for the text\'s 1.75 and 17 a third of an inch below the top line.',
    'THE BACK SHOULDER IS EASED "A LITTLE", AND THE AMOUNT IS A GUESS. "with the usual allowance for a little of the back to be eased in" — `shoulderEase` is a slider, committed at Vol. I\'s ¼in.',
    'THE SIDE SEAM\'S TWO CORNERS ARE ⅝in APART. The back scye ends ⅜in in front of 8x and the side-body\'s corner is the ¼in step behind it, so the back laps ⅝in past the side-body at the top of the seam — Vol. I\'s "⅜″ below the step", where the ⅜ is eased in. Which way the step goes is the plate\'s: it ticks from 8x\'s dot to the vertical, and draws the dot a quarter inch behind the vertical the text squares up. The join is measured and withheld from the registry for it.',
    'THE SIDE SEAM\'S TWO EDGES ARE DRAWN AS ONE LINE FOR TWO INCHES. Below the step the plate runs the back\'s side seam and the side-body\'s back edge together, past 8, parting an inch and a half below the bust line for 12 and 26. Neither is drafted through 8: each is one bow from its corner to the waist, standing behind its chord by a read figure — and the side-body\'s cannot be built at the 0.4in the plate draws while arriving plumb at 26, so it is committed at 0.25. Is the top of the seam meant to be shaped, or ruled together and parted?',
    'THE ARMHOLE TURNS 13° CROSSING THE SIDE PANEL SEAM AND THE SIDE SEAM ONCE SEWN, and 19° at the shoulder. On paper the armhole is one run: the underarm arrives at 24 on the side panel\'s own bearing, and the back scye arrives at BS on the underarm\'s. But the two edges of each seam leave their shared point 13° apart — that wedge is the seam\'s suppression — and sewing them rotates one piece by it, so the run breaks by the wedge. The same finding LAB\'s under-arm cut reports. Should each armhole half be drawn with the wedge already in it, so the SEWN run is smooth and the paper one is not?',
    'THE PANEL SEAM\'S TWO EDGES MEET AGAIN AT THE HEM. "Shape the front panels, as shown" — the plate runs both edges from A to one point 0.3in in front of 20\'s vertical at the bottom (`frontPanelHemSpring`). So the ½in at X is suppression only and this seam carries no flare; the flare is the inch the side panel and the side-body overlap at the hip. Both edges leave A on the 22 → 19 → A line and come in to plumb at the waist, a small S each, which is the bust standing proud above the waist.',
    'EVERY SEAM BELOW THE WAIST IS DRAWN AS ONE CURVE: plumb and straight at the waist — the inflection of an hourglass seam — bowing out to the hip and ruled from there to the bottom, plumb on all but the side panel\'s back edge, which the plate runs on past 31 on its lean to end `sidePanelHemSpring` behind it. The plate draws no corner below the bust line and neither does this.',
    'THE REVERS ARE "TO TASTE" AND EVERY FIGURE ON THEM IS READ OFF THE PLATE: the point 1.4in beyond the front edge and 2.3 below 16, the gorge 1.7in out from 32 dropping ¾, the button and the break an inch below the waist ("just below" — a guess), and the lapel edge\'s round carried from the other English lapels, a guess too. The plate\'s crease line runs from 17 itself — there is no collar stand drawn or stated, and no collar is cut.',
    'THE POCKET IS "SHOWN" AND NOTHING ABOUT IT IS STATED. Read off the plate: a 4in mouth, level, 2in below the waist, starting an inch in front of 30 — on the side panel — with ¼in jets. The plate also draws a narrow dart rising 5.3in from the middle of the mouth, which the page never mentions; it is marked, ¼in wide at the mouth by guess.',
    'THE PLATE DRAWS THE HIP LINE 0.2in LOW AND THE HEM 0.18in HIGH: 3 → 4 at 7.22in for 7, and 4 → 5 at 3.62 for 4. Every other station of the frame is inside 0.03in.',
        'NO WAIST OR HIP GIRTH IS TAKEN. Every width below the bust is a stated number of inches — "(These amounts are variable according to the seam placement desired.)" — so the coat finishes at whatever they add up to: `panelJacketEase` prints it, 29.98in net at the waist on the page\'s own figures.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftPanelJacketPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftPanelJacketAnnotations(draftPanelJacket(m).points),
  points: (m) => describePoints(PANEL_JACKET_POINTS, draftPanelJacket(m).points),
  joins: (m) => panelJacketJoins(m),
  lapel: (m) => draftPanelJacketPieces(m).lapel,
};
