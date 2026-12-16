/**
 * The D.B. Dinner Jacket, behind the `DraftModule` interface — the S.B. dinner jacket's
 * measures, the S.B. dinner jacket's body, and Section A's front.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { validateJacket, type JacketMeasures } from '../jacketMeasures';
import { DINNER_EXAMPLE_MEASURES } from './dinnerJacket';
import { DB_DINNER_POINTS, DB_LAPEL_FIGURES, dbButtons, draftDbDinner, type DbDinnerPointId } from './dbDinnerJacket';
import { DB_DINNER_JACKET_FIGURES } from './dbDinnerJacketSeams';
import { draftDbDinnerPieces } from './dbDinnerJacketPieces';
import { draftDbDinnerAnnotations } from './dbDinnerJacketAnnotations';
import { jacketJoinsOf } from './loungeJacketJoins';
import type { JacketPoints } from './loungeJacket';
import { DINNER_JACKET_MODULE } from './dinnerJacketModule';

const at = (m: JacketMeasures, id: DbDinnerPointId) => draftDbDinner(m).points[id];

export const DB_DINNER_JACKET_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-db-dinner-jacket',
  name: 'D.B. Dinner Jacket',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 22, Sect. A, pp. 116–117',
    plate: 'docs/sources/mtoc/db-shawl-dinner-jackets/diagram-22-sect-a.png',
  },
  note:
    'The S.B. dinner jacket with double-breasted fronts — "its back section being produced exactly as that of ' +
    'the single-breasted model": a 3½in overlap at X, the roll to 41 2½in below the waist, button-one-show-two, ' +
    'a peaked lapel off a longer gorge, and the front plumb to Z',
  fields: DINNER_JACKET_MODULE.fields,
  exampleMeasures: DINNER_EXAMPLE_MEASURES,
  validate: validateJacket,
  figures: [...DB_DINNER_JACKET_FIGURES, ...DB_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES],
  // Section A's frame is built from its own construction lines (76.49 x 79.2 px/in, worst
  // station 0.19in), so a drawn span is worth stating; inside ~0.25in is agreement.
  drawn: [
    { label: '24 -> 40 (⅙ working scale + 1in)', drafted: (m) => at(m, '24').y - at(m, '40').y, plate: 3.8 },
    { label: '40 -> L  (⅓ working scale − 1in)', drafted: (m) => at(m, 'L').x - at(m, '40').x, plate: 5.13 },
    { label: '30 -> X  (3½in, the overlap)', drafted: (m) => at(m, 'X').x - at(m, '30').x, plate: 3.45 },
    { label: 'X -> 41  (2½in, down)', drafted: (m) => at(m, 'X').y - at(m, '41').y, plate: 2.45 },
    { label: '24 -> N  (1in, the collar stand)', drafted: (m) => at(m, 'N').x - at(m, '24').x, plate: 0.98 },
    { label: '31 -> 35 (1in)', drafted: (m) => at(m, '31').y - at(m, '35').y, plate: 1.15 },
    { label: 'Y -> Z   (1in, "the same")', drafted: (m) => at(m, 'Y').y - at(m, 'Z').y, plate: 1.21 },
    { label: 'the fastening buttons apart (5½in)', drafted: (m) => 2 * (at(m, '22').x - dbButtons(draftDbDinner(m).points)[1]!.x), plate: 5.44 },
    { label: 'the show button further out (¾ to 1in)', drafted: (m) => dbButtons(draftDbDinner(m).points)[1]!.x - dbButtons(draftDbDinner(m).points)[0]!.x, plate: 1.24 },
    { label: 'the show button above the fastening one ("roughly the same amount", 5½in)', drafted: (m) => dbButtons(draftDbDinner(m).points)[0]!.y - dbButtons(draftDbDinner(m).points)[1]!.y, plate: 5.0 },
    { label: 'waist line -> bottom line (the coat drawn short, as Diagram 21 is)', drafted: (m) => at(m, '2').y - at(m, '4').y, plate: 12.68 },
  ],
  open: [
    'THE KEPT READINGS WORK DIAGRAM 15\'S EXAMPLE, not this page\'s. Every point this draft does not replace carries the lounge\'s record (through the dinner jacket\'s table), and where that reading works a figure through it names Diagram 15. On this page\'s 29½in full length 4 is 30in below the top line (the lounge\'s 29½), and SE is ¼in below 18 where the lounge\'s is ⅜, so SS is ¼in down the shared side line. The coordinates in the table are this draft\'s; the arithmetic in those readings is the lounge\'s.',
    'THE PLATE DRAWS THE FOREPART ONLY, torn off at the side seam, and the frame is proved from its own construction lines (four verticals, four levels; worst station 0.19in). The bottom line is drawn 12.68in below the waist where the page\'s 29½in coat puts it 13.25 — 0.57in high, where Diagram 21 draws its own 0.34in high — and is left out of the frame.',
    'THE SHOW BUTTONS: the page gives "roughly the same amount vertically" as the 5½in lateral spacing, and "¾″ to 1″" further out. Drafted at 5½ up and 1 out; the plate draws 5.0 up and 1.24 out. The fastening pair is drawn 5.44in apart at 41\'s level, as stated.',
    '"THE LOWER BUTTONS ABOUT 1″ ABOVE THE POCKET LEVEL": the pocket is the lounge\'s construction (9½in up from M), which puts the fastening button 1.7in above it here; the plate draws its pocket 0.87in higher than that construction — as Diagram 21 does — and its button 0.7in above the drawn pocket. Which pocket height do you want, the lounge\'s rule or the drawing\'s?',
    'THE UNDER-ARM DART: "shown drafted in the usual way, with its termination marked at W". Drafted from 20 as the S.B. dinner jacket is, with W marked 1⅜in below it; the plate draws this dart\'s top 3.1in below the chest line, BELOW its own W. The front dart\'s top is the S.B. dinner jacket\'s 2⅛in below the chest line; the plate draws it about 3.9in below.',
    'THE LAPEL PEAK IS STYLE, off the plate: 6¾in in front of 24 and 1.3in below it (drawn 6.9 and 1.28 against the drawn 24). The page says nothing of the lapel\'s shape. The lapel\'s top edge L → LP is ruled straight, as the S.B. dinner jacket\'s is.',
    'THE LAPEL EDGE ROUND IS THE PLATE\'S 1.28in, fullest at 0.58 of the roll — against the S.B. dinner jacket\'s 1.06 and the reefer\'s 0.98, both the tailor\'s. His to move.',
    'THE GORGE HOLLOW IS THE PLATE\'S 0.83in off the 24→L chord, fullest 37% of the way from 24 — the S.B. dinner jacket\'s profile on a longer chord. The page places L and says nothing of the shape.',
    'THE HEM has a corner at 35: F → 35 is the lounge\'s sloping line (an inch below the bottom line at 35, "35 from 31 is 1″") and 35 → Z is level ("Z from Y is the same"), so the two meet at about 4°. The plate draws that corner. The right forepart\'s hem, 35 to ¼in above Z, is marked and not cut — "in order that it may be concealed by the left forepart".',
    '34 "may be located according to the amount of contour wanted at the hips". The lounge\'s location is kept, as on the S.B. dinner jacket; the plate draws 34 within 0.1in of it.',
    'The gorge dart, the pocket (jetted, the S.B. dinner jacket\'s), the extending under-arm dart of p. 115 and everything else the page does not restate are the S.B. dinner jacket\'s, with that draft\'s open questions.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftDbDinnerPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftDbDinnerAnnotations(draftDbDinner(m).points),
  points: (m) => describePoints(DB_DINNER_POINTS, draftDbDinner(m).points),
  joins: (m) => {
    const { points, edges } = draftDbDinnerPieces(m);
    return jacketJoinsOf(points as unknown as JacketPoints, edges);
  },
  lapel: (m) => draftDbDinnerPieces(m).lapel,
};
