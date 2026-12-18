/**
 * Diagram 71's construction lines and points, as scene annotations.
 *
 * The skeleton — points and guides, no outlines — is the fastest way to compare a
 * reading against the engraving on p. 268, and it is where a misread instruction shows
 * up as a dot in the wrong place. On this plate the comparison is worth having with one
 * caveat: the frame measures true to a tenth of an inch, so a **station** off by half an
 * inch is a finding, while a small *shaping* figure off by a quarter is this engraving's
 * ordinary habit.
 *
 * Three things to know before laying it over the plate:
 *
 * - **The back and the forepart share every horizontal.** They are drafted on one set of
 *   construction lines and overlap, so the chest line runs unbroken from 1 across to 18
 *   and the waist line from 2 across to 24.
 * - **The draft builds downward.** 0 is at the *top* of the back construction line, so
 *   every y below the top line is negative.
 * - **The two side seams do not start together.** The forepart's leaves 13 and the
 *   back's leaves the step, an inch in front of it — that inch is the drape, the two
 *   pieces overlapping, and the skeleton shows it as the 13→SS sweep.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { normalTo } from '../bookGeometry';
import { dartMouth } from '../pieces';
import { flapRun } from '../pockets';
import {
  BUTTON_DIAMETER,
  POCKET_FLAP,
  frontButtons,
  frontDart,
  pocketMouth,
  underArmDart,
  type WestEndPointId,
  type WestEndPoints,
} from './westEndLounge';

/**
 * Label the collar notch and gorge corner separately. Leave the lapel belly
 * and the intermediate scye knot unlabelled.
 */
const WEST_END_LABELLED: readonly WestEndPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27',
  '2x', 'A', 'B',
  'BS1', 'BSB', 'NP', 'SS', 'SF', 'SB', 'SE', 'FD', 'FE', 'FH', 'LS', 'LN', 'NT', 'CH',
];

/**
 * The construction lines a cutter would square on the cloth.
 *
 * *"Square both ways from 0"* is the whole frame, and every horizontal below runs to its
 * full working length because that is how the draft uses them: 16, 17 and 18 are stepped
 * off along the chest line from where the back seam crosses it, and the waist is applied
 * from 2x across to 24.
 */
const WEST_END_GUIDES: readonly (readonly [WestEndPointId, WestEndPointId])[] = [
  // The back construction line, 0-5-4-1-2-3, and the horizontals squared from it.
  ['0', '3'],
  ['0', '19'], // the top line, carrying 6 and 19
  ['5', '27'], // the 5 line, which carries 9 and 27
  ['4', '8'], // the across-back line
  ['1', '18'], // the chest line
  ['2', '24'], // the waist line
  ['3', '25'], // the bottom line
  // Verticals squared up and down.
  ['9', '10'], // 8's own line, squared up to 9 and down to 10
  ['21', 'B'], // squared down from 16 to B, the front of the under-arm dart
  ['19', '17'], // squared up from 17 to locate 19
  ['18', '25'], // the centre line, 18-24-25-27
  // The back seam itself: 0 through 2x, then plumb to the bottom.
  ['0', '2x'],
  ['2x', 'BSB'],
];

/**
 * Working lines: the forepart shoulder's guide, the scye's own station, the waist tape
 * and the hem line.
 *
 * Drawn as sweeps rather than as construction because none of them is an edge of
 * anything, and because **21 and 27 both lie on a guide and not on the run they shape** —
 * the scye passes a declared distance from 21 and the gorge is only aimed at 27. A point
 * on a guide mistaken for a point on an edge is `docs/mistakes.md` §3.
 */
const WEST_END_SWEEPS: readonly (readonly [WestEndPointId, WestEndPointId])[] = [
  ['NP', '9'], // "Draw a guide line from it to 9" — the forepart shoulder is measured along it
  ['16', '21'], // squared 2in up from 16, the scye's own station
  ['2x', '24'], // the waist tape: 2x→14 laid on 24 and measured back to 22
  ['23', '26'], // the hem line: "26 from 25 is 1″; connect with 23"
  ['NP', '27'], // 27 as "a guide for the run of gorge"
  ['13', 'SS'], // the inch at the underarm: forepart side-seam top, A, back side-seam top
  ['FE', 'CH'], // the crease line, from the break at the front edge up to the collar stand
];

/**
 * The two darts, **marked on the piece rather than cut out of it** — see
 * `westEndLoungePieces.ts`. Each is drawn as its lens: point, mouth corner, point, mouth
 * corner, with the corners spread square to the dart's own axis.
 */
function darts(p: WestEndPoints): FoldSpec<WestEndPointId>[] {
  const out: FoldSpec<WestEndPointId>[] = [];
  for (const dart of [underArmDart(p), frontDart(p)]) {
    const [near, far] = dartMouth({ from: dart.tipDown, to: dart.tipUp }, dart.belly, dart.width, p['15']);
    const ring: Point[] = [dart.tipUp, near, dart.tipDown, far, dart.tipUp];
    for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  }
  return out;
}

/**
 * The pocket: *"Side pockets are jetted, with flaps."*
 *
 * The page says what it is and never where. Mouth and flap are the tailor's house rules
 * and Diagram 15's figures — see `westEndLounge.ts#POCKET_MOUTH_LENGTH` — and all of it
 * is on the open list.
 */
export function pocket(p: WestEndPoints): readonly (readonly [Point, Point])[] {
  return flapRun(pocketMouth(p), POCKET_FLAP);
}

export function draftWestEndAnnotations(points: WestEndPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: WEST_END_LABELLED,
    guides: WEST_END_GUIDES,
    sweeps: WEST_END_SWEEPS,
    folds: darts(points),
    markings: pocket(points),
    // The notch, ticked into the gorge — a mark on that edge and not a corner of it.
    notches: [['NT', normalTo(points.LN, points.LS, points.NT, points.FE)]],
    notchLength: 0.25,
    // "The style is button-two" and no positions: both are the drawing's, and style.
    buttons: frontButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
