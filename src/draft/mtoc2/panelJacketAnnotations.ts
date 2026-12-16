/**
 * The S.B. panel jacket's construction lines and points, as scene annotations.
 *
 * The skeleton is checked against `docs/sources/mtoc2/sb-panel-jacket/diagram-39.png`
 * through its proven frame — press P, tick Overlay. All four pieces share every
 * horizontal: the bust line runs from 2 across to 15, the waist from 3 to C.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { jettedRun } from '../pockets';
import {
  BUTTON_DIAMETER,
  POCKET_JETS,
  frontButtons,
  pocketDartRing,
  pocketMouth,
  type PanelJacketPointId,
  type PanelJacketPoints,
} from './panelJacket';

/** Every point the page names, and the ones this repo mints. */
const LABELLED: readonly PanelJacketPointId[] = [
  '0', '1', '2', '3', '4', '5', '3X', '2X', '5X',
  '6', '7', '8', '8X', '9', '10', 'H', '11', 'SP', 'D', '25', 'BS', '12', '13', 'BH',
  '8XS', '26', '27', '28', '29', '27H', '29H',
  '14', '15', '16', '17', '21', '18', '19', '20', '22', '23', '24', 'FP',
  'A', 'X', '30', '31', '31H', 'FH',
  'B', 'C', 'CH', 'FW', 'FEH', 'BK', '32', 'N', 'LP',
];

/** The lines squared from 0, and the verticals the page squares up and down. */
const GUIDES: readonly (readonly [PanelJacketPointId, PanelJacketPointId])[] = [
  ['0', '5'], // the back construction line
  ['0', '16'], // the line squared from 0 — 11 and 6 are on it, 16 stands above it
  ['1', '10'], // line 1, carrying 9 and 10
  ['2', '15'], // the bust line
  ['3', 'C'], // the waist line
  ['4', '29'], // the hip line
  ['5', 'CH'], // the bottom line
  ['8', '9'], // "Square up to locate 8x and 9"
  ['11', 'H'], // "square up and down" from 10
  ['15', '16'], // "Square up from 15 to 16"
  ['15', 'B'], // "Square down from 15 to locate B"
  ['19', '20'], // "square down to 20"
  ['16', 'CH'], // the centre front line, "from 16 through C to the bottom"
];

/** Working lines: the shoulder guide, the crease of the revers, the front edge's line above the break. */
const SWEEPS: readonly (readonly [PanelJacketPointId, PanelJacketPointId])[] = [
  ['17', 'H'], // "Draw a line from 17 to H" — 21 and 18 are marked on it
  ['BK', '17'], // the crease line, as the plate draws it
  ['FW', 'BK'], // the front edge's line from the waist to the break
];

/** The small dart above the pocket — the plate draws it, the page does not mention it. */
function darts(p: PanelJacketPoints): FoldSpec<PanelJacketPointId>[] {
  const ring = pocketDartRing(p);
  const out: FoldSpec<PanelJacketPointId>[] = [];
  for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  return out;
}

/** *"A jetted side pocket is shown"* — the mouth and its two quarter-inch jets. */
function pocket(p: PanelJacketPoints): readonly (readonly [Point, Point])[] {
  return jettedRun(pocketMouth(p), POCKET_JETS);
}

export function draftPanelJacketAnnotations(points: PanelJacketPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    folds: darts(points),
    markings: pocket(points),
    // The three pitch marks the page names — D, the lowered pitch at 25, and the front
    // pitch ½in above 14 — ticked into the scye toward the body.
    notches: [['D', '8'], ['25', '8'], ['FP', '19']],
    notchLength: 0.25,
    buttons: frontButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
