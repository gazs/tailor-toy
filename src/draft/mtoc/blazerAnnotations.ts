/**
 * MTOC Diagram 20's construction lines and points, as scene annotations.
 *
 * The lounge's skeleton with three differences, and each of them is something to look for
 * when laying this over p. 111:
 *
 * - **the centre back seam is the construction line**, 0 to 4, with 5 and 6 left as the
 *   dashed alternative the page offers rather than as corners of the piece;
 * - **the back shoulder's guide runs 16 to 8**, not to a point midway between 7 and 8;
 * - **there is one dart and a patch pocket**, where the lounge has two darts and a flap.
 *
 * And one thing that is *not* a difference and looks like one: this plate's body is drawn
 * to the lounge's measures, so laid over the engraving at this page's own 38in chest the
 * skeleton will stand about an inch proud at the hem and an inch wide at 22. That is the
 * finding in `singleBreastedBlazer.ts`'s header, not a misread instruction.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { dartMouth } from '../pieces';
import { patchRun } from '../pockets';
import { figureIn, type SeamTuning } from '../figures';
import { BLAZER_JACKET_FIGURES } from './blazerSeams';
import {
  pocketMouth,
  underArmDart,
  type BlazerPointId,
  type BlazerPoints,
} from './singleBreastedBlazer';
import {
  BUTTON_DIAMETER,
  CHEST_DART_DROP,
  CHEST_DART_LEAN,
  chestDart,
  frontButtons,
  type JacketPoints,
} from './loungeJacket';

/** Every point the draft names — the lounge's list less 39, which this front has no dart for, and FR. */
const BLAZER_LABELLED: readonly BlazerPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '40', '41',
  'A', 'B', 'C', 'D', 'E', 'F', 'H', 'M', 'N',
  'FW', 'LN', 'LP', 'NP', 'RD', 'SB', 'SE', 'SS', 'BM',
];

/**
 * The construction lines a cutter would square on the cloth — the lounge's, and they are
 * the lounge's because the blazer squares from the same 0 and steps off the same
 * horizontals. The four run to their full working length.
 */
const BLAZER_GUIDES: readonly (readonly [BlazerPointId, BlazerPointId])[] = [
  ['0', '4'], // the back construction line, which on this draft IS the centre back seam
  ['0', '7'], // the top line
  ['9', '14'],
  ['10', '13'],
  ['1', '22'], // the chest line
  ['2', '30'], // the waist line
  ['3', '19'], // the seat line
  ['4', '31'], // the bottom line
  ['12', '14'],
  ['A', 'D'],
  ['23', '24'],
  ['22', '31'], // the centre line
  ['36', 'M'],
  ['19', 'C'],
];

/**
 * Working lines: the guides, the waist tape, the crease line and the hem — the lounge's
 * list with **the back shoulder's guide redrawn to 8** and the lounge's own hollowed back
 * seam kept as a sweep, because on this draft it is the dashed alternative rather than an
 * edge.
 */
const BLAZER_SWEEPS: readonly (readonly [BlazerPointId, BlazerPointId])[] = [
  ['16', '8'], // "Connect 16 and 8 for the back shoulder-seam"
  ['1', '5'], // the dashed lounge contour the page offers: 1-5-6
  ['5', '6'],
  ['24', '14'], // the forepart shoulder slope guide, on which 25 is stepped off
  ['27', '26'], // the front scye's chord, with the 1/2in bow at 29
  ['5', '32'], // the waist tape
  ['41', 'N'], // the crease line
  ['H', '24'], // the line the square sits on at H
  ['F', '35'], // the hem line, which the front edge rounds into at RD
  ['18', 'B'], // the side seams' shared line
];

/**
 * The darts: the chest dart at the gorge, and **one** under-arm dart. *"No front dart need
 * be adopted in a garment of this type, unless the customer wishes for a rather
 * close-fitting waist."*
 *
 * Marked on the piece rather than cut out of it, for the lounge's reasons.
 */
function darts(p: BlazerPoints): FoldSpec<BlazerPointId>[] {
  const chest = chestDart(p, CHEST_DART_DROP, CHEST_DART_LEAN);
  const out: FoldSpec<BlazerPointId>[] = [{ kind: 'between', from: chest.from, to: chest.to }];
  const dart = underArmDart(p);
  const [near, far] = dartMouth({ from: dart.tipDown, to: dart.tipUp }, dart.belly, dart.width, p['F']);
  const ring: Point[] = [dart.tipUp, near, dart.tipDown, far, dart.tipUp];
  for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  return out;
}

/**
 * The pocket, as this plate draws it: a **patch**, hanging off its own mouth — *"The
 * present model has patch pockets, without flaps."*
 *
 * A marking and not a fold: nothing is folded along any of it, and the mouth is the patch's
 * own top edge, so it is drawn once. Its top and bottom run parallel to the hem, its front
 * edge hangs plumb and its back kicks out an inch — the tailor's three rules for a patch,
 * in `pockets.ts#patchRun`. The breast pocket the page mentions in the same
 * breath — *"It is usual for an outside breast pocket to be added, the same style as the
 * side pockets"* — is not drafted, for the reason the hacking's ticket pocket is not:
 * *"it is usual"* is not a construction, and Diagram 20 draws none.
 */
export function pocket(p: BlazerPoints, t?: SeamTuning): readonly (readonly [Point, Point])[] {
  return patchRun(pocketMouth(p), {
    depth: figureIn(BLAZER_JACKET_FIGURES, 'patchDepth', t),
    backKick: figureIn(BLAZER_JACKET_FIGURES, 'patchBackKick', t),
    cornerRound: figureIn(BLAZER_JACKET_FIGURES, 'patchCornerRound', t),
  });
}

export function draftBlazerAnnotations(points: BlazerPoints, t?: SeamTuning): Annotation[] {
  return buildAnnotations(points, {
    labelled: BLAZER_LABELLED,
    guides: BLAZER_GUIDES,
    sweeps: BLAZER_SWEEPS,
    folds: darts(points),
    markings: pocket(points, t),
    notches: [['NP', '24']],
    notchLength: 0.25,
    // *"…is made to button three."* The page gives the buttons no figures at all and the
    // plate draws none, so both are the lounge's: the top one half an inch below 41, and
    // 4⅛in apart. Style, and the tailor's to move.
    buttons: frontButtons(points as unknown as JacketPoints),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
