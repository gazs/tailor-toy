/**
 * The Double-Breasted Semi-Fitting Overcoat — MTOC Vol. I, Diagram 29, pp. 141–144 — as a
 * reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as printed, `reading:` in plain English,
 * `resolve:` in code. Correct a `reading` and its `resolve` together, never one alone.
 * `npm run draft:table -- mtoc-db-overcoat` prints them beside the coordinates they
 * produce, which is the form to check against the engraving on p. 142.
 *
 * ---------------------------------------------------------------------------
 * THE ONE THING THIS CHAPTER DOES THAT NO OTHER DRAFT HERE DOES
 * ---------------------------------------------------------------------------
 * **Every girth is used two sizes bigger than it was taken.** p. 141:
 *
 * > At the time of cutting, these measures are increased two sizes—in order to provide the
 * > extra covering capacity required for the overgarment. Thus, if a figure measures 36″
 * > chest, 32″ waist, and 38½″ seat over waistcoat and trousers, these measures will be
 * > increased to 38″ chest, 34″ waist, and 40½″ seat. **The scales will then be based on
 * > the larger measures.**
 *
 * So the measures type is Ch X's — the same eight in the same order, `jacketMeasures.ts` —
 * and the *derived* values are not: `deriveOvercoat` adds the two inches once, and every
 * instruction that names a girth or a scale below reads the increased one. The x-back is
 * NOT increased and the page says why: *"Other dimensions, such as width of back, sleeve
 * length, etc., are taken in the usual way over the lounge jacket."*
 *
 * That is also what lets this coat be laid over the lounges: enter the same body and
 * the overcoat drafts itself two sizes larger without the measures having to be edited.
 *
 * **⅓ of 38 plus 6 is 18⅔ and p. 141 prints 18¾.** The arithmetic is taken, as everywhere
 * here: a printed rounding of a stated formula is the formula. It reaches 1, 7, 17 and 23,
 * and moves none of them by more than a twelfth of an inch.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here. The origin is the book's own point **0**
 * at the top of the back construction line, the draft builds **downward**, so every y below
 * the top line is negative. x runs from the centre back toward the front.
 *
 * Heights, for orientation, on the book's own figures:
 *
 *     8 . . . . . . the back neck point       y = +¾″
 *     0 . . . . . . the top line              y = 0
 *     9 . . . . . . ¼ of 0→1                  −2⅓″
 *     10  . . . . . the across-back line      −4⅔″
 *     1 . . . . . . ½ working scale           −9⅓″
 *     2, 12, 16, A, 20, 21, 22, 23, 35 . the CHEST line, ½″ below 1   −9⅚″
 *     3, 6, B, 33   . the waist line          −17″
 *     4, C, 19, 34, 29 . the seat line        −25½″
 *     5, D, E, 30   . the bottom line         −46¼″
 *
 * **The chest line is squared from 2 and not from 1**, and that half inch is the whole of
 * what makes this an overcoat's balance rather than a jacket's: *"the ½″ drop from 1 to 2
 * is introduced to give that amount of extra back balance, an advantage in an overcoat."*
 *
 * ---------------------------------------------------------------------------
 * WHICH SCALE
 * ---------------------------------------------------------------------------
 * Two scales off the increased chest, as Ch IX and Ch X use them off the plain one, and
 * p. 140 says so: *"The Chest Measure basis of construction will again be used, and the two
 * scales will be applied."* They are **19in and 18⅔in at the book's own body**, so unlike
 * the lounge's they do not coincide and the worked example separates them by itself. Every
 * `reading` below says which the page names.
 */

import type { Point } from '../../geom/types';
import { JACKET_SEAM_ALLOWANCE, type JacketDerived, type JacketMeasures } from '../jacketMeasures';
import { along, at, dist, down, halfway, left, normalTo, right, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { lapelEdgeBelly } from '../lapel';
import { OVERCOAT_FIGURES } from './overcoatSeams';
import type { FlapFigures } from '../pockets';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type OvercoatPointId =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20'
  | '21' | '22' | '23' | '24' | '25' | '26' | '27' | '28' | '29' | '30'
  | '31' | '32' | '33' | '34' | '35' | '36' | '37' | '38' | '39' | '40' | '41'
  | 'A' | 'B' | 'C' | 'D' | 'E' | 'N'
  // Twelve ids this repo mints, none of which the page letters. Five carry the two
  // "steps" and the balance mark, which the page describes in words; three are the
  // lapel's own corners and belly; the rest are places a run has to pass through or stop.
  | 'BS' | 'SB' | 'SC' | 'SE' | 'SS' | 'BM' | 'DP' | 'WD' | 'FH' | 'LP' | 'LB' | 'GD';

/**
 * The scales and girths this draft works on: **the body's, plus two inches on each of the
 * three girths**, and the two scales taken off the increased chest.
 *
 * A type of its own rather than `JacketDerived` because the increase is exactly what makes
 * an overcoat an overcoat, and burying it inside a scale would leave 22, 32 and 34 quietly
 * reading the wrong girth.
 */
export interface OvercoatDerived extends JacketDerived {
  /** The chest, increased two sizes. */
  readonly chest: number;
  /** The waist, increased two sizes. */
  readonly waist: number;
  /** The seat, increased two sizes. */
  readonly seat: number;
}

/** *"Increase for the Overcoat—36″ plus 2″ = 38″."* Two sizes, on all three girths. */
export const OVERCOAT_INCREASE = 2;

export function deriveOvercoat(m: JacketMeasures): OvercoatDerived {
  const chest = m.chest + OVERCOAT_INCREASE;
  return {
    chest,
    waist: m.waist + OVERCOAT_INCREASE,
    seat: m.seat + OVERCOAT_INCREASE,
    chestScale: chest / 2,
    workingScale: chest / 3 + 6,
  };
}

export type DraftCtx = GenericDraftCtx<OvercoatPointId, JacketMeasures, OvercoatDerived>;
export type PointDef = GenericPointDef<OvercoatPointId, JacketMeasures, OvercoatDerived>;
export type OvercoatPoints = GenericDraftPoints<OvercoatPointId>;

// -- figures the book states -------------------------------------------------

/**
 * The **"step"**, ¼in — the seam allowance made visible, exactly as on the lounge
 * (`loungeJacket.ts#STEP`): the side seam carries ¼in, so each piece's scye has to end ¼in
 * inside its own stitching or the armhole comes up short once the seam is turned.
 *
 * *"Mark out ½″ from 17 and make a ¼″ 'step' beyond this, as shown at 18."* Read plainly:
 * **the scye stops ½in out from 17 and 18 is a ¼in step beyond it**, so 18 is 17 + ¾.
 *
 * It was built the other way round for a commit — 18 at 17 + ½ with the scye a step inside
 * — because the drawn jog measures 0.27in to 0.59in out from the plate's own 17, which sits
 * closer to 0.25/0.50 than to 0.50/0.75. **The seam's own bearing is much better evidence
 * than a 0.3in jog, and it says the opposite.** The seam has to leave 18 and pass *"¼″ clear
 * of 12"* on the chest line, 1.56in below, so the step's position fixes its slope outright:
 * 18 at 17 + ¾ gives 0.32in of run per inch of drop, 18 at 17 + ½ gives 0.16, and the
 * engraving draws **0.345**. The tailor read the same thing off the piece — *"12-18 part is
 * much more diagonal"* — and with the step out at ¾ the whole run from 18 down to B comes in
 * within 3.4° of one straight line, which is the other half of what they said.
 */
export const STEP = JACKET_SEAM_ALLOWANCE;

/** *"Form a 'step' at the top of forepart side-seam here, as on the back, but ¼″ lower."* */
export const FORE_STEP_BELOW_BACK = 0.25;

/** *"Place balance marks, as shown by the arrows."* The page gives no distance; see `BALANCE_MARK_BELOW_CHEST`. */
export const BALANCE_MARK_BELOW_CHEST = 3.95;

/** *"Take out ½″ at 37"*, and 38 *"is suppressed the same amount as the under-arm dart"*. */
export const DART_WIDTH = 0.5;

/** *"At a point about ¾″ in front of 20, shape the under-arm dart."* */
export const DART_IN_FRONT_OF_20 = 0.75;

/** *"Drop the chest line about ½″ at the scye, as indicated by the dot-dash line below point 20."* */
export const SCYE_DROP = 0.5;

/** *"Point 28 is placed ½″ below the line squared across from 3."* */
export const WAIST_DROP = 0.5;

/** *"…thus lowering the waist line from about 2½″ in front of B."* */
export const WAIST_DROP_FROM = 2.5;

/** *"N from 24 is 1¼″ for the collar-stand."* */
const COLLAR_STAND = 1.25;

/** *"41 is 7″ from 40."* Along the slope the square lays off at 40. */
const GORGE_RUN = 7;

/** *"39 from 28 is 3¾″."* The double-breasted overlap; p. 144 gives 2–2½in for the S.B. */
export const FRONT_OVERLAP = 3.75;

/** *"The last point establishes the centre of the pocket, which is about 7″ in length."* */
export const POCKET_MOUTH = 7;

/** *"38 from 37 is 5″ and marks the position of the front dart."* */
const FRONT_DART_FROM_37 = 5;

// -- figures the plate settles, because the text does not ---------------------

/**
 * How far the bottom edge hangs **below the bottom line at the centre line** — 1.1in.
 *
 * The page locates 31 by squaring down from 22 and never says how far down: *"Square down
 * from 22 to locate 28, 29, 30, and 31—the centre line"*, and then *"Shape the bottom edge
 * round to E, on a very slight curve."* The engraving draws 30 on the bottom line at 46.35
 * and 31 at 47.34, and runs level from there forward to the front edge at 47.38. So the
 * skirt is an inch longer at the front than at the side seam, which is what a semi-fitting
 * overcoat wants over the seat. Those two drawn figures are 0.99in apart and the constant
 * is 1.1in: a tenth of an inch, inside this plate's quarter inch, and on the open list.
 */
export const HEM_DROP = 1.1;

/**
 * The **lapel point**, as an offset from 41 — the notch. Style, measured off the plate:
 * 2.02in in front of 41 and 2.58in above it.
 *
 * The page leaves the whole of it at *"Shape the lapel according to taste"* and gives one
 * check, the width — *"the one illustrated measures 5¼″ across from the crease line just
 * below 41"* — which the draft table prints. What the plate settles is that **41 IS the
 * notch**: the gorge runs 24 → 41 and the lapel's top edge runs straight from 41 up and
 * forward to the point, and there is no other corner on the front. So unlike the lounge
 * this draft mints no notch of its own, and `NOTCH_FROM_LAPEL_EDGE` — a single-breasted
 * rule — does not apply.
 *
 * Both are declared in `overcoatSeams.ts#OVERCOAT_FIGURES` and read through `c.t`, so the
 * two sliders move the point. Written as bare constants they did nothing at all, which is
 * the whole reason a style figure is declared rather than hard-coded.
 */


/**
 * The **gorge dart**: *"(It is broken, as in some other drafts, to allow for seaming out
 * the ⅜″ gorge dart.)"* — the only figure the page gives it.
 *
 * **It is a WEDGE and not a fish**: the ⅜in is its full width where it meets the gorge and
 * it closes to nothing at its point, because it is taken out of an EDGE. The engraving is
 * plain about it at ×5 — two legs leaving the gorge 0.37in apart at 3.3in down, 0.25in
 * apart an inch and a half lower and still closing. Drawn as a fish instead, with the ⅜in
 * at its middle and nothing at the gorge, it is a dart that takes nothing out of the edge
 * it is named for.
 *
 * The rest is measured: the mouth's centre stands 1.9in back from 41 along the gorge and
 * the point hangs 3.4in below it, leaning 1.4in back. Measured back from 41 rather than
 * forward from 24 because that is the stretch the gorge has already flattened onto the
 * square's slope — from 24 the run is still turning, and a distance laid off along the
 * slope from there lands off the drawn edge.
 *
 * It is **marked and not cut**, as the lounge's chest dart is: the gorge edge runs
 * unbroken and the two legs are drawn on the piece. Whether the ⅜in should come out of the
 * gorge is on the module's open list.
 */
export const GORGE_DART_WIDTH = 0.375;
export const GORGE_DART_BACK_FROM_41 = 1.9;
export const GORGE_DART_DROP = 3.4;
export const GORGE_DART_LEAN = 1.4 / 3.4;

/**
 * How far above the waist line the **front dart's point** stands: 3.3in, measured off the
 * plate, where the drawn lens opens.
 *
 * The page says only that 38 *"marks the position of the front dart"* and that it takes the
 * same ½in. The under-arm dart's head is placed by a sentence (the scye, ¾in in front of
 * 20); this one has nothing, so it is the drawing's.
 */
const FRONT_DART_TIP_ABOVE_WAIST = 3.3;

/**
 * How far the front dart's axis moves **back for every inch it drops** — so its point rakes
 * forward over the chest. The tailor's correction, and the drawing's figure: 0.47in over
 * 5.33in of drop, traced at six heights.
 */
const FRONT_DART_LEAN = 0.087;

/**
 * The **flap**, as `pockets.ts` wants it. The plate draws a plain rectangle — 7.40in across
 * and 2.40in deep, corners square — and the depth is taken from it.
 *
 * The two corner figures are the tailor's rule rather than the engraver's: *"if it's a
 * flap, the front edge of the pocket is going to be rounded for a single breasted and more
 * square for a DB (to rhyme with the front edge shape). the back of the flap is going to
 * kick out by about 1/4″."* This coat is the double-breasted one, so the front corner takes
 * a quarter of the lounge's round.
 */
export const POCKET_FLAP: FlapFigures = { depth: 2.4, backKick: 0.25, frontRound: 0.25 };

// -- constructions the seams, pieces and annotations share ---------------------

/**
 * The **lowered front waist line**: level from the centre back to 2½in in front of B, then
 * falling straight to 28, half an inch below.
 *
 * *"Point 28 is placed ½″ below the line squared across from 3, thus lowering the waist line
 * from about 2½″ in front of B."* Everything the front waist carries rides on it — 37, 38
 * and 39 — so it is one function and not three readings of one sentence.
 */
export function loweredWaistY(p: { WD: Point; '28': Point }, x: number): number {
  const t = (x - p['WD'].x) / (p['28'].x - p['WD'].x);
  return p['WD'].y + (p['28'].y - p['WD'].y) * Math.max(0, t);
}

/** The pocket mouth: `POCKET_MOUTH` long, centred on 36 and **level**, as the plate draws it. */
export function pocketMouth(p: OvercoatPoints): { back: Point; front: Point } {
  return {
    back: at(p['36'].x - POCKET_MOUTH / 2, p['36'].y),
    front: at(p['36'].x + POCKET_MOUTH / 2, p['36'].y),
  };
}

/**
 * The **under-arm dart**: from the scye at DP down to the pocket mouth, widest ½in at 37,
 * *"making its direction almost parallel with the line 35–36"* — which is plumb, so the
 * dart is drafted plumb and the drawn 0.16in of lean over eight inches is the "almost".
 */
export function underArmDart(p: OvercoatPoints): { tipUp: Point; tipDown: Point; belly: Point; width: number } {
  return {
    tipUp: p['DP'],
    tipDown: at(p['DP'].x, p['36'].y),
    belly: p['37'],
    width: DART_WIDTH,
  };
}

/**
 * The **front dart**: *"38 from 37 is 5″ … this is suppressed the same amount as the
 * under-arm dart, but is sewn* in *the marks."* Widest ½in at 38, its point
 * `FRONT_DART_TIP_ABOVE_WAIST` above the waist line and its foot on the pocket mouth.
 *
 * **It leans, and it leans FORWARD at the top** — `FRONT_DART_LEAN`. The tailor, reading
 * the engraving: *"chest dart is angled forward, towards chest on diagram."* Traced every
 * two thirds of an inch the drawn centre runs 17.85 at 15.1in down to 17.38 at 20.5in, so
 * the dart moves back 0.087in for every inch it drops and its point rakes forward over the
 * chest. Drafted plumb it stood parallel to the under-arm dart, which is what the page asks
 * of *that* one and never of this one.
 *
 * *Sewn in the marks* is why it takes no allowance anywhere: the two drawn legs are the
 * stitching, not the cut.
 */
export function frontDart(p: OvercoatPoints): { tipUp: Point; tipDown: Point; belly: Point; width: number } {
  const up = FRONT_DART_TIP_ABOVE_WAIST;
  const down = p['38'].y - p['36'].y;
  return {
    tipUp: at(p['38'].x + up * FRONT_DART_LEAN, p['38'].y + up),
    tipDown: at(p['38'].x - down * FRONT_DART_LEAN, p['36'].y),
    belly: p['38'],
    width: DART_WIDTH,
  };
}

/**
 * The gorge dart, as the **wedge** it is: two corners `GORGE_DART_WIDTH` apart **along the
 * gorge** — the edge it is taken out of — and one point below them.
 */
export function gorgeDart(p: OvercoatPoints): { back: Point; front: Point; tip: Point } {
  const d = gorgeSlope({ '24': p['24'], '40': p['40'] });
  const half = GORGE_DART_WIDTH / 2;
  return {
    back: at(p['GD'].x - d.x * half, p['GD'].y - d.y * half),
    front: at(p['GD'].x + d.x * half, p['GD'].y + d.y * half),
    tip: at(p['GD'].x - GORGE_DART_DROP * GORGE_DART_LEAN, p['GD'].y - GORGE_DART_DROP),
  };
}

/**
 * The direction the **gorge is shaped in**, and the one the square lays off at 40: *"Mark
 * point 40 by placing the angle of the square ¾″ back from the line 23–24 and about 1¾″
 * down; shape the gorge on this slope to 41."*
 *
 * The square's corner sits at 40 with one arm on 40→24; the other arm is this, pointing
 * forward and down. Laid off the plate's own 40 it puts 41 within a quarter inch of where
 * the engraving draws it, and the drawn gorge is already sitting on the line three inches
 * down — so the sentence means what it appears to and the run arrives at 41 along it.
 */
export function gorgeSlope(p: { '24': Point; '40': Point }): Point {
  const v = { x: p['24'].x - p['40'].x, y: p['24'].y - p['40'].y };
  const n = Math.hypot(v.x, v.y);
  // Rotated a quarter turn from 40→24, which points up and forward: forward and down.
  return { x: v.y / n, y: -v.x / n };
}

// -- the draft ---------------------------------------------------------------

export const OVERCOAT_POINTS: readonly PointDef[] = [
  // -- the back's construction lines ----------------------------------------
  {
    id: '0',
    part: 'back',
    book: 'Square from 0.',
    reading:
      'The origin, at the **top** of the back construction line — the nape, as Diagram 9 (p. 74) defines it for the whole of the coat-and-waistcoat half of the book. The draft builds downward and every y below is negative.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'back',
    book: '1 from 0 is ½ working scale; 2 from 1 is ½".',
    reading:
      'The depth of scye, straight down the back construction line — 9⅓in on the increased chest. **Working** scale. Unlike the lounge, 1 is NOT the chest line: 2 is, half an inch lower.',
    resolve: (c) => down(c.p('0'), c.d.workingScale / 2),
  },
  {
    id: '2',
    part: 'back',
    book: '1 from 0 is ½ working scale; 2 from 1 is ½". (The ½" drop from 1 to 2 is introduced to give that amount of extra back balance, an advantage in an overcoat.)',
    reading:
      'The **chest line**, half an inch below 1, straight down the back construction line. The parenthesis is the whole reason it is here — half an inch of extra back balance, which Ch III (p. 16) says an overcoat wants: *"an overcoat a relatively long front balance … at any time."* Everything on the chest line is squared from 2 and not from 1, so the half inch reaches 16, 20, 21, 22, 23 and both shoulders. Drawn 0.51in below 1.',
    resolve: (c) => down(c.p('1'), 0.5),
  },
  {
    id: '3',
    part: 'back',
    book: '3 from 0 is the natural waist length plus ½".',
    reading:
      'The **waist line**, straight down the back construction line. The half inch is the overcoat being worn over the jacket, where the lounge takes a quarter over the waistcoat.',
    resolve: (c) => down(c.p('0'), c.m.naturalWaist + 0.5),
  },
  {
    id: '4',
    part: 'back',
    book: '4 from 3 is 8½" for the seat line.',
    reading:
      'The **seat line**, 8½in below the waist line — a flat figure, half an inch more than the lounge\'s 8in, and the one length in the draft that moves with neither a scale nor a measure. It carries 34, 19, C and 29.',
    resolve: (c) => down(c.p('3'), 8.5),
  },
  {
    id: '5',
    part: 'back',
    book: '5 from 0 is the full length plus ¾".',
    reading:
      'The **bottom line**, and the bottom of the centre back seam. The ¾in is the same kind of addition as 3\'s half: the length is taken on the body and the coat hangs a little longer than the tape reads. The plate puts the drawn bottom line 46.17in below the top line against 46¼in here — the closest agreement anywhere on this page.',
    resolve: (c) => down(c.p('0'), c.m.fullLength + 0.75),
  },
  {
    id: '6',
    part: 'back',
    book: '6 from 3 is ½"; draw the centre back seam by connecting 0–2–6–5.',
    reading:
      'The centre back seam at the **waist**, ½in **toward the front**. The seam is 0–2–6–5: straight down the construction line to 2, in half an inch to the waist, and back out to 5 on the line itself. p. 144 names that last stretch and says what it is for — *"the run of the back seam from 6 to 5 is slightly outward in tendency. This will allow a certain amount of ‘spring’ for the vent."* The waist is applied from 6 and not from 3.',
    resolve: (c) => right(c.p('3'), 0.5),
  },
  {
    id: '7',
    part: 'back',
    book: '7 from 0 is ⅙ working scale plus ¼"; square up ¾" from 7 to 8 and shape the back neck from 8 to 0.',
    reading:
      'The back neck width, out along the top line squared from 0 — 3.36in on the increased chest. **Working** scale, and the same ⅙ + ¼ the lounge takes. A construction point: the neck is shaped from 8 and 7 only carries its height. Drawn 3.40in.',
    resolve: (c) => right(c.p('0'), c.d.workingScale / 6 + 0.25),
  },
  {
    id: '8',
    part: 'back',
    book: '7 from 0 is ⅙ working scale plus ¼"; square up ¾" from 7 to 8 and shape the back neck from 8 to 0.',
    reading:
      'The **back neck point**, ¾in up from 7 — the only point in the draft above the top line. Both shoulder runs start here: the neck is shaped 8→0 and the shoulder seam runs 8→15. Drawn 0.47in up, which is this plate reading the smallest of its stated spans a shade short.',
    resolve: (c) => up(c.p('7'), 0.75),
  },
  {
    id: '9',
    part: 'back',
    book: '9 from 0 is ¼ of the distance between 0 and 1.',
    reading:
      'A quarter of the way down the depth of scye — the height 13 sits at, and so the height the back\'s shoulder end is stepped off. A fraction of a fraction of the working scale, so it moves with it.',
    resolve: (c) => down(c.p('0'), dist(c.p('0'), c.p('1')) / 4),
  },
  {
    id: '10',
    part: 'back',
    book: '10 is midway between 0 and 1.',
    reading:
      'The **across-back line**, halfway down the depth of scye. 11 is measured out along it — which is where this draft parts company with the lounge, whose across-back is applied on the chest line instead.',
    resolve: (c) => down(c.p('0'), dist(c.p('0'), c.p('1')) / 2),
  },

  // -- the back's width ------------------------------------------------------
  {
    id: '11',
    part: 'back',
    book: '11 from 10 is the x-back measure plus ¾" extra width and an allowance for one seam. (The back seam is seamed in the mark.)',
    reading:
      'The **across-back**, on the across-back line — 8¾in on the book\'s figures. Three things in one sentence: the body measure, ¾in of extra width because the coat goes over a jacket, and one ¼in seam because the centre back is *sewn in the mark* and eats a quarter of the drafted back. The ¾ is a clean 3-over-4 at ×8 beside a known ¾, not a ¼, and the plate agrees — drawn 8.65 against 8.75 here and 8.25 the other way. Drawn on the across-back line, 0.13in from where it is drafted.',
    resolve: (c) => right(c.p('10'), c.m.xBack + 0.75 + JACKET_SEAM_ALLOWANCE),
  },
  {
    id: '12',
    part: 'back',
    book: 'Square up and down from 11, thus locating 12, 13, and 14.',
    reading:
      'Squared **down** from 11 onto the **chest line**. 17 is measured up from it and the back\'s side seam passes ¼in in front of it.',
    resolve: (c) => at(c.p('11').x, c.p('2').y),
  },
  {
    id: '13',
    part: 'back',
    book: 'Square up and down from 11, thus locating 12, 13, and 14.',
    reading:
      'Squared **up** from 11 onto the **9 line**. 14 is stepped up from it, and the *forepart\'s* shoulder is aimed at it — *"Draw a line from 24 to 13"* — so this one point ties the two shoulders together. The sentence says the squared line locates three points and it locates two: 12 below and 13 above, and 14 is the next sentence\'s. The plate draws 13 on the dashed 9 line with 14 a half inch over it.',
    resolve: (c) => at(c.p('11').x, c.p('9').y),
  },
  {
    id: '14',
    part: 'back',
    book: '14 from 13 is ½"; 15 from 14 is ¾".',
    reading:
      'Half an inch **up** from 13, on 11\'s vertical. A construction point only: 15 is stepped out from it and nothing runs through it. Drawn 0.6in above 13.',
    resolve: (c) => up(c.p('13'), 0.5),
  },
  {
    id: '15',
    part: 'back',
    book: '14 from 13 is ½"; 15 from 14 is ¾". Shape the back shoulder seam from 15 to 8.',
    reading:
      'The **back shoulder point**, ¾in **out** from 14 and level with it. Direction from the plate, which draws 15 0.75in out and 0.01in up. p. 144 notes what it costs: *"point 15 is slightly higher than its equivalent point 16 in the Lounge Draft. Therefore, the back sleeve pitch just noted will be in correct position."* The back shoulder seam is 8→15 and 25 is measured against its length.',
    resolve: (c) => right(c.p('14'), 0.75),
  },
  {
    id: '16',
    part: 'back',
    book: '16 from 2 is ⅓ chest scale.',
    reading:
      'Along the **chest line** toward the front — 6⅓in on the increased chest. **Chest** scale, where 1 took the working scale: the first place the two part company, and unlike the lounge they are different numbers here. A station and not an edge: A hangs off it and so does 20. Drawn 6.21in.',
    resolve: (c) => right(c.p('2'), c.d.chestScale / 3),
  },
  {
    id: '17',
    part: 'back',
    book: '17 from 12 is ¹⁄₁₂ working scale.',
    reading:
      'Squared **up** from 12 — 1.56in on the increased chest, the same twelfth the lounge and the waistcoat both use. It carries the step; nothing runs through it. Drawn 1.24in above the chest line, which is this plate\'s largest miss on a short span.',
    resolve: (c) => up(c.p('12'), c.d.workingScale / 12),
  },
  {
    id: 'BS',
    part: 'back',
    book: 'Mark out ½" from 17 and make a ¼" "step" beyond this, as shown at 18. Draw the back scye from 15 to the "step" at 18.',
    reading:
      '**This repo\'s id, not the book\'s:** where the **back scye ends** — the ½in mark out from 17 along the chest line\'s direction. BS→18 is the ¼in step itself, and it is NET: it is not a seam, it is the quarter inch the side seam\'s turning stands proud of the armhole. Drawn at 8.87 against 9.25 here, the plate\'s own 17 sitting 0.15in behind where the construction puts it.',
    resolve: (c) => right(c.p('17'), 0.5),
  },
  {
    id: '18',
    part: 'back',
    book: 'Mark out ½" from 17 and make a ¼" "step" beyond this, as shown at 18.',
    reading:
      'The top of the **back\'s side seam**, a ¼in step beyond BS and so ¾in out from 17. See `STEP` for the two readings of that sentence and for what settles it: not the drawn jog, which is 0.3in long on a plate that scatters by 0.25, but the bearing the seam then has to leave on to reach *"¼″ clear of 12"* — 0.32in of run per inch of drop here against 0.16 the other way, where the engraving draws 0.345.',
    resolve: (c) => right(c.p('BS'), STEP),
  },
  {
    id: 'SC',
    part: 'back',
    book: 'Shape the back side-seam from the "step" at 18, ¼" clear of 12, through B and 19 to D.',
    reading:
      '**This repo\'s id, not the book\'s:** where both side seams cross the **chest line**, ¼in in front of 12. *"¼″ clear of 12"* is a station on the run and not a point the book letters, and it is what fixes the seam\'s direction out of the step — 9.1° off plumb, where the drawn line measures 9°. Drawn 0.29in in front of 12.',
    resolve: (c) => right(c.p('12'), 0.25),
  },
  {
    id: 'A',
    part: 'back',
    book: 'A from 16 is ¾"; square down to locate B and C.',
    reading:
      'Along the chest line, **toward the front** of 16 — 7.08in from 2. A is a construction point and carries the vertical both waist points and the seat station are set out from. Drawn 0.84in in front of 16; the lounge\'s equivalent is ⅝in in front of its own 11.',
    resolve: (c) => right(c.p('16'), 0.75),
  },
  {
    id: 'B',
    part: 'back',
    book: 'A from 16 is ¾"; square down to locate B and C.',
    reading:
      'Squared down from A onto the **waist line**. The back\'s side seam comes in to here — it is the seam\'s narrowest, so the run is plumb at it on the extremum rule — and 33 is measured out from it. The lowered front waist line also starts 2½in in front of it.',
    resolve: (c) => at(c.p('A').x, c.p('3').y),
  },
  {
    id: 'C',
    part: 'back',
    book: 'A from 16 is ¾"; square down to locate B and C. 19 from C is ½".',
    reading:
      'Squared down from A onto the **seat line**. A station: 19 is ½in in front of it and nothing runs through C itself.',
    resolve: (c) => at(c.p('A').x, c.p('4').y),
  },
  {
    id: '19',
    part: 'back',
    book: '19 from C is ½".',
    reading:
      'Half an inch **toward the front** of C, on the seat line — the back\'s side seam springing out again over the seat after coming in to B. 34 is measured back from here, which is where the two side seams cross. Drawn 0.51in in front of C.',
    resolve: (c) => right(c.p('C'), 0.5),
  },
  {
    id: 'D',
    part: 'back',
    book: 'Shape the back side-seam from the "step" at 18, ¼" clear of 12, through B and 19 to D. The last point is 8" from 5.',
    reading:
      'The bottom of the **back\'s side seam**, 8in along the bottom line from 5 — so the back\'s skirt is eight inches wide at the hem. Not squared down from anything: it is a width, and p. 144 says it is the cutter\'s to move — *"the location of D and E and the consequent amount of overlap between these two points may be decided by the cutter."* The engraving draws it 8.5in from 5, which is that sentence being taken up.',
    resolve: (c) => right(c.p('5'), 8),
  },

  {
    id: 'BM',
    part: 'back',
    book: 'Place balance marks, as shown by the arrows. The little extra length on the back is eased in to the forepart side-seam, as indicated by the wavy line at that part.',
    reading:
      '**This repo\'s id, not the book\'s.** The balance mark, and it belongs to **both** pieces: the page draws two arrows pointing in at the side seams 3.97in below the chest line, with the wavy ease line running from the chest line down to them, and says the back\'s extra length is eased into the forepart over that stretch. The page gives no distance where the lounge gives 2½in, so `BALANCE_MARK_BELOW_CHEST` is a read figure rather than a stated one. Placed on the **18→B chord**, which is the line the engraving marks it against and the sweep the skeleton draws: the two seams have already parted by this depth — the back is 0.15in behind the chord there and the forepart 0.3in in front of it — so a mark on either run would belong to one piece only.',
    resolve: (c) => {
      const a = c.p('18');
      const b = c.p('B');
      const y = c.p('2').y - BALANCE_MARK_BELOW_CHEST;
      return at(a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y), y);
    },
  },

  // -- the scye and the front construction -----------------------------------
  {
    id: '20',
    part: 'forepart',
    book: '20 from 16 is ¼ chest scale.',
    reading:
      'On the chest line — 4¾in in front of 16, 11.08in from 2. **Chest** scale. It is a station: the scye\'s dropped bottom and the under-arm dart both hang ¾in in front of it, and 21 is measured on from it. Drawn 10.80in.',
    resolve: (c) => right(c.p('16'), c.d.chestScale / 4),
  },
  {
    id: '21',
    part: 'forepart',
    book: '21 from 20 is 2¾".',
    reading:
      'The **front of scye**, 2¾in further along the chest line — half an inch more than the lounge\'s 2¼, which is the overcoat\'s extra scye width. 26 is ¾in above it, 23 is measured on from it and 35 is ½in in front of it. Drawn 3.06in from 20.',
    resolve: (c) => right(c.p('20'), 2.75),
  },
  {
    id: '22',
    part: 'forepart',
    book: '22 from 2 is ½ chest measure plus 3½".',
    reading:
      'The **centre line** — the front closure — on the chest line, 22½in from 2 on the increased chest. Note *"½ chest **measure**"*, not either scale, and the measure meant is the **increased** one: the page says the scales are based on the larger measures and the plate agrees to a fiftieth of an inch, drawing 22.57 where the raw chest would give 21.5. The 3½in is the whole of the half-chest ease. Drawn 22.57in.',
    resolve: (c) => right(c.p('2'), c.d.chest / 2 + 3.5),
  },
  {
    id: '23',
    part: 'forepart',
    book: '23 from 21 is ⅙ working scale plus ¾".',
    reading:
      'On the chest line, 3.86in in front of 21 — the neck width at the front. **Working** scale, and ¾in where the lounge takes ½. 24 is squared up from here and 40 hangs below it. Drawn 3.76in from 21.',
    resolve: (c) => right(c.p('21'), c.d.workingScale / 6 + 0.75),
  },
  {
    id: '24',
    part: 'forepart',
    book: 'Square up from 23 to 24, making this distance the same as that between 0 and 1 on the back plus ¼".',
    reading:
      'The **front neck point**, squared up from 23 by the depth of scye plus a quarter inch — so it lands a quarter inch below 0, the nape, where the lounge\'s lands level with it. That quarter is the front balance answering the half inch the back gained at 2. Drawn 0.24in below the top line against 0.25in here, which is this plate\'s best station on the front.',
    resolve: (c) => at(c.p('23').x, c.p('23').y + dist(c.p('0'), c.p('1')) + 0.25),
  },
  {
    id: '25',
    part: 'forepart',
    book: 'Draw a line from 24 to 13. On this line make the distance between 24 and 25 the same as that between 8 and 15 on the back, less ⅜"; and drop point 25 about ⅜" below the line, as shown.',
    reading:
      'The **forepart shoulder point**. Stepped along the 24–13 guide at the back shoulder\'s length less ⅜in — taken as the **chord** 8→15, not the drawn seam, because the back is hollowed and the ⅜in is meant to be got back as ease — and then dropped ⅜in **vertically**. Diagram 9 gives the reason for the drop: *"the forepart shoulder point of coats and waistcoats being dropped slightly, as indicated."* Drawn 0.41in in front of where the construction puts it, which is the longest step on the page and so the one with the most room to drift.',
    resolve: (c) =>
      down(along(c.p('24'), c.p('13'), dist(c.p('8'), c.p('15')) - 0.375), 0.375),
  },
  {
    id: '26',
    part: 'forepart',
    book: '26 from 21 is ¾"; draw a line from 26 to 25 and mark 27 midway.',
    reading:
      'Three quarters of an inch **up** from 21, squared — the counterpart of the lounge\'s 27, which is an inch above its own 21. Direction from the plate, which draws 26 0.71in above 21 and 0.08in in front. The front scye passes through it on its way round to the dropped position.',
    resolve: (c) => up(c.p('21'), 0.75),
  },
  {
    id: '27',
    part: 'forepart',
    book: '26 from 21 is ¾"; draw a line from 26 to 25 and mark 27 midway.',
    reading:
      'The midpoint of the 26–25 chord. The page says the scye runs **through** it — *"Shape the front scye from 25 through 27 and 26"* — and **the engraving does not**: traced every 0.4in the drawn scye stands about 0.45in in front of the drawn guide the whole way down, which is the lounge\'s own ½in bow at its 29 with the sentence that places it left out. On which points a run passes through the diagram wins (`docs/reading-tailoring-drafts.md` §2), and a straight upper scye is a shape no armhole has, so 27 is read here as the station the bow is measured from and SB is where the run actually goes. On the tailor\'s list.',
    resolve: (c) => halfway(c.p('26'), c.p('25')),
  },
  {
    id: 'SB',
    part: 'forepart',
    book: 'Draw a line from 26 to 25 and mark 27 midway. Shape the front scye from 25 through 27 and 26, on to the dropped position and round to 18.',
    reading:
      '**This repo\'s id, not the book\'s:** the **front scye\'s bow**, `upperScyeBow` off 27 square to the 26–25 chord and away from the armhole — so the scye stands out over the chest instead of running straight from the shoulder point to the front of scye. It is the lounge\'s 29 (*"29 from 28 is ½″"*) under another name: Diagram 29 places the midpoint and then leaves the bow out of the sentence, and its own engraving draws it at about 0.45in against the ½in every other draft in this house takes. See 27\'s record.',
    resolve: (c) => {
      const n = normalTo(c.p('26'), c.p('25'), c.p('27'), c.p('23'));
      const by = figureIn(OVERCOAT_FIGURES, 'upperScyeBow', c.t);
      return at(c.p('27').x + n.x * by, c.p('27').y + n.y * by);
    },
  },
  {
    id: 'DP',
    part: 'forepart',
    book: 'Drop the chest line about ½" at the scye, as indicated by the dot-dash line below point 20. At a point about ¾" in front of 20, shape the under-arm dart.',
    reading:
      '**This repo\'s id, not the book\'s:** the **dropped position** — the bottom of the scye, ½in below the chest line and ¾in in front of 20. Two sentences name one place: the chest line is dropped at the scye, and the under-arm dart hangs from the scye ¾in in front of 20. The engraving puts the drawn scye\'s lowest point at x 11.5–12.0 against 20 at 10.80 and its dot-dash line 0.38in below the chest line, which is both sentences at once.',
    resolve: (c) => at(c.p('20').x + DART_IN_FRONT_OF_20, c.p('2').y - SCYE_DROP),
  },
  {
    id: 'SE',
    part: 'forepart',
    book: 'Shape the front scye from 25 through 27 and 26, on to the dropped position and round to 18. Form a "step" at the top of forepart side-seam here, as on the back, but ¼" lower.',
    reading:
      '**This repo\'s id, not the book\'s:** where the **forepart\'s scye ends** — a step out in front of 18 and ¼in lower. The two steps are mirror images of one act: both pieces\' side-seam edges are drawn flush, the same line, so the stitching runs ¼in inside each of them — behind it on the back, in front of it on the forepart — and each scye has to end on its own piece\'s stitching or a quarter inch of armhole disappears into the seam.',
    resolve: (c) => at(c.p('18').x + STEP, c.p('18').y - FORE_STEP_BELOW_BACK),
  },
  {
    id: 'SS',
    part: 'forepart',
    book: 'Form a "step" at the top of forepart side-seam here, as on the back, but ¼" lower.',
    reading:
      '**This repo\'s id, not the book\'s:** the top of the **forepart\'s side seam**, a step back of SE and so **on the line the two side seams share** — 18 through SC, at SE\'s own height. SE→SS is the jog. It is the quarter inch lower that makes the back the longer of the two seams, and p. 143 says where the difference goes: *"the little extra length on the back is eased in to the forepart side-seam."*',
    resolve: (c) => {
      const a = c.p('18');
      const b = c.p('SC');
      const y = c.p('SE').y;
      return at(a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y), y);
    },
  },

  // -- the waist, the centre line and the forepart's side seam ----------------
  {
    id: '28',
    part: 'forepart',
    book: 'Square down from 22 to locate 28, 29, 30, and 31—the centre line. Point 28 is placed ½" below the line squared across from 3, thus lowering the waist line from about 2½" in front of B.',
    reading:
      'The **centre line at the waist**, and half an inch **below** the line squared from 3. It is the lower end of the front waist\'s own slope, not a point on the level waist line, and 39 is stepped forward from it. Drawn 0.30in below the drawn waist line against ½in here.',
    resolve: (c) => at(c.p('22').x, c.p('3').y - WAIST_DROP),
  },
  {
    id: 'WD',
    part: 'forepart',
    book: 'Point 28 is placed ½" below the line squared across from 3, thus lowering the waist line from about 2½" in front of B.',
    reading:
      '**This repo\'s id, not the book\'s:** where the waist line **starts to fall**, 2½in in front of B and still on the level line squared from 3. Everything on the front waist rides on the run from here to 28 — 37, 38 and the height 39 is taken at — so it is one construction rather than three readings of one sentence.',
    resolve: (c) => at(c.p('B').x + WAIST_DROP_FROM, c.p('3').y),
  },
  {
    id: '29',
    part: 'forepart',
    book: 'Square down from 22 to locate 28, 29, 30, and 31—the centre line.',
    reading: 'The centre line at the **seat line**. A station; nothing is measured from it. Drawn 0.12in in front of 22\'s vertical.',
    resolve: (c) => at(c.p('22').x, c.p('4').y),
  },
  {
    id: '30',
    part: 'forepart',
    book: 'Square down from 22 to locate 28, 29, 30, and 31—the centre line.',
    reading: 'The centre line at the **bottom line**. The bottom edge passes below it, at 31.',
    resolve: (c) => at(c.p('22').x, c.p('5').y),
  },
  {
    id: '31',
    part: 'forepart',
    book: 'Square down from 22 to locate 28, 29, 30, and 31—the centre line. Shape the bottom edge round to E, on a very slight curve, as indicated.',
    reading:
      'The centre line where the **bottom edge** crosses it — below 30, because the forepart hangs longer at the front than at the side seam. The page never says how far below; `HEM_DROP` is 1.1in, where the engraving draws 31 0.99in below 30. From here forward the hem runs level to the front edge, and from here back it is *"a very slight curve"* round to E.',
    resolve: (c) => down(c.p('30'), HEM_DROP),
  },
  {
    id: '32',
    part: 'forepart',
    book: '32 from 6 is ½ waist measure plus 3¾".',
    reading:
      'The waist, applied **once across both pieces** along the waist line from the centre back seam at 6 — 20¾in on the **increased** waist, landing at x = 21¼. Both 6 and 32 are on the level waist line, so the tape lies along it. Everything between 32 and 28 is surplus to be taken out, and the ⅔ mark at 33 divides it.',
    resolve: (c) => right(c.p('6'), c.d.waist / 2 + 3.75),
  },
  {
    id: '33',
    part: 'forepart',
    book: 'Measure the distance between 32 and 28 and mark ⅔ of this amount from B to 33.',
    reading:
      'The **forepart\'s side seam at the waist**, two-thirds of the surplus out in front of B. So the surplus is split in one act: two-thirds opens the side seam and the remaining third is what the two ½in darts and the front dart\'s share come out of. The gap B→33 is cloth that is not there — the two pieces are drafted overlapping on shared construction lines, and this is where they come apart. Drawn 1.11in in front of B against 0.82in here.',
    resolve: (c) => right(c.p('B'), (Math.abs(c.p('28').x - c.p('32').x) * 2) / 3),
  },
  {
    id: '34',
    part: 'forepart',
    book: '34 from 19 is the difference between the ½ chest and ½ seat measures, plus ¼".',
    reading:
      '**Toward the back** of 19 on the seat line — 1½in on the book\'s figures, landing behind C. Both girths are the **increased** ones, and the increase cancels: it is the body\'s own seat-over-chest difference plus a quarter inch. This is where the two side seams **cross** — the back\'s going in to B and out to 19, the forepart\'s going out to 33 and back past C to here — because the body is wider at the seat than at the chest and the forepart gives the seat that difference by overlapping the back rather than springing away from it. p. 144 names it as the figure to move for a prominent seat: *"the amount of forepart contour regulated at point 34."* Drawn 1.25in behind 19.',
    resolve: (c) => left(c.p('19'), c.d.seat / 2 - c.d.chest / 2 + 0.25),
  },
  {
    id: 'E',
    part: 'forepart',
    book: 'Shape the forepart side-seam from the "step" at 18 through 33 and 34 to E; the last point is 4" from D.',
    reading:
      'The bottom of the **forepart\'s side seam**, 4in **back** from D along the bottom line — so the back\'s skirt and the forepart\'s **overlap four inches at the hem**, which is the whole of what makes this a semi-fitting overcoat rather than a long lounge. p. 144: *"the skirt section of an overcoat of this type should not be too full … The distances stated will produce a reasonably close and stylish skirt, without detracting from the striding room."* Drawn 4.29in back from D.',
    resolve: (c) => left(c.p('D'), 4),
  },

  // -- the pocket and the darts ----------------------------------------------
  {
    id: '35',
    part: 'forepart',
    book: '35 from 21 is ½"; square down 11½" to 36.',
    reading:
      'Half an inch **in front** of 21 on the chest line — the same half inch the lounge takes at its own 36. It carries the vertical the pocket is placed on, and the under-arm dart is drafted parallel to it.',
    resolve: (c) => right(c.p('21'), 0.5),
  },
  {
    id: '36',
    part: 'forepart',
    book: '35 from 21 is ½"; square down 11½" to 36. The last point establishes the centre of the pocket, which is about 7" in length.',
    reading:
      'The **centre of the pocket mouth**, 11½in straight down from 35 — a stated distance, where the lounge measures its own pocket up from the hem instead. The mouth is 7in long and level, both drawn. Drawn 0.21in in front of and 0.25in below where it is drafted.',
    resolve: (c) => down(c.p('35'), 11.5),
  },
  {
    id: '37',
    part: 'forepart',
    book: 'At a point about ¾" in front of 20, shape the under-arm dart, making its direction almost parallel with the line 35–36. Take out ½" at 37.',
    reading:
      'Where the **under-arm dart** is at its widest: on the dart\'s own plumb line where it crosses the **lowered** waist line. Not on the level line squared from 3 — by 37\'s x the waist has already begun to fall toward 28, and the plate draws 37 that much below the drawn waist. The ½in is the book\'s.',
    resolve: (c) => {
      const x = c.p('20').x + DART_IN_FRONT_OF_20;
      return at(x, loweredWaistY({ WD: c.p('WD'), '28': c.p('28') }, x));
    },
  },
  {
    id: '38',
    part: 'forepart',
    book: '38 from 37 is 5" and marks the position of the front dart; this is suppressed the same amount as the under-arm dart, but is sewn in the marks.',
    reading:
      'Where the **front dart** is at its widest: 5in in front of 37 along the lowered waist line, taking out the same ½in. *"Sewn in the marks"* is why it costs no allowance — the two drawn legs are the stitching and not the cut. Drawn 5.29in from 37.',
    resolve: (c) => {
      const x = c.p('37').x + FRONT_DART_FROM_37;
      return at(x, loweredWaistY({ WD: c.p('WD'), '28': c.p('28') }, x));
    },
  },

  // -- the front edge, the gorge and the lapel --------------------------------
  {
    id: '39',
    part: 'forepart',
    book: '39 from 28 is 3¾". Draw the front edge parallel with the centre-line, 28–29–30–31.',
    reading:
      'The **front edge at the waist**, and the foot of the crease line: 3¾in over the centre line, level with 28. That figure is the double-breasted overlap, and p. 144 gives the single-breasted one against it — *"For the S.B. the distance between 28 and 39 should be 2″ to 2½″."* Below 39 the edge is plumb, *"parallel with the centre-line"*, all the way to the hem; above it the lapel takes over. **The engraving draws 4.34in here against the printed 3¾**, three quarters of an inch on a plate that misses nothing else by more than a third — on the tailor\'s list, with the text taken.',
    resolve: (c) => at(c.p('28').x + FRONT_OVERLAP, c.p('28').y),
  },
  {
    id: 'FH',
    part: 'forepart',
    book: 'Draw the front edge parallel with the centre-line, 28–29–30–31. Shape the bottom edge round to E, on a very slight curve, as indicated.',
    reading:
      '**This repo\'s id, not the book\'s:** the **front hem corner**, where the plumb front edge meets the bottom edge. The hem runs level forward from 31, which is what the engraving draws — 31 at 47.34 below the top line and the front corner at 47.38 — so this is 31\'s height carried out to 39\'s vertical.',
    resolve: (c) => at(c.p('39').x, c.p('31').y),
  },
  {
    id: '40',
    part: 'forepart',
    book: 'Mark point 40 by placing the angle of the square ¾" back from the line 23–24 and about 1¾" down; shape the gorge on this slope to 41, as shown.',
    reading:
      'The corner the **square** sits in: ¾in behind 23\'s vertical and 1¾in below 24. One arm of the square lies on 40→24 and the other is the slope the gorge is shaped on — see `gorgeSlope`. Both fractions are 3-over-4 at ×8 beside a known ¾. A construction point; nothing runs through it. Drawn 0.2in in front of and 0.42in above where it is drafted.',
    resolve: (c) => at(c.p('23').x - 0.75, c.p('24').y - 1.75),
  },
  {
    id: '41',
    part: 'forepart',
    book: 'shape the gorge on this slope to 41, as shown. 41 is 7" from 40.',
    reading:
      'The **notch** — where the gorge stops and the lapel\'s own top edge begins — seven inches from 40 along the square\'s second arm. **This draft letters its notch and the lounge does not**, which is why no notch is minted here and `lapel.ts#NOTCH_FROM_LAPEL_EDGE`, a single-breasted rule, does not apply. Laid off the plate\'s own 40 the construction puts 41 within a quarter inch of the drawn dot.',
    resolve: (c) => {
      const d = gorgeSlope({ '24': c.p('24'), '40': c.p('40') });
      return at(c.p('40').x + d.x * GORGE_RUN, c.p('40').y + d.y * GORGE_RUN);
    },
  },
  {
    id: 'N',
    part: 'forepart',
    book: 'N from 24 is 1¼" for the collar-stand; draw the crease line from N to 39.',
    reading:
      'The head of the **crease line**, one collar-stand in front of 24 and **level with it** — the direction the lounge\'s plate settled and this one repeats: N is drawn 1.48in in front of 24 and 0.09in above it. The crease line N→39 is the cleanest line on the page, sitting within 0.09in of straight at eight heights, and it is what the lapel\'s stated 5¼in width is measured square to.',
    resolve: (c) => right(c.p('24'), COLLAR_STAND),
  },
  {
    id: 'GD',
    part: 'forepart',
    book: '(It is broken, as in some other drafts, to allow for seaming out the ⅜" gorge dart.)',
    reading:
'**This repo\'s id, not the book\'s:** where the **gorge dart** stands — its mouth on the gorge, 1.9in back from 41 along the square\'s slope. The page gives the dart its width and nothing else; the position and the length are the plate\'s, which draws a narrow wedge hanging from the gorge, its point 3.4in below the mouth, and dying just past the crease line. It is **marked, not cut**: the gorge edge runs unbroken here, as the lounge\'s does under its own chest dart, and whether the ⅜in should come out of the gorge is on the open list.',
    resolve: (c) => {
      const d = gorgeSlope({ '24': c.p('24'), '40': c.p('40') });
      return at(c.p('41').x - d.x * GORGE_DART_BACK_FROM_41, c.p('41').y - d.y * GORGE_DART_BACK_FROM_41);
    },
  },
  {
    id: 'LP',
    part: 'forepart',
    book: 'Shape the lapel according to taste; the one illustrated measures 5¼" across from the crease line just below 41.',
    reading:
      '**This repo\'s id, not the book\'s: the lapel point.** Style, measured off the plate at 2.02in in front of 41 and 2.58in above it. The book\'s own check on the shape is the width, and the plate says how that sentence is to be read: the **perpendicular** from the crease line to the drawn front edge at 41\'s height is 5.27in, where the horizontal across is 5.9in. So the 5¼in is measured square to the crease, and the draft table prints what this construction gives.',
    resolve: (c) =>
      at(
        c.p('41').x + figureIn(OVERCOAT_FIGURES, 'lapelPointForward', c.t),
        c.p('41').y + figureIn(OVERCOAT_FIGURES, 'lapelPointUp', c.t),
      ),
  },
  {
    id: 'LB',
    part: 'forepart',
    book: 'Shape the lapel according to taste.',
    reading:
      '**This repo\'s id, not the book\'s: the lapel edge\'s BELLY** — the fullest point of the round, where the edge runs parallel to its own LP→39 chord. Two figures put it there: how far down the roll (`lapel.ts#LAPEL_EDGE_FIGURES`, 0.58 of it, which is what all the books draw and what this engraving draws at 0.60) and how much round (`frontEdgeBow`, 0.93in here against the lounge\'s 0.43 — a double-breasted overcoat\'s lapel is a much fuller shape).',
    resolve: (c) =>
      lapelEdgeBelly(c.p('LP'), c.p('39'), c.p('28'), figureIn(OVERCOAT_FIGURES, 'frontEdgeBow', c.t), c.t),
  },
];

export interface DraftedOvercoat {
  readonly points: OvercoatPoints;
  readonly d: OvercoatDerived;
}

export function draftOvercoat(m: JacketMeasures, t?: SeamTuning): DraftedOvercoat {
  const d = deriveOvercoat(m);
  return { points: resolvePoints(OVERCOAT_POINTS, m, d, 'draftOvercoat', t), d };
}

/** The lapel's four style figures live in `overcoatSeams.ts` with the rest; re-exported for the module. */
export type { SeamFigure };
