/**
 * The Lounge Jacket — MTOC Vol. I, Diagram 15, pp. 95–97 — as a reviewable table of
 * points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as printed, `reading:` in plain English,
 * `resolve:` in code. Correct a `reading` and its `resolve` together, never one alone.
 * `npm run draft:table:lounge-jacket` prints them beside the coordinates they produce,
 * which is the form to check against the engraving.
 *
 * ---------------------------------------------------------------------------
 * THIS PLATE MEASURES TRUE
 * ---------------------------------------------------------------------------
 * CLAUDE.md's standing rule is that *"the English engravings are not evidence for
 * absolute distances"* — good for directions and for ratios along one line, and nothing
 * more. **Diagram 15 is an exception, and it is proved rather than assumed.** The middle
 * column is measured against a frame taken from two spans the construction fixes (0→1
 * vertically, 1→22 horizontally), 98.94 px/in on the 600 dpi render of the 338-page
 * scan. The last column is the committed frame, `diagram-15-frame.json` — a fit to 44
 * landmarks at 99.22 px/in across and 99.11 down — applied to the dots in
 * `landmarks.json`:
 *
 * | span | book | 98.94 frame | committed frame |
 * | --- | --- | --- | --- |
 * | 7 from 0 (⅙ working + ¼) | 3¼″ | 3.13″ | 3.11″ |
 * | 11 from 1 (⅓ chest scale) | 6″ | 5.85″ | 5.84″ |
 * | 20 from 11 (¼ chest scale) | 4½″ | 4.57″ | 4.54″ |
 * | 21 from 20 | 2¼″ | 2.09″ | 2.11″ |
 * | 23 from 21 (⅙ working + ½) | 3½″ | 3.57″ | 3.56″ |
 * | 36 from 21 | ½″ | 0.56″ | 0.55″ |
 * | 41 below the chest line | 3″ | 2.87″ | 2.83″ |
 * | 41 from the centre line | 1½″ | 1.53″ | 1.57″ |
 * | the waist line below 0 | 16¾″ | 16.75″ | 16.72″ |
 * | the bottom line below 0 | 29½″ | 29.55″ | 29.53″ |
 *
 * Ten spans, none out by more than 0.17in on either frame and most by under a tenth. So
 * on this page a **drawn distance is evidence**, as it is on Müller's 1:6 figures and on
 * the other plates CLAUDE.md lists as holding their scale. The drawn figures quoted in
 * the readings below are the 98.94 frame's. Every direction below that the text leaves
 * open is settled by measuring the plate, and each says so; the same measurements settle
 * the two darts, the lapel width and the collar-stand direction — see the source README.
 *
 * It does read consistently **small** by about 0.15in through the middle of the chest
 * line while landing exactly on 1 and on 22, so the residual is the engraver's and not a
 * scale error. Anything inside ~0.2in is agreement here; anything past ~0.4in is a
 * finding.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here, and the frame is the waistcoat's: the
 * origin is the book's own point **0** at the top of the back construction line, the
 * draft builds **downward**, so every y below the top line is negative. x runs from the
 * centre back toward the front, so x is positive throughout and the back is at the left.
 *
 * Heights, for orientation:
 *
 *     8 . . . . . . the back neck point      y = +¾″, the one point above the top line
 *     0 . . . . . . the top line             y = 0
 *     9 . . . . . . ¼ of 0→1
 *     10  . . . . . the across-back line     ½ of 0→1
 *     1, 11–12, 20–23, 36  . . the chest line   ½ working scale below the top line
 *     2, 5, B, 30–33, E, 38–39 . the waist line  natural waist + ¼″ below the top line
 *     3, D, 19, 34  . . the seat line         8″ below the waist line
 *     4, 6, C, F, 31, M . . the bottom line   full length + ½″ below the top line
 *
 * ---------------------------------------------------------------------------
 * THE FIGURE AT 7, AND HOW IT IS SETTLED
 * ---------------------------------------------------------------------------
 * p. 95 reads *"7 from 0 is ⅙ working scale plus ¼″"* — 3¼in on the book's own 36in
 * chest. The stacked fraction blurs in both scans and can be taken for a ⅛, which
 * drafts 2½in. The tailor, on the same line: *"7 is 1/6 scale plus 1/4. when you can't
 * read something clearly, try crossreferencing it with other similar drafts."*
 *
 * **Four things say ⅙, and the two cheapest need no measurement:**
 *
 * - **Another draft in this repo prints the same instruction.** A First Course in
 *   Gentlemen's Garment Cutting — MTOC's own house, twenty years on — sets its
 *   waistcoat's back neck as *"5 from 0 is 1/6 working scale plus ¼in."*, word for word
 *   and fraction for fraction. MTOC's own waistcoat takes ⅙ working scale plus ½in. **⅙
 *   is what this system uses for a neck width, and ⅛ appears nowhere in either book.**
 *   One search of files already transcribed here.
 * - **26 lands in front of 20.** At ⅛ the forepart's shoulder point sits further back
 *   than the bottom of the armhole, which no coat does. A comparison between two numbers
 *   the draft already produces, and `test/draft/loungeJacket.test.ts` pins it.
 * - **The shoulder seam.** At ⅛ the back shoulder is 6¾in on a 36in chest, which is
 *   long; at ⅙ it is 6.06in against a drawn 5.83in.
 * - **The engraving draws 3.13in.** At ⅙ the draft lands 0.12in from that, inside this
 *   plate's own scatter; at ⅛ it is 0.63in out, three times the plate's next-worst span.
 *
 * `docs/mistakes.md` §12h carries it as a kind of mistake rather than as this draft's.
 *
 * ---------------------------------------------------------------------------
 * WHICH SCALE
 * ---------------------------------------------------------------------------
 * Two scales, both off the chest, **equal at the 36″ chest the book works** — see
 * `jacketMeasures.ts`, where that trap is set out. Unlike the waistcoat, this draft
 * names the scale every time it uses one, so no instruction here had to be argued from
 * theory. Every `reading` below says which it names.
 */

import { alterNeck, figureMoves, keepShoulder } from './figureVariations';
import type { Point } from '../../geom/types';
import { deriveJacket, type JacketDerived, type JacketMeasures, JACKET_SEAM_ALLOWANCE } from '../jacketMeasures';
import { along, at, dist, down, halfway, left, normalTo, rayMeetsLine, right, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { NOTCH_FROM_LAPEL_EDGE, lapelEdgeBelly } from '../lapel';
import { LOUNGE_JACKET_FIGURES } from './loungeJacketSeams';
import type { FlapFigures } from '../pockets';
import { frontEdgeMeetsHem } from './loungeJacketFromPlate';
import { hemPointF } from './loungeJacketSeams';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type JacketPointId =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20'
  | '21' | '22' | '23' | '24' | '25' | '26' | '27' | '28' | '29' | '30'
  | '31' | '32' | '33' | '34' | '35' | '36' | '37' | '38' | '39' | '40' | '41'
  | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'H' | 'M' | 'N'
  // Eleven ids this repo mints. Seven are on the style half of the forepart front — the
  // book draws them and gives a figure for two, but names none. SB shapes the scye. Three carry the "step"
  // and the balance mark, which the book describes in words and never letters.
  | 'FW' | 'FR' | 'LB' | 'LN' | 'LP' | 'NP' | 'RD' | 'SB' | 'SE' | 'SS' | 'BM';

export type DraftCtx = GenericDraftCtx<JacketPointId, JacketMeasures, JacketDerived>;
export type PointDef = GenericPointDef<JacketPointId, JacketMeasures, JacketDerived>;
export type JacketPoints = GenericDraftPoints<JacketPointId>;

// -- figures the book states -------------------------------------------------

/**
 * The **"step"**, ¼in, which this draft uses twice and which is the one device in it
 * that no other draft here has.
 *
 * *"17 from 12 is ¹⁄₁₂ working scale; mark out ¼″ to 18, as shown. Make a ¼″ 'step' at
 * this point for the seam."* and, on the forepart, *"Make a similar 'step' at the top of
 * the forepart side-seam."*
 *
 * It is the seam allowance made visible. The side seam carries ¼in, so the scye's own
 * end has to stand ¼in **outside** the line the side seam is drawn on, or the armhole
 * comes up short by a quarter inch on each piece once the seam is turned. Drawn, it is a
 * little horizontal jog at the top of the side seam, and the engraving draws both of
 * them plainly (0.36in and 0.27in against ¼in stated, which is two line-widths' worth of
 * ink on a quarter-inch feature).
 *
 * Equal to `JACKET_SEAM_ALLOWANCE` and stated separately on purpose: they are the same
 * quantity for a reason, and if a draft ever carried a different allowance on the side
 * seam the step would follow it.
 */
export const STEP = JACKET_SEAM_ALLOWANCE;

/**
 * How far below the step at 18 the **forepart's** scye ends: *"Shape the scye from 26
 * through 29 to 27 and on to ⅜″ below the 'step' on the back at 18."*
 *
 * The two scye ends do not meet on the paper, and they are not meant to. p. 97: *"The
 * extra length on the back between 18 and the balance mark is eased-in to the
 * forepart."* Sewn, 18 and the forepart's own scye end are the **same stitch**, and the
 * back's extra ⅜in is worked in over the two and a half inches down to the balance mark.
 * So the armhole is continuous across the side seam only once the pieces are joined —
 * flat, it has a ⅜in step in it, and that step is the ease.
 */
export const FORE_SCYE_BELOW_STEP = 0.375;

/** *"Place balance marks on back and forepart side-seams about 2½″ below the chest line"*. */
export const BALANCE_MARK_BELOW_CHEST = 2.5;

/** *"41 from the centre line is 1½″ and is 3″ below the chest line."* The top button, and the crease line's foot. */
const TOP_BUTTON_OUT = 1.5;
const TOP_BUTTON_BELOW_CHEST = 3;

/**
 * *"Draw a line from 41 to N, which is the amount of the collar-stand from 24—in this
 * case 1⅛″."*
 *
 * A **stated figure with an unstated direction**, and the two candidates are far apart:
 * the shoulder line 24→26 produced beyond 24 rises about 20°, and horizontal rises none.
 * The plate settles it — N's drawn dot is **1.22in forward of 24's and 0.06in above it**,
 * level to within the ink — and the tailor, reading the same engraving, reads it the
 * same way. So: horizontal.
 *
 * Both figures are the two dots' centroids on the committed frame. 24's dot is itself
 * drawn 0.15in forward of 23's vertical, where the draft squares 24 up, so N is 1.36in
 * forward of that vertical. Against 1⅛in stated either figure is inside a quarter inch,
 * and it barely matters: 41 and N move together, so the crease line comes out at −0.406
 * dx/dy on the book's figures against about −0.40 drawn. The text wins on the figure.
 */
const COLLAR_STAND = 1.125;

/**
 * How far above the waist line the two darts are suppressed.
 *
 * *"take out, a little above the waist line at 38"* — a figure the book withholds and
 * calls little. The tailor: *"a little above waist. maybe ¼″?"*, and the plate agrees
 * without having been asked: both darts' marked dots sit **0.29in** above the waist
 * line, and they sit at the same height as each other, so one figure serves both. (The
 * book says "a little above" only of 38 and says nothing at all about 39's height.)
 */
export const DART_ABOVE_WAIST = 0.25;

/** *"The front dart … is suppressed ½″ at 39."* Measured on the plate at 0.5in between the drawn sides. */
export const FRONT_DART_WIDTH = 0.5;

// -- figures the plate settles, because the text does not ---------------------

/**
 * How far **back of 23's vertical** the front dart's centre falls where it is
 * suppressed.
 *
 * The book places this dart in four words — *"located in line with 23"* — and the tailor
 * read them as a direction rather than a position: *"the dart is pointing to point 23.
 * it ends at about the height of the top button."* The plate says the same thing and
 * says it precisely. Its drawn centre line runs
 *
 *     (15.82, −12.62)   its upper point, against 41's height of −12
 *     (15.54, −16.46)   where it is suppressed, ¼in above the waist
 *     (15.37, −19.80)   where it closes, just above the pocket mouth
 *
 * and produced upward that line crosses the chest line at **x = 16.09** — where the
 * plate draws 23 at 16.09. It points at 23 to within the width of a dot, and it is not
 * squared down from it: at the waist it is 0.55in back.
 *
 * So the axis is fixed by two things — through 23, and this far back of it at the
 * suppression height — and the drawn ends then follow the tailor's two sentences: the
 * top at the top button's height, the bottom on the pocket mouth.
 */
const FRONT_DART_BACK_OF_23 = 0.55;

/**
 * The **gorge's end** — the notch — as an offset from 24, and pure style.
 *
 * The tailor, asked where the gorge stops: *"style. we will use a shaper to refine this
 * once you have a basic draft."* So these two numbers are placeholders with the drawing
 * behind them and nothing else: the plate puts the notch 3.31in forward of 24 and 2.65in
 * below it. They are inches rather than a fraction of a scale because a style figure that
 * pretended to scale would be a guess dressed as a reading.
 *
 * What is *not* style is the direction the gorge arrives in: *"Connect H and 24 and place
 * the angle of square at H as a guide line for shaping the gorge."* That guide is built
 * in `loungeJacketSeams.ts#gorge` and is the book's own.
 */



/**
 * The four figures the **lapel** hangs off, declared rather than written into the point
 * table — `figures.ts`, and the sliders in the viewer.
 *
 * Every one is style. Diagram 15 gives the crease line (*"Draw a line from 41 to N"*) and
 * then leaves the whole lapel at *"Shape the lapel and front edge, as shown"*, so all four
 * are measured off the engraving and none is settled by a sentence. The tailor said as
 * much when the draft was asked for — *"style. we will use a shaper to refine this once
 * you have a basic draft"* — which is what these are for.
 *
 * They move POINTS rather than a seam's shape, so the point table reads them through
 * `c.t` (see `engine.ts#DraftCtx`); the mirrored fold-over image and the cut front edge
 * then move together, which is the whole reason a lapel figure cannot be a seam figure.
 *
 * The book's own check on the result is the width: *"The width of the former in this case
 * is 4″ at the top."* It is a consequence of these four, not an input to them, and
 * `draft:table` prints what they give.
 */
export const LOUNGE_LAPEL_FIGURES: readonly SeamFigure[] = [
  {
    key: 'gorgeRun',
    label: 'the notch, in front of 24',
    value: 3.3,
    min: 1.5,
    max: 6,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate at 3.31in. Where the gorge stops and the lapel begins; the book gives the gorge its direction (the square at H) but never says where it ends',
  },
  {
    key: 'gorgeDrop',
    label: 'the notch, below 24',
    value: 2.65,
    min: 0.5,
    // 3.7 and no lower: past that the gorge cannot hold both the square at H and its own
    // declared hollow, which is the same ceiling the reefer's notch has for the same
    // reason. A notch that low is the reefer's model anyway.
    max: 3.7,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate. With the run above it this is the notch, and the two together are what the reefer (5.93, 3.91) and the hacking jacket (2.92, 3.19) move to change the model',
  },
  {
    key: 'lapelTopDrop',
    label: 'the lapel top, drop per inch of run',
    value: 0.176,
    min: 0,
    max: 0.5,
    step: 0.005,
    unit: 'x',
    basis: 'read',
    why: 'The notch line off the plate at 0.55in over 3.12in. A slope rather than a length, because what it fixes is the direction the lapel\'s top edge leaves the notch in; the point rides on it',
  },
  {
    key: 'lapelPointOut',
    label: 'the lapel point, out from 41\'s vertical',
    value: 0.25,
    min: 0,
    max: 1,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured: the drawing carries the front edge out to 22.53 at the lapel point against 22.28 at 41. Squaring the point up from 41 instead costs a quarter inch of width and makes the bow above it a shape no monotone curve can draw',
  },
];

/**
 * The lapel's top edge — the notch line — as a drop per inch of run, measured off the
 * plate at 0.55in over 3.12in.
 *
 * Style again, and the book's own check on it is the width: *"The width of the former in
 * this case is 4″ at the top."* Measured along this line from the crease line to the
 * front edge the plate gives **4.27in**, which is that figure; measured square to the
 * crease line it gives **3.56in**, which is not. The draft table prints both, because
 * the tailor's expectation was *"more like 3½″"* and the two readings of one sentence
 * are what separate the two answers.
 */


/**
 * How far the lapel point stands **out from 41's vertical**: ¼in, measured.
 *
 * The front edge is plumb from 41 down to the waist — both are 1½in out from the centre
 * line, and the book states both — but *above* 41 it is not: the drawing carries it out to
 * 22.72 at its fullest and brings it in to 22.53 at the lapel point, against 22.28 at 41.
 * Squaring the lapel point up from 41 instead cost a quarter inch of lapel width and made
 * the bow above it a shape no monotone curve can draw: a bow that returns to its own chord
 * *and* arrives parallel to it has to inflect.
 */



/**
 * Where the round **begins** on the way down the front edge, as an offset from the centre
 * line and up from the bottom line. Measured off the plate at (20.03, −27.99); this is
 * that, carrying the engraving's usual 0.17in of drift.
 *
 * It exists because the cutaway turns about 94° between the waist and the hem and a single
 * clothoid stretch caps at 90° — the same ceiling that put `SB` in the armhole. Splitting
 * it here rather than anywhere else is the drawing's doing: above this the edge is a long
 * gentle sweep and below it the round is tight, and one knot between the two lets each be
 * drawn with its curvature running out where it should.
 */
const ROUND_BEGINS_IN = 0.55;
const ROUND_BEGINS_UP = 1.5;

/**
 * How far **behind 34's vertical** the forepart's side seam ends: ¼in,
 * measured off the plate (34 drawn at 5.98, F at 5.73).
 *
 * The book never places F. Squaring it down from 34 — the counterpart of *"C, which is
 * immediately below 19"* on the back — is wrong, and the
 * shape is what says so rather than the quarter inch. **F below 34 makes 34 the seam's
 * leftmost point**, so the run has to arrive there plumb and then go plumb again to F, and
 * a curve that touches a vertical twice has either a flat between the touches or a bulge.
 * Either way there is a break at the hip, and the drawn seam has none: it eases from
 * 0.21in of lean per inch at the waist through 0.12 at 34 to 0.05 at the hem, and never
 * reaches plumb at all.
 *
 * This fixes F **across**; its height is the equal-length rule — see F's own record.
 */
const FOREPART_HEM_SET = 0.25;

/** *"37, which marks the centre of the pocket, is 9½″ up from M."* */
const POCKET_ABOVE_M = 9.5;

/**
 * How long the pocket mouth is. **Not in the book at all** — it gives the centre and
 * nothing else, and adds *"(Location of the pocket will, of course, depend upon the
 * height of the figure.)"*
 *
 * The tailor's standard: *"the standard hip pocket width is going to be 6 1/2″."* All
 * four of this chapter's plates draw it — the lounge's flap 6.46in from end to end, the
 * hacking's 6.37, the reefer's jets 6.59 and the dinner's 6.66 — so the figure is the
 * trade's and the engravings agree with it. Every MTOC coat here takes it.
 */
export const POCKET_MOUTH = 6.5;

/**
 * The flap, on the drafts that carry one, as the shape figures `pockets.ts` wants. Read
 * off Diagram 15's own flap, which the plate draws whole:
 *
 * | | drawn | here |
 * | --- | --- | --- |
 * | depth, mouth to bottom | 2.05in at the back, 1.93 at the front | 2 |
 * | the bottom back corner, out past the mouth's end | 0.18in | ¼in, the tailor's |
 * | the front bottom corner's round | leaves the straight about 0.7in up | 0.7 |
 *
 * The tailor states the last two as the rule and the plate is what puts numbers on the
 * first: *"if it's a flap, the front edge of the pocket is going to be rounded for a
 * single breasted and more square for a DB (to rhyme with the front edge shape). the
 * back of the flap is going to kick out by about 1/4″."* Both flapped coats here — this
 * one and the hacking — are single-breasted, so both take the full round; the reefer,
 * which is the double-breasted one, has no flap to shape (*"the pockets are jetted
 * only—no flaps being attached in this case"*).
 */
export const POCKET_FLAP: FlapFigures = { depth: 2, backKick: 0.25, frontRound: 0.7 };

/**
 * The **buttons**, which the text never mentions and the plate draws three of — the model
 * the tailor described when the draft was asked for: *"it is drawn as a 3 button with
 * notch lapels, but notice that these are style features shown as examples."*
 *
 * Two figures, both off Diagram 15, whose rings sit on the centre line at −12.31, −16.50
 * and −20.52 against a drawn 41 at −11.83:
 *
 * - the top button is **½in below 41**, drawn 0.48. It is not *at* 41: the lapel breaks a
 *   little above the button it rolls to, and Diagram 19 draws the same half inch on its
 *   own top button, which is the check that this is the engraver's habit and not his
 *   hand;
 * - the rest are **4⅛in** apart, drawn 4.19 and 4.02.
 *
 * They go on the **centre line**, where the drawn rings are (x 20.80 against a centre line
 * at 20.75) and where a button belongs — the front edge carries the buttonhole, 1½in in
 * front of it. Style, plate-only. The tailor: *"this is purely stylistic. keep what the
 * book says but know that you can move them wherever you want, it’s up to you and the
 * customer’s wishes"* — and the rule behind any other count is in
 * `docs/reading-tailoring-drafts.md` §3, *Buttons*.
 */
export const BUTTON_BELOW_41 = 0.5;
export const BUTTON_PITCH = 4.125;

/**
 * How wide a button is: **32 ligne**, the trade's size for a single-breasted jacket
 * front, and the drawn ring on both plates is that size at full scale.
 *
 * A ligne is 1⁄40 in — 0.635 mm — so 32L is 20.3 mm, four fifths of an inch. Neither MTOC
 * volume in this repo states a size (Vol. I has no trimmings chapter; Ch XIII is inlays
 * and turnings), so the figure is the trade's, and the engraver's own rings are what say
 * it is not being invented: Diagram 15's measure 0.81in across and Diagram 19's 0.83in,
 * which is 32.4 and 33.2 ligne — a 32L button drawn with a pen's width round it.
 *
 * The sizes the trade gives, for when the sleeve gets its cuff buttons: **32L** a jacket
 * front, **24L** (15 mm) a cuff, a waistcoat or a trouser, 16L a shirt. Müller's own
 * drawn circles are 1.30 cm — 20.5L — and stay as they are, because they are that book's
 * *sleeve vent* buttons and its own figure (`annotations.ts`).
 */
export const LIGNE = 1 / 40;
export const BUTTON_DIAMETER = 32 * LIGNE;

// -- constructions the seams and pieces share ---------------------------------

/**
 * The front buttons, top down the centre line. `count` and `pitch` are the draft's: the
 * lounge's three at 4⅛in, the hacking's two at 4½.
 */
export function frontButtons(p: JacketPoints, count = 3, pitch = BUTTON_PITCH): Point[] {
  const top = p['41'].y - BUTTON_BELOW_41;
  return Array.from({ length: count }, (_, i) => at(p['22'].x, top - i * pitch));
}

/**
 * How the hem runs, as a slope: the bottom edge is the straight line the side seam ends
 * on at F and 36's vertical crosses at M, so those two give its direction on every draft
 * in this family — including the reefer, whose own hem is F → RD and whose M is placed
 * on it for exactly this reason.
 */
export function hemSlope(p: JacketPoints): number {
  return (p['M'].y - p['F'].y) / (p['M'].x - p['F'].x);
}

/**
 * The pocket mouth, as its two ends: centred on 37, `POCKET_MOUTH` long, and **parallel
 * to the bottom hem**.
 *
 * The tailor's rule, and it is a rule rather than a figure: *"[the pocket] is always
 * going to be parallel to the bottom hem."* The book never says which way the mouth
 * runs and the engraving draws it at about half the hem's slope — 0.035 against 0.075
 * on the lounge's own plate — so the drawing is not evidence against the rule so much as
 * the engraver holding a straight-edge level.
 *
 * Both darts die on this line, so it is geometry and not decoration: move the pocket or
 * tilt it and both darts follow — see `pocketMouthY`.
 */
export function pocketMouth(p: JacketPoints): { back: Point; front: Point } {
  const slope = hemSlope(p);
  const run = POCKET_MOUTH / 2 / Math.hypot(1, slope);
  const rise = run * slope;
  return {
    back: at(p['37'].x - run, p['37'].y - rise),
    front: at(p['37'].x + run, p['37'].y + rise),
  };
}

/** The height of the mouth at a given x — where a dart dies on it. */
export function pocketMouthY(p: JacketPoints, x: number): number {
  return p['37'].y + (x - p['37'].x) * hemSlope(p);
}

/** Diagram 15, p. 97. Keep the excess for the side seam at 33. */
export function underArmWidth(surplusAtE: number): number {
  return Math.min(Math.abs(surplusAtE), 0.75);
}

/**
 * The under-arm dart: *"Shape the under-arm dart from 20 to the pocket mouth, and take
 * out, a little above the waist line at 38, the amount shown between E and 30."*
 *
 * **Squared down from 20**, which is the plate's reading rather than an assumption: it
 * draws the dart's centre at 10.42 on the chest line, 10.68 at the waist and 10.80 where
 * it closes, against 20 at 10.42 — a lean of under 0.4in over eleven inches, and in the
 * direction the ink drifts everywhere else on the page.
 *
 * Its width is `E`→`30`, which is what is left of the front waist after the side seam
 * and the front dart have had theirs — and the book caps it: *"This dart should never be
 * suppressed more than ¾″."* The note on p. 97 transfers the excess to B–33.
 */
export function underArmDart(p: JacketPoints): { tipUp: Point; tipDown: Point; belly: Point; width: number } {
  return {
    tipUp: p['20'],
    tipDown: at(p['20'].x, pocketMouthY(p, p['20'].x)),
    belly: p['38'],
    width: underArmWidth(p['30'].x - p['E'].x),
  };
}

/**
 * The **chest dart** at the gorge, drawn from LN down into the forepart — **a line, and
 * not a wedge**.
 *
 * *"A small dart is taken out, as shown; it is not opened—seamed only."* That is the whole
 * of the instruction; how much is taken out the page never says and the engraving never
 * draws — Diagram 15 puts a single line there, which is what is drawn here on the tailor's
 * own instruction. It carries no intake. The tailor: *"thats the place for an optional dart
 * but the base draft doesnt take one out there"* — the line marks where one would go.
 *
 * Both figures are read off the plate: the line hangs from LN and its ink runs to y = −6.00
 * where it stops, leaning back 0.33in over that drop. So `length` is measured **down**, as
 * the plate lets it be measured, and `lean` is the setback per inch of it — a shape a
 * bearing would state less honestly, since what was read is two ends rather than an angle.
 *
 * The hacking jacket draws the same dart much more raked (`hackingJacket.ts`), which is
 * why the two figures are passed in rather than fixed here.
 */
export function chestDart(p: { LN: Point }, length: number, lean: number): { from: Point; to: Point } {
  return { from: p.LN, to: at(p.LN.x - length * lean, p.LN.y - length) };
}

/** How far the chest dart hangs below LN, and how far back it leans per inch of that. */
export const CHEST_DART_DROP = 3.35;
export const CHEST_DART_LEAN = 0.104;

/**
 * The front dart: aimed at 23, widest ½in at 39, its point at the top button's height
 * and its foot on the pocket mouth. See `FRONT_DART_BACK_OF_23`.
 *
 * `tipY` is the top button's height and defaults to 41's. The reefer has no 41 — its
 * buttons are the double-breasted rows — and passes its own top-button height instead;
 * the default is read lazily so a points table without 41 never touches it.
 */
export function frontDart(p: JacketPoints, tipY?: number): { tipUp: Point; tipDown: Point; belly: Point; width: number } {
  const axisFrom = p['23'];
  const axisTo = p['39'];
  const mouth = pocketMouth(p);
  return {
    // The top button's height, on the axis — the tailor's "it ends at about the height
    // of the top button". Not AT 41, which is out at the front edge.
    tipUp: onAxisAtY(axisFrom, axisTo, tipY ?? p['41'].y),
    // On the mouth, which the hem's slope tilts — so the foot is where the leaning axis
    // MEETS that line, not where it reaches 37's height.
    tipDown: rayMeetsLine(axisFrom, { x: axisTo.x - axisFrom.x, y: axisTo.y - axisFrom.y }, mouth.back, mouth.front),
    belly: p['39'],
    width: FRONT_DART_WIDTH,
  };
}

/** Where the line `a`→`b` reaches height `y`. Both darts' axes are named by two points and cut at two heights. */
function onAxisAtY(a: Point, b: Point, y: number): Point {
  const t = (y - a.y) / (b.y - a.y);
  return at(a.x + (b.x - a.x) * t, y);
}

// -- the draft ---------------------------------------------------------------

export const JACKET_POINTS: readonly PointDef[] = [
  // -- the back's construction lines ----------------------------------------
  {
    id: '0',
    part: 'back',
    book: 'Square from 0.',
    reading:
      'The origin, at the **top** of the back construction line — the nape. Diagram 9 (p. 74) defines it for the whole of the coat-and-waistcoat half of the book, so it is the same 0 the waistcoat draft starts from. The draft builds downward and every y below is negative.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'back',
    book: '1 from 0 is ½ working scale.',
    reading:
      'The **chest line**, and the depth of scye — 9in on the book\'s figures. Straight down the back construction line. **Working** scale, and Ch IV (p. 27) says why at every size: *"Depth of scye one-sixth of chest measure plus 3″"*, which is ½ working scale identically and ½ chest scale only at 36in.',
    resolve: (c) => down(c.p('0'), c.d.workingScale / 2),
  },
  {
    id: '2',
    part: 'back',
    book: '2 from 0 is the natural waist length plus ¼".',
    reading:
      'The **waist line**, straight down the back construction line. A measured length with a quarter inch added — the waistcoat takes the natural waist bare, so the ¼in is the jacket being worn over it.',
    resolve: (c) => down(c.p('0'), c.m.naturalWaist + 0.25),
  },
  {
    id: '3',
    part: 'back',
    book: '3 from 2 is 8" for seat line.',
    reading:
      'The **seat line**, 8in below the waist line. A flat 8in, not a proportion — the one length in this draft that does not move with either the scales or a measure. It carries a single point, 34, and that is what the seat measure enters the draft through.',
    resolve: (c) => down(c.p('2'), 8),
  },
  {
    id: '4',
    part: 'back',
    book: '4 from 0 is the full length plus ½".',
    reading:
      'The **bottom line**. The half inch is the same kind of addition as 2\'s quarter: the length is taken on the body and the coat hangs a little longer than the tape reads. Diagram 15\'s plate draws its bottom line 29.55in below the top line, against the 29½in Diagram 15\'s own figures give (a 29in full length plus ½in).',
    resolve: (c) => down(c.p('0'), c.m.fullLength + 0.5),
  },
  {
    id: '5',
    part: 'back',
    book: 'Square out from these points. Mark in ½" from 2 to 5 and from 4 to 6; join 1 to 5 and 5 to 6, thus making 0–1–5–6 the centre back seam.',
    reading:
      'The centre back seam\'s waist point, ½in **toward the front** along the waist line. "Mark in" is into the pattern — the seam is drawn away from the body\'s own centre line below the chest, which is the suppression at the back. The waist is applied from here, not from 2.',
    resolve: (c) => right(c.p('2'), 0.5),
  },
  {
    id: '6',
    part: 'back',
    book: 'Mark in ½" from 2 to 5 and from 4 to 6; join 1 to 5 and 5 to 6, thus making 0–1–5–6 the centre back seam.',
    reading:
      'The bottom of the centre back seam, ½in in along the bottom line — the **same** ½in as at the waist, so 5→6 is vertical and the seam only slants between 1 and 5. The back does not spring out again over the seat, which is where this differs from the waistcoat (whose 4 is sprung past its own seam).',
    resolve: (c) => right(c.p('4'), 0.5),
  },
  {
    id: '7',
    part: 'back',
    book: '7 from 0 is ⅙ working scale plus ¼"; mark up ¾" to 8 and shape back neck to 0.',
    reading:
      'The back neck width, out along the top line squared from 0 — 3¼in on the book\'s figures. **Working** scale. 7 is a construction point: the neck is shaped from 8, and 7 only carries its height. The fraction blurs and can be taken for a ⅛, which drafts 2½in; see `THE FIGURE AT 7` in this file\'s header for what settles it as ⅙.',
    resolve: (c) => right(c.p('0'), c.d.workingScale / 6 + 0.25),
  },
  {
    id: '8',
    part: 'back',
    book: '7 from 0 is ⅙ working scale plus ¼"; mark up ¾" to 8 and shape back neck to 0.',
    reading:
      'The **back neck point**, ¾in up from 7 — the only point in the draft above the top line. Both shoulder runs start here: the neck is shaped 8→0 and the shoulder seam runs 8→16. Raised or lowered by the **neck** measure, Ch. XIV Section A\'s alteration for a long or short neck, as drafted, so what is built off 8 follows (`figureVariations.ts`).',
    resolve: (c) => {
      const f = figureMoves(c.m, c.t);
      return right(up(c.p('7'), 0.75 + f.backNeckRise), f.backNeckIn);
    },
  },
  {
    id: '9',
    part: 'back',
    book: '9 from 0 is one-fourth of the distance from 0 to 1 and 10 is midway between 0 and 1. Square out from 9 and 10.',
    reading:
      'A quarter of the way down the depth of scye — the height the back\'s shoulder end sits at. A fraction of a fraction of the working scale, so it moves with it.',
    resolve: (c) => down(c.p('0'), dist(c.p('0'), c.p('1')) / 4),
  },
  {
    id: '10',
    part: 'back',
    book: '9 from 0 is one-fourth of the distance from 0 to 1 and 10 is midway between 0 and 1. Square out from 9 and 10.',
    reading: 'The **across-back line**, halfway down the depth of scye. 13 sits on it, and the back scye passes through 13.',
    resolve: (c) => down(c.p('0'), dist(c.p('0'), c.p('1')) / 2),
  },

  // -- the back's width ------------------------------------------------------
  {
    id: '11',
    part: 'back',
    book: '11 from 1 is ⅓ chest scale.',
    reading:
      'Along the chest line toward the front — 6in on the book\'s figures. **Chest** scale here, where 1 took the working scale: the first place in this draft the two part company. It is a station and not an edge: A hangs off it (the side seam), and so does 20 (the bottom of the scye). Drawn 5.85in.',
    resolve: (c) => right(c.p('1'), c.d.chestScale / 3),
  },
  {
    id: '12',
    part: 'back',
    book: '12 from 1 is the x-back measure plus one seam (the centre back seam is sewn in the mark).',
    reading:
      'The **across-back**, on the chest line. The parenthesis is the whole point, and the book spells the argument out: the x-back is measured on the body, the centre back is sewn in the mark, so the single ¼in turning belongs at the scye. 8in on Diagram 15\'s figures (a 7¾in x-back); Diagram 15 draws it 7.79in, about a fifth of an inch small as that plate reads across this whole line.',
    resolve: (c) => right(c.p('1'), c.m.xBack + JACKET_SEAM_ALLOWANCE),
  },
  {
    id: '13',
    part: 'back',
    book: 'Square up from 12 to locate 13 and 14.',
    reading: 'On the **across-back line** through 10, squared up from 12. The back scye runs through it.',
    // Ch. XIV moves it: in for the erect figure, out for a stooping one that needs a wider back (`figureVariations.ts#figureMoves`).
    resolve: (c) => at(c.p('12').x + figureMoves(c.m, c.t).backScyeOut, c.p('10').y),
  },
  {
    id: '14',
    part: 'back',
    book: 'Square up from 12 to locate 13 and 14.',
    reading:
      'On the **9 line**, squared up from 12. 14 does two jobs: 15 is measured up from it, and the *forepart\'s* shoulder is aimed at it — *"Draw a line from 24 to 14"* — so this one point ties the two shoulders together.',
    resolve: (c) => at(c.p('12').x, c.p('9').y),
  },
  {
    id: '15',
    part: 'back',
    book: '15 from 14 is ½" and 16 from 15 is ¾".',
    reading:
      'Half an inch **up** from 14. Direction from the plate, which draws 15 0.46in above 14 on the same vertical. A construction point only — 16 is stepped off it and nothing runs through it.',
    resolve: (c) => up(c.p('14'), 0.5),
  },
  {
    id: '16',
    part: 'back',
    book: '15 from 14 is ½" and 16 from 15 is ¾".',
    reading:
      'The **back shoulder point**, ¾in **out** from 15, level with it. Direction from the plate: 0.64in out and 0.06in down, so out and level. The back shoulder seam is 8→16 and 25 is measured against its length.',
    // Ch. XIV's neck measure keeps the shoulder its length (`figureVariations.ts#keepShoulder`).
    resolve: (c) => {
      const f = figureMoves(c.m, c.t);
      return up(keepShoulder(up(c.p('7'), 0.75 + f.backShoulderAmount), right(c.p('15'), 0.75), f.backShoulderAmount), f.backEndRise);
    },
  },
  {
    id: '17',
    part: 'back',
    book: '17 from 12 is ¹⁄₁₂ working scale; mark out ¼" to 18, as shown. Make a ¼" "step" at this point for the seam.',
    reading:
      'Squared **up** from 12, 1½in on the book\'s figures — the only twelfth in the draft, and the same twelfth the waistcoat uses to place its front scye. Direction from the plate, which draws 17 1.59in above 12. This is where the back scye stops and the back\'s side seam starts, and the ¼in step between them is the seam allowance made visible (see `STEP`).',
    resolve: (c) => up(c.p('12'), c.d.workingScale / 12),
  },
  {
    id: '18',
    part: 'back',
    book: '17 from 12 is ¹⁄₁₂ working scale; mark out ¼" to 18, as shown. Make a ¼" "step" at this point for the seam. Shape the back scye from 16 to the "step" at 18.',
    reading:
      'The top of the **back\'s side seam**, ¼in out from 17 along the chest line\'s direction. The back scye ends at 17 and the side seam leaves from 18: the step is the jog between them, so that a ¼in turning on the side seam leaves the armhole its full size. Note which end each edge takes — reading it the other way round shortens the armhole by a quarter inch on the back and lengthens the side seam by the same.',
    resolve: (c) => right(c.p('17'), STEP),
  },

  // -- the side seams --------------------------------------------------------
  {
    id: 'A',
    part: 'back',
    book: 'A is ⅝" from 11; square down from A to B and D.',
    reading:
      'Along the chest line, **toward the front** of 11 — 6⅝in from 1. Direction from the plate, which draws A 0.53in in front of 11. A is a construction point and carries the vertical that both side seams are set out from.',
    resolve: (c) => right(c.p('11'), 0.625),
  },
  {
    id: 'B',
    part: 'back',
    book: 'A is ⅝" from 11; square down from A to B and D.',
    reading: 'Squared down from A onto the **waist line**. The back\'s side seam passes through it, and 33 — the forepart\'s — is measured out from it.',
    resolve: (c) => at(c.p('A').x, c.p('2').y),
  },
  {
    id: 'D',
    part: 'back',
    book: 'A is ⅝" from 11; square down from A to B and D.',
    reading: 'Squared down from A onto the **seat line**. A station: 19 is ½in in front of it and 34 is measured back from 19.',
    resolve: (c) => at(c.p('A').x, c.p('3').y),
  },
  {
    id: '19',
    part: 'back',
    book: '19 from D is ½"; shape the side-seam of the back from the "step" at 18 to B, through 19 to C, which is immediately below 19.',
    reading:
      'Half an inch **toward the front** of D, on the seat line. Direction from the plate, which draws 19 0.55in in front of D. The back\'s side seam swings back out to here after coming in to B, which is the back\'s waist suppression opening again over the seat.',
    resolve: (c) => right(c.p('D'), 0.5),
  },
  {
    id: 'C',
    part: 'back',
    book: '…through 19 to C, which is immediately below 19.',
    reading: 'The bottom of the **back\'s side seam**, squared down from 19 onto the bottom line. "Immediately below" is squared down, and the plate draws C within 0.14in of 19\'s vertical.',
    resolve: (c) => at(c.p('19').x, c.p('4').y),
  },

  {
    id: 'BM',
    part: 'back',
    book: 'Place balance marks on back and forepart side-seams about 2½" below the chest line, as shown by the arrows.',
    reading:
      '**This repo\'s id, not the book\'s.** The balance mark, 2½in below the chest line on the **straight run the two side seams share** — 18 through 12, see `loungeJacketSeams.ts#backSideSeam` — and it belongs to **both** pieces, because down to here they are the same line: *"Shape the forepart side-seam, running flush with the back from the top at 18 to a little below the chest line."* It is also where they part: below it the back swings in to B and the forepart carries on to 33. That shared stretch is what lets the armhole cross the side seam without turning one piece against the other, which is the waistcoat\'s lesson arrived at again (`waistcoatSeams.ts#backSideSeam`), and it is where the ⅜in of ease between the two scye ends is worked in — the back\'s run starts ⅜in higher on the same line, so *"the extra length on the back between 18 and the balance mark"* is exactly that ⅜in. The engraving draws the mark as two arrows pointing in at the line from either side.',
    resolve: (c) => rayMeetsLine(at(0, c.p('1').y - BALANCE_MARK_BELOW_CHEST), { x: 1, y: 0 }, c.p('18'), c.p('12')),
  },

  // -- the scye and the front construction -----------------------------------
  {
    id: '20',
    part: 'forepart',
    book: '20 from 11 is ¼ chest scale; 21 from 20 is 2¼".',
    reading:
      'The **bottom of the scye**, on the chest line — 4½in in front of 11, 10½in from 1. **Chest** scale. Drawn 4.57in from 11, the closest agreement on the chest line. The forepart\'s scye passes through it and the under-arm dart hangs from it.',
    resolve: (c) => right(c.p('11'), c.d.chestScale / 4),
  },
  {
    id: '21',
    part: 'forepart',
    book: '20 from 11 is ¼ chest scale; 21 from 20 is 2¼".',
    reading: 'The **front of scye**, 2¼in further along the chest line. 27 is 1in above it, 23 is measured on from it, and 36 is ½in in front of it. Drawn 2.09in from 20.',
    resolve: (c) => right(c.p('20'), 2.25),
  },
  {
    id: '22',
    part: 'forepart',
    book: '22 from 1 is ½ chest measure plus 2¾".',
    reading:
      'The **centre line** — the front closure — on the chest line, 20¾in from 1. Note *"½ chest **measure**"*, not either scale: this is the one instruction in the draft that names the body measure rather than a scale, and at 36in the three all read 18in. The 2¾in includes two ¼in side seam turnings, leaving 2¼in ease on the half. Drawn 20.75in, exactly.',
    resolve: (c) => right(c.p('1'), c.m.chest / 2 + 2.75),
  },
  {
    id: '23',
    part: 'forepart',
    book: '23 from 21 is ⅙ working scale plus ½".',
    reading:
      'On the chest line, 3½in in front of 21 — the neck width at the front, and the same ⅙ working scale + ½in the waistcoat uses at both its necks. 24 is squared up from here, the front dart points at here, and 40 and H hang below here. Drawn 3.57in.',
    resolve: (c) => right(c.p('21'), c.d.workingScale / 6 + 0.5),
  },
  {
    id: '24',
    part: 'forepart',
    book: 'Square up from 23 to 24, making this distance the same as that from 0 to 1.',
    reading:
      'The **front neck point**, squared up from 23 by the depth of scye — so it lands exactly **level with 0**, the nape. Not a coincidence and not an approximation: the instruction ties the front balance to the back one by construction, which is Ch III\'s *"the height from the depth of scye line up to the nape at back, and from the same line up to the neck point in front"* drafted rather than described. Raised or lowered by the **neck** measure, Ch. XIV Section A, so the front curve and everything else built off 24 follows (`figureVariations.ts`).',
    resolve: (c) => {
      const f = figureMoves(c.m, c.t);
      const raised = at(c.p('23').x + f.frontNeckForward, c.p('23').y + dist(c.p('0'), c.p('1')) + f.frontNeckRise);
      // Section C: "receding the neck point from 7 to 5", back along the line to 14.
      return along(raised, c.p('14'), f.frontNeckBack);
    },
  },
  {
    id: '25',
    part: 'forepart',
    book: 'Draw a line from 24 to 14. 25 from 24 is the same as from 8 to 16, less ¼".',
    reading:
      'Along the **24–14 guide line**, at the back shoulder\'s length less a quarter inch. Taken as the **chord** 8→16, not the drawn back shoulder — the back is hollowed, so its run measures a little more, and the quarter inch is meant to be got back as ease. 25 is on the guide, not on the seam: 26 is ½in off it. Found off the **block\'s** 24 whatever the **neck** measure: Ch. XIV raises or lowers the neck points and connects them to the shoulder ends (*"Connect 4 and 5; also 2 and 6"*), each shoulder keeping its length (the tailor), so the shoulder end is not re-drafted off the moved 24.',
    resolve: (c) => {
      // Off the block's 24 and the block's 8→16 chord: Ch. XIV's alterations connect the
      // moved neck points to the shoulder ends, they do not re-draft 25.
      const block24 = at(c.p('23').x, c.p('23').y + dist(c.p('0'), c.p('1')));
      return along(block24, c.p('14'), dist(up(c.p('7'), 0.75), right(c.p('15'), 0.75)) - 0.25);
    },
  },
  {
    id: '26',
    part: 'forepart',
    book: '26 from 25 is ½".',
    reading:
      'The **forepart shoulder point**, ½in off the 24–14 line square to it, on the side the body lies — down and toward the front. Diagram 9 gives the reason for the whole chapter: *"the forepart shoulder point of coats and waistcoats being dropped slightly, as indicated."* Direction from the plate, which draws 26 below and a little in front of 25. The forepart shoulder seam is 24→26 and the front scye starts here.',
    resolve: (c) => {
      // Square to the block's 24–14 line, as 25 is on it: the neck measure leaves both alone.
      const block24 = at(c.p('23').x, c.p('23').y + dist(c.p('0'), c.p('1')));
      const n = normalTo(block24, c.p('14'), c.p('25'), c.p('20'));
      const neck = c.m.neck ?? 0;
      const kept = keepShoulder(up(block24, neck), at(c.p('25').x + n.x * 0.5, c.p('25').y + n.y * 0.5), neck);
      // Sections B, C and D move the shoulder end itself (`figureVariations.ts#figureMoves`).
      const f = figureMoves(c.m, c.t);
      return right(up(kept, f.frontEndRise), f.frontEndForward);
    },
  },
  {
    id: '27',
    part: 'forepart',
    book: '26 from 25 is ½"; 27 from 21 is 1".',
    reading:
      'One inch **up** from 21, squared. Direction from the plate, which draws 27 1.00in above 21. The front scye passes through it on its way round to 20, and 28 is the midpoint of the 27–26 chord.',
    // Ch. XIV moves it: out for the erect figure, in for the stooping, forward for the stocky (`figureVariations.ts#figureMoves`).
    resolve: (c) => right(up(c.p('21'), 1), figureMoves(c.m, c.t).scyeFrontForward),
  },
  {
    id: '28',
    part: 'forepart',
    book: 'Draw a line from 27 to 26 and mark 28 half-way along this line.',
    reading: 'The midpoint of the 27–26 chord. A construction point: the scye is bowed ½in off it at 29, and 28 itself is not on any edge.',
    resolve: (c) => halfway(c.p('27'), c.p('26')),
  },
  {
    id: '29',
    part: 'forepart',
    book: '29 from 28 is ½". Shape the scye from 26 through 29 to 27 and on to ⅜" below the "step" on the back at 18.',
    reading:
      'Half an inch off the 27–26 chord, square to it, **away from the armhole** — so the front scye bows out over the chest rather than hollowing in. Direction from the plate, which draws 29 out and a little up from 28. This is the one shaping figure the book gives for the front scye, and the run passes through it.',
    resolve: (c) => {
      const n = normalTo(c.p('27'), c.p('26'), c.p('28'), c.p('23'));
      return at(c.p('28').x + n.x * 0.5, c.p('28').y + n.y * 0.5);
    },
  },

  {
    id: 'SB',
    part: 'forepart',
    book: 'Shape the scye from 26 through 29 to 27 and on to ⅜" below the "step" on the back at 18.',
    reading:
      '**This repo\'s id, not the book\'s:** a knot **in the middle of the bottom-front quarter of the armhole**, put there because that quarter turns 90° in 2¼in and one clothoid cannot draw it — the family caps at a 90° turn per stretch and this one needs every degree of it. Placed at the 45° point of the ellipse quadrant between 27 and 20, which is the shape a cutter\'s scye ruler makes there and costs nothing to state. It is a *drawing* point: no measure reaches it and moving it changes only how the turn is shared between the two halves of the corner.',
    resolve: (c) =>
      at(
        c.p('20').x + (c.p('27').x - c.p('20').x) / Math.SQRT2,
        c.p('27').y - (c.p('27').y - c.p('20').y) / Math.SQRT2,
      ),
  },
  {
    id: 'SE',
    part: 'forepart',
    book: 'Shape the scye from 26 through 29 to 27 and on to ⅜" below the "step" on the back at 18. Make a similar "step" at the top of the forepart side-seam.',
    reading:
      '**This repo\'s id, not the book\'s:** where the **forepart\'s scye ends**, ⅜in below 18 and a step out in front of it. The two steps are mirror images of one act. Both pieces\' side-seam edges are drawn *flush* — the same line — so the stitching runs ¼in inside each of them, ¼in behind that line on the forepart and ¼in in front of it on the back. Each scye has to end on its own piece\'s **stitching**, or a quarter inch of armhole disappears into the seam. The back\'s ends at 17, a step behind the drawn line; the forepart\'s ends here, a step in front of it. The engraving draws both jogs and this is what they are for.',
    resolve: (c) => at(c.p('18').x + STEP, c.p('18').y - FORE_SCYE_BELOW_STEP),
  },
  {
    id: 'SS',
    part: 'forepart',
    book: 'Make a similar "step" at the top of the forepart side-seam.',
    reading:
      '**This repo\'s id, not the book\'s:** the top of the **forepart\'s side seam**, a step back of SE and so **on the line the two side seams share** — 18 through 12, at SE\'s own height. SE→SS is the jog itself. It stands a little behind 18\'s vertical, because that shared line leans 9.5° and SS is SE\'s own drop below 18 down it: on Diagram 15 that drop is ⅜in and SS is a sixteenth of an inch behind.',
    resolve: (c) => rayMeetsLine(at(0, c.p('SE').y), { x: 1, y: 0 }, c.p('18'), c.p('12')),
  },

  // -- the waist, and the forepart's side seam --------------------------------
  {
    id: '30',
    part: 'forepart',
    book: 'Square down from 22 to 30 and 31; this line is referred to as the centre line.',
    reading: 'The **centre line** at the waist. Square down from 22. Measure the front overlap separately for each style.',
    resolve: (c) => at(c.p('22').x, c.p('2').y),
  },
  {
    id: '31',
    part: 'forepart',
    book: 'Square down from 22 to 30 and 31; this line is referred to as the centre line.',
    reading: 'The centre line at the bottom line. The hem construction starts from the style’s own point 35.',
    resolve: (c) => at(c.p('22').x, c.p('4').y),
  },
  {
    id: '32',
    part: 'forepart',
    book: 'On the waist line apply ½ waist measure plus 2½" from 5 to 32.',
    reading:
      'The waist, applied **once across both pieces** along the waist line from the centre back seam at 5 — 18½in on the book\'s figures, landing at x = 19. Both 5 and 32 are on the waist line, so the tape lies along it and nothing has to be swung. Everything between 32 and 30 is surplus to be taken out, and E divides it.',
    resolve: (c) => right(c.p('5'), c.m.waist / 2 + 2.5),
  },
  {
    id: 'E',
    part: 'forepart',
    book: 'E from 32 is ⅔ of the distance between 30 and 32.',
    reading:
      'Two-thirds of the surplus, measured forward from 32 — so **⅓ of it is left between E and 30** before applying the ¾in dart limit at 33. The fraction is a blot in both scans; the arithmetic settles it. On Diagram 15\'s figures ⅔ leaves 0.583in at 30–E, which sits under the book\'s own cap of ¾in in the note *"When the amount between 30 and E is more than ¾″…"*, and puts 33 at 1.167in from B — Diagram 15 draws 1.16in.',
    resolve: (c) => right(c.p('32'), ((c.p('30').x - c.p('32').x) * 2) / 3),
  },
  {
    id: '33',
    part: 'forepart',
    book: '33 from B is the same as from 32 to E.',
    reading:
      'The **forepart\'s side seam at the waist**, 32→E in front of B, plus any excess over ¾in at E→30. The note on p. 97 transfers that excess to the side seam. The gap B→33 is cloth that is not there — the two pieces are drafted overlapping on shared construction lines, and this is where they come apart.',
    resolve: (c) => {
      const remainder = c.p('30').x - c.p('E').x;
      const excess = Math.max(0, remainder - underArmWidth(remainder));
      return right(c.p('B'), dist(c.p('32'), c.p('E')) + excess);
    },
  },
  {
    id: '34',
    part: 'forepart',
    book: '34 from 19 is the difference between the ½ chest and ½ seat measures.',
    reading:
      '**Toward the back** of 19 on the seat line — 1¼in on the book\'s figures, landing behind D. This is the one instruction in the draft that surprised: the two side seams **cross** between the waist and the seat, the back\'s going in to B and out to 19 while the forepart\'s goes out to 33 and back in past D to here. The plate is unambiguous about it (34 drawn 1.05in behind 19, with D between them) and the reason is plain once seen — the body is wider at the seat than at the chest, so the forepart has to give the seat that difference, and it gives it by overlapping the back rather than by springing away from it.',
    resolve: (c) => left(c.p('19'), c.m.seat / 2 - c.m.chest / 2),
  },
  {
    id: 'F',
    part: 'forepart',
    book: 'Shape the forepart side-seam, running flush with the back from the top at 18 to a little below the chest line, through 33 and 34 to F.',
    reading:
      'The bottom of the **forepart\'s side seam**, a quarter inch **behind** 34\'s vertical and at the height that makes **the two side seams the same length below the balance mark**. The book never places F — it is named only as where the side seam arrives and where the hem line is drawn from — and this is the tailor\'s rule for it: *"they should have the same length."* It is not a preference. Above the balance mark the back is deliberately the longer, by the ⅜in the book eases in; below it the two edges are stitched to each other, so if they are not equal the hem does not meet itself at the side seam. Left on the bottom line, as the engraving draws it, the forepart\'s run comes out **0.143in the longer** and the hem steps by that much across the join. So F sits that much **above** the bottom line, and the engraving disagrees — its own two runs are 0.185in apart, which is the same construction and the same mismatch. See `FOREPART_HEM_SET` for the quarter inch, and `hemPointF` in `loungeJacketSeams.ts` for the rule.',
    resolve: (c) => hemPointF(c.p('34').x - FOREPART_HEM_SET, c.p),
  },

  // -- the bottom, the pocket and the darts ----------------------------------
  {
    id: '35',
    part: 'forepart',
    book: '35 from 31 is 1"; draw a line from 35 to F.',
    reading:
      'One inch **below** 31, off the bottom line — so the forepart hangs an inch longer at the front than at the side seam, and the hem line F→35 slopes. **35 is not a point on the finished edge**: the drawn front edge rounds away well inside it (see `RD`), and the plate has the edge already an inch inside the centre line at the seat line. It is the corner the round cuts off.',
    resolve: (c) => down(c.p('31'), 1),
  },
  {
    id: '36',
    part: 'forepart',
    book: '36 from 21 is ½"; square down to 37 and to M on the bottom edge.',
    reading: 'Half an inch **in front** of 21 on the chest line. Direction from the plate, which draws 36 0.56in in front of 21. It carries the vertical the pocket is placed on.',
    resolve: (c) => right(c.p('21'), 0.5),
  },
  {
    id: 'M',
    part: 'forepart',
    book: '36 from 21 is ½"; square down to 37 and to M on the bottom edge.',
    reading:
      'Where 36\'s vertical meets the **bottom edge** — which is the sloping hem line F→35, not the level bottom line, because the forepart\'s hem drops an inch to the front. Reading it as the bottom line instead would put the pocket half an inch high.',
    resolve: (c) => rayMeetsLine(at(c.p('36').x, c.p('4').y), { x: 0, y: -1 }, c.p('F'), c.p('35')),
  },
  {
    id: '37',
    part: 'forepart',
    book: '37, which marks the centre of the pocket, is 9½" up from M. (Location of the pocket will, of course, depend upon the height of the figure.)',
    reading:
      'On 36\'s vertical, 9½in up from M. The parenthesis is the book flagging its own figure as a fitting matter, so this is a placed *default* rather than a construction. Both darts die on the mouth through it, so moving 37 moves them.',
    resolve: (c) => up(c.p('M'), POCKET_ABOVE_M),
  },
  {
    id: '38',
    part: 'forepart',
    book: 'Shape the under-arm dart from 20 to the pocket mouth, and take out, a little above the waist line at 38, the amount shown between E and 30. This dart should never be suppressed more than ¾".',
    reading:
      'Where the under-arm dart is at its widest: squared down from 20, ¼in above the waist line. The height is the tailor\'s reading of *"a little above"* and the plate measures 0.29in. The dart is drawn **squared down from 20** — see `underArmDart`.',
    resolve: (c) => at(c.p('20').x, c.p('2').y + DART_ABOVE_WAIST),
  },
  {
    id: '39',
    part: 'forepart',
    book: 'The front dart is located in line with 23 and is suppressed ½" at 39.',
    reading:
      'Where the front dart is at its widest, at the same ¼in above the waist line as 38. *"In line with 23"* is a **direction, not a position**: the dart points at 23 and leans back from it going down, and the plate\'s drawn centre line produced upward crosses the chest line within a dot\'s width of 23. How far back it is here is the plate\'s — see `FRONT_DART_BACK_OF_23`.',
    resolve: (c) => at(c.p('23').x - FRONT_DART_BACK_OF_23, c.p('2').y + DART_ABOVE_WAIST),
  },

  // -- the gorge, the lapel and the front edge --------------------------------
  {
    id: '40',
    part: 'forepart',
    book: '40 from 24 is ⅙ working scale less ¾".',
    reading:
      'Down 23\'s vertical from 24 — 2¼in on the book\'s figures. **Working** scale. Drawn 2.11in below 24, on the same vertical. A construction point: the gorge is guided by the line H–24 and the square at H, and 40 only places H.',
    resolve: (c) => down(c.p('24'), c.d.workingScale / 6 - 0.75),
  },
  {
    id: 'H',
    part: 'forepart',
    book: '40 from 24 is ⅙ working scale less ¾". H from 40 is ½". Connect H and 24 and place the angle of square at H as a guide line for shaping the gorge.',
    reading:
      'Half an inch **toward the back** of 40, level with it. Direction from the plate, which draws H 0.37in behind 40. H is the corner the square sits in: one arm on H–24, the other square to it, and that second arm is the guide the gorge is shaped to.',
    resolve: (c) => left(c.p('40'), 0.5),
  },
  {
    id: '41',
    part: 'forepart',
    book: '41 from the centre line is 1½" and is 3" below the chest line. Draw a line from 41 to N, which is the amount of the collar-stand from 24—in this case 1⅛".',
    reading:
      'The **top button**, and the foot of the crease line. Out from the centre line and down from the chest line, both stated. The plate draws it 1.53in out and 2.87in down, which is as close as this engraving comes to anything. It is also where the front edge stops being shaped and starts being straight: from 41 down to the waist the edge is a plumb line at 1½in out.',
    resolve: (c) => at(c.p('22').x + TOP_BUTTON_OUT, c.p('1').y - TOP_BUTTON_BELOW_CHEST),
  },
  {
    id: 'N',
    part: 'forepart',
    book: 'Draw a line from 41 to N, which is the amount of the collar-stand from 24—in this case 1⅛".',
    reading:
      'The head of the **crease line**, one collar-stand in front of 24, **level with it**. The direction is the plate\'s and the tailor\'s together: the drawing puts N\'s dot 1.22in forward of 24\'s and 0.06in above it, where the shoulder line produced would have risen about 20°. The 1⅛in is the book\'s figure and wins over the drawn 1.22in. The position of 41 sets the slope of the crease for each style.',
    resolve: (c) => right(c.p('24'), COLLAR_STAND),
  },
  {
    id: 'FW',
    part: 'forepart',
    book: 'Shape the lapel and front edge, as shown, marking the latter 1½" out at 30.',
    reading:
      '**This repo\'s id, not the book\'s.** The front edge where it crosses the waist line, 1½in out from the centre line at 30 — the same 1½in as 41, so the front edge is plumb between them. The plate draws it 1.38in out. Below the waist the edge is shaped and the book gives nothing but "as shown".',
    resolve: (c) => right(c.p('30'), TOP_BUTTON_OUT),
  },
  {
    id: 'LN',
    part: 'forepart',
    book: 'Shape the lapel and front edge, as shown… A small dart is taken out, as shown; it is not opened—seamed only.',
    reading:
      '**This repo\'s id, not the book\'s: where the CHEST DART stands** — the corner where the curved gorge meets the lapel\'s straight top edge, and where *"a small dart is taken out, as shown; it is not opened—seamed only"*. Diagram 15 draws that dart as a single line hanging from here, 3.0in down into the forepart and leaning 0.3in back, crossing the crease line on the way. **It is not the notch**: the tailor, on being shown this point, *"no, LN is not there for an SB. the notch point is 1 5/8 in from the lapel edge"* — which is NP. Style, placed to match the engraving at 3.31in in front of 24 and 2.65in below it.',
    resolve: (c) =>
      at(
        c.p('24').x + figureIn(LOUNGE_LAPEL_FIGURES, 'gorgeRun', c.t),
        c.p('24').y - figureIn(LOUNGE_LAPEL_FIGURES, 'gorgeDrop', c.t),
      ),
  },
  {
    id: 'LP',
    part: 'forepart',
    book: 'The width of the former in this case is 4" at the top.',
    reading:
      '**This repo\'s id, not the book\'s: the lapel point**, where the notch line reaches the front edge. Style, at the plate\'s slope of 0.176in of drop per inch of run. It is a *consequence* rather than a choice — the lapel is the front edge folded back, so its point sits on that edge — and its width is the book\'s own check on the style: 4in stated, and the draft table prints what this construction actually gives, measured both of the two ways that sentence can be read.',
    resolve: (c) => {
      const x = c.p('41').x + figureIn(LOUNGE_LAPEL_FIGURES, 'lapelPointOut', c.t);
      return at(x, c.p('LN').y - (x - c.p('LN').x) * figureIn(LOUNGE_LAPEL_FIGURES, 'lapelTopDrop', c.t));
    },
  },
  {
    id: 'NP',
    part: 'forepart',
    book: 'Shape the lapel and front edge, as shown…',
    reading:
      '**This repo\'s id, not the book\'s: the NOTCH** — where the collar\'s seam ends and the lapel\'s own top edge begins. The tailor\'s rule for a single-breasted coat: *"the notch point is 1 5/8 in from the lapel edge"*, measured back along the gorge from the lapel point. The book gives no figure and the engraving marks no point; what the engraving draws at LN is the chest dart, which is a different thing at a different place. See `lapel.ts#NOTCH_FROM_LAPEL_EDGE`.',
    resolve: (c) => along(c.p('LP'), c.p('LN'), NOTCH_FROM_LAPEL_EDGE),
  },
  {
    id: 'LB',
    part: 'forepart',
    book: 'Shape the lapel and front edge, as shown…',
    reading:
      '**This repo\'s id, not the book\'s: the lapel edge\'s BELLY** — the fullest point of the round, where the edge runs parallel to its own LP→41 chord. Two figures put it there and both are the tailor\'s: how far down the roll (`lapel.ts#LAPEL_EDGE_FIGURES`, 0.58 of it, which is what the books here draw) and how much round (`frontEdgeBow`). The edge is drawn straight off LP into here and out of here into 41.',
    resolve: (c) =>
      lapelEdgeBelly(c.p('LP'), c.p('41'), c.p('30'), figureIn(LOUNGE_JACKET_FIGURES, 'frontEdgeBow', c.t), c.t),
  },
  {
    id: 'FR',
    part: 'forepart',
    book: 'Shape the lapel and front edge, as shown.',
    reading:
      '**This repo\'s id, not the book\'s:** where the front edge stops sweeping and starts rounding, ½in-odd behind the centre line and 1½in above the bottom line. Style, measured off the plate, and a drawing knot rather than a construction point — see `ROUND_BEGINS_IN`.',
    resolve: (c) => at(c.p('22').x - ROUND_BEGINS_IN, c.p('4').y + ROUND_BEGINS_UP),
  },
  {
    id: 'RD',
    part: 'forepart',
    book: 'Shape the lapel and front edge, as shown. 35 from 31 is 1"; draw a line from 35 to F.',
    reading:
      '**This repo\'s id, not the book\'s:** where the front edge leaves the hem: where **the engraving\'s own drawn front edge**, deformed onto this draft, crosses the straight line from 35 to F. Above it the drawing is the edge; below it the book\'s straight hem is. See `loungeJacketFromPlate.ts#frontEdgeMeetsHem`. It also settles what 35 is: a construction corner the round cuts away, well in front of the finished edge.',
    resolve: (c) => frontEdgeMeetsHem(c.p),
  },
];

export interface DraftedJacket {
  readonly points: JacketPoints;
  readonly d: JacketDerived;
}

export function draftJacket(m: JacketMeasures, t?: SeamTuning): DraftedJacket {
  const d = deriveJacket(m);
  // Ch. XIV's alteration for the figure, on the block once drafted (`figureVariations.ts`).
  const f = figureMoves(m, t);
  return { points: alterNeck(resolvePoints(JACKET_POINTS, m, d, 'draftJacket', t), f.backNeckRise, f.backNeckIn), d };
}
