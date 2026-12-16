/**
 * Diagram 22 Section A's construction lines and points, as scene annotations: the S.B.
 * dinner jacket's skeleton with the cutaway's lines taken off and the double-breasted
 * front's put on — X's vertical, the crease line to 41, the hem on to Z, the right
 * forepart's dash line, and the button-one-show-two marks with their holes mirrored.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { dartMouth } from '../pieces';
import { jettedRun } from '../pockets';
import { FRONT_DART_TOP_BELOW_CHEST, JETS, gorgeDart, type DinnerPoints } from './dinnerJacket';
import { BUTTON_DIAMETER, frontDart, pocketMouth, underArmDart, type JacketPoints } from './loungeJacket';
import { asPath } from './loungeJacketPieces';
import { gorge } from './dbDinnerJacketSeams';
import { dbButtonholes, dbButtons, rightForepartHem, type DbDinnerPointId, type DbDinnerPoints } from './dbDinnerJacket';

const LABELLED: readonly DbDinnerPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41',
  'A', 'B', 'C', 'D', 'E', 'F', 'L', 'M', 'N', 'P', 'W', 'X', 'Y', 'Z',
  'LP', 'SB', 'SE', 'SS', 'BM',
];

const GUIDES: readonly (readonly [DbDinnerPointId, DbDinnerPointId])[] = [
  ['0', '4'], ['0', '7'], ['9', '14'], ['10', '13'], ['1', '22'], ['2', 'X'], ['3', '19'], ['4', 'Y'],
  ['12', '14'], ['A', 'D'], ['23', '24'], ['22', '31'], ['36', 'M'], ['19', 'C'], ['20', 'P'],
  ['X', 'Z'], // X's vertical: the front edge below the roll, "square down"
];

const SWEEPS: readonly (readonly [DbDinnerPointId, DbDinnerPointId])[] = [
  ['16', '8'], ['24', '14'], ['27', '26'], ['5', '32'],
  ['41', 'N'], // the crease line, from the roll foot 2½in below the waist to the collar stand
  ['40', 'L'], ['F', '35'], ['18', 'B'],
];

/** The two body darts and the gorge dart — the S.B. dinner jacket's, marked on the piece. */
function folds(p: DbDinnerPoints): FoldSpec<DbDinnerPointId>[] {
  const lounge = p as unknown as JacketPoints;
  const out: FoldSpec<DbDinnerPointId>[] = [];
  const tipY = p['1'].y - FRONT_DART_TOP_BELOW_CHEST;
  for (const dart of [underArmDart(lounge), frontDart(lounge, tipY)]) {
    const [near, far] = dartMouth({ from: dart.tipDown, to: dart.tipUp }, dart.belly, dart.width, p['F']);
    const ring: Point[] = [dart.tipUp, near, dart.tipDown, far, dart.tipUp];
    for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  }
  const g = gorgeDart(p as unknown as DinnerPoints, asPath(gorge(p), p['24']));
  const lens: Point[] = [g.mouthA, g.tip, g.mouthB, g.mouthA];
  for (let i = 1; i < lens.length; i++) out.push({ kind: 'between', from: lens[i - 1]!, to: lens[i]! });
  return out;
}

export function draftDbDinnerAnnotations(points: DbDinnerPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    folds: folds(points),
    markings: [
      ...jettedRun(pocketMouth(points as unknown as JacketPoints), JETS),
      ...dbButtonholes(points),
      rightForepartHem(points),
    ],
    buttons: dbButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
