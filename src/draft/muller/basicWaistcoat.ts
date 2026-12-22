/**
 * The Basic Waistcoat Block for Normal Sizes — Müller (Fundamentals Menswear),
 * pp. 62–67 — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as printed, `reading:` in plain
 * English, `resolve:` in code. Correct a `reading` and its `resolve` together,
 * never one alone. `npm run draft:table:muller-waistcoat` prints them beside the
 * coordinates they produce, which is the form to check against the figures on
 * pp. 63–66.
 *
 * Same shape as `muller/onePleatTrousers.ts`, and the same two departures from
 * the English drafts: **the book is metric and the draft is net** (every figure
 * below is in centimeters, no seam allowance is drawn in), and **Müller names
 * lines, not points** — the instructions are narrative, so the ids here are
 * descriptive names rather than the book's own numerals.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here, in **cm**. The origin is the
 * book's own starting point **N** — the neck point at the top of the vertical
 * baseline, *"this point corresponds to the nape of the neck"* — so the draft
 * builds downward and every y below the shoulder line is negative, exactly as in
 * the two English waistcoats.
 *
 * The book drafts *"from the back to the front … from right to left"*. Here **x
 * increases toward the front**, so the page is mirrored left-for-right against
 * the printed figures and nothing else moves. Heights, for orientation (size 50):
 *
 *     shoulder line . . . . . .   0.0
 *     half scye depth . . . . . −12.5
 *     chest line  . . . Sd  . . −25.0
 *     waistline . . . . Bwl . . −46.0
 *     back hem  . . . . . . . . −56.0   (Lg 56 on the plate)
 *     front hem guideline . . . −63.9
 *
 * ---------------------------------------------------------------------------
 * THE 4 CM GAP IS PART OF THE DRAFT, NOT A DRAWING CONVENIENCE
 * ---------------------------------------------------------------------------
 * *"measure the scye width plus 4 cm for the separation of the front and back
 * pattern"*, and again *"This amount corresponds to the separation of the front
 * and back pattern"*. So the front is laid out **4 cm further from the centre
 * back than it will be cut**, and the two side seams that get sewn to each other
 * sit 4 cm apart on the paper at the chest line. That is carried here as drawn —
 * it is the book's frame and it is what makes the point table checkable against
 * the plate — and the side-seam join is what closes it (`waistcoatJoins.ts`).
 *
 * The consequence to keep in mind when reading a coordinate: **a span that
 * crosses the gap is 4 cm longer than the garment**. The chest and waist
 * arithmetic in `waistcoatPieces.ts` takes the gap out explicitly and says so.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE DRAWINGS ARE EVIDENCE FOR HERE
 * ---------------------------------------------------------------------------
 * Every figure on pp. 63–66 is an embedded ~200 dpi raster (`pdfimages -list`),
 * and **this chapter does not keep the book's 1:6 promise**: fig. 7 (p. 65)
 * calibrates at 25.94 px per body-cm at 400 dpi against a nominal 26.25 (−1.2 %)
 * and fig. 8 (p. 66) at 26.76 (+2.0 %). Both are internally exact — fig. 7's
 * three stated vertical spans (Sd 25, Bwl−Sd 21, Bwl 46) agree to 0.1 % — so
 * every drawn figure quoted below was measured **inside its own proven frame**,
 * per the two-pleat chapter's rule. `docs/sources/muller/waistcoat/README.md`
 * has the calibration and every measurement.
 *
 * ---------------------------------------------------------------------------
 * THREE PLACES THE TEXT AND THE DRAWING DISAGREE
 * ---------------------------------------------------------------------------
 * All three are recorded at the constant that carries them, all three are
 * carried **per the drawing**, and all three are listed for the tailor:
 *
 * - **the shoulder is trimmed, not extended** (`SHOULDER_TRIM`) — and the
 *   stocky-figure chapter's text says "trim" in as many words;
 * - **the front side seam stands 2.5 cm off the front pitch line at the waist,
 *   not 2** (`FRONT_SIDE_AT_WAIST`) — the figure's own label says 2.5, and both
 *   side seams are drawn where 2.5 puts them and 0.6 cm from where 2 does. (The
 *   ease arithmetic cannot tell them apart, and that is worth knowing: see the
 *   constant.)
 * - **the buttons are 5.5 cm apart, not 6** (`BUTTON_SPACING`) — again the
 *   figure's own label, and the drawn buttonholes, against the body text.
 */

import { BREAST_WELT_HEIGHT } from '../pockets';
import { CM_PER_IN } from '../../units';
import {
  validateMullerWaistcoat,
  waistcoatDepths,
  type MullerWaistcoatMeasures,
} from '../mullerMeasures';
import { along, at, dist, down, halfway, left, normalTo, onLineAtY, rayMeetsLine, right, up } from '../bookGeometry';
import { edgeLength } from '../../geom/arclen';
import { sub } from '../../geom/vec';
import { buildRun, type Stretch } from '../seams';
import { resolvePoints } from '../engine';
import type {
  DraftCtx as GenericDraftCtx,
  DraftPoints as GenericDraftPoints,
  PointDef as GenericPointDef,
} from '../engine';
import type { Point } from '../../geom/types';

export type MullerWaistcoatPointId =
  // the back
  | 'N' | 'halfSd' | 'chestCB' | 'waistCB'
  | 'cbWaist' | 'cbHem' | 'cbChest'
  | 'nape'
  | 'neckShoulder' | 'neckExtended' | 'backNeckPoint'
  | 'bwTop' | 'bwChest' | 'shoulderSlope' | 'shoulderTrim' | 'backShoulder'
  | 'backScyeHollow'
  | 'backSideChest' | 'backUnderarm' | 'backSideWaist' | 'backSideHemFoot' | 'backSideHem'
  | 'backDartWaist' | 'backDartTip' | 'backDartHem'
  | 'waistTapeEnd'
  // the front
  | 'frontPitchTop' | 'frontPitchChest'
  | 'chestCF' | 'waistCF' | 'midChest' | 'midWaist'
  | 'frontNeck' | 'frontNeckRaised'
  | 'frontShoulderGuide' | 'frontShoulder'
  | 'frontScyeHollow'
  | 'frontSideChest' | 'frontUnderarm' | 'frontSideWaist' | 'frontSideHemFoot' | 'frontSideHem'
  | 'cfNeckDown' | 'cfNeck'
  | 'cfHem' | 'frontPoint'
  | 'frontDartWaist' | 'frontDartTip' | 'frontDartHem'
  | 'buttonTop' | 'buttonMiddle' | 'buttonBottom'
  | 'standTop' | 'standWaist' | 'standBottom'
  // fig. 8's two welt pockets
  | 'breastWeltLineFoot' | 'breastWeltFront' | 'breastWeltBack'
  | 'breastWeltFrontTop' | 'breastWeltBackTop'
  | 'lowerWeltFront' | 'lowerWeltBack' | 'lowerWeltFrontTop' | 'lowerWeltBackTop';

/**
 * The eight auxiliary measures the chart on p. 62 derives, Müller's counterpart
 * to the English drafts' `Derived` — *"each pattern has its own measurement
 * calculations, which have been set up to match the design"* (p. 7).
 *
 * Six of the eight come off the chest girth alone, which is why this draft is so
 * nearly a one-measure system despite taking three: the body height places the
 * waistline and the waist girth sets the abdomen width and the waist tape, and
 * everything else in the block is chest.
 */
export interface MullerWaistcoatDerived {
  /** Nw = 1/10 of ½ Cg + 3 cm. The back neck width, and the front neck's too. */
  readonly neckWidth: number;
  /** Sd = ⅛ Cg + 12.5 cm. Nape to the chest line. */
  readonly scyeDepth: number;
  /** Bwl = ¼ Bh + 1.5 to 2 cm. Nape to the waistline — the only place the height is used. */
  readonly backWaistLength: number;
  /** Ad = the finished scye depth. Stated as its own row and equal to Sd, so the front's armhole depth point lands on the shoulder line. */
  readonly armholeDepth: number;
  /** Bw = 2/10 Cg + 0 to 1 cm (up to 112 Cg). */
  readonly backWidth: number;
  /** Sw = ⅛ Cg + 0 to 0.5 cm. The armhole's width — the 4 cm separation is NOT part of it. */
  readonly scyeWidth: number;
  /** Cw = ¼ Cg − 3.5 to 4 cm. */
  readonly chestWidth: number;
  /** Abw = ¼ Wg − 0.5 to 1 cm, with Cw as the minimum (p. 10). */
  readonly abdomenWidth: number;
  /** Bw + Sw + Cw — the chart's own "Total width" row, 54.5 at size 50. */
  readonly totalWidth: number;
  /** Total width less ½ chest girth: the chart's "ease at 1/2 chest", 4.5 at size 50. */
  readonly chestEase: number;
}

export type DraftCtx = GenericDraftCtx<MullerWaistcoatPointId, MullerWaistcoatMeasures, MullerWaistcoatDerived>;
export type PointDef = GenericPointDef<MullerWaistcoatPointId, MullerWaistcoatMeasures, MullerWaistcoatDerived>;
export type MullerWaistcoatPoints = GenericDraftPoints<MullerWaistcoatPointId>;

/** The book's own worked example: the size-50 measurement chart, p. 62. */
export const MULLER_WAISTCOAT_EXAMPLE_MEASURES: MullerWaistcoatMeasures = {
  bodyHeight: 177,
  chest: 100,
  waist: 90,
};

// ---------------------------------------------------------------------------
// JUDGEMENT CALLS — every range the book leaves open, and how it was closed.
// Each is READ (from the size-50 chart, or from a figure measured in its own
// proven frame) or GUESSED, and says which. The ranges are the book's own fit
// adjustments, so they are constants rather than arithmetic buried in a resolve.
// ---------------------------------------------------------------------------

export { BWL_ADD } from '../mullerMeasures';

/**
 * Bw = 2/10 Cg **+ 0 cm to 1 cm** (the formula changes above a 112 cm chest).
 * READ: the chart's 20.5 = 0.2·100 + 0.5, the middle.
 */
export const BW_EASE = 0.5;

/** Sw = ⅛ Cg **+ 0 cm to 0.5 cm**. READ: the chart's 13.0 = 12.5 + 0.5, the top of the range. */
export const SW_EASE = 0.5;

/** Cw = ¼ Cg **− 3.5 cm to 4 cm**. READ: the chart's 21.0 = 25 − 4, the deeper end. */
export const CW_DEDUCTION = 4.0;

/** Abw = ¼ Wg **− 0.5 cm to 1 cm**. READ: the chart's 21.5 = 22.5 − 1, the deeper end. */
export const ABW_DEDUCTION = 1.0;

/** *"Taper the centre back 2.5 cm at the waist"*. Stated flat, no range. */
export const CB_TAPER = 2.5;

/**
 * *"measure 10 – 11 cm perpendicular to the waistline at the centre back"* — how
 * far the back reaches below the waist. READ as **10**: fig. 7 draws the back
 * hem 9.99 below the waistline in its own frame, and fig. 8 labels the whole
 * back `Lg 56` against a 46 cm back waist length.
 */
export const CB_BELOW_WAIST = 10.0;

/** *"square up 1.5 cm"* at the neck width — the back neck point's rise. Stated flat. */
export const NECK_RISE = 1.5;

/** *"Extend the neckline 1 cm as shown in the illustration."* Stated flat; drawn 1.20 in fig. 7. */
export const NECK_EXTENSION = 1.0;

/**
 * Where the back neckline arrives at the neck-width point, in degrees above
 * horizontal: **35°**. MEASURED, and it is the one shape figure this draft's
 * *points* depend on, because the 1 cm extension runs along it.
 *
 * Traced in fig. 7's own frame, the neckline crosses (7.5, 1.21) and (8.5, 1.97)
 * — 37° — and the drawn corner where the shoulder seam takes over sits at
 * (9.00, 2.16), which is 33° off the neck-width point (8, 1.5). 35° is the pair
 * of them, and it puts the extended point 0.2 cm from where fig. 7 draws it.
 */
export const NECK_ARRIVAL_DEG = 35;

/** *"measure 2 cm from the shoulder line downwards for the shoulder slope"*. Stated flat. */
export const SHOULDER_SLOPE = 2.0;

/**
 * How much comes off the back shoulder at the armhole end: **2 cm, TRIMMED**.
 *
 * ---------------------------------------------------------------------------
 * THE TEXT SAYS THE OPPOSITE OF THE DRAWING, AND THE SISTER CHAPTER SAYS THE
 * DRAWING
 * ---------------------------------------------------------------------------
 * *"Extend the guideline for the shoulder seam 2 cm to the left and draw the
 * finished shoulder seam from this point to the extended neckline."* Taken at
 * face value the shoulder point moves 2 cm **away** from the centre back, past
 * the back width line.
 *
 * The drawing does the reverse. Fig. 4's own `2` arrow points **toward** the
 * centre back from the guideline's end on the back width line, and in fig. 7 the
 * finished shoulder point is measured at 19.50 against a back width line at
 * 21.30 — 2.02 cm **inside** it, and 2.07 cm back along the guideline itself.
 *
 * And the next chapter settles it in words. *"Basic Waistcoat Block for a Stocky
 * Figure"* (p. 68) repeats this construction almost sentence for sentence and
 * writes: *"**Trim the shoulder width 2 cm** and extend the neckline 1 cm."*
 * Same figure, same place in the same order, opposite verb.
 *
 * Carried as a trim, measured **along the guideline** (which is what shortening a
 * seam means, and what the drawing measures to 0.07 cm). Listed for the tailor.
 */
export const SHOULDER_TRIM = 2.0;

/**
 * *"measure 3.5 cm from this point to the right"* — how far the back armhole is
 * hollowed behind the back width line, at half the depth. Stated flat.
 *
 * Fig. 7 puts the drawn armhole at 17.90 there against a construction 17.93, and
 * its own deepest ink at 17.81 — so the station is hit and the drawn extremum
 * sits about 2 cm higher up than the station. See `waistcoatSeams.ts#backScye`,
 * which puts the extremum at the station on the extremum rule.
 */
export const BACK_SCYE_HOLLOW = 3.5;

/**
 * *"the scye width plus 4 cm for the separation of the front and back pattern"*,
 * and *"measure 4 cm from the front side seam to the right for the position of
 * the back side seam. This amount corresponds to the separation"*. Stated flat,
 * twice, and it is the same 4 cm both times — which is what makes the two side
 * seams coincide once the gap is taken out. See the file header.
 */
export const SEPARATION = 4.0;

/** *"On the chest line, measure 3.5 cm from the front pitch line to the right"* — the front side seam at the chest. Stated flat. */
export const FRONT_SIDE_AT_CHEST = 3.5;

/**
 * The front side seam at the waistline, off the front pitch line: **2.5 cm**,
 * where the body text says 2.
 *
 * *"On the waistline, measure 2 cm from the front pitch line to the right and
 * draw the front side seam over both points."* But **fig. 4's own label reads
 * `2.5`** at that arrow, and figs. 5, 6 and 7 all draw it at 2.49–2.51 in their
 * own frames.
 *
 * **The arithmetic is no help, and it is worth saying why rather than leaving
 * the reader to find out.** The back side seam is not placed independently — it
 * is laid off from this one by the intake, which makes the two pieces' waist
 * spans add to ½ Wg + 6.5 *whatever this figure is*. So the finished waist ease
 * comes out at 3.5 on either reading, and the book's own verification cannot
 * tell them apart. What moves is only **where the side seam sits between the two
 * pieces**: half a centimetre of cloth passes from the back to the front.
 *
 * So the drawing settles it, and it settles it twice — the front side seam is
 * drawn at 35.81 where 2.5 computes 35.93 and 2 computes 36.43, and the back's
 * follows at 29.95 against 30.00 and 30.50. Two seams, both 0.6 cm out on the
 * printed 2 and both within 0.1 on 2.5.
 *
 * Carried as 2.5. Listed for the tailor.
 */
export const FRONT_SIDE_AT_WAIST = 2.5;

/** *"For the front shoulder slant, measure 3 cm from the armhole depth downwards"*. Stated flat. */
export const FRONT_SHOULDER_SLANT = 3.0;

/** *"measure 2.5 cm from this point to the left"* — the front armhole's hollow off the front pitch line, at half the depth. Stated flat. */
export const FRONT_SCYE_HOLLOW = 2.5;

/** *"Lower the armhole 2 cm at the side seam."* Stated flat, and it applies to both pieces. */
export const ARMHOLE_DROP = 2.0;

/**
 * *"measure ½ of the waist girth plus 6.5 cm (3 cm for the dart and 3.5 cm ease)
 * from the centre front to the right"*. Stated flat, with the book's own
 * breakdown in the brackets: 1.5 + 1.5 of dart, and 3.5 of ease.
 */
export const WAIST_ALLOWANCE = 6.5;

/** *"the length of the front side seam the same as the centre back minus 0.5 cm"*. Stated flat. */
export const SIDE_SEAM_SHORT_OF_CB = 0.5;

/** *"From this point, measure 1 cm to the right"* — the front side seam's hem corner. Stated flat. */
export const FRONT_HEM_CORNER_IN = 1.0;

/** *"Draw the back side seam the same length as the front side seam and measure 1 cm to the left."* Stated flat, and the mirror of the front's. */
export const BACK_HEM_CORNER_OUT = 1.0;

/**
 * *"calculate the length below the waist with 1/3 of the back waist length plus
 * 2 cm to 3 cm"* — the front's length. READ as **2.6**: fig. 7 draws the front
 * hem guideline 17.97 below the waistline in its own frame against a ⅓ Bwl of
 * 15.33, and fig. 8 repeats it at 17.99.
 */
export const FRONT_BELOW_WAIST_ADD = 2.6;

/**
 * *"transfer this length minus 0 cm to 0.3 cm to the front shoulder seam"* —
 * how much shorter the front shoulder is than the back's. READ as **0.15**, the
 * middle: it puts the front shoulder point at (38.01, −3.13) where fig. 7 draws
 * (38.00, −3.09).
 *
 * The book never says which way the difference goes to work, and it does not
 * have to — as drafted the back is the longer seam, which is what a shoulder
 * seam wants so the back can be eased on over the blade. Step 8's neckline
 * raise undoes that: see `backShoulder`.
 */
export const SHOULDER_TRANSFER = 0.15;

/** *"Mark the dart end point 5 cm below the chest line."* Stated flat, and said twice — once per dart. */
export const DART_TIP_BELOW_CHEST = 5.0;

/** *"Draw the front waist dart with 1.5 cm dart intake at the waist and at the hem."* Stated flat — and note it is 1.5 at BOTH, so the front dart's legs run parallel below the waist. */
export const FRONT_DART_INTAKE = 1.5;

/** *"Draw the back waist dart with 1.5 cm intake."* Stated flat. Unlike the front's it closes again at the hem — the drawn legs merge below −53. */
export const BACK_DART_INTAKE = 1.5;

/** *"mark the position of the back waist dart 2 cm more to the back"* from the back hemline's halfway point. Stated flat, and fig. 7's `1/2 + 2` / `1/2 − 2` labels are the same statement. */
export const BACK_DART_BEHIND_HALF = 2.0;

/** *"Calculate the distance between the front middle line and the dart centre line with 1/10 of the abdomen width."* Stated as a formula, no range. */
export const FRONT_DART_OVER_ABW = 1 / 10;

/** *"raise the back shoulder seam 0.5 cm. Also raise the back and front neckline 0.5 cm at the shoulder"*. Stated flat. */
export const NECK_RAISE_AT_SHOULDER = 0.5;

/** *"and 0.3 cm at the centre back"* — the nape's own raise. Stated flat. */
export const NECK_RAISE_AT_CB = 0.3;

/** *"Mark the middle button 1 cm above the waistline."* Stated flat. */
export const BUTTON_ABOVE_WAIST = 1.0;

/**
 * How far apart the buttons are: **5.5 cm**, where the body text says 6.
 *
 * *"Mark the remaining buttons 6 cm apart."* Fig. 8's own dimension labels read
 * `5.5`, and its six drawn buttonholes measure 5.50, 5.50, 5.55, 5.50, 5.50 in
 * that figure's proven frame — the tightest agreement anything in this chapter
 * gets. Two printed statements against one, and the drawing is one of them.
 *
 * Carried as 5.5. Listed for the tailor, with the other two conflicts.
 */
export const BUTTON_SPACING = 5.5;

/**
 * How many buttons, and where the *middle* one falls in the row: **six, with
 * three above the waist button**. GUESSED — the book states neither.
 *
 * All the text gives is *"the middle button 1 cm above the waistline"* and the
 * spacing. Fig. 8 draws six, at −28.5, −34.0, −39.5, −45.0, −50.5 and −56.0, so
 * the one at the waist is the fourth of six and "middle" is loose. Taken from
 * the drawing because the front edge's two ends are measured off the top and
 * bottom buttons and so cannot be drafted without a count.
 */
export const BUTTONS_ABOVE_WAIST_BUTTON = 3;
export const BUTTONS_BELOW_WAIST_BUTTON = 2;

/** *"Add 1.5 cm overlap between the upper button and the lower button."* Stated flat — the button stand's width. */
export const BUTTON_STAND = 1.5;

/** *"Extend the front edge 1 cm above and below the upper and lower button height."* Stated flat. */
export const EDGE_BEYOND_BUTTON = 1.0;

/** *"On the guideline for the front hemline, measure 4 cm from the centre front to the right and draw the pointed hemline"*. Stated flat. */
export const FRONT_POINT_FROM_CF = 4.0;

/**
 * The two welt pockets, whose only instruction is *"Draw the welt pocket
 * according to the illustration."*
 *
 * So every figure here is fig. 8's own dimension label, and every one is checked
 * against what that figure draws. The frame is proven first from the figure's
 * chest-to-waist 21 cm — 211 px on the committed 150 dpi page, 10.048 px/cm,
 * which is the +2.0 % this chapter's fig. 8 is placed at (`docs/sources/muller/waistcoat/README.md`).
 *
 * Both welts are placed the same way, and it is worth stating once: the **front
 * end** of each is 2.5 cm in front of the front middle line (the drawn dimension
 * runs from that line to the welt's end), and each sits on a **slanted position
 * line** that rises toward the armhole and lands on a horizontal the draft
 * already has at the front pitch line. Both welts' ends are drawn **plumb**, not
 * square to their own slant.
 *
 * | | label | drawn |
 * | --- | --- | --- |
 * | breast welt, length | `9` | 9.02 |
 * | breast welt, width | `2` | 2.07 |
 * | breast welt's line, below the chest line at the C.F. | `2.5` | 2.49 |
 * | breast welt's front end, in front of the middle line | `2.5` | 2.7 |
 * | lower welt, length | `11` | **12.5** |
 * | lower welt, width | `2.5` | 2.59 |
 * | lower welt's front end, below the waistline | `2` | 1.94 |
 * | lower welt's front end, in front of the middle line | `2.5` | 2.4 |
 *
 * **One of them disagrees with the drawing and it is listed for the tailor**: the
 * lower welt's `11`. Drawn, that welt is 12.5 long, which is exactly what its own
 * two ends want — the front end 2 below the waistline and the back end *on* the
 * waistline, 0.9 in front of the front pitch line. The printed 11 is carried,
 * because a printed figure beats a traced distance; it leaves the back end 0.36
 * below the waistline instead of on it. Nothing else in the draft depends on it.
 */
export const BREAST_WELT_LENGTH = 9.0;
export const BREAST_WELT_WIDTH = BREAST_WELT_HEIGHT * CM_PER_IN;
export const BREAST_WELT_LINE_BELOW_CHEST = 2.5;
export const LOWER_WELT_LENGTH = 11.0;
export const LOWER_WELT_WIDTH = 2.5;
export const LOWER_WELT_BELOW_WAIST = 2.0;
/** Both welts' front ends, in front of the front middle line. */
export const WELT_FROM_MIDDLE_LINE = 2.5;

// ---------------------------------------------------------------------------

export function deriveMullerWaistcoat(m: MullerWaistcoatMeasures): MullerWaistcoatDerived {
  const { scyeDepth, backWaistLength } = waistcoatDepths(m);
  const backWidth = (2 * m.chest) / 10 + BW_EASE;
  const scyeWidth = m.chest / 8 + SW_EASE;
  const chestWidth = m.chest / 4 - CW_DEDUCTION;
  const totalWidth = backWidth + scyeWidth + chestWidth;
  return {
    neckWidth: m.chest / 2 / 10 + 3,
    scyeDepth,
    backWaistLength,
    armholeDepth: scyeDepth,
    backWidth,
    scyeWidth,
    chestWidth,
    // Page 10, Abdomen Width. The p. 62 example never reaches this
    // minimum. Keep the actual waist girth for the intake calculation.
    abdomenWidth: Math.max(chestWidth, m.waist / 4 - ABW_DEDUCTION),
    totalWidth,
    chestEase: totalWidth - m.chest / 2,
  };
}

/** Use the same curve to walk the seam in fig. 6 and draw it in fig. 7. */
export function upperSideSeam<Id extends string>(to: Id, chest: Point, waist: Point): Stretch<Id> {
  return {
    kind: 'curve', to,
    shape: [
      { kind: 'tangent', end: 'start', dir: sub(waist, chest) },
      { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
    ],
    // The curve leaves along its chord and returns to it plumb at the waist.
    opts: { allowInflection: true },
  };
}

function backHemDrop(c: DraftCtx): number {
  const upper = (start: Point, chest: Point, waist: Point) => {
    const { segments } = buildRun({ waist }, start, [upperSideSeam('waist', chest, waist)]);
    return edgeLength({ start, segments });
  };
  const front = upper(c.p('frontUnderarm'), c.p('frontSideChest'), c.p('frontSideWaist'))
    + dist(c.p('frontSideWaist'), c.p('frontSideHem'));
  const remaining = front - upper(c.p('backUnderarm'), c.p('backSideChest'), c.p('backSideWaist'));
  if (remaining <= BACK_HEM_CORNER_OUT) throw new Error('Back side seam cannot reach the hem past the waist');
  return Math.sqrt(remaining ** 2 - BACK_HEM_CORNER_OUT ** 2);
}

/** A unit vector `d` from `p`. The book squares out from lines a lot, and `along` wants a second point. */
function offset(p: Point, dir: Point, d: number): Point {
  return along(p, at(p.x + dir.x, p.y + dir.y), d);
}

/** Which way the middle line of the chest and abdomen widths runs, downward. */
function downTheMiddle(c: DraftCtx): Point {
  const a = c.p('midChest');
  const b = c.p('midWaist');
  const len = dist(a, b);
  return at((b.x - a.x) / len, (b.y - a.y) / len);
}

// ---------------------------------------------------------------------------
// THE DRAFT
// ---------------------------------------------------------------------------

export const MULLER_WAISTCOAT_POINTS: readonly PointDef[] = [
  // -- fig. 1: the frame ------------------------------------------------------
  {
    id: 'N',
    part: 'back',
    book: 'Mark the neck point (N) as a starting point for the length measurements. This point corresponds to the nape of the neck.',
    reading:
      'The origin, at the top of the vertical baseline, and **the nape** — the book says so outright, which is worth having in writing because the centre back seam is drafted net for exactly that reason (a landmark cannot have a turning inside it). Every length below is measured down from here.',
    resolve: () => at(0, 0),
  },
  {
    id: 'chestCB',
    part: 'back',
    book: 'Measure the scye depth and the back waist length from the starting point downward. Square out to the left from all points for the shoulder line, the chest line and the waistline.',
    reading:
      'The **chest line** on the baseline: Sd = ⅛ chest + 12.5 below N. Note this is a point on the *baseline*, not on the centre back seam — the seam has not been tapered yet and crosses the chest line 0.93 cm in front of here.',
    resolve: (c) => down(c.p('N'), c.d.scyeDepth),
  },
  {
    id: 'waistCB',
    part: 'back',
    book: 'Measure the scye depth and the back waist length from the starting point downward.',
    reading: 'The **waistline** on the baseline: Bwl = ¼ body height + 1.75 below N. The one place the body height is used. NOT THE BOOK: where the measures carry a measured back waist length, it is taken in place of the formula (the tailor\'s decision, for a man whose back is short for his height).',
    resolve: (c) => down(c.p('N'), c.d.backWaistLength),
  },
  {
    id: 'halfSd',
    part: 'back',
    book: 'Mark half the scye depth with a point.',
    reading:
      'Half the scye depth down the baseline. Its only job is to be the top of the centre back seam\'s taper — above it the seam is the baseline, below it the seam leans in to the waist.',
    resolve: (c) => down(c.p('N'), c.d.scyeDepth / 2),
  },

  // -- fig. 2: the centre back, the neck, and the back width ------------------
  {
    id: 'cbWaist',
    part: 'back',
    book: 'Taper the centre back 2.5 cm at the waist and draw a guideline from this point to the ½-scye depth point.',
    reading:
      'The centre back seam at the waistline, 2.5 cm in front of the baseline. Fig. 7 draws the seam moving exactly 2.51 cm between its top and the waist, which is what proved that figure\'s frame.',
    resolve: (c) => right(c.p('waistCB'), CB_TAPER),
  },
  {
    id: 'cbHem',
    part: 'back',
    book: 'Square down and measure 10 – 11 cm perpendicular to the waistline at the centre back. Draw a short perpendicular guideline for the hemline.',
    reading:
      'The bottom of the centre back seam, squared down from the taper point. "Perpendicular to the waistline" is straight down, so the seam runs plumb below the waist — it does **not** follow the taper on down. 46 + 10 = 56, which is fig. 8\'s printed `Lg 56`.',
    resolve: (c) => down(c.p('cbWaist'), CB_BELOW_WAIST),
  },
  {
    id: 'cbChest',
    part: 'back',
    book: 'draw a guideline from this point to the ½-scye depth point … On the chest line, measure the back width from the centre back to the left',
    reading:
      'Where that guideline crosses the chest line — **and this is the point the back width is measured from**, not the baseline. The drawing is decisive: fig. 7 puts the back width line 21.30 from the baseline and 20.42 from the seam, against a stated 20.5, and the chart\'s own "Total width 54.5" closes to 54.45 measured from the seam and to 55.33 measured from the baseline. Taken on the straight guideline rather than on the drawn seam, which is 0.05 cm inside it here and keeps the point table free of a curve.',
    resolve: (c) => onLineAtY(c.p('halfSd'), c.p('cbWaist'), c.p('chestCB').y),
  },
  {
    id: 'neckShoulder',
    part: 'back',
    book: 'Measure the neck width from the neck point N to the left and square up 1.5 cm.',
    reading: 'The back neck width stepped off along the shoulder line and raised 1.5 cm. The neckline runs from N to here.',
    resolve: (c) => up(right(c.p('N'), c.d.neckWidth), NECK_RISE),
  },
  {
    id: 'neckExtended',
    part: 'back',
    book: 'Extend the neckline 1 cm as shown in the illustration.',
    reading:
      'The neck end of the finished shoulder seam: 1 cm on past the neck-width point, **along the neckline\'s own direction there** (`NECK_ARRIVAL_DEG`, measured at 35°). Fig. 7 draws the corner at (9.00, 2.16) where this puts it at (8.82, 2.07).',
    resolve: (c) => {
      const rad = (NECK_ARRIVAL_DEG * Math.PI) / 180;
      return offset(c.p('neckShoulder'), at(Math.cos(rad), Math.sin(rad)), NECK_EXTENSION);
    },
  },
  {
    id: 'bwTop',
    part: 'back',
    book: 'On the chest line, measure the back width from the centre back to the left and square up to the shoulder line = this results in the back width line.',
    reading: 'The back width line where it meets the shoulder line. Bw = 2/10 chest + 0.5, measured from the centre back **seam** at the chest line — see cbChest.',
    resolve: (c) => at(c.p('cbChest').x + c.d.backWidth, c.p('N').y),
  },
  {
    id: 'bwChest',
    part: 'back',
    book: 'On the chest line, measure the back width from the centre back to the left and square up to the shoulder line',
    reading: 'The foot of the back width line, on the chest line.',
    resolve: (c) => at(c.p('bwTop').x, c.p('chestCB').y),
  },

  // -- fig. 3: the shoulder, the back scye, the front pitch line --------------
  {
    id: 'shoulderSlope',
    part: 'back',
    book: 'On the back width line, measure 2 cm from the shoulder line downwards for the shoulder slope and draw a guideline for the shoulder seam to the neckline.',
    reading:
      'The outer end of the **shoulder guideline** — 2 cm down the back width line. A guideline, not the seam: the seam stops 2 cm short of it (shoulderTrim), which is the trap this chapter sets.',
    resolve: (c) => down(c.p('bwTop'), SHOULDER_SLOPE),
  },
  {
    id: 'shoulderTrim',
    part: 'back',
    book: 'Extend the guideline for the shoulder seam 2 cm to the left and draw the finished shoulder seam from this point to the extended neckline.',
    reading:
      'The shoulder point: 2 cm back **along the guideline** from its end on the back width line. The text says extend and away from the centre back; fig. 4\'s arrow, fig. 7\'s drawn 2.02 cm, and the stocky chapter\'s *"Trim the shoulder width 2 cm"* all say trim and toward it — see `SHOULDER_TRIM`. OPEN, and carried per the drawing.',
    resolve: (c) => along(c.p('shoulderSlope'), c.p('neckShoulder'), SHOULDER_TRIM),
  },
  {
    id: 'backScyeHollow',
    part: 'back',
    book: 'On the back width line, mark the halfway point between the shoulder seam and the chest line and measure 3.5 cm from this point to the right.',
    reading:
      'The deepest point of the back armhole: halfway down the back width line between the shoulder guideline (2 cm below the shoulder line) and the chest line, then 3.5 cm back toward the centre back. "The shoulder seam" here is the guideline\'s crossing of the back width line — the finished seam never reaches that line.',
    resolve: (c) => left(halfway(c.p('shoulderSlope'), c.p('bwChest')), BACK_SCYE_HOLLOW),
  },
  {
    id: 'frontPitchChest',
    part: 'front',
    book: 'On the chest line, measure the scye width plus 4 cm for the separation of the front and back pattern to the left. Square up and down from this point and draw the front pitch line.',
    reading:
      'The front pitch line at the chest line, Sw + 4 in front of the back width line. **The 4 cm is drawing separation, not garment** — take it out and the armhole is Sw = 13 cm wide, which is what the chart says it is.',
    resolve: (c) => right(c.p('bwChest'), c.d.scyeWidth + SEPARATION),
  },

  // -- fig. 4: the front's frame ---------------------------------------------
  {
    id: 'frontPitchTop',
    part: 'front',
    book: 'On the front pitch line, measure the armhole depth from the chest line upwards.',
    reading:
      'The **armhole depth point**, top of the front pitch line. Ad is stated to equal the finished scye depth, so this lands exactly on the shoulder line — a coincidence of the chart worth knowing, because everything above the chest line on the front hangs off it.',
    resolve: (c) => up(c.p('frontPitchChest'), c.d.armholeDepth),
  },
  {
    id: 'chestCF',
    part: 'front',
    book: 'On the chest line, measure the chest width from the front pitch line to the left.',
    reading: 'The centre front at the chest line. Cw = ¼ chest − 4.',
    resolve: (c) => right(c.p('frontPitchChest'), c.d.chestWidth),
  },
  {
    id: 'waistCF',
    part: 'front',
    book: 'On the waistline, measure the abdomen width from the front pitch line to the left. Connect both points with a line.',
    reading: 'The centre front at the waistline. Use ¼ waist − 1 cm or the chest width, whichever is greater (p. 10). Equal widths give a vertical button stand. At size 50 the waist is 0.5 cm further forward.',
    resolve: (c) => at(c.p('frontPitchChest').x + c.d.abdomenWidth, c.p('waistCB').y),
  },
  {
    id: 'midChest',
    part: 'front',
    book: 'Divide the chest width and the abdomen width in half and connect the halfway points with a line. Extend this line upwards.',
    reading: 'Half the chest width — the upper end of the **front middle line**, which is the front\'s own vertical and the reference for the neck and the dart.',
    resolve: (c) => halfway(c.p('frontPitchChest'), c.p('chestCF')),
  },
  {
    id: 'midWaist',
    part: 'front',
    book: 'Divide the chest width and the abdomen width in half and connect the halfway points with a line.',
    reading: 'Half the abdomen width — the lower end of the front middle line. At size 50 it sits 0.25 cm forward of midChest, so the middle line leans the same way the centre front does, at 0.68° off plumb.',
    resolve: (c) => at(c.p('frontPitchChest').x + c.d.abdomenWidth / 2, c.p('waistCB').y),
  },
  {
    id: 'frontSideChest',
    part: 'front',
    book: 'On the chest line, measure 3.5 cm from the front pitch line to the right.',
    reading: 'The front side seam at the chest line. With the 4 cm separation taken out this is the same place as the back\'s side seam, which is what makes the gap a gap.',
    resolve: (c) => left(c.p('frontPitchChest'), FRONT_SIDE_AT_CHEST),
  },
  {
    id: 'frontSideWaist',
    part: 'front',
    book: 'On the waistline, measure 2 cm from the front pitch line to the right and draw the front side seam over both points.',
    reading:
      'The front side seam at the waistline. **2.5, not the 2 the sentence prints** — fig. 4\'s own label reads 2.5 and three figures draw it there, at 35.81 against the 35.93 this computes and the 36.43 the printed 2 would. The ease is NEUTRAL between them (the back side seam is laid off from this one, so the total comes out the same either way); what the half centimetre moves is cloth between the two pieces. See `FRONT_SIDE_AT_WAIST`. OPEN, and carried per the drawing.',
    resolve: (c) => at(c.p('frontPitchChest').x - FRONT_SIDE_AT_WAIST, c.p('waistCB').y),
  },

  // -- fig. 5: the front neck point, the lengths, the waist tape --------------
  {
    id: 'frontNeck',
    part: 'front',
    book: 'Draw a line from the armhole depth perpendicular to the extended middle line of the chest and abdomen width.',
    reading:
      'The **front neck point**: square out from the armhole depth point until you meet the front middle line extended up. Perpendicular to the middle line, as printed — at size 50 the middle line leans 0.68°, so this lands 0.12 cm above the shoulder line rather than on it, and the sentence\'s second half (that the front pitch line is square to this new line) is true only to that same 0.68°.',
    resolve: (c) =>
      rayMeetsLine(
        c.p('frontPitchTop'),
        normalTo(c.p('midChest'), c.p('midWaist'), c.p('frontPitchTop'), c.p('midChest')),
        c.p('midChest'),
        c.p('midWaist'),
      ),
  },
  {
    id: 'cfNeckDown',
    part: 'front',
    book: 'Measure the neck width from the front neck point downwards along the front middle line and square out to the left.',
    reading: 'Neck width down the middle line from the front neck point. Only a station: the neckline turns out from here.',
    resolve: (c) => offset(c.p('frontNeck'), downTheMiddle(c), c.d.neckWidth),
  },
  {
    id: 'cfNeck',
    part: 'front',
    book: 'Measure the neck width plus 2 cm along this perpendicular line and draw the centre front line to this point.',
    reading:
      'The top of the **centre front line** — Nw + 2 out from the middle line, square to it. **Not a corner of the finished piece:** fig. 7 runs the front neckline down to here and fig. 8 then cuts the opening straight across it, so the centre front survives as the line the buttons sit on and the stand is offset from, and the cut edge crosses it about two centimetres above the chest line. See `waistcoatSeams.ts#frontEdge`.',
    resolve: (c) =>
      offset(c.p('cfNeckDown'), normalTo(c.p('midChest'), c.p('midWaist'), c.p('cfNeckDown'), c.p('chestCF')), c.d.neckWidth + 2),
  },
  {
    id: 'cfHem',
    part: 'front',
    book: 'Square down from the intersection of the waistline and the centre front and calculate the length below the waist with 1/3 of the back waist length plus 2 cm to 3 cm. Draw a short perpendicular guideline for the front hemline.',
    reading:
      'The foot of the centre front, squared down from the waist — so the centre front runs **plumb below the waistline** and leans above it only when abdomen width exceeds chest width. ⅓ Bwl + 2.6, read off both figures (17.97 and 17.99 below the waist).',
    resolve: (c) => down(c.p('waistCF'), c.d.backWaistLength / 3 + FRONT_BELOW_WAIST_ADD),
  },
  {
    id: 'frontSideHemFoot',
    part: 'front',
    book: 'Square down from the waistline at the front side seam and mark the length of the front side seam the same as the centre back minus 0.5 cm.',
    reading: 'Squared down from the front side seam\'s waist point by the back\'s own drop less half a centimetre — 9.5 cm here. A station on the way to the hem corner.',
    resolve: (c) => down(c.p('frontSideWaist'), CB_BELOW_WAIST - SIDE_SEAM_SHORT_OF_CB),
  },
  {
    id: 'frontSideHem',
    part: 'front',
    book: 'From this point, measure 1 cm to the right.',
    reading: 'The front\'s hem corner at the side seam, 1 cm back toward the centre back — so the side seam springs out below the waist rather than running plumb.',
    resolve: (c) => left(c.p('frontSideHemFoot'), FRONT_HEM_CORNER_IN),
  },
  {
    id: 'waistTapeEnd',
    part: 'front',
    book: 'Calculate the waist measurement: On the waistline, measure ½ of the waist girth plus 6.5 cm (3 cm for the dart and 3.5 cm ease) from the centre front to the right. Measure the intake from this point to the centre back.',
    reading:
      'Where the waist tape runs out, swung from the centre front across **the whole drawing, separation included** — fig. 6 brackets the leftover from here to the centre back seam and calls it the *intake*. Drawn at 8.30 from the baseline where this computes 8.43, and its 5.82 cm intake is what the back side seam is placed by.',
    resolve: (c) => left(c.p('waistCF'), c.m.waist / 2 + WAIST_ALLOWANCE),
  },

  // -- fig. 6: the back side seam, the front shoulder -------------------------
  {
    id: 'backSideChest',
    part: 'back',
    book: 'On the chest line, measure 4 cm from the front side seam to the right for the position of the back side seam. This amount corresponds to the separation of the front and back pattern.',
    reading: 'The back side seam at the chest line, 4 cm behind the front\'s. A construction point — the armhole is dropped 2 cm below it.',
    resolve: (c) => left(c.p('frontSideChest'), SEPARATION),
  },
  {
    id: 'backSideWaist',
    part: 'back',
    book: 'Measure the intake of the waist measurement as marked at the centre back. Transfer this amount to the back side seam at the waist.',
    reading:
      'The back side seam at the waistline, laid off from the front\'s by the intake. Which is the same statement as: **the two pieces\' waist spans add to ½ waist + 6.5** — the tape\'s end is (centre front − 51.5), the intake is that less the centre back, and subtracting it from the front side seam cancels the drawing\'s separation exactly. Drawn at 29.95, computed 30.00.',
    resolve: (c) => left(c.p('frontSideWaist'), c.p('waistTapeEnd').x - c.p('cbWaist').x),
  },
  {
    id: 'backUnderarm',
    part: 'back',
    book: 'Lower the armhole 2 cm at the side seam.',
    reading:
      'The back\'s underarm, and it is lowered **down the side seam** rather than squared down: the seam is the line over the chest-line point and the waist point, and the armhole\'s end slides 2 cm along it. The seam is 2.5° off plumb, so the two readings differ by a tenth of a millimetre in height and a millimetre across — but only this one leaves the seam a single straight-then-flattening run, which is what fig. 7 draws to 0.1 cm at every station.',
    resolve: (c) => along(c.p('backSideChest'), c.p('backSideWaist'), ARMHOLE_DROP),
  },
  {
    id: 'frontUnderarm',
    part: 'front',
    book: 'Lower the armhole 2 cm at the side seam.',
    reading:
      'The front\'s underarm, the same 2 cm down its own side seam. It is sewn to the back\'s, and the armhole runs across the two — which is what the side-seam join checks. **The two seams slant apart** (the back\'s toward the centre back, the front\'s away from it, 2.5° each), so sewing them is a 5° rotation and not a bare translation: that 5° is the waist suppression the side seam takes.',
    resolve: (c) => along(c.p('frontSideChest'), c.p('frontSideWaist'), ARMHOLE_DROP),
  },
  {
    id: 'backSideHemFoot',
    part: 'back',
    book: 'Draw the back side seam the same length as the front side seam',
    reading: 'Walk the front seam from underarm to hem. Subtract the curved back run to the waist, then allow for the 1 cm spring to find the vertical drop.',
    resolve: (c) => down(c.p('backSideWaist'), backHemDrop(c)),
  },
  {
    id: 'backSideHem',
    part: 'back',
    book: 'and measure 1 cm to the left.',
    reading:
      'The back\'s hem corner, 1 cm **forward** where the front\'s went 1 cm back. The two springs are away from each other on the paper and toward each other in the garment: with the separation taken out the corners land 0.07 cm apart, which is the check the side-seam pair reports.',
    resolve: (c) => right(c.p('backSideHemFoot'), BACK_HEM_CORNER_OUT),
  },
  {
    id: 'frontShoulderGuide',
    part: 'front',
    book: 'For the front shoulder slant, measure 3 cm from the armhole depth downwards and draw a guideline to the front neckline.',
    reading: 'The armhole end of the **front shoulder guideline**, 3 cm down the front pitch line. The guideline runs from here to the front neck point.',
    resolve: (c) => down(c.p('frontPitchTop'), FRONT_SHOULDER_SLANT),
  },
  {
    id: 'frontScyeHollow',
    part: 'front',
    book: 'Mark the halfway point between the front shoulder guideline and the chest line and measure 2.5 cm from this point to the left.',
    reading:
      'The deepest point of the front armhole: halfway down the front pitch line between the shoulder guideline and the chest line, then 2.5 cm forward. The mirror of the back\'s 3.5, and drawn at 40.82 against a construction 40.93.',
    resolve: (c) => right(halfway(c.p('frontShoulderGuide'), c.p('frontPitchChest')), FRONT_SCYE_HOLLOW),
  },

  // -- fig. 7: the shoulder transfer, the darts, the hems --------------------
  {
    id: 'frontShoulder',
    part: 'front',
    book: 'Measure the back shoulder seam and transfer this length minus 0 cm to 0.3 cm to the front shoulder seam. Extend the front shoulder seam towards the armhole.',
    reading:
      'The front shoulder point. The guideline from the front neck point to the 3-cm slant point is 10.67 long and the back\'s finished seam is 11.26, so the seam is **extended past the slant point** by the difference less 0.15 — which is what *"extend … towards the armhole"* means, and why the sentence can say both "minus" and "extend" without contradicting itself.',
    resolve: (c) => {
      const want = dist(c.p('neckExtended'), c.p('shoulderTrim')) - SHOULDER_TRANSFER;
      return along(c.p('frontNeck'), c.p('frontShoulderGuide'), want);
    },
  },
  {
    id: 'frontDartWaist',
    part: 'front',
    book: 'Mark the position of the front waist dart. Calculate the distance between the front middle line and the dart centre line with 1/10 of the abdomen width. Square up and down from the waistline from the dart centre line.',
    reading:
      'The front dart\'s centre on the waistline, 1/10 abdomen width **behind** the front middle line, and its centre line is squared from the waist so it runs plumb. Drawn at 46.90 where this computes 47.03.',
    resolve: (c) => left(c.p('midWaist'), c.d.abdomenWidth * FRONT_DART_OVER_ABW),
  },
  {
    id: 'frontDartTip',
    part: 'front',
    book: 'Mark the dart end point 5 cm below the chest line.',
    reading: 'The front dart\'s top, on its own plumb centre line. Drawn: the legs converge to nothing at −30.0, which is 5.0 below the chest line.',
    resolve: (c) => at(c.p('frontDartWaist').x, c.p('chestCB').y - DART_TIP_BELOW_CHEST),
  },
  {
    id: 'backDartWaist',
    part: 'back',
    book: 'Mark the halfway point at the back hemline and mark the position of the back waist dart 2 cm more to the back. Draw a perpendicular line to the waist line and extend this line upwards.',
    reading:
      'The back dart\'s centre. Placed on the **hemline** — halfway along it, then 2 cm toward the centre back — and then squared up to the waist, which is why the point table resolves the hem corners first. Drawn at 14.75, computed 14.75.',
    resolve: (c) => at(left(halfway(c.p('cbHem'), c.p('backSideHem')), BACK_DART_BEHIND_HALF).x, c.p('waistCB').y),
  },
  {
    id: 'backDartTip',
    part: 'back',
    book: 'Mark the dart end point 5 cm below the chest line.',
    reading: 'The back dart\'s top, the same 5 cm below the chest line as the front\'s. Drawn: the legs converge at −30.0.',
    resolve: (c) => at(c.p('backDartWaist').x, c.p('chestCB').y - DART_TIP_BELOW_CHEST),
  },
  {
    id: 'backDartHem',
    part: 'back',
    book: 'Finish the back hemline slightly curved and at right angles to the centre back and the waist dart.',
    reading:
      'Where the back dart\'s centre line meets the hem. The back hem is level from the centre back to here — the "right angles" of the sentence, twice over — and then rises half a centimetre to the side seam corner.',
    resolve: (c) => at(c.p('backDartWaist').x, c.p('cbHem').y),
  },

  // -- fig. 8: the raises, the buttons, the front edge, the point -------------
  {
    id: 'nape',
    part: 'back',
    book: 'Also raise the back and front neckline 0.5 cm at the shoulder and 0.3 cm at the centre back.',
    reading: 'N raised 0.3 cm — the finished top of the centre back seam. The seam is drafted from here; N stays as the point every length was measured from.',
    resolve: (c) => up(c.p('N'), NECK_RAISE_AT_CB),
  },
  {
    id: 'backNeckPoint',
    part: 'back',
    book: 'For a better fit at the shirt collar, raise the back shoulder seam 0.5 cm. Also raise the back and front neckline 0.5 cm at the shoulder … Redraw the back neckline and the back shoulder seam.',
    reading: 'The finished neck end of the back shoulder seam: the extended neckline raised 0.5 cm.',
    resolve: (c) => up(c.p('neckExtended'), NECK_RAISE_AT_SHOULDER),
  },
  {
    id: 'backShoulder',
    part: 'back',
    book: 'For a better fit at the shirt collar, raise the back shoulder seam 0.5 cm.',
    reading:
      'The finished shoulder point: the trimmed point raised 0.5 cm. Raising **both** ends is what "raise the back shoulder seam" says, and it leaves the seam\'s length untouched — so step 7\'s transfer still holds. The front\'s shoulder point is not raised (the text raises only its neckline), which lengthens the front seam by 0.156 cm, from 11.109 to 11.265 at size 50. The back stays 11.259, so the finished back is 0.006 **shorter** than the front: outside the book\'s 0–0.3 cm "minus" and against the rule that the back shoulder is the longer seam. Carried as the text reads; on the open list.',
    resolve: (c) => up(c.p('shoulderTrim'), NECK_RAISE_AT_SHOULDER),
  },
  {
    id: 'frontNeckRaised',
    part: 'front',
    book: 'Also raise the back and front neckline 0.5 cm at the shoulder … Draw the front neckline slightly hollow to the raise neck point.',
    reading:
      'The front neck point raised 0.5 cm, and **the top of the finished front**: the shoulder seam ends here and the opening starts here, square to it. The book prints the right angle between them in figs. 7 and 8, and step 8\'s *"Draw the front neckline slightly hollow to the raise neck point"* is that opening and not the fig. 7 neckline.',
    resolve: (c) => up(c.p('frontNeck'), NECK_RAISE_AT_SHOULDER),
  },
  {
    id: 'buttonMiddle',
    part: 'front',
    book: 'Mark the button positions and the front length: Mark the middle button 1 cm above the waistline.',
    reading: 'The waist button, on the centre front 1 cm above the waistline. Every other button is stepped off it. Drawn at −45.03.',
    resolve: (c) => at(c.p('waistCF').x, c.p('waistCB').y + BUTTON_ABOVE_WAIST),
  },
  {
    id: 'buttonTop',
    part: 'front',
    book: 'Mark the remaining buttons 6 cm apart.',
    reading:
      'The top button, three spacings above the waist button and **on the centre front line**. At size 50 it stands 0.44 cm behind the plumb below it. Spacing 5.5 per fig. 8\'s label and its drawn buttonholes, not the 6 the sentence prints (`BUTTON_SPACING`); the count is the drawing\'s (`BUTTONS_ABOVE_WAIST_BUTTON`).',
    resolve: (c) =>
      onLineAtY(
        c.p('chestCF'),
        c.p('waistCF'),
        c.p('buttonMiddle').y + BUTTONS_ABOVE_WAIST_BUTTON * BUTTON_SPACING,
      ),
  },
  {
    id: 'buttonBottom',
    part: 'front',
    book: 'Mark the remaining buttons 6 cm apart.',
    reading: 'The bottom button, two spacings below the waist button, on the plumb centre front. Drawn at −56.05.',
    resolve: (c) => down(c.p('buttonMiddle'), BUTTONS_BELOW_WAIST_BUTTON * BUTTON_SPACING),
  },
  {
    id: 'standTop',
    part: 'front',
    book: 'Add 1.5 cm overlap between the upper button and the lower button. Extend the front edge 1 cm above and below the upper and lower button height.',
    reading:
      'The top corner of the button stand: 1 cm above the top button and 1.5 cm forward of the centre front there. **Above it the edge runs in one straight-then-hollowing sweep all the way to the neck point** — not back onto the centre front, which it crosses. Fig. 8 draws that run bold and the centre front beside it as a hairline; the ink holds this shape to 0.086 cm rms over fifteen stations.',
    resolve: (c) =>
      right(
        onLineAtY(c.p('chestCF'), c.p('waistCF'), c.p('buttonTop').y + EDGE_BEYOND_BUTTON),
        BUTTON_STAND,
      ),
  },
  {
    id: 'standWaist',
    part: 'front',
    book: 'Add 1.5 cm overlap between the upper button and the lower button.',
    reading: 'The stand at the waistline. The stand follows the centre front. Both have a corner here only when abdomen width exceeds chest width.',
    resolve: (c) => right(c.p('waistCF'), BUTTON_STAND),
  },
  {
    id: 'standBottom',
    part: 'front',
    book: 'Extend the front edge 1 cm above and below the upper and lower button height.',
    reading: 'The bottom corner of the stand, 1 cm below the bottom button. Drawn at (61.28, −57.05) where this computes (61.43, −57.00).',
    resolve: (c) => at(c.p('standWaist').x, c.p('buttonBottom').y - EDGE_BEYOND_BUTTON),
  },
  {
    id: 'frontPoint',
    part: 'front',
    book: 'On the guideline for the front hemline, measure 4 cm from the centre front to the right and draw the pointed hemline as shown in the illustration.',
    reading: 'The point of the waistcoat front, on the hem guideline 4 cm back from the centre front. The front edge runs straight to it from the stand\'s bottom corner.',
    resolve: (c) => left(c.p('cfHem'), FRONT_POINT_FROM_CF),
  },
  {
    id: 'frontDartHem',
    part: 'front',
    book: 'Draw the front waist dart with 1.5 cm dart intake at the waist and at the hem. … Draw the front hemline from the right dart leg to the front side seam.',
    reading:
      'Where the front dart\'s plumb centre line meets the finished hem — the hem being the run from the point to the side seam corner, which fig. 8 draws straight to within a tenth. **1.5 at the waist and 1.5 at the hem means the legs run parallel below the waist** (fig. 7 measures them 1.51 apart at every station from −48 to −63), so the front dart is a slit that opens the hem rather than a closed fish like the back\'s.',
    resolve: (c) => rayMeetsLine(c.p('frontDartWaist'), at(0, -1), c.p('frontPoint'), c.p('frontSideHem')),
  },

  // -- fig. 8: the two welt pockets ------------------------------------------
  {
    id: 'breastWeltLineFoot',
    part: 'front',
    book: 'Draw the welt pocket according to the illustration.',
    reading:
      'The **breast welt\'s position line** starts here: on the centre front, 2.5 cm below the chest line. From here the line rises to the chest line at the front pitch line (`frontPitchChest`), and the welt stands on it. Drawn at 2.49 below the chest line; the line\'s far end lands on the chest line within a pixel of the front pitch line.',
    resolve: (c) => down(c.p('chestCF'), BREAST_WELT_LINE_BELOW_CHEST),
  },
  {
    id: 'breastWeltFront',
    part: 'front',
    book: 'Draw the welt pocket according to the illustration.',
    reading:
      'The welt\'s **front end, on its position line** — 2.5 cm in front of the front middle line, which is where fig. 8 dimensions it from. Drawn at (51.63, −26.59) where this computes (51.4, −26.55).',
    resolve: (c) =>
      rayMeetsLine(
        at(c.p('midChest').x + WELT_FROM_MIDDLE_LINE, 0),
        at(0, -1),
        c.p('breastWeltLineFoot'),
        c.p('frontPitchChest'),
      ),
  },
  {
    id: 'breastWeltBack',
    part: 'front',
    book: 'Draw the welt pocket according to the illustration.',
    reading:
      'The welt\'s **back end**, 9 cm along the position line toward the armhole. Drawn at (42.67, −25.60) where this computes (42.46, −25.49).',
    resolve: (c) => along(c.p('breastWeltFront'), c.p('frontPitchChest'), BREAST_WELT_LENGTH),
  },
  {
    id: 'breastWeltFrontTop',
    part: 'front',
    book: 'Draw the welt pocket according to the illustration.',
    reading: 'The welt\'s front top corner: 1″ (2.54 cm) **plumb** above its front end. Fig. 8 draws both ends of both welts plumb rather than square to the slant, and the drawn heights measure 2.09 and 2.07.',
    resolve: (c) => up(c.p('breastWeltFront'), BREAST_WELT_WIDTH),
  },
  {
    id: 'breastWeltBackTop',
    part: 'front',
    book: 'Draw the welt pocket according to the illustration.',
    reading: 'The welt\'s back top corner, 1″ (2.54 cm) plumb above its back end.',
    resolve: (c) => up(c.p('breastWeltBack'), BREAST_WELT_WIDTH),
  },
  {
    id: 'lowerWeltFront',
    part: 'front',
    book: 'Draw the welt pocket according to the illustration.',
    reading:
      'The lower welt\'s **front end**: 2.5 cm in front of the front middle line, 2 cm below the waistline. Both are fig. 8\'s own dimensions, and it draws them 2.4 and 1.94. From here the welt runs toward the waistline at the front pitch line.',
    resolve: (c) => at(c.p('midWaist').x + WELT_FROM_MIDDLE_LINE, c.p('waistCB').y - LOWER_WELT_BELOW_WAIST),
  },
  {
    id: 'lowerWeltBack',
    part: 'front',
    book: 'Draw the welt pocket according to the illustration.',
    reading:
      'The lower welt\'s **back end**, 11 cm along that line. This is the one figure on the pocket that the drawing disagrees with: fig. 8 runs the welt 12.5 and lands its back end **on** the waistline, 0.9 in front of the front pitch line, where 11 stops 0.36 below it. The printed figure is carried and the pair is listed for the tailor — see `LOWER_WELT_LENGTH`.',
    resolve: (c) =>
      along(
        c.p('lowerWeltFront'),
        at(c.p('frontPitchChest').x, c.p('waistCB').y),
        LOWER_WELT_LENGTH,
      ),
  },
  {
    id: 'lowerWeltFrontTop',
    part: 'front',
    book: 'Draw the welt pocket according to the illustration.',
    reading: 'The lower welt\'s front top corner, 2.5 cm plumb above its front end — the welt straddles the waistline, which crosses it 2 above the bottom edge. Drawn 2.59 tall.',
    resolve: (c) => up(c.p('lowerWeltFront'), LOWER_WELT_WIDTH),
  },
  {
    id: 'lowerWeltBackTop',
    part: 'front',
    book: 'Draw the welt pocket according to the illustration.',
    reading: 'The lower welt\'s back top corner, 2.5 cm plumb above its back end.',
    resolve: (c) => up(c.p('lowerWeltBack'), LOWER_WELT_WIDTH),
  },
];

export function draftMullerWaistcoat(
  m: MullerWaistcoatMeasures = MULLER_WAISTCOAT_EXAMPLE_MEASURES,
): { points: MullerWaistcoatPoints; d: MullerWaistcoatDerived } {
  const problems = validateMullerWaistcoat(m);
  if (problems.length > 0) {
    throw new Error(`draftMullerWaistcoat: ${problems.join('; ')}`);
  }
  const d = deriveMullerWaistcoat(m);
  return { points: resolvePoints(MULLER_WAISTCOAT_POINTS, m, d, 'draftMullerWaistcoat'), d };
}

export { validateMullerWaistcoat, type MullerWaistcoatMeasures };
