/**
 * The Vincent lounge's construction lines and points, as scene annotations — the skeleton
 * to lay over p. 31. The back and forepart share every horizontal, and the draft builds
 * downward from O.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { dartMouth } from '../pieces';
import { flapRun } from '../pockets';
import {
  BUTTON_DIAMETER,
  VINCENT_POCKET_FLAP,
  WELT_DEPTH,
  VINCENT_JACKET_POINTS,
  frontButtons,
  pocketMouth,
  underarmCut,
  weltMouth,
  type VincentJacketPointId,
  type VincentJacketPoints,
} from './loungeJacket';

const LABELLED: readonly VincentJacketPointId[] = VINCENT_JACKET_POINTS.map((d) => d.id);

/** The lines a cutter squares and rules on the cloth. */
const GUIDES: readonly (readonly [VincentJacketPointId, VincentJacketPointId])[] = [
  ['O', '32'], // the back construction line
  ['O', '2.5'], // the top line
  ['3', '7.875'], // line 3
  ['5', '7.5'], // line 5
  ['9', '22'], // the depth-of-scye line
  ['17', '22w'], // the waist line
  ['32', 'R'], // the bottom line
  ['7.5', 'U'], // "line 7½", squared down from 7½ — SS stands ¼in in front of it
  ['12.5', '1.5'], // squared up above 12½, 1½in
  ['X', 'Y'], // X to Y
  ['Y', '20.5'], // the breast line, Y-Z-20½
  ['20.5', '20.5w'], // ...and on to the waist
  ['22', '22w'], // the button stand
];

/** Working lines: the sweeps' radii, the lines the side seams are squared off, the crease and the gorge line. */
const SWEEPS: readonly (readonly [VincentJacketPointId, VincentJacketPointId])[] = [
  ['12.5', 'X'], // front shoulder less back neck
  ['20.5', 'X'], // ...plus an inch
  ['A', 'B'], // the over-shoulder's back half
  ['1.5', 'FS'], // the over-shoulder's remainder, and "connect 1½ to end of shoulder"
  ['CWD', 'BW'], // "drop down ½in. below 17, and rule side with square"
  ['BW', 'BH'], // ...squared off it
  ['FW', '6'], // "measure in 6 inches; drop 1 inch"
  ['FW', 'FH'], // ...squared off it
  ['BK', 'CR'], // the crease, the collar system's A to B
];

/** The underarm cut, marked as its lens: point, mouth corner, point, mouth corner. */
function cut(p: VincentJacketPoints): FoldSpec<VincentJacketPointId>[] {
  const c = underarmCut(p);
  const [near, far] = dartMouth({ from: c.tipDown, to: c.tipUp }, c.belly, c.width, p['FH']);
  const ring: Point[] = [c.tipUp, near, c.tipDown, far, c.tipUp];
  const out: FoldSpec<VincentJacketPointId>[] = [];
  for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  return out;
}

export function draftVincentJacketAnnotations(points: VincentJacketPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    // The vent folds on the back seam's line below the tack.
    folds: [...cut(points), { kind: 'between', from: points['VT'], to: points['32'] }],
    markings: [
      ...flapRun(pocketMouth(points), VINCENT_POCKET_FLAP),
      ...flapRun(weltMouth(points), { depth: WELT_DEPTH, backKick: 0, frontRound: 0, sides: 'plumb' }),
    ],
    notches: [['NP', 'Z']],
    notchLength: 0.25,
    // "This jacket is made to button two" — at the waist and 4in below, on the centre line.
    buttons: frontButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
