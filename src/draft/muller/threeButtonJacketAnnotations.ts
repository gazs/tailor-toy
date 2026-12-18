/**
 * Müller p. 103's construction lines and points, as scene annotations — the block's
 * skeleton with this page's front drawn on top of it.
 *
 * The block's own three lists are imported rather than repeated
 * (`jacketAnnotations.ts`), so a correction to pp. 80–90's skeleton shows up here too.
 * Everything below is what this page adds.
 *
 * The same three things to know before laying it over the figure: the draft builds
 * **downward** from N, **x runs toward the front** so the skeleton is the mirror of the
 * printed page, and the layout keeps the block's **two paper gaps**. The collar is a
 * fourth thing: it is drawn lying **across** the front, exactly where the page builds it.
 */

import { buildAnnotations, grainlineRuns } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { flapRun } from '../pockets';
import {
  MULLER_JACKET_GUIDES,
  MULLER_JACKET_LABELLED,
  MULLER_JACKET_NOTCHES,
  MULLER_JACKET_SWEEPS,
  mullerFrontGrainlinesByPiece,
} from './jacketAnnotations';
import {
  FLAP_BACK_KICK,
  FLAP_CORNER_ROUND,
  FLAP_WIDTH,
  type MullerThreeButtonPointId,
  type MullerThreeButtonPoints,
} from './threeButtonJacket';

type Pair = readonly [MullerThreeButtonPointId, MullerThreeButtonPointId];

/** The block's points, plus every point this page places. */
const LABELLED: readonly MullerThreeButtonPointId[] = [
  ...MULLER_JACKET_LABELLED,
  'chestPocketRise', 'chestPocketMid', 'chestPocketCF', 'chestPocketBack',
  'chestPocketCFTop', 'chestPocketBackTop',
  'flapDartEnd', 'flapOuter', 'flapDartBottom', 'flapOuterBottom',
  'closingButton', 'overlapButton', 'guideHem',
  'upperOverlap', 'upperButton', 'lowerButton',
  'hemFront', 'lapelBreakFoot', 'lapelBreakTop',
  'lapelTen', 'lapelPoint', 'gorgePoint', 'lapelNotch', 'collarTip',
  'lapelPointOut', 'lapelNotchOut', 'collarTipOut', 'gorgeNeck',
  'collarBreakTop', 'collarRoll', 'collarStand', 'collarFold', 'collarOuter',
];

/** The block's squared lines, unchanged — this page squares nothing new. */
const GUIDES: readonly Pair[] = MULLER_JACKET_GUIDES;

/**
 * The block's working lines, plus this page's.
 *
 * Two are worth naming out loud. **The lapel, the gorge and the collar edge are drawn
 * twice** — once on the front pattern where the page measures them and once mirrored over
 * the break where they are cut — and both are drawn here, because both are on the page.
 * And **`collarRoll` is not on anything**: it is the 1.5 cm station on the way from the
 * break to the collar stand, not a corner of the collar.
 *
 * The front-edge guideline is drawn as one run from the hem to the break's foot, which is
 * what fig. 1 draws — but the guideline stops at the closing button's overlap, and above
 * it the drawn edge parts company with it. `upperOverlap` is on the **edge**, not on the
 * guideline, so the stretch `overlapButton` → `upperOverlap` is not a straight extension.
 */
const SWEEPS: readonly Pair[] = [
  ...MULLER_JACKET_SWEEPS,

  // the chest pocket's slant guideline. The welt itself is a MARKING
  ['chestCF', 'chestPocketRise'],

  // the three buttons, the overlap and the front-edge guideline
  ['closingButton', 'overlapButton'],
  ['overlapButton', 'guideHem'],
  ['closingButton', 'lowerButton'],
  ['closingButton', 'upperButton'],

  // the lapel break, and its extension for the collar
  ['lapelBreakFoot', 'collarBreakTop'],

  // the lapel drawn ONTO the front: the square-out, the gorge, the collar edge
  ['lapelTen', 'lapelPoint'],
  ['lapelPoint', 'gorgePoint'],
  ['lapelPoint', 'lapelNotch'],
  ['lapelNotch', 'collarTip'],

  // the swing off the neck point, the square-out, and the collar's roll line
  ['frontNeck', 'collarBreakTop'],
  ['collarBreakTop', 'collarStand'],
  ['gorgePoint', 'collarFold'],
];

/**
 * What the cut piece carries: the chest welt, the Frankfurt pocket's flap, and
 * nothing of the welt pocket's mouth — that is cut open and belongs to the front's
 * own outline, as on the block (`jacketPieces.ts#pocketAndDart`).
 */
const MARKINGS: readonly Pair[] = [
  // the chest welt, 11 by 2.8 on its 3 cm slant
  ['chestPocketCF', 'chestPocketBack'],
  ['chestPocketCF', 'chestPocketCFTop'],
  ['chestPocketBack', 'chestPocketBackTop'],
  ['chestPocketCFTop', 'chestPocketBackTop'],

];

/**
 * The three buttons. `closingButton` is on the centre front; the upper and lower
 * are the page's own buttonholes, 1.3 cm in from the front edge, which is where a
 * button lands once the front laps over.
 */
const BUTTONS: readonly MullerThreeButtonPointId[] = ['upperButton', 'closingButton', 'lowerButton'];

/**
 * The Frankfurt pocket's **flap**, 16 by 5.5 on the block's own entry line, shaped the way
 * every flap here is: the front corner rounded, the back end kicked out a quarter inch at
 * the bottom and its corner left square. pp. 101–102 defer the shaping to the making up
 * (*"Shape the front corner of the pocket flap later according to the shape of the round
 * front edge"*) and the tailor gives the rule it was deferred to — rounded on a
 * single-breasted front, squarer on a double-breasted one. This one is single-breasted.
 * See `threeButtonJacket.ts#FLAP_CORNER_ROUND` and `#FLAP_BACK_KICK`.
 *
 * The flap is still **cut** as the plain 5.5 x 16 the dimensions give: only the drawing
 * is shaped, and the four drafted corner points are unmoved.
 */
export function flap(p: Pick<MullerThreeButtonPoints, 'flapOuter' | 'flapDartEnd'>): readonly (readonly [Point, Point])[] {
  return flapRun(
    { back: p.flapOuter, front: p.flapDartEnd },
    { depth: FLAP_WIDTH, backKick: FLAP_BACK_KICK, frontRound: FLAP_CORNER_ROUND },
  );
}

export function draftMullerThreeButtonAnnotations(points: MullerThreeButtonPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    // The block's two grainlines and this page's own on the front, which is one
    // sentence both front-variation pages print — `mullerFrontGrainlinesByPiece`.
    markings: [...MARKINGS, ...flap(points), ...grainlineRuns(mullerFrontGrainlinesByPiece(points))],
    notches: MULLER_JACKET_NOTCHES,
    buttons: BUTTONS,
  });
}
