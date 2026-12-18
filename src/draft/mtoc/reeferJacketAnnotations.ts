/**
 * MTOC Diagram 16's construction lines and points, as scene annotations.
 *
 * The shared construction is the lounge's, so most of this file is the lounge's
 * skeleton with the single-breasted front's lines taken off and the reefer's put on:
 * the P vertical for the centre-line-and-a-half of overlap, the crease line running to
 * the roll foot instead of to a top button, the hem to RD, the opened gorge dart, and
 * the button-two-show-three marks — buttons on the drafted half, their reflections
 * drawn as buttonholes so the lap reads off one piece.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { dartMouth } from '../pieces';
import { jettedRun } from '../pockets';
import { BUTTON_DIAMETER, frontDart, pocketMouth, underArmDart, type JacketPoints } from './loungeJacket';
import { asPath } from './loungeJacketPieces';
import { reeferGorge } from './reeferJacketSeams';
import {
  JETS,
  SHOW_BUTTON_BELOW_CHEST,
  reeferButtonholes,
  reeferButtons,
  reeferGorgeDart,
  type ReeferPointId,
  type ReeferPoints,
} from './reeferJacket';

/** Every point this draft names: the lounge's, less its front's own three (41, FW, FR),
 * plus P and RF. */
const REEFER_LABELLED: readonly ReeferPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '39', '40',
  'A', 'B', 'C', 'D', 'E', 'F', 'H', 'M', 'N',
  'P', 'RF', 'LN', 'LP', 'RD', 'SB', 'SE', 'SS', 'BM',
];

/** The lounge's construction lines, with the chest line run out to P and the P
 * vertical added — the reefer's own square-down. */
const REEFER_GUIDES: readonly (readonly [ReeferPointId, ReeferPointId])[] = [
  ['0', '4'],
  ['0', '7'],
  ['9', '14'],
  ['10', '13'],
  ['1', 'P'], // the chest line, now running to the overlap
  ['2', '30'],
  ['3', '19'],
  ['4', '31'],
  ['12', '14'],
  ['A', 'D'],
  ['23', '24'],
  ['22', '31'], // the centre line, 22-30-31 — still drawn: it is what P is measured from
  ['P', '35'], // "square down to 35": the front edge's vertical
  ['36', 'M'],
  ['19', 'C'],
];

/** The lounge's working lines, with the crease line rolled to RF and the hem to RD. */
const REEFER_SWEEPS: readonly (readonly [ReeferPointId, ReeferPointId])[] = [
  ['16', '8'],
  ['24', '14'],
  ['27', '26'],
  ['5', '32'],
  ['N', 'RF'], // the crease line: a double-breasted lapel rolls to the centre button's height
  ['H', '24'],
  ['F', 'RD'], // the hem line, running past 35's vertical to the front hang
  ['18', 'B'],
];

/**
 * The two body darts — the lounge's, with the front dart's tip at the
 * show button's height since this draft has no 41 — plus the reefer's own two marks:
 * the **opened gorge dart** (a lens, where the lounge draws a seamed line). The buttons
 * are drawn as buttons, in the spec's own list.
 */
function folds(p: ReeferPoints): FoldSpec<ReeferPointId>[] {
  const lp = p as unknown as JacketPoints;
  const out: FoldSpec<ReeferPointId>[] = [];
  for (const dart of [underArmDart(lp), frontDart(lp, p['1'].y - SHOW_BUTTON_BELOW_CHEST)]) {
    const [near, far] = dartMouth({ from: dart.tipDown, to: dart.tipUp }, dart.belly, dart.width, p['F']);
    const ring: Point[] = [dart.tipUp, near, dart.tipDown, far, dart.tipUp];
    for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  }

  // On the gorge run itself, not on the 24→LN chord — `pieces.ts#mouthOnEdge`.
  const gorge = reeferGorgeDart(p, asPath(reeferGorge(p), p['24']));
  out.push({ kind: 'between', from: gorge.mouthA, to: gorge.tip });
  out.push({ kind: 'between', from: gorge.mouthB, to: gorge.tip });

  return out;
}

/**
 * The pocket, in the style p. 98 gives it: *"the pockets are jetted only—no flaps being
 * attached in this case."* The mouth with its two `JETS` round it, square at both ends —
 * a jet is a folded strip and there is nothing to shape — which is what Diagram 16 draws
 * where Diagram 15 draws a flap.
 *
 * The breast pocket the same paragraph calls usual (*"An outside breast pocket (welted)
 * is usual in this type of jacket"*) is **not** drawn: the plate does not draw it either,
 * and it carries no figure anywhere on the page.
 */
export function pocket(p: ReeferPoints): readonly (readonly [Point, Point])[] {
  return jettedRun(pocketMouth(p as unknown as JacketPoints), JETS);
}

export function draftReeferAnnotations(points: ReeferPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: REEFER_LABELLED,
    guides: REEFER_GUIDES,
    sweeps: REEFER_SWEEPS,
    folds: folds(points),
    // The pocket, and the buttonholes: the button row reflected across the centre line,
    // so the lap of a double-breasted front can be read off the one drafted forepart.
    markings: [...pocket(points), ...reeferButtonholes(points)],
    // The button-two-show-three front's row — the show button above the roll, the centre
    // one just below the waist and the lower one a pitch under it. One row of BUTTONS,
    // because the forepart is one piece; the mirror's row is drawn as the buttonholes
    // above. See `reeferJacket.ts`.
    buttons: reeferButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
