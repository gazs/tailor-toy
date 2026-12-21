/**
 * The SRJM jacket — Lee Marsh's Savile Row Jacket Masterclass — behind the `DraftModule`
 * interface. Pure composition; the plate is the half-scale draft photographed, laid under
 * the draft through a frame proved off its own construction lines.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { SRJM_JACKET_EXAMPLE_MEASURES, validateSrjmJacket, type SrjmJacketMeasures } from './srjmMeasures';
import { SRJM_JACKET_LAPEL_FIGURES, SRJM_JACKET_POINTS, draftSrjmJacket, type SrjmJacketPointId } from './jacket';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { SRJM_JACKET_FIGURES } from './jacketSeams';
import { draftSrjmJacketPieces } from './jacketPieces';
import { srjmJacketJoins } from './jacketJoins';
import { draftSrjmJacketAnnotations } from './jacketAnnotations';

const at = (m: SrjmJacketMeasures, id: SrjmJacketPointId) => draftSrjmJacket(m).points[id];

export const SRJM_JACKET_MODULE: DraftModule<SrjmJacketMeasures> = {
  key: 'srjm-jacket',
  name: 'Jacket (SRJM, Lee Marsh)',
  source: {
    book: 'srjm',
    bookTitle: 'Savile Row Jacket Masterclass — Lee Marsh, course handout',
    at: '"Jacket & Draft — Draft system in ½ Scale for SRJM Students", Body Section, and the photographed draft',
    plate: 'docs/sources/srjm/jacket/draft.jpg',
  },
  note: 'A living English school\'s lounge. Nine measures and no scale, a ⅜in seam included in the block where every other English draft runs ¼, and a lapel the handout never mentions and the photograph draws',
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. ½ chest + 3in is the front; a sixth of it less 1in places the front of scye' },
    { key: 'scyeDepth', label: 'Depth of scye', hint: 'Taken, not computed. The chest line is this plus ⅜' },
    { key: 'backNeckToWaist', label: 'Back neck to waist', hint: 'The waist line' },
    { key: 'neckSize', label: 'Neck size', hint: 'A quarter of it, less ⅜, is the back neck width' },
    { key: 'halfBack', label: 'Half back', hint: 'Half the across-back, plus ⅜, places 12' },
    { key: 'halfWaist', label: 'Half waist', hint: 'Used in the waist check only' },
    { key: 'hip', label: 'Hip', hint: 'Used in the hip check only' },
    { key: 'shoulder', label: 'Shoulder', hint: 'The shoulder length: laid off on the front as is, on the back with ⅝ of ease' },
    { key: 'jacketLength', label: 'Jacket length', hint: 'The hem line at the back. The step says 30, the list says 29' },
  ],
  exampleMeasures: SRJM_JACKET_EXAMPLE_MEASURES,
  validate: validateSrjmJacket,
  figures: [...SRJM_JACKET_FIGURES, ...SRJM_JACKET_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES],
  drawn: [
    { label: '0 -> 1   the chest line (scye depth + ⅜)', drafted: (m) => at(m, '0').y - at(m, '1').y, plate: 9.96 },
    { label: '0 -> 4   the waist line', drafted: (m) => at(m, '0').y - at(m, '4').y, plate: 17.59 },
    { label: '0 -> 6   the hem line — drawn at 29½, between the list\'s 29 and the step\'s 30', drafted: (m) => at(m, '0').y - at(m, '6').y, plate: 29.5 },
    { label: '1 -> 12  half back + ⅜', drafted: (m) => at(m, '12').x - at(m, '1').x, plate: 8.81 },
    { label: '1 -> 25  ½ chest + 3', drafted: (m) => at(m, '25').x - at(m, '1').x, plate: 22.63 },
    { label: '12 -> 29 chest/6 − 1', drafted: (m) => at(m, '29').x - at(m, '12').x, plate: 5.48 },
    { label: '29 -> 31 half of 29-25 less ⅜', drafted: (m) => at(m, '31').x - at(m, '29').x, plate: 3.62 },
  ],
  open: [
    'THE POCKET MOUTH. The upper forepart ends at 49. The ½in step to 48 matches the width of the dart. Below the mouth, curve from 48 to 42. The sidebody continues straight from 48 to 39.',
    'THE LAPEL IS THE PHOTOGRAPH\'S, NOT THE TEXT\'S. The handout draws the break line to 56 and the gorge to where it crosses line 3, and its last front step is "square down front edge to hem". The photograph carries the front edge UP from 56 to line 3 and draws a heavy top edge along line 3 back to the break line: a notched lapel with its point and its notch level, about 3¾in wide measured level. Drafted as drawn — LP on line 3 a read 0.3in behind the front edge\'s line, the top edge LP → G, the edge rolling out 0.7in off its chord by the shared rule every lapel here is drawn with — with no figure from the page for any of it. Is that the house lapel, or the student\'s?',
    'THE FRONT SHOULDER\'S "SLIGHT CURVE". "Join 34 to 32 with a slight curve" — neither how much nor which way. Drawn hollow, toward the scye, at 0.08in, which is where the photograph\'s line sits against the straight guide 32 → 33; a slider.',
    'THE ARMHOLE TURNS A CORNER AT THE SIDE SEAM AND AT THE SHOULDER, AND THE INK DRAWS BOTH. The back\'s armhole is one curve 16 → 13 → 18, plumb only at 13, arriving at 18 about 11° off plumb; the underarm leaves the step\'s far end, ⅜ in front of 18, about 60° below level; the front scye runs straight off 34 for 36 where the back\'s leaves 16 for 14. All read off the photograph. Carrying the back\'s departure across the shoulder was tried and makes an S of the front scye. Across the side panel seam the armhole is carried, both edges leaving 37 plumb. `srjmJacketBreaks` prints all four corners.',
    'THE HEM LINE. The measures list says 29in, the step says "0-6 Jacket length;30 inch", and the photograph draws 29.5. The measure is used.',
    'THE WAIST CHECK. The numbered spans through 38 less the dart and three seams give 18⅞in. On the sewing lines, the shaped panels give 17.82in against the 17⅞in check. The stated full waist ease would give 19in per half.',
    'THE HIP CHECK. The sewing lines give 20.58in against the 20½in check. The stated full hip ease would give 21½in per half. Neither waist nor hip adjustments are automatic.',
    'THE UNDERARM CURVE\'S SHAPE. "Draw in armhole shape" with the 1¾in point on 12\'s diagonal as the only guide — a point the run passes through, not a direction. Drafted off the step\'s end at the read 60°, through that point, and level into 37, which the ink reaches the best part of an inch before 37 and runs along.',
    '"SQUARE DOWN 3/8 INCH TO 34" from 33, on a sloping line: read as plumb, which is what "square down" means everywhere else on the page. Perpendicular to 32 → 14 would move 34 about 1/8in.',
    '"½ INCH OUT FROM 29" for the armhole guide: read as ½in on the 45° diagonal up and BACK from 29, between 30 and 37, because that is the side the curve is on.',
    'THE FRONT\'S ROUND, 58 → 57, is "curve ruler and front shape pattern" — a template. Drawn as one cubic tangent to the hem at 58 and to the front edge at 57, its handles set so that it follows the photograph, which hugs the front edge and turns late.',
    'THE BREAST POCKET\'S DEPTH is not stated; the photograph draws it 1in, squared up from 52 and 53.',
    'THE HIP POCKET is a line — from 49 forward to ¼in past the dart\'s front leg — and nothing says flap or jet. Drawn as a jetted pocket ¼in either side of the line.',
    'THE SLEEVE is drafted off THIS armhole — `srjm-sleeve` — so a change here moves its crown and its cap ease with it.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftSrjmJacketPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftSrjmJacketAnnotations(draftSrjmJacket(m).points),
  points: (m) => describePoints(SRJM_JACKET_POINTS, draftSrjmJacket(m).points),
  joins: (m) => srjmJacketJoins(m),
  lapel: (m) => draftSrjmJacketPieces(m).lapel,
};
