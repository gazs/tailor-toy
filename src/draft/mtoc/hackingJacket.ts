/**
 * The S.B. Hacking (Sports) Jacket — MTOC Vol. I, Diagram 19, pp. 107–109 — as a table
 * of points **derived from the lounge jacket's**.
 *
 * ---------------------------------------------------------------------------
 * THE BOOK SAYS IT IS A VARIATION, SO THE CODE IS ONE
 * ---------------------------------------------------------------------------
 * p. 107: *"A pattern cut on the same lines as those depicted in the Lounge Draft could
 * be quite readily adapted to the cutting of a Hacking Jacket; but there are certain
 * differences which may be made clearer by giving detailed particulars of the draft."*
 * The chapter then reprints the whole draft, and two of its instructions say outright
 * which lounge line they are moving — *"a little more than in the lounge"* at 23, and
 * *"in the same way as explained in the lounge draft, but suppress them slightly
 * lower"* at the darts.
 *
 * So this table is `JACKET_POINTS` with the differences swapped in, as the reefer's is;
 * `variantDefs` in `engine.ts` is that paragraph as code. `npm run draft:table:hacking`
 * prints the merged table.
 *
 * **What the model is** (p. 107): *"Button-two fronts; slanting side pockets, with
 * flaps; semi-fitting and moderately skirty"*, with *"side slits or a centre vent"*.
 * This draft is the side-slit version the plate draws.
 *
 * The differences from the lounge, all of them:
 *
 * | | lounge | hacking |
 * | --- | --- | --- |
 * | full length, x-back | 29″, 7¾″ | **30″, 8″** (measures, not code) |
 * | 23 from 21 | ⅙ working + ½ | **⅙ working + ¾** |
 * | 19 from D | ½″ | **1″** *"for this style of jacket"* |
 * | 34 | ½ seat − ½ chest behind 19 | **1″ behind D** — the same flare, mirrored |
 * | C, F | squared down from 19; F by the equal-length rule | **1½″ either side of the D vertical**, both a little above the bottom line |
 * | 32 | ½ waist **+ 2½″**, laid straight | **½ waist of cloth**, the tape stepping the suppression — see `waistPoint` |
 * | the darts | ¼″ above the waist line | **on the waist line**, and the under-arm one starts 2″ below the chest line |
 * | the pocket | level, 9½″ up from M | **sloped**, and higher |
 * | H from 40 | ½″ | **¾″** |
 * | 41 | 1½″ out, 3″ below the chest line | 1½″ out, **on the dropped suppression line** — button-two rolls to the waist |
 * | the lapel | notch 3.3/2.65 from 24 | **2.92/3.19**, peak far out at 6.33/3.85 — *"fairly bold"* |
 * | below the seat | one side seam each | **side slits**, tacked at 19 and 34, inlays left on both pieces |
 *
 * Everything else — the whole back above the seat, the scye, the shoulders, the gorge's
 * square at H, the waist arithmetic at E and 33 — has one record, in `loungeJacket.ts`.
 *
 * ---------------------------------------------------------------------------
 * DIAGRAM 19 MEASURES TRUE, LIKE THE OTHER TWO PLATES IN THIS CHAPTER
 * ---------------------------------------------------------------------------
 * Proved from the engraving's own construction grid before anything was read off it:
 * the back line at x = 431 px on the 600 dpi render, the top line at y = 577, the chest
 * line at 1472, the waist at 2238, the seat at 3036 and the bottom at 3614 — **99.44
 * px/in on both axes**, with every stated height landing inside 0.05in of where the
 * measures put it. A landmark fit over 37 dots then gives 99.04 × 99.84 px/in, axes
 * square, residuals 0.14in mean and 0.33in worst.
 *
 * So a drawn distance here is evidence, as on Diagrams 15 and 16: **inside ~0.2in is
 * agreement, past ~0.4in is a finding**. Twelve stated spans measured against it are in
 * `docs/sources/mtoc/hacking-jacket/README.md`, none out by more than 0.26in.
 *
 * The one finding is at 32, where the page prints no waist ease and the drawing has 2½in
 * of it — see `waistPoint`, which is how the two are reconciled without inventing one.
 */

import type { Point } from '../../geom/types';
import { deriveJacket, type JacketDerived, type JacketMeasures } from '../jacketMeasures';
import { along, at, down, left, right, up } from '../bookGeometry';
import { resolvePoints, variantDefs } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { NOTCH_FROM_LAPEL_EDGE, lapelEdgeBelly } from '../lapel';
import { HACKING_JACKET_FIGURES } from './hackingJacketSeams';
import { FRONT_DART_WIDTH, underArmWidth, JACKET_POINTS, POCKET_FLAP, POCKET_MOUTH, type JacketPointId } from './loungeJacket';
import type { FlapFigures } from '../pockets';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

/**
 * The lounge's ids less the three that exist only for its own single-breasted front —
 * FW, the front edge at the waist, FR, where its cutaway starts rounding, and RD, where
 * its traced front edge rejoins the hem. The hacking's 41 *is* at the waist, so FW would
 * be 41 twice; and its bottom and front are **one** traced run from F round to 41, so
 * there is no knot between them to name — see `hackingJacketFromPlate.ts`.
 *
 * Every other id keeps its name, which is what lets the shared seam recipes in
 * `loungeJacketSeams.ts` draw this draft unchanged.
 */
export type HackingPointId = Exclude<JacketPointId, 'FW' | 'FR' | 'RD'>;

export type DraftCtx = GenericDraftCtx<HackingPointId, JacketMeasures, JacketDerived>;
export type PointDef = GenericPointDef<HackingPointId, JacketMeasures, JacketDerived>;
export type HackingPoints = GenericDraftPoints<HackingPointId>;

/** The book's own worked example, p. 107 — the lounge's measures with an inch more length and a quarter inch more across the back. */
export const HACKING_EXAMPLE_MEASURES: JacketMeasures = {
  naturalWaist: 16.5,
  fullLength: 30,
  xBack: 8,
  toElbow: 21,
  toCuff: 32,
  chest: 36,
  waist: 32,
  seat: 38.5,
};

// -- figures the book states -------------------------------------------------

/**
 * *"19 from D is 1″ for this style of jacket"*, and *"34 from D is the same as 19 from
 * D. (These amounts may be varied according to the amount of 'flare' required in the
 * skirt section.)"*
 *
 * The lounge puts 19 half an inch in front of D and derives 34 from the seat measure;
 * the hacking puts both an inch off D, one either side. That is the difference between
 * a lounge and a *skirty* coat in one figure, and the book says so — it is the flare,
 * and it is the only place the two side seams' crossing is set by style rather than by
 * the seat.
 *
 * **The seat measure therefore does not enter this draft.** On the lounge 34 is
 * *"the difference between the ½ chest and ½ seat measures"*; here it is an inch,
 * whatever the seat is. Flagged, because it means a hacking jacket cut for a big seat
 * gets no more room over it than one cut for a small one — the flare is style, and the
 * book leaves it to be varied.
 */
export const SKIRT_FLARE = 1;

/**
 * *"Shape the back side-seam as indicated, making point C 1½″ from the line squared
 * down from D"*, and *"making F 1½″ from the line squared down from D"* for the
 * forepart.
 *
 * The same inch and a half each way, so the two hem ends stand 3in apart while their
 * seat ends stand 2in apart: the skirt flares open below the seat, and the slit is cut
 * in that opening.
 */
export const HEM_FLARE = 1.5;

/**
 * *"The under-arm dart is terminated 2″ below the chest line."* Where the lounge's runs
 * from 20 itself, on the chest line.
 */
export const UNDER_ARM_DART_BELOW_CHEST = 2;

/** *"41 … is 1½″ in front of the centre line."* */
const TOP_BUTTON_OUT = 1.5;

/**
 * *"H from 40 is ¾″"* — the lounge's ½in, out by a quarter, steepening the gorge. The
 * same move the reefer makes and by the same amount. Drawn 0.61in on this plate, which
 * is the loose H dot this engraver sets on all three plates in the chapter; the text
 * wins, as it does there.
 */
const GORGE_H_BACK = 0.75;

// -- the one place the text and the plate disagree ----------------------------

/**
 * **The waist: ½ waist measure of CLOTH, laid from 5 with the tape stepping the
 * suppression.** p. 109, in full:
 *
 * > On the waist line apply ½ waist measure from 5 to 32.
 *
 * No ease, where the lounge's same instruction (p. 97) reads *"½ waist measure **plus
 * 2½″**"*. The page means what it says — the tailor's ruling — and the whole question is
 * what the tape does on its way from 5 to 32, because the waist line it is laid along is
 * **not all cloth**: the two pieces stand apart between B and 33, and the two darts are
 * intakes. Step over those three, and ½ waist means ½ waist of the cloth that will be
 * there when the coat is sewn.
 *
 * That closes without an ease figure of any kind:
 *
 *     cloth from 5 to 32   = (32 − 5) − ⅔S − ⅓S − ½in        S = the surplus 30 − 32
 *                          = (32 − 5) − S − the front dart
 *     set that to ½ waist  → 32 = (½ waist + 5 + 30 + the front dart) / 2
 *
 * On the book's own figures 32 lands at **18.875in**, the surplus is 1⅞in, the side seam
 * opens 1¼in at 33, the under-arm dart takes ⅝in — inside the lounge's *"should never be
 * suppressed more than ¾″"* — and the coat finishes 34¾in on a 32in waist.
 *
 * **The plate agrees.** It draws 32 at 19.03in against this construction's 18.875, and
 * the dart at 0.614in against ⅝. Every span of the drawn suppression, for the record:
 *
 * | span | drawn | this construction |
 * | --- | --- | --- |
 * | 5 → 32 | 18.49″ | 18.375″ |
 * | 32 → 30, the surplus | 1.724″ | 1.875″ |
 * | 32 → E (⅔) | 1.109″ | 1.25″ |
 * | E → 30 (⅓, the dart) | 0.614″ | 0.625″ |
 * | 33 in front of B | 1.015″ | 1.25″ |
 *
 * Worst 0.235in, on a plate whose landmark fit is 0.14in mean and 0.33in worst. The
 * lounge's *"plus 2½"* read straight gives a slightly better fit again (32 at 19.00) —
 * but it needs two words this page does not print.
 *
 * ---------------------------------------------------------------------------
 * WHAT IT COSTS, AND WHY IT IS NOT CARRIED TO THE LOUNGE
 * ---------------------------------------------------------------------------
 * **The two pages then apply their tapes differently**, and that is the honest weakness
 * of this reading. Step the lounge's tape the same way and its 32 falls at 20.13in
 * against a drawn 19.00in — half an inch outside anything that plate is worth — because
 * its instruction already carries the ease. So the lounge and the reefer keep the
 * straight tape, and this draft alone reads the bare ½ waist as cloth.
 *
 * The alternative arithmetic, if the tape should step the **turnings** too (¼in at each
 * side of the side seam, since in this chapter the drafted line is the cut line): 32
 * falls at 19.125in, nearer the drawn dot again, the surplus is 1⅝in and the coat
 * finishes 35¼in. Not taken, because the book calls the gap and the darts *"taken out"*
 * and never speaks of the turnings that way — but it is a quarter inch, and it is the
 * tailor's to settle.
 *
 * Two readings this is not, both weighed against the same dots: the bare ½ waist laid
 * **straight** (32 at 16.50in, a 30in finished waist, the under-arm dart at 1⁷⁄₁₆in and
 * the page's own side-seam check failing by an inch), and the lounge's *"plus 2½"*
 * borrowed wholesale (32 at 19.00in, 35in finished).
 */
export function waistPoint(halfWaist: number, x5: number, x30: number, frontDart: number): number {
  return (halfWaist + x5 + x30 + frontDart) / 2;
}

// -- figures the plate settles, because the text does not ---------------------

/**
 * How far above the bottom line C and F sit.
 *
 * *"It will be seen that the points C and F are slightly above the line squared from 4.
 * This gives a certain rounded contour to the bottom edge."* — a figure the book
 * withholds and calls slight. The plate draws C 0.31in above the bottom line and F
 * 0.35in above it, so one figure serves both: 0.3in, and flagged as guessed at that
 * precision rather than read.
 *
 * The book's own check on the pair is a *length*, not a height: *"The respective
 * lengths of back and forepart side-seams must agree; they should be checked before
 * cutting."* That is a check here and not a construction — the draft table prints the
 * two lengths and the test pins their difference — because the book states both hem
 * points outright, which it never did on the lounge (where F's height had to be solved
 * for from the same rule).
 */
export const HEM_RISE = 0.3;

/**
 * *"41 is located on the dropped suppression line and is 1½″ in front of the centre
 * line."*
 *
 * The **crease line's foot**, and with button-two fronts it rolls to the waist rather
 * than to the lounge's 3in below the chest line. What "the dropped suppression line" is
 * the book does not say; the plate does — 41 is drawn 0.37in below the waist line, with
 * the suppression's own line (32–E–30) on the waist line itself. So: the waist line
 * dropped ⅜in at the front, which is this figure, guessed at that rounding from a drawn
 * 0.37. The tailor has the question.
 */
export const SUPPRESSION_DROP = 0.375;

/**
 * The **pocket**, which is the hacking's own: *"Use 37 as pocket centre and mark the
 * moderate slope, as shown."*
 *
 * Two things the text leaves to the drawing, both measured on it:
 *
 * - **How high.** The book never restates the lounge's *"9½″ up from M"*; the plate
 *   draws 37 **10.56in** up from M, taken as 10½. (Relative to the waist line the two
 *   drafts are within a fifth of an inch of each other — the difference is mostly the
 *   inch of extra length — but the pocket is placed off M in this system, so the figure
 *   that moves is this one.)
 * - **The slope.** The drawn mouth rises **0.257in per inch** toward the front, 14.4°,
 *   and its ends are 6.37in apart. Both are kept: the rise, and `POCKET_MOUTH` — the
 *   tailor's 6½in standard, which this plate draws to within a sixteenth.
 *
 * **This is the one pocket in Ch X that is NOT parallel to the hem.**
 * The tailor's rule is that a hip pocket *"is always going to be parallel to the bottom
 * hem"*, and every other draft here follows it; this hem falls 0.083in per inch toward
 * the front and this mouth rises 0.257, 19° apart. The slant is the model — *"slanting
 * side pockets, with flaps"* — and the book asks for it in the sentence above, so it
 * stands as the style difference it is.
 */
export const POCKET_ABOVE_M = 10.5;
export const POCKET_SLOPE = 0.257;

/**
 * The **flap**, which is the lounge's — 2in deep, a ¼in kick at the back, the front
 * corner rounded — hung the way a slanted pocket's is. The tailor: *"for a slanted
 * pocket (on the hacking), the flap sides are more of a parallelogram (but the back side
 * still flared out the same way)."*
 *
 * So the two ends hang **plumb** rather than square to the mouth, and the depth is
 * measured down the page; the bottom edge stays parallel to the mouth, which is what
 * makes it a parallelogram. Diagram 19 draws exactly that: the back edge falls from
 * (9.90, −21.40) to (9.70, −23.15), which is plumb but for the kick, where square to
 * this mouth would carry it a quarter inch *forward* over the same drop. It also settles
 * the depth as a plumb one — 1.9in at the back against the 2in taken.
 */
export const POCKET_FLAP_SLANTED: FlapFigures = { ...POCKET_FLAP, sides: 'plumb' };

/**
 * How far apart the **two buttons** are: 4½in, drawn 4.56.
 *
 * *"Button-two fronts"* is the model (p. 107) where the lounge's plate draws three, and
 * the two go where the lounge's do — down the centre line, the top one `BUTTON_BELOW_41`
 * under 41, which here is the dropped suppression line rather than a point three inches
 * below the chest. Diagram 19 puts its rings at −17.71 and −22.27 against a drawn 41 at
 * −17.13, so the half inch under 41 is the lounge's own figure appearing twice, and only
 * the pitch is this page's. Style, plate-only, listed for the tailor.
 */
export const BUTTON_PITCH = 4.5;

/**
 * Where the **front dart** starts and stops, which on this draft is neither of the
 * places the lounge's does.
 *
 * The lounge's front dart runs from the top button's height down to the pocket mouth —
 * the tailor's two sentences, and its record carries them. Neither carries over here:
 * the top button is at the waist on a button-two front, so a dart starting there would
 * be widest at its own point; and the drawn dart does not reach the pocket at all.
 *
 * The plate draws it closed at both ends, from **4.27in below the chest line** to
 * **2.30in below the waist line**, widest ½in at 39 on the waist. Taken as 4¼ and 2¼,
 * plate-only, flagged. The under-arm dart is the one that still dies on the mouth, and
 * it is the one the book gives an end for: *"terminated 2″ below the chest line."*
 */
export const FRONT_DART_TOP_BELOW_CHEST = 4.25;
export const FRONT_DART_FOOT_BELOW_WAIST = 2.25;

/**
 * The **notch** and the **lapel peak**, as offsets from 24 — style, measured off the
 * plate, exactly as the lounge's and the reefer's are.
 *
 * *"The lapel is fairly bold in design for this type of garment, being about 4″ wide at
 * the top."* Against the lounge's notch at (3.3, 2.65) this one is set back and lower
 * (2.92, 3.19) and its peak stands far out (6.33, 3.85) — a wide lapel on a long roll,
 * which is what a two-button hacking jacket has. Measured along the notch line from the
 * crease line to the front edge that gives about 4.4in, which is the book's *"about
 * 4″"*; the draft table prints it both of the two ways that sentence can be read, as the
 * lounge's does.
 */
/**
 * The **chest dart** at the gorge — the lounge's, drawn much more raked.
 *
 * Diagram 19 hangs it from LN and its ink stops at y = −6.00, 2.81in below, having leaned
 * 0.79in back over that drop. Against the lounge's 3.35in and 0.104 of lean, this one is
 * shorter and three times as raked, which is the same difference the rest of this front
 * has: a longer roll and a notch set further back.
 *
 * A line and not a wedge, as the lounge's is — see `loungeJacket.ts#chestDart`.
 */
export const CHEST_DART_DROP = 2.81;
export const CHEST_DART_LEAN = 0.281;

export const HACKING_LAPEL_FIGURES: readonly SeamFigure[] = [
  {
    key: 'notchRun',
    label: 'the notch, in front of 24',
    value: 2.92,
    min: 1.5,
    max: 6,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate. Set BACK from the lounge\'s 3.3, which with the drop below it is what puts the notch below the collar on a long roll',
  },
  {
    key: 'notchDrop',
    label: 'the notch, below 24',
    value: 3.19,
    min: 1,
    // 4.4 and no lower: past that the gorge cannot hold both the square at H and its own
    // declared hollow. The lounge's ceiling is the same limit at its own notch.
    max: 4.4,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate, against the lounge\'s 2.65',
  },
  {
    key: 'peakRun',
    label: 'the peak, in front of 24',
    value: 6.33,
    min: 3,
    max: 9,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate. A wide lapel on a long roll, which is what a button-two hacking jacket has',
  },
  {
    key: 'peakDrop',
    label: 'the peak, below 24',
    value: 3.85,
    min: 1,
    max: 6,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate. Below the notch, so the lapel is notched and not peaked — the book\'s "about 4in wide at the top" is the check on the pair',
  },
];

/**
 * The **inlay** left on both pieces at the slit, and the only allowance in this repo
 * that is not the ¼in seam.
 *
 * *"Inlays are left on both back and forepart, as shown."* Shown, and not stated: the
 * plate's shaded strips run about 1in wide either side of the two seams below the tacks
 * — 0.95in on the back's, 1.15in on the forepart's. One inch, flagged.
 *
 * It goes on the stretch **below the tack** only: 19→C on the back and 34→F on the
 * forepart. That is what a slit is — the seam is sewn to the tack and left open below
 * it, so the two edges below need cloth to turn back rather than a seam allowance.
 *
 * **Outside the drafted line, not inside it**, which is the whole of the difference
 * between an inlay and a seam: everywhere else in Ch X the drafted edge is the cut edge
 * and the seam is sewn a quarter inch in, but an inlay is cloth *"only added when
 * cutting the pattern out of the cloth"* (`waistcoatPieces.ts#CENTRE_BACK_NET`). The
 * plate draws it so — the shaded strips lie outside the two side seams, stepping out at
 * the tacks. So the piece is cut an inch outside 19→C and 34→F and folds back onto them.
 */
export const INLAY = 1;

// -- the table ---------------------------------------------------------------

export const HACKING_POINTS: readonly PointDef[] = variantDefs<
  HackingPointId,
  JacketPointId,
  JacketMeasures,
  JacketDerived
>(
  JACKET_POINTS,
  {
    // FW is 41 twice over on this draft (41 is already at the waist, 1 1/2in out) and FR
    // knotted the lounge's cutaway, which this front does not have.
    drop: ['FW', 'FR', 'RD'],

    replace: [
      {
        id: 'LB',
        part: 'forepart',
        book: 'Shape the lapel and front edge as indicated.',
        reading:
          '**This repo\'s id, not the book\'s: the lapel edge\'s BELLY**, the fullest point of the round — the lounge\'s point with this draft\'s own round in it (`lapelEdgeRound`, 0.89in off the LP→41 chord, which is the figure Diagram 19 draws). How far down the roll it sits is shared with the other three: `lapel.ts#LAPEL_EDGE_FIGURES`.',
        resolve: (c) =>
          lapelEdgeBelly(c.p('LP'), c.p('41'), c.p('30'), figureIn(HACKING_JACKET_FIGURES, 'lapelEdgeRound', c.t), c.t),
      },
      {
        id: '23',
        part: 'forepart',
        book: '23 from 21 is ⅙ working scale plus ¾" (a little more than in the lounge).',
        reading:
          'On the chest line, 3¾in in front of 21 — the neck width at the front, a quarter inch wider than the lounge\'s and the book says so in the same breath. **Working** scale. The plate draws 3.60in, which is between the two readings and inside its own scatter (this engraver runs about 0.2in short across the mid-chest on all three plates); the parenthesis settles it. 24 is squared up from here, the front dart points at here, and 40 and H hang below here.',
        resolve: (c) => right(c.p('21'), c.d.workingScale / 6 + 0.75),
      },
      {
        id: '19',
        part: 'back',
        book: '19 from D is 1" for this style of jacket. Shape the back side-seam as indicated, making point C 1½" from the line squared down from D.',
        reading:
          'An inch **toward the front** of D on the seat line, where the lounge takes half an inch — *"for this style of jacket"* is the book naming the flare as the difference. Drawn 0.91in. It is also the **tack**: the side slit is left open from here down, so the seam below it carries an inlay rather than a seam allowance.',
        resolve: (c) => right(c.p('D'), SKIRT_FLARE),
      },
      {
        id: 'C',
        part: 'back',
        book: 'Shape the back side-seam as indicated, making point C 1½" from the line squared down from D. … It will be seen that the points C and F are slightly above the line squared from 4. This gives a certain rounded contour to the bottom edge.',
        reading:
          'The bottom of the **back\'s side seam**, 1½in in front of the D vertical and `HEM_RISE` above the bottom line. Not squared down from 19 as the lounge\'s is: the back\'s seam goes on flaring below the seat, half an inch further out again at the hem. Drawn 1.52in out and 0.31in up.',
        resolve: (c) => at(c.p('D').x + HEM_FLARE, c.p('4').y + HEM_RISE),
      },
      {
        id: '34',
        part: 'forepart',
        book: '34 from D is the same as 19 from D. (These amounts may be varied according to the amount of "flare" required in the skirt section.)',
        reading:
          'An inch **behind** D on the seat line — the mirror of 19, so the two side seams cross with 2in between them at the seat. The lounge derives its 34 from the seat measure (*"the difference between the ½ chest and ½ seat measures"*); this draft does not, and the parenthesis is the book saying why: the flare is style and is meant to be varied. See `SKIRT_FLARE` — the seat measure is unused in this draft because of it. Drawn 0.81in. The forepart\'s tack sits here.',
        resolve: (c) => left(c.p('D'), SKIRT_FLARE),
      },
      {
        id: 'F',
        part: 'forepart',
        book: 'Shape the forepart side-seam as indicated, making F 1½" from the line squared down from D. … The respective lengths of back and forepart side-seams must agree; they should be checked before cutting.',
        reading:
          'The bottom of the **forepart\'s side seam**, 1½in behind the D vertical and `HEM_RISE` above the bottom line — stated outright, where the lounge names F only as somewhere its seam arrives. So the equal-length rule the lounge has to *solve* F from is here what the book says it is: a **check**, run in the draft table and pinned in the tests. Drawn 1.50in back and 0.35in up.',
        resolve: (c) => at(c.p('D').x - HEM_FLARE, c.p('4').y + HEM_RISE),
      },
      {
        id: '32',
        part: 'forepart',
        book: 'On the waist line apply ½ waist measure from 5 to 32.',
        reading:
          'The waist, applied once across both pieces from the centre back seam at 5 — **½ waist of cloth**, the tape stepping the gap between B and 33 and both dart intakes, because the waist line it is laid along is not all cloth. No ease figure anywhere: 32 falls out of that as (½ waist + 5 + 30 + the front dart) / 2, which is 18⅞in on the book\'s figures against a drawn 19.03. Read instead as a bare ½ waist laid straight, 32 lands at 16½in, the under-arm dart takes 1⁷⁄₁₆in against the book\'s own ¾in cap and the coat finishes two inches under the body. See `waistPoint`.',
        resolve: (c) => at(waistPoint(c.m.waist / 2, c.p('5').x, c.p('30').x, FRONT_DART_WIDTH), c.p('2').y),
      },
      {
        id: '37',
        part: 'forepart',
        book: 'Use 37 as pocket centre and mark the moderate slope, as shown.',
        reading:
          'On 36\'s vertical, `POCKET_ABOVE_M` up from M. The hacking never restates the lounge\'s *"9½″ up from M"* and its own plate draws 10.56in, so the height is the drawing\'s. What the sentence does add is the **slope**: the mouth is not level here, and both darts die on it, so the slope tilts them — see `pocketMouth` below.',
        resolve: (c) => up(c.p('M'), POCKET_ABOVE_M),
      },
      {
        id: '38',
        part: 'forepart',
        book: 'Shape the under-arm and front darts at 38 and 39 in the same way as explained in the lounge draft, but suppress them slightly lower. The under-arm dart is terminated 2" below the chest line.',
        reading:
          'Where the under-arm dart is at its widest: squared down from 20, **on the waist line**. *"Slightly lower"* than the lounge\'s ¼in above it, and the plate says how much lower — both darts\' dots sit on the waist line itself, within 0.02in. Its width is still E→30, what is left of the front waist once the side seam and the front dart have had theirs — ⅝in, inside the lounge\'s stated cap of ¾in, and the plate draws 0.614. See `waistPoint`: read 32 as a bare ½ waist laid straight and the same dart takes 1⁷⁄₁₆in.',
        resolve: (c) => at(c.p('20').x, c.p('2').y),
      },
      {
        id: '39',
        part: 'forepart',
        book: 'Shape the under-arm and front darts at 38 and 39 in the same way as explained in the lounge draft, but suppress them slightly lower.',
        reading:
          'Where the front dart is at its widest, on the waist line beside 38 — the lounge\'s construction (aimed at 23, ½in wide) dropped the same quarter inch. The plate draws it on the waist line and at the same height as 38, as the lounge\'s pair are at the same height as each other.',
        resolve: (c) => at(c.p('23').x - 0.55, c.p('2').y),
      },
      {
        id: '40',
        part: 'forepart',
        book: '40 from 24 is ⅙ scale less ¾".',
        reading: 'On the vertical below 24, using the working scale as in the lounge. Diagram 19 moves H to ¾in behind this point.',
        resolve: (c) => down(c.p('24'), c.d.workingScale / 6 - 0.75),
      },
      {
        id: 'H',
        part: 'forepart',
        book: '40 from 24 is ⅙ scale less ¾"; H from 40 is ¾". Connect H and 24; place angle of square at H and draw a guide line for shaping the gorge.',
        reading:
          'Three-quarters of an inch **toward the back** of 40, level with it — the lounge\'s H moved out a quarter inch, steepening the gorge, which is the same move the reefer makes. Drawn 0.61in, this engraver\'s loose dot again. The square at H guiding the gorge is the lounge\'s construction, unchanged.',
        resolve: (c) => left(c.p('40'), GORGE_H_BACK),
      },
      {
        id: '41',
        part: 'forepart',
        book: '41 is located on the dropped suppression line and is 1½" in front of the centre line. N from 24 is 1⅛" for collar-stand; draw the crease line from N to 41.',
        reading:
          'The **top button**, and the foot of the crease line — out from the centre line as on the lounge, but down at the waist rather than 3in below the chest line, because these are **button-two fronts** and a two-button coat rolls to its top button at the waist. *"The dropped suppression line"* is not defined on the page; the plate draws 41 0.37in below the waist line with the suppression\'s own line on the waist line, so it is read as the waist line dropped `SUPPRESSION_DROP` at the front. Drawn 1.49in out.',
        resolve: (c) => at(c.p('22').x + TOP_BUTTON_OUT, c.p('2').y - SUPPRESSION_DROP),
      },
      {
        id: 'LN',
        part: 'forepart',
        book: 'Shape the lapel and front edge as indicated. The lapel is fairly bold in design for this type of garment, being about 4" wide at the top.',
        reading:
          '**This repo\'s id, not the book\'s: where the CHEST DART stands** — the corner where the curved gorge meets the lapel\'s straight top edge, as on the lounge, and not the notch. Style, measured off the plate: 2.92in in front of 24 and 3.19in below it, against the lounge\'s 3.3 and 2.65 — set back and dropped, which is what carries the edge round on a long roll. The gorge still arrives along the book\'s own square at H. The notch itself is NP.',
        resolve: (c) => at(c.p('24').x + figureIn(HACKING_LAPEL_FIGURES, 'notchRun', c.t), c.p('24').y - figureIn(HACKING_LAPEL_FIGURES, 'notchDrop', c.t)),
      },
      {
        id: 'LP',
        part: 'forepart',
        book: 'The lapel is fairly bold in design for this type of garment, being about 4" wide at the top.',
        reading:
          '**This repo\'s id, not the book\'s: the lapel point**, where the notch line reaches the front edge and the top of that edge. Style, measured off the plate: 6.33in in front of 24 and 3.85in below it, which stands it about 0.6in outside 41 — the edge bows out above the button and comes back to the button\'s line at the roll. The width that gives, measured along the notch line from the crease line, is about 4.4in against the book\'s *"about 4″"*.',
        resolve: (c) => at(c.p('24').x + figureIn(HACKING_LAPEL_FIGURES, 'peakRun', c.t), c.p('24').y - figureIn(HACKING_LAPEL_FIGURES, 'peakDrop', c.t)),
      },
      {
        id: 'NP',
        part: 'forepart',
        book: 'Shape the lapel and front edge as indicated.',
        reading:
          '**This repo\'s id, not the book\'s: the NOTCH**, 1⅝in back along the gorge from the lapel point — the tailor\'s rule for a single-breasted coat, the lounge\'s figure on this draft\'s own edge. p. 109 gives no figure and Diagram 19 marks no point; what it draws at LN is the chest dart. See `lapel.ts#NOTCH_FROM_LAPEL_EDGE`.',
        resolve: (c) => along(c.p('LP'), c.p('LN'), NOTCH_FROM_LAPEL_EDGE),
      },
    ],
  },
  'HACKING_POINTS',
);

export interface DraftedHacking {
  readonly points: HackingPoints;
  readonly d: JacketDerived;
}

export function draftHacking(m: JacketMeasures = HACKING_EXAMPLE_MEASURES, t?: SeamTuning): DraftedHacking {
  const d = deriveJacket(m);
  return { points: resolvePoints(HACKING_POINTS, m, d, 'draftHacking', t), d };
}

// -- constructions the pieces and annotations share ---------------------------

/**
 * The **sloped pocket mouth**, centred on 37 — *"mark the moderate slope, as shown."*
 *
 * The lounge's runs parallel to its hem, the tailor's general rule for a hip pocket.
 * Here the book asks for a slant instead — the model's *"slanting side pockets"* — so the
 * mouth is drawn at the plate's `POCKET_SLOPE` and the under-arm dart is tilted with it:
 * it dies on this line, so it follows wherever the line goes.
 */
export function pocketMouth(p: HackingPoints): { back: Point; front: Point } {
  // Half the mouth's LENGTH along its own slope, not half of it in x: the mouth is
  // POCKET_MOUTH of pocket either way up, and measuring the run instead would make a
  // sloped pocket longer than a level one by the slope.
  const run = POCKET_MOUTH / 2 / Math.hypot(1, POCKET_SLOPE);
  const rise = run * POCKET_SLOPE;
  return {
    back: at(p['37'].x - run, p['37'].y - rise),
    front: at(p['37'].x + run, p['37'].y + rise),
  };
}

/**
 * The under-arm dart: squared down from 20 as the lounge's is, but **starting 2in below
 * the chest line** — *"The under-arm dart is terminated 2″ below the chest line"* — and
 * dying on the sloped pocket mouth.
 *
 * Its width is E→30, what is left of the front waist once the side seam and the front
 * dart have had theirs. With this draft's 32 that is ⅝in, inside the lounge's *"should
 * never be suppressed more than ¾″"* — and it is `waistPoint` that keeps it there: read
 * 32 as a bare ½ waist laid straight and the same dart takes 1⁷⁄₁₆in.
 */
export function underArmDart(p: HackingPoints): { tipUp: Point; tipDown: Point; belly: Point; width: number } {
  const x = p['20'].x;
  return {
    tipUp: at(x, p['1'].y - UNDER_ARM_DART_BELOW_CHEST),
    tipDown: at(x, onMouth(p, x)),
    belly: p['38'],
    width: underArmWidth(p['30'].x - p['E'].x),
  };
}

/**
 * The front dart: the lounge's axis — aimed at 23, ½in wide at 39 — **closed at both
 * ends inside the piece**, which is what the plate draws. See
 * `FRONT_DART_TOP_BELOW_CHEST`.
 */
export function frontDart(p: HackingPoints): { tipUp: Point; tipDown: Point; belly: Point; width: number } {
  const axisFrom = p['23'];
  const axisTo = p['39'];
  const onAxisAtY = (y: number): Point => {
    const t = (y - axisFrom.y) / (axisTo.y - axisFrom.y);
    return at(axisFrom.x + (axisTo.x - axisFrom.x) * t, y);
  };
  return {
    tipUp: onAxisAtY(p['1'].y - FRONT_DART_TOP_BELOW_CHEST),
    tipDown: onAxisAtY(p['2'].y - FRONT_DART_FOOT_BELOW_WAIST),
    belly: p['39'],
    width: 0.5,
  };
}

/** The height of the sloped mouth at a given x — where a dart dies on it. */
function onMouth(p: HackingPoints, x: number): number {
  return p['37'].y + (x - p['37'].x) * POCKET_SLOPE;
}

/** Level with the waist line at the front edge: the dropped suppression line 41 sits on. */
export function suppressionLine(p: HackingPoints): { back: Point; front: Point } {
  return { back: at(p['30'].x, p['41'].y), front: at(p['41'].x, p['41'].y) };
}
