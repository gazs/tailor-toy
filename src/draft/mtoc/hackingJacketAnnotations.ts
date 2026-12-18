/**
 * MTOC Diagram 19's construction lines and points, as scene annotations.
 *
 * The lounge's own header applies: the back and the forepart share every horizontal, the
 * draft builds downward, and the two side seams cross. Three things this skeleton shows
 * that the lounge's does not:
 *
 * - **the flare** — 19 and 34 sit an inch either side of D, and C and F an inch and a
 *   half either side of its vertical, so the two side seams part company by three inches
 *   at the hem;
 * - **the slit**, drawn as a fold line from each tack to the hem — the piece itself is
 *   cut an inch outside it, which is the inlay;
 * - **the dropped suppression line**, the level 41 sits on, ⅜in under the waist line.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { dartMouth } from '../pieces';
import { flapRun } from '../pockets';
import { chestDart, BUTTON_DIAMETER, frontButtons, type JacketPoints } from './loungeJacket';
import {
  BUTTON_PITCH,
  CHEST_DART_DROP,
  CHEST_DART_LEAN,
  POCKET_FLAP_SLANTED,
  frontDart,
  pocketMouth,
  suppressionLine,
  underArmDart,
  type HackingPointId,
  type HackingPoints,
} from './hackingJacket';
import { backVent, forepartVent } from './hackingJacketSeams';

/** Every point the draft names — the book's forty-one numbers and nine letters, and the six this repo mints. */
const HACKING_LABELLED: readonly HackingPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41',
  'A', 'B', 'C', 'D', 'E', 'F', 'H', 'M', 'N',
  'LN', 'LP', 'NP', 'SB', 'SE', 'SS', 'BM',
];

/** The construction lines a cutter would square on the cloth — the lounge's, less the one C does not sit on here. */
const HACKING_GUIDES: readonly (readonly [HackingPointId, HackingPointId])[] = [
  ['0', '4'],
  ['0', '7'],
  ['9', '14'],
  ['10', '13'],
  ['1', '22'],
  ['2', '30'],
  ['3', '19'],
  ['4', '31'],
  ['12', '14'],
  // Squared down from A through B and D — and on this draft it is the line the whole
  // skirt is measured off: 19 and 34 an inch either side, C and F an inch and a half.
  ['A', 'D'],
  ['23', '24'],
  ['22', '31'],
  ['36', 'M'],
];

/** Working lines: the shoulder guides, the scye's chord, the waist tape, the crease line, the hem. */
const HACKING_SWEEPS: readonly (readonly [HackingPointId, HackingPointId])[] = [
  ['16', '8'],
  ['24', '14'],
  ['27', '26'],
  // The waist tape: half the waist, bare, from 5 — see `waistPoint` for what the
  // plate says about that and why the draft still does it this way.
  ['5', '32'],
  ['41', 'N'], // the crease line: on a button-two front it runs to the waist
  ['H', '24'],
  ['F', '35'], // the hem line the book states — "connect with F"; the drawn edge hangs below it and rounds up short of 35
  ['18', 'B'], // the side seams' shared line, carrying the balance mark
];

/**
 * The two darts, the sloped pocket mouth, and the dropped suppression line.
 *
 * The darts are marked on the piece rather than cut out of it, as the lounge's are. The
 * under-arm one dies on the mouth — which slopes here, so it leans with it — and the
 * front one is closed at both ends inside the piece.
 */
function folds(p: HackingPoints): FoldSpec<HackingPointId>[] {
  // The chest dart at the gorge, one line down from LN — this draft's own two figures on
  // the lounge's construction.
  const chest = chestDart(p, CHEST_DART_DROP, CHEST_DART_LEAN);
  const out: FoldSpec<HackingPointId>[] = [{ kind: 'between', from: chest.from, to: chest.to }];
  for (const dart of [underArmDart(p), frontDart(p)]) {
    const [near, far] = dartMouth({ from: dart.tipDown, to: dart.tipUp }, dart.belly, dart.width, p['F']);
    const ring: Point[] = [dart.tipUp, near, dart.tipDown, far, dart.tipUp];
    for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  }
  const drop = suppressionLine(p);
  out.push({ kind: 'between', from: drop.back, to: drop.front });
  // The slits' own edges: the book's 19 -> C and 34 -> F, which are FOLD lines here —
  // the piece is cut an inch outside them and turned back on them. Drawn as folds for
  // that reason, and because on the finished coat they are the edges of the slit.
  for (const v of [backVent(p), forepartVent(p)]) {
    out.push({ kind: 'between', from: v.fold[0]!, to: v.fold[1]! });
  }
  return out;
}

/**
 * The pocket, in the style p. 107 gives the model: *"slanting side pockets, with flaps."*
 *
 * The lounge's flap figures on this draft's own sloped mouth, hung the way a slanted
 * pocket's flap hangs — `POCKET_FLAP_SLANTED`, which is `POCKET_FLAP` with its ends
 * **plumb** instead of square to the mouth, so the flap is a parallelogram. Diagram 19
 * draws the same thing at the same size: about 2in deep, its front bottom corner rounded
 * away, its back edge falling plumb but for the ¼in of kick. Single-breasted, so the
 * front corner takes the full round.
 *
 * The ticket pocket the same paragraph offers — *"in some cases, an outside flapped
 * ticket pocket is placed on the right forepart—about 1½″ above the side pocket"* — is
 * not drawn: Diagram 19 does not draw one, and "in some cases" is not a construction.
 */
export function pocket(p: HackingPoints): readonly (readonly [Point, Point])[] {
  return flapRun(pocketMouth(p), POCKET_FLAP_SLANTED);
}

export function draftHackingAnnotations(points: HackingPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: HACKING_LABELLED,
    guides: HACKING_GUIDES,
    sweeps: HACKING_SWEEPS,
    folds: folds(points),
    markings: pocket(points),
    // "Button-two fronts" (p. 107): two buttons down the centre line, the top one half an
    // inch below 41 as the lounge's is — see `BUTTON_PITCH` here for the drawn spacing.
    buttons: frontButtons(points as unknown as JacketPoints, 2, BUTTON_PITCH),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
