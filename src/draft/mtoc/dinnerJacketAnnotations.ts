/**
 * MTOC Diagram 21's construction lines and points, as scene annotations.
 *
 * The lounge's own header applies: the back and the forepart share every horizontal, the
 * draft builds downward, and the two side seams cross. Four things this skeleton shows
 * that the lounge's does not:
 *
 * - **L**, the end of the gorge, which on the book's own 36in chest lands on the centre
 *   line — square down from it and you hit 22;
 * - **the link button at 41**, ¾in *above* the waist line rather than three inches below
 *   the chest line, with the crease line running the whole chest to reach it;
 * - **W**, the higher end the book offers the under-arm dart, on 20's vertical; and **P**,
 *   where that dart would be cut through to the hem for the extending version;
 * - **no H, no 25, no FW**. This page places the gorge's end outright and its shoulder
 *   length to 26 itself, so the lounge's two construction points are not here — and its
 *   front edge at the waist *is* 41.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { dartMouth } from '../pieces';
import { jettedRun } from '../pockets';
import { gorge } from './dinnerJacketSeams';
import { FRONT_DART_TOP_BELOW_CHEST, JETS, gorgeDart, type DinnerPointId, type DinnerPoints } from './dinnerJacket';
import { BUTTON_DIAMETER, frontDart, pocketMouth, underArmDart, type JacketPoints } from './loungeJacket';
import { asPath } from './loungeJacketPieces';

/** Every point the draft names — the book's numbers and letters, and the six this repo mints. */
const DINNER_LABELLED: readonly DinnerPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41',
  'A', 'B', 'C', 'D', 'E', 'F', 'L', 'M', 'N', 'P', 'W',
  'FR', 'LP', 'RD', 'SB', 'SE', 'SS', 'BM',
];

/** The construction lines a cutter would square on the cloth — the lounge's, and 20's own vertical, which this page uses twice. */
const DINNER_GUIDES: readonly (readonly [DinnerPointId, DinnerPointId])[] = [
  ['0', '4'],
  ['0', '7'],
  ['9', '14'],
  ['10', '13'],
  ['1', '22'],
  ['2', '30'],
  ['3', '19'],
  ['4', '31'],
  ['12', '14'],
  ['A', 'D'],
  ['23', '24'], // squared up from 23 to the front neck point, carrying 40
  ['22', '31'], // the centre line
  ['36', 'M'],
  ['19', 'C'],
  // Squared down from 20 through W to P: the under-arm dart's own line, and the line the
  // extending version is cut along — Section A's "cut through from 20 to P".
  ['20', 'P'],
];

/**
 * Working lines: the two shoulder guides, the scye's chord, the waist tape, the crease
 * line, the gorge's own step-off and the hem line.
 *
 * As on the lounge, several of these carry points that are **not** on the seam they shape:
 * 28 is ½in from the scye at 29, and the front edge rounds away well inside 35. A point on
 * a guide mistaken for a point on an edge is `docs/mistakes.md` §3.
 */
const DINNER_SWEEPS: readonly (readonly [DinnerPointId, DinnerPointId])[] = [
  ['16', '8'], // the back shoulder's own guide
  ['24', '14'], // the forepart shoulder slope guide — drawn here, though the page says it left it off the plate "so that the Dinner Jacket outline may be seen more clearly"
  ['27', '26'], // the front scye's chord, with the 1/2in bow at 29
  ['5', '32'], // the waist tape: half the waist plus 2 1/2in, across both pieces
  ['41', 'N'], // the crease line, from the link button at the waist to the collar stand
  ['40', 'L'], // the gorge's step-off, level from 40
  ['F', '35'], // the hem line, which the front edge rounds into at RD
  ['18', 'B'], // the side seams' shared line, carrying the balance mark
];

/**
 * The two darts, the pocket mouth and the gorge dart — all **marked on the piece rather
 * than cut out of it**, which is the lounge's ruling and the tailor's.
 *
 * The two body darts are the lounge's construction with one figure changed: the front
 * dart's top is `FRONT_DART_TOP_BELOW_CHEST` rather than the top button's height, because
 * this front's only button is at the waist. See that constant.
 *
 * The gorge dart is this page's own — *"Take out a ¼″ dart at the gorge"* — and is drawn
 * as a lens on the 24→L chord.
 */
function folds(p: DinnerPoints): FoldSpec<DinnerPointId>[] {
  const lounge = p as unknown as JacketPoints;
  const out: FoldSpec<DinnerPointId>[] = [];
  const tipY = p['1'].y - FRONT_DART_TOP_BELOW_CHEST;
  for (const dart of [underArmDart(lounge), frontDart(lounge, tipY)]) {
    const [near, far] = dartMouth({ from: dart.tipDown, to: dart.tipUp }, dart.belly, dart.width, p['F']);
    const ring: Point[] = [dart.tipUp, near, dart.tipDown, far, dart.tipUp];
    for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  }
  // The mouth is placed ON the gorge run, so the run has to be built to place it.
  // The mouth is placed ON the gorge, so the run has to be built to place it.
  const g = gorgeDart(p, asPath(gorge(p), p['24']));
  const lens: Point[] = [g.mouthA, g.tip, g.mouthB, g.mouthA];
  for (let i = 1; i < lens.length; i++) out.push({ kind: 'between', from: lens[i - 1]!, to: lens[i]! });
  return out;
}

/**
 * The pocket: the lounge's mouth, jetted — *"The most usual side-pocket style is the
 * jetted"*, which is this page's one stated departure from the lounge's flap. See
 * `dinnerJacket.ts#JETS`.
 */
function pocket(p: DinnerPoints): readonly (readonly [Point, Point])[] {
  return jettedRun(pocketMouth(p as unknown as JacketPoints), JETS);
}

export function draftDinnerAnnotations(points: DinnerPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: DINNER_LABELLED,
    guides: DINNER_GUIDES,
    sweeps: DINNER_SWEEPS,
    folds: folds(points),
    markings: pocket(points),
    // "The fronts fasten with a link button" — ONE button, where the lounge has three,
    // and it is at **30**: on the centre line, on the waist line, which is where Diagram
    // 21 shows it and where a button goes. 41 is a point on the front EDGE — the ¾in
    // above the waist and the 1in out are the roll's end, not the button's place.
    buttons: ['30'],
    buttonDiameter: BUTTON_DIAMETER,
  });
}
