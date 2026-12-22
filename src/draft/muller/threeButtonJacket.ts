/**
 * Front Variations: **Single-Breasted Jacket with 3 Buttons** — Müller
 * (Fundamentals Menswear), p. 103 — as a table of points **derived from the basic
 * suit jacket block's**.
 *
 * ---------------------------------------------------------------------------
 * THE SECOND FRONT VARIATION, AND A SIBLING OF THE TWO-BUTTON RATHER THAN A CHILD
 * ---------------------------------------------------------------------------
 * p. 103 is one page, one figure and two blocks of running text, drawn on top of the
 * finished block of pp. 80–90 — so this table is `MULLER_JACKET_POINTS` with the
 * front's own additions appended (`engine.ts#variantDefs`), exactly as pp. 101–102's
 * two-button front is. **Nothing in the block is dropped or replaced**, and this draft
 * derives from the block and not from the two-button: correcting a misreading of
 * pp. 101–102 must not move this front, and correcting pp. 80–90 must move both.
 *
 * What it puts on the front, in the page's own order:
 *
 * | | |
 * | --- | --- |
 * | text block 1 | three buttons, the 1.3 overlap, the front-edge guideline, the cut-away, and the buttonholes 1.3 in from the edge |
 * | text block 2 | the lapel 8 wide, the **collar**, and the two pockets — all *"as shown in the illustration"* |
 *
 * ---------------------------------------------------------------------------
 * WHAT CHANGES AGAINST THE TWO-BUTTON FRONT
 * ---------------------------------------------------------------------------
 * Nine figures, and one construction:
 *
 * | | 2 buttons | 3 buttons |
 * | --- | --- | --- |
 * | buttons | 2, the upper 2.5 above the waist | 3, the middle one 2.5 above the waist |
 * | lapel width | 8.5 | **8** |
 * | lapel corner, along the gorge | 4 | **3.8** |
 * | collar edge | 3.7 | **3.5** |
 * | collar roll | 1.2 | **1.5** — *"slightly rounder for a higher lapel"* |
 * | the break's foot | 1 cm above the closing button | **1 cm above the UPPER button**, 12.5 above the closing one |
 *
 * The last one is the construction. On pp. 101–102 the break's foot is a centimetre
 * above the closing button, so the front-edge guideline and the drawn cut-away are
 * still the same line there and the foot can be taken on either. Here the foot is
 * twelve and a half centimetres higher, and over that stretch **the drawn edge leaves
 * the guideline**: it straightens toward plumb while the guideline keeps leaning, and
 * fig. 1 puts the foot on the *edge*, 0.28 cm behind where its own guideline would be. The
 * page is explicit about why — *"The overlap should not exceed 1.6 – 1.8 cm at the
 * upper buttonhole"*, where fig. 1's guideline carried on gives 2.06 and this draft's
 * 1.97 — so the overlap
 * at the upper buttonhole is what this draft builds the top of the front edge from.
 * See `UPPER_BUTTON_OVERLAP`.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE DRAWING IS EVIDENCE FOR HERE
 * ---------------------------------------------------------------------------
 * p. 103 is in the *Pattern Adaptation* half, where the figures are **true vector**
 * rather than embedded raster — `scripts/muller-vector.py` lifts the stroked paths
 * straight out, so a drawn point is a coordinate. The frame is proven from fig. 1's own
 * construction lines and comes out at a **dead-true 1:6** (4.7253 pt/cm): the chest line
 * at 348.462 pt and the hip line at 150.471, which is 41.90 cm at the labelled
 * Sd/Bwl/Hd, and x anchored on the front pitch line at 215.074.
 *
 * Checked against the block, the drawn front reproduces it to within a millimetre
 * everywhere — `frontSideChest` 44.913 drawn against 44.910 drafted, `frontNeck`
 * (57.456, 2.730) against (57.491, 2.722), `dartTip` (57.690, −28.598) against
 * (57.639, −28.600) — and the drawn front edge passes through **(71.446, −41.796)**
 * where this draft computes `overlapButton` at (71.446, −41.750). So on this page a
 * drawn distance is evidence, and every figure quoted in a `reading` below was
 * measured in that frame.
 *
 * The page also **dimensions its own cut-away**, which pp. 101–102 never do: `approx. 8`
 * at the hem and `approx. 1` at the hip line. The first is the same 8 cm the two-button
 * front was read at, printed.
 */

import { BREAST_WELT_HEIGHT } from '../pockets';
import { CM_PER_IN } from '../../units';
import { runLength } from '../../geom/arclen';
import { flatten } from '../../geom/path';
import type { Point } from '../../geom/types';
import { along, at, dist, normalTo, onLineAtY, rayMeetsLine, right, tapeMeetsArc, tapeMeetsLine, up } from '../bookGeometry';
import { sub } from '../../geom/vec';
import { resolvePoints, variantDefs } from '../engine';
import type {
  DraftCtx as GenericDraftCtx,
  DraftPoints as GenericDraftPoints,
  PointDef as GenericPointDef,
} from '../engine';
import {
  MULLER_JACKET_EXAMPLE_MEASURES,
  MULLER_JACKET_POINTS,
  deriveMullerJacket,
  validateMullerJacket,
  type MullerJacketDerived,
  type MullerJacketMeasures,
  type MullerJacketPointId,
  type MullerJacketPoints,
} from './basicJacket';
import { pocketAndDart } from './jacketPieces';
import { backNeck as backNeckEdge, frontNeck as frontNeckEdge } from './jacketSeams';
import { crossing, mirrorAcross, offsetBy } from './twoButtonJacket';

/**
 * The block's ids, plus this page's own. **Nothing is dropped**: the centre front, the
 * front neck point and the hem corner are all still drafted, they simply stop being
 * edges of the finished piece once the front is cut away.
 */
export type MullerThreeButtonPointId =
  | MullerJacketPointId
  // the chest pocket, on the dart's own middle line extended
  | 'chestPocketRise' | 'chestPocketMid' | 'chestPocketCF' | 'chestPocketBack'
  | 'chestPocketCFTop' | 'chestPocketBackTop'
  // the Frankfurt pocket's flap, on the block's own pocket entry
  | 'flapDartEnd' | 'flapOuter' | 'flapDartBottom' | 'flapOuterBottom'
  // the three buttons, the overlap and the front-edge guideline
  | 'closingButton' | 'overlapButton' | 'guideHem'
  | 'upperOverlap' | 'upperButton' | 'lowerButton'
  // the cut-away and the lapel break
  | 'hemFront' | 'lapelBreakFoot' | 'lapelBreakTop'
  // the lapel and the gorge, drawn onto the front
  | 'lapelTen' | 'lapelPoint' | 'gorgePoint' | 'lapelNotch' | 'collarTip'
  // ...and mirrored over the break, which is where they are cut
  | 'lapelPointOut' | 'lapelNotchOut' | 'collarTipOut' | 'gorgeNeck'
  // the collar
  | 'collarBreakTop' | 'collarRoll' | 'collarStand' | 'collarFold' | 'collarOuter';

export type DraftCtx = GenericDraftCtx<MullerThreeButtonPointId, MullerJacketMeasures, MullerJacketDerived>;
export type PointDef = GenericPointDef<MullerThreeButtonPointId, MullerJacketMeasures, MullerJacketDerived>;
export type MullerThreeButtonPoints = GenericDraftPoints<MullerThreeButtonPointId>;

/** The block's own worked example, unchanged — this page draws on the size-50 block. */
export const MULLER_THREE_BUTTON_EXAMPLE_MEASURES: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES;

// ---------------------------------------------------------------------------
// WHAT THE PAGE STATES
// ---------------------------------------------------------------------------

/** *"Mark the position of the closing button 2.5 cm above the waist line."* Stated flat. */
export const BUTTON_ABOVE_WAIST = 2.5;

/** *"Mark the upper and lower button 11.5 cm above and below the closing button."* Stated flat, both. */
export const BUTTON_SPACING = 11.5;

/** *"Add 1.3 cm overlap at the closing button."* Stated flat. */
export const OVERLAP = 1.3;

/** *"Mark the buttonholes 1.3 cm away from the front edge."* The same 1.3 the overlap is. */
export const BUTTONHOLE_FROM_EDGE = 1.3;

/** *"Draw the lapel 8 cm wide as shown in the illustration."* The one lapel figure the running text gives. */
export const LAPEL_WIDTH = 8;

/**
 * *"Measure 1.5 cm for the collar roll (slightly rounder for a higher lapel)."* Stated
 * flat, and the parenthesis is the reason it is 0.3 more than the two-button's: this
 * lapel breaks twelve and a half centimetres higher.
 */
export const COLLAR_ROLL = 1.5;

/** *"and then 2.5 cm for the collar stand to the right" … "Draw the collar stand 2.5 cm wide"*. One figure, said twice. */
export const COLLAR_STAND = 2.5;

/** *"and the collar back 3.8 cm wide"*. Stated flat. */
export const COLLAR_BACK = 3.8;

// ---------------------------------------------------------------------------
// WHAT ONLY THE FIGURE STATES — every one of these is a dimension label on fig. 1,
// in a frame proven at a dead-true 1:6, and the running text gives no figure at all.
// ---------------------------------------------------------------------------

/** Fig. 1's `1`, bracketed between the break's foot and the upper buttonhole. */
export const BREAK_ABOVE_BUTTON = 1;

/** Fig. 1's `2`, an arrow running back from the front neck point along the shoulder line extended. */
export const BREAK_FROM_NECK_POINT = 2;

/** Fig. 1's `10`, dimensioned down the break from its top. */
export const LAPEL_DOWN_THE_BREAK = 10;

/** Fig. 1's `4.5`, dimensioned up the break from the 10-cm point. */
export const GORGE_ABOVE_LAPEL_WIDTH = 4.5;

/** Fig. 1's `3.8`, back along the gorge seam from the lapel point. */
export const LAPEL_CORNER = 3.8;

/** Fig. 1's `3.5`, from the lapel corner to the collar tip. */
export const COLLAR_EDGE = 3.5;

/** Fig. 1's `4`, the dashed tape from the lapel point to the collar tip. */
export const COLLAR_TIP_FROM_LAPEL = 4;

/**
 * Fig. 1's `back neckline minus 1 cm`, labelling the swing off the neck point.
 *
 * The running text drops the deduction — *"measure the length of the back neckline from
 * the shoulder point to the extended lapel break"* — and the figure keeps it. pp. 101–102
 * print it in both places, and p. 104's double-breasted page drops it in the prose and
 * keeps it in the figure exactly as this one does, so the omission is the prose's. The
 * drawing settles it outright: fig. 1 swings 8.40 cm where the block's back neckline is
 * 9.36, and 9.36 − 1 = 8.36.
 */
export const BACK_NECK_DEDUCTION = 1;

/** Fig. 1's chest pocket: `11` long, `2.8` wide, on a `3` cm slant. Identical to pp. 101–102's. */
export const CHEST_POCKET_LENGTH = 11;
export const CHEST_POCKET_WIDTH = BREAST_WELT_HEIGHT * CM_PER_IN;
export const CHEST_POCKET_SLANT = 3;

/** Fig. 1's Frankfurt pocket: a flap `5.5` by `16`, ending `1` cm beside the waist dart. */
export const FLAP_WIDTH = 5.5;
export const FLAP_LENGTH = 16;
export const FLAP_BESIDE_DART = 1;

/**
 * The radius the flap's **front** bottom corner is turned on: **0.6 cm**, off fig. 1.
 *
 * The text defers the shaping rather than giving it — *"Shape the front corner of the
 * pocket flap later according to the shape of the round front edge"* — and the tailor's
 * general rule says which way it goes: a flap's front corner is rounded on a
 * single-breasted front and squarer on a double-breasted one, to rhyme with the front
 * edge. This front is single-breasted and cut away, so the drawing and the rule agree,
 * and the figure is the drawing's.
 */
export const FLAP_CORNER_ROUND = 0.6;

/**
 * How far the flap's **back** end stands out at the bottom: the tailor's quarter inch,
 * **0.635 cm** in this book's units, the same kick the English drafts take.
 *
 * Fig. 1 draws that corner rounded on `FLAP_CORNER_ROUND` and square-ended rather than
 * kicked. The tailor settles it against the drawing:
 * the kick is trade shaping applied to every flap, not a feature of one figure, and a
 * German page drawing a flap flat does not exempt it. The corner is square, as a kicked
 * corner is on the English drafts.
 */
export const FLAP_BACK_KICK = 0.25 * 2.54;

// ---------------------------------------------------------------------------
// JUDGEMENT CALLS — what the page draws and does not construct. Each is READ off
// fig. 1's vector in its own proven frame, and says so.
// ---------------------------------------------------------------------------

/**
 * How far the **front edge** stands in front of the centre front at the upper button's
 * level: **1.77 cm**.
 *
 * This is the one thing p. 103 says about the shape of the cut-away above the closing
 * button, and it says it as a limit: *"The overlap should not exceed 1.6 – 1.8 cm at the
 * upper buttonhole."* Fig. 1 draws 1.77, inside its own range.
 *
 * It has to be a figure here because the drawn edge **leaves the guideline** over that
 * stretch. The guideline is *"perpendicular to the hem"* and leans 1.9° off plumb; the
 * drawn edge leans 0.9°, so 11.5 cm above the closing button fig. 1's guideline would
 * stand 2.06 cm in front of the centre front, and this draft's 1.97, where the drawing
 * stands 1.77. Two points hang
 * off this one — the upper buttonhole and the **lapel break's foot**, and through the
 * foot the whole lapel and the collar — so it is a named constant rather than a shape
 * figure. Listed for the tailor.
 */
export const UPPER_BUTTON_OVERLAP = 1.77;

/**
 * How far the cut-away's foot stands in from the centre front, measured **along the
 * front's own hem**: **8 cm**, and this page prints it — `approx. 8`.
 *
 * The two-button chapter draws the same 8 and never labels it; there it is read off the
 * drawing at 8.003 and listed as open. Here the label and the drawing agree: fig. 1 cuts
 * the hem at (62.211, −78.250) where `cfHem` is (70.210, −78.550), 8.001 cm of hemline
 * apart. It is one of the traced front edge's four anchors, so moving it moves the whole
 * cut-away with it.
 */
export const CUTAWAY_FOOT_ALONG_HEM = 8;

/**
 * How far the **collar's centre back** leans off square to the lapel break: **15.25°**,
 * turned toward the top of the break.
 *
 * The book's own sentence runs the other way — *"Draw the collar line from this point to
 * the neckline. Draw the centre back of the collar perpendicular to the collar line"* —
 * so the centre back is square to a curve whose shape the page never states, which makes
 * the two one figure read from either end. It is declared at this end because **two
 * points hang off it** (the fold and the outer corner) and because the collar line's own
 * tangent at the stand is then the book's perpendicular and not a second choice.
 *
 * READ off fig. 1: the drawn centre back runs (52.691, 9.650) → (57.792, 13.343), 6.297
 * cm long against the 6.3 the stand and the back add up to, and its direction stands
 * 74.75° from the break's own — 15.25 off square.
 */
export const COLLAR_CB_OFF_SQUARE = 15.25;

// ---------------------------------------------------------------------------
// THE TABLE
// ---------------------------------------------------------------------------

/** The pocket entry and the dart mouth the block computes, at the points resolved so far. */
function blockPocket(c: DraftCtx): ReturnType<typeof pocketAndDart> {
  return pocketAndDart({
    dartPocket: c.p('dartPocket'),
    dartTip: c.p('dartTip'),
    dartWaist: c.p('dartWaist'),
    pocketPitch: c.p('pocketPitch'),
    pocketOpenPitch: c.p('pocketOpenPitch'),
    chestCB: c.p('chestCB'),
  } as MullerJacketPoints);
}

/** Straight up the front-edge guideline — *"perpendicular to the hem"*, and the hem leans 1.9°. */
function upTheGuide(c: DraftCtx): Point {
  return normalTo(c.p('cfHem'), c.p('frontSideHem'), c.p('cfHem'), c.p('chestCF'));
}

export const MULLER_THREE_BUTTON_POINTS: readonly PointDef[] = variantDefs<
  MullerThreeButtonPointId,
  MullerJacketPointId,
  MullerJacketMeasures,
  MullerJacketDerived
>(
  MULLER_JACKET_POINTS,
  {
    // Everything this page adds is drawn on the finished block, so it all resolves after
    // the block's last point. Nothing is dropped and nothing is replaced.
    insertAfter: {
      pocketOpenPitch: [
        // -- the chest pocket -------------------------------------------------
        {
          id: 'chestPocketRise',
          part: 'front',
          book: 'Draw the Frankfurt pocket and the welt pocket as shown in the illustration.',
          reading:
            'The far end of the chest pocket\'s **slant guideline** — 3 cm up the front pitch line from the chest line, fig. 1\'s own `3`. The guideline runs from the centre front at the chest line to here and the pocket sits on it. Drawn at 3.05 above the chest line; the label\'s figure is taken.',
          resolve: (c) => up(c.p('frontPitchChest'), CHEST_POCKET_SLANT),
        },
        {
          id: 'chestPocketMid',
          part: 'front',
          book: 'Mark the grainline along the dart middle line on the front pattern.',
          reading:
            'Where the **dart\'s own middle line, extended upwards**, crosses the slant guideline — the pocket\'s centre. Fig. 1 dimensions the two halves separately, `5.5` and `5.5` either side of that line, and labels the line itself *"dart middle line = grainline"*. Drawn at 57.90; this resolves to within a millimetre of it.',
          // Two lines crossed: the dart's middle line is not vertical and the guideline is
          // not level, so neither `onLineAtY` nor a square-across will do.
          resolve: (c) =>
            rayMeetsLine(
              c.p('dartWaist'),
              sub(c.p('dartTip'), c.p('dartWaist')),
              c.p('chestCF'),
              c.p('chestPocketRise'),
            ),
        },
        {
          id: 'chestPocketCF',
          part: 'front',
          book: 'Draw the Frankfurt pocket and the welt pocket as shown in the illustration.',
          reading: 'The welt\'s **centre-front end**, half of fig. 1\'s `11` up the slant guideline from the centre. Drawn at 63.35.',
          resolve: (c) => along(c.p('chestPocketMid'), c.p('chestCF'), CHEST_POCKET_LENGTH / 2),
        },
        {
          id: 'chestPocketBack',
          part: 'front',
          book: 'Draw the Frankfurt pocket and the welt pocket as shown in the illustration.',
          reading: 'The welt\'s **armhole end**, the other 5.5 down the guideline. Drawn at 52.46.',
          resolve: (c) => along(c.p('chestPocketMid'), c.p('chestPocketRise'), CHEST_POCKET_LENGTH / 2),
        },
        {
          id: 'chestPocketCFTop',
          part: 'front',
          book: 'Draw the Frankfurt pocket and the welt pocket as shown in the illustration.',
          reading:
            'The top of the welt at its centre-front end, fig. 1\'s `2.8`. Use the standard 1″ (2.54 cm) height. **Squared up, not square to the slant**: fig. 1 draws both ends plumb, so the shape is a parallelogram and not a rectangle.',
          resolve: (c) => up(c.p('chestPocketCF'), CHEST_POCKET_WIDTH),
        },
        {
          id: 'chestPocketBackTop',
          part: 'front',
          book: 'Draw the Frankfurt pocket and the welt pocket as shown in the illustration.',
          reading: 'The top of the welt at its armhole end, squared up the same 2.54 cm.',
          resolve: (c) => up(c.p('chestPocketBack'), CHEST_POCKET_WIDTH),
        },

        // -- the Frankfurt pocket's flap --------------------------------------
        {
          id: 'flapDartEnd',
          part: 'front',
          book: 'Draw the Frankfurt pocket and the welt pocket as shown in the illustration.',
          reading:
            'The flap\'s **centre-front end**: fig. 1\'s `1` along the block\'s own pocket entry line, past the dart\'s front leg. So the flap\'s top edge *is* the entry, carried a centimetre further toward the centre front than the mouth the block cuts. Drawn at (58.60, −51.40) against the dart leg at (57.60, −51.35).',
          resolve: (c) => {
            const k = blockPocket(c);
            return along(k.pocketFront, k.entryOuter, -FLAP_BESIDE_DART);
          },
        },
        {
          id: 'flapOuter',
          part: 'front',
          book: 'Draw the Frankfurt pocket and the welt pocket as shown in the illustration.',
          reading:
            'The flap\'s far end, fig. 1\'s `16` along the entry line. It runs **past the front\'s own side seam**: the front\'s back edge is at 46.41 at this level, so the flap overhangs the piece by 3.8 cm of paper — 1.8 of them garment, the other 2 being the block\'s paper separation from the side panel. Fig. 1 draws exactly that. Drawn at (42.63, −50.45), 16.00 from the dart end.',
          resolve: (c) => along(c.p('flapDartEnd'), blockPocket(c).entryOuter, FLAP_LENGTH),
        },
        {
          id: 'flapDartBottom',
          part: 'front',
          book: 'Draw the Frankfurt pocket and the welt pocket as shown in the illustration.',
          reading:
            'The bottom of the flap at its centre-front end, fig. 1\'s `5.5` square to the entry line. The drawing runs this end **plumb** rather than square and rounds both bottom corners; the flap is drafted here as the plain 5.5 × 16 the dimensions give, as pp. 101–102\'s is, and the shaping — the front corner rounded, the back kicked — is drawn over it and listed.',
          resolve: (c) =>
            offsetBy(c.p('flapDartEnd'), normalTo(c.p('flapDartEnd'), c.p('flapOuter'), c.p('flapDartEnd'), c.p('cfHem')), FLAP_WIDTH),
        },
        {
          id: 'flapOuterBottom',
          part: 'front',
          book: 'Draw the Frankfurt pocket and the welt pocket as shown in the illustration.',
          reading: 'The bottom of the flap at its far end, the same 5.5 square to the entry.',
          resolve: (c) =>
            offsetBy(c.p('flapOuter'), normalTo(c.p('flapDartEnd'), c.p('flapOuter'), c.p('flapOuter'), c.p('cfHem')), FLAP_WIDTH),
        },

        // -- the three buttons, the overlap and the guideline ------------------
        {
          id: 'closingButton',
          part: 'front',
          book: 'Mark the position of the closing button 2.5 cm above the waist line.',
          reading:
            'The **middle button** — the one a three-button jacket fastens on — on the centre front, 2.5 cm above the waistline. Above the waist the centre front leans out over the belly, so this is taken on the line rather than plumb. Drawn at (70.09, −41.80) against (70.15, −41.75) drafted.',
          resolve: (c) => onLineAtY(c.p('waistCF'), c.p('chestCF'), c.p('waistCB').y + BUTTON_ABOVE_WAIST),
        },
        {
          id: 'overlapButton',
          part: 'front',
          book: 'Add 1.3 cm overlap at the closing button. Draw a guideline from the overlap perpendicular to the hem.',
          reading:
            'The **front edge at the closing button**, 1.3 cm of overlap in front of the centre front, and the foot of the lean the guideline is drawn on. Fig. 1\'s own front-edge polyline has a knot at (71.446, −41.796) where this resolves to (71.446, −41.750) — the closest the drawing and the draft come anywhere on this page.',
          resolve: (c) => right(c.p('closingButton'), OVERLAP),
        },
        {
          id: 'guideHem',
          part: 'front',
          book: 'Draw a guideline from the overlap perpendicular to the hem. The angled line does not necessarily have to meet the centre front at the hem as long as the abdomen width is not more than 1 cm larger as the chest width.',
          reading:
            'Where the front-edge guideline reaches the hem\'s own level — the far end of the line, drawn only so the guideline can be seen. It lands 0.05 cm in **front** of the centre front, which is the page\'s point: the guideline is not the centre front and is not meant to meet it. Its condition holds here at an abdomen width of 21.8 against a chest width of 22.3. Fig. 1 draws the guideline from (70.08, −78.55) to (71.45, −41.80).',
          resolve: (c) => {
            const u = upTheGuide(c);
            const b = c.p('overlapButton');
            const t = (c.p('cfHem').y - b.y) / u.y;
            return at(b.x + u.x * t, c.p('cfHem').y);
          },
        },
        {
          id: 'upperOverlap',
          part: 'front',
          book: 'Draw the cut-away front edge according to the illustration. The overlap should not exceed 1.6 – 1.8 cm at the upper buttonhole.',
          reading:
            'The **front edge at the upper button\'s level**, `UPPER_BUTTON_OVERLAP` = 1.77 cm in front of the centre front. This is where the cut-away parts company with its guideline: 11.5 cm above the closing button fig. 1\'s guideline carried on would stand 2.06 in front of the centre front, and this draft\'s 1.97, where the drawing stands 1.77 — inside the page\'s own 1.6–1.8. Not an edge of the piece; the station the buttonhole and the lapel break both hang off.',
          resolve: (c) => {
            const y = c.p('closingButton').y + BUTTON_SPACING;
            return at(onLineAtY(c.p('waistCF'), c.p('chestCF'), y).x + UPPER_BUTTON_OVERLAP, y);
          },
        },
        {
          id: 'upperButton',
          part: 'front',
          book: 'Mark the upper and lower button 11.5 cm above and below the closing button. … Mark the buttonholes 1.3 cm away from the front edge.',
          reading:
            'The **upper buttonhole**: 11.5 cm above the closing button, and 1.3 cm in from the front edge there — the same 1.3 the overlap is, which is what keeps the buttonholes the same distance in from an edge that is curving away underneath them. Drawn at 70.14 against 70.32 drafted; the drawn mark is a slit with a round end and the 1.3 lands on its outer tangent.',
          resolve: (c) => at(c.p('upperOverlap').x - BUTTONHOLE_FROM_EDGE, c.p('upperOverlap').y),
        },
        {
          id: 'lowerButton',
          part: 'front',
          book: 'Mark the upper and lower button 11.5 cm above and below the closing button. … Mark the buttonholes 1.3 cm away from the front edge.',
          reading:
            'The **lower buttonhole**, 11.5 cm below the closing button. Measured here off the front-edge **guideline** rather than off the drawn cut-away, because the cut-away is a shape and a point cannot hang off one; by this height the drawn edge has come 0.29 cm inside its guideline, so this button stands that much further out than fig. 1\'s (69.77 here, 69.48 drawn). Listed.',
          resolve: (c) => {
            const u = upTheGuide(c);
            const b = c.p('overlapButton');
            const y = c.p('closingButton').y - BUTTON_SPACING;
            const t = (y - b.y) / u.y;
            return at(b.x + u.x * t - BUTTONHOLE_FROM_EDGE, y);
          },
        },

        // -- the cut-away and the lapel break ----------------------------------
        {
          id: 'hemFront',
          part: 'front',
          book: 'Draw the cut-away front edge according to the illustration.',
          reading:
            'Where the cut-away leaves the **hem** — `CUTAWAY_FOOT_ALONG_HEM` = 8 cm back along the front\'s own hemline from the centre front, which fig. 1 labels `approx. 8` and draws at 8.001.',
          resolve: (c) => along(c.p('cfHem'), c.p('frontSideHem'), CUTAWAY_FOOT_ALONG_HEM),
        },
        {
          id: 'lapelBreakFoot',
          part: 'front',
          book: 'Draw the cut-away front edge according to the illustration.',
          reading:
            'The **bottom of the lapel break** — fig. 1\'s `1`, bracketed between the break and the upper buttonhole, so a centimetre above the upper button and twelve and a half above the closing one. Taken up the guideline\'s own direction from `upperOverlap`, which is the front edge there: (71.66, −29.25) against fig. 1\'s (71.64, −29.29). It is on the front edge and not on the centre front.',
          resolve: (c) => offsetBy(c.p('upperOverlap'), upTheGuide(c), BREAK_ABOVE_BUTTON),
        },
        {
          id: 'lapelBreakTop',
          part: 'front',
          book: 'Extend the lapel break upwards and measure the length of the back neckline from the shoulder point to the extended lapel break.',
          reading:
            'The **top of the lapel break**, fig. 1\'s `2` from the front neck point along the **shoulder seam extended past it** — not along the neckline and not square to anything. The figure dimensions it with an arrow running back from the neck point along a short extension of the shoulder line, and draws the whole break through it. Drawn at (59.23, 3.64) against (59.33, 3.51) drafted.',
          resolve: (c) =>
            along(c.p('frontShoulder'), c.p('frontNeck'), dist(c.p('frontShoulder'), c.p('frontNeck')) + BREAK_FROM_NECK_POINT),
        },

        // -- the lapel, drawn onto the front pattern ---------------------------
        {
          id: 'lapelTen',
          part: 'front',
          book: 'Draw the lapel 8 cm wide as shown in the illustration.',
          reading:
            'Ten centimetres **down the break from its top** — fig. 1\'s `10`, dimensioned from the top and not from the neck point — and the foot of the square-out that gives the lapel its width. Drawn at (62.77, −5.71).',
          resolve: (c) => along(c.p('lapelBreakTop'), c.p('lapelBreakFoot'), LAPEL_DOWN_THE_BREAK),
        },
        {
          id: 'lapelPoint',
          part: 'front',
          book: 'Draw the lapel 8 cm wide as shown in the illustration.',
          reading:
            'The **lapel point**, 8 cm square out from the 10-cm point — toward the armhole in the book\'s own left-handed layout and so toward the back here. It is drawn **onto the front pattern** at this stage and mirrored over the break in a moment; `lapelPointOut` is where it is actually cut. Fig. 1\'s drawn span is 7.99 and stands 0.1° off square to its own break.',
          resolve: (c) =>
            offsetBy(
              c.p('lapelTen'),
              normalTo(c.p('lapelBreakTop'), c.p('lapelBreakFoot'), c.p('lapelTen'), c.p('frontShoulder')),
              LAPEL_WIDTH,
            ),
        },
        {
          id: 'gorgePoint',
          part: 'front',
          book: 'Draw the lapel 8 cm wide as shown in the illustration.',
          reading:
            'Where the **gorge seam meets the lapel break**: fig. 1\'s `4.5` back up the break from the 10-cm point, so 5.5 below the break\'s top. The dimension runs up the break line and not off the lapel point. The gorge is then the straight run from here to the lapel point. Drawn at (61.17, −1.52).',
          resolve: (c) => along(c.p('lapelTen'), c.p('lapelBreakTop'), GORGE_ABOVE_LAPEL_WIDTH),
        },
        {
          id: 'lapelNotch',
          part: 'front',
          book: 'Draw the lapel 8 cm wide as shown in the illustration.',
          reading:
            'The **lapel corner** — the notch — fig. 1\'s `3.8` back along the gorge seam from the lapel point. Above it the gorge is sewn to the collar; below it, out to the lapel point, the edge is the notch\'s own free arm. Drawn at (57.73, −5.63), 3.80 from the lapel point.',
          resolve: (c) => along(c.p('lapelPoint'), c.p('gorgePoint'), LAPEL_CORNER),
        },
        {
          id: 'collarTip',
          part: 'front',
          book: 'Draw the lapel 8 cm wide as shown in the illustration.',
          reading:
            'The **collar tip**, fixed by two tapes at once: fig. 1\'s `3.5` from the lapel corner (the collar edge) and its dashed `4` from the lapel point. Two circles, and the crossing taken is the one on the **neck** side. Drawn at (54.38, −4.65); the drawn tapes measure 3.49 and 4.00. The second circle is carried by a point 4 cm **along the gorge** from the lapel point rather than by the corner itself: pp. 101–102 measure 4 to the corner as well, so there the corner sits on the circle, and here the corner is at 3.8 and the two figures have come apart.',
          resolve: (c) =>
            tapeMeetsArc(
              c.p('lapelNotch'),
              COLLAR_EDGE,
              c.p('lapelPoint'),
              along(c.p('lapelPoint'), c.p('gorgePoint'), COLLAR_TIP_FROM_LAPEL),
              c.p('frontNeck'),
            ),
        },

        // -- ...and mirrored over the break ------------------------------------
        {
          id: 'lapelPointOut',
          part: 'front',
          book: 'Draw the lapel 8 cm wide as shown in the illustration.',
          reading:
            'The lapel point **as cut** — `lapelPoint` reflected across the lapel break. This is the tip of the finished lapel, and the front piece\'s outline turns here. Drawn at (70.22, −2.92).',
          resolve: (c) => mirrorAcross(c.p('lapelPoint'), c.p('lapelBreakFoot'), c.p('lapelBreakTop')),
        },
        {
          id: 'lapelNotchOut',
          part: 'front',
          book: 'Draw the lapel 8 cm wide as shown in the illustration.',
          reading:
            'The lapel corner as cut — the notch, reflected. It sits **on** the mirrored gorge seam rather than at a turn in it: the front\'s gorge runs straight from the lapel point past here to the neckline, and the notch is where the collar\'s own corner meets it. Drawn at (66.46, −2.34).',
          resolve: (c) => mirrorAcross(c.p('lapelNotch'), c.p('lapelBreakFoot'), c.p('lapelBreakTop')),
        },
        {
          id: 'collarTipOut',
          part: 'front',
          book: 'Draw the lapel 8 cm wide as shown in the illustration.',
          reading: 'The collar tip as cut, reflected. The collar piece\'s front corner. Drawn at (68.34, 0.62).',
          resolve: (c) => mirrorAcross(c.p('collarTip'), c.p('lapelBreakFoot'), c.p('lapelBreakTop')),
        },
        {
          id: 'gorgeNeck',
          part: 'front',
          book: 'Draw the collar line from this point to the neckline.',
          reading:
            'Where the mirrored gorge meets the **block\'s own front neckline** — the top of the front\'s gorge edge, and the point the collar line runs down to. Everything on the neckline in front of it, `cfNeck` and the whole centre front below, is cut away. Solved against the drawn neckline rather than stated, because the page never says where the gorge ends. Drawn at (58.61, −1.12).',
          resolve: (c) => {
            const neck = frontNeckEdge({
              cfNeck: c.p('cfNeck'),
              frontNeck: c.p('frontNeck'),
              chestCF: c.p('chestCF'),
            } as MullerJacketPoints);
            const a = c.p('lapelPointOut');
            const b = c.p('lapelNotchOut');
            const hit = crossing(flatten(neck), a, b);
            if (hit === undefined) throw new Error('gorgeNeck: the mirrored gorge never reaches the front neckline');
            return hit;
          },
        },

        // -- the collar ---------------------------------------------------------
        {
          id: 'collarBreakTop',
          part: 'collar',
          book: 'Measure the back neckline. Extend the lapel break upwards and measure the length of the back neckline from the shoulder point to the extended lapel break.',
          reading:
            'The collar\'s **centre-back height**: a tape of the back neckline\'s own length less 1 cm — fig. 1\'s `back neckline minus 1 cm`, which the running text drops and the figure keeps — held at the front **neck** point and swung onto the lapel break extended above its top. (The page says *"shoulder point"*; the figure draws the swing from the neck end of the shoulder seam, which is the only end a collar can be measured from.) The back neckline is the block\'s drawn run, so this moves with `BACK_NECK_DEPTH` — the tailor\'s own figure — and this draft takes that figure\'s committed value rather than the slider\'s. Drawn at (56.43, 11.07), 8.40 from the neck point against 8.36 drafted.',
          resolve: (c) => {
            const back = backNeckEdge({
              N: c.p('N'),
              backNeckPoint: c.p('backNeckPoint'),
              chestCB: c.p('chestCB'),
            } as MullerJacketPoints);
            const length = runLength(back.start, back.segments);
            return tapeMeetsLine(
              c.p('frontNeck'),
              length - BACK_NECK_DEDUCTION,
              c.p('lapelBreakFoot'),
              c.p('lapelBreakTop'),
              // Above the break's top, which is the "extend the lapel break upwards" end.
              at(
                c.p('lapelBreakTop').x + (c.p('lapelBreakTop').x - c.p('lapelBreakFoot').x),
                c.p('lapelBreakTop').y + (c.p('lapelBreakTop').y - c.p('lapelBreakFoot').y),
              ),
            );
          },
        },
        {
          id: 'collarRoll',
          part: 'collar',
          book: 'Square out to the right from this point. Measure 1.5 cm for the collar roll (slightly rounder for a higher lapel) and then 2.5 cm for the collar stand to the right.',
          reading:
            'The **collar roll**, 1.5 cm square out from the break. pp. 101–102 give the range this closes — *"The collar roll amount … determines the roundness of the collar and therefore the length of the outer collar edge. A wider collar needs more length and therefore more roundness. Also a collar on a high lapel needs to be rounder"* — and this page shuts it at 1.5 for its own higher break. A station on the way to the stand point.',
          resolve: (c) =>
            offsetBy(
              c.p('collarBreakTop'),
              normalTo(c.p('lapelBreakFoot'), c.p('lapelBreakTop'), c.p('collarBreakTop'), c.p('frontShoulder')),
              COLLAR_ROLL,
            ),
        },
        {
          id: 'collarStand',
          part: 'collar',
          book: 'Measure 1.5 cm for the collar roll (slightly rounder for a higher lapel) and then 2.5 cm for the collar stand to the right. Draw the collar line from this point to the neckline.',
          reading:
            'Where the **collar line** starts — 2.5 cm further square out again, 4 from the break in all. The collar\'s neck seam runs from here down to `gorgeNeck`, and the collar\'s centre back is squared off it. Drawn at (52.69, 9.65), 3.99 from the break.',
          resolve: (c) =>
            offsetBy(
              c.p('collarBreakTop'),
              normalTo(c.p('lapelBreakFoot'), c.p('lapelBreakTop'), c.p('collarBreakTop'), c.p('frontShoulder')),
              COLLAR_ROLL + COLLAR_STAND,
            ),
        },
        {
          id: 'collarFold',
          part: 'collar',
          book: 'Draw the centre back of the collar perpendicular to the collar line. Draw the collar stand 2.5 cm wide',
          reading:
            'The collar\'s **fold**, 2.5 cm up its centre back from the collar line — where the stand ends and the fall begins. The centre back\'s direction is `COLLAR_CB_OFF_SQUARE`: the page squares it off the collar line, whose own shape it never states, so the two are one figure read from either end and it is taken off fig. 1.',
          resolve: (c) => offsetBy(c.p('collarStand'), collarBackDir(c), COLLAR_STAND),
        },
        {
          id: 'collarOuter',
          part: 'collar',
          book: 'and the collar back 3.8 cm wide. Finish the collar shape as shown in the illustration.',
          reading:
            'The collar\'s **outer corner at the centre back**, 3.8 further up: 6.3 cm of centre back in all, which is what fig. 1 draws (6.297 between its two ends). The outer edge runs from here down to the mirrored collar tip. Drawn at (57.79, 13.34).',
          resolve: (c) => offsetBy(c.p('collarStand'), collarBackDir(c), COLLAR_STAND + COLLAR_BACK),
        },
      ],
    },
  },
  'MULLER_THREE_BUTTON_POINTS',
);

/**
 * The direction the collar's **centre back** runs, out from the collar line: square to
 * the lapel break, then turned `COLLAR_CB_OFF_SQUARE` toward the top of the break. See
 * that constant for why the figure is declared at this end of the page's own sentence
 * rather than at the other.
 */
function collarBackDir(c: DraftCtx): Point {
  const square = normalTo(c.p('lapelBreakFoot'), c.p('lapelBreakTop'), c.p('collarStand'), c.p('frontShoulder'));
  // Away from the front, and tipped toward the top of the break.
  const upBreak = along(at(0, 0), at(
    c.p('lapelBreakTop').x - c.p('lapelBreakFoot').x,
    c.p('lapelBreakTop').y - c.p('lapelBreakFoot').y,
  ), 1);
  const rad = (COLLAR_CB_OFF_SQUARE * Math.PI) / 180;
  return {
    x: -square.x * Math.cos(rad) + upBreak.x * Math.sin(rad),
    y: -square.y * Math.cos(rad) + upBreak.y * Math.sin(rad),
  };
}

export function draftMullerThreeButton(
  m: MullerJacketMeasures = MULLER_THREE_BUTTON_EXAMPLE_MEASURES,
): { points: MullerThreeButtonPoints; d: MullerJacketDerived } {
  const problems = validateMullerJacket(m);
  if (problems.length > 0) {
    throw new Error(`draftMullerThreeButton: ${problems.join('; ')}`);
  }
  const d = deriveMullerJacket(m);
  return { points: resolvePoints(MULLER_THREE_BUTTON_POINTS, m, d, 'draftMullerThreeButton'), d };
}

export { validateMullerJacket, type MullerJacketMeasures };
