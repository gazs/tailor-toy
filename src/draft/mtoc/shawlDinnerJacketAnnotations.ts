/**
 * Diagram 22 Section B's construction lines and points, as scene annotations — Section A's
 * skeleton without the peak, and with the gorge's step-off 40 → L running the full 7½in.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { dartMouth } from '../pieces';
import { jettedRun } from '../pockets';
import { FRONT_DART_TOP_BELOW_CHEST, JETS, gorgeDart } from './dinnerJacket';
import { BUTTON_DIAMETER, frontDart, pocketMouth, underArmDart, type JacketPoints } from './loungeJacket';
import { asPath } from './loungeJacketPieces';
import { gorge } from './shawlDinnerJacketSeams';
import { dbButtonholes, dbButtons, rightForepartHem } from './dbDinnerJacket';
import { SHAWL_DART_ALONG, type ShawlPointId, type ShawlPoints } from './shawlDinnerJacket';

const LABELLED: readonly ShawlPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41',
  'A', 'B', 'C', 'D', 'E', 'F', 'L', 'M', 'N', 'P', 'W', 'X', 'Y', 'Z',
  'SB', 'SE', 'SS', 'BM',
];

const GUIDES: readonly (readonly [ShawlPointId, ShawlPointId])[] = [
  ['0', '4'], ['0', '7'], ['9', '14'], ['10', '13'], ['1', '22'], ['2', 'X'], ['3', '19'], ['4', 'Y'],
  ['12', '14'], ['A', 'D'], ['23', '24'], ['22', '31'], ['36', 'M'], ['19', 'C'], ['20', 'P'],
  ['X', 'Z'],
];

const SWEEPS: readonly (readonly [ShawlPointId, ShawlPointId])[] = [
  ['16', '8'], ['24', '14'], ['27', '26'], ['5', '32'],
  ['41', 'N'], ['40', 'L'], ['F', '35'], ['18', 'B'],
];

function folds(p: ShawlPoints, run: ReturnType<typeof asPath>): FoldSpec<ShawlPointId>[] {
  const lounge = p as unknown as JacketPoints;
  const out: FoldSpec<ShawlPointId>[] = [];
  const tipY = p['1'].y - FRONT_DART_TOP_BELOW_CHEST;
  for (const dart of [underArmDart(lounge), frontDart(lounge, tipY)]) {
    const [near, far] = dartMouth({ from: dart.tipDown, to: dart.tipUp }, dart.belly, dart.width, p['F']);
    const ring: Point[] = [dart.tipUp, near, dart.tipDown, far, dart.tipUp];
    for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  }
  const g = gorgeDart(p, run, SHAWL_DART_ALONG);
  const lens: Point[] = [g.mouthA, g.tip, g.mouthB, g.mouthA];
  for (let i = 1; i < lens.length; i++) out.push({ kind: 'between', from: lens[i - 1]!, to: lens[i]! });
  return out;
}

export function draftShawlAnnotations(points: ShawlPoints, run = asPath(gorge(points), points['24'])): Annotation[] {
  return buildAnnotations(points, {
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    folds: folds(points, run),
    markings: [
      ...jettedRun(pocketMouth(points as unknown as JacketPoints), JETS),
      ...dbButtonholes(points),
      rightForepartHem(points),
    ],
    // p. 117's NOTE: Section A's button-one-show-two front "can be adopted for the shawl model".
    buttons: dbButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
