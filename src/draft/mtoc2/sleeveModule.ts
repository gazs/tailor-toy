/**
 * MTOC Vol. II's ladies' sleeve, behind the `DraftModule` interface.
 *
 * The lower half of the panel jacket's page, drafted off that coat's armhole — *"This
 * sleeve system will be applicable to all the drafts in this chapter."* The sixth sleeve
 * here and the third two-piece.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { LADIES_SLEEVE_POINTS, UNDER_SCYE_FIGURES, UNDER_SCYE_PLUS, draftLadiesSleeve, oneToFive, type LadiesSleevePointId } from './sleeve';
import { LADIES_SLEEVE_FIGURES, hindarmAboveElbowSag } from './sleeveSeams';
import { draftLadiesSleevePieces, ladiesSleeveChecks, ladiesSleeveHeadEase, ladiesSleeveSeamPairs } from './sleevePieces';
import { ladiesSleeveJoinSet, ladiesSleeveJoins } from './sleeveJoins';
import { draftLadiesSleeveAnnotations } from './sleeveAnnotations';
import {
  LADIES_SLEEVE_EXAMPLE_MEASURES,
  ladiesSleeveDerived,
  validateLadiesSleeve,
  type LadiesSleeveMeasures,
} from './sleeveMeasures';

const at = (m: LadiesSleeveMeasures, id: LadiesSleevePointId) => draftLadiesSleeve(m).points[id];
const span = (m: LadiesSleeveMeasures, a: LadiesSleevePointId, b: LadiesSleevePointId): number =>
  Math.hypot(at(m, b).x - at(m, a).x, at(m, b).y - at(m, a).y);

export const MTOC2_PANEL_JACKET_SLEEVE_MODULE: DraftModule<LadiesSleeveMeasures> = {
  key: 'mtoc2-panel-jacket-sleeve',
  name: "Ladies' sleeve (MTOC Vol. II)",
  source: {
    book: 'mtoc2',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. II',
    at: 'Diagram 39, p. 133 — the sleeve on the lower half of the panel jacket\'s plate, p. 132',
    plate: 'docs/sources/mtoc2/sb-panel-jacket/diagram-39-sleeve.png',
  },
  note: "The panel jacket's own sleeve, on the same page and drafted off that coat's armhole: a two-piece with a ¼in seam on every edge, lying down with the cuff left and the head right, the hindarm along the top line 1–2–3–4 and the forearm along 5–6–7. Five figures come off the coat's draft — 8 to D, the two chords D–shoulder point and 21–front pitch, 8 to 9, D to 25, and the under scye plus ¾ — and two lengths the page names but never prints",
  fields: [
    { key: 'bust', label: 'Bust', hint: 'The coat\'s. Carries the working scale (⅓ bust + 6) and redrafts the coat this sleeve is measured on' },
    { key: 'toElbow', label: 'To elbow', hint: 'Centre back seam over the shoulder to the elbow; the half back comes off it for 1 → 3. Not printed — the example is what the plate draws' },
    { key: 'toCuff', label: 'To cuff', hint: 'And on to the cuff, for 1 → 4. Not printed either' },
    { key: 'halfBack', label: 'Half back', hint: 'The coat\'s across-back, half: deducted from both sleeve lengths, and it moves the coat\'s D and 25' },
    { key: 'waistLength', label: 'Waist length', hint: 'The coat\'s. Nothing in the sleeve reads it' },
    { key: 'fullLength', label: 'Full length', hint: 'The coat\'s, for the same reason' },
  ],
  exampleMeasures: LADIES_SLEEVE_EXAMPLE_MEASURES,
  validate: validateLadiesSleeve,
  figures: [...LADIES_SLEEVE_FIGURES, ...UNDER_SCYE_FIGURES],
  // Spans the plate draws, through the frame proved off its own lines (103.4 px/in across,
  // 105.3 down). An English engraving, so a difference is a question rather than a failure.
  drawn: [
    { label: '1 -> 2   (8 to D on the back, 3¾)', drafted: (m) => at(m, '1').x - at(m, '2').x, plate: 3.57 },
    { label: '1 -> 3   (elbow length less the half back — not printed; the example is set to it)', drafted: (m) => at(m, '1').x - at(m, '3').x, plate: 12.08 },
    { label: '1 -> 4   (cuff length less the half back — the same)', drafted: (m) => at(m, '1').x - at(m, '4').x, plate: 22.27 },
    { label: '1 -> 5   straight (D–shoulder point + 21–front pitch, measured straight on the coat)', drafted: (m) => oneToFive(draftLadiesSleeve(m).points), plate: 9.03 },
    { label: '2 -> 5   down the square line', drafted: (m) => at(m, '2').y - at(m, '5').y, plate: 8.29 },
    { label: '2 -> 8   (midway to 5, ¼ nearer 5)', drafted: (m) => at(m, '2').y - at(m, '8').y, plate: 4.42 },
    { label: '8 -> 9   (8–9 on the back less ¼ = 5¾)', drafted: (m) => at(m, '9').x - at(m, '8').x, plate: 5.78 },
    { label: '1 -> 10  (D to 25 on the back, 1½)', drafted: (m) => span(m, '1', '10'), plate: 1.2 },
    { label: '10 above the line 1–2', drafted: (m) => at(m, '10').y, plate: 0.84 },
    { label: '10 behind 1', drafted: (m) => -at(m, '10').x, plate: 0.86 },
    { label: '3 -> 3x  (1)', drafted: (m) => at(m, '3').y - at(m, '3X').y, plate: 1.1 },
    { label: '3 -> 12  (⅓ scale + 1 = 7)', drafted: (m) => at(m, '3').y - at(m, '12').y, plate: 7.0 },
    { label: '4 -> 11  (3½)', drafted: (m) => at(m, '4').y - at(m, '11').y, plate: 3.48 },
    { label: '7 -> 7x  (1½)', drafted: (m) => at(m, '7X').x - at(m, '7').x, plate: 1.47 },
    { label: '5 -> 5U  (½)', drafted: (m) => at(m, '5U').y - at(m, '5').y, plate: 0.49 },
    { label: 'UT below the line 1–2, on the short line from 10 (level from 3x)', drafted: (m) => -at(m, 'UT').y, plate: 1.25 },
    { label: 'BG, the under scye\'s bulge behind the line squared from 2', drafted: (m) => at(m, '2').x - at(m, 'BG').x, plate: 0.4 },
    { label: 'the hindarm above the elbow, off its chord 3 -> 10 (no figure: the round below runs out)', drafted: (m) => hindarmAboveElbowSag(draftLadiesSleeve(m).points), plate: 0.07 },
    { label: 'the under scye\'s length, step to step through 8 — against what the plate draws 5U to UT', drafted: (m) => ladiesSleeveHeadEase(m).underScye, plate: 8.64 },
    { label: '...and against what the page says it should measure: the coat\'s under scye (25 round to the front pitch) + ¾', drafted: (m) => ladiesSleeveHeadEase(m).underScye, plate: () => ladiesSleeveDerived(LADIES_SLEEVE_EXAMPLE_MEASURES).coat.underScye + UNDER_SCYE_PLUS },
    { label: 'the top head\'s length, 5 round through 9 and 1 to 10', drafted: (m) => ladiesSleeveHeadEase(m).topHead, plate: 13.36 },
    { label: 'the whole head over the coat\'s armhole, %, against Müller\'s 7–10 for a bespoke coat', drafted: (m) => ladiesSleeveHeadEase(m).easePercent, plate: 8.5 },
    { label: 'the corner the top sleeve turns at 5, deg', drafted: (m) => ladiesSleeveChecks(m).topAtForearm, plate: 0 },
    { label: 'and at 10, deg', drafted: (m) => ladiesSleeveChecks(m).topAtHindarm, plate: 0 },
    { label: 'the head across the forearm seam once sewn, deg — carried, so zero by construction', drafted: (m) => ladiesSleeveJoinSet(m).breaks.forearmSeam, plate: 0 },
    { label: '...and across the hindarm seam, deg', drafted: (m) => ladiesSleeveJoinSet(m).breaks.hindarmSeam, plate: 0 },
    { label: 'the two forearm seams, sewn to each other', drafted: (m) => ladiesSleeveSeamPairs(m)[0]!.a, plate: () => ladiesSleeveSeamPairs()[0]!.b },
    { label: 'the two hindarm seams, the same', drafted: (m) => ladiesSleeveSeamPairs(m)[1]!.a, plate: () => ladiesSleeveSeamPairs()[1]!.b },
  ],
  open: [
    'THE TWO SLEEVE LENGTHS ARE NOT PRINTED. "3 and 4 from 1 are the elbow and cuff lengths, respectively, with the usual calculations for the across-back measure" — and neither the coat\'s measure line nor the sleeve\'s page gives a figure. The example takes 18¾ and 29 from the centre back, so that with the 6¾ half back off, 1 → 3 and 1 → 4 come out at the 12.1 and 22.3 the plate draws. Whether "the usual calculations" also take off a seam or two, as Vol. I\'s "making allowance for the two seams taken when the sleeve is sewn in" does, the page does not say; on a net draft nothing is taken.',
    '5 IS A SWEEP FROM 1 ONTO THE LINE SQUARED FROM 2, AND THE PLATE DRAWS IT SHORT. "5 from 1 is the amount of the combined distances (measured straight) of D to back shoulder-point and 21 to front pitch" — 9.9in on the jacket as drafted — and the plate draws 5 plumb below 2, so it is read as a sweep from 1 onto 2\'s square line. The engraving draws 1 → 5 at 9.0 and 2 → 5 at 8.3, where the drafted figures give 9.9 and 9.2: the coat\'s own plate draws those two chords at 4.05 and 6.45, which sum to 10.5, so it is the sleeve\'s plate that is short and not the reading. A finding about the engraving, unless the measure is meant some other way.',
    '10 IS ON THE DRAWN HEAD\'S TAIL, NOT ON THE LINE 1–2. "10 from 1 is the same as from D to 25 on the back" gives a distance and no direction; the plate draws 10 above the line, 0.86 behind 1 and 0.84 above it, at the top of the hindarm where the head\'s curve runs out. Drafted 1½in from 1 on that drawn bearing — Vol. I\'s 7, which the tailor placed the same way: "a point along the topsleeve curve, continuing along 3". The plate draws the span at 1.2.',
    'THE TOP HEAD AND THE UNDER SCYE ARE THE ENGRAVING\'S OWN LINES, scaled between the drafted points (`sleeve-head-trace.json`, `sleeve-under-scye-trace.json`, both by `scripts/mtoc2-sleeve-trace.py`). The page says only "as shown" and "as indicated" about either. The under scye is drawn through 8 and bulges 0.4in back past 2\'s square line below it before returning to 5U; the head passes through 1 to a twentieth of an inch.',
    'WHERE THE TOP OF THE UNDER HINDARM IS, AND WHAT THE TAPE THEN SAYS. "The top of the hindarm will be located on the short line squared in from 10": UT is on that line where the under hindarm from 3x — the inch inside 3 — reaches it, carried level with the line 1–2–3–4, 1in below it; the plate draws it 1¼ below, its under hindarm falling a little toward the head. The under scye is then drawn from 5U round through 8 to it "as shown", and "measure round the under-scye of the coat and apply this amount, plus about ¾″" is the length that run should measure. On this coat it does not: the coat\'s under scye from the lowered pitch 25 round to the front pitch is 5.3in, 6.06 with the ¾, and the run as drawn measures 8.61 — which is also what the plate draws, 8.64. From the standard pitch D instead the amount is 7.55. So either the tape goes round more of this coat\'s scye than 25 to the front pitch, or this coat\'s armhole is shallower under the arm than the sleeve system expects: its pitches stand high, D at half the scye depth and 25 only 2¼ above the bust line. Both figures are printed in the drawn table; which the tape is meant to read is yours.',
    'THE HEAD IS 36% BIGGER THAN THE ARMHOLE IT IS STRUCK OFF, AND THE PAGE\'S OWN DRAWING IS NO DIFFERENT. Both halves together come to 23.1in on the jacket\'s 17.0in armhole — 14.5 of top head and 8.61 of under scye — where Müller asks 7–10% for a bespoke coat and Vol. I\'s sleeve comes out near that. Nothing is fudged: the top head is the drawn line stretched between the page\'s own 5, 9, 1 and 10, and 5 stands where the two chords D–shoulder point and 21–front pitch put it. The plate draws the same thing — 13.4in of head and 8.6 of under scye, 22in on a coat whose armhole its own plate draws at about 17½. A 1940s ladies\' sleeve head carried fullness; whether this much is the chapter\'s intent, or the head is meant to be measured some other way, is yours. The corner the top sleeve turns at 5 (43.7°) and at 10 (45.7°) is printed above as well.',
    'THE UNDER SCYE IS ONE FAIR CURVE FROM NOTCH TO NOTCH, its two ends the top head\'s own carried across the seams so that the head reads as one line once the sleeve is sewn up — both breaks print at zero — faired through 8, which the plate draws it through, and through its bulge `underScyeBulge`, 0.4in behind 2\'s square line, read off the plate\'s own line. The plate\'s under scye itself is on file (`sleeve-under-scye-trace.json`) and is not drawn from.',
    'THE TWO NOTCHES ARE THE PLATE\'S V, READ AT UT. "The usual notches on both sides … the notches show the seam allowance." At UT the engraving draws a V: the hindarm ends, a ¼in step runs toward the head and into the sleeve at 39° below the hindarm produced — `notchBearing`, a read figure — and the scye leaves its end; a second ¼in leg runs from that point back to the hindarm\'s line produced, and is a mark. Legs 0.25 and 0.28, base 0.36, apex 0.155 inside: the same V the Tailor & Cutter\'s reduced model draws at both corners of its under sleeve. Vol. I\'s steps at 16 and 19 with their bearing drawn. At 5U five lines leave one dot and the V cannot be read, so the forearm corner takes the hindarm\'s bearing. The top\'s 10 and 5 land on UT and 5U.',
    'THE UNDER HINDARM IS THE TOP\'S CURVE — "undersleeve hind seam is curved. remember that it will be sewed together with the topsleeve hindarm" — the same round below the elbow and the same straight run above, through the page\'s 11U, 3x and UT. The plate rules it between those points; a seam sewn to a curve cannot be ruled. The two hindarms are printed against each other above.',
    'THE HINDARM IS ONE CURVE THROUGH THE ELBOW: `hindarmBelowElbow` 0.3, the elbow\'s round, read off the plate, and above the elbow the round runs out to arrive at 10 straight — which leaves that stretch standing off its chord by what the drawn table prints, against the plate\'s 0.07. "Shape the hindarm and cuff, as shown." The under-half\'s takes the same shape.',
    'THE FOREARM IS THE ENGRAVING\'S LINE TOO (`sleeve-forearm-trace.json`), scaled between 5, 12 and 7x, and the under-half\'s is the same line ½in inside. It is level at 12 — the extremum, 2.17in inside the forearm line as drafted and 1.3in as the plate draws it, the plate\'s 5 standing 0.88in higher — and stands only 0.31in inside its chord to 5 and 0.25 inside its chord to 7x: a fair curve level at 12 cannot stand less than 0.42 off either, so the drawn elbow is a tighter round with straighter arms than the shaper allows, and the drawing is followed. Would you draw it with a shaper instead?',
    'NO BALANCE MARKS AND NO PITCH MARKS ON THE SLEEVE; the two notches are the only marks the plate draws. It also draws two small crosses on the line 8–9 — at 1\'s vertical and midway between 8 and that vertical — and one on 1\'s vertical 1.4in below that line, none of which the text names. Worth your eye.',
    'THE PLATE DRAWS 1 → 2 AT 3.57 FOR 3¾ AND 3 → 3x AT 1.1 FOR 1, on a frame that puts 8 → 9, 4 → 11 and 3 → 12 inside a twentieth of an inch. Both are in the drawn table; neither moves the draft.',
    'A ¼IN SEAM IS BUILT IN, AGAINST P. 130\'S NOTE. "All the following drafts are constructed net — seams must be allowed for when cutting" — and the same plate draws a notch at UT, which by your rule means the seam is in the construction: "it has the notches in the usual places, which means there is a seam allowance built into the construction." The sleeve carries ¼in on every edge, its steps none, and 10 and 5 land on the notch apexes as Vol. I\'s 7 and 2 do. The jacket on the same page still reads net, though its text makes a ¼in step at 8x; whether the rule reaches it too is yours. No hem inlay is drawn and none is added.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftLadiesSleevePieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftLadiesSleeveAnnotations(draftLadiesSleeve(m).points),
  points: (m) => describePoints(LADIES_SLEEVE_POINTS, draftLadiesSleeve(m).points),
  joins: (m) => ladiesSleeveJoins(m),
};
