/**
 * Müller pp. 91–94's construction lines and points, as scene annotations.
 *
 * Two things to know before laying it over the plates:
 *
 * - **The draft builds downward** from A at the top of the vertical baseline, so
 *   every y below the shoulder line is negative — except the cap's crown, which
 *   stands above it.
 * - **x runs toward the back of the sleeve**, which is the way the book draws it,
 *   so unlike the body block this skeleton is NOT mirrored against the figures.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { MullerSleevePointId, MullerSleevePoints } from './twoPieceSleeve';

/** Every point the draft names. The book letters only A and S. */
const MULLER_SLEEVE_LABELLED: readonly MullerSleevePointId[] = [
  'A', 'bicepsCentre', 'FAN', 'elbowCentre', 'slgEnd', 'frontLengthCentre', 'backLengthCentre',
  'foldElbow', 'foldHem', 'backFoldHem', 'backFoldElbow', 'widthTop',
  'quarterSwPlus1', 'S', 'halfFront', 'backThird', 'slantHalf',
  'lowerGuideFoot', 'guideAtQuarterSw', 'underCapBack', 'capBack',
  'upperFrontTop', 'upperFrontElbow', 'upperFrontHem',
  'underFrontTop', 'underFrontElbow', 'underFrontHem',
  'ventTop', 'ventButtonLower', 'ventButtonMiddle', 'ventButtonUpper',
];

/** The lines the book squares: the baseline, and the four it squares out to the right. */
const MULLER_SLEEVE_GUIDES: readonly (readonly [MullerSleevePointId, MullerSleevePointId])[] = [
  ['A', 'backLengthCentre'], // the vertical baseline
  ['A', 'widthTop'], // the sleeve height line, which the cap is divided along
  ['bicepsCentre', 'backFoldElbow'], // the biceps line, squared out
  ['elbowCentre', 'backFoldElbow'], // the elbow line
  ['frontLengthCentre', 'backFoldHem'], // the hem's own frame
];

/**
 * Working lines: the sleeve width swung off the notch, the two folds, the slanted
 * front guideline and the two guidelines step 4 draws off it.
 *
 * Drawn as sweeps because none is an edge — and two of them are the trap
 * `docs/mistakes.md` §3 records: `backThird` and `halfFront` are points **on the
 * sleeve height line**, which is a construction line, and the cap passes near
 * them rather than through them.
 */
const MULLER_SLEEVE_SWEEPS: readonly (readonly [MullerSleevePointId, MullerSleevePointId])[] = [
  ['FAN', 'widthTop'], // the sleeve width, swung diagonally onto the shoulder line
  ['FAN', 'foldElbow'], // the front sleeve fold, above the elbow
  ['foldElbow', 'foldHem'], // ...and below it
  ['backFoldElbow', 'backFoldHem'], // the back sleeve fold
  ['halfFront', 'FAN'], // the slanted front guideline, which the cap sets off along
  ['slantHalf', 'S'], // step 4's guideline from its halfway point to the shoulder point
  ['backThird', 'quarterSwPlus1'], // and its guideline from the marked third
  ['widthTop', 'quarterSwPlus1'], // the ¼ Sw + 1 squared down from the sleeve width point
  ['lowerGuideFoot', 'widthTop'], // step 4's slanted guideline for the lower sleeve curve
  ['quarterSwPlus1', 'guideAtQuarterSw'], // ...squared out to the LEFT from the ¼ Sw + 1 point
  ['underCapBack', 'capBack'], // ...and squared out to the right, 2 cm down the guideline
  ['foldHem', 'backFoldHem'], // ½ hem width, swung diagonally onto the back sleeve length
];

/**
 * The vent, 9 cm up the hindarm seam from the hem — a marking, not an edge.
 *
 * The book *adds* a facing and an underlap beyond it (*"Add the sleeve vent facing
 * and the underlap"*, `4` on fig. 8) and that is making-up rather than drafting,
 * so the outline is left alone and only the vent line is drawn. Both halves are
 * drafted on the back fold, so the one line stands for the vent fig. 8 draws on
 * each of them.
 */
const MULLER_SLEEVE_MARKINGS: readonly (readonly [MullerSleevePointId, MullerSleevePointId])[] = [
  ['backFoldHem', 'ventTop'],
];

/** The three vent buttons, on the upper sleeve, which laps over the under. */
const MULLER_SLEEVE_BUTTONS: readonly MullerSleevePointId[] = [
  'ventButtonLower', 'ventButtonMiddle', 'ventButtonUpper',
];

export function draftMullerSleeveAnnotations(points: MullerSleevePoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: MULLER_SLEEVE_LABELLED,
    guides: MULLER_SLEEVE_GUIDES,
    sweeps: MULLER_SLEEVE_SWEEPS,
    markings: MULLER_SLEEVE_MARKINGS,
    // The front pitch mark, matched to the coat's own: *"For the front armhole
    // notch measure ¼ scye width minus 2 cm from the cap height upward"*. FAN sits
    // on the baseline with the cap running through it, so the tick is squared off
    // the baseline, into the sleeve. The book marks no back notch on either the
    // sleeve or the coat, and none is invented here.
    notches: [['FAN', { x: points.FAN.x + 1, y: points.FAN.y }]],
    buttons: MULLER_SLEEVE_BUTTONS,
  });
}
