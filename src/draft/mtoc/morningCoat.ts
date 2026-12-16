/**
 * The Morning Coat — MTOC Vol. I, Diagram 27, pp. 132–136 — as a reviewable table of
 * points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as printed, `reading:` in plain English,
 * `resolve:` in code. Correct a `reading` and its `resolve` together, never one alone.
 * `npm run draft:table -- mtoc-morning-coat` prints them beside the coordinates they
 * produce, which is the form to check against the engraving.
 *
 * ---------------------------------------------------------------------------
 * THE FIRST BODY-COAT, AND WHAT THAT CHANGES
 * ---------------------------------------------------------------------------
 * p. 132 defines the family: *"The term body-coat is used to describe a type of garment
 * which fits the figure closely in the waist section."* A lounge, a reefer or a waistcoat
 * is a garment cut in one piece from shoulder to hem. This one is **cut across at the
 * waist**, and that is the whole of what makes it different:
 *
 * - **four pieces a side** rather than two or three: back, sidebody, forepart, skirt;
 * - **a separate sidebody**, where Diagram 15's lounge does the same work with a dart —
 *   so this draft has two vertical seams between the centre back and the front edge
 *   where the lounge has one;
 * - **a fashion waist**, ¾in above the natural one, which every waist figure is taken
 *   from and which is the point of the *"more extreme style … not really satisfactory"*
 *   parenthesis on p. 133;
 * - **a skirt** whose front contour is one long sweep — the cut-away — and whose waist
 *   edge is drafted ½in low at both ends *"for the two seams taken when the skirt
 *   section is sewn at the waist"*.
 *
 * The construction above the waist is Diagram 15's, shifted by one numeral, and p. 133
 * says so: *"In many ways, the system of construction resembles that of the lounge and
 * kindred coats; only the style features differ."* Point for point, MTOC's lounge 12→13→
 * 14→15→16 is this draft's 11→12→13→14→15, its 20→21→22→23 is this one's 19→20→21→22,
 * and its 24→25→26 is this one's 23→24→25. That correspondence is worth having in view
 * when a fraction is doubtful: it is the cheapest check there is, and
 * `docs/mistakes.md` §12h is what happens without it.
 *
 * ---------------------------------------------------------------------------
 * THIS PLATE MEASURES TRUE
 * ---------------------------------------------------------------------------
 * As Diagrams 15, 16, 19 and 21 do, and it was proved rather than assumed: against a
 * frame taken from 1→21 across the chest line and 0→4 down the back line, **nineteen**
 * printed spans come back within 0.36in and most within a tenth — see
 * `docs/sources/mtoc/morning-coat/README.md`, which has the table, and
 * `landmarks.json`, whose fifty landmarks fit at a mean residual of 0.17in. So a drawn
 * distance on this page is evidence, and every direction below that the text leaves open
 * was settled by measuring the plate.
 *
 * Its scatter is about ±0.2in; anything past ~0.4in is a finding. **There is exactly one**,
 * and it is 37 — the book puts it ⅝in below the fashion waist line and the engraving
 * draws 1.05in. The text wins, as always, and it is on the open list.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here. The origin is the book's own point
 * **0** at the top of the back construction line, the draft builds **downward**, so every
 * y below the top line is negative. x runs from the centre back toward the front.
 *
 * Heights, for orientation:
 *
 *     8 . . . . . . the back neck point           y = +¾″
 *     0 . . . . . . the top line                  y = 0
 *     23  . . . . . the front neck point          ¼″ below the top line
 *     9 . . . . . . ¼ of 0→1
 *     10, 11  . . . the across-back line          ½ of 0→1
 *     1, 12, 18–22, A, B, M  . . the chest line   ½ working scale + ¼″ below the top line
 *     2, 5, 5X, 27–31, R, S  . . the NATURAL waist line   natural waist + ¼″
 *     3 . . . . . . the FASHION waist line        ¾″ below that — the coat's own waist
 *     33, 34, 35  . the seat line                 8″ below 32
 *     4, 6  . . . . the bottom line               full length + ½″ below the top line
 *     36  . . . . . the skirt's own bottom        ½″ below that, for the two waist seams
 */

import type { Point } from '../../geom/types';
import { deriveJacket, type JacketDerived, type JacketMeasures, JACKET_SEAM_ALLOWANCE } from '../jacketMeasures';
import { along, at, dist, down, halfway, left, onLineAtY, rayMeetsLine, right, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { lapelEdgeBelly } from '../lapel';
import { chestDart } from './loungeJacket';
import { MORNING_COAT_FIGURES } from './morningCoatSeams';
import type { FlapFigures } from '../pockets';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type MorningPointId =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20'
  | '21' | '22' | '23' | '24' | '25' | '26' | '27' | '28' | '29' | '30'
  | '31' | '32' | '33' | '34' | '35' | '36' | '37' | '38' | '39' | '40'
  | '41' | '42' | '5X'
  | 'A' | 'B' | 'C' | 'D' | 'H' | 'M' | 'N' | 'R' | 'S'
  // Thirteen ids this repo mints. Four carry the two "steps" and the two bottom corners of
  // the seam between sidebody and forepart, which the book describes in words and never
  // letters; one is the point ⅝in out from N that the sidebody hangs off and the book
  // names only as "a point"; one is where the scye's stated ½in hollow is measured; one
  // is the corner the alternative cut line from S turns at; one is the foot of the TAIL,
  // which the engraving draws dashed and the page never mentions; three carry the CHEST
  // DART the engraving cuts into the gorge; and two are the lapel, which the book leaves
  // at "matters of style and taste".
  | 'NX' | 'SB' | 'SF' | 'SG' | 'FG' | 'SH' | 'SP' | 'BT' | 'GE' | 'CD' | 'LC' | 'LP' | 'LB';

/**
 * The book's own worked example, p. 133 — the lounge's eight measures with a 40in length.
 *
 * It lives here rather than beside the module because every default in this draft has to
 * be *this* body: a morning coat drafted on Diagram 15's 29in length has its skirt guides
 * inside out and does not build at all.
 */
export const MORNING_COAT_EXAMPLE_MEASURES: JacketMeasures = {
  naturalWaist: 16.5,
  fullLength: 40,
  xBack: 7.75,
  toElbow: 20.5,
  toCuff: 31.5,
  chest: 36,
  waist: 32,
  seat: 38.5,
};

export type DraftCtx = GenericDraftCtx<MorningPointId, JacketMeasures, JacketDerived>;
export type PointDef = GenericPointDef<MorningPointId, JacketMeasures, JacketDerived>;
export type MorningPoints = GenericDraftPoints<MorningPointId>;

// -- figures the book states -------------------------------------------------

/**
 * The **"step"**, ¼in, and this draft has **two of them at one point**: *"17 from 16 is
 * ¾″; make a 'step' at 17, as shown"* on the sidebody, and *"make a 'step' at 17, as
 * shown, similar to that on the sidebody"* on the forepart.
 *
 * It is the seam allowance made visible — the same device as Diagram 15's, and the same
 * quantity, so it is `JACKET_SEAM_ALLOWANCE` and stated separately for the lounge's
 * reason. What is new here is that **both** pieces make one at the same point, so the
 * armhole's two ends sit ½in apart on the paper: the sidebody's stops ¼in behind 17 and
 * the forepart's ¼in in front of it. Sewn, the seam eats both quarters and the two ends
 * are the same stitch.
 *
 * The engraving draws exactly that. Its jog at 17 measures **0.48in** end to end, where
 * one step alone would be a quarter — which is what settled the reading.
 */
export const STEP = JACKET_SEAM_ALLOWANCE;

/**
 * How much of the waist surplus each of the two vertical seams takes: *"Measure the
 * distance between 27 and 28; take out just under half of this amount from 29 to 30 and
 * a similar amount from 5X to 31."*
 *
 * "Just under half" is a fraction the book declines to state, so it is a figure here.
 * The plate settles it: on a book surplus of 1¾in the engraving takes **0.87in** at
 * 29→30 and **0.82in** at 5X→31, which are 0.497 and 0.469 of it. 0.48 is between them.
 *
 * **The amounts do not add up, and that is the book's doing rather than a
 * misreading.** Two shares of 0.48 come to 1.68in, and the dart at R then takes another
 * ½in, so 2.18in is suppressed out of 1.75in of surplus and the coat finishes about
 * 0.86in tighter on the girth than 28 marks it. The plate draws all three amounts, so
 * the drawing agrees with the text; whether the ½in at R is meant to be *inside* the
 * two "just under half"s is the question for the tailor, and it is on the open list.
 */
export const WAIST_TAKE_SHARE = 0.48;

/** *"The one marked at R is suppressed about ½″."* Drawn 0.54in between the dart's two sides. */
export const R_DART_WIDTH = 0.5;

// *"If preferred, a ¼″ dart can be taken out at R and a front dart of ¼″ taken at S."*
//
// The alternative arrangement, and **not** what this draft builds: the page offers it,
// and the model it draws in full is the single ½in dart at R. Recorded here and not as a
// constant because nothing draws it. The sentence that follows it — *"the pattern will be
// cut along the line from S and pleated over in the scye between 20 and 26"* — is
// `slashRotate.ts`'s manipulation, which Müller's waistcoat already does and which this
// draft would need if the tailor wants the S dart.

// -- figures the plate settles, because the text does not ---------------------

/**
 * Where the dart at **R** stands. **The book places it nowhere at all** — it says only
 * *"The one marked at R"*, and the mark is on the drawing.
 *
 * Measured on the plate: its two waist dots straddle **x = 10.94**, which is 0.44in in
 * front of 19 and rather less than halfway from 29 to 27. Its upper point is 3½in above
 * the waist line and its lower one **dies on the waist seam** — the drawn legs are still
 * 0.23in apart a quarter inch below the waist line, meet at about ⅓in below it, and the
 * drawn seam passes another ⅓in under that. So the fish is shut before the seam reaches
 * it: the dart is the forepart's, and nothing of it runs on into the skirt.
 *
 * Stated as an offset from 19 because 19 is the nearest drafted point and because that is
 * the construction the drawing suggests: the dart points up toward the bottom of the scye.
 */
const R_FROM_19 = 0.44;
/** How far above the natural waist line the dart at R reaches. Measured on the plate at 3.5in. */
export const R_ABOVE_WAIST = 3.5;

/**
 * Where **S** stands: measured at **x = 14.97** on the natural waist line, which is
 * **2.16in in front of 20**.
 *
 * Same standing as R — the book marks it and never places it. S is the foot of the
 * dot-dash cut line that the alternative dart arrangement uses, and the line runs from
 * here up to SP and on into the scye between 20 and 26. Anchored to 20 because 20 is the
 * point the book's own sentence names and because the cut ends between 20 and 26.
 */
const S_IN_FRONT_OF_20 = 2.16;

/**
 * The corner the cut line from **S** turns at, drawn as a dot of its own: **0.55in behind
 * 22 and 0.73in below the chest line**, both measured.
 *
 * The engraving runs the cut from S up to here almost plumb — leaning a tenth of an inch
 * forward per inch of rise — and only then swings it back into the armhole. Drawn as one
 * straight line from S into the scye instead, it leans backwards the whole way, which is
 * the wrong angle for a cut that has to open at the waist.
 */
const S_CUT_TOP_BEHIND_22 = 0.55;
const S_CUT_TOP_BELOW_CHEST = 0.73;

/**
 * How far the sidebody's bottom-front corner is **"sprung" out from 30**: 0.1in,
 * measured.
 *
 * *"Shape the bottom of sidebody from 32 to a point ½″ above the fashion waist line,
 * slightly 'sprung' out from 30."* The height is the book's; the spring is a word. The
 * plate draws the corner 0.09in in front of 30, which is as slight as "slightly" gets and
 * is what is carried here.
 */
const SIDEBODY_SPRING = 0.1;

/**
 * The **lapel**, which the book leaves at *"Shape and width of the lapel are largely
 * matters of style and taste"* and then checks with one figure: *"In the present draft
 * the width of the lapel at the position of D is 4″ from the crease line, C–42."*
 *
 * So all seven figures below are measured off the engraving, and the book's own 4in is a
 * **consequence** printed by the draft table rather than an input — exactly as on the
 * lounge and the dinner jacket.
 *
 * The peak is stated in the **crease line's own frame** — how far up C–42 from 42, and
 * how far off it — because that is the frame `lapel.ts#lapelMeasures` compares lapels in,
 * and because a peaked lapel's point is a statement about the crease rather than about
 * any drafted point near it. The gorge's end is stated off 23, which is the point the
 * gorge starts from, and corner to corner with the drawn 23 rather than the drafted one,
 * so that the engraver's own 0.13in there cancels instead of being carried.
 *
 * This lapel is **peaked**, not notched: p. 133's model is *"Button-one; pointed lapels"*,
 * and the drawing bears it out — the peak stands 4.21in off the crease and 1¾in above the
 * corner the gorge ends at, where a notched lapel's point falls below it. A peaked lapel
 * has no notch, so what the two remaining figures carry is not one: the narrow V the
 * engraving cuts between the gorge's end and the corner the top edge leaves from is the
 * **chest dart**, standing in the gorge — the same dart Diagram 15 hangs from its own
 * gorge corner (`lapel.ts#NOTCH_FROM_LAPEL_EDGE`), taken out here rather than left as a
 * bare seaming line.
 *
 * Read this way the three peaked-lapel spans land where Diagram 21's do: a top edge of
 * 3⁷⁄₁₆in against the dinner jacket's 3³⁄₁₆in, a corner ⅞in off the crease against its 2in,
 * and 3¹¹⁄₁₆in down the crease against its 4¹⁄₁₆in.
 */
export const MORNING_LAPEL_FIGURES: readonly SeamFigure[] = [
  {
    key: 'lapelWidth',
    label: 'the peak, off the crease line',
    value: 4.2,
    min: 2.5,
    max: 6,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate at 4.21in square from C-42. The book\'s own check is "4in at the position of D", which is a different place on the same edge and comes out at 3.92in drawn — the draft table prints both',
  },
  {
    key: 'peakUp',
    label: 'the peak, up the crease from 42',
    value: 12.8,
    min: 8,
    max: 15,
    step: 0.1,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate at 12.78in along C-42 from the break at 42. With the width above it this is the peak, and the two together are the whole of what makes the lapel pointed',
  },
  {
    key: 'gorgeEndRun',
    label: 'the gorge\'s end, in front of 23',
    value: 2.93,
    min: 1,
    max: 5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate at the CORNER the drawn gorge stops at, 2.93in in front of the drawn 23 and 3.26in below it. That corner is the BACK leg of the chest dart, and the lapel\'s own top edge leaves from the dart\'s front leg half an inch further on. The book gives the gorge neither a figure nor an end',
  },
  {
    key: 'gorgeEndDrop',
    label: 'the gorge\'s end, below 23',
    value: 3.26,
    min: 2,
    max: 7,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate, corner to corner with the drawn 23 so the engraver\'s local error cancels. It sits a little ABOVE D and 3.4in down the crease from its head, which is what puts the top edge at 3¼in — the dinner jacket\'s peaked lapel measures 3³⁄₁₆in for the same span',
  },
  {
    key: 'dOffTheSquare',
    label: 'D, the square\'s arm opened toward 23 by',
    value: 4.2,
    min: 0,
    max: 10,
    step: 0.1,
    unit: 'deg',
    basis: 'read',
    why: 'The square taken literally puts the arm 16.7° below the horizontal and D 0.37in below the drawn dot — half an inch to the tailor\'s eye on the drawn piece. The drawing has D 5.00in from H at 12.5°, so this is the 4.2° between them. It is a correction to a DIRECTION and not to the book\'s 5in, which comes out exact; most of it is H, drawn 0.16in above where "back ¾″" puts it',
  },
  {
    key: 'chestDartTake',
    label: 'the chest dart, taken out at the gorge',
    value: 0.5,
    min: 0,
    max: 1,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The two corners the engraving cuts between are 0.50in apart and level to within 0.05in, so the dart\'s mouth is half an inch of the gorge. Diagram 15 draws the same dart as a bare line and takes nothing out — "it is not opened—seamed only" — and this page draws it opened',
  },
  {
    key: 'chestDartDepth',
    label: 'the chest dart, deep',
    value: 2.55,
    min: 1,
    max: 4,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate: the V\'s point sits 2.55in below the middle of its mouth. Diagram 15\'s own chest dart hangs 3.35in and takes nothing out; a shorter dart that is opened suppresses about as much',
  },
];

/**
 * How far the chest dart's point leans **back** per inch of its depth: 0.31, measured —
 * the V's point is drawn 0.78in behind the middle of its mouth over a 2.55in drop.
 *
 * Diagram 15's own chest dart leans 0.104 and Diagram 19's a good deal more, so the lean
 * is each draft's own and is passed into `lapel.ts#chestDart` rather than fixed there.
 */
const CHEST_DART_LEAN = 0.31;

/**
 * Where the round sits on the front edge below the peak — the same quantity the lounge's
 * variations call `lapelEdgeRound`, declared in `morningCoatSeams.ts` because it
 * is a seam's shape and not a point.
 *
 * `LB` reads it through `lapel.ts#lapelEdgeBelly`, which is the shared construction: the
 * fullest point of the roll, `lapelBellyAt` of the way down from the peak to the break.
 */

/** *"make D from H about 5″."* The book's own figure, and the drawn dot is 5.00in from H. */
const D_FROM_H = 5;

/** *"C from 23 is 1″ for the collar-stand."* Level with 23; the plate draws it 0.04in above. */
const COLLAR_STAND = 1;

/**
 * The pocket. **The text gives it in one clause and no figures at all**: *"There is
 * usually an outside breast-pocket, and there are pockets in the pleats."*
 *
 * So there is no side pocket on this coat to place — the pockets are in the back's
 * pleats, which is a making-up matter and not a drafting one — and the breast pocket is
 * the only one on the forepart. Diagram 27 draws neither. The tailor's standard mouth is
 * carried so the draft table has something to print, and the whole thing is on the open
 * list: a breast pocket's position is style, and this repo has no reading for it.
 */
export const POCKET_MOUTH = 6.5;
/** The flap this coat does not have: kept so `pockets.ts`'s type is satisfied where a draft asks. */
export const POCKET_FLAP: FlapFigures = { depth: 2, backKick: 0.25, frontRound: 0.7 };

/** 40 ligne is the trade's unit for a button; 32 of them is the usual coat front button. */
export const LIGNE = 1 / 40;
export const BUTTON_DIAMETER = 32 * LIGNE;

/**
 * The dart at R: its two points and the width it is suppressed by.
 *
 * It **ends on the waist seam** and does not cross it. The plate's legs are still 0.23in
 * apart a quarter inch under the natural waist line and have met by a third of an inch
 * under it, which is above the drawn seam — so the whole dart belongs to the forepart and
 * the skirt gets none of it. What the skirt gets instead is the page's own separate
 * offer: *"It is sometimes an advantage to take out a small dart in the skirt section,
 * just below 29–30."*
 *
 * Taken to the seam rather than to a measured drop below the waist line, because the seam
 * is what the dart has to stop at and its height at R moves with the draft.
 */
export function rDart(p: MorningPoints): { readonly tipUp: Point; readonly tipDown: Point; readonly belly: Point; readonly width: number } {
  return {
    tipUp: up(p['R'], R_ABOVE_WAIST),
    tipDown: rayMeetsLine(p['R'], { x: 0, y: -1 }, p['FG'], p['37']),
    belly: p['R'],
    width: R_DART_WIDTH,
  };
}

/**
 * The single button this coat closes with — *"Button-one"* — **on the centre line**, level
 * with the break at 42.
 *
 * 42 is the front EDGE at the break, 1¼in in front of 21; the button stands back from it
 * by that whole 1¼in, which is the button stand. Diagram 15 puts its own three on 22's
 * line for the same reason (`loungeJacket.ts#frontButtons`), and a button drawn at 42
 * hangs half its diameter off the edge of the cloth.
 */
export function frontButton(p: MorningPoints): Point[] {
  return [at(p['21'].x, p['42'].y)];
}

export const MORNING_POINTS: readonly PointDef[] = [
  // -- the back's construction lines ----------------------------------------
  {
    id: '0',
    part: 'back',
    book: 'Square from 0.',
    reading:
      'The origin, at the **top** of the back construction line — the nape. Diagram 9 (p. 74) defines it for the whole of the coat-and-waistcoat half of the book, so it is the same 0 every other MTOC draft here starts from. The draft builds downward and every y below is negative.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'back',
    book: '1 from 0 is ½ working scale plus ¼".',
    reading:
      'The **chest line**, and the depth of scye — 9¼in on the book\'s figures. **Working** scale, named. The quarter inch is this draft\'s own: Diagram 15\'s lounge takes ½ working scale bare, and the body-coat drops its chest line a quarter lower. Ch IV (p. 27) is why ½ working scale at every size — *"Depth of scye one-sixth of chest measure plus 3″"* is ½ working scale identically and ½ chest scale only at 36in.',
    resolve: (c) => down(c.p('0'), c.d.workingScale / 2 + 0.25),
  },
  {
    id: '2',
    part: 'back',
    book: '2 from 0 is the natural waist length plus ¼".',
    reading:
      'The **natural waist line**, straight down the back construction line. A measured length with a quarter inch added, exactly as the lounge takes it — the coat is worn over a waistcoat, which takes the natural waist bare.',
    resolve: (c) => down(c.p('0'), c.m.naturalWaist + 0.25),
  },
  {
    id: '3',
    part: 'back',
    book: '3 from 2 is ¾" for the fashion waist. (This amount may be taken as a good standard for style. A more extreme style is sometimes adopted, in which the fashion waist is placed on the "natural" position; but this is not really satisfactory.)',
    reading:
      '**The fashion waist line** — the coat\'s own waist, ¾in below the body\'s. It is the line the whole of this draft below the chest is measured from: 32 is ¼in below it, the sidebody\'s bottom ½in above it, 37 ⅝in below it. The parenthesis is the book putting a floor under the style: ¾in is standard and nothing is a *lower* fashion waist than the natural one.',
    resolve: (c) => down(c.p('2'), 0.75),
  },
  {
    id: '4',
    part: 'back',
    book: '4 from 0 is the full length plus ½".',
    reading:
      'The **bottom line**, 40½in below the top line on the book\'s 40in length. The half inch is the same kind of addition as 2\'s quarter: the length is taken on the body and the coat hangs a little longer than the tape reads. The plate draws it 40.50in below, which is exact.',
    resolve: (c) => down(c.p('0'), c.m.fullLength + 0.5),
  },
  {
    id: '5',
    part: 'back',
    book: '5 from 2 is ½".',
    reading:
      'The centre back seam\'s waist point, ½in **toward the front** along the natural waist line. Direction from the plate, which draws it 0.48in in front of 2, and from every other MTOC coat, which marks the same half inch in at the same place. The waist measure is applied from here, not from 2.',
    resolve: (c) => right(c.p('2'), 0.5),
  },
  {
    id: '6',
    part: 'back',
    book: 'Connect 5 to 1 and square down to the bottom parallel with the line, 3-4, thus establishing 6.',
    reading:
      'The bottom of the centre back seam. 3–4 is the back construction line itself, so *"parallel with"* it means **plumb**: below the waist the seam runs straight down from 5 and 6 is the same ½in in. The seam is therefore 0–1–5–6, slanting only between the chest and the waist, which is where the back\'s own suppression is taken.',
    resolve: (c) => at(c.p('5').x, c.p('4').y),
  },
  {
    id: '7',
    part: 'back',
    book: '7 from 0 is ⅙ working scale plus ¼".',
    reading:
      'The **back neck**\'s width, 3¼in on the book\'s figures, squared out from 0 along the top line. Same figure and same fraction as Diagram 15 — ⅙ is what this system uses for a neck width, and the lounge\'s own record says what a ⅛ read here would cost (`docs/mistakes.md` §12h).',
    resolve: (c) => right(c.p('0'), c.d.workingScale / 6 + 0.25),
  },
  {
    id: '8',
    part: 'back',
    book: 'Square up ¾" from 7 to 8.',
    reading:
      'The **back neck point** — the one point above the top line, ¾in up from 7. The back shoulder seam runs from here and the back neck is shaped from here round to 0.',
    resolve: (c) => up(c.p('7'), 0.75),
  },
  {
    id: '9',
    part: 'back',
    book: '9 from 0 is ¼ of the distance between 0 and 1.',
    reading:
      'A construction height, a quarter of the way down to the chest line. It carries **13**, which is what the forepart\'s shoulder is aimed at — *"Draw a line from 23 to 13"* — so this one proportion ties the two shoulders together.',
    resolve: (c) => down(c.p('0'), dist(c.p('0'), c.p('1')) / 4),
  },
  {
    id: '10',
    part: 'back',
    book: '10 is midway between 0 and 1.',
    reading: 'The **across-back line**, halfway down to the chest line. The across-back is stepped off along it.',
    resolve: (c) => down(c.p('0'), dist(c.p('0'), c.p('1')) / 2),
  },
  {
    id: '11',
    part: 'back',
    book: '11 from 10 is the x-back plus one seam. (The upper part of centre back is sewn in the mark.)',
    reading:
      'The **across-back**, on the across-back line — 8in on the book\'s figures. The parenthesis is the argument and the lounge prints it too: the x-back is measured on the body, the centre back seam takes a ¼in turning out of the drafted back, so the pattern has to be one seam wider than the body for the finished back to measure the body. *"The upper part"* is a sharper statement than the lounge\'s — this back is net at the top and the seam below the waist carries its turning like any other.',
    resolve: (c) => right(c.p('10'), c.m.xBack + JACKET_SEAM_ALLOWANCE),
  },
  {
    id: '12',
    part: 'back',
    book: 'By the line 10-11 square up and down to locate 12, 13, and 14.',
    reading:
      'On the **chest line**, squared down from 11. The vertical through 11 carries 12, 13 and (through 13) 14; 16 and 18 are stepped off 12, so this point is where the back stops and the sidebody starts.',
    resolve: (c) => at(c.p('11').x, c.p('1').y),
  },
  {
    id: '13',
    part: 'back',
    book: 'By the line 10-11 square up and down to locate 12, 13, and 14.',
    reading:
      'On the **9 line**, squared up from 11. Two jobs, as the lounge\'s 14 has: 14 is measured up from it, and the forepart\'s shoulder line is aimed at it — *"Draw a line from 23 to 13"*.',
    resolve: (c) => at(c.p('11').x, c.p('9').y),
  },
  {
    id: '14',
    part: 'back',
    book: '14 from 13 is ½"; 15 from 14 is ¾".',
    reading:
      'Half an inch **up** from 13, on the same vertical. Direction from the plate, which draws 14 0.58in above 13. A construction point only — 15 is stepped out from it and nothing runs through it.',
    resolve: (c) => up(c.p('13'), 0.5),
  },
  {
    id: '15',
    part: 'back',
    book: '14 from 13 is ½"; 15 from 14 is ¾".',
    reading:
      'The **back shoulder point**, ¾in **out** from 14 and level with it. Direction from the plate: 0.70in out and 0.07in up. The back shoulder seam is 8→15, the back scye runs from here down to N, and 24 is measured against 8→15\'s own length.',
    resolve: (c) => right(c.p('14'), 0.75),
  },
  {
    id: 'N',
    part: 'back',
    book: 'N from 11 is ⅝"; connect to 15. This location of N will bring the seam to the position of the dropped sleeve pitch, described in the article on sleeve cutting.',
    reading:
      'Where the back\'s scye stops and its **blade seam** starts, ⅝in **below** 11 on the same vertical. Direction from the plate, which draws it 0.63in below. The second sentence is the book explaining itself: the back/sidebody seam ends up where the sleeve is pitched, which is why the seam is worth putting here rather than anywhere else on the armhole.',
    resolve: (c) => down(c.p('11'), 0.625),
  },
  {
    id: 'A',
    part: 'back',
    book: 'Draw a line from N to 2, thus locating A.',
    reading:
      'Where the line from N to the natural waist crosses the **chest line** — 5.22in out on the book\'s figures, drawn 5.12in. A is not on any seam: it exists only to place M, which is the blade seam\'s own belly.',
    resolve: (c) => onLineAtY(c.p('N'), c.p('2'), c.p('1').y),
  },
  {
    id: 'M',
    part: 'back',
    book: 'M from A is about 1½"; shape the blade seam from N through M to 5X, which is 2" from 5.',
    reading:
      'The **blade seam\'s waypoint on the chest line**, 1½in **back** from A — toward the centre back. Direction from the plate, which draws M 1.53in behind A. *"About"* is the book leaving room for the figure; the blade is where the seam is hollowed in over the shoulder blade and how much is a judgement about the back it is cut for (p. 135: *"Back shape; the position and size of shoulder blades"*).',
    resolve: (c) => left(c.p('A'), 1.5),
  },
  {
    id: '5X',
    part: 'back',
    book: 'shape the blade seam from N through M to 5X, which is 2" from 5.',
    reading:
      'Where the back\'s blade seam reaches the **natural waist line**, 2in out from 5. Drawn 1.98in. This is the back\'s waist corner: everything in front of it belongs to the sidebody, and 31 — the sidebody\'s own corner — stands a suppression\'s width in front of it.',
    resolve: (c) => right(c.p('5'), 2),
  },
  {
    id: 'BT',
    part: 'back',
    book: 'shape the blade seam from N through M to 5X, which is 2" from 5.',
    reading:
      '**This repo\'s id, not the book\'s: the tail\'s bottom corner** — where the back\'s side edge below the waist reaches the bottom line. The page never places it and never describes the edge; the engraving draws it as a **dashed line plumb down from 5X**, with a dashed hem squared back from its foot to 6. Measured against the drawn centre back at ten heights it holds a constant width — 2.08, 2.13, 2.07, 2.09, 2.03, 2.02, 2.00, 2.00, 1.99, 1.97 — so the tail is a **2in strap** for its whole length and not a taper to a point. Plumb, so it is 5X\'s own x at 6\'s level, and the 2in is 5X\'s own figure carried down.',
    resolve: (c) => at(c.p('5X').x, c.p('6').y),
  },
  {
    id: 'B',
    part: 'forepart',
    book: 'B from 1 is ⅓ chest scale.',
    reading:
      'On the **chest line**, ⅓ **chest** scale from 1 — 6in on the book\'s figures, drawn 5.95in. Named scale, and the front of the scye is stepped off it. The lounge\'s 11 is the same point by the same rule.',
    resolve: (c) => right(c.p('1'), c.d.chestScale / 3),
  },
  {
    id: '16',
    part: 'sidebody',
    book: '16 from 12 is ¹⁄₁₂ working scale less ½".',
    reading:
      'Squared **up** from 12, 1in on the book\'s figures — the only twelfth in the draft, and the same twelfth the lounge and the waistcoat use to put the underarm end of the scye. Direction from the plate, which draws 16 1.11in above 12. 17 is stepped out from here.',
    resolve: (c) => up(c.p('12'), c.d.workingScale / 12 - 0.5),
  },
  {
    id: '17',
    part: 'sidebody',
    book: '17 from 16 is ¾"; make a "step" at 17, as shown.',
    reading:
      'The **top of the seam between sidebody and forepart**, ¾in out from 16 and level with it — which puts it directly above 18, since 18 is the same ¾in out from 12. Both pieces\' side seams run down from here and both make a ¼in step at it (see `STEP`).',
    resolve: (c) => right(c.p('16'), 0.75),
  },
  {
    id: 'SB',
    part: 'sidebody',
    book: 'Shape the scye part of sidebody from 17 to a point ⅝" out from N. … make a "step" at 17, as shown.',
    reading:
      '**This repo\'s id, not the book\'s: where the SIDEBODY\'s armhole ends**, ¼in behind 17. The step is the seam allowance made visible: the sidebody carries ¼in on the seam that runs down from 17, so its armhole has to stop a quarter inch short of the seam line and jog out to it. The forepart makes the mirror of this at SF, and the plate draws the pair as one 0.48in jog.',
    resolve: (c) => left(c.p('17'), STEP),
  },
  {
    id: 'NX',
    part: 'sidebody',
    book: 'Shape the scye part of sidebody from 17 to a point ⅝" out from N.',
    reading:
      '**This repo\'s id, not the book\'s: the point ⅝in out from N**, where the sidebody\'s share of the armhole begins and where its rear seam starts. *"Out"* is toward the front, level with N — the plate draws it 0.4in out and 0.2in down, which at this scale is level. The ⅝in is the gap the armhole has at this seam on the paper; half of it is the two turnings and the rest is the *"¼″ opening"* the next instruction asks for.',
    resolve: (c) => right(c.p('N'), 0.625),
  },
  {
    id: '18',
    part: 'sidebody',
    book: '18 from 12 is ¾".',
    reading:
      'On the **chest line**, ¾in in front of 12 — directly below 17. It is a station on the seam between sidebody and forepart rather than a corner of anything, and 29 is squared down from it.',
    resolve: (c) => right(c.p('12'), 0.75),
  },
  {
    id: '19',
    part: 'forepart',
    book: '19 from B is ¼ chest scale.',
    reading:
      'The **bottom of the scye**, on the chest line, ¼ **chest** scale in front of B — 4½in on the book\'s figures, drawn 4.41in. The forepart\'s armhole passes through it on its way from 26 back to the step at 17, so it is the lowest point of the armhole and the run is level there.',
    resolve: (c) => right(c.p('B'), c.d.chestScale / 4),
  },
  {
    id: '20',
    part: 'forepart',
    book: '20 from 19 is 2¼".',
    reading:
      'The **front of scye**, on the chest line, 2¼in in front of 19 — drawn 2.27in. 26 is squared up from it and 22 stepped forward from it, so this one point fixes both the width of the armhole and the width of the chest in front of it.',
    resolve: (c) => right(c.p('19'), 2.25),
  },
  {
    id: '21',
    part: 'forepart',
    book: '21 from 1 is ½ chest measure plus 2¾".',
    reading:
      'The **centre line of the front**, 20¾in from the back construction line on a 36in chest. Chest *measure*, not scale — the same figure and the same wording as Diagram 15\'s 22, so this coat finishes at the same chest ease as every other coat in the chapter: body + 2 × (2¾ − ¼ − ¼) = body + 4½in at every size. 27 is squared down from it and 37 and 42 are stepped forward from it.',
    resolve: (c) => right(c.p('1'), c.m.chest / 2 + 2.75),
  },
  {
    id: '22',
    part: 'forepart',
    book: '22 from 20 is ⅙ working scale plus ½".',
    reading:
      'The foot of the vertical the **front neck point** is squared up on, 3½in in front of 20 — drawn 3.55in. Named scale. Diagram 15 places its own 23 by exactly this rule off exactly this point.',
    resolve: (c) => right(c.p('20'), c.d.workingScale / 6 + 0.5),
  },
  {
    id: '23',
    part: 'forepart',
    book: 'Square up to 23, making the distance from 22 the same as 0-1 less ¼".',
    reading:
      'The **front neck point**, squared up from 22 by 9in on the book\'s figures. *"0–1 less ¼″"* is a nice piece of book-keeping: 1 was placed at ½ working scale **plus** ¼in, so the quarter comes straight back off again and this rise is ½ working scale bare — which is what Diagram 15 squares up for its own neck point. The two coats put their front neck points at the same height above the chest line and differ only in where the chest line is.',
    resolve: (c) => up(c.p('22'), dist(c.p('0'), c.p('1')) - 0.25),
  },
  {
    id: '24',
    part: 'forepart',
    book: 'Draw a line from 23 to 13. On this line 24 from 23 is the same as from 8 to 15 on the back, less ¼".',
    reading:
      'The **shoulder guide\'s far end**, stepped along the 23→13 line by the back shoulder\'s own length less ¼in — 5.82in on the book\'s figures, drawn 5.86in. The quarter inch is the forepart shoulder being cut short of the back\'s so the back can be eased on to it, which is the same device and the same figure as Diagram 15\'s. 24 is on a **guide**, not on the seam: 25 is what the shoulder is drawn to.',
    resolve: (c) => along(c.p('23'), c.p('13'), dist(c.p('8'), c.p('15')) - 0.25),
  },
  {
    id: '25',
    part: 'forepart',
    book: '25 is ½" below 24.',
    reading:
      'The **forepart\'s shoulder point** — where the shoulder seam ends and the scye begins, ½in straight below 24. Direction from the plate, which draws it 0.50in below (and 0.24in in front, which is the engraver\'s hand: 25 sits on a corner where three lines meet). Squaring the shoulder end down off its guide is Diagram 15\'s device too.',
    resolve: (c) => down(c.p('24'), 0.5),
  },
  {
    id: '26',
    part: 'forepart',
    book: '26 from 20 is 1"; connect to 25.',
    reading:
      'The **front of scye**, 1in **above** 20 on the same vertical — direction from the plate, which draws it 0.98in directly above. The chord 25→26 is what the upper front scye is hollowed off, and the armhole reaches its furthest forward here, so the run is plumb through it.',
    resolve: (c) => up(c.p('20'), 1),
  },
  {
    id: 'SF',
    part: 'forepart',
    book: 'Shape the scye from 25 to 26, hollowing about ½", and continue through 19 to 17; make a "step" at 17, as shown, similar to that on the sidebody.',
    reading:
      '**This repo\'s id, not the book\'s: where the FOREPART\'s armhole ends**, ¼in in front of 17. The forepart\'s body lies in front of the seam that runs down from 17, so its turning lies behind it and its armhole has to stand a quarter inch out into that turning. With SB a quarter inch the other side, the two ends are ½in apart on the paper and the same stitch once sewn — and the engraving\'s jog measures 0.48in.',
    resolve: (c) => right(c.p('17'), STEP),
  },
  {
    id: 'SH',
    part: 'forepart',
    book: 'Shape the scye from 25 to 26, hollowing about ½", and continue through 19 to 17.',
    reading:
      '**This repo\'s id, not the book\'s: where the scye\'s stated ½in hollow is taken** — halfway along the 25→26 chord and half an inch off it, toward the front. A *"hollowing"* is a cutting-in, and what an armhole is cut into is the piece: the forepart\'s body lies in front of its scye, so the run bows forward. Diagram 15 names the same point on its own front scye (its 29) rather than describing it, which is why this one is minted here.',
    resolve: (c) => {
      const a = c.p('25');
      const b = c.p('26');
      const mid = halfway(a, b);
      const len = dist(a, b);
      // Square off the chord, on the side the centre line lies — never by a bare sign.
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      const sign = nx * (c.p('21').x - mid.x) + ny * (c.p('21').y - mid.y) > 0 ? 1 : -1;
      return at(mid.x + sign * nx * 0.5, mid.y + sign * ny * 0.5);
    },
  },
  {
    id: '27',
    part: 'forepart',
    book: 'Square down from 21 to 27.',
    reading:
      'Where the **centre line** meets the natural waist line. It is one end of the waist tape: 27→28 is the surplus the whole draft has to suppress.',
    resolve: (c) => at(c.p('21').x, c.p('2').y),
  },
  {
    id: '28',
    part: 'forepart',
    book: '28 from 5 is ½ waist measure plus 2½".',
    reading:
      'Where the **waist measure** reaches, applied from 5 along the natural waist line — 18½in on the book\'s figures, drawn 18.40in. Half waist plus 2½in is Diagram 15\'s own figure to the eighth, so a lounge and a morning coat are cut on the same waist allowance and differ in how much of the surplus is then taken back out.',
    resolve: (c) => right(c.p('5'), c.m.waist / 2 + 2.5),
  },
  {
    id: '29',
    part: 'forepart',
    book: '29 is squared down from 18.',
    reading:
      'The **forepart\'s waist corner** on the seam that comes down from 17 — squared down from 18, so the forepart\'s back edge is plumb from 17 through 18 to here. Drawn 8.21in out against 8.75 drafted, which is this plate reading small across the middle of the chest line as it does everywhere between 12 and 19.',
    resolve: (c) => at(c.p('18').x, c.p('2').y),
  },
  {
    id: '30',
    part: 'sidebody',
    book: 'Measure the distance between 27 and 28; take out just under half of this amount from 29 to 30 and a similar amount from 5X to 31.',
    reading:
      'The **sidebody\'s waist corner** on the same seam, a share of the surplus **behind** 29. See `WAIST_TAKE_SHARE`: "just under half" is 0.48 here, the plate drawing 0.497 of it. Sewn, 30 and 29 are the same stitch and the width between them is gone.',
    resolve: (c) => left(c.p('29'), WAIST_TAKE_SHARE * dist(c.p('27'), c.p('28'))),
  },
  {
    id: '31',
    part: 'sidebody',
    book: 'take out … a similar amount from 5X to 31.',
    reading:
      'The **sidebody\'s rear waist corner**, the same share of the surplus **in front of** 5X. Sewn, 31 and 5X are the same stitch. p. 136 puts a ceiling on it that this draft is well inside: *"the quantity taken out between 5x and 31 is about ¾″. (For any size, indeed, this suppression should never exceed 1¼″.)"* — 0.84in here against 0.82in drawn.',
    resolve: (c) => right(c.p('5X'), WAIST_TAKE_SHARE * dist(c.p('27'), c.p('28'))),
  },
  {
    id: '32',
    part: 'sidebody',
    book: 'Shape the rear part of sidebody from the point outside N, making a ¼" opening there, as indicated; continue through M and 31, down to 32—¼" below the fashion waist line.',
    reading:
      'The **sidebody\'s bottom rear corner**, where its rear seam reaches ¼in below the fashion waist line — so the sidebody hangs a quarter inch past the coat\'s waist at the back and the waist seam slopes up from it. Placed by continuing the M→31 run, which is what *"down to"* asks for; the plate draws it 3.24in out against 3.29 here.',
    resolve: (c) => onLineAtY(c.p('M'), c.p('31'), c.p('3').y - 0.25),
  },
  {
    id: 'SG',
    part: 'sidebody',
    book: 'Shape the bottom of sidebody from 32 to a point ½" above the fashion waist line, slightly "sprung" out from 30.',
    reading:
      '**This repo\'s id, not the book\'s: the sidebody\'s bottom FRONT corner.** Its height is the book\'s — ½in above the fashion waist line, which is ¼in below the natural one — and its position across is *"slightly sprung out from 30"*, a word rather than a figure. The plate draws it 0.09in in front of 30; `SIDEBODY_SPRING` carries a tenth. Sewn, it is the same stitch as FG.',
    resolve: (c) => at(c.p('30').x + SIDEBODY_SPRING, c.p('3').y + 0.5),
  },
  {
    id: 'FG',
    part: 'forepart',
    book: 'Shape the bottom of sidebody from 32 to a point ½" above the fashion waist line…',
    reading:
      '**This repo\'s id, not the book\'s: the forepart\'s bottom BACK corner**, squared down from 29 to SG\'s own height. The book never places it, and it cannot be anywhere else: the sidebody\'s bottom-front corner and the forepart\'s bottom-back corner are sewn to each other and to the skirt, so they have to sit at one height or the waist seam has a step in it where three seams meet.',
    resolve: (c) => at(c.p('29').x, c.p('SG').y),
  },
  {
    id: '33',
    part: 'skirt',
    book: 'Square down from 32 to 33, a distance of 8", to locate the seat position.',
    reading:
      'The **seat line** on the skirt\'s back edge, 8in straight below 32 — drawn 7.91in. A flat 8in, as Diagram 15\'s seat line is: the one length in this draft that moves with neither scale nor measure. p. 136 notes what it depends on instead — *"Location of point 33 … is dependent upon the amount of suppression at the back and side-body (5x–31)"* — because 32 rides on that suppression.',
    resolve: (c) => down(c.p('32'), 8),
  },
  {
    id: '34',
    part: 'skirt',
    book: '34 from 33 is 1"; 35 from 34 is ½".',
    reading:
      'One inch **back** from 33, toward the centre. Direction from the plate, which draws it 1.00in behind. 34 is on a **guide** and not on the skirt\'s edge: the line 32→34 produced is what places 36, and the edge itself is drawn through 35. For a prominent seat p. 136 replaces the inch: *"make 34 from 33 an amount of ¹⁄₁₂ half seat less ½″"* — 1.10in on this figure, so the standard inch is the proportionate case of the same rule.',
    resolve: (c) => left(c.p('33'), 1),
  },
  {
    id: '35',
    part: 'skirt',
    book: '34 from 33 is 1"; 35 from 34 is ½".',
    reading:
      'Half an inch further **back** again — drawn 0.52in. This one *is* on the edge: *"Connect 32–35–36 by a slightly rounded line"*, so 35 is the waypoint the skirt\'s back edge is hollowed through and 34 is only the guide it was stepped off.',
    resolve: (c) => left(c.p('34'), 0.5),
  },
  {
    id: '36',
    part: 'skirt',
    book: 'Draw a line from 32 through 34 to 36, which is ½" below the level of 6. (This allows for the two seams taken when the skirt section is sewn at the waist.)',
    reading:
      'The skirt\'s **bottom back corner**, on the 32→34 line produced down to ½in below the bottom line. The parenthesis is the whole of the half inch: the skirt loses ¼in at its own waist edge and the body ¼in at its bottom edge, so the skirt is drafted half an inch long and hangs to the coat\'s length. Drawn 0.46in out against 0.38 here — a third of an inch on a line produced through twenty-three inches, which is as close as an engraving comes.',
    resolve: (c) => onLineAtY(c.p('32'), c.p('34'), c.p('6').y - 0.5),
  },
  {
    id: '37',
    part: 'forepart',
    book: '37 is ½" out from the centre line and ⅝" below the level of the fashion waist line.',
    reading:
      'The forepart\'s **bottom front corner** — where the cut-away front edge meets the waist seam. Half an inch in front of 21, which the plate draws at 0.44in. **The ⅝in is the one span on this plate that is a finding**: the engraving draws 1.05in, four tenths past its own scatter, and 42 (placed off 37) then comes back right, so the two move together and only this drop is in question. The text wins; the difference is on the open list.',
    resolve: (c) => at(c.p('21').x + 0.5, c.p('3').y - 0.625),
  },
  {
    id: '38',
    part: 'skirt',
    book: '38 is ½" from 37.',
    reading:
      'The skirt\'s **top front corner**, ½in **below** 37 — direction from the plate, which draws it 0.50in below and 0.18in behind. The same half inch as at 36 and for the same reason: the skirt is drafted low at both ends of its waist edge so that the two turnings taken at the waist seam do not shorten it.',
    resolve: (c) => down(c.p('37'), 0.5),
  },
  {
    id: '39',
    part: 'skirt',
    book: '39 from 36 is about 12"; connect 38-39 and 39-36. These lines form a guide for the shaping of the skirt.',
    reading:
      'A **guide corner and not a point on anything**, 12in in front of 36 and level with it — drawn 12.33in. 39–36 and 38–39 are the two straight lines the skirt\'s front contour is rounded inside, and 40 is swung off this corner. *"About"* is the book saying the skirt\'s width at the hem is style.',
    resolve: (c) => right(c.p('36'), 12),
  },
  {
    id: '40',
    part: 'skirt',
    book: '40 from 39, on a slanting line, is 5".',
    reading:
      'Where the skirt\'s front contour rounds the corner at 39 — 5in from it, on a line the book describes only as *"slanting"*. Direction from the plate, which draws it at **45.1°** above the horizontal, back from 39. Not the bisector of the two guides, which would be 55°; see `morningCoatSeams.ts#skirtCornerBearing`, where it is a slider, because a word is not a bearing.',
    resolve: (c) => {
      const deg = figureIn(MORNING_COAT_FIGURES, 'skirtCornerBearing', c.t);
      const r = (deg * Math.PI) / 180;
      return at(c.p('39').x - 5 * Math.cos(r), c.p('39').y + 5 * Math.sin(r));
    },
  },
  {
    id: '41',
    part: 'forepart',
    book: '41 from 23 is ⅙ working scale less ½".',
    reading:
      'Two and a half inches straight **down** from 23, on the vertical that carries 22 and 23. Direction from the plate, which draws it 0.01in off that vertical and 2.48in below. It is the foot of the square that places H, and the same construction as Diagram 15\'s 40 with a different figure.',
    resolve: (c) => down(c.p('23'), c.d.workingScale / 6 - 0.5),
  },
  {
    id: 'H',
    part: 'forepart',
    book: 'Place one arm of the square at 23 and move the angle back ¾" to H; make D from H about 5".',
    reading:
      'The corner of the square the **gorge and the lapel\'s edge are drawn from**: the angle starts on the vertical at 41, with the square\'s other arm passing through 23, and is moved ¾in **back**. The book\'s figure and the plate\'s direction; the drawn dot is 0.66in back from 41 and **0.16in above** it, and that rise is where most of D\'s own disagreement comes from — see D. The ¾in is drafted, as a printed figure always is.',
    resolve: (c) => left(c.p('41'), 0.75),
  },
  {
    id: 'D',
    part: 'forepart',
    book: 'Place one arm of the square at 23 and move the angle back ¾" to H; make D from H about 5".',
    reading:
      'Five inches from H along the square\'s **other arm**, forward and down — the book\'s figure, and a direction it gives only through the word *"square"*. Taken square to H→23 outright the arm runs 16.7° below the horizontal and **D lands 0.37in low**: the tailor read it off the drawn piece as half an inch, and against a local fit that puts 23, 41, C, 22 and 21 inside 0.05in the drawn D is 0.367in above it. The drawn dot is 5.00in from H at **12.5°** below the horizontal, so the length is the book\'s exactly and only the arm\'s bearing is out — by `dOffTheSquare`, and mostly because H itself is drawn 0.16in above where *"back ¾″"* puts it. D is a waypoint on the lapel\'s outer edge and the position the book states its lapel width at: *"the width of the lapel at the position of D is 4″ from the crease line, C–42."*',
    resolve: (c) => {
      const h = c.p('H');
      const to23 = { x: c.p('23').x - h.x, y: c.p('23').y - h.y };
      const len = Math.hypot(to23.x, to23.y);
      // Square to H->23, on the side away from the BACK — never by a bare sign.
      const nx = to23.y / len;
      const ny = -to23.x / len;
      const away = nx * (h.x - c.p('1').x) + ny * (h.y - c.p('1').y) > 0 ? 1 : -1;
      const arm = { x: nx * away, y: ny * away };
      // ...then opened toward 23 by the plate's own correction. The sign is named by 23
      // rather than written down: of the two rotations, the one that points the arm more
      // nearly at 23 is the one that lifts D, which is the way the drawing has it.
      const r = (figureIn(MORNING_LAPEL_FIGURES, 'dOffTheSquare', c.t) * Math.PI) / 180;
      const turn = (k: 1 | -1) => ({
        x: arm.x * Math.cos(k * r) - arm.y * Math.sin(k * r),
        y: arm.x * Math.sin(k * r) + arm.y * Math.cos(k * r),
      });
      const toward23 = (v: { x: number; y: number }) => (v.x * to23.x + v.y * to23.y) / len;
      const opened = toward23(turn(1)) > toward23(turn(-1)) ? turn(1) : turn(-1);
      return at(h.x + opened.x * D_FROM_H, h.y + opened.y * D_FROM_H);
    },
  },
  {
    id: 'C',
    part: 'forepart',
    book: 'C from 23 is 1" for the collar-stand.',
    reading:
      'The **crease line\'s head**, 1in in front of 23 and level with it — drawn 1.04in out and 0.04in above. The collar stands an inch above the neck point and the lapel rolls to it; C–42 is the crease line the whole front is judged against, and the book names it as such in the lapel-width sentence.',
    resolve: (c) => right(c.p('23'), COLLAR_STAND),
  },
  {
    id: '42',
    part: 'forepart',
    book: '42 is 3" above 37 and is 1¼" in front of the centre line.',
    reading:
      'The **break** — where the lapel stops rolling and the front edge starts cutting away, and where the one button goes. Drawn 3.05in above 37 and 1.16in in front of 21. The crease line is C–42, so this is its foot; *"Button-one"* on p. 133 is what the coat closes at.',
    resolve: (c) => at(c.p('21').x + 1.25, c.p('37').y + 3),
  },
  {
    id: 'R',
    part: 'forepart',
    book: 'The one marked at R is suppressed about ½"; this amount will be right in relation to the suppression already made at 29-30 and 31-5x.',
    reading:
      '**Marked, never placed.** The book gives R\'s intake and not its position, so the position is the plate\'s: 10.94in out on the natural waist line, which is 0.44in in front of 19. Carried as an offset from 19 because the drawn dart points up at the bottom of the scye. It is a fish and not a hanging dart — p. 136: *"The dart at R should be seamed in the marks"*, and the drawing runs it from 3½in above the waist to just under the waist seam.',
    resolve: (c) => at(c.p('19').x + R_FROM_19, c.p('2').y),
  },
  {
    id: 'S',
    part: 'forepart',
    book: 'If preferred, a ¼" dart can be taken out at R and a front dart of ¼" taken at S, as indicated.',
    reading:
      '**Marked, never placed**, like R, and belonging to an arrangement this draft does not build. Measured on the plate at x = 14.97 on the natural waist line, which is **2.16in in front of 20**. It is the foot of a **cut line**: *"the pattern will be cut along the line from S and pleated over in the scye between 20 and 26"*, which is the manipulation Müller\'s waistcoat does in `slashRotate.ts` and which nothing here performs. Drawn so the tailor can see where the alternative would go.',
    resolve: (c) => at(c.p('20').x + S_IN_FRONT_OF_20, c.p('2').y),
  },
  {
    id: 'SP',
    part: 'forepart',
    book: 'the pattern will be cut along the line from S and pleated over in the scye between 20 and 26—as indicated by the dot-dash lines.',
    reading:
      '**This repo\'s id, not the book\'s: the corner the cut line from S turns at**, and a dot the engraving draws in its own right — 0.55in behind 22 and 0.73in below the chest line. The cut rises from S almost plumb to here, leaning about a tenth of an inch forward per inch, and only then swings back into the armhole. It belongs to the alternative arrangement and nothing is cut along it.',
    resolve: (c) => at(c.p('22').x - S_CUT_TOP_BEHIND_22, c.p('1').y - S_CUT_TOP_BELOW_CHEST),
  },
  // -- the chest dart at the gorge, and the lapel the book leaves to style -----
  {
    id: 'GE',
    part: 'forepart',
    book: 'Shape and width of the lapel are largely matters of style and taste.',
    reading:
      '**This repo\'s id, not the book\'s: where the GORGE ends**, at the chest dart\'s back leg. Style, placed to match the engraving at 2.93in in front of 23 and 3.26in below it. What the drawing puts here is not a notch — a peaked lapel has none — but the **chest dart**: the gorge stops at this corner, the edge runs down 2½in into a point at CD and back up to LC half an inch in front, and the lapel\'s top edge leaves from LC. Diagram 15 draws the same dart at the same place and leaves it shut; this page opens it.',
    resolve: (c) =>
      at(
        c.p('23').x + figureIn(MORNING_LAPEL_FIGURES, 'gorgeEndRun', c.t),
        c.p('23').y - figureIn(MORNING_LAPEL_FIGURES, 'gorgeEndDrop', c.t),
      ),
  },
  {
    id: 'LC',
    part: 'forepart',
    book: 'Shape and width of the lapel are largely matters of style and taste.',
    reading:
      '**This repo\'s id, not the book\'s: the chest dart\'s FRONT leg**, which is also the corner the lapel\'s own top edge leaves for D and the peak, and the point `lapel.ts` takes as this lapel\'s notch. Half an inch in front of GE along the gorge — the dart\'s whole intake — and level with it: the plate draws the two corners 0.50in apart and 0.05in out of level, which is inside its own scatter.',
    resolve: (c) => right(c.p('GE'), figureIn(MORNING_LAPEL_FIGURES, 'chestDartTake', c.t)),
  },
  {
    id: 'CD',
    part: 'forepart',
    book: 'Shape and width of the lapel are largely matters of style and taste.',
    reading:
      '**This repo\'s id, not the book\'s: the chest dart\'s POINT**, hanging from the middle of its mouth — 2.55in down and leaning back 0.31in per inch of that, both measured off the plate, which draws the point at (18.65, −6.08). `lapel.ts#chestDart` is the shared construction: Diagram 15 hangs its own from LN by the same two figures and takes nothing out at the top, and Diagram 19 rakes it much harder.',
    resolve: (c) =>
      chestDart(
        { LN: halfway(c.p('GE'), c.p('LC')) },
        figureIn(MORNING_LAPEL_FIGURES, 'chestDartDepth', c.t),
        CHEST_DART_LEAN,
      ).to,
  },
  {
    id: 'LP',
    part: 'forepart',
    book: 'In the present draft the width of the lapel at the position of D is 4" from the crease line, C-42.',
    reading:
      '**This repo\'s id, not the book\'s: the lapel PEAK** — where the lapel\'s outer edge meets the front edge, and what makes p. 133\'s *"pointed lapels"* pointed. Stated in the crease line\'s own frame: 12.8in up C–42 from the break at 42, standing 4.2in off it. Both are measured off the plate. The book\'s own 4in is a check at a different place on the same edge and the draft table prints what this construction gives there.',
    resolve: (c) => {
      const foot = c.p('42');
      const head = c.p('C');
      const len = dist(foot, head);
      const ux = (head.x - foot.x) / len;
      const uy = (head.y - foot.y) / len;
      const upBy = figureIn(MORNING_LAPEL_FIGURES, 'peakUp', c.t);
      const off = figureIn(MORNING_LAPEL_FIGURES, 'lapelWidth', c.t);
      const on = at(foot.x + ux * upBy, foot.y + uy * upBy);
      // Square off the crease, on the side away from the BACK — never by a bare sign, and
      // never off 21 either: 21 is only an inch and a quarter behind 42, so it names the
      // side too weakly to be trusted. 1 is on the back construction line and cannot.
      const nx = -uy;
      const ny = ux;
      const away = nx * (foot.x - c.p('1').x) + ny * (foot.y - c.p('1').y) > 0 ? 1 : -1;
      return at(on.x + nx * away * off, on.y + ny * away * off);
    },
  },
  {
    id: 'LB',
    part: 'forepart',
    book: 'Shape and width of the lapel are largely matters of style and taste.',
    reading:
      '**This repo\'s id, not the book\'s: the lapel edge\'s BELLY** — the fullest point of the roll, where the edge runs parallel to its own LP→42 chord. Two figures put it there and both are shared with the other coats: how far down the roll (`lapel.ts#LAPEL_EDGE_FIGURES`, 0.58 of it) and how much round (`lapelEdgeRound`). The edge is drawn straight off LP into here and out of here into 42.',
    resolve: (c) =>
      lapelEdgeBelly(c.p('LP'), c.p('42'), c.p('21'), figureIn(MORNING_COAT_FIGURES, 'lapelEdgeRound', c.t), c.t),
  },
];

export interface DraftedMorningCoat {
  readonly points: MorningPoints;
  readonly d: JacketDerived;
}

export function draftMorningCoat(m: JacketMeasures = MORNING_COAT_EXAMPLE_MEASURES, t?: SeamTuning): DraftedMorningCoat {
  const d = deriveJacket(m);
  return { points: resolvePoints(MORNING_POINTS, m, d, 'draftMorningCoat', t), d };
}
