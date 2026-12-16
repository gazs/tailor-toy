/**
 * Diagram 14's construction lines, labelled points and markings: the two cuts, the hip
 * pocket's mouth, the breast pocket welt the plate draws, the pitch and the buttons.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Path, Point } from '../../geom/types';
import { at } from '../bookGeometry';
import {
  BUTTON_DIAMETER,
  FRONT_CUT_WIDTH,
  breastWelt,
  frontButtons,
  pocketMouth,
  underArmCutWidth,
  type SbJacketPointId,
  type SbJacketPoints,
} from './sbJacket';

const LABELLED: readonly SbJacketPointId[] = [
  'O', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '39', '40',
  '41', '42', '43', '44', '45', 'A', 'B', 'C', 'D', 'P',
];

const GUIDES: readonly (readonly [SbJacketPointId, SbJacketPointId])[] = [
  ['O', '4'], // the back construction line
  ['8', '23'],
  ['7', '22'],
  ['1', '14'], // the chest line
  ['2', '31'], // the waist line
  ['3', '16'],
  ['4', '17'], // the bottom line
  ['23', '21'], // squared up from 21 to 22 and 23
  ['23', '26'],
  ['19', '20'],
  ['20', '40'],
  ['14', '18'], // the centre line, squared down to 15, 16 and 17
  ['13', '29'],
  ['C', 'B'], // the hip pocket line
];

const SWEEPS: readonly (readonly [SbJacketPointId, SbJacketPointId])[] = [
  ['20', '24'], // the front shoulder's guide line, 27 on it
  ['28', '29'], // the chord the front scye bows off, drawn on the plate
  ['40', '41'],
  ['42', '41'], // the gorge line
  ['44', '43'], // the crease line
  ['36', '18'], // the hem run the page names
];

/** A cut marked as a fold: tip up, the two legs at the waist, tip down. */
function cut(up: Point, frontLeg: Point, backLeg: Point, down: Point): FoldSpec<SbJacketPointId>[] {
  const ring = [up, frontLeg, down, backLeg, up];
  const out: FoldSpec<SbJacketPointId>[] = [];
  for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  return out;
}

function folds(p: SbJacketPoints): FoldSpec<SbJacketPointId>[] {
  const w = underArmCutWidth(p);
  return [
    // The under-arm cut: its front leg on 37's own line, its back leg through 38.
    ...cut(p['37'], at(p['37'].x, p['2'].y), at(p['37'].x - w, p['2'].y), p['UC']),
    ...cut(p['FT'], at(p['39'].x + FRONT_CUT_WIDTH / 2, p['2'].y), at(p['39'].x - FRONT_CUT_WIDTH / 2, p['2'].y), p['FC']),
  ];
}

function markings(p: SbJacketPoints): readonly (readonly [Point, Point])[] {
  const mouth = pocketMouth(p);
  const welt = breastWelt(p);
  const out: (readonly [Point, Point])[] = [[mouth.back, mouth.front]];
  for (let i = 1; i < welt.length; i++) out.push([welt[i - 1]!, welt[i]!]);
  return out;
}

export function draftSbJacketAnnotations(points: SbJacketPoints, _edges?: Readonly<Record<string, Path>>): Annotation[] {
  return buildAnnotations(points, {
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    folds: folds(points),
    markings: markings(points),
    // "45 is ¾in. back for the gorge cut": ticked into the gorge line.
    notches: [['45', '42']],
    notchLength: 0.25,
    buttons: frontButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
