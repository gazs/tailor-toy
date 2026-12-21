/**
 * What is drawn on the SRJM jacket besides its outline: the handout's numerals, the
 * construction lines, the two guides for the armhole, the dart, the two pockets, the
 * break line, the two buttons and the two pitch marks.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { jettedRun } from '../pockets';
import { BUTTON_DIAMETER, frontButtons, frontDartRing, type SrjmJacketPointId, type SrjmJacketPoints } from './jacket';

const LABELLED: readonly SrjmJacketPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '10', '11', '12', '13', '14', '15', '16', '17', '18', '18S',
  '19', '20', '22', '23', '24',
  '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37',
  '38', '39', '40', '41', '42', '43', '47', '48', '49', '50', '51', '52', '53',
  '54', '56', '57', '58', 'CS', 'G', 'LP', 'LB', 'FP',
];

const GUIDES: readonly (readonly [SrjmJacketPointId, SrjmJacketPointId])[] = [
  ['0', '6'], // the back construction line
  ['0', '32'], // the top line
  ['3', 'G'], // the 3 line through 14 to the break line
  ['2', '13'], // the 2 line
  ['1', '25'], // the chest line
  ['4', '54'], // the waist line
  ['6', '27'], // the hem line at the back
  ['12', '15'], // 12's vertical, carrying 13, 14 and 17
  ['22', '19'], // 22's vertical, carrying 23 and 19
  ['18', '20'], // 18 squared down to 20
  ['37', '39'], // 37's vertical, carrying 38, 48 and 39
  ['32', '47'], // 31's vertical: the neck point above, the dart below
  ['25', '27'], // the centre front
  ['54', '57'], // the front edge's line
  ['24', '28'], // "join 28-24" — the front hem line
];

const SWEEPS: readonly (readonly [SrjmJacketPointId, SrjmJacketPointId])[] = [
  ['32', '14'], // "Join 32 to 14" — the front shoulder's guide, 33 on it
  ['34', '30'], // "Join 34 to 30" — the front scye's guide, 35 on it
  ['12', 'UA'], // "1.3/4inc at 45 degrees angle from point 12"
  ['29', 'FA'], // "½ inch out from 29"
  ['CS', '56'], // the break line — the lapel's crease
  ['32', 'CS'], // the shoulder produced to the collar stand point
  ['47', 'PF'], // the pocket line
];

function darts(p: SrjmJacketPoints): FoldSpec<SrjmJacketPointId>[] {
  const ring = frontDartRing(p);
  const out: FoldSpec<SrjmJacketPointId>[] = [];
  for (let i = 1; i < ring.length; i++) out.push({ kind: 'between', from: ring[i - 1]!, to: ring[i]! });
  return out;
}

function pockets(p: SrjmJacketPoints): readonly (readonly [Point, Point])[] {
  return [
    // The seat line, "4-5 8 inch (seat line); square across" — drawn level out to the
    // centre front's vertical. No point stands at its far end, so it is a marking rather
    // than a guide.
    [p['5'], { x: p['25'].x, y: p['5'].y }] as const,
    // The breast pocket, drawn out from 52 and 53.
    [p['52'], p['53']] as const,
    [p['53'], p['53T']] as const,
    [p['53T'], p['52T']] as const,
    [p['52T'], p['52']] as const,
    // The hip pocket: its mouth from 49 to PF, drawn as a jetted pocket ¼in either side.
    ...jettedRun({ back: p['49'], front: p['PF'] }, 0.5),
  ];
}

export function draftSrjmJacketAnnotations(points: SrjmJacketPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    folds: darts(points),
    markings: pockets(points),
    // "Mark Back pitch on 13(BP). Mark Front pitch (FP) ¼ inch up from chest line."
    notches: [['13', '1'], ['FP', '29']],
    notchLength: 0.25,
    buttons: frontButtons(points),
    buttonDiameter: BUTTON_DIAMETER,
  });
}
