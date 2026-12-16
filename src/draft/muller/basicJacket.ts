/**
 * The Basic Suit Jacket Block for Normal Sizes — Müller (Fundamentals
 * Menswear), pp. 80–90 — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as printed, `reading:` in plain
 * English, `resolve:` in code. Correct a `reading` and its `resolve` together,
 * never one alone. `npm run draft:table -- muller-basic-jacket` prints them
 * beside the coordinates they produce, which is the form to check against the
 * twelve figures on pp. 80–89.
 *
 * Same shape as `muller/basicWaistcoat.ts`, and the same two departures from
 * the English drafts: **the book is metric and the draft is net**, and **Müller
 * names lines, not points** — the instructions are narrative, so the ids here
 * are descriptive names rather than the book's own numerals.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, in **cm**. The origin is the book's own starting
 * point **N** — *"This point corresponds to the nape of the neck"* — so the
 * draft builds downward and every y below the shoulder line is negative.
 *
 * The book drafts *"from the back to the front on a vertical baseline from the
 * right to the left"*. Here **x increases toward the front**, so the page is
 * mirrored left-for-right against the printed figures and nothing else moves.
 * Which means **the book's "to the left" is `right()` here and its "to the
 * right" is `left()`** — the same convention `basicWaistcoat.ts` keeps, and the
 * one thing to hold in mind while reading a `resolve`.
 *
 * Heights, for orientation (size 50):
 *
 *     shoulder line . . . . . . . .   0.0
 *     armhole depth (Ad) above it .  +2.2
 *     ¼-scye-depth line . . . . . . −18.5
 *     chest line  . . . Sd  . . . . −24.6
 *     waistline . . . . Bwl . . . . −44.3
 *     pocket entry  . . . . . . . . −50.8   (6.5 below the waist)
 *     hip line  . . . . Bwl+Hd . . −66.5
 *     hem . . . . . . . Lg  . . . . −77.0
 *
 * ---------------------------------------------------------------------------
 * THE TWO PAPER GAPS ARE PART OF THE DRAFT
 * ---------------------------------------------------------------------------
 * This block is **three pieces** — back, side panel, front — and the book lays
 * them out with two deliberate separations, exactly as the waistcoat chapter
 * lays its two pieces 4 cm apart:
 *
 * - **8 cm between the back and the side panel** — *"Mark a gap between the
 *   back and the side panel on the chest line"*, and fig. 6 labels it `gap 8`;
 * - **2 cm between the side panel and the front** — *"This corresponds to a
 *   2-cm separation of the front and side panel"*, labelled `2 cm separation`
 *   on figs. 11 and 12.
 *
 * So a span measured across the drawing is 10 cm longer than the garment, and
 * `jacketPieces.ts#mullerJacketEase` takes both out explicitly. The book's own
 * arithmetic does the same: `Sw + 3` is the scye width plus **2 cm of
 * separation and 1 cm of side-panel slant**, which is why the finished half
 * chest comes out at Bw + 0.3 + (Sw + 3) − 2 − 1 + Cw = 58.1.
 *
 * ---------------------------------------------------------------------------
 * THE HEMLINE IS ONE LINE, AND FIG. 12'S FRONT HANGS 0.7 BELOW IT
 * ---------------------------------------------------------------------------
 * Step 10 draws the hem before step 11 splits the front from the side panel, so
 * *"Connect both points with a line for the front hemline"* joins **one** pair of
 * points — `cfHem` and `sidePanelBackHem` — and everything in front of the back
 * hem sits on that single straight run. Fig. 10 labels it `hemline` and arrows
 * `perpendicular` at its side-seam corner; step 12 then cuts both new seams
 * *"perpendicular to the hemline"*, and p. 90 signs it off: *"The front side seam
 * and the side panel were drafted perpendicular to the hem and do not need to be
 * checked."* So `frontSideHem` and `sidePanelFrontHem` are feet of perpendiculars
 * onto that line, not lengths walked down their own edges.
 *
 * Measured in fig. 12's proven frame the line runs at 2.12° and this draft's at
 * 1.86°, with `cfHem`, `sidePanelBackHem` and both corners inside a millimetre of
 * the drawn thin line.
 *
 * **The front's own hem is that line dropped 0.7, and fig. 12 dimensions it** —
 * two dashed arrows spring from the hemline at the bottom of the front piece and
 * point downwards, labelled `0.7 pocket opening` and `0.7`, with the outline drawn
 * 0.69 below at both stations. Neither the side panel nor the back is dropped and
 * neither carries a pocket: it is the pocket's own intake given back as length.
 * `FRONT_HEM_DROP` has the measurements. `cfHemline` is the construction and
 * `cfHem` the piece's corner.
 *
 * ---------------------------------------------------------------------------
 * THE MEASUREMENT CHART CONTRADICTS ITS OWN FORMULAS TWICE
 * ---------------------------------------------------------------------------
 * Both are carried per the formula and per every one of the twelve figures, and
 * both are listed for the tailor:
 *
 * - **Bwl.** The chart prints `Back waist length 46.0 cm = 1/4 body height
 *   (Bh)`. A quarter of 177 is 44.3, which is what all twelve figures label
 *   (`Bwl 44.3`). 46.0 is the *waistcoat* chapter's value (that chart's Bwl is
 *   ¼ Bh **+ 1.5 to 2 cm**) — a carried-over figure, not a different rule.
 * - **Sd.** The chart prints `Scye depth 25.0 cm = 1/8 chest girth (Cg) + 12 cm
 *   to 12.5 cm`. Every figure labels `Sd 24.6`, and the chart's *own* next row —
 *   `Armhole depth 26.8 = Sd + 2 cm to 2.5 cm` — only closes from 24.6 (+2.2);
 *   from 25.0 it would need +1.8, outside the stated range. 25.0 is again the
 *   waistcoat chart's value (⅛ Cg + 12.5). Measured in fig. 12's own proven
 *   frame the shoulder line to the chest line is **24.60 cm**, so the drawing
 *   agrees with the figures and not with the chart.
 *
 * A third, smaller one: step 2 reads *"On the chest line, measure the scye
 * width from the centre back to the left and square up to the shoulder line
 * (=back width line)."* The line it is describing is labelled **`back width
 * (Bw) 20.8`** in that very figure and in every figure after it, and the scye
 * width is 15.7. Read as the back width. (`BACK_WIDTH_FROM_CENTRE_BACK`.)
 *
 * ---------------------------------------------------------------------------
 * WHAT THE DRAWINGS ARE EVIDENCE FOR HERE
 * ---------------------------------------------------------------------------
 * Figure 12 (book p. 89) is the completed block and **its frame is proven from
 * its own construction lines**: shoulder line py 797.0, chest line 1448.0,
 * waistline 1968.5, hip line 2556.5 at 400 dpi, which is 26.46 px per body-cm
 * across all three spans against a 1:6 nominal of 26.25 (+0.8 %, internally
 * consistent to 0.1 %). Every drawn figure quoted in a `reading` below was
 * measured inside that frame. `docs/sources/muller/jacket/README.md` has the
 * calibration and the measurements.
 */

import { validateMullerJacket, type MullerJacketMeasures } from '../mullerMeasures';
import { along, at, dist, down, halfway, left, normalTo, onLineAtY, rayMeetsLine, right, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import type { SeamFigure } from '../figures';
import type {
  DraftCtx as GenericDraftCtx,
  DraftPoints as GenericDraftPoints,
  PointDef as GenericPointDef,
} from '../engine';
import type { Point } from '../../geom/types';

export type MullerJacketPointId =
  // the frame, step 1
  | 'N' | 'halfSd' | 'chestCB' | 'waistCB' | 'hipCB' | 'lengthCB' | 'neckShoulder'
  // the centre back, step 2
  | 'cbHipGuide' | 'cbWaist' | 'cbChest' | 'cbHem'
  // the back width and the back shoulder, steps 2-4
  | 'bwTop' | 'bwChest' | 'shoulderSlope' | 'backNeckPoint' | 'backShoulder'
  // the back's side seam, steps 3-5
  | 'quarterSdBack' | 'backChestOut' | 'backHipSide' | 'backSideWaistGuide'
  | 'backSideWaist' | 'backSideUpperWaist' | 'backUnderarm' | 'backHemSide'
  // the front's frame, step 6
  | 'sidePanelBackChest' | 'frontPitchChest' | 'frontPitchHip' | 'frontPitchTop'
  | 'chestCF' | 'waistCF'
  // step 7
  | 'frontNotch' | 'quarterSdFront' | 'midChest' | 'midWaist' | 'slantShoulder'
  // step 8 — the front length, the neck, the centre front, the hip check
  | 'frontNeck' | 'upperPitchTop' | 'cfNeckDown' | 'cfNeck' | 'hipCw'
  // steps 9-10 — the front piece's side seam (which is the side panel's BACK edge)
  | 'sidePanelBackHipMark' | 'sidePanelBackHip' | 'sidePanelBackWaistGuide'
  | 'sidePanelBackWaist' | 'sidePanelBackUpperWaist' | 'sidePanelUnderarm'
  // steps 9-10 — the front shoulder
  | 'frontShoulderSlant' | 'frontShoulderGuide' | 'frontShoulder'
  // step 11 — the front and side panel seams
  | 'frontSideChest' | 'frontSidePocket' | 'frontSideHip'
  | 'sidePanelFrontChest' | 'sidePanelFrontPocket' | 'sidePanelFrontHip'
  // step 10 — the hemline, and the hems cut off it
  | 'sidePanelBackHem' | 'cfHemline' | 'sidePanelFrontHem' | 'cfHem' | 'frontSideHem'
  // step 11-12 — the dart and the pocket
  | 'dartWaist' | 'dartTip' | 'dartPocket' | 'pocketPitch' | 'pocketOpenPitch';

/**
 * The auxiliary measures the chart on p. 80 derives — Müller's counterpart to
 * the English drafts' `Derived`, and *"each pattern has its own measurement
 * calculations, which have been set up to match the design"* (p. 7).
 *
 * Six of the ten come off the chest girth alone; the body height places the
 * waistline, the hip line and the hem; the waist girth sets the abdomen width
 * and nothing else; and the hip girth is used once, for the step-8 check.
 */
export interface MullerJacketDerived {
  /** Nw = 1/10 of ½ Cg + 3 cm. The back neck width, and the front's. */
  readonly neckWidth: number;
  /** Sd = ⅛ Cg + 12 to 12.5 cm. Nape to the chest line. */
  readonly scyeDepth: number;
  /** Bwl = ¼ Bh. Nape to the waistline. */
  readonly backWaistLength: number;
  /** Hd = ⅛ Bh, **from the waist** — not from the nape. */
  readonly hipDepth: number;
  /** Lg = ½ Bh − 11 to 13 cm. Nape to the hem, on the baseline. */
  readonly length: number;
  /** Ad = Sd + 2 to 2.5 cm. Measured **up** the front pitch line, so it lands above the shoulder line. */
  readonly armholeDepth: number;
  /** Bw = 2/10 Cg + 0.5 to 1 (up to 100 Cg), else 1/10 Cg + 10.5 to 11. */
  readonly backWidth: number;
  /** Sw = ⅛ Cg + 2.5 to 3.5. The armhole's own width — the separations are NOT in it. */
  readonly scyeWidth: number;
  /** Cw = 2/10 Cg + 1 to 1.5. */
  readonly chestWidth: number;
  /** Abw = ¼ Wg − 0.5 to 1, floored at the chest width by the chart's own footnote. */
  readonly abdomenWidth: number;
  /** Bw + Sw + Cw — the chart's "Total width" row, 57.8 at size 50. */
  readonly totalWidth: number;
  /** Total width less ½ Cg: the chart's "ease at 1/2 chest", 7.8 at size 50. */
  readonly chestEase: number;
}

export type DraftCtx = GenericDraftCtx<MullerJacketPointId, MullerJacketMeasures, MullerJacketDerived>;
export type PointDef = GenericPointDef<MullerJacketPointId, MullerJacketMeasures, MullerJacketDerived>;
export type MullerJacketPoints = GenericDraftPoints<MullerJacketPointId>;

/** The book's own worked example: the size-50 measurement chart, p. 80. */
export const MULLER_JACKET_EXAMPLE_MEASURES: MullerJacketMeasures = {
  bodyHeight: 177,
  chest: 100,
  waist: 90,
  hip: 102,
  sleeveLength: 64,
};

// ---------------------------------------------------------------------------
// JUDGEMENT CALLS — every range the book leaves open, and how it was closed.
// Each is READ (from the size-50 chart, or from fig. 12 measured in its own
// proven frame) or GUESSED, and says which.
// ---------------------------------------------------------------------------

/**
 * Sd = ⅛ Cg **+ 12 cm to 12.5 cm**. READ as **12.1**: the figures all label
 * `Sd 24.6`, fig. 12 draws the shoulder line to the chest line at 24.60 cm in
 * its own frame, and the chart's own `Ad = Sd + 2 to 2.5 = 26.8` only closes
 * from 24.6. The chart's printed `25.0` is the waistcoat chapter's value — see
 * the file header.
 */
export const SD_ADD = 12.1;

/** Lg = ½ Bh **− 11 cm to 13 cm**. READ as **11.5**: the chart's 77.0 = 88.5 − 11.5, and every figure labels `Lg 77`. */
export const LG_DEDUCTION = 11.5;

/** Ad = Sd **+ 2 cm to 2.5 cm**. READ as **2.2**: the chart's 26.8 = 24.6 + 2.2. */
export const AD_ADD = 2.2;

/**
 * Bw = 2/10 Cg **+ 0.5 cm to 1 cm** up to a 100 cm chest, and 1/10 Cg **+ 10.5
 * cm to 11 cm** above it. READ as **0.8** and **10.8**: the chart's 20.8 =
 * 0.2·100 + 0.8, and 10.8 is the same fraction of the second range, which keeps
 * the two formulas continuous at the 100 cm chest where the book swaps them
 * (both give 20.8 there).
 */
export const BW_EASE = 0.8;
export const BW_LARGE_ADD = 10.8;

/** Sw = ⅛ Cg **+ 2.5 cm to 3.5 cm**. READ as **3.2**: the chart's 15.7 = 12.5 + 3.2. */
export const SW_EASE = 3.2;

/** Cw = 2/10 Cg **+ 1 cm to 1.5 cm**. READ as **1.3**: the chart's 21.3 = 20 + 1.3. */
export const CW_EASE = 1.3;

/** Abw = ¼ Wg **− 0.5 cm to 1 cm**. READ as **0.7**: the chart's 21.8 = 22.5 − 0.7. */
export const ABW_DEDUCTION = 0.7;

/** *"square up 1.5 cm"* at the neck width — the back neck point's rise. Stated flat. */
export const NECK_RISE = 1.5;

/**
 * Where the back neckline arrives at the neck-width point, in degrees above
 * horizontal: **35°**. GUESSED — carried over from `basicWaistcoat.ts`, where
 * it was traced in that chapter's own frame, because this chapter draws the
 * same back neck and says only *"Draw the back neckline as shown in the
 * illustration. Make sure that the neckline curve is not too shallow."*
 *
 * A *point* hangs off it — the 1 cm extension runs along it — which is why it
 * is here and not among the shape figures. Listed for the tailor.
 */
export const NECK_ARRIVAL_DEG = 35;

/** *"Lengthen the neckline 1 cm."* Stated flat. */
export const NECK_EXTENSION = 1.0;

/** *"On the back width line, measure 2 cm from the shoulder line downwards"* — the shoulder slope. Stated flat. */
export const SHOULDER_SLOPE = 2.0;

/**
 * *"Lengthen the guideline for the shoulder seam 2 cm to the left"* — how far
 * the back shoulder point stands **outside** the back width line. Stated flat.
 *
 * Note this is the opposite of the waistcoat chapter's, where the same sentence
 * had to be read as a *trim* (`basicWaistcoat.ts#SHOULDER_TRIM`): here figs. 3,
 * 4 and 12 all draw the shoulder point past the back width line with the `2`
 * arrow pointing outward, and the ease arithmetic never touches it.
 */
export const SHOULDER_EXTENSION = 2.0;

/** *"On the hip line, measure 4 cm from the vertical baseline to the left"* — the centre back's swing. Stated flat. */
export const CB_AT_HIP = 4.0;

/** *"taper the centre back 0.8 cm at the waist"*. Stated flat, and fig. 12 draws the seam at 3.10 where the guideline is 2.36. */
export const CB_TAPER = 0.8;

/** *"On the hip line, measure the back width minus 2.5 cm from the centre back to the left."* Stated flat. */
export const BACK_HIP_DEDUCTION = 2.5;

/** *"Extend the back width 0.3 cm outward on the chest line."* Stated flat — and it is the 0.3 the book's own ease arithmetic adds back in step 12. */
export const BACK_CHEST_OUT = 0.3;

/**
 * *"Taper the sideseam 1.8 cm at the waist"*, and fig. 10 labels it `1.8 each`
 * — the back's side seam and the front piece's take the same amount. Stated
 * flat. Fig. 12 draws the back's at 20.2 where its guideline is 22.04.
 */
export const SIDE_SEAM_INTAKE = 1.8;

/**
 * *"Measure 0.5 cm at the waist and draw another guideline to the 0.3-cm point
 * at the extended back width."* Stated flat, and said again for the front.
 *
 * What it is *for* is worth stating, because it is the one construction in this
 * chapter with no counterpart in the waistcoat: the seam **above** the waist is
 * ruled to a point half a centimetre further in than the seam below it, so the
 * two arrive at the waist from different directions and the drawn seam eases
 * between them. Fig. 12 bears it out — the back's seam sits on the upper
 * guideline from the chest down to 40 cm (21.94/21.92 at 26, 21.46/21.47 at 30,
 * 20.50/20.50 at 38) and then flattens into the 1.8 point at the waist.
 */
export const SIDE_SEAM_UPPER_OFFSET = 0.5;

/**
 * *"Mark a gap between the back and the side panel on the chest line."* No
 * figure in the text; **fig. 6 labels it `gap 8`**, and fig. 12 draws the side
 * panel's back edge at 29.80 against a back width line at 21.81 — 7.99.
 *
 * Paper, not garment. `mullerJacketEase` takes it out.
 */
export const BACK_SIDE_GAP = 8.0;

/**
 * *"Measure the scye width plus 3 cm to the left. This corresponds to a 2-cm
 * separation of the front and side panel and a 1-cm slant of the side panel."*
 *
 * So the 3 cm is spelled out by the book itself: 2 of paper and 1 of slant, and
 * neither is armhole. Both are named separately below because both are used
 * separately in step 11.
 */
export const SW_ADD_AT_CHEST = 3.0;
export const FRONT_SIDE_SEPARATION = 2.0;
export const SIDE_PANEL_SLANT = 1.0;

/**
 * *"Extend the line upwards and rotate it 1 – 1.5 cm to the right depending on
 * the figure and the required front length."* READ as **1.1**, measured at the
 * shoulder line: fig. 12 draws the unrotated middle line crossing N's level at
 * 58.81 and the rotated one at 57.69.
 *
 * **The pivot is the chest line**, which the drawing settles: the rotated line
 * is at 57.92 at 4 cm below the shoulder line, 58.17 at 8, 58.38 at 12 and
 * 58.91 at 20, a straight run whose backward extension passes through `midChest`
 * (59.12 at the chest line) to a millimetre. Rotating about `midWaist` instead
 * misses those four stations by 0.1–0.4 cm.
 *
 * The book's own sentence says the range is a fitting adjustment — *"depending
 * on the figure and the required front length"* — so this is the figure the
 * tailor is most likely to want to move. Listed.
 */
export const SLANT_ROTATION = 1.1;

/** *"On the front pitch line, measure ¼ scye width minus 1 cm (= front armhole notch)"*. Stated flat: FAN, 2.9 at size 50. */
export const FAN_DEDUCTION = 1.0;

/** *"Mark the shoulder slant with 3.5 cm."* Stated flat. */
export const FRONT_SHOULDER_SLANT = 3.5;

/**
 * *"transfer the back shoulder width minus 0.5 cm to 1 cm"* — how much shorter
 * the front shoulder seam is than the back's. READ as **0.75**, the middle of
 * the range; the book gives no rule for moving inside it, and the back being
 * the longer seam is what lets it be eased on over the blade.
 */
export const SHOULDER_TRANSFER = 0.75;

/** *"lower the seamline 0.5 cm at the armhole"* — the front shoulder point's drop off its own guideline. Stated flat. */
export const FRONT_SHOULDER_DROP = 0.5;

/**
 * *"measure ½ hip girth plus 6 cm to 7 cm from this point to the right"* — the
 * hip tape. READ as **6.3**: fig. 8's own label is `1/2 hip girth (Hg) + 6 cm to
 * 7 cm = 57.3`, and ½·102 + 6.3 = 57.3.
 *
 * **Step 12's own 55.8 agrees with the label**, and the half centimetre between
 * them is a construction rather than a discrepancy: the tape is laid off from
 * `hipCw`, the chest width in front of the front pitch line, and the centre front
 * at the hip is squared down from the *abdomen* width, which stands Abw − Cw =
 * 0.5 cm further forward. So the finished half hip is 57.3 − 2 of separation
 * + 0.5 = 55.8, which is what this draft measures. The tape is a check on the
 * pieces between it, not the girth itself.
 */
export const HIP_ALLOWANCE = 6.3;

/** *"Measure 7 cm along the dart middle line … below the waist"*. Stated flat. */
export const POCKET_BELOW_WAIST_AT_DART = 7.0;

/** *"and 6.5 cm along the front pitch line below the waist and mark the pocket entry"*. Stated flat. */
export const POCKET_BELOW_WAIST_AT_PITCH = 6.5;

/** *"Draw the front waist dart with 1.5 cm intake at the pocket entry and 2 cm intake at the waist."* Stated flat, both. */
export const DART_AT_POCKET = 1.5;
export const DART_AT_WAIST = 2.0;

/** *"Mark the dart end point 4 cm below the chest line."* Stated flat. */
export const DART_TIP_BELOW_CHEST = 4.0;

/** *"Calculate the distance between the front middle line and the dart centre line with 1/10 of the abdomen width."* — as fig. 11's `1/10 Abw`. */
export const DART_OVER_ABW = 1 / 10;

/** *"On the chest line, measure 3.5 cm from the front pitch line to the right"* — the front's side seam at the chest. Stated flat. */
export const FRONT_SIDE_AT_CHEST = 3.5;

/** *"Draw a guideline for the front sideseam 2 cm parallel to the front pitch line between the hip line and the pocket entry."* Stated flat. */
export const FRONT_SIDE_AT_HIP = 2.0;

/**
 * *"Measure 0.7 cm from the pocket entry upwards along the front pitch line for
 * the pocket intake."* Stated flat — and it is a **point on the front pitch
 * line**, not a width the whole mouth carries: the next sentence draws the
 * opening from it *"to the right dart leg"*, so the mouth is a wedge that closes
 * at the dart. `jacketPieces.ts#pocketAndDart` has the correction and
 * `docs/mistakes.md` §39 has what it cost.
 */
export const POCKET_INTAKE = 0.7;

/**
 * How far the **pocket entry runs on past the front pitch line** before the mouth
 * ends: **0.85 cm**, and only fig. 12 says so.
 *
 * Step 11 puts a point 6.5 cm down the front pitch line and calls it the pocket
 * entry, and then *"Measure the pocket entry and lengthen the upper line to the
 * right"* presumes the entry already has a length — so something stops it, and the
 * running text never says what. It is not the 2-cm guideline: the entry line meets
 * that 2 cm further out again, which would put the opening's corner at 44.9 and
 * leave no side seam worth the name.
 *
 * So it is taken off the drawing, which is what settled this chapter's armhole too.
 * The two mouth corners, in fig. 12's native 200 ppi raster (chest row 380, waist
 * 640, hip 934, baseline col 949, 13.232 px per body-cm):
 *
 *     opening's outer corner   46.17, −49.92      entry's outer end   47.47, −50.82
 *
 * and in the committed 150 dpi frame, 46.02/−49.88 and 47.53/−50.85. Stopping the
 * entry at the pitch line puts them at 46.91/−49.96 and 48.41/−50.75, so the
 * drawing runs the mouth 0.74 and 0.94 further out in the one raster and 0.89 and
 * 0.88 in the other. **0.85 taken**, the mean of the four.
 *
 * Two things it does not disturb, and one it settles:
 *
 * - the mouth stays the **same length top and bottom** — the opening is still the
 *   entry's own length transferred, which is the rule the tailor caught this draft
 *   dropping. The drawn corners stand 1.30 and 1.51 apart in x against the dart's
 *   1.50, so the drawing keeps the mouth equal to within what the ink can say.
 * - the front's back edge and the side panel's front edge are sewn to each other,
 *   and they close from 0.07 to 0.02.
 * - it is what leaves room for the seam above the pocket to be **drawn** rather
 *   than ruled. See `FRONT_WAIST_SUPPRESSION`.
 *
 * A traced figure, so it is listed for the tailor.
 */
export const POCKET_MOUTH_BEYOND_PITCH = 0.85;

/**
 * How far the **front piece's hem hangs below the hemline**: 0.7, and **fig. 12
 * labels it twice**.
 *
 * Two dashed leaders spring from the hemline at the bottom of the front piece and
 * point **downwards**, one labelled `0.7 pocket opening` and the other `0.7`.
 * Measured at 400 dpi in that figure's proven frame their tails sit on the
 * hemline at 63.6 and 50.8 cm across (ink at 77.60 and 77.07 where the hemline
 * computes 77.55 and 77.06), and the piece's outline is drawn 0.69 below the
 * hemline at both — so the arrows dimension the drop and the two stations say it
 * is **parallel** rather than tapered. A figure label, exactly as `gap 8` is; the
 * running text says nothing, which is why it is still listed for the tailor.
 *
 * It is the pocket's own intake given back as length: the mouth takes length out
 * of the front, so a front cut to the bare hemline finishes short, and the label
 * names the pocket opening as the reason. Neither the side panel nor the back is
 * dropped and neither carries a pocket.
 *
 * **It does not give all of it back.** The mouth is a wedge rather than a parallel
 * 0.7 (`jacketPieces.ts#pocketAndDart`), so where the front's own back edge crosses
 * it the opening has already run past the pitch line and stands 0.9 above the entry.
 * The check is the pair of edges **sewn to each other** — the front's back edge and
 * the side panel's front edge: without any drop they are 0.68 cm apart, with the
 * book's 0.7 they are 0.18 apart with the front the shorter, and it would take about
 * 0.88 to bring them together. The book dimensions 0.7 twice, so 0.7 is what is
 * drafted and the 0.18 stands — the tailor's call, asked and answered.
 */
export const FRONT_HEM_DROP = POCKET_INTAKE;

/**
 * *"Mark the same length plus 1-1.5 cm at the centre front."* READ as **1.25**,
 * the middle: the book gives no rule, and fig. 10's `transfer + 1 cm to 1.5 cm`
 * is the range again. Fig. 12's own hemline meets the centre front 1.37 below the
 * transfer, so the drawing sits nearer the top of the range; the 0.12 tilts the
 * whole hemline and the dart with it, and it is listed.
 */
export const CF_BELOW_SIDE_SEAM = 1.25;

// ---------------------------------------------------------------------------
// THE SHAPE FIGURES THIS DRAFT DECIDED — `figures.ts`
//
// The book says *"as shown in the illustration"* for every curve in the chapter
// and states a figure for none of them, so each run below is either pinned by a
// construction, an extremum or a mirror, or it is declared here and gets a
// slider. Nine are declared.
//
// **Six of the nine are the tailor's own**, given as depths at the halfway point
// against the drawn draft, and each says so in its `why`. A tailor's reading of a
// curve is the best evidence this repo has — better than ink measured at ±0.1 cm
// — so they are filed `read`. Where fig. 12 has something to say about the same
// curve it is quoted beside them, and twice it agrees to within a millimetre.
// ---------------------------------------------------------------------------

/**
 * The bearing the back armhole leaves the shoulder point on, in degrees off
 * plumb toward the centre back: **9°**.
 *
 * *"Draw the back armhole in a shallow curve for good freedom of movement"*, and
 * fig. 5's label beside it, *"armhole not too round"*. No figure anywhere.
 *
 * READ off fig. 12 in its own proven frame: from the shoulder point at 23.62 the
 * ink is at 22.91 four and a half centimetres down, which is 9.2° off plumb. The
 * hollow that falls out of it — the run stands about 0.45 cm inside its own
 * chord at the fullest, against a drawn 0.47 at 7 cm and 0.44 at 13 — is the
 * figure to judge it by, and `draft:table` prints it.
 *
 * Declared as the bearing rather than as the hollow because the bearing is what
 * the other end of the run is settled by: the armhole hands over to the side
 * seam at the underarm, where it is plumb.
 *
 * **And the construction very nearly settles it**, which is a finding rather than
 * a coincidence: with the underarm plumb, only 4.8° to 9.5° will draw a single
 * bow at all at 100 cm — below 4.8 the run is shallower than its own chord and has
 * to inflect, above 9.5 it cannot get back. The drawing sits within three-tenths of
 * a degree of the ceiling, so this armhole is about as full as the book's own two
 * end conditions allow. The window follows the chord: from 88 to 128 cm its top is
 * 2.9 to 3.0 times the chord's lean, so the bearing is declared as that multiple.
 */
export const BACK_SCYE_HOLLOW: SeamFigure = {
  key: 'backScyeFullness',
  label: 'Back armhole bearing at the shoulder point, as a multiple of its chord',
  value: 2.83,
  min: 1.6,
  max: 2.95,
  step: 0.05,
  unit: 'x',
  basis: 'read',
  why: 'Measured off fig. 12: 22.91 at 7 cm below the shoulder line from a shoulder point at 23.62, 9.2° off plumb, where the shoulder-to-underarm chord leans 3.18° at the book\'s 100 cm chest: 2.83 times it. Stated as that multiple, the armhole keeps its shape at every size, as a graded pattern does; as a fixed 9° it could not be drawn from 108 cm. The window is the whole of what will build at any size, about 1.6 to 2.95 times the chord, and the drawing sits near the top of it.',
};

/**
 * How far the **side panel's armhole dips below the chest line** at its lowest:
 * **0.22 cm**, and how far behind the piece's front corner that lowest point sits:
 * **3.4 cm**.
 *
 * **The tailor traced this curve** (`docs/sources/muller/jacket/clicked-the-seam.json`),
 * and fig. 12's own ink, read in the figure's *native* raster rather than in a
 * re-render, says the same thing to within a millimetre:
 *
 * | x | tailor | fig. 12 |
 * | --- | --- | --- |
 * | 35.8 | −24.30 | −24.31 |
 * | 37.4 | −24.81 | −24.69 |
 * | 39.0 | −24.81 | −24.82 |
 * | 41.0 | −24.70 | −24.71 |
 *
 * Both put the armhole's lowest point **behind the front corner and below the
 * chest line**, not at the corner — though the corner sits *on* the chest line and
 * invites being read as the low point. The run has to be built through the low point
 * for anything else about it to come right: no single clothoid reproduces the traced
 * run better than 0.20 cm where this does 0.04.
 *
 * The dip is small and the two figures trade against each other, so both are
 * sliders. `SIDE_PANEL_SCYE_BEARING` is the third and last thing this curve needs.
 */
export const SIDE_PANEL_SCYE_DIP: SeamFigure = {
  key: 'sidePanelScyeDip',
  label: 'Side panel armhole, dip below the chest line',
  value: 0.22,
  min: 0,
  max: 0.6,
  step: 0.02,
  unit: 'cm',
  basis: 'read',
  why: 'The tailor’s traced run and fig. 12’s native ink both bottom out 0.2 below the chest line.',
};

/** Where that lowest point sits, in centimetres behind the piece's front corner. See `SIDE_PANEL_SCYE_DIP`. */
export const SIDE_PANEL_SCYE_DIP_BACK: SeamFigure = {
  key: 'sidePanelScyeDipBack',
  label: 'Side panel armhole, low point behind the front corner',
  value: 3.4,
  min: 1.5,
  max: 5.5,
  step: 0.1,
  unit: 'cm',
  basis: 'read',
  why: 'Both the traced run and fig. 12 put the flat of the armhole between 3 and 4 cm behind the corner.',
};

/**
 * The bearing the **front armhole** arrives at the chest line on, in degrees
 * **below level**: **3°**.
 *
 * The one end of that run nothing constructs. Drawing it `flat` — curvature run out
 * at the corner, so that the front's side seam, which leaves the same corner flat,
 * takes over with no curvature step — is a good argument about the *corner* and a
 * bad one about the *curve*: with the run held on the front pitch line down to the
 * notch it has to turn ninety degrees in four and a half centimetres, and running
 * the curvature out at the far end crams all of it into the near one. The comb then
 * reads 2.2 cm of radius just below the notch and 15.1 at the chest line — a kink at
 * the notch, which is what the tailor saw.
 *
 * READ off fig. 4 of p. 102, whose vector gives this stretch as very nearly a
 * circle: the circumradius through successive knots is 3.56, 3.78, 4.11 and 3.55
 * cm. A circle of that radius, tangent to the front pitch line and through the
 * chest-line corner, arrives **3.1° below level**. (The last drawn segment's own
 * chord reads 12.3°, but it spans a centimetre of the sharpest part and the run is
 * still turning through it.)
 *
 * Drafted on that bearing the comb reads 2.5 to 4.7 cm across the whole stretch,
 * which is the drawing's own near-constant curvature. The corner it leaves with the
 * side seam is the one p. 90 asks to be *"lowered and slightly blended at the side
 * panel"*, so it is reported rather than removed — `mullerJacketBreaks`.
 */
export const FRONT_SCYE_BEARING: SeamFigure = {
  key: 'frontScyeBearing',
  label: 'Front armhole bearing at the chest line',
  value: 3,
  // 15.4° is where the stretch stops building at all: past it the run cannot turn
  // enough to reach the corner without an inflection, which is the shape a `flat`
  // quietly buys.
  min: 0,
  max: 15,
  step: 0.5,
  unit: 'deg',
  basis: 'read',
  why: 'Fig. 4’s lower armhole is a circle to within a tenth of a centimetre — circumradii 3.56, 3.78, 4.11, 3.55 — and a circle of that radius tangent to the front pitch line arrives 3.1° below level. Drawn flat instead, the run kinks at the notch: 2.2 cm of radius there against 15.1 at the corner.',
};

/**
 * The bearing the **side panel's armhole** arrives at the underarm on, in degrees
 * off plumb: **35°**.
 *
 * READ off fig. 12: from the corner at the ¼-scye-depth line the ink is at 29.78
 * half a centimetre down and 30.53 a centimetre and a half down, which is 36.9° off
 * plumb between those two and settles near 35. It is the one end of the three
 * armholes that nothing constructs — the corner it makes with the side panel's
 * back edge is a corner the book itself expects (p. 90, *"blended at the side
 * panel"*), so there is no join to derive it from.
 *
 * It goes **with** `SIDE_PANEL_SCYE_DIP` and its `_BACK` rather than instead of
 * them: those two place the bottom of the scye and this one says how it comes into
 * the corner at the top. The tailor's traced run gives 36.9°, 38.9° and 40.2° over
 * its first three clicks and fig. 12's native ink 34° to 36°, so 35 is the middle
 * of what both say.
 */
export const SIDE_PANEL_SCYE_BEARING: SeamFigure = {
  key: 'sidePanelScyeBearing',
  label: 'Side panel armhole bearing at the underarm',
  value: 35,
  min: 15,
  max: 50,
  step: 1,
  unit: 'deg',
  basis: 'read',
  why: 'Measured off fig. 12: 29.78 at half a centimetre below the corner and 30.53 at a centimetre and a half, which is 36.9° between the two; the tailor’s traced run gives 36.9° to 40.2° and fig. 12’s native ink 34° to 36°.',
};

/**
 * How deep the **front neckline** scoops at the halfway point of its chord:
 * **2.7 cm**.
 *
 * The tailor's figure — 1 cm deeper at the halfway point than the 1.77 a `flat` at
 * the shoulder end draws. The other end is a mirror and not a choice: the centre front is a
 * fold, so the neckline can only cross it square.
 *
 * A `flat` at the shoulder end would spend that freedom on making the neckline run
 * straight into the shoulder seam. That straightness is not the book's; the depth is
 * the tailor's.
 */
export const FRONT_NECK_DEPTH: SeamFigure = {
  key: 'frontNeckDepth',
  label: 'Front neckline depth at the halfway point',
  value: 2.7,
  min: 1.5,
  max: 3.6,
  step: 0.05,
  unit: 'cm',
  basis: 'read',
  why: 'The tailor’s: 1 cm deeper at the halfway point than the 1.77 a `flat` at the shoulder end draws.',
};

/**
 * How deep the **back neckline** scoops at the halfway point of its chord:
 * **1.0 cm**.
 *
 * The tailor's figure. The other end is a mirror: the centre back is a seam the
 * back meets its own reflection along, so the neckline leaves N level.
 *
 * **The depth decides the curve, not a bearing at the neck point.**
 * `NECK_ARRIVAL_DEG` still places `backNeckPoint` — the 1 cm extension runs along
 * it — but nothing else, so the neckline and the shoulder seam meet at an angle.
 * The book asks for exactly that: p. 90's second check is *"Shoulder at the
 * neckline: Blend the back neckline for a better seam transition"*, and
 * `mullerJacketNeckBreak` reports it, at 24.8°.
 */
export const BACK_NECK_DEPTH: SeamFigure = {
  key: 'backNeckDepth',
  label: 'Back neckline depth at the halfway point',
  value: 1.0,
  min: 0.4,
  max: 1.6,
  step: 0.05,
  unit: 'cm',
  basis: 'read',
  why: 'The tailor’s: 0.3 cm deeper at the halfway point than the 0.71 the neckline draws arriving on `NECK_ARRIVAL_DEG`’s bearing.',
};

/**
 * How far the **front's side seam** stands in front of its own chord, in
 * centimetres: **0.92**.
 *
 * The front panel's waist suppression, which the tailor asks for: without it the
 * seam runs dead straight from the 3.5 point at the chest to the pocket. **Step 12's
 * half waist and fig. 12 are what say how much.** The seam crosses the waistline
 * here at 46.61, where its chord to the mouth's outer corner crosses at 45.89, and
 * step 12's half waist comes to 50.43 on it against the printed 50.5 — the residual
 * the wedge-shaped pocket mouth leaves, which the tailor has settled stays
 * (`jacketPieces.ts`, THE 0.7 IS A TAPER).
 *
 * How much room there is depends entirely on where the seam ENDS, and that is the
 * pocket opening's outer corner (`POCKET_MOUTH_BEYOND_PITCH`, traced). Stop the
 * entry at the front pitch line and the corner comes 0.85 cm too far forward, and
 * the chord alone crosses the waist nearly where the half waist wants the seam — a
 * seam ruled straight in all but name. The two questions are not independent.
 *
 * **Fig. 12 draws a seam this full.** Traced in the figure's native raster the ink
 * stands 0.97, 1.17 and 1.07 cm in front of its own chord at 34, 38 and 42 cm
 * down; in the committed frame it crosses the waistline at 46.62 against the 46.61
 * this draws. The drawn bow peaks a little higher up than this one — the ink is
 * 0.1 to 0.2 outside it between the waist and the pocket — which is what the
 * slider is for. So the
 * drawing and the equal mouth close together, and the book's own half waist misses
 * by 0.07.
 */
export const FRONT_WAIST_SUPPRESSION: SeamFigure = {
  key: 'frontWaistSuppression',
  label: 'Front side seam, depth in front of its chord',
  value: 0.92,
  min: 0,
  max: 1.6,
  step: 0.05,
  unit: 'cm',
  basis: 'read',
  why: 'The tailor asks for the curve. Fig. 12 draws it 0.97 to 1.17 in front of its chord; step 12’s half waist comes to 50.43 on it against the printed 50.5, once the seam’s lower end is fixed by the traced pocket mouth.',
};

/**
 * The bearing the **side panel's back edge** leaves the underarm on, in degrees
 * off plumb toward the front: **2°**.
 *
 * The tailor: the seam should **bow outwards** through the chest rather than being
 * hollow the whole way down. Its chord leans 5.98°; leaving the underarm at 8.03°
 * — the ruled guideline's own bearing — puts the run inside its chord from end to
 * end, cutting into the panel where the blade needs
 * width. At 2° it stands 0.14 cm outside the chord at the chest and still takes
 * the waist in below, arriving plumb.
 *
 * **The guideline does not rule this end**, which is the difference from the back's
 * own side seam. There the book says *"extend the sideseam over the 0.3-cm point
 * to the ¼-scye-depth line"* and the seam is on the guideline by instruction; here
 * it says *"end the sideseam between the two guidelines at the ¼-scye depth"*, so
 * the corner is on neither and nothing states the direction out of it.
 *
 * Fig. 12 agrees: measured against the chord it draws −0.06, −0.13, +0.02, +0.18,
 * +0.32 and +0.33 at 22, 26, 30, 34, 38 and 42 cm down, which 2° reproduces to an
 * rms of 0.07 where the 8.03 gives 0.29 and never leaves the hollow side.
 */
export const SIDE_PANEL_BACK_BEARING: SeamFigure = {
  key: 'sidePanelBackBearing',
  label: 'Side panel back edge bearing at the underarm',
  value: 2,
  min: -4,
  max: 9,
  step: 0.25,
  unit: 'deg',
  basis: 'read',
  why: 'The tailor: bowing outwards through the chest, not hollow throughout. Fig. 12’s six stations fit 2° to an rms of 0.07 cm.',
};

// ---------------------------------------------------------------------------

export function deriveMullerJacket(m: MullerJacketMeasures): MullerJacketDerived {
  const scyeDepth = m.chest / 8 + SD_ADD;
  const backWidth =
    m.chest <= 100 ? (2 * m.chest) / 10 + BW_EASE : m.chest / 10 + BW_LARGE_ADD;
  const scyeWidth = m.chest / 8 + SW_EASE;
  const chestWidth = (2 * m.chest) / 10 + CW_EASE;
  const totalWidth = backWidth + scyeWidth + chestWidth;
  return {
    neckWidth: m.chest / 2 / 10 + 3,
    scyeDepth,
    backWaistLength: m.bodyHeight / 4,
    hipDepth: m.bodyHeight / 8,
    length: m.bodyHeight / 2 - LG_DEDUCTION,
    armholeDepth: scyeDepth + AD_ADD,
    backWidth,
    scyeWidth,
    chestWidth,
    // "Do not take the abdomen width into account if the abdomen width is smaller
    // than the chest width. In this case, use the same amount as for the chest
    // width (Abw = Cw)." — the chart's own footnote, p. 80.
    abdomenWidth: Math.max(m.waist / 4 - ABW_DEDUCTION, chestWidth),
    totalWidth,
    chestEase: totalWidth - m.chest / 2,
  };
}

/** A unit vector `d` from `p`. The book squares out from slanted lines a lot. */
function offset(p: Point, dir: Point, d: number): Point {
  return along(p, at(p.x + dir.x, p.y + dir.y), d);
}

/** Straight down the rotated middle line, which is the front's own vertical above the chest. */
function downTheSlant(c: DraftCtx): Point {
  const a = c.p('slantShoulder');
  const b = c.p('midChest');
  return along(at(0, 0), at(b.x - a.x, b.y - a.y), 1);
}

// ---------------------------------------------------------------------------
// THE DRAFT
// ---------------------------------------------------------------------------

export const MULLER_JACKET_POINTS: readonly PointDef[] = [
  // -- fig. 1: the frame ------------------------------------------------------
  {
    id: 'N',
    part: 'back',
    book: 'Mark point N which is used as a starting point for measuring the lengths. This point corresponds to the nape of the neck.',
    reading:
      'The origin, at the top of the vertical baseline, and **the nape** — stated outright, which matters because the centre back seam is drafted net from it. Every length below is measured down from here.',
    resolve: () => at(0, 0),
  },
  {
    id: 'chestCB',
    part: 'back',
    book: 'From the starting point N, measure the scye depth, the back waist length and the length downward on the vertical line. … Square out to the left from all points and draw the shoulder line, the chest line, the waistline and the hem line.',
    reading:
      'The **chest line** on the baseline: Sd below N. A point on the *baseline*, not on the centre back seam — the seam has not been drawn yet and crosses the chest line about 0.9 cm in front of here.',
    resolve: (c) => down(c.p('N'), c.d.scyeDepth),
  },
  {
    id: 'waistCB',
    part: 'back',
    book: 'From the starting point N, measure the scye depth, the back waist length and the length downward on the vertical line.',
    reading: 'The **waistline** on the baseline: Bwl = ¼ body height below N. The chart prints 46.0 against its own formula; ¼·177 is 44.3, which is what every figure labels — see the file header.',
    resolve: (c) => down(c.p('N'), c.d.backWaistLength),
  },
  {
    id: 'hipCB',
    part: 'back',
    book: 'Measure the hip depth downward from the waistline.',
    reading: 'The **hip line** on the baseline. Hd = ⅛ body height, and the sentence is explicit that it is measured from the waistline and not from N.',
    resolve: (c) => down(c.p('waistCB'), c.d.hipDepth),
  },
  {
    id: 'lengthCB',
    part: 'back',
    book: 'From the starting point N, measure the scye depth, the back waist length and the length downward on the vertical line.',
    reading: 'The **hem line** on the baseline: Lg = ½ body height − 11.5 below N. The hem itself is not level — step 3 squares it to the tapered centre back — so this is the depth and not the corner.',
    resolve: (c) => down(c.p('N'), c.d.length),
  },
  {
    id: 'halfSd',
    part: 'back',
    book: 'Divide the scye depth and mark the halfway point.',
    reading:
      'Half the scye depth down the baseline. Its only job is to be the top of the centre back seam\'s swing — above it the seam is the baseline, below it the seam leans toward the front.',
    resolve: (c) => down(c.p('N'), c.d.scyeDepth / 2),
  },
  {
    id: 'neckShoulder',
    part: 'back',
    book: 'Measure the neck width from the starting point N to the left and square up 1.5 cm.',
    reading: 'The back neck width stepped off along the shoulder line and raised 1.5 cm. The back neckline runs from N to here.',
    resolve: (c) => up(right(c.p('N'), c.d.neckWidth), NECK_RISE),
  },

  // -- fig. 2: the centre back, the neck, the back width ----------------------
  {
    id: 'cbHipGuide',
    part: 'back',
    book: 'On the hip line, measure 4 cm from the vertical baseline to the left and draw a guideline to the halfway point between the starting point N and the scye depth.',
    reading:
      'The centre back at the hip line, 4 cm in front of the baseline, and the far end of the guideline the whole seam is built on. Fig. 12 draws the seam through it: 3.99 computed against 3.91 measured a centimetre above the line.',
    resolve: (c) => right(c.p('hipCB'), CB_AT_HIP),
  },
  {
    id: 'cbWaist',
    part: 'back',
    book: 'Draw the centre back over this line to the hem and taper the centre back 0.8 cm at the waist.',
    reading:
      'The centre back seam at the waistline: where the guideline crosses it, taken 0.8 cm further **toward the front** — which is what taking 0.8 out of the back means. Guideline 2.36, seam 3.16; fig. 12 draws 3.10.',
    resolve: (c) => right(onLineAtY(c.p('halfSd'), c.p('cbHipGuide'), c.p('waistCB').y), CB_TAPER),
  },
  {
    id: 'cbChest',
    part: 'back',
    book: 'draw a guideline to the halfway point between the starting point N and the scye depth … On the chest line, measure the scye width from the centre back to the left',
    reading:
      'Where the guideline crosses the chest line — **and this is the point the back width is measured from**, not the baseline. Taken on the straight guideline rather than on the drawn seam, which is 0.11 cm outside it here, for the reason the waistcoat gives: it keeps the point table free of a curve.',
    resolve: (c) => onLineAtY(c.p('halfSd'), c.p('cbHipGuide'), c.p('chestCB').y),
  },
  {
    id: 'cbHem',
    part: 'back',
    book: 'Draw the centre back over this line to the hem … Draw the back hemline perpendicular to the tapered centre back.',
    reading:
      'The bottom of the centre back seam, at the hem depth. Below the waist the seam is the **straight run from the taper point through the 4-cm hip point**, continued — fig. 12 draws it at 4.14 at 70 cm and 4.25 at 74 where this line gives 4.11 and 4.29, and the guideline itself would give 4.87 and 5.16. The taper does not fade back onto the guideline.',
    resolve: (c) => onLineAtY(c.p('cbWaist'), c.p('cbHipGuide'), c.p('lengthCB').y),
  },
  {
    id: 'bwTop',
    part: 'back',
    book: 'On the chest line, measure the scye width from the centre back to the left and square up to the shoulder line (=back width line).',
    reading:
      'The back width line where it meets the shoulder line. **The back width, not the scye width** — the figure this sentence describes labels the very line `back width (Bw) 20.8`, and the scye width is 15.7. Measured from the centre back at the chest line: 21.71 computed against 21.81 drawn.',
    resolve: (c) => at(c.p('cbChest').x + c.d.backWidth, c.p('N').y),
  },
  {
    id: 'bwChest',
    part: 'back',
    book: 'square up to the shoulder line (=back width line)',
    reading: 'The foot of the back width line, on the chest line.',
    resolve: (c) => at(c.p('bwTop').x, c.p('chestCB').y),
  },

  // -- fig. 3: the shoulder guideline, the neck extension, the hip guideline --
  {
    id: 'shoulderSlope',
    part: 'back',
    book: 'On the back width line, measure 2 cm from the shoulder line downwards and draw a guideline for the shoulder seam to the back neckline.',
    reading:
      'Where the **shoulder guideline** crosses the back width line, 2 cm below the shoulder line. A guideline, not the seam: the seam runs 2 cm past it (`backShoulder`).',
    resolve: (c) => down(c.p('bwTop'), SHOULDER_SLOPE),
  },
  {
    id: 'backNeckPoint',
    part: 'back',
    book: 'Lengthen the neckline 1 cm.',
    reading:
      'The neck end of the finished back shoulder seam: 1 cm past the neck-width point along **the neckline\'s own direction there** (`NECK_ARRIVAL_DEG`, 35°, carried over from the waistcoat chapter, which draws the same neck). GUESSED and listed.',
    resolve: (c) => {
      const rad = (NECK_ARRIVAL_DEG * Math.PI) / 180;
      return offset(c.p('neckShoulder'), at(Math.cos(rad), Math.sin(rad)), NECK_EXTENSION);
    },
  },
  {
    id: 'backHipSide',
    part: 'back',
    book: 'On the hip line, measure the back width minus 2.5 cm from the centre back to the left and draw a guideline to the intersection of the chest line and the back width line.',
    reading:
      'The back\'s side seam at the hip line, and the far end of the guideline the seam is shaped off. Bw − 2.5 = 18.3 from the centre back at the hip: 22.30, which fig. 12 draws to 0.01.',
    resolve: (c) => right(c.p('cbHipGuide'), c.d.backWidth - BACK_HIP_DEDUCTION),
  },

  // -- fig. 4: the back shoulder, the ¼-scye-depth line, the side seam --------
  {
    id: 'backShoulder',
    part: 'back',
    book: 'Lengthen the guideline for the shoulder seam 2 cm to the left and draw the shoulder seam to the raised neck point.',
    reading:
      'The back shoulder point: 2 cm **past** the back width line along the shoulder guideline. An extension, not the waistcoat chapter\'s trim — figs. 3, 4 and 12 all draw the point outside the back width line.',
    resolve: (c) => along(c.p('backNeckPoint'), c.p('shoulderSlope'), dist(c.p('backNeckPoint'), c.p('shoulderSlope')) + SHOULDER_EXTENSION),
  },
  {
    id: 'quarterSdBack',
    part: 'back',
    book: 'Measure ¼ scye depth upwards along the back width line and square out to the left.',
    reading:
      'The **¼-scye-depth line**, 6.15 above the chest line — the level both side seams stop at, and the level the armhole hands over to them. Marked on the back width line; the squared-out line is what the front uses.',
    resolve: (c) => up(c.p('bwChest'), c.d.scyeDepth / 4),
  },
  {
    id: 'backChestOut',
    part: 'back',
    book: 'Extend the back width 0.3 cm outward on the chest line.',
    reading:
      'The back\'s side seam at the chest line, 0.3 cm outside the back width line. This is the whole of the 0.3 cm step 12 accounts for: *"This difference corresponds to 0.3 cm, which was added to the back pattern at the armhole."*',
    resolve: (c) => right(c.p('bwChest'), BACK_CHEST_OUT),
  },
  {
    id: 'backSideWaistGuide',
    part: 'back',
    book: 'draw a guideline to the intersection of the chest line and the back width line. … Taper the sideseam 1.8 cm at the waist',
    reading: 'Where the chest-to-hip guideline crosses the waistline: 22.04, which fig. 12 draws to 0.00. A station, not an edge.',
    resolve: (c) => onLineAtY(c.p('bwChest'), c.p('backHipSide'), c.p('waistCB').y),
  },
  {
    id: 'backSideWaist',
    part: 'back',
    book: 'Taper the sideseam 1.8 cm at the waist and draw guidelines to the hip depth.',
    reading: 'The back\'s side seam at the waistline, 1.8 cm in from the guideline — in toward the centre back, which is what a taper takes out. 20.19 computed, 20.2 drawn.',
    resolve: (c) => left(c.p('backSideWaistGuide'), SIDE_SEAM_INTAKE),
  },
  {
    id: 'backSideUpperWaist',
    part: 'back',
    book: 'Measure 0.5 cm at the waist and draw another guideline to the 0.3-cm point at the extended back width.',
    reading:
      'Half a centimetre further in again — **the point the seam ABOVE the waist is ruled to**, not a point on the finished edge. See `SIDE_SEAM_UPPER_OFFSET`: it is what lets the seam arrive at the waist along one direction and leave along another.',
    resolve: (c) => left(c.p('backSideWaist'), SIDE_SEAM_UPPER_OFFSET),
  },
  {
    id: 'backUnderarm',
    part: 'back',
    book: 'extend the sideseam over the 0.3-cm point to the ¼-scye-depth line',
    reading:
      'The top of the back\'s side seam, on the ¼-scye-depth line: the upper guideline (0.5-point → 0.3-point) carried straight on past the chest line. 22.74 computed, 22.79 drawn.',
    resolve: (c) => onLineAtY(c.p('backSideUpperWaist'), c.p('backChestOut'), c.p('quarterSdBack').y),
  },
  {
    id: 'backHemSide',
    part: 'back',
    book: 'From the hem square up and draw the sideseam to the guideline. … Draw the back hemline perpendicular to the tapered centre back.',
    reading:
      'The back\'s hem corner. *"Square up from the hem"* is square to the **hemline**, which is itself square to the tapered centre back — so below the hip the side seam runs **parallel to the centre back**, and fig. 12 bears that out exactly (slope 0.0375 against the centre back\'s 0.0381 where plumb would be 0). Reached from the hip point along that direction, to the hem line.',
    resolve: (c) => {
      const dir = at(c.p('cbHipGuide').x - c.p('cbWaist').x, c.p('cbHipGuide').y - c.p('cbWaist').y);
      const hemNormal = normalTo(c.p('cbWaist'), c.p('cbHipGuide'), c.p('cbHem'), c.p('backHipSide'));
      return rayMeetsLine(c.p('backHipSide'), dir, c.p('cbHem'), at(c.p('cbHem').x + hemNormal.x, c.p('cbHem').y + hemNormal.y));
    },
  },

  // -- fig. 6: the gap, the front pitch line, the front's frame ---------------
  {
    id: 'sidePanelBackChest',
    part: 'side panel',
    book: 'Mark a gap between the back and the side panel on the chest line.',
    reading:
      'The side panel\'s **back** edge at the chest line, 8 cm in front of the back width line. The 8 is fig. 6\'s own `gap 8` label — the text gives no figure — and it is paper, not garment. Fig. 12 draws 29.80 against a back width line at 21.81.',
    resolve: (c) => right(c.p('bwChest'), BACK_SIDE_GAP),
  },
  {
    id: 'frontPitchChest',
    part: 'front',
    book: 'Measure the scye width plus 3 cm to the left. This corresponds to a 2-cm separation of the front and side panel and a 1-cm slant of the side panel.',
    reading:
      'The **front pitch line** at the chest line, Sw + 3 in front of the side panel\'s back edge. The book spends its own 3 cm for us: 2 of paper separation and 1 of side-panel slant, so the armhole across the two pieces is Sw wide and nothing else. 48.41 computed, 48.47 drawn.',
    resolve: (c) => right(c.p('sidePanelBackChest'), c.d.scyeWidth + SW_ADD_AT_CHEST),
  },
  {
    id: 'frontPitchHip',
    part: 'front',
    book: 'For the front pitch line, square down to the hip line and measure the armhole depth upwards.',
    reading: 'The foot of the front pitch line, squared down to the hip line. Everything the hip check is measured from sits on it.',
    resolve: (c) => at(c.p('frontPitchChest').x, c.p('hipCB').y),
  },
  {
    id: 'frontPitchTop',
    part: 'front',
    book: 'square down to the hip line and measure the armhole depth upwards',
    reading:
      'The **armhole depth point**: Ad = 26.8 up the front pitch line, which is plumb at this stage of the draft. Ad exceeds Sd by 2.2, so it lands 2.2 cm **above** the shoulder line — the front is longer than the back over the shoulder, which is the whole point of the construction that follows.',
    resolve: (c) => up(c.p('frontPitchChest'), c.d.armholeDepth),
  },
  {
    id: 'chestCF',
    part: 'front',
    book: 'On the chest line, measure the chest width from the front pitch line to the left.',
    reading: 'The centre front at the chest line. Cw = 2/10 chest + 1.3. 69.71 computed, 69.79 drawn.',
    resolve: (c) => right(c.p('frontPitchChest'), c.d.chestWidth),
  },
  {
    id: 'waistCF',
    part: 'front',
    book: 'On the waist line, measure the abdomen width to the left and connect both points with a line.',
    reading:
      'The centre front at the waistline. Abw = ¼ waist − 0.7, half a centimetre further forward than the chest point, so the centre front leans out over the belly. 70.21 computed, 70.26 drawn.',
    resolve: (c) => at(c.p('frontPitchChest').x + c.d.abdomenWidth, c.p('waistCB').y),
  },

  // -- fig. 7: the notch, the middle line, the rotation -----------------------
  {
    id: 'frontNotch',
    part: 'front',
    book: 'On the front pitch line, measure ¼ scye width minus 1 cm (= front armhole notch) and ¼ scye depth from the chest line upwards.',
    reading: 'FAN, the **front armhole notch**: ¼ Sw − 1 = 2.925 above the chest line on the front pitch line. It is where the sleeve is matched, and the sleeve chapter measures its own FAN off the same figure.',
    resolve: (c) => up(c.p('frontPitchChest'), c.d.scyeWidth / 4 - FAN_DEDUCTION),
  },
  {
    id: 'quarterSdFront',
    part: 'front',
    book: 'measure ¼ scye width minus 1 cm (= front armhole notch) and ¼ scye depth from the chest line upwards',
    reading: 'The ¼-scye-depth line where it crosses the front pitch line — the same level as `quarterSdBack`, squared across. Both side seams end on it.',
    resolve: (c) => up(c.p('frontPitchChest'), c.d.scyeDepth / 4),
  },
  {
    id: 'midChest',
    part: 'front',
    book: 'Divide the chest width and the abdomen width in half and connect the halfway points with a line.',
    reading: 'Half the chest width — the upper end of the **front middle line**, and (see `SLANT_ROTATION`) the point the extension is rotated about.',
    resolve: (c) => halfway(c.p('frontPitchChest'), c.p('chestCF')),
  },
  {
    id: 'midWaist',
    part: 'front',
    book: 'Divide the chest width and the abdomen width in half and connect the halfway points with a line.',
    reading: 'Half the abdomen width — the lower end of the front middle line, and the point the dart is placed off.',
    resolve: (c) => at(c.p('frontPitchChest').x + c.d.abdomenWidth / 2, c.p('waistCB').y),
  },
  {
    id: 'slantShoulder',
    part: 'front',
    book: 'Extend the line upwards and rotate it 1 – 1.5 cm to the right depending on the figure and the required front length.',
    reading:
      'The rotated middle line where it crosses **N\'s own level** — the middle line extended up from `midChest`, then swung 1.1 cm toward the back. This is the line the whole front hangs off: the neck point is squared onto it, the neck width is stepped down it, and the front pitch line above the chest is drawn parallel to it.',
    resolve: (c) => left(onLineAtY(c.p('midWaist'), c.p('midChest'), c.p('N').y), SLANT_ROTATION),
  },

  // -- fig. 8: the front length, the neck, the centre front, the hip ----------
  {
    id: 'frontNeck',
    part: 'front',
    book: 'For the front length, draw a line from the armhole height perpendicular to the slanted line.',
    reading:
      'The **front neck point**: the foot of the perpendicular dropped from the armhole depth point onto the rotated middle line. It lands about 2.8 cm above the shoulder line, which is the front\'s extra length over the back.',
    resolve: (c) =>
      rayMeetsLine(
        c.p('frontPitchTop'),
        normalTo(c.p('slantShoulder'), c.p('midChest'), c.p('frontPitchTop'), c.p('midChest')),
        c.p('slantShoulder'),
        c.p('midChest'),
      ),
  },
  {
    id: 'upperPitchTop',
    part: 'front',
    book: 'Extend this line over the armhole height to the right and draw a line from the intersection of the front pitch line and the chest line perpendicular to the front length line.',
    reading:
      'The top of the front\'s **upper pitch line** — a second line from `frontPitchChest`, this one square to the front length line rather than plumb, ending where it meets that line. It replaces the plumb front pitch line above the chest, and fig. 12 labels it `Ad`; the shoulder slant is measured down from here. Drawn at 0.06 cm of lean per centimetre of drop, which this reproduces to 0.00.',
    resolve: (c) =>
      rayMeetsLine(
        c.p('frontPitchChest'),
        normalTo(c.p('frontPitchTop'), c.p('frontNeck'), c.p('frontPitchChest'), c.p('frontPitchTop')),
        c.p('frontPitchTop'),
        c.p('frontNeck'),
      ),
  },
  {
    id: 'cfNeckDown',
    part: 'front',
    book: 'Measure the neck width downward along the slanted halfway line and square out to the front.',
    reading: 'Neck width down the rotated middle line from the front neck point. Only a station: the centre front turns out from here.',
    resolve: (c) => offset(c.p('frontNeck'), downTheSlant(c), c.d.neckWidth),
  },
  {
    id: 'cfNeck',
    part: 'front',
    book: 'Measure the neck width plus 2 cm and draw the centre front from this point to the chest width.',
    reading:
      'The top of the **centre front line**, Nw + 2 = 10 out from the middle line, square to it. The front neckline runs from the shoulder\'s neck point to here and the centre front runs on down to the chest width point.',
    resolve: (c) =>
      offset(
        c.p('cfNeckDown'),
        normalTo(c.p('slantShoulder'), c.p('midChest'), c.p('cfNeckDown'), c.p('chestCF')),
        c.d.neckWidth + 2,
      ),
  },
  {
    id: 'hipCw',
    part: 'front',
    book: 'Hip measurement: … Measure the chest width from the front pitch line to the left',
    reading:
      'Where the hip tape starts: the chest width in front of the front pitch line, **on the hip line**. Not the centre front — the centre front is squared down from the abdomen width and stands half a centimetre further out. A construction point for the check and nothing else.',
    resolve: (c) => right(c.p('frontPitchHip'), c.d.chestWidth),
  },

  // -- figs. 9-10: the front piece's side seam (the side panel's BACK edge) ---
  {
    id: 'sidePanelBackHipMark',
    part: 'side panel',
    book: 'Hip measurement: On the hip line, measure the scye width plus 3 cm from the front pitch line to the right.',
    reading:
      'Where the side panel\'s back edge would fall at the hip if nothing were taken out: Sw + 3 behind the front pitch line, squared down from the chest-line construction. The mark the intake is measured against.',
    resolve: (c) => left(c.p('frontPitchHip'), c.d.scyeWidth + SW_ADD_AT_CHEST),
  },
  {
    id: 'sidePanelBackHip',
    part: 'side panel',
    book: 'The resulting intake should not exceed 3 cm. Any surplus has to be removed at the front side seam.',
    reading:
      'The side panel\'s back edge at the hip, after the surplus is taken off. Laying the tape across the drafted pieces — front (`hipCw` to the mark), less the 2 cm separation, plus the back (centre back to its own hip point) — gives 56.30 against a target of ½ Hg + 6.3 less that same separation, 55.30. The 1.00 cm difference is the *intake*, and the book says where it goes: **off the front side seam**, which moves this edge that far toward the front. Fig. 12 draws the move at 1.13 (29.71 marked, 30.84 drawn), and the intake is well inside the book\'s own *"should not exceed 3 cm"*.',
    resolve: (c) => {
      const drafted =
        c.p('hipCw').x - c.p('sidePanelBackHipMark').x - FRONT_SIDE_SEPARATION +
        (c.p('backHipSide').x - c.p('cbHipGuide').x);
      const target = c.m.hip / 2 + HIP_ALLOWANCE - FRONT_SIDE_SEPARATION;
      return right(c.p('sidePanelBackHipMark'), drafted - target);
    },
  },
  {
    id: 'sidePanelBackWaistGuide',
    part: 'side panel',
    book: 'Draw a guideline for the sideseam from the chest line to the marked point at the hip',
    reading: 'Where that guideline crosses the waistline. The mirror of `backSideWaistGuide`, and the same station on the other side of the gap.',
    resolve: (c) => onLineAtY(c.p('sidePanelBackChest'), c.p('sidePanelBackHip'), c.p('waistCB').y),
  },
  {
    id: 'sidePanelBackWaist',
    part: 'side panel',
    book: 'draw the lower part of the sideseam as on the back pattern with 1.8 cm intake at the waist',
    reading:
      'The side panel\'s back edge at the waistline, 1.8 cm in from its guideline — **toward the front here**, because this edge faces the back across the gap and taking the waist in moves it the other way. 31.98 computed, 32.09 drawn.',
    resolve: (c) => right(c.p('sidePanelBackWaistGuide'), SIDE_SEAM_INTAKE),
  },
  {
    id: 'sidePanelBackUpperWaist',
    part: 'side panel',
    book: 'Measure 0.5 cm to the left, draw a guideline upwards and extend it to ¼-scye depth.',
    reading: 'Half a centimetre further again — the point the edge **above** the waist is ruled to, exactly as on the back.',
    resolve: (c) => right(c.p('sidePanelBackWaist'), SIDE_SEAM_UPPER_OFFSET),
  },
  {
    id: 'sidePanelUnderarm',
    part: 'side panel',
    book: 'Square upwards from the intersection with the chest line and draw this line also up to the ¼-scye depth line. … end the sideseam between the two guidelines at the ¼-scye depth.',
    reading:
      'The top of the side panel\'s back edge, and the one place this draft says *halfway* and means it: the two guidelines reach the ¼-scye-depth line 0.88 cm apart — the ruled one at 28.83, the squared-up one at 29.71 — and the seam ends between them. Fig. 12 marks the corner `½`.',
    resolve: (c) => {
      const ruled = onLineAtY(c.p('sidePanelBackUpperWaist'), c.p('sidePanelBackChest'), c.p('quarterSdFront').y);
      const squared = at(c.p('sidePanelBackChest').x, c.p('quarterSdFront').y);
      return halfway(ruled, squared);
    },
  },

  // -- figs. 9-10: the front shoulder ----------------------------------------
  {
    id: 'frontShoulderSlant',
    part: 'front',
    book: 'Mark the shoulder slant with 3.5 cm.',
    reading: 'The armhole end of the **front shoulder guideline**, 3.5 cm down the upper pitch line from its top. The guideline runs from the front neck point to here.',
    resolve: (c) => along(c.p('upperPitchTop'), c.p('frontPitchChest'), FRONT_SHOULDER_SLANT),
  },
  {
    id: 'frontShoulderGuide',
    part: 'front',
    book: 'Draw a guideline from the neck point to the shoulder slant and transfer the back shoulder width minus 0.5 cm to 1 cm.',
    reading:
      'The front shoulder point **on its guideline**: the back shoulder seam\'s own length less 0.75, laid off from the front neck point. The guideline runs past the 3.5 point to get there, which is why the same sentence can say both "minus" and, in the waistcoat chapter, "extend towards the armhole".',
    resolve: (c) =>
      along(
        c.p('frontNeck'),
        c.p('frontShoulderSlant'),
        dist(c.p('backNeckPoint'), c.p('backShoulder')) - SHOULDER_TRANSFER,
      ),
  },
  {
    id: 'frontShoulder',
    part: 'front',
    book: 'Draw the front shoulder seam as shown in the illustration and lower the seamline 0.5 cm at the armhole.',
    reading:
      'The finished front shoulder point, half a centimetre below the guideline\'s. Taken straight down, as *"lower"* says; the book gives no direction and the guideline is nearly level here, so the difference against a perpendicular drop is under a millimetre.',
    resolve: (c) => down(c.p('frontShoulderGuide'), FRONT_SHOULDER_DROP),
  },

  // -- fig. 11: the front and side panel seams -------------------------------
  {
    id: 'pocketPitch',
    part: 'front',
    book: 'Measure 7 cm along the dart middle line and 6.5 cm along the front pitch line below the waist and mark the pocket entry.',
    reading:
      'The pitch-line end of the **pocket entry**, 6.5 cm below the waist on the front pitch line — which is plumb here, so straight down. It is resolved before the seams because the front\'s back edge changes direction at its level.',
    resolve: (c) => down(at(c.p('frontPitchChest').x, c.p('waistCB').y), POCKET_BELOW_WAIST_AT_PITCH),
  },
  {
    id: 'frontSideChest',
    part: 'front',
    book: 'On the chest line, measure 3.5 cm from the front pitch line to the right and draw the guideline to this point.',
    reading: 'The front piece\'s **back edge** at the chest line, 3.5 behind the front pitch line. 44.91 computed, 45.05 drawn.',
    resolve: (c) => left(c.p('frontPitchChest'), FRONT_SIDE_AT_CHEST),
  },
  {
    id: 'frontSidePocket',
    part: 'front',
    book: 'Draw a guideline for the front sideseam 2 cm parallel to the front pitch line between the hip line and the pocket entry.',
    reading:
      'The front piece\'s back edge at the **pocket entry** — the top of the stretch that is 2 cm parallel to the front pitch line. Above here the edge leans out to the 3.5 point at the chest, below it runs plumb to the hem.',
    resolve: (c) => at(c.p('frontPitchChest').x - FRONT_SIDE_AT_HIP, c.p('pocketPitch').y),
  },
  {
    id: 'frontSideHip',
    part: 'front',
    book: '2 cm parallel to the front pitch line between the hip line and the pocket entry',
    reading: 'The same edge at the hip line. 46.41 computed, 46.57 drawn.',
    resolve: (c) => at(c.p('frontSidePocket').x, c.p('hipCB').y),
  },
  {
    id: 'sidePanelFrontChest',
    part: 'side panel',
    book: 'Draw another guideline for the side panel seam 2 cm parallel. Draw the slant of the side panel with 1 cm.',
    reading:
      'The side panel\'s **front** edge at the chest line: the front piece\'s edge offset 2 cm (the paper separation) and then slanted a further 1 cm toward the back. That 1 cm is the book\'s own accounting of `Sw + 3`, and fig. 12 draws the pair 3.1 cm apart at the chest against 2.04 at the hip — which is exactly a 1 cm slant fading out.',
    resolve: (c) => left(c.p('frontSideChest'), FRONT_SIDE_SEPARATION + SIDE_PANEL_SLANT),
  },
  {
    id: 'sidePanelFrontPocket',
    part: 'side panel',
    book: 'Draw another guideline for the side panel seam 2 cm parallel.',
    reading: 'The side panel\'s front edge at the pocket-entry level — 2 cm parallel, with the slant run out. From here down it is parallel to the front\'s edge, and above it takes the slant.',
    resolve: (c) => left(c.p('frontSidePocket'), FRONT_SIDE_SEPARATION),
  },
  {
    id: 'sidePanelFrontHip',
    part: 'side panel',
    book: 'Draw another guideline for the side panel seam 2 cm parallel.',
    reading: 'The side panel\'s front edge at the hip line. 44.41 computed, 44.53 drawn.',
    resolve: (c) => left(c.p('frontSideHip'), FRONT_SIDE_SEPARATION),
  },

  // -- fig. 10: the hems ------------------------------------------------------
  {
    id: 'sidePanelBackHem',
    part: 'side panel',
    book: 'Measure the back sideseam from the waist to the hem and transfer this measurement to the front sideseam.',
    reading:
      'The bottom of the side panel\'s back edge: the back\'s own side seam measured from its waist point to its hem corner, laid off down this edge from its waist point. Equal lengths is what lets the two be sewn.',
    resolve: (c) =>
      along(
        c.p('sidePanelBackWaist'),
        c.p('sidePanelBackHip'),
        dist(c.p('backSideWaist'), c.p('backHipSide')) + dist(c.p('backHipSide'), c.p('backHemSide')),
      ),
  },
  {
    id: 'cfHemline',
    part: 'front',
    book: 'Mark the same length plus 1-1.5 cm at the centre front. Connect both points with a line for the front hemline.',
    reading:
      'The centre-front end of **the hemline** — the same side-seam length plus 1.25, down the plumb centre front from the waist. The front hangs longer than the side seam because the chest carries it forward. Not the piece\'s corner: the hemline is a construction level, and the front\'s own hem hangs `FRONT_HEM_DROP` below it (`cfHem`). The side panel\'s hem *is* this line.',
    resolve: (c) =>
      down(
        c.p('waistCF'),
        dist(c.p('backSideWaist'), c.p('backHipSide')) + dist(c.p('backHipSide'), c.p('backHemSide')) + CF_BELOW_SIDE_SEAM,
      ),
  },
  {
    id: 'sidePanelFrontHem',
    part: 'side panel',
    book: 'Draw the front and side panel seams perpendicular to the hemline as shown in the illustration.',
    reading:
      'The side panel\'s front hem corner: where the perpendicular dropped from `sidePanelFrontHip` meets the hemline. The side panel carries no pocket, so its hem is the hemline itself, unmoved — fig. 12 draws it so, and it is the front alone that hangs below.',
    resolve: (c) =>
      rayMeetsLine(
        c.p('sidePanelFrontHip'),
        normalTo(
          c.p('cfHemline'),
          c.p('sidePanelBackHem'),
          c.p('sidePanelFrontHip'),
          at(c.p('sidePanelFrontHip').x, c.p('cfHemline').y),
        ),
        c.p('cfHemline'),
        c.p('sidePanelBackHem'),
      ),
  },
  {
    id: 'cfHem',
    part: 'front',
    book: '0.7 pocket opening',
    reading:
      'The bottom of the centre front: the hemline\'s own point there, taken `FRONT_HEM_DROP` = 0.7 lower. The `book:` above is fig. 12\'s own label — one of two dashed arrows springing from the hemline and pointing **down** at the bottom of the front piece, the other reading just `0.7`. The pocket takes that much length out of the front and the front is drafted longer by it. Fig. 12 outlines the front at 78.5 below the shoulder line where its hemline is at 77.8.',
    resolve: (c) => down(c.p('cfHemline'), FRONT_HEM_DROP),
  },
  {
    id: 'frontSideHem',
    part: 'front',
    book: 'Connect both points with a line for the front hemline. Make sure that the hemline is perpendicular to the sideseam. … Draw the front and side panel seams perpendicular to the hemline as shown in the illustration.',
    reading:
      'The front piece\'s hem corner. At step 10 the front and the side panel are still one piece, so *"connect both points"* joins `cfHemline` to `sidePanelBackHem` and that single straight line is the hem of everything in front of the back; step 12 cuts both new seams **square to it**. So this is where the perpendicular from `frontSideHip` meets that line **carried down by `FRONT_HEM_DROP`**, the front\'s own hem being the parallel 0.7 below. Fig. 12 draws the pair of parallels plainly and the front\'s two other hem-side corners land inside a millimetre of the ink.',
    resolve: (c) => {
      const dir = at(
        c.p('sidePanelBackHem').x - c.p('cfHemline').x,
        c.p('sidePanelBackHem').y - c.p('cfHemline').y,
      );
      const other = at(c.p('cfHem').x + dir.x, c.p('cfHem').y + dir.y);
      return rayMeetsLine(
        c.p('frontSideHip'),
        normalTo(c.p('cfHem'), other, c.p('frontSideHip'), at(c.p('frontSideHip').x, c.p('cfHem').y)),
        c.p('cfHem'),
        other,
      );
    },
  },

  // -- figs. 11-12: the dart and the pocket ----------------------------------
  {
    id: 'dartWaist',
    part: 'front',
    book: 'Mark the dart middle line: Measure 1/10 of the abdomen width from the ½-abdomen-width point to the right.',
    reading: 'The dart\'s centre on the waistline, 1/10 abdomen width = 2.18 behind the front middle line.',
    resolve: (c) => left(c.p('midWaist'), c.d.abdomenWidth * DART_OVER_ABW),
  },
  {
    id: 'dartTip',
    part: 'front',
    book: 'Draw the dart middle line from the 1/10-abdomen-width point perpendicular to the front hemline and extend it upwards. … Mark the dart end point 4 cm below the chest line.',
    reading:
      'The dart\'s top, on its own centre line — which is square to the **front hemline** and extended up, not plumb, so the tip stands a few millimetres behind the waist point. Four centimetres below the chest line.',
    resolve: (c) =>
      rayMeetsLine(
        c.p('dartWaist'),
        normalTo(c.p('cfHem'), c.p('frontSideHem'), c.p('dartWaist'), c.p('N')),
        at(0, c.p('chestCB').y - DART_TIP_BELOW_CHEST),
        at(1, c.p('chestCB').y - DART_TIP_BELOW_CHEST),
      ),
  },
  {
    id: 'dartPocket',
    part: 'front',
    book: 'Measure 7 cm along the dart middle line and 6.5 cm along the front pitch line below the waist and mark the pocket entry.',
    reading: 'The dart end of the pocket entry, 7 cm down the dart\'s centre line from the waist. The dart closes here rather than running on to the hem — the pocket mouth takes it up.',
    resolve: (c) => along(c.p('dartWaist'), c.p('dartTip'), -POCKET_BELOW_WAIST_AT_DART),
  },
  {
    id: 'pocketOpenPitch',
    part: 'front',
    book: 'Measure 0.7 cm from the pocket entry upwards along the front pitch line for the pocket intake. Draw the pocket opening from this point to the right dart leg.',
    reading:
      'The pitch-line end of the **pocket opening**, 0.7 above the pocket entry — and the only place the mouth is 0.7 wide. The opening is *"drawn from this point to the right dart leg"*, so it **converges on the entry** and closes at the dart, where both dart legs stand on the entry line 1.5 apart; run on the other way it is 0.9 above the entry at the mouth\'s outer end. Drawn so on figs. 1 and 4 of pp. 101-102; raising the whole line 0.7 instead leaves a tongue of cloth hanging under the dart, which the tailor caught on the drawn piece — `docs/mistakes.md` §39.',
    resolve: (c) => up(c.p('pocketPitch'), POCKET_INTAKE),
  },
];

export function draftMullerJacket(
  m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES,
): { points: MullerJacketPoints; d: MullerJacketDerived } {
  const problems = validateMullerJacket(m);
  if (problems.length > 0) {
    throw new Error(`draftMullerJacket: ${problems.join('; ')}`);
  }
  const d = deriveMullerJacket(m);
  return { points: resolvePoints(MULLER_JACKET_POINTS, m, d, 'draftMullerJacket'), d };
}

export { validateMullerJacket, type MullerJacketMeasures };
