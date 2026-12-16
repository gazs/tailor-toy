/**
 * The Shawl-Collar Dinner Jacket, behind the `DraftModule` interface — the S.B. dinner
 * jacket's measures and body, Section A's double-breasted front, Section B's gorge and
 * shawl edge.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { flatten } from '../../geom/path';
import { validateJacket, type JacketMeasures } from '../jacketMeasures';
import { DINNER_EXAMPLE_MEASURES } from './dinnerJacket';
import { DINNER_JACKET_MODULE } from './dinnerJacketModule';
import {
  SHAWL_POINTS,
  STATED_WIDTH_AT_CHEST,
  STATED_WIDTH_AT_WAIST,
  draftShawl,
  shawlWidths,
  type ShawlPointId,
} from './shawlDinnerJacket';
import { SHAWL_DINNER_JACKET_FIGURES } from './shawlDinnerJacketSeams';
import { draftShawlPieces } from './shawlDinnerJacketPieces';
import { draftShawlAnnotations } from './shawlDinnerJacketAnnotations';
import { jacketJoinsOf } from './loungeJacketJoins';
import type { JacketPoints } from './loungeJacket';

const at = (m: JacketMeasures, id: ShawlPointId) => draftShawl(m).points[id];

/** The page's two widths, off the drafted edge. */
const widths = (m: JacketMeasures) => {
  const { points, edges } = draftShawlPieces(m);
  return shawlWidths(points, flatten(edges['front edge']!));
};

export const SHAWL_DINNER_JACKET_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-shawl-dinner-jacket',
  name: 'Shawl-Collar Dinner Jacket',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 22, Sect. B, pp. 116–117',
    plate: 'docs/sources/mtoc/db-shawl-dinner-jackets/diagram-22-sect-b.png',
  },
  note:
    'The D.B. dinner jacket with a shawl, or roll, collar: the gorge curved from 24 down to L, 5½in below and 7½in ' +
    'forward, and the front edge one round from L to the roll foot with no lapel point — "the style gives tailors ' +
    'scope for the creation of graceful and attractive lines"',
  fields: DINNER_JACKET_MODULE.fields,
  exampleMeasures: DINNER_EXAMPLE_MEASURES,
  validate: validateJacket,
  figures: [...SHAWL_DINNER_JACKET_FIGURES, ...LAPEL_EDGE_FIGURES],
  // Section B's frame is built from its own construction lines (74.98 x 78.36 px/in, worst
  // station 0.12in); inside ~0.25in is agreement.
  drawn: [
    { label: '24 -> 40 (⅓ working scale − ½in)', drafted: (m) => at(m, '24').y - at(m, '40').y, plate: 5.43 },
    { label: '40 -> L  (⅓ working scale + 1½in)', drafted: (m) => at(m, 'L').x - at(m, '40').x, plate: 7.81 },
    { label: '30 -> X  (3½in, "in the same way as in Section A")', drafted: (m) => at(m, 'X').x - at(m, '30').x, plate: 3.45 },
    { label: 'X -> 41  (2½in, down)', drafted: (m) => at(m, 'X').y - at(m, '41').y, plate: 2.42 },
    { label: '24 -> N  (Section A\'s 1in; this section draws the lounge\'s 1.4)', drafted: (m) => at(m, 'N').x - at(m, '24').x, plate: 1.41 },
    { label: `the lapel at the chest line, level from the crease (book: ${STATED_WIDTH_AT_CHEST}in)`, drafted: (m) => widths(m).atChest, plate: 4.57 },
    { label: `the lapel at the waist line, level from the crease (book: ${STATED_WIDTH_AT_WAIST}in — see the open list)`, drafted: (m) => widths(m).atWaist, plate: 1.97 },
  ],
  open: [
    'THE KEPT READINGS WORK DIAGRAM 15\'S EXAMPLE, not this page\'s. Every point this draft does not replace carries the lounge\'s record (through the dinner jacket\'s table), and where that reading works a figure through it names Diagram 15. On this page\'s 29½in full length 4 is 30in below the top line (the lounge\'s 29½), and SE is ¼in below 18 where the lounge\'s is ⅜, so SS is ¼in down the shared side line. The coordinates in the table are this draft\'s; the arithmetic in those readings is the lounge\'s.',
    'THE WIDTH AT THE WAIST LINE: the page says 3¼in and the plate draws 1.97, level from the crease. With 41 where the page puts it — 2½in below the waist, 3½ in front of the centre — a 3¼in lapel at the waist line would stand the edge 2½in in front of X\'s vertical there and bring it onto 41 at 45°. The drawn edge is one round from L to 41, and this draft draws that; the 4in at the chest line comes out at 4.57 drawn. Is 3¼ a misprint (2¼?), or is the width measured some other way?',
    'THE SHAWL EDGE has no lapel point: L is where the gorge stops and the round begins, and the lapel it describes has point and notch both at L (a zero top edge on the lapel table). The collar itself — Diagram 25, Section B, p. 126, "the shawl style of collar which was mentioned in connection with one of the dinner jackets" — is not drafted; no coat here yet cuts its collar.',
    'THE GORGE HOLLOW IS THE PLATE\'S: 1.22in off the 24→L chord, fullest 42% of the way from 24, on a chord 9.6in long. "Curve the gorge down from 24 to L, as shown" is the whole instruction. The gorge dart is placed on it by the S.B. dinner jacket\'s rule (0.6 of the way along); the plate draws it about 0.3 of the way, just past where the crease crosses.',
    'THE LAPEL EDGE ROUND IS THE PLATE\'S 1.40in, fullest at 0.58 of the roll, against Section A\'s 1.28. His to move; the page states the finished widths rather than the round.',
    'N IS SECTION A\'s 1in: Section B never names the collar stand, its plate draws 1.41in (the lounge\'s plate draws 1.22 dot to dot for 1⅛), and the NOTE adopts Section A\'s front for the shawl model. The buttons are Section A\'s for the same reason — the plate draws none.',
    'X and 41 "are located in the same way as in Section A", and L lands exactly on X\'s vertical on the book\'s 36in chest (16¾ + 7½ = 24¼ = 20¾ + 3½). At another size the two part: the front edge leaves L for 41 slightly out of plumb.',
    'The under-arm dart, W, P, the front dart\'s top, the pocket, the hem\'s corner at 35 and the rest are the D.B. dinner jacket\'s, with its open questions.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftShawlPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftShawlAnnotations(draftShawl(m).points),
  points: (m) => describePoints(SHAWL_POINTS, draftShawl(m).points),
  joins: (m) => {
    const { points, edges } = draftShawlPieces(m);
    return jacketJoinsOf(points as unknown as JacketPoints, edges);
  },
  lapel: (m) => draftShawlPieces(m).lapel,
};
