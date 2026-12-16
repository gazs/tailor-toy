/**
 * The Basic Two-Piece Sleeve Block — Müller (Fundamentals Menswear), pp. 91–94 —
 * as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * IT IS DRAFTED OFF THE JACKET, NOT OFF THE BODY
 * ---------------------------------------------------------------------------
 * Only one body measure reaches it — the sleeve length. Everything else is
 * measured **on the jacket's own armhole**, which is why this module takes the
 * jacket's measures unchanged and redrafts the coat first:
 *
 *   *"In addition to the sleeve measurements in the measurement chart (sleeve
 *   length and sleeve hem width) also measure the armhole circumference and the
 *   armhole height on the front and back pattern. Measure the front armhole
 *   height from the shoulder point to the intersection of the chest line and the
 *   front pitch line. Measure the back armhole height vertical from the shoulder
 *   point to the chest line. Add both measurements together for the calculation.
 *   Measure the armhole circumference with the edge of the tape measure along the
 *   front pattern, side pattern and back pattern armhole."*
 *
 * Both come out of `basicJacket.ts`'s own drafted points and edges, and both land
 * on the book's printed figures: **Ah 43.9 against a printed 43.8**, and **Ac
 * 55.3 against a printed 55.0**. Nothing is copied across; a change to the coat's
 * armhole moves this sleeve, and every figure quoted below is this draft's own,
 * not a number copied off the chart.
 *
 * The scye width comes across too — *"you will find the scye width measurement in
 * the measurement chart of the basic suit jacket block"* — and it is the same Sw.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, in **cm**. The origin is the book's own starting
 * point **A**, at the top of the vertical baseline, so the sleeve builds
 * downward. **x increases toward the back of the sleeve** — the book squares
 * *"out to the right from all points"* and draws the back sleeve to the right, so
 * unlike the body block this page is NOT mirrored.
 *
 * Heights, for orientation (size 50):
 *
 *     shoulder line . . . . . . . .   0.0
 *     front armhole notch (FAN)  . −15.8
 *     biceps line . . . Ch . . . . −17.7
 *     elbow line  . . . . . . . . . −38.6
 *     front sleeve length . . . . . −62.5
 *     sleeve length . . Slg  . . . −64.0
 *     back sleeve length  . . . . . −65.5
 *
 * ---------------------------------------------------------------------------
 * THE DRAWINGS ARE VECTOR, NOT INK
 * ---------------------------------------------------------------------------
 * `Fundamentals_Menswear.pdf` stores its figures as **stroked paths**. There is no
 * scan here to threshold, no line width to find the centre of and no 1:6 to take on
 * trust: a drawn point is a coordinate. `scripts/muller-vector.py` is how it comes
 * out, and the frame is proven from the figure's own construction lines — shoulder
 * line to back sleeve length is 65.50 cm at 4.7253 pt/cm against a true 1:6's
 * 4.7244, and every other line then lands (the ¼-scye-plus-1 horizontal at 4.928,
 * the squared horizontal at 6.538, the elbow at 38.599, the sleeve length at 63.99).
 *
 * **The figure is drawn from the book's own chart**, Ac 55.0 — its S is at 11.552
 * and its sleeve width point at 23.114, where this draft measures the coat's armhole
 * for itself and lands both a little further back (`draft:table` prints the spans
 * side by side). So a drawn span is compared against this draft, never copied into it.
 *
 * ---------------------------------------------------------------------------
 * THE BACK OF THE CAP IS THREE POINTS, NOT ONE
 * ---------------------------------------------------------------------------
 * Step 4's last two sentences build it, and both are easy to read past:
 *
 *   *"Draw a slanted guideline for the lower sleeve curve and measure 2 cm along
 *   the guideline for the lower sleeve curve and square out to the right. Measure
 *   2.2 cm from the 1/4-scye-width-plus-1-cm point down to the horizontal line."*
 *
 * So: the guideline crosses the horizontal squared out from the ¼-scye-width-
 * plus-1-cm point; 2 cm back down it is `underCapBack`, and a horizontal is
 * squared out to the right from there; the 2.2 is **swung** from the
 * ¼-scye-width-plus-1-cm point onto *that* horizontal, which is `capBack`.
 *
 * The two are 6.4 cm apart here — fig. 6 draws 6.2, the coat's armhole arriving
 * 0.3 over the book's printed Ac and carrying through — and fig. 6 draws them as
 * what they are: the back corner of the **under** sleeve and the back corner of
 * the **upper**. The two hindarms above the elbow are separate edges off those
 * separate corners, and come out within 1.4 mm of each other over 60 cm, which is
 * what closes the seam.
 *
 * ---------------------------------------------------------------------------
 * AND THE CAP RUNS THROUGH THE NOTCH, NOT FROM IT
 * ---------------------------------------------------------------------------
 * FAN is a mark **on** the cap. Both cap lines are drawn from it — the sleeve cap
 * line up and back, the lower sleeve line down and back — and both carry on below
 * it to the two forearm seams, which figs. 5 and 6 cut at the biceps line. Step 6
 * is how the upper sleeve gets its stretch below the notch: *"Copy the lower
 * sleeve line, mirror it and transfer it outward to the front sleeve seam."*
 *
 * ---------------------------------------------------------------------------
 * THE SLEEVE CAP IS THE DRAWING'S OWN LINE
 * ---------------------------------------------------------------------------
 * Steps 4 and 5 name a string of guidelines — *"over S"*, *"below 1/3"*, *"along
 * line up to 1/2"*, *"intersection"* — and then say *"Draw the sleeve cap line and
 * the lower sleeve line as shown in the illustration."* Since the illustration is
 * vector, *"as shown"* is a list of coordinates, and the upper cap is drawn from
 * them: `twoPieceSleeveCap.ts`, anchored on every point the book names on that run.
 *
 * That settles four readings the raster's ink could not — the cap
 * passes **through** S rather than over it, its crown is **back** of S, it runs
 * 0.22 **below** the first third rather than through it, and it is **hollow**
 * between the forearm corner and the notch, which is step 6.
 *
 * The **lower sleeve line** is drawn the same way, for the same reason: a clothoid
 * between the same two corners came out symmetric where the drawing is deepest at
 * 36 % of the run, and the two were 0.65 cm apart at the worst of it.
 *
 * ---------------------------------------------------------------------------
 * AND THE BOOK'S OTHER CLOSING CHECK: THE SEAM TRANSITIONS
 * ---------------------------------------------------------------------------
 * Page 95 again: *"Cut out the pattern pieces, join them at the seams and check the
 * seam transitions."* It draws both — **1 Front Sleeve Seam** and **2 Upper Sleeve
 * Seam**, this book's names for the forearm and the hindarm — with `blend` written
 * beside the cap on each. `twoPieceSleeveJoins.ts` is that step, and the viewer lays
 * the two halves against each other along either seam.
 *
 * The cap turns **6.5°** at the front sleeve seam here and **1.1°** at the upper
 * sleeve seam, where fig. 6's own two lines turn 7.94° and 3.56°. The front corner
 * is most of the drawing's; the back one is a third of it, and why is on the
 * tailor's list.
 *
 * ---------------------------------------------------------------------------
 * AND THE BOOK'S OWN CAP-EASE CHECK CLOSES
 * ---------------------------------------------------------------------------
 * Page 95 asks for it: *"Verify the sleeve cap ease. It should amount to 5 - 8 %
 * for industrial manufacturing and 7 - 10 % for bespoke tailoring."*
 *
 * The two cap lines here come to **60.0 cm** against an armhole of 55.3, which is
 * **8.5 %** — inside the bespoke range, and over the industrial one. It is the
 * drawing's own figure to a third of a point: fig. 6's two cap lines measure
 * **59.54 cm** off the vector against the chart's own Ac of 55.0, which is 8.25 %.
 *
 * That number is the check on everything above it. Read the 2.2 as a plumb drop and
 * the back of the cap grows; end both cap lines at the notch instead of running
 * them to the forearm seams and it shrinks; spline the notch-to-halfway stretch
 * instead of drawing it straight and it grows by a point and a half. Any of those
 * on its own moves the ease, so `draft:table` prints it.
 */

import type { Point } from '../../geom/types';
import { validateMullerJacket, type MullerJacketMeasures } from '../mullerMeasures';
import { along, at, down, halfway, normalTo, onHorizontal, onLineAtY, right, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import type {
  DraftCtx as GenericDraftCtx,
  DraftPoints as GenericDraftPoints,
  PointDef as GenericPointDef,
} from '../engine';
import type { SeamFigure, SeamTuning } from '../figures';
import { MULLER_JACKET_EXAMPLE_MEASURES, deriveMullerJacket } from './basicJacket';
import { mullerJacketArmhole, type MullerJacketArmhole } from './jacketPieces';

export type MullerSleevePointId =
  // the frame, step 1
  | 'A' | 'bicepsCentre' | 'FAN' | 'elbowCentre' | 'slgEnd' | 'frontLengthCentre' | 'backLengthCentre'
  // the two folds, step 2
  | 'foldElbow' | 'foldHem' | 'backFoldHem' | 'backFoldElbow' | 'widthTop'
  // the cap's frame, steps 3-4
  | 'quarterSwPlus1' | 'S' | 'halfFront' | 'backThird' | 'slantHalf'
  | 'lowerGuideFoot' | 'guideAtQuarterSw' | 'underCapBack' | 'capBack'
  // the two front seams, step 3
  | 'upperFrontTop' | 'upperFrontElbow' | 'upperFrontHem'
  | 'underFrontTop' | 'underFrontElbow' | 'underFrontHem'
  // the vent and its buttons, p. 95
  | 'ventTop' | 'ventButtonLower' | 'ventButtonMiddle' | 'ventButtonUpper';

/**
 * The sleeve measurement chart on p. 91 — four rows of it derived from the
 * jacket's finished armhole rather than from the body.
 */
export interface MullerSleeveDerived {
  /** Ah: the front armhole height plus the back armhole height, measured on the coat. */
  readonly armholeHeight: number;
  /** Ac: the armhole circumference, walked round the coat's three armhole edges. */
  readonly armholeCircumference: number;
  /** Ch = ½ Ah − (1/10 of ½ Ah + 1.5 to 2.5 cm). */
  readonly capHeight: number;
  /** Slw = ½ Ac + 0 to 1 cm. */
  readonly sleeveWidth: number;
  /** Sw, the coat's scye width — *"you will find the scye width measurement in the measurement chart of the basic suit jacket block"*. */
  readonly scyeWidth: number;
  /** SlHw: the finished hem width. A style figure — the chart prints it with no calculation beside it. */
  readonly hemWidth: number;
}

export type DraftCtx = GenericDraftCtx<MullerSleevePointId, MullerJacketMeasures, MullerSleeveDerived>;
export type PointDef = GenericPointDef<MullerSleevePointId, MullerJacketMeasures, MullerSleeveDerived>;
export type MullerSleevePoints = GenericDraftPoints<MullerSleevePointId>;

// ---------------------------------------------------------------------------
// JUDGEMENT CALLS
// ---------------------------------------------------------------------------

/**
 * SlHw, the sleeve hem width: **30 cm**. READ off the chart on p. 91, which
 * prints it with **no calculation beside it** — unlike every other row there. So
 * it is a taken or chosen figure and not a derived one, and it belongs to the
 * style rather than to the body. Listed for the tailor.
 */
export const SLEEVE_HEM_WIDTH = 30.0;

/**
 * Ch = ½ Ah − (1/10 of ½ Ah **+ 1.5 cm to 2.5 cm**). READ as **2.0**, the middle:
 * the chart's 17.7 = 21.9 − 2.19 − 2.01. The book explains the range rather than
 * giving a rule — *"The greater the amount, the shorter the sleeve cap height
 * which can either result in a wider sleeve or less sleeve cap ease… Deduct less
 * to achieve a more formal sleeve with a higher sleeve cap."*
 */
export const CAP_HEIGHT_DEDUCTION = 2.0;

/**
 * Slw = ½ Ac **+ 0 cm to 1 cm**. READ as **0.5**, the middle: the chart's 28.0 =
 * 27.5 + 0.5. *"Both measurements should always be varied in proportion to each
 * other"* — so this and `CAP_HEIGHT_DEDUCTION` move together.
 */
export const SLEEVE_WIDTH_EASE = 0.5;

/** *"From the sleeve length, measure 1.5 cm up and down for the front and back sleeve length."* Stated flat. */
export const SLEEVE_LENGTH_SPLIT = 1.5;

/** *"Taper the front sleeve 1.5 cm at the elbow line."* Stated flat, and figs. 2 and 6 draw it to 0.01. */
export const FRONT_TAPER_AT_ELBOW = 1.5;

/**
 * *"Determine the position of the elbow line as shown in the illustration"* —
 * fig. 1's own `½ − 1.5` and `½ + 1.5`: halfway between the biceps line and the
 * front sleeve length, then **1.5 cm up**. Read off the figure, since the text
 * gives no figure at all, and confirmed at 38.599 cm below the shoulder line on
 * fig. 6's own vector.
 */
export const ELBOW_ABOVE_HALFWAY = 1.5;

/**
 * *"Measure the same distance plus 4 cm to 5 cm on the elbow line from the sleeve
 * fold to the right."* READ as **4.5**, the middle: it puts the back sleeve fold
 * at 21.00 on the elbow line where fig. 6 draws 21.02.
 */
export const BACK_FOLD_AT_ELBOW_ADD = 4.5;

/** *"measure ¼ scye width minus 2 cm from the cap height upward"* — FAN, the front armhole notch. Stated flat; fig. 1 labels the result `1,9`. */
export const FAN_DEDUCTION = 2.0;

/** *"measure ¼ scye width plus 1 cm"*, squared down from the sleeve width point. Stated flat; fig. 3 labels the result `4.9`. */
export const QUARTER_SW_ADD = 1.0;

/**
 * *"Measure 2.2 cm from the 1/4-scye-width-plus-1-cm point down to the horizontal
 * line."* Stated flat — and it is a **swing**, not a plumb drop: the tape is held
 * at the ¼-scye-width-plus-1-cm point and swung down until it crosses the
 * horizontal step 4 has just squared out to the right, exactly as *"measure the
 * sleeve width … diagonally to the original line"* is swung two steps earlier.
 *
 * Settled outright by fig. 6's vector, which draws the swing as its own two-point
 * line: **(23.114, −4.928) to (24.613, −6.538)**, whose length is **2.200**. Read
 * as a plumb drop the corner would sit at the sleeve width point's own x, 1.5 cm
 * forward of where the figure puts it.
 */
export const CAP_BACK_SWING = 2.2;

/**
 * *"measure 2 cm along the guideline for the lower sleeve curve and square out to
 * the right"* — from where that guideline crosses the ¼-scye-width-plus-1-cm
 * horizontal. Stated flat.
 *
 * The horizontal it squares out is what `CAP_BACK_SWING` lands on, and its own
 * left-hand end is where the **under** sleeve's cap stops. Fig. 5 draws the
 * crossing at 19.48 and the squared point at 18.29, where this draft puts both
 * about 0.15 further back — the coat's armhole running 0.3 over the chart's Ac, and
 * every span at the back of the cap taking a share of it.
 */
export const LOWER_GUIDE_STEP = 2.0;

/** *"For the front sleeve seam measure 2 cm from the front sleeve fold to the outside and inside."* Stated flat, and figs. 3–6 draw both to 0.05. */
export const FRONT_SEAM_OFFSET = 2.0;

/** *"Mark the sleeve vent 9 cm long for the three buttons."* Stated flat; fig. 8 draws the vent line 9.00 long. */
export const VENT_LENGTH = 9.0;

/**
 * The three vent buttons — *"Mark the button positions as shown."*
 *
 * So the placement is the figure's, and p. 95 is one of the pages whose vector is
 * dead true at 1:6 (the vent line itself comes out at 9.00 against the text's 9).
 * Two of the three numbers are printed on it and the third is not:
 *
 * | | label | drawn |
 * | --- | --- | --- |
 * | lowest button, up the hindarm seam from the hem | `3.5` | 3.45 |
 * | spacing | `1.5` | 1.505, 1.505 |
 * | **in from the hindarm seam** | *none* | **1.20** at all three |
 *
 * The last is **TRACED**, not read: the page dimensions the vent and the spacing
 * and leaves the stand-off to the drawing. Listed for the tailor.
 */
export const VENT_BUTTON_FROM_HEM = 3.5;
export const VENT_BUTTON_SPACING = 1.5;
export const VENT_BUTTON_FROM_SEAM = 1.2;

/**
 * Where the foot of step 4's *"slanted guideline for the lower sleeve curve"*
 * sits: on the **biceps line**, `10.1` cm out. The sentence names no anchor at
 * either end, and everything downstream of it hangs off its slope — the squared
 * horizontal, the under sleeve's back corner, and through the 2.2 the upper's.
 *
 * READ, off fig. 6's own vector, which draws the guideline as a single two-point
 * line: **(23.114, 0) to (10.054, −17.699)**. So it runs dead straight through the
 * sleeve width point and stops on the biceps line, and its foot is at 10.054 in a
 * figure whose biceps line is at 17.699. Carried onto this draft's own 17.757 at
 * the drawing's slope the foot is 10.12, which is the 0.02 this constant is out by.
 */
export const LOWER_GUIDE_AT_BICEPS = 10.1;

// ---------------------------------------------------------------------------
// THE SHAPE FIGURES — what is left of them. "As shown in the illustration" is
// the whole of what the book says about the cap, and the illustration is VECTOR:
// `twoPieceSleeveCap.ts` draws the upper cap off the drawing's own coordinates,
// so the amount it stands over S is not a figure any more. These three still are.
// ---------------------------------------------------------------------------

/**
 * How far the **upper** sleeve's hindarm seam bows off its own chord between the
 * cap and the elbow: **0.55 cm**, toward the back.
 *
 * *"Draw the upper sleeve seams slightly curved as shown."* GUESSED. Fig. 6 puts
 * it 0.50 cm outside the straight line from its cap corner to the elbow at 20.9
 * cm down and 0.56 at 28.5.
 */
export const HINDARM_BOW: SeamFigure = {
  key: 'hindarmBow',
  label: 'Upper sleeve hindarm bow above the elbow',
  value: 0.55,
  min: 0,
  max: 1.2,
  step: 0.05,
  unit: 'cm',
  basis: 'guessed',
  why: 'Fig. 6 draws it 0.50 outside its chord at 20.9 cm down and 0.56 at 28.5. The book says only "slightly curved".',
};

/**
 * And the **under** sleeve's, which is the flatter of the two: **0.2 cm**.
 *
 * The two hindarms are separate edges above the elbow — they start at different
 * back corners (`capBack` and `underCapBack`) and meet at `backFoldElbow` — so
 * they are what makes the seam sewable: chords of 32.3 and 32.2 cm, and these two
 * bows keep them within a millimetre of each other. Fig. 6 draws the under's 0.33
 * outside its chord at 20.9 cm down and 0.10 at 28.5. GUESSED, on the same
 * *"as shown"*.
 */
export const UNDER_HINDARM_BOW: SeamFigure = {
  key: 'underHindarmBow',
  label: 'Under sleeve hindarm bow above the elbow',
  value: 0.2,
  min: 0,
  max: 1.2,
  step: 0.05,
  unit: 'cm',
  basis: 'guessed',
  why: 'Fig. 6 draws it 0.33 outside its chord at 20.9 cm down and 0.10 at 28.5 — flatter than the upper sleeve\'s.',
};

// ---------------------------------------------------------------------------

export function deriveMullerSleeve(m: MullerJacketMeasures): MullerSleeveDerived {
  const armhole: MullerJacketArmhole = mullerJacketArmhole(m);
  const halfHeight = armhole.height / 2;
  return {
    armholeHeight: armhole.height,
    armholeCircumference: armhole.circumference,
    capHeight: halfHeight - (halfHeight / 10 + CAP_HEIGHT_DEDUCTION),
    sleeveWidth: armhole.circumference / 2 + SLEEVE_WIDTH_EASE,
    scyeWidth: deriveMullerJacket(m).scyeWidth,
    hemWidth: SLEEVE_HEM_WIDTH,
  };
}

/**
 * The front sleeve fold at a height — the bent line the two forearm seams are
 * drawn parallel to. Above the elbow it runs `FAN`→`foldElbow`, which is the
 * stretch every caller here needs.
 */
function foldAt(fan: Point, foldElbow: Point, y: number): Point {
  return onLineAtY(fan, foldElbow, y);
}

/**
 * A vent button: `up` cm along the hindarm seam from the hem, then
 * `VENT_BUTTON_FROM_SEAM` in from it, square to the seam.
 *
 * The side is named by `foldHem` — the front fold's own hem corner — so it is the
 * inside of the sleeve whichever way the seam happens to be built.
 */
function ventButton(c: DraftCtx, up: number): Point {
  const hem = c.p('backFoldHem');
  const elbow = c.p('backFoldElbow');
  const on = along(hem, elbow, up);
  const n = normalTo(hem, elbow, on, c.p('foldHem'));
  return { x: on.x + n.x * VENT_BUTTON_FROM_SEAM, y: on.y + n.y * VENT_BUTTON_FROM_SEAM };
}

// ---------------------------------------------------------------------------
// THE DRAFT
// ---------------------------------------------------------------------------

export const MULLER_SLEEVE_POINTS: readonly PointDef[] = [
  // -- fig. 1: the frame ------------------------------------------------------
  {
    id: 'A',
    part: 'frame',
    book: 'Draw the sleeve pattern on a vertical baseline. From the starting point (A), measure the sleeve cap height and the sleeve length downward.',
    reading: 'The origin, at the top of the vertical baseline and on the shoulder line. Everything is measured down from here.',
    resolve: () => at(0, 0),
  },
  {
    id: 'bicepsCentre',
    part: 'frame',
    book: 'From the starting point (A), measure the sleeve cap height and the sleeve length downward. … Square out to the right from all points.',
    reading: 'The **biceps line** on the baseline, Ch below A. Ch is derived from the coat\'s own armhole height, not from the body.',
    resolve: (c) => down(c.p('A'), c.d.capHeight),
  },
  {
    id: 'FAN',
    part: 'frame',
    book: 'For the front armhole notch measure ¼ scye width minus 2 cm from the cap height upward (you will find the scye width measurement in the measurement chart of the basic suit jacket block).',
    reading: 'The **front armhole notch**, 1.925 above the biceps line on the baseline. It is matched to the coat\'s own FAN, which is ¼ Sw minus **1** — the two deductions differ and both are printed.',
    resolve: (c) => up(c.p('bicepsCentre'), c.d.scyeWidth / 4 - FAN_DEDUCTION),
  },
  {
    id: 'slgEnd',
    part: 'frame',
    book: 'measure the sleeve cap height and the sleeve length downward',
    reading: 'The sleeve length on the baseline. Not an edge of anything: the two hems are 1.5 either side of it.',
    resolve: (c) => down(c.p('A'), c.m.sleeveLength),
  },
  {
    id: 'frontLengthCentre',
    part: 'frame',
    book: 'From the sleeve length, measure 1.5 cm up and down for the front and back sleeve length.',
    reading: 'The **front** sleeve length, 1.5 above the sleeve length — the level the front sleeve fold reaches the hem at.',
    resolve: (c) => up(c.p('slgEnd'), SLEEVE_LENGTH_SPLIT),
  },
  {
    id: 'backLengthCentre',
    part: 'frame',
    book: 'From the sleeve length, measure 1.5 cm up and down for the front and back sleeve length.',
    reading: 'The **back** sleeve length, 1.5 below it — the level the back sleeve fold reaches the hem at. The 3 cm between them is what slopes the hem.',
    resolve: (c) => down(c.p('slgEnd'), SLEEVE_LENGTH_SPLIT),
  },
  {
    id: 'elbowCentre',
    part: 'frame',
    book: 'Determine the position of the elbow line as shown in the illustration.',
    reading:
      'The **elbow line**. The text gives no figure; fig. 1 gives two — `½ − 1.5` from the biceps line and `½ + 1.5` on to the front sleeve length — so it is halfway between those two, raised 1.5. 38.63 below the shoulder line, where fig. 6\'s own vector draws 38.599 — the drawing works from the chart\'s cap height of 17.7 and this draft from the coat\'s own 17.76.',
    resolve: (c) =>
      up(halfway(c.p('bicepsCentre'), c.p('frontLengthCentre')), ELBOW_ABOVE_HALFWAY),
  },

  // -- fig. 2: the two folds --------------------------------------------------
  {
    id: 'foldElbow',
    part: 'upper sleeve',
    book: 'Taper the front sleeve 1.5 cm at the elbow line and draw the front sleeve fold.',
    reading: 'The **front sleeve fold** at the elbow, 1.5 toward the back of the baseline. The fold is a bent line: baseline at the notch, 1.5 out at the elbow, back on the baseline at the hem.',
    resolve: (c) => right(c.p('elbowCentre'), FRONT_TAPER_AT_ELBOW),
  },
  {
    id: 'foldHem',
    part: 'upper sleeve',
    book: 'Taper the front sleeve 1.5 cm at the elbow line and draw the front sleeve fold.',
    reading:
      'Where the front sleeve fold reaches the hem — **back on the baseline**, at the front sleeve length. Fig. 6 settles it: the fold measures 1.30 at 42 cm down, 0.78 at 50 and 0.29 at 58, which is a straight run from 1.5 at the elbow to 0 here.',
    resolve: (c) => at(0, c.p('frontLengthCentre').y),
  },
  {
    id: 'backFoldHem',
    part: 'upper sleeve',
    book: 'Measure and mark ½ hem width diagonally from the front to the back sleeve length.',
    reading: 'The **back sleeve fold** at the hem: ½ SlHw = 15 swung from the front fold\'s hem onto the back sleeve length line. Fig. 6 puts it at 14.77 where this gives 14.70.',
    resolve: (c) => onHorizontal(c.p('foldHem'), c.p('backLengthCentre').y, c.d.hemWidth / 2),
  },
  {
    id: 'backFoldElbow',
    part: 'upper sleeve',
    book: 'Measure the same distance plus 4 cm to 5 cm on the elbow line from the sleeve fold to the right. Draw the back sleeve fold from this point to the hem.',
    reading: 'The back sleeve fold at the elbow: ½ SlHw + 4.5 from the front fold. 21.00 computed, 21.02 drawn.',
    resolve: (c) => right(c.p('foldElbow'), c.d.hemWidth / 2 + BACK_FOLD_AT_ELBOW_ADD),
  },
  {
    id: 'widthTop',
    part: 'frame',
    book: 'Measure the sleeve width from the front sleeve notch diagonally to the original line.',
    reading:
      'Where the sleeve width, swung from the notch, meets the **shoulder line** — *"the original line"* being the one A sits on. This is the far end of the sleeve height line, and everything in the cap is divided along it. Fig. 6\'s vector draws 23.11 and the chart\'s own Ac of 55.0 gives 23.13; this draft measures the coat\'s armhole for itself, 0.3 over the chart\'s, and so lands a little behind both — and every span at the back of the cap carries that on (`draft:table`\'s rows against the engraving).',
    resolve: (c) => onHorizontal(c.p('FAN'), c.p('A').y, c.d.sleeveWidth),
  },

  // -- fig. 3: the divisions of the sleeve height line -----------------------
  {
    id: 'quarterSwPlus1',
    part: 'frame',
    book: 'Square down from the intersection of the sleeve width and the sleeve height and measure ¼ scye width plus 1 cm. Square out to the left from this point.',
    reading: 'Squared down from `widthTop` by ¼ Sw + 1 = 4.925, which fig. 3 labels `4.9`. The back of the cap is built off it.',
    resolve: (c) => down(c.p('widthTop'), c.d.scyeWidth / 4 + QUARTER_SW_ADD),
  },
  {
    id: 'S',
    part: 'frame',
    book: 'Mark the shoulder point at 1/2 of the sleeve height line.',
    reading: 'The **shoulder point**, halfway along the sleeve height line. The cap passes **through** it: fig. 6\'s vector has a knot at S, on the shoulder line at y 0.000, which is what *\"over S\"* turns out to mean. Its vertical is drawn at 11.552; this draft\'s is half its own sleeve height line, a little further back for the same reason `widthTop` is.',
    resolve: (c) => halfway(c.p('A'), c.p('widthTop')),
  },
  {
    id: 'halfFront',
    part: 'frame',
    book: 'Mark the halfway point on the front half of the sleeve height line.',
    reading: 'Halfway along A→S. The **slanted front guideline** runs from here down to the notch.',
    resolve: (c) => halfway(c.p('A'), c.p('S')),
  },
  {
    id: 'backThird',
    part: 'frame',
    book: 'mark the first third of the back part of the sleeve height line',
    reading: 'The first third of S→`widthTop`. The cap passes **below** it — fig. 5\'s own label, and fig. 6\'s vector puts the drawn cap 0.22 under it. A guideline the run goes under, not a point it goes through, which is why nothing is anchored here.',
    resolve: (c) => along(c.p('S'), c.p('widthTop'), (c.p('widthTop').x - c.p('S').x) / 3),
  },
  {
    id: 'slantHalf',
    part: 'frame',
    book: 'Mark the halfway point on the slanted front guideline and draw another guideline from the halfway point to the shoulder point (S).',
    reading: 'Halfway down the slanted front guideline. The cap runs *"along line up to 1/2"* — up the guideline this far — before it turns for the shoulder point.',
    resolve: (c) => halfway(c.p('halfFront'), c.p('FAN')),
  },
  {
    id: 'lowerGuideFoot',
    part: 'frame',
    book: 'Draw a slanted guideline for the lower sleeve curve',
    reading:
      'The **foot** of that guideline, on the biceps line. The sentence anchors it nowhere, and fig. 6\'s own vector draws it as one two-point line from the sleeve width point down to (10.054, −17.699) — so both ends are read, and `LOWER_GUIDE_AT_BICEPS` is the drawing\'s foot carried onto this draft\'s own biceps line.',
    resolve: (c) => at(LOWER_GUIDE_AT_BICEPS, c.p('bicepsCentre').y),
  },
  {
    id: 'guideAtQuarterSw',
    part: 'frame',
    book: 'Square out to the left from this point.',
    reading:
      'Where that guideline crosses the horizontal squared out from the ¼-scye-width-plus-1-cm point. The 2 cm of the next instruction is stepped off from here. Fig. 6\'s vector draws the crossing at 19.48; this draft\'s is its coordinate, a little further back for the same reason `widthTop` is.',
    resolve: (c) => onLineAtY(c.p('lowerGuideFoot'), c.p('widthTop'), c.p('quarterSwPlus1').y),
  },
  {
    id: 'underCapBack',
    part: 'under sleeve',
    book: 'measure 2 cm along the guideline for the lower sleeve curve and square out to the right',
    reading:
      'Two centimetres back down the guideline from that crossing — and the point the squared horizontal is drawn through. It is also where the **under** sleeve\'s cap stops: fig. 6 draws its back corner here, at 18.29 on its own vector, and its hindarm running down from it. This draft\'s is its coordinate, a little further back for the same reason `widthTop` is.',
    resolve: (c) => along(c.p('guideAtQuarterSw'), c.p('lowerGuideFoot'), LOWER_GUIDE_STEP),
  },
  {
    id: 'capBack',
    part: 'upper sleeve',
    book: 'Measure 2.2 cm from the 1/4-scye-width-plus-1-cm point down to the horizontal line. … draw to intersection',
    reading:
      'The **upper** sleeve\'s back corner — the *"intersection"* fig. 4 labels. The 2.2 is swung from the ¼-scye-width-plus-1-cm point onto the horizontal `underCapBack` sits on, not dropped plumb: fig. 5 puts the corner 1.53 out and 1.58 down from that point, which is 2.20 on the diagonal. Fig. 6\'s vector draws it at 24.61; this draft\'s is its coordinate, a little further back for the same reason `widthTop` is.',
    resolve: (c) => onHorizontal(c.p('quarterSwPlus1'), c.p('underCapBack').y, CAP_BACK_SWING),
  },
  // -- fig. 3: the two front seams -------------------------------------------
  {
    id: 'upperFrontTop',
    part: 'upper sleeve',
    book: 'For the front sleeve seam measure 2 cm from the front sleeve fold to the outside and inside. Draw the seams parallel to the fold line.',
    reading:
      'The **upper sleeve\'s** forearm corner, 2 cm outside the fold **at the biceps line**. The seams are 2 cm off the fold at every height — fig. 6 draws the pair at −1.77 and 2.13 against a fold at 0.32 at 20.9 cm down — and the height is the cap\'s, not the seam\'s: figs. 5 and 6 both run the forearm seams up until the cap lines cut them, which happens at the biceps line (fig. 6 draws −17.66, the biceps line is at −17.76).',
    resolve: (c) => at(foldAt(c.p('FAN'), c.p('foldElbow'), c.p('bicepsCentre').y).x - FRONT_SEAM_OFFSET, c.p('bicepsCentre').y),
  },
  {
    id: 'upperFrontElbow',
    part: 'upper sleeve',
    book: 'Draw the seams parallel to the fold line.',
    reading: 'The upper sleeve\'s forearm seam at the elbow — the fold\'s own bend carried 2 cm outward.',
    resolve: (c) => at(c.p('foldElbow').x - FRONT_SEAM_OFFSET, c.p('foldElbow').y),
  },
  {
    id: 'upperFrontHem',
    part: 'upper sleeve',
    book: 'At the hem, square out to the left and right from the front sleeve fold and mark the length at the upper sleeve and under sleeve.',
    reading: 'The upper sleeve\'s forearm corner at the hem, squared out 2 cm from the fold.',
    resolve: (c) => at(c.p('foldHem').x - FRONT_SEAM_OFFSET, c.p('foldHem').y),
  },
  {
    id: 'underFrontTop',
    part: 'under sleeve',
    book: 'measure 2 cm from the front sleeve fold to the outside and inside',
    reading:
      'The **under sleeve\'s** forearm corner, 2 cm inside the fold at the biceps line, where the lower sleeve line cuts the seam. 2.13 here, and fig. 6 draws 2.13. Its height is the same reading as `upperFrontTop`\'s: fig. 6 puts it 0.3 above the biceps line, which is the whole of the disagreement.',
    resolve: (c) => at(foldAt(c.p('FAN'), c.p('foldElbow'), c.p('bicepsCentre').y).x + FRONT_SEAM_OFFSET, c.p('bicepsCentre').y),
  },
  {
    id: 'underFrontElbow',
    part: 'under sleeve',
    book: 'Draw the seams parallel to the fold line.',
    reading: 'The under sleeve\'s forearm seam at the elbow.',
    resolve: (c) => at(c.p('foldElbow').x + FRONT_SEAM_OFFSET, c.p('foldElbow').y),
  },
  {
    id: 'underFrontHem',
    part: 'under sleeve',
    book: 'At the hem, square out to the left and right from the front sleeve fold and mark the length at the upper sleeve and under sleeve.',
    reading: 'The under sleeve\'s forearm corner at the hem.',
    resolve: (c) => at(c.p('foldHem').x + FRONT_SEAM_OFFSET, c.p('foldHem').y),
  },

  // -- p. 95: the vent and its three buttons ---------------------------------
  {
    id: 'ventTop',
    part: 'upper sleeve',
    book: 'Mark the sleeve vent 9 cm long for the three buttons.',
    reading:
      'The top of the vent, 9 cm up the **hindarm seam** from the hem — the seam being the back sleeve fold, which both halves are drafted on, so the one vent serves both as the book draws it on both. Fig. 8 draws the vent as its own two-point line off the hem corner it labels `Pp`, 9.00 long and leaning 13.1° off plumb where this seam leans 13.2°.',
    resolve: (c) => along(c.p('backFoldHem'), c.p('backFoldElbow'), VENT_LENGTH),
  },
  {
    id: 'ventButtonLower',
    part: 'upper sleeve',
    book: 'Mark the button positions as shown.',
    reading:
      'The **lowest of the three vent buttons**: 3.5 cm up the hindarm seam from the hem, and `VENT_BUTTON_FROM_SEAM` in from it. Fig. 8\'s `3.5` is the drawn dimension and its own vector puts the button 3.45 up. The buttons run **parallel to the seam**, not up the grainline — all three measure 1.20 off the seam in that figure, where a plumb line would drift.',
    resolve: (c) => ventButton(c, VENT_BUTTON_FROM_HEM),
  },
  {
    id: 'ventButtonMiddle',
    part: 'upper sleeve',
    book: 'Mark the button positions as shown.',
    reading: 'The middle vent button, one 1.5 cm spacing above the lowest. Fig. 8\'s label reads `1.5` and its three drawn centres sit 1.505 apart.',
    resolve: (c) => ventButton(c, VENT_BUTTON_FROM_HEM + VENT_BUTTON_SPACING),
  },
  {
    id: 'ventButtonUpper',
    part: 'upper sleeve',
    book: 'Mark the button positions as shown.',
    reading: 'The top vent button, two spacings above the lowest — 6.5 up the seam, so the three sit inside the vent\'s 9 with 2.5 to spare above.',
    resolve: (c) => ventButton(c, VENT_BUTTON_FROM_HEM + 2 * VENT_BUTTON_SPACING),
  },
];

export function draftMullerSleeve(
  m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES,
  tuning?: SeamTuning,
): { points: MullerSleevePoints; d: MullerSleeveDerived } {
  const problems = validateMullerJacket(m);
  if (problems.length > 0) {
    throw new Error(`draftMullerSleeve: ${problems.join('; ')}`);
  }
  const d = deriveMullerSleeve(m);
  return { points: resolvePoints(MULLER_SLEEVE_POINTS, m, d, 'draftMullerSleeve'), d };
}
