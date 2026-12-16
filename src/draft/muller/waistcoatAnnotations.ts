/**
 * Müller pp. 62–66's construction lines and points, as scene annotations.
 *
 * The skeleton — points and guides, no outlines — is the fastest way to compare a
 * reading against the figures, and it is where a misread instruction shows up as
 * a dot in the wrong place.
 *
 * Three things to know before laying it over the plates:
 *
 * - **The draft builds downward** from N at the top of the vertical baseline, so
 *   every y below the shoulder line is negative — as in both English waistcoats
 *   and the reverse of every trouser draft here.
 * - **x runs toward the front**, where the book drafts *"from right to left"*, so
 *   the skeleton is the mirror of the printed figure. Nothing else moves.
 * - **The front sits 4 cm further out than it is cut.** The gap between the two
 *   side seams is the book's own drawing separation and it is drawn here because
 *   it is drawn there.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import {
  BUTTONS_ABOVE_WAIST_BUTTON,
  BUTTONS_BELOW_WAIST_BUTTON,
  type MullerWaistcoatPointId,
  type MullerWaistcoatPoints,
} from './basicWaistcoat';

/** Every point the draft names. Müller letters almost nothing, so these are this repo's. */
const MULLER_WAISTCOAT_LABELLED: readonly MullerWaistcoatPointId[] = [
  'N', 'halfSd', 'chestCB', 'waistCB',
  'cbWaist', 'cbHem', 'cbChest', 'nape',
  'neckShoulder', 'neckExtended', 'backNeckPoint',
  'bwTop', 'bwChest', 'shoulderSlope', 'shoulderTrim', 'backShoulder',
  'backScyeHollow',
  'backSideChest', 'backUnderarm', 'backSideWaist', 'backSideHemFoot', 'backSideHem',
  'backDartWaist', 'backDartTip', 'backDartHem',
  'waistTapeEnd',
  'frontPitchTop', 'frontPitchChest',
  'chestCF', 'waistCF', 'midChest', 'midWaist',
  'frontNeck', 'frontNeckRaised',
  'frontShoulderGuide', 'frontShoulder',
  'frontScyeHollow',
  'frontSideChest', 'frontUnderarm', 'frontSideWaist', 'frontSideHemFoot', 'frontSideHem',
  'cfNeckDown', 'cfNeck',
  'cfHem', 'frontPoint',
  'frontDartWaist', 'frontDartTip', 'frontDartHem',
  'buttonTop', 'buttonMiddle', 'buttonBottom',
  'standTop', 'standWaist', 'standBottom',
  'breastWeltLineFoot', 'breastWeltFront', 'breastWeltBack',
  'breastWeltFrontTop', 'breastWeltBackTop',
  'lowerWeltFront', 'lowerWeltBack', 'lowerWeltFrontTop', 'lowerWeltBackTop',
];

/** The lines the book squares: the baseline and the three horizontals it squares off it. */
const MULLER_WAISTCOAT_GUIDES: readonly (readonly [MullerWaistcoatPointId, MullerWaistcoatPointId])[] = [
  ['N', 'waistCB'], // the vertical baseline, carrying halfSd and the chest line's foot
  ['N', 'frontPitchTop'], // the shoulder line, right across — the armhole depth lands on it
  ['chestCB', 'chestCF'], // the chest line
  ['waistCB', 'waistCF'], // the waistline
  ['bwTop', 'bwChest'], // the back width line
  ['frontPitchTop', 'frontPitchChest'], // the front pitch line
  ['midChest', 'midWaist'], // the middle line of the chest and abdomen widths
  ['cbWaist', 'cbHem'], // the centre back below the waist
];

/**
 * Working lines: the two shoulder guides, the centre back's taper guideline, the
 * waist tape, the two dart centre lines and the front's neck construction.
 *
 * Drawn as sweeps rather than as construction because none of them is an edge —
 * and this draft has the trap `docs/mistakes.md` §3 records twice over. Both
 * armhole hollows are points **on a guide**, not on a seam: `backScyeHollow` sits
 * 3.5 cm off the back width line and `frontScyeHollow` 2.5 cm off the front pitch
 * line, and the armholes pass through them rather than turning at them.
 */
const MULLER_WAISTCOAT_SWEEPS: readonly (readonly [MullerWaistcoatPointId, MullerWaistcoatPointId])[] = [
  ['halfSd', 'cbWaist'], // the centre back taper guideline, which cbChest sits on
  ['neckShoulder', 'shoulderSlope'], // the back shoulder guideline, of which the seam is 2 cm short
  ['frontNeck', 'frontShoulderGuide'], // the front shoulder guideline, which the seam runs past
  ['frontPitchTop', 'frontNeck'], // the perpendicular that places the front neck point
  ['cfNeckDown', 'cfNeck'], // the perpendicular the centre front's top is stepped out along
  ['waistCF', 'waistTapeEnd'], // the waist tape: 1/2 waist + 6.5, across both pieces and the gap
  ['backDartTip', 'backDartHem'], // the back dart's centre line
  ['frontDartTip', 'frontDartHem'], // the front dart's centre line
  ['buttonTop', 'buttonBottom'], // the button line, on the centre front
  // the breast welt's position line, which runs past the welt at both ends: from
  // 2.5 below the chest line at the centre front up to the front pitch line
  ['breastWeltLineFoot', 'frontPitchChest'],
  // The centre front itself, over its two corners. A DRAWN LINE AND NOT AN EDGE:
  // the buttons sit on it and the stand is 1.5 cm forward of it, but the cut edge
  // above the stand is the opening, which crosses it. `waistcoatSeams.ts#frontEdge`.
  ['cfNeck', 'chestCF'],
  ['chestCF', 'waistCF'],
  ['waistCF', 'cfHem'],
];

/**
 * The two welt pockets, as the markings they are: fig. 8 draws each as a plumb-ended
 * box on its own slanted position line, and neither is cut into the piece.
 *
 * The breast welt's position line is drawn too — it runs on past the welt at both
 * ends, from the centre front up to the chest line at the front pitch line — so it
 * is in the sweeps below rather than here. The lower welt has no drawn line of its
 * own: its own bottom edge is it.
 */
const MULLER_WAISTCOAT_MARKINGS: readonly (readonly [MullerWaistcoatPointId, MullerWaistcoatPointId])[] = [
  ['breastWeltFront', 'breastWeltBack'],
  ['breastWeltFront', 'breastWeltFrontTop'],
  ['breastWeltBack', 'breastWeltBackTop'],
  ['breastWeltFrontTop', 'breastWeltBackTop'],
  ['lowerWeltFront', 'lowerWeltBack'],
  ['lowerWeltFront', 'lowerWeltFrontTop'],
  ['lowerWeltBack', 'lowerWeltBackTop'],
  ['lowerWeltFrontTop', 'lowerWeltBackTop'],
];

/**
 * The whole row of buttons, not just the three the point table names.
 *
 * The draft names the waist button and the two the front edge is measured off; the
 * six fig. 8 draws are those two ends with the spacings stepped between them
 * (`basicWaistcoat.ts#BUTTONS_ABOVE_WAIST_BUTTON`). Stepped along the drafted
 * points rather than plumb down, because the centre front **leans above the
 * waist** and the buttons lean with it.
 */
export function buttonRow(p: MullerWaistcoatPoints): Point[] {
  const between = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const out: Point[] = [];
  for (let i = 0; i <= BUTTONS_ABOVE_WAIST_BUTTON; i++) {
    out.push(between(p.buttonMiddle, p.buttonTop, i / BUTTONS_ABOVE_WAIST_BUTTON));
  }
  for (let i = 1; i <= BUTTONS_BELOW_WAIST_BUTTON; i++) {
    out.push(between(p.buttonMiddle, p.buttonBottom, i / BUTTONS_BELOW_WAIST_BUTTON));
  }
  return out;
}

export function draftMullerWaistcoatAnnotations(points: MullerWaistcoatPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: MULLER_WAISTCOAT_LABELLED,
    guides: MULLER_WAISTCOAT_GUIDES,
    sweeps: MULLER_WAISTCOAT_SWEEPS,
    markings: MULLER_WAISTCOAT_MARKINGS,
    buttons: buttonRow(points),
  });
}
