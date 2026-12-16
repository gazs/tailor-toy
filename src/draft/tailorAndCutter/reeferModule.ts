/**
 * The Tailor & Cutter's 1938 D.B. reefer, behind the `DraftModule` interface.
 *
 * Pure composition, as every module here is. What is worth saying at the top is what this
 * source is for: it is the **sixth**, the second that is not a book, and the first whose
 * page has no prose at all — *"Diagram indicates system of construction"* — while having a
 * plate good enough to measure in. Every other draft here reads a book and checks the
 * engraving; this one reads the engraving and has no book to check it against.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import {
  REEFER_EXAMPLE_MEASURES,
  validateReefer,
  type ReeferMeasures,
} from './reeferMeasures';
import { REEFER_LAPEL_FIGURES, REEFER_POINTS, draftReefer, type ReeferPointId } from './reefer';
import { REEFER_FIGURES } from './reeferSeams';
import { draftReeferPieces } from './reeferPieces';
import { reeferJoins } from './reeferJoins';
import { draftReeferAnnotations } from './reeferAnnotations';

const at = (m: ReeferMeasures, id: ReeferPointId) => draftReefer(m).points[id];

export const TC_DB_REEFER_MODULE: DraftModule<ReeferMeasures> = {
  key: 'tc-db-reefer-jacket',
  name: 'D.B. Reefer (Tailor & Cutter, 1938)',
  source: {
    book: 'tailor-and-cutter',
    bookTitle: 'The Tailor & Cutter and Outfitting News, 15 April 1938',
    at: 'p. 404 — "Reduced Model D.B. Reefer, Button One · Show Two"',
    plate: 'docs/sources/tailor-and-cutter/db-reefer-1938/plate.jpg',
  },
  note: 'A page with NO PROSE — every figure is written on the drawing. Three measures, two of them lengths: no waist girth, no seat, no across-back. Two pieces a side and no under-arm dart, the forepart\'s side seam being the back side line produced. Its Reduced Model is drawn to scale and holds it, so a drawn span is evidence',
  fields: [
    { key: 'breast', label: 'Breast', hint: 'Breast girth — the page\'s "Breast Size 36". The scale is half of it, and every width across the coat is a formula off one or the other' },
    { key: 'waistLength', label: 'Waist length', hint: 'Nape to the natural waist. The page draws a leader down the back construction line and no figure' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom. The page\'s second leader-with-no-number' },
  ],
  exampleMeasures: REEFER_EXAMPLE_MEASURES,
  validate: validateReefer,
  figures: [...REEFER_FIGURES, ...REEFER_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES],
  // Spans the plate draws, against what the draft builds. Unlike CPG's, MTOC's and First
  // Course's engravings these ARE evidence: the frame is fitted from the page's own construction
  // lines and is right to within 0.02in. The `plate` column is measured through it.
  drawn: [
    { label: 'the breast line (½ SC below the top line)', drafted: (m) => at(m, 'O').y - at(m, 'BC').y, plate: 8.94 },
    { label: 'the shoulder line (⅛ SC)', drafted: (m) => at(m, 'O').y - at(m, 'SL').y, plate: 2.25 },
    { label: 'the back side line (⅙ Breast + 2)', drafted: (m) => at(m, 'SL').x, plate: 8.0 },
    { label: 'the back neck (⅙ SC + ⅜)', drafted: (m) => at(m, 'NW').x, plate: 3.37 },
    { label: 'the back neck point, above the top line (1in)', drafted: (m) => at(m, 'NP').y, plate: 0.84 },
    { label: 'the back shoulder point', drafted: (m) => at(m, 'SP').x, plate: 8.72 },
    { label: 'SN above the breast line (¼ SC − ½)', drafted: (m) => at(m, 'SN').y - at(m, 'BC').y, plate: 3.98 },
    { label: 'UA above the breast line (2in)', drafted: (m) => at(m, 'UA').y - at(m, 'BC').y, plate: 2.07 },
    { label: 'the back\'s level underarm run, UA out to BU', drafted: (m) => at(m, 'BU').x - at(m, 'UA').x, plate: 0.49 },
    { label: 'the forepart\'s underarm below the back\'s (¼ ↓)', drafted: (m) => at(m, 'BU').y - at(m, 'SB').y, plate: 0.15 },
    { label: 'the forepart\'s level underarm run, SB out to FA', drafted: (m) => at(m, 'FA').x - at(m, 'SB').x, plate: 0.26 },
    { label: 'where the forepart\'s side seam reaches the back side line, below the breast line', drafted: (m) => at(m, 'BC').y - at(m, 'FB').y, plate: 3.2 },
    { label: 'the front of scye', drafted: (m) => at(m, 'FZ').x, plate: 13.01 },
    { label: 'the forepart\'s underarm station (½ beyond it)', drafted: (m) => at(m, 'FU').x - at(m, 'FZ').x, plate: 0.57 },
    { label: 'the neck vertical (⅙ SC + ½ forward of the scye)', drafted: (m) => at(m, 'NV').x - at(m, 'FZ').x, plate: 3.58 },
    { label: 'the neck point above the breast line (½ SC − ¼)', drafted: (m) => at(m, 'NF').y - at(m, 'BC').y, plate: 8.81 },
    { label: 'the forepart\'s shoulder end (Back Shoulder − ¼, swung)', drafted: (m) => at(m, 'FS').x, plate: 11.26 },
    { label: 'the front construction line (½ Breast + 2¾)', drafted: (m) => at(m, 'CF').x, plate: 20.77 },
    { label: 'the gorge end below the top line', drafted: (m) => -at(m, 'GE').y, plate: 3.17 },
    { label: 'the front edge (⅔ Breast + ¾)', drafted: (m) => at(m, 'FE').x, plate: 24.75 },
    { label: 'the wrap at the waist (4in)', drafted: (m) => at(m, 'EW').x - at(m, 'CF').x, plate: 4.04 },
    { label: 'the back\'s side seam at the waist (1in behind the forepart\'s)', drafted: (m) => at(m, 'FW').x - at(m, 'WK').x, plate: 0.97 },
    { label: 'and at the skirt line (1in again, the other way round)', drafted: (m) => at(m, 'KB').x - at(m, 'FK').x, plate: 0.95 },
    { label: 'the back\'s side seam behind the back side line at the skirt (¾in)', drafted: (m) => at(m, 'SL').x - at(m, 'KB').x, plate: 0.73 },
    { label: 'the centre back seam at the waist (½in)', drafted: (m) => at(m, 'WB').x, plate: 0.51 },
    { label: 'the skirt line below the waist (9in)', drafted: (m) => at(m, 'WC').y - at(m, 'KC').y, plate: 8.99 },
    { label: 'the back shoulder\'s rise off the shoulder line (½in)', drafted: (m) => at(m, 'SU').y - at(m, 'SL').y, plate: 0.55 },
    { label: 'and its step out to the shoulder point (¾in)', drafted: (m) => at(m, 'SP').x - at(m, 'SU').x, plate: 0.70 },
    { label: 'the hip pocket mouth (6½in, centred on FU\'s vertical)', drafted: (m) => at(m, 'PK2').x - at(m, 'PK1').x, plate: 6.47 },
    { label: 'its centre, against FU', drafted: (m) => (at(m, 'PK1').x + at(m, 'PK2').x) / 2 - at(m, 'FU').x, plate: 0.02 },
    { label: 'the chest welt\'s mouth', drafted: (m) => Math.hypot(at(m, 'CP2').x - at(m, 'CP1').x, at(m, 'CP2').y - at(m, 'CP1').y), plate: 4.49 },
    { label: 'the buttonhole bar', drafted: (m) => at(m, 'H2').x - at(m, 'H1').x, plate: 0.92 },
    { label: 'the lapel dart, mouth to point', drafted: (m) => Math.hypot((at(m, 'LD1').x + at(m, 'LD2').x) / 2 - at(m, 'LDP').x, (at(m, 'LD1').y + at(m, 'LD2').y) / 2 - at(m, 'LDP').y), plate: 3.94 },
  ],
  open: [
    'THE TWO SIDE SEAM EDGES ARE A THIRD OF AN INCH APART, AND THE PAGE\'S OWN ARE A QUARTER. Whole, the back\'s edge comes out 21.79in and the forepart\'s 21.46. It is all above the waist, and drafting the blade hollow the plate draws did not close it: the same two runs measured on the drawing give 9.66 and 9.42, a quarter, against 9.60 and 9.28 here. So the page draws the back longer over the blade and the forepart is worked on to it, or the drawing is an eighth out at one end and a sixteenth at the other. Nothing here is fitted to hide it, and `reeferSeamPairs` prints both numbers.',
    'THE FOREPART\'S SIDE SEAM STILL TURNS 8.4° AT THE WAIST, WHERE THE DRAWING TURNS ABOUT 4.6. Above the waist that seam is the back side line ruled — the plate holds it dead at 8.00 from 12.3 down to 16.5 — so there is nowhere for the turn to go, and the drawing itself puts a corner there. What the drawing does below the waist is spend the turn faster than a single run through `FK` can: it leaves the waist at 0.08in an inch, is at 0.14 half an inch later and 0.19 by 19.3. A bearing read off the plate at `FW` would draft that and replace `forepartSideBow`; it has not been read. The back\'s corner at the waist is 3.6° against the drawing\'s 2.9, the blade hollow being drafted.',
    'THE DRAFTED ARMHOLE IS 17.7in AND THE PAGE PRINTS 18½. "Scye Circumference 18½″ For Sleeve" is written inside the drawn armhole and is the only external ruler this draft has. Back scye 6.06 — including the half inch of level underarm out to `BU` — plus front scye 11.67 is 17.73. The *drawn* teardrop measures about the same, so three quarters of an inch of the page\'s own figure is not in the page\'s own drawing either, which matters because the sleeve on the lower half of the plate is drafted off that 18½ through 1/12 SCYE and ¼ SCYE − ¾.',
    'THE PAGE\'S `¼ ↓` AT THE UNDERARM IS DRAWN 0.15. Every other figure on this plate lands inside 0.08in; this one is 0.10 out, on the only drop the page writes down there. Drafted at the printed quarter, because a stated figure beats a drawn span even here.',
    'WHERE THE FOREPART\'S SIDE SEAM MEETS THE BACK SIDE LINE IS A PLATE READING, NOT A FORMULA. 3.2in below the breast line, followed row by row — the seam leaves `SB` at 8.49, crosses the breast line at 8.30 and holds 8.00 from about 12.2 down. Nothing on the page places it, and no proportion of the scale or the breast lands on it any better than the measurement does.',
    'THE FIGURE AT THE GORGE END READS ⅓ SC + ¼ AND THE PLATE DRAWS HALF OF IT. Six and a quarter inches below the top line against 3.17 drawn, on a frame good to 0.02in — and 6¼ would put the neck point below the middle of the chest. Cut out and set beside the known ⅙ of "⅙ SC + ⅜" two inches away, the denominators are drawn differently and this one reads as a 3. Drafted at ⅙ SC + ¼ = 3.25 on your ruling — "draw whatever is proportional to the diagram" — which fits the drawing to 0.08in. **What the label actually says is still open**: you did not read one there at all.',
    'THE FRONT HEM FALLS AN INCH BELOW THE FULL-LENGTH LINE. The back\'s hem sits on it, level, from the centre back out to its side seam; the forepart\'s runs from its own corner down to 29.5 at the front edge. Nothing on the page accounts for the inch, and it is the largest unlabelled thing on the drawing. Drafted as measured, with the sag between the two corners as a figure.',
    'WHAT PLACES THE FRONT OF SCYE. 13.01 is drawn and no formula is printed for it. ¼ SC + ½ forward of the back side line gives 13.00 and ⅓ Breast + 1 gives 13.00; the first is drafted because the whole scye is stepped off the back side line. There IS an arrow near it — the tail of "⅔ Breast + ¾ ⇒" — but that figure is the front edge, twice proved, so the arrow near the scye is unexplained.',
    'THE BACK WAIST DART\'S MOUTH IS DRAWN HALF AN INCH ABOVE THE WAIST LINE. Its two dots centroid at (10.87, 15.97) and (11.47, 15.99) where the waist line is 16.48, and the drawn legs are at their widest there — 0.60 against the page\'s ¾. The front dart\'s mouth is on the waist line, 15.88 to 16.37, 0.49 against the page\'s ½. Both are drafted at the page\'s figure ON the waist line, because that is where the waist arithmetic takes them out.',
    'THE LAPEL DART\'S TWO LEGS DO NOT CLOSE ON ITS POINT. The point is where the drawn line stops, (19.24, 6.92), four inches below the mouth — the back leg is drawn the whole way to it and a straight from the mouth is that leg, slope for slope. But the gap between the two legs shuts at about 5.7 by its own rate — 0.26in at 3.16 below the top line, 0.145 at 3.98, 0.07 at 5.01 — so the front leg is drawn a shade steep and runs into the back leg an inch and a quarter early. Drafted to the point, it sits 0.06in inside its own ink at 5.2.',
    'THE HIP POCKET HAS A MOUTH AND NOTHING ELSE. The page draws the 6½in line and a serif at each end and no depth, no flap and no jets — MTOC\'s own reefer says "the pockets are jetted only" for its Diagram 16, and this page says nothing. Left as a mouth rather than invented. The chest pocket IS drawn as a finished welt and is drafted as the rectangle the plate draws.',
    'THE CENTRE BACK IS NOT A SEAM, AND IS DRAFTED STRAIGHT. Your reading, and MTOC\'s lounge is the same: the back is cut whole and the half inch the page marks in at the waist is shaping that presses open. So it carries no turning, and the mirror join registered on it is kept as the CHECK ON THE BACK NECK — laid against its own reflection the neckline runs on across the centre back only where it meets it square — and not as stitching. That is also what makes the breast arithmetic right: measured with none taken off at the centre back, this page\'s ½ Breast + 2¾ lands on MTOC\'s own constant of body + 4½in. Straight is a separate reading: half an inch at the waist and half an inch at the hem, and nothing between the breast line and the waist measures away from a ruled line, where every other coat here hollows it.',
    'SHOULD THE TWO WAIST DARTS RUN DOWN ONTO THE HIP POCKET\'S MOUTH? The plate draws both dart points on the mouth, at 19.21 below the top line. Drafted, both points stop at 19.1, and the drafted mouth is 19.24 below the top line at the back dart and 19.44 at the front one — so the back dart stops 0.14in short of it and the front one 0.34in.',
    'WHAT SIZE ARE THE BUTTONS? The page draws them as circles and writes no diameter. Drafted at 0.75in, 30 ligne; MTOC\'s lounge takes 32 ligne, 0.80in. Which should the reefer carry?',
    'THE SEAM ALLOWANCE IS CARRIED, NOT READ. ¼in, from MTOC Ch X p. 94 and First Course — this magazine\'s own house books. The page states none because it states nothing.',
    'THE SLEEVE ON THE LOWER HALF OF THE PAGE IS DRAFTED — `tc-db-reefer-sleeve` — AND IT DISAGREES WITH THE 18½ TOO. Its two figures struck off SCYE are drawn 1.480 and 3.776, where the printed 18½ gives 1.542 and 3.875 and THIS coat\'s drafted armhole gives 1.478 and 3.683. So the drawing is struck off an armhole of about 18 at both ends of the page. What argues the other way is the cap: both sleeve halves together come to 20.37in, which is 14.9% over 17.73 and 10.1% over 18½, and 7-10% is what Müller allows a bespoke coat. Settling this settles both drafts.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftReeferPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftReeferAnnotations(draftReefer(m).points),
  points: (m) => describePoints(REEFER_POINTS, draftReefer(m).points),
  joins: (m) => reeferJoins(m),
  lapel: (m) => draftReeferPieces(m).lapel,
};
