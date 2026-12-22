/**
 * Front Variations: **Single-Breasted Jacket with 2 Buttons** — Müller
 * (Fundamentals Menswear), pp. 101–102 — as a table of points **derived from the
 * basic suit jacket block's**.
 *
 * ---------------------------------------------------------------------------
 * THE CHAPTER IS A DESIGN PATTERN, SO THE CODE IS A VARIATION
 * ---------------------------------------------------------------------------
 * pp. 101–102 open the book's *Front Variations* section: four numbered steps
 * drawn on top of the finished block of pp. 80–90, with the back, the side panel
 * and everything on the front behind the front pitch line untouched. So this
 * table is `MULLER_JACKET_POINTS` with the front's own additions appended —
 * `engine.ts#variantDefs`, the same device the three MTOC coat variations use.
 * **Nothing in the block is dropped or replaced**: the body, the armhole, the
 * dart and the pocket entry are all still the block's, and correcting a
 * misreading of pp. 80–90 corrects this draft with them.
 *
 * What the four steps add, in order:
 *
 * | step | what it puts on the front |
 * | --- | --- |
 * | 1 | the welt pocket and its flap, the chest pocket, the closing button, the 1.3 cm overlap and the front-edge guideline |
 * | 2 | the cut-away front edge, the lower buttonhole, and the **lapel break** |
 * | 3 | the lapel width, the gorge seam, the lapel corner and the collar edge — drawn onto the front and then **mirrored over the break** |
 * | 4 | the **collar**, a fifth pattern piece, swung off the extended break |
 *
 * ---------------------------------------------------------------------------
 * WHAT THE DRAWINGS ARE EVIDENCE FOR HERE
 * ---------------------------------------------------------------------------
 * These pages are in the *Pattern Adaptation* half of the book, where the figures
 * are **true vector** rather than embedded raster — `scripts/muller-vector.py`
 * lifts the stroked paths straight out, so a drawn point is a coordinate and
 * there is no ink to threshold. Both pages' frames are proven from their own
 * construction lines and both come out at a **dead-true 1:6** (4.7248 pt/cm):
 *
 * - p. 101, fig. 1: chest line py 582.78, waistline 489.69, hip line 384.79 —
 *   19.70 and 22.20 cm at the labelled Sd/Bwl/Hd, 0.02 % apart;
 * - p. 102, figs. 2–4: the same three at 578.24, 485.15 and 380.25.
 *
 * Checked against the block, the drawn front reproduces it to within a
 * millimetre everywhere — `chestCF` 69.71 drawn against 69.71 drafted,
 * `frontSideChest` 44.91 against 44.91, `frontNeck` (57.46, 2.75) against
 * (57.49, 2.72), `dartTip` (57.69, −28.59) against (57.64, −28.60). So on these
 * two pages **a drawn distance is evidence**, and every figure quoted in a
 * `reading` below was measured in one of those two frames.
 *
 * ---------------------------------------------------------------------------
 * THE FIGURE THAT CORRECTED THE BLOCK
 * ---------------------------------------------------------------------------
 * Fig. 1 redraws the block's front whole, and every point landed except the
 * **dart's back leg at the pocket**: the block stopped it 0.7 cm above the entry
 * line, where figs. 1–4 stand it **on** the entry and run the pocket opening down
 * to meet it there. The tailor settled it on the drawn piece — *"the inner side of
 * the part that hangs off should be touching the pocket line"* — and the block was
 * corrected, so the mouth is now a wedge that closes at the dart. Both drafts
 * carry it, because the pocket is one record in
 * `jacketPieces.ts#pocketAndDart`. `docs/mistakes.md` §39.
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

/**
 * The block's ids, plus this chapter's own. **Nothing is dropped**: the front's
 * centre front, its neck point and its hem corner are all still drafted, they
 * simply stop being edges of the finished piece once the front is cut away.
 */
export type MullerTwoButtonPointId =
  | MullerJacketPointId
  // step 1 — the chest pocket, on the dart's own middle line extended
  | 'chestPocketRise' | 'chestPocketMid' | 'chestPocketCF' | 'chestPocketBack'
  | 'chestPocketCFTop' | 'chestPocketBackTop'
  // step 1 — the welt pocket's flap, on the block's own pocket entry
  | 'flapDartEnd' | 'flapOuter' | 'flapDartBottom' | 'flapOuterBottom'
  // step 1 — the closing button, the overlap and the front-edge guideline
  | 'closingButton' | 'overlapButton' | 'guideHem'
  // step 2 — the cut-away, the lower buttonhole and the lapel break
  | 'hemFront' | 'lowerButton' | 'lapelBreakFoot' | 'lapelBreakTop'
  // step 3 — the lapel and the gorge, drawn onto the front
  | 'lapelTen' | 'lapelPoint' | 'gorgePoint' | 'lapelNotch' | 'collarTip'
  // step 3 — ...and mirrored over the break, which is where they are cut
  | 'lapelPointOut' | 'lapelNotchOut' | 'collarTipOut' | 'gorgeNeck'
  // step 4 — the collar
  | 'collarBreakTop' | 'collarRoll' | 'collarStand' | 'collarFold' | 'collarOuter';

export type DraftCtx = GenericDraftCtx<MullerTwoButtonPointId, MullerJacketMeasures, MullerJacketDerived>;
export type PointDef = GenericPointDef<MullerTwoButtonPointId, MullerJacketMeasures, MullerJacketDerived>;
export type MullerTwoButtonPoints = GenericDraftPoints<MullerTwoButtonPointId>;

/** The block's own worked example, unchanged — this chapter draws on the size-50 block. */
export const MULLER_TWO_BUTTON_EXAMPLE_MEASURES: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES;

// ---------------------------------------------------------------------------
// WHAT THE PAGE STATES
// ---------------------------------------------------------------------------

/** *"Draw the chest pocket 11 cm long, 2.8 cm wide and with a 3 cm slant."* All three stated flat. */
export const CHEST_POCKET_LENGTH = 11;
export const CHEST_POCKET_WIDTH = BREAST_WELT_HEIGHT * CM_PER_IN;
export const CHEST_POCKET_SLANT = 3;

/** *"Draw the pocket flap 5.5 cm wide and 16 cm long."* Stated flat, both. */
export const FLAP_WIDTH = 5.5;
export const FLAP_LENGTH = 16;

/** *"Mark the welt pocket on the pocket entry, ending 1 cm beside the waist dart."* Stated flat. */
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

/** *"Mark the closing button 2.5 cm above the waistline at the centre front."* Stated flat. */
export const BUTTON_ABOVE_WAIST = 2.5;

/** *"Add 1.3 cm overlap parallel to the centre front at the closing button."* Stated flat. */
export const OVERLAP = 1.3;

/** *"Mark the lower buttonhole 11.5 cm below the closing button."* Stated flat. */
export const BUTTON_SPACING = 11.5;

/** *"mark the lower buttonhole 1.3 cm away from the front edge"* — the same 1.3 the overlap is. */
export const BUTTONHOLE_FROM_EDGE = 1.3;

/** *"Mark the lapel break 1 cm above the upper button"*. Stated flat. */
export const BREAK_ABOVE_BUTTON = 1;

/** *"and 2 cm away from the neck point at the front shoulder"*. Stated flat. */
export const BREAK_FROM_NECK_POINT = 2;

/** *"On the lapel break, measure 10 cm downward and square out to the right. Measure 8.5 cm for the lapel width."* */
export const LAPEL_DOWN_THE_BREAK = 10;
export const LAPEL_WIDTH = 8.5;

/** *"Mark the gorge seam 4.5 cm above the lapel width"*. Stated flat. */
export const GORGE_ABOVE_LAPEL_WIDTH = 4.5;

/** *"Measure 4 cm for the lapel corner and 3.7 cm for the collar edge. The collar tip is 4 cm away from the lapel."* */
export const LAPEL_CORNER = 4;
export const COLLAR_EDGE = 3.7;
export const COLLAR_TIP_FROM_LAPEL = 4;

/** *"measure the length of the back neckline minus 1 cm from the shoulder point to the extended lapel break"*. Stated flat. */
export const BACK_NECK_DEDUCTION = 1;

/**
 * *"Measure 1 cm to 1.5 cm for the collar roll"* — and the page closes the range
 * itself two paragraphs later: *"Measure **1.2 cm** collar roll for this
 * single-breasted jacket with two buttons."* Not a judgement call, and the only
 * range on these two pages the book shuts for us.
 */
export const COLLAR_ROLL = 1.2;

/** *"and then 2.5 cm for the collar stand to the right" … "Draw the collar stand 2.5 cm wide"*. One figure, said twice. */
export const COLLAR_STAND = 2.5;

/** *"and the collar back 3.8 cm wide"*. Stated flat. */
export const COLLAR_BACK = 3.8;

// ---------------------------------------------------------------------------
// JUDGEMENT CALLS — what the page draws and does not say. Each is READ off the
// vector figures in their own proven frames, or GUESSED, and says which.
// ---------------------------------------------------------------------------

/**
 * How far the cut-away's foot stands in from the centre front, measured **along
 * the front's own hem**: **8 cm**. READ off fig. 4, which cuts the hem at
 * (62.21, −78.25) where `cfHem` is (70.21, −78.55) — 8.003 cm apart along the
 * hemline, so the round figure is almost certainly the draughtsman's.
 *
 * *"Draw the cut-away front as shown in the illustration"* is the whole of the
 * instruction, so where the round leaves the hem is the drawing's alone. A point
 * hangs off it, which is why it is a constant here rather than a shape figure;
 * listed for the tailor.
 */
export const CUTAWAY_FOOT_ALONG_HEM = 8;

/**
 * How far the **collar's centre back** leans off square to the lapel break:
 * **14.3°**, turned toward the top of the break.
 *
 * The book's own sentence runs the other way — *"Draw the collar line from this
 * point to the neckline. Draw the centre back of the collar perpendicular to the
 * collar line"* — so the centre back is square to a curve whose shape the book
 * never states, which makes the two one figure read from either end. It is
 * declared here rather than as a shape figure because **two points hang off it**
 * (the fold and the outer corner) and because the collar line's own tangent at
 * the stand is then the book's perpendicular and not a second choice.
 *
 * READ off fig. 4: the drawn centre back runs (53.62, 10.13) → (59.09, 13.25),
 * 6.297 cm long against the 6.3 the stand and the back add up to, and its
 * direction stands 75.7° from the break's own — 14.3 off square.
 */
export const COLLAR_CB_OFF_SQUARE = 14.3;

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

/** Straight up the front-edge guideline — *"perpendicular to the hem line"*, and the hem leans 1.9°. */
function upTheGuide(c: DraftCtx): Point {
  return normalTo(c.p('cfHem'), c.p('frontSideHem'), c.p('cfHem'), c.p('chestCF'));
}

/** Mirror a point across the line `a`→`b`. Step 3's *"mirror the seamlines over the lapel break"*. */
export function mirrorAcross(p: Point, a: Point, b: Point): Point {
  const len = dist(a, b);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const t = (p.x - a.x) * ux + (p.y - a.y) * uy;
  return { x: 2 * (a.x + ux * t) - p.x, y: 2 * (a.y + uy * t) - p.y };
}

export const MULLER_TWO_BUTTON_POINTS: readonly PointDef[] = variantDefs<
  MullerTwoButtonPointId,
  MullerJacketPointId,
  MullerJacketMeasures,
  MullerJacketDerived
>(
  MULLER_JACKET_POINTS,
  {
    // Everything this chapter adds is drawn on the finished block, so it all resolves
    // after the block's last point. Nothing is dropped and nothing is replaced.
    insertAfter: {
      pocketOpenPitch: [
        // -- fig. 1, step 1: the chest pocket ---------------------------------
        {
          id: 'chestPocketRise',
          part: 'front',
          book: 'Draw the chest pocket 11 cm long, 2.8 cm wide and with a 3 cm slant.',
          reading:
            'The far end of the chest pocket\'s **slant guideline** — 3 cm up the front pitch line from the chest line. The guideline runs from the centre front at the chest line to here, and the pocket sits on it. Fig. 1 draws it landing on the **front armhole notch**, which is ¼ Sw − 1 = 2.925 above the chest line and labelled `3` on the page; the text\'s figure is taken, and the two are 0.075 cm apart.',
          resolve: (c) => up(c.p('frontPitchChest'), CHEST_POCKET_SLANT),
        },
        {
          id: 'chestPocketMid',
          part: 'front',
          book: 'Mark the chest pocket centred over the chest dart.',
          reading:
            'Where the **dart\'s own middle line, extended upwards**, crosses the slant guideline — the pocket\'s centre. *"The chest dart"* is the front waist dart: the block draws its middle line square to the front hemline and *"extend[s] it upwards"*, and p. 98\'s adaptation note names the pair — *"the distance between dart and chest line can be varied and adapted to the position of the chest pocket."* Drawn at 57.90; this resolves to within a millimetre of it.',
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
          book: 'Draw the chest pocket 11 cm long … Mark the chest pocket centred over the chest dart.',
          reading:
            'The pocket\'s **centre-front end**, half its length up the slant guideline from the centre. Fig. 1 dimensions the two halves separately — `5.5` and `5.5` either side of the dart line — which is what *"centred"* means here. Drawn at 63.35; drafted 63.36.',
          resolve: (c) => along(c.p('chestPocketMid'), c.p('chestCF'), CHEST_POCKET_LENGTH / 2),
        },
        {
          id: 'chestPocketBack',
          part: 'front',
          book: 'Draw the chest pocket 11 cm long … Mark the chest pocket centred over the chest dart.',
          reading: 'The pocket\'s **armhole end**, the other 5.5 down the guideline. Drawn at 52.46.',
          resolve: (c) => along(c.p('chestPocketMid'), c.p('chestPocketRise'), CHEST_POCKET_LENGTH / 2),
        },
        {
          id: 'chestPocketCFTop',
          part: 'front',
          book: '2.8 cm wide',
          reading:
            'The top of the pocket at its centre-front end. Use the standard 1″ (2.54 cm) height. **Squared up, not square to the slant**: fig. 1 draws both ends of the chest pocket plumb, so the shape is a parallelogram and not a rectangle.',
          resolve: (c) => up(c.p('chestPocketCF'), CHEST_POCKET_WIDTH),
        },
        {
          id: 'chestPocketBackTop',
          part: 'front',
          book: '2.8 cm wide',
          reading: 'The top of the pocket at its armhole end, squared up the same 2.54 cm.',
          resolve: (c) => up(c.p('chestPocketBack'), CHEST_POCKET_WIDTH),
        },

        // -- fig. 1, step 1: the welt pocket's flap ---------------------------
        {
          id: 'flapDartEnd',
          part: 'front',
          book: 'Mark the welt pocket on the pocket entry, ending 1 cm beside the waist dart. Draw the pocket flap 5.5 cm wide and 16 cm long.',
          reading:
            'The flap\'s **centre-front end**: 1 cm along the block\'s own pocket entry line, past the dart\'s front leg. So the flap\'s top edge *is* the entry, carried a centimetre further toward the centre front than the mouth the block cuts. Drawn at (58.60, −51.39) against the dart leg at (57.60, −51.33).',
          resolve: (c) => {
            const k = blockPocket(c);
            return along(k.pocketFront, k.entryOuter, -FLAP_BESIDE_DART);
          },
        },
        {
          id: 'flapOuter',
          part: 'front',
          book: 'Draw the pocket flap 5.5 cm wide and 16 cm long. Adjust the pocket measurements depending on the jacket size, e.g. pocket length 17 cm for size 54.',
          reading:
            'The flap\'s far end, 16 cm along the entry line. It runs **past the front\'s own side seam**: the front\'s back edge is at 46.41 at this level, so the flap overhangs the piece by 3.8 cm of paper — 1.8 of them garment, the other 2 being the block\'s paper separation from the side panel. Fig. 1 draws exactly that, the flap crossing the seam and its outer corner standing free. Drawn at (42.62, −50.45), 16.01 from the dart end.',
          resolve: (c) => along(c.p('flapDartEnd'), blockPocket(c).entryOuter, FLAP_LENGTH),
        },
        {
          id: 'flapDartBottom',
          part: 'front',
          book: 'Draw the pocket flap 5.5 cm wide',
          reading:
            'The bottom of the flap at its centre-front end, 5.5 cm square to the entry line. Fig. 1 draws this end **plumb** rather than square and rounds its bottom corner, but that is *"Shape the front corner of the pocket flap later according to the shape of the round front edge"* — a making-up shape the page defers, so the flap is drafted here as the plain 5.5 × 16 the sentence gives.',
          resolve: (c) =>
            offsetBy(c.p('flapDartEnd'), normalTo(c.p('flapDartEnd'), c.p('flapOuter'), c.p('flapDartEnd'), c.p('cfHem')), FLAP_WIDTH),
        },
        {
          id: 'flapOuterBottom',
          part: 'front',
          book: 'Draw the pocket flap 5.5 cm wide and 16 cm long.',
          reading: 'The bottom of the flap at its far end, the same 5.5 square to the entry.',
          resolve: (c) =>
            offsetBy(c.p('flapOuter'), normalTo(c.p('flapDartEnd'), c.p('flapOuter'), c.p('flapOuter'), c.p('cfHem')), FLAP_WIDTH),
        },

        // -- fig. 1, step 1: the button, the overlap, the guideline -----------
        {
          id: 'closingButton',
          part: 'front',
          book: 'Mark the closing button 2.5 cm above the waistline at the centre front.',
          reading:
            'The **upper button** — the one a two-button jacket fastens on — on the centre front, 2.5 cm above the waistline. Above the waist the centre front leans out over the belly, so this is taken on the line rather than plumb. Drawn at (70.07, −41.72) against 70.15 drafted.',
          resolve: (c) => onLineAtY(c.p('waistCF'), c.p('chestCF'), c.p('waistCB').y + BUTTON_ABOVE_WAIST),
        },
        {
          id: 'overlapButton',
          part: 'front',
          book: 'Add 1.3 cm overlap parallel to the centre front at the closing button and draw the guideline for the front edge perpendicular to the hem line.',
          reading:
            'The **front edge at the closing button**, 1.3 cm of overlap in front of the centre front. The guideline for the front edge is the perpendicular to the hem through here, and the book says what matters about it: *"The perpendicular guideline must not meet the centre front at the hem, only the angle and the width of the overlap are important."* Drawn at 71.45 against a centre front at 70.15.',
          resolve: (c) => right(c.p('closingButton'), OVERLAP),
        },
        {
          id: 'guideHem',
          part: 'front',
          book: 'draw the guideline for the front edge perpendicular to the hem line. The perpendicular guideline must not meet the centre front at the hem, only the angle and the width of the overlap are important.',
          reading:
            'Where the front-edge guideline reaches the hem\'s own level — the far end of the line, drawn only so the guideline can be seen. It lands 0.05 cm in **front** of the centre front, which is the book\'s point: the guideline is not the centre front and is not meant to meet it. Fig. 1 draws it at 70.09 against a centre front at 70.21. Its condition — *"only possible … if the abdomen width is not larger than the chest width plus 1 cm"* — holds here at 21.8 against 22.3.',
          resolve: (c) => {
            const u = upTheGuide(c);
            const b = c.p('overlapButton');
            const t = (c.p('cfHem').y - b.y) / u.y;
            return at(b.x + u.x * t, c.p('cfHem').y);
          },
        },

        // -- fig. 1 / fig. 2, step 2: the cut-away and the lapel break --------
        {
          id: 'hemFront',
          part: 'front',
          book: 'Draw the cut-away front as shown in the illustration.',
          reading:
            'Where the cut-away leaves the **hem** — `CUTAWAY_FOOT_ALONG_HEM` = 8 cm back along the front\'s own hemline from the centre front. The page states no figure at all; fig. 4 cuts the hem at (62.21, −78.25) against a centre-front corner at (70.21, −78.55), which is 8.003 cm of hem. Listed for the tailor.',
          resolve: (c) => along(c.p('cfHem'), c.p('frontSideHem'), CUTAWAY_FOOT_ALONG_HEM),
        },
        {
          id: 'lowerButton',
          part: 'front',
          book: 'Mark the lower buttonhole 11.5 cm below the closing button. … mark the lower buttonhole 1.3 cm away from the front edge.',
          reading:
            'The **lower buttonhole**: 11.5 cm below the closing button, and 1.3 cm in from the front edge — the same 1.3 the overlap is, which is what keeps the two buttons the same distance in from a front edge that is curving away underneath them. Measured here off the front-edge **guideline** rather than off the drawn cut-away, because the cut-away is a shape and a point cannot hang off one; by this height the drawn edge has come 0.21 cm inside its guideline, so this button stands further out than fig. 4\'s (69.77 here, 69.42 drawn). Listed.',
          resolve: (c) => {
            const u = upTheGuide(c);
            const b = c.p('overlapButton');
            const y = c.p('closingButton').y - BUTTON_SPACING;
            const t = (y - b.y) / u.y;
            return at(b.x + u.x * t - BUTTONHOLE_FROM_EDGE, y);
          },
        },
        {
          id: 'lapelBreakFoot',
          part: 'front',
          book: 'Mark the lapel break 1 cm above the upper button and 2 cm away from the neck point at the front shoulder.',
          reading:
            'The **bottom of the lapel break** — 1 cm up the front-edge guideline from the overlap point, so it is on the front edge and not on the centre front. Drawn at (71.48, −40.79) against (71.48, −40.75) drafted.',
          resolve: (c) => offsetBy(c.p('overlapButton'), upTheGuide(c), BREAK_ABOVE_BUTTON),
        },
        {
          id: 'lapelBreakTop',
          part: 'front',
          book: 'Mark the lapel break … 2 cm away from the neck point at the front shoulder.',
          reading:
            'The **top of the lapel break**, 2 cm from the front neck point along the **shoulder seam extended past it** — not along the neckline and not square to anything. Fig. 2 dimensions it with a `2` arrow running back from the neck point along a short extension of the shoulder line, and figs. 3 and 4 draw the whole break through it. Drawn at (59.24, 3.65) against (59.33, 3.51) drafted.',
          resolve: (c) =>
            along(c.p('frontShoulder'), c.p('frontNeck'), dist(c.p('frontShoulder'), c.p('frontNeck')) + BREAK_FROM_NECK_POINT),
        },

        // -- fig. 3, step 3: the lapel, drawn onto the front pattern ----------
        {
          id: 'lapelTen',
          part: 'front',
          book: 'On the lapel break, measure 10 cm downward and square out to the right.',
          reading:
            'Ten centimetres **down the break from its top**, and the foot of the square-out that gives the lapel its width. Fig. 3 dimensions the 10 from the top of the break, not from the neck point. Drawn at (61.89, −6.00).',
          resolve: (c) => along(c.p('lapelBreakTop'), c.p('lapelBreakFoot'), LAPEL_DOWN_THE_BREAK),
        },
        {
          id: 'lapelPoint',
          part: 'front',
          book: 'square out to the right. Measure 8.5 cm for the lapel width.',
          reading:
            'The **lapel point**, 8.5 cm square out from the 10-cm point — *"to the right"*, which is toward the armhole in the book\'s own left-handed layout and so toward the back here. It is drawn **onto the front pattern** at this stage and mirrored over the break in a moment; `lapelPointOut` is where it is actually cut. Drawn at (53.69, −8.25) with a right-angle mark on the square-out; the drawn span is 8.50.',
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
          book: 'Mark the gorge seam 4.5 cm above the lapel width and draw the seamline as shown in the illustration.',
          reading:
            'Where the **gorge seam meets the lapel break**: 4.5 cm back up the break from the 10-cm point, so 5.5 below the break\'s top. The 4.5 is measured on the break and not off the lapel point — fig. 3\'s dimension runs up the break line. The gorge is then the straight run from here to the lapel point. Drawn at (60.70, −1.65) against (60.78, −1.79) drafted.',
          resolve: (c) => along(c.p('lapelTen'), c.p('lapelBreakTop'), GORGE_ABOVE_LAPEL_WIDTH),
        },
        {
          id: 'lapelNotch',
          part: 'front',
          book: 'Measure 4 cm for the lapel corner and 3.7 cm for the collar edge.',
          reading:
            'The **lapel corner** — the notch — 4 cm back along the gorge seam from the lapel point. Above it the gorge is sewn to the collar; below it, out to the lapel point, the edge is the notch\'s own free arm. Drawn at (56.61, −5.51), 4.00 from the lapel point.',
          resolve: (c) => along(c.p('lapelPoint'), c.p('gorgePoint'), LAPEL_CORNER),
        },
        {
          id: 'collarTip',
          part: 'front',
          book: 'Measure 4 cm for the lapel corner and 3.7 cm for the collar edge. The collar tip is 4 cm away from the lapel.',
          reading:
            'The **collar tip**, fixed by two tapes at once: 3.7 cm from the lapel corner (the collar edge) and 4 cm from the lapel point (*"away from the lapel"*, which fig. 3 dimensions as a dashed arrow between the two). Two circles, and the crossing taken is the one on the **neck** side. Drawn at (53.13, −4.24) against (53.20, −4.42) drafted.',
          resolve: (c) =>
            tapeMeetsArc(c.p('lapelNotch'), COLLAR_EDGE, c.p('lapelPoint'), c.p('lapelNotch'), c.p('frontNeck')),
        },

        // -- fig. 3, step 3: ...and mirrored over the break -------------------
        {
          id: 'lapelPointOut',
          part: 'front',
          book: 'Draw the lapel shape and the collar corner onto the front pattern and mirror the seamlines over the lapel break to the outside.',
          reading:
            'The lapel point **as cut** — `lapelPoint` reflected across the lapel break. This is the tip of the finished lapel, and the front piece\'s outline turns here. Drawn at (70.09, −3.74) against (70.17, −3.88) drafted.',
          resolve: (c) => mirrorAcross(c.p('lapelPoint'), c.p('lapelBreakFoot'), c.p('lapelBreakTop')),
        },
        {
          id: 'lapelNotchOut',
          part: 'front',
          book: 'mirror the seamlines over the lapel break to the outside',
          reading:
            'The lapel corner as cut — the notch, reflected. It sits **on** the mirrored gorge seam rather than at a turn in it: the front\'s gorge runs straight from the lapel point past here to the neckline, and the notch is where the collar\'s own corner meets it. Drawn at (66.19, −2.87) against (66.27, −3.01) drafted.',
          resolve: (c) => mirrorAcross(c.p('lapelNotch'), c.p('lapelBreakFoot'), c.p('lapelBreakTop')),
        },
        {
          id: 'collarTipOut',
          part: 'front',
          book: 'mirror the seamlines over the lapel break to the outside',
          reading: 'The collar tip as cut, reflected. The collar piece\'s front corner. Drawn at (68.52, 0.00) against (68.65, −0.18) drafted.',
          resolve: (c) => mirrorAcross(c.p('collarTip'), c.p('lapelBreakFoot'), c.p('lapelBreakTop')),
        },
        {
          id: 'gorgeNeck',
          part: 'front',
          book: 'Extend the mirrored gorge seam to the neckline.',
          reading:
            'Where the mirrored gorge meets the **block\'s own front neckline** — the top of the front\'s gorge edge, and the point the collar line runs down to. Everything on the neckline in front of it, `cfNeck` and the whole centre front below, is cut away. Solved against the drawn neckline rather than stated, because *"to the neckline"* is all the book gives. Drawn at (58.57, −1.18).',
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

        // -- fig. 4, step 4: the collar ---------------------------------------
        {
          id: 'collarBreakTop',
          part: 'collar',
          book: 'Measure the back neckline. Extend the lapel break upwards and measure the length of the back neckline minus 1 cm from the shoulder point to the extended lapel break.',
          reading:
            'The collar\'s **centre-back height**: a tape of the back neckline\'s own length less 1 cm, held at the front **neck** point and swung onto the lapel break extended above its top. (The page says *"shoulder point"*; figs. 3 and 4 both draw the swing from the neck end of the shoulder seam, which is the only end a collar can be measured from.) The back neckline is the block\'s drawn run from N to the raised neck point, so it moves with `BACK_NECK_DEPTH` — the tailor\'s own figure — and this draft takes that figure\'s committed value rather than the slider\'s. Drawn at (57.19, 11.11), 8.37 from the neck point.',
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
          book: 'Square out to the right from this point. Measure 1 cm to 1.5 cm for the collar roll … Measure 1.2 cm collar roll for this single-breasted jacket with two buttons.',
          reading:
            'The **collar roll**, 1.2 cm square out from the break — *"The collar roll amount … determines the roundness of the collar and therefore the length of the outer collar edge. A wider collar needs more length and therefore more roundness."* The page closes its own 1–1.5 range at 1.2 for this jacket, so it is not a judgement call. A station on the way to the stand point.',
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
          book: 'Measure 1 cm to 1.5 cm for the collar roll and then 2.5 cm for the collar stand to the right. … Draw the collar line from this point to the neckline.',
          reading:
            'Where the **collar line** starts — 2.5 cm further square out again, 3.7 from the break in all. The collar\'s neck seam runs from here down to `gorgeNeck`, and the collar\'s centre back is squared off it. Drawn at (53.62, 10.13), 3.70 from the break.',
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
            'The collar\'s **fold**, 2.5 cm up its centre back from the collar line — where the stand ends and the fall begins. The centre back\'s direction is `COLLAR_CB_OFF_SQUARE`: the book squares it off the collar line, whose own shape it never states, so the two are one figure read from either end and it is taken off fig. 4. Drawn at (55.79, 11.37).',
          resolve: (c) => offsetBy(c.p('collarStand'), collarBackDir(c), COLLAR_STAND),
        },
        {
          id: 'collarOuter',
          part: 'collar',
          book: 'and the collar back 3.8 cm wide. Finish the collar shape as shown in the illustration.',
          reading:
            'The collar\'s **outer corner at the centre back**, 3.8 further up: 6.3 cm of centre back in all, which is what fig. 4 draws (6.297 between its two ends). The outer edge runs from here down to the mirrored collar tip.',
          resolve: (c) => offsetBy(c.p('collarStand'), collarBackDir(c), COLLAR_STAND + COLLAR_BACK),
        },
      ],
    },
  },
  'MULLER_TWO_BUTTON_POINTS',
);

/** `p` plus `d` times the unit vector `dir`. */
export function offsetBy(p: Point, dir: Point, d: number): Point {
  return { x: p.x + dir.x * d, y: p.y + dir.y * d };
}

/**
 * The direction the collar's **centre back** runs, out from the collar line:
 * square to the lapel break, then turned `COLLAR_CB_OFF_SQUARE` toward the top of
 * the break. See that constant for why the figure is declared at this end of the
 * book's own sentence rather than at the other.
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

/** Where a flattened run first crosses the infinite line `a`→`b`. */
export function crossing(pts: readonly Point[], a: Point, b: Point): Point | undefined {
  const side = (p: Point): number => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  for (let i = 1; i < pts.length; i += 1) {
    const s0 = side(pts[i - 1]!);
    const s1 = side(pts[i]!);
    if (s0 === 0) return pts[i - 1]!;
    if (s0 * s1 < 0) {
      const t = s0 / (s0 - s1);
      return {
        x: pts[i - 1]!.x + (pts[i]!.x - pts[i - 1]!.x) * t,
        y: pts[i - 1]!.y + (pts[i]!.y - pts[i - 1]!.y) * t,
      };
    }
  }
  return undefined;
}

export function draftMullerTwoButton(
  m: MullerJacketMeasures = MULLER_TWO_BUTTON_EXAMPLE_MEASURES,
): { points: MullerTwoButtonPoints; d: MullerJacketDerived } {
  const problems = validateMullerJacket(m);
  if (problems.length > 0) {
    throw new Error(`draftMullerTwoButton: ${problems.join('; ')}`);
  }
  const d = deriveMullerJacket(m);
  return { points: resolvePoints(MULLER_TWO_BUTTON_POINTS, m, d, 'draftMullerTwoButton'), d };
}

export { validateMullerJacket, type MullerJacketMeasures };
