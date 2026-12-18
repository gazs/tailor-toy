/**
 * Müller pp. 101–102's construction lines and points, as scene annotations — the
 * block's skeleton with this chapter's four steps drawn on top of it.
 *
 * The block's own three lists are imported rather than repeated
 * (`jacketAnnotations.ts`), so a correction to pp. 80–90's skeleton shows up here
 * too. Everything below is what these two pages add.
 *
 * The same three things to know before laying it over the figures: the draft
 * builds **downward** from N, **x runs toward the front** so the skeleton is the
 * mirror of the printed page, and the layout keeps the block's **two paper gaps**.
 * The collar is a fourth thing: it is drawn lying **across** the front, exactly
 * where step 4 builds it.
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
import { FLAP_BACK_KICK, FLAP_CORNER_ROUND, FLAP_WIDTH, type MullerTwoButtonPointId, type MullerTwoButtonPoints } from './twoButtonJacket';

type Pair = readonly [MullerTwoButtonPointId, MullerTwoButtonPointId];

/** The block's points, plus every point these two pages place. */
const LABELLED: readonly MullerTwoButtonPointId[] = [
  ...MULLER_JACKET_LABELLED,
  'chestPocketRise', 'chestPocketMid', 'chestPocketCF', 'chestPocketBack',
  'chestPocketCFTop', 'chestPocketBackTop',
  'flapDartEnd', 'flapOuter', 'flapDartBottom', 'flapOuterBottom',
  'closingButton', 'overlapButton', 'guideHem',
  'hemFront', 'lowerButton', 'lapelBreakFoot', 'lapelBreakTop',
  'lapelTen', 'lapelPoint', 'gorgePoint', 'lapelNotch', 'collarTip',
  'lapelPointOut', 'lapelNotchOut', 'collarTipOut', 'gorgeNeck',
  'collarBreakTop', 'collarRoll', 'collarStand', 'collarFold', 'collarOuter',
];

/** The block's squared lines, unchanged — this chapter squares nothing new. */
const GUIDES: readonly Pair[] = MULLER_JACKET_GUIDES;

/**
 * The block's working lines, plus this chapter's.
 *
 * Two are worth naming out loud. **The lapel, the gorge and the collar edge are
 * drawn twice** — once on the front pattern where step 3 measures them and once
 * mirrored over the break where they are cut — and both are drawn here, because
 * both are on the page. And **`collarRoll` is not on anything**: it is the 1.2 cm
 * station on the way from the break to the collar stand, not a corner of the
 * collar.
 */
const SWEEPS: readonly Pair[] = [
  ...MULLER_JACKET_SWEEPS,

  // step 1 — the chest pocket's slant guideline. The pocket itself is a MARKING
  ['chestCF', 'chestPocketRise'],

  // step 1 — the button, the overlap and the front-edge guideline
  ['closingButton', 'overlapButton'],
  ['overlapButton', 'guideHem'],
  ['closingButton', 'lowerButton'],

  // step 2 — the lapel break, and its extension for the collar
  ['lapelBreakFoot', 'collarBreakTop'],

  // step 3 — the lapel drawn ONTO the front: the square-out, the gorge, the collar edge
  ['lapelTen', 'lapelPoint'],
  ['lapelPoint', 'gorgePoint'],
  ['lapelPoint', 'lapelNotch'],
  ['lapelNotch', 'collarTip'],

  // step 4 — the swing off the neck point, the square-out, and the collar's roll line
  ['frontNeck', 'collarBreakTop'],
  ['collarBreakTop', 'collarStand'],
  ['gorgePoint', 'collarFold'],
];

/**
 * What the cut piece carries: the chest pocket, the flap over the welt pocket's
 * mouth, and the vent-free front's two buttons.
 *
 * These are markings and not working lines. The **welt pocket's mouth is not here**
 * — it is cut open, so it is part of the front's own outline
 * (`jacketPieces.ts#pocketAndDart`), and what this page adds over it is the *flap*.
 */
const MARKINGS: readonly Pair[] = [
  // step 1 — the chest pocket, 11 by 2.8 on its 3 cm slant
  ['chestPocketCF', 'chestPocketBack'],
  ['chestPocketCF', 'chestPocketCFTop'],
  ['chestPocketBack', 'chestPocketBackTop'],
  ['chestPocketCFTop', 'chestPocketBackTop'],

];

/**
 * The two buttons.
 *
 * `closingButton` is on the centre front where the page places it; `lowerButton`
 * is the **buttonhole** 1.3 cm in from the front edge, which is where the page
 * marks the lower one and where the button lands once the front laps over. Both
 * are drawn as buttons because both are where a button goes.
 */
const BUTTONS: readonly MullerTwoButtonPointId[] = ['closingButton', 'lowerButton'];

/**
 * The Frankfurt pocket's **flap**, 16 by 5.5 on the block's own entry line, shaped the way
 * every flap here is: the front corner rounded, the back end kicked out a quarter inch at
 * the bottom and its corner left square. The text defers the shaping — *"Shape the front
 * corner of the pocket flap later according to the shape of the round front edge"* — and
 * the tailor gives the rule it was deferred to, which is the trade's and not one page's.
 * This front is the cut-away one, so the front corner is rounded. See
 * `twoButtonJacket.ts#FLAP_CORNER_ROUND` and `#FLAP_BACK_KICK`.
 *
 * The flap is still **cut** as the plain 5.5 x 16 the dimensions give: only the drawing
 * is shaped, and the four drafted corner points are unmoved.
 */
export function flap(p: MullerTwoButtonPoints): readonly (readonly [Point, Point])[] {
  return flapRun(
    { back: p.flapOuter, front: p.flapDartEnd },
    { depth: FLAP_WIDTH, backKick: FLAP_BACK_KICK, frontRound: FLAP_CORNER_ROUND },
  );
}

export function draftMullerTwoButtonAnnotations(points: MullerTwoButtonPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: LABELLED,
    guides: GUIDES,
    sweeps: SWEEPS,
    // The block's two grainlines and this chapter's own on the front, which is one
    // sentence both front-variation pages print — `mullerFrontGrainlinesByPiece`.
    markings: [...MARKINGS, ...flap(points), ...grainlineRuns(mullerFrontGrainlinesByPiece(points))],
    notches: MULLER_JACKET_NOTCHES,
    buttons: BUTTONS,
  });
}
