/**
 * The Single-Breasted No-Collar Waistcoat — *A First Course in Gentlemen's Garment
 * Cutting*, pp. 47–49 — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as printed, `reading:` in plain English,
 * `resolve:` in code. Correct a `reading` and its `resolve` together, never one
 * alone. `npm run draft:table:fc-waistcoat` prints them beside the coordinates they
 * produce, which is the form to check against the engraving on p. 49.
 *
 * ---------------------------------------------------------------------------
 * THE SECOND WAISTCOAT, AND WHAT THAT BUYS
 * ---------------------------------------------------------------------------
 * MTOC's Diagram 10 is the first (`mtoc/singleBreastedWaistcoat.ts`). This is the
 * same garment from the same house twenty years later, and it opens with the same
 * sentence — *"THIS is the most generally worn style … at the present time"* — so
 * every `reading` below names its MTOC counterpart the way the trouser drafts do.
 * The numbering is shuffled and eight figures differ; the constructions are the same
 * constructions.
 *
 * **The correspondence is a checking device, not a source**
 * (`docs/sources/first-course/README.md`, precedence rule 2). Where this book is
 * silent and MTOC states something, that is corroboration for a guess and is filed
 * as a guess. Two figures in `waistcoatSeams.ts` have MTOC's agreement and are this
 * plate's own measurements: `BACK_NECK_SAG`, and the hollow's height on the back scye,
 * `BACK_SCYE_HOLLOW_BELOW_8`. `HEM_CLEAR_26` below is a guess outright: neither book
 * nor the plate gives it a figure.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here, and the frame is MTOC's waistcoat
 * frame so the two drafts can be laid over each other:
 *
 *     0 . . . . . . the top line             y = 0
 *     4 . . . . . . the across-back line     ¼ of 0→1 below the top line
 *     1 . . . . . . the chest line           ½ working scale below the top line
 *     2 . . . . . . the waist line           waist length **plus ¼in** below it
 *     3 . . . . . . the bottom line          2½in below the waist
 *     31  . . . . . the bottom of the front
 *
 * Four horizontals, where MTOC squares three: *"square right across from 4, 1, 2 and
 * 3"* gives the bottom of the back a line of its own, and 13, 26, 28 and 30 all sit
 * on it. That one extra line is why this draft needs no measured hem heights where
 * MTOC's 26 is *"about 2¾in below 25"*.
 *
 * ---------------------------------------------------------------------------
 * WHICH SCALE
 * ---------------------------------------------------------------------------
 * The same two scales as MTOC, stated in the same words and with the same trap in
 * them: *"Working Scale is 1/3 Chest Measure plus 6in.—18in. Chest Scale is Half
 * Chest Measure—18in."* Both are 18in at the 36in chest the book works, so the
 * printed example cannot tell them apart. See `waistcoatMeasures.ts`, which sets
 * that out in full and which this draft shares.
 *
 * **And this book sets the identical trap a second time**, on a measure rather than
 * a scale: 1→7 is the across back *"plus ¼in"*, or *"about ⅓ chest scale plus 2in"*
 * when the measure has not been taken. On the book's own figures those are 7¾ + ¼ = 8
 * and 6 + 2 = 8 — equal to the sixteenth, and equal at no other across back.
 */

import type { Point } from '../../geom/types';
import {
  deriveWaistcoat,
  type WaistcoatDerived,
  type WaistcoatMeasures,
  validateWaistcoat,
} from '../waistcoatMeasures';
import { along, at, dist, down, normalTo, onLineAtY, right, tapeMeetsLine, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type FcWaistcoatPointId =
  | '0' | '1' | '2' | '3' | '2X' | '3X' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20'
  | '21' | '22' | '23' | '24' | '25' | '26' | '27' | '28' | '29' | '30'
  | '31' | '32' | '33'
  | 'A' | 'B' | 'C' | 'H' | 'M' | 'P'
  | 'BMB' | 'BMF';

/**
 * MTOC's five waistcoat measures **plus the across back**, which this book takes and
 * MTOC only offers: *"(Any particular width of back can be applied by measurement.)"*
 *
 * *"7¾in. across back (taken as for jacket)"* — so it is the jacket's measure, not one
 * of the waistcoat's own, which is why the book bothers to say where it comes from.
 */
export interface FcWaistcoatMeasures extends WaistcoatMeasures {
  /** Half the back's width at the scye, as taken for a jacket. */
  readonly acrossBack: number;
}

/**
 * The two scales, and **the waist surplus**, which this draft can compute in advance
 * where MTOC's cannot.
 */
export interface FcWaistcoatDerived extends WaistcoatDerived {
  /**
   * What has to come out of the waist between the back seam and the centre front:
   * **half the difference between chest and waist**, exactly.
   *
   * The book gets there by two figures that look unrelated — 17 is *"half chest
   * measure plus 1¾in"* from 1, and A is *"half the waist plus 1¼in"* from 2X, which
   * is itself ½in out from the back line. So A sits at `waist/2 + 1¾` and 27 at
   * `chest/2 + 1¾`, and the 1¾ cancels: the ½ and the 1¼ were chosen to make it.
   *
   * Worth having as a derived quantity rather than as a subtraction of two points,
   * because it is the number the whole waist hangs off — two-thirds of it goes into
   * the side seam at 25 and one-third into the front dart at 33 — and because it
   * makes the draft's waist ease a constant that a test can pin.
   */
  readonly surplus: number;
}

export type DraftCtx = GenericDraftCtx<FcWaistcoatPointId, FcWaistcoatMeasures, FcWaistcoatDerived>;
export type PointDef = GenericPointDef<FcWaistcoatPointId, FcWaistcoatMeasures, FcWaistcoatDerived>;
export type FcWaistcoatPoints = GenericDraftPoints<FcWaistcoatPointId>;

export function deriveFcWaistcoat(m: FcWaistcoatMeasures): FcWaistcoatDerived {
  return { ...deriveWaistcoat(m), surplus: (m.chest - m.waist) / 2 };
}

// -- figures the book states -------------------------------------------------

/**
 * How far below the waist the bottom line goes: **2½in**, and the book says in the
 * same breath that it is a style figure — *"3 from 2 is 2½in. (this amount may be
 * varied to taste)"*.
 *
 * With the ¼in that 2 adds to the waist length, the back reaches 2¾in below the
 * natural waist before the extra ½in at the centre back, where MTOC's reaches 2in.
 * So this back is the longer of the two by ¾in on the same figure.
 */
const BOTTOM_BELOW_WAIST = 2.5;

/**
 * How far the centre back seam stands out at the waist and at the hem: **½in at
 * both**, which is what 2X and 3X are.
 *
 * MTOC takes the same ½in at the waist and then springs its 4 back *toward* the
 * centre back over the seat. This book does not: 2X and 3X are the same ½in, so
 * below the waist the seam runs straight down and the back has **no seat flare at
 * all**. It is also the longer back of the two, which makes the difference more
 * pointed rather than less. Listed for the tailor.
 */
const CENTRE_BACK_OUT = 0.5;

/** *"P is ¾in. below 11"* — how far the back's underarm sits below the forepart's. */
const BACK_UNDERARM_BELOW = 0.75;

/** *"and continue ¾in. to M"* — how far the back's side seam runs on past 13. */
const SIDE_SEAM_BEYOND_13 = 0.75;

/** *"Draw a line from 8 to 19 and continue ¾in. to 20"* — the neck-piece extension. */
const SHOULDER_BEYOND_19 = 0.75;

/** *"21 from 19 is ⅜in. less than from 6 to 10 on the back"*. */
const FOREPART_SHOULDER_SHORT = 0.375;

/** *"Shape the forepart shoulder seam from 20 to 22, ⅜in. below 21"*. */
const SHOULDER_POINT_DROP = 0.375;

/** *"Apply the full length measure in the same way, adding ¾in."* */
const FRONT_LENGTH_ADD = 0.75;

/** *"a point ½in. below 3X"* — the centre back's own hem corner. */
export const HEM_BELOW_3X = 0.5;

/** *"it is located by measuring about 4¼in. from 26 to 32"* — the front dart's lower point. */
const DART_FOOT_FROM_26 = 4.25;

/**
 * How far below the underarm the balance marks go: **2in**, measured off this book's
 * own plate (2.02in below P, 2.10in below 11) where MTOC states the same 2in in words.
 *
 * It is where the two side seams stop being one straight line and start shaping for
 * the waist, and it is what the seams' departure directions are argued from — see
 * point BMB, which is where the argument is written down.
 */
const BALANCE_MARK_BELOW = 2;

/** *"at C, which is 4½in. from 2X"* — the optional back dart. */
const BACK_DART_FROM_2X = 4.5;

/** *"About ½in. is suppressed here"* — at C, if the back dart is taken. */
export const BACK_DART_TAKEN = 0.5;

/**
 * How much of the surplus goes into the side seam: **two-thirds**, the rest into the
 * front dart. *"Two-thirds from 12 to 25; the remaining one-third at the front dart"*.
 *
 * MTOC splits the same job differently and never states a fraction — its side seam
 * takes whatever 22→23 comes to and its darts are separate figures. This is the one
 * place the beginners' book is the more explicit of the two about *why* a number is
 * what it is.
 */
const SURPLUS_AT_SIDE_SEAM = 2 / 3;

// -- figures that are a choice, and say so -----------------------------------

/**
 * How far 26 stands in front of the line squared down from 11: **⅛in**. A guess.
 *
 * *"the last point being just clear of the line from 11"* — told to spring and not
 * given a figure, exactly as MTOC's 26 is (*"sprung out just over the line from B"*).
 *
 * **The plate cannot settle it**, and it is worth saying why rather than quoting a
 * measurement. 13 and 26 are engraved as a pair of dots straddling the line they are
 * both nearly on — 0.25in behind it and 0.20in in front — which is a drawing
 * convention for two points that would otherwise be one blob, not two positions.
 *
 * **The construction nearly does settle it, and that is the check rather than the
 * source.** 26 is sewn to M, and M is placed by its own instruction — the back's side
 * seam continued ¾in past 13 — which lands it 0.147in in front of the line. So ⅛in
 * puts the two hem corners within a fortieth of an inch of each other when the side
 * seam is closed, and the seam-pair check in `test/draft/fcWaistcoat.test.ts` reports
 * that as an output rather than getting it by construction.
 */
const HEM_CLEAR_26 = 0.125;

/**
 * The back neck chord, 0→6, deducted from both applied measures — *"apply the opening
 * measure, less the back neck (0-6) from 20 to B"*.
 *
 * The chord and not the traced curve, for the same reason as MTOC's: it is wanted
 * before any curve has been drawn. The cost here is measured on this book's own
 * plate at about a sixteenth, as it is there.
 */
function backNeck(c: DraftCtx): number {
  return dist(c.p('0'), c.p('6'));
}

// -- the draft ---------------------------------------------------------------

export const FC_WAISTCOAT_POINTS: readonly PointDef[] = [
  // -- the back --------------------------------------------------------------
  {
    id: '0',
    part: 'back',
    book: 'Square lines both ways from 0.',
    reading:
      'The origin, at the **top** of the back construction line, and the nape. The draft builds downward from it, so every y below is negative — MTOC\'s 0 exactly, and the same word for it. "Both ways" is the top line and the back construction line.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'back',
    book: '1 from 0 is ½ working scale.',
    reading:
      'The **chest line**, and the depth of scye, straight down the back construction line. MTOC\'s 1, word for word. **Working** scale, not chest scale: at the 36in chest both are 18in and this reads 9in either way, which is why the worked example cannot check it.',
    resolve: (c) => down(c.p('0'), c.d.workingScale / 2),
  },
  {
    id: '2',
    part: 'back',
    book: '2 from 0 is the waist length plus ¼in.',
    reading:
      'The **waist line**. MTOC\'s 2 is *"the natural waist length"* with nothing added; this book adds a quarter of an inch and does not say what for. Taken at face value — it is a stated figure on a measured length, which is the strongest kind this draft has.',
    resolve: (c) => down(c.p('0'), c.m.naturalWaist + 0.25),
  },
  {
    id: '3',
    part: 'back',
    book: '3 from 2 is 2½in. (this amount may be varied to taste).',
    reading:
      'The **bottom line**, 2½in below the waist, and squared across like the other three. MTOC has no such line: its back\'s hem corners are placed by two measured heights instead (26 is *"about 2¾in below 25"*). This is the cheaper construction and it is what puts 13, 26, 28 and 30 all on one line.',
    resolve: (c) => down(c.p('2'), BOTTOM_BELOW_WAIST),
  },
  {
    id: '2X',
    part: 'back',
    book: '2X from 2 and 3X from 3 are each ½in.; draw the centre back seam, 0-1-2X-3X.',
    reading:
      'The centre back seam at the waist, ½in **into the piece** — the seam slants away from the back construction line below the chest, taking the back in at the waist. MTOC\'s 3, the same ½in. Every waist figure in this draft is stepped off from 2X and not from 2.',
    resolve: (c) => right(c.p('2'), CENTRE_BACK_OUT),
  },
  {
    id: '3X',
    part: 'back',
    book: '2X from 2 and 3X from 3 are each ½in.; draw the centre back seam, 0-1-2X-3X.',
    reading:
      'The centre back seam at the bottom line, **the same ½in as 2X** — so from the waist down the seam runs straight, and this back has no flare over the seat. MTOC\'s 4 does flare (a quarter inch, tailor-confirmed against the engraving); this book\'s longer back does not. See `CENTRE_BACK_OUT`.',
    resolve: (c) => right(c.p('3'), CENTRE_BACK_OUT),
  },
  {
    id: '4',
    part: 'back',
    book: '4 from 0 is ¼ of 0-1; square right across from 4, 1, 2 and 3.',
    reading:
      'The **across-back line**, a quarter of the depth of scye below the top line. MTOC\'s 7, the same fraction of the same span. This is where the four horizontals get squared, and the fourth of them — from 3 — is what this draft has and MTOC has not.',
    resolve: (c) => down(c.p('0'), dist(c.p('0'), c.p('1')) / 4),
  },
  {
    id: '5',
    part: 'back',
    book: '5 from 0 is 1/6 working scale plus ¼in.; square up 1in. to 6.',
    reading:
      'The back neck width, out along the top line. MTOC\'s 5 takes ⅙ working scale **plus ½in** where this takes plus ¼in, so this neck is a quarter of an inch narrower at every size. **Working** scale in both books.',
    resolve: (c) => right(c.p('0'), c.d.workingScale / 6 + 0.25),
  },
  {
    id: '6',
    part: 'back',
    book: '5 from 0 is 1/6 working scale plus ¼in.; square up 1in. to 6; shape the back neck from 6 to 0.',
    reading:
      'The back neck point, 1in **up** from 5 and so above the top line — the only point in this draft that stands above it. The same 1in as MTOC. The plate draws the rise at 0.93in.',
    resolve: (c) => up(c.p('5'), 1),
  },
  {
    id: '7',
    part: 'back',
    book: '7 from 1 is the across back measure (if taken) plus ¼in.; if this measure has not been taken, as might be the case when an "odd" waistcoat is being cut, make the distance from 1 to 7 about 1/3 chest scale plus 2in.',
    reading:
      'The **width of back at the chest line**, and the one place this draft takes a measure MTOC does not. The measured form is implemented: across back plus ¼in. **The book\'s own alternative is the same number at the size it works** — 7¾ + ¼ and ⅓ × 18 + 2 are both 8in — and diverges at every other across back, which is the two-scales trap again on a different quantity. MTOC arrives here by ⅓ chest scale **plus 1¾in** through its 8 and 9, a quarter of an inch narrower.',
    resolve: (c) => right(c.p('1'), c.m.acrossBack + 0.25),
  },
  {
    id: '8',
    part: 'back',
    book: 'Square up from 7 to locate 8 and 9.',
    reading:
      'Squared up from 7 onto the **across-back line** through 4. MTOC\'s 10. It is not on any edge: the back shoulder point is stepped off from 9 above it, and the back scye is hollowed off the 7–8 line below it.',
    resolve: (c) => at(c.p('7').x, c.p('4').y),
  },
  {
    id: '9',
    part: 'back',
    book: 'Square up from 7 to locate 8 and 9; 9 from 8 is ¾in.; connect 9 to 6.',
    reading:
      '¾in **above** 8, still on the 7–8 vertical. 9 is not on an edge either — it is the far end of the line 9→6, which is the back shoulder\'s own straight line, and 10 is stepped back down it.',
    resolve: (c) => up(c.p('8'), 0.75),
  },
  {
    id: '10',
    part: 'back',
    book: '10 from 9 is ¾in.; draw the back shoulder seam from 6 to 10.',
    reading:
      'The **back shoulder point**, ¾in back along the 9→6 line. So the shoulder seam 6→10 is that line shortened, and is **straight by construction** — where MTOC hollows its 6→11 *"a little"* and has to measure the hollow off the plate. This is also why 10 sits inside the across-back width: the step along the slanted line puts it ⅔in in from the 7–8 line and about 1.1in above 8 (9, where the step starts, is the point ¾in above 8), where MTOC\'s 11 stands straight above its across-back point.',
    resolve: (c) => along(c.p('9'), c.p('6'), 0.75),
  },
  {
    id: '14',
    part: 'forepart',
    book: 'Mark 14 at 1/3 chest scale from 1.',
    reading:
      'Along the chest line. **Chest** scale, where 1 took the working scale — the first place in this draft the two part company, exactly as MTOC\'s 8 is. Same construction, same figure, a different number on the drawing. Nothing runs through 14; it is what 11 is stepped off from.',
    resolve: (c) => right(c.p('1'), c.d.chestScale / 3),
  },
  {
    id: '11',
    part: 'forepart',
    book: '11 from 14 is ¼ chest scale less ¼in.; square down from 11.',
    reading:
      'The **underarm**, on the chest line, and the top of the forepart\'s side seam. MTOC\'s 12 takes ¼ chest scale from the same place with nothing deducted, so this one is ¼in narrower. Unlike MTOC\'s 12 this point **is** on the pattern: the front scye ends here and the side seam sets off from here. The vertical squared down from it carries 13 and is the line 26 stands "just clear" of.',
    resolve: (c) => right(c.p('14'), c.d.chestScale / 4 - 0.25),
  },
  {
    id: 'P',
    part: 'back',
    book: 'P is ¾in. below 11.',
    reading:
      'The **back\'s underarm** — where the back scye ends and the back\'s side seam begins — squared down from 11. **This is the draft\'s one real departure from MTOC**, which brings both side seams to a single point 24. Here the two pieces meet the armhole at different heights on the paper: the forepart at 11, the back ¾in lower at P, and the two are sewn to each other. The plate settles it and the balance marks are what settle it — see the source README, "P is sewn to 11". The ¾in is given back at the hem, where the back\'s seam runs ¾in past 13 to M.',
    resolve: (c) => down(c.p('11'), BACK_UNDERARM_BELOW),
  },
  {
    id: '12',
    part: 'back',
    book: '12 from 2X is ¼ waist measure plus 1in.',
    reading:
      'The back\'s edge at the waist, stepped along the waist line from the centre back seam. **A quarter of the waist**, which is the back\'s own share — not the half-waist tape MTOC lays across both pieces at once. So this book fixes the back\'s waist width outright and then finds the surplus at the front, where MTOC finds the surplus in the middle and shares it out.',
    resolve: (c) => right(c.p('2X'), c.m.waist / 4 + 1),
  },
  {
    id: '13',
    part: 'back',
    book: 'Shape the back side-seam from P through 12 to 13 (the latter point is on the line down from 11).',
    reading:
      'The back\'s hem corner **on the bottom line and on the vertical squared down from 11** — the parenthesis gives the x and the fourth squared line gives the y, so nothing here is measured. MTOC\'s 26 needs a measured height for the same point.',
    resolve: (c) => at(c.p('11').x, c.p('3').y),
  },
  {
    id: 'M',
    part: 'back',
    book: 'Shape the back side-seam from P through 12 to 13 … and continue ¾in. to M.',
    reading:
      'The back\'s side seam carried ¾in past 13, along the 12→13 line continued — the end of the seam and the corner the back\'s bottom edge starts from. **It is the ¾in that P took off at the top, given back at the bottom**, which is what makes the two side seams the same length. The plate draws M at 10.40in from the back line where this construction puts it at 10.40.',
    resolve: (c) => along(c.p('12'), c.p('13'), dist(c.p('12'), c.p('13')) + SIDE_SEAM_BEYOND_13),
  },
  {
    id: 'H',
    part: 'back',
    book: 'Complete the bottom edges of forepart and back by connecting 31-26 and M to a point ½in. below 3X, as indicated.',
    reading:
      'The back\'s hem corner at the centre back seam. **The book names it only as "a point ½in. below 3X"**, so H is this draft\'s own label for it — the table needs an id to run a seam to, exactly as MTOC\'s BM is a mark from the notes given an id because two seams part there. The plate draws the corner at ½in below 3X to the pixel.',
    resolve: (c) => down(c.p('3X'), HEM_BELOW_3X),
  },

  // -- the forepart ----------------------------------------------------------
  {
    id: '15',
    part: 'forepart',
    book: '15 from 11 is 1½in.',
    reading:
      'The **front of scye**, along the chest line. MTOC\'s 13, and the same 1½in from the underarm. The scye passes through it.',
    resolve: (c) => right(c.p('11'), 1.5),
  },
  {
    id: '16',
    part: 'forepart',
    book: '16 from 15 is 1/6 working scale plus ½in.',
    reading:
      'Along the chest line; the front neck point 19 is squared up from it. MTOC\'s 14, and the identical ⅙ working scale plus ½in — note this book keeps the ½ here while taking only ¼ at the back neck (5), so its front and back neck widths differ where MTOC\'s match.',
    resolve: (c) => right(c.p('15'), c.d.workingScale / 6 + 0.5),
  },
  {
    id: '17',
    part: 'forepart',
    book: '17 from 1 is half chest measure plus 1¾in.',
    reading:
      'The **centre front**, on the chest line, and the line 27, 28, B and 31 are all squared down to. MTOC\'s 15 takes the chest scale plus 1½in — and glosses that the chest scale *is* half the chest — so this front is ¼in fuller at every size.',
    resolve: (c) => right(c.p('1'), c.m.chest / 2 + 1.75),
  },
  {
    id: '18',
    part: 'forepart',
    book: '18 from 17 is ¾in.',
    reading:
      'How far the **front edge** stands beyond the centre front: ¾in, the same figure MTOC states in words (*"continue for the front edge ¾″ beyond the centre line"*) rather than as a point. 29 and 30 are squared down from it and the edge runs through them.',
    resolve: (c) => right(c.p('17'), 0.75),
  },
  {
    id: '27',
    part: 'forepart',
    book: 'Square down from 17 and 18 to locate 27, 28, 29 and 30. (These four points will be referred to later).',
    reading:
      'The centre front on the **waist line**. It is the far end of the waist: the surplus is what stands between A and 27.',
    resolve: (c) => at(c.p('17').x, c.p('2').y),
  },
  {
    id: '28',
    part: 'forepart',
    book: 'Square down from 17 and 18 to locate 27, 28, 29 and 30.',
    reading: 'The centre front on the **bottom line**. Referred to later only as a station the front edge is placed against.',
    resolve: (c) => at(c.p('17').x, c.p('3').y),
  },
  {
    id: '29',
    part: 'forepart',
    book: 'Square down from 17 and 18 to locate 27, 28, 29 and 30.',
    reading: 'The front edge at the **waist line**, ¾in beyond the centre front. The front edge is shaped through it.',
    resolve: (c) => at(c.p('18').x, c.p('2').y),
  },
  {
    id: '30',
    part: 'forepart',
    book: 'Square down from 17 and 18 to locate 27, 28, 29 and 30.',
    reading: 'The front edge at the **bottom line**. The edge runs through it and then sweeps back to 31.',
    resolve: (c) => at(c.p('18').x, c.p('3').y),
  },
  {
    id: '19',
    part: 'forepart',
    book: 'Square up from 16 to 19, the same distance as from 1 to 0, less ¼in.',
    reading:
      'The **front neck point**, a quarter of an inch less than the depth of scye above the chest line — so it sits ¼in below the level of 0. MTOC\'s 16, the same construction and the same ¼in. The plate draws it 0.36in below the top line.',
    resolve: (c) => at(c.p('16').x, c.p('16').y + (dist(c.p('0'), c.p('1')) - 0.25)),
  },
  {
    id: '20',
    part: 'forepart',
    book: 'Draw a line from 8 to 19 and continue ¾in. to 20.',
    reading:
      'The top of the opening, ¾in past the neck point **along the 8→19 line**. This is MTOC\'s C — and this book settles a reading MTOC leaves open, twice over. First, the ¾in runs along the **shoulder guide line**, not along the drawn shoulder seam: MTOC says only *"continue the run of forepart shoulder ¾″ beyond 16"*. Second, it says what the ¾in is for — *"the dash line projection above 19-20"* is where the ¼in allowed at the back neck *"is turned in to the neck-piece"* — so 19→20 is the neck-piece\'s ground and is not sewn to the back. The sewn shoulder seam is 19→22.',
    resolve: (c) => along(c.p('8'), c.p('19'), dist(c.p('8'), c.p('19')) + SHOULDER_BEYOND_19),
  },
  {
    id: '21',
    part: 'forepart',
    book: 'on this line, 21 from 19 is ⅜in. less than from 6 to 10 on the back.',
    reading:
      'Back along the 8→19 line from the neck point, by the back shoulder seam\'s own length less ⅜in. MTOC\'s 17 does the same with ¼in. Taken as the **chord** 6→10, which here is exact rather than a choice: this book\'s back shoulder seam is a straight line (see 10), so its chord and its run are the same thing. The plate draws 19→21 at 3.59in against 4.25 here — the loosest agreement on the plate, and it is recorded in the source README rather than acted on.',
    resolve: (c) => along(c.p('19'), c.p('8'), dist(c.p('6'), c.p('10')) - FOREPART_SHOULDER_SHORT),
  },
  {
    id: '22',
    part: 'forepart',
    book: 'Shape the forepart shoulder seam from 20 to 22, ⅜in. below 21.',
    reading:
      'The **forepart shoulder point**, dropped ⅜in below 21 — MTOC drops its 18 by ½in below its 17. The drop is why the forepart shoulder run is not quite the 8→19 line: 19 lies 0.056in off the straight 20→22, which is a sixteenth and is drawn as straight here.',
    resolve: (c) => down(c.p('21'), SHOULDER_POINT_DROP),
  },
  {
    id: '23',
    part: 'forepart',
    book: '23 from 15 is 1/12 working scale.',
    reading:
      'Squared **up** from the front of scye. MTOC\'s 19, the same twelfth of the same scale, and Diagram 9 calls the pair of them *"the location basis for the run of the front scye"*. The plate puts it 1.50in above 15 against 1.5in computed — the closest agreement anywhere on this engraving.',
    resolve: (c) => up(c.p('15'), c.d.workingScale / 12),
  },
  {
    id: '24',
    part: 'forepart',
    book: '24 from 23 is 1in.; connect 24 to 22.',
    reading:
      'Toward the front from 23, level with it — the front scye passes through it, and 22→24 is the guide line the scye is hollowed ½in off. MTOC\'s 20 takes ¾in here rather than 1in. Drawn 1.02in from 23.',
    resolve: (c) => right(c.p('23'), 1),
  },

  // -- the waist -------------------------------------------------------------
  {
    id: 'A',
    part: 'forepart',
    book: 'Measure from 2X to A, half the waist plus 1¼in. The amount thus registered between A and 27 is regarded as the waist "surplus."',
    reading:
      'Where the waist tape, laid from the centre back seam across both pieces, comes to an end. MTOC\'s 23 does the same job with **half the waist plus 1½in** from an A that is itself ¾in further out — the identical grammar, and the reading that had to be corrected from ¼ to ½ in MTOC\'s sister trouser draft. What stands between A and 27 is the surplus, and it comes to half the chest-waist difference exactly (`FcWaistcoatDerived.surplus`).',
    resolve: (c) => right(c.p('2X'), c.m.waist / 2 + 1.25),
  },
  {
    id: '25',
    part: 'forepart',
    book: 'This is taken out in the following manner:—Two-thirds from 12 to 25; the remaining one-third at the front dart (to be described later).',
    reading:
      'The forepart\'s edge at the waist, two-thirds of the surplus in front of the back\'s edge at 12. The gap 12→25 is what disappears into the side seam when the two are sewn. MTOC reaches the same pair of points by putting B between them and stepping ¼in either side.',
    resolve: (c) => right(c.p('12'), c.d.surplus * SURPLUS_AT_SIDE_SEAM),
  },
  {
    id: '26',
    part: 'forepart',
    book: 'Shape the side-seam of forepart from 11 through 25 to 26, the last point being just clear of the line from 11.',
    reading:
      'The forepart\'s hem corner, on the bottom line and **just in front of** the vertical squared down from 11. "Just clear" is not given a figure and the plate cannot supply one — see `HEM_CLEAR_26` for why, and for the construction that nearly settles it.',
    resolve: (c) => right(c.p('13'), HEM_CLEAR_26),
  },
  {
    id: 'BMB',
    part: 'back',
    book: 'Place balance marks at side-seams, as shown by the arrows.',
    reading:
      'The back\'s balance mark, **2in below P**, squared down. The book gives no figure and the plate does — and this is the measurement that proves what the whole assembly hangs on. The two arrows are drawn at *different heights*, 0.65in apart, which looks like sloppiness until they are measured from their own seams\' tops: 2.02in below P and 2.10in below 11. Marks a tailor matches when sewing sit at equal distances along the two edges, so **P is sewn to 11** — the ¾in that separates them on the paper is the back\'s underarm sitting lower, not a mismatch. MTOC states the same 2in in words and uses it the same way, as the point down to which the seam is left unshaped.',
    resolve: (c) => down(c.p('P'), BALANCE_MARK_BELOW),
  },
  {
    id: 'BMF',
    part: 'forepart',
    book: 'Place balance marks at side-seams, as shown by the arrows.',
    reading:
      'The forepart\'s balance mark, 2in below 11 and squared down — the mark BMB is sewn to. Drawn 2.10in below 11 against 2in. Down to here both side seams run straight, which is what lets the armhole cross the join: 11 is under the arm, and nothing is taken out of a garment there.',
    resolve: (c) => down(c.p('11'), BALANCE_MARK_BELOW),
  },

  // -- the applied measures --------------------------------------------------
  {
    id: 'B',
    part: 'forepart',
    book: 'Now apply the opening measure, less the back neck (0-6) from 20 to B; place a mark at B.',
    reading:
      'A tape held at **20** — the top of the opening, not the neck point — swung until it crosses the centre line squared down from 17: the bottom of the opening. The back neck comes off because the opening is measured over the shoulder from the nape. **This is the one applied measure in the draft that does not land**: the plate draws B 0.47in higher, and the front edge says so a second time — its swing off B is fixed at both ends by directions, so the book\'s *"¼in. clear of 18"* is an output, and at this B nothing fairer than 0.43in can be drawn where the plate\'s B gives 0.257in. The same grammar applied to the LENGTH lands 31 to a twentieth of an inch, so the fault is in the opening measure or its deduction and not in the method. An opening of about 12in would fit. Recorded, the book implemented, and listed for the tailor.',
    resolve: (c) =>
      tapeMeetsLine(c.p('20'), c.m.opening - backNeck(c), c.p('17'), down(c.p('17'), 1), c.p('17')),
  },
  {
    id: '31',
    part: 'forepart',
    book: 'Apply the full length measure in the same way, adding ¾in., and establish point 31.',
    reading:
      'The **bottom of the front**: the same tape from 20, the length measure less the back neck plus ¾in, crossing the same centre line. Here it lands within an eighth of an inch — computed (19.75, 23.09), drawn (19.86, 22.97) — so **this book keeps the printed word**. MTOC prints the same sentence and its draft now **deducts** the ¾in to 1in, on the tailor\'s decision: added, its 31 computes 2in below where Diagram 10 and Diagram 9\'s average-waistcoat-length line both put it. Same house, same grammar, opposite signs, and each is read on its own book\'s evidence — `test/draft/fcWaistcoat.test.ts` pins the resulting 1¾in gap so neither can be flipped without the other being thought about. See both source READMEs and `docs/mistakes.md` §41.',
    resolve: (c) => {
      const drop = c.m.length - backNeck(c) + FRONT_LENGTH_ADD;
      const below = down(c.p('17'), 1);
      return tapeMeetsLine(c.p('20'), drop, c.p('17'), below, below);
    },
  },

  // -- the darts -------------------------------------------------------------
  {
    id: '32',
    part: 'forepart',
    book: 'A dart is taken out of the forepart; it is located by measuring about 4¼in. from 26 to 32 and connecting to 16.',
    reading:
      'The **lower point of the front dart**, along the **bottom line** from 26 — not along the bottom *edge*. The plate settles which: 32\'s dot is drawn at 19.27in below the top line against 19.21in for 26, 19.21 for 13 and 19.26 for 28, so it is on the squared line with them; the drawn hem at that abscissa has already sagged to 19.96in, three quarters of an inch below. So the dart closes **above** the edge, with a mark drawn from it down to the edge — which is exactly MTOC\'s fish and exactly the convention that made that one\'s lower tip hard to read (`docs/mistakes.md` §13). The plate draws 26→32 at 3.65in against "about 4¼in.", a disagreement of 0.6in; the text wins on a figure.',
    resolve: (c) => right(c.p('26'), DART_FOOT_FROM_26),
  },
  {
    id: '33',
    part: 'forepart',
    book: 'At 33, on the waist line, the remaining one-third of the waist "surplus" is suppressed.',
    reading:
      'Where the dart\'s own axis — the line from 32 to 16 — crosses the waist line, and where it is at its widest. The plate puts 33\'s dot at 14.51in from the back line and the crossing of the drawn 32→16 line at 14.51in, which is the construction confirming itself on the drawing.',
    resolve: (c) => onLineAtY(c.p('32'), c.p('16'), c.p('2').y),
  },
  {
    id: 'C',
    part: 'back',
    book: 'Some waistcoats at the present time have a dart taken out at the back, at C, which is 4½in. from 2X. About ½in. is suppressed here.',
    reading:
      'The **optional** back dart, on the waist line. Drawn dashed on the plate, and left out of the pattern here: it is offered as a fashion (*"some waistcoats at the present time"*), and — unlike MTOC, whose A is moved out by *"the same amount as taken out at the dart"* — this book\'s waist tape makes no allowance for it, so taking it makes the finished waist ½in tighter. The plate puts C 4.44in from the back line where 4½in from 2X gives 5.0in; 4½in from **2** would give 4.5in and fit. Recorded, and the text implemented.',
    resolve: (c) => right(c.p('2X'), BACK_DART_FROM_2X),
  },
];

export interface DraftedFcWaistcoat {
  readonly points: FcWaistcoatPoints;
  readonly m: FcWaistcoatMeasures;
  readonly d: FcWaistcoatDerived;
}

export function draftFcWaistcoat(m: FcWaistcoatMeasures): DraftedFcWaistcoat {
  const d = deriveFcWaistcoat(m);
  return { points: resolvePoints(FC_WAISTCOAT_POINTS, m, d, 'draftFcWaistcoat'), m, d };
}

/** The book's own worked example, p. 47. Kept as the regression fixture. */
export const FC_WAISTCOAT_EXAMPLE_MEASURES: FcWaistcoatMeasures = {
  naturalWaist: 16.5,
  opening: 12.5,
  length: 26,
  acrossBack: 7.75,
  chest: 36,
  waist: 33,
};

/**
 * The same checks MTOC's waistcoat gets, plus one this draft needs and that one does
 * not: an across back that is not a plausible fraction of the chest draws a back whose
 * shoulder point is outside its own scye.
 */
export function validateFcWaistcoat(m: FcWaistcoatMeasures): string[] {
  const problems = validateWaistcoat(m);
  if (problems.length > 0) return problems;
  if (m.acrossBack <= 0 || m.acrossBack >= m.chest / 2) {
    problems.push(
      `across back (${m.acrossBack}") must be between 0 and half the chest (${m.chest / 2}") — it is half the back's width`,
    );
  }
  return problems;
}

// -- the front dart ------------------------------------------------------------

/**
 * *"The top of the dart is seamed out to nothing at the welt seam."*
 *
 * Which welt: the **lower** one — *"The lower ones are 3¼in. up from the edge"*, against
 * 4½in more for the upper. A pocket's height is a height, so it is taken as **3¼in of
 * rise above 32**, on the dart's own axis, which is where the plate can check it: the
 * drawn lens closes **3.32in** above 32. So the dart's upper point is placed by a pocket,
 * which is a style feature the book says *"may be varied to taste"* — the only place in
 * this draft where a shape hangs off one, and worth putting to the tailor.
 *
 * MTOC's forepart fish reaches 4¼in above the waist, measured off its engraving because
 * its text places the dart nowhere at all. This one comes out ¾in above the waist (3¼in
 * above 32, which is 2½in below it), from a figure the book prints.
 */
export const FRONT_DART_TOP_ABOVE_32 = 3.25;

export interface FcFrontDart {
  /** Where it crosses the waist line, and where it is widest: 33. */
  readonly belly: Point;
  /** Unit vector up the dart's axis, from 32 toward 16. */
  readonly axis: Point;
  /** Unit vector across it, toward the front. */
  readonly across: Point;
  /** What it takes out at the waist: one third of the surplus. */
  readonly width: number;
}

/**
 * The front dart, which this book **does** place — where MTOC's text places its own
 * only by reference and leaves the whole construction to the engraving.
 *
 * Three statements and no measurement: the foot is 4¼in along the bottom **line** from 26
 * (not the sagged bottom edge — point 32's reading settles which off the plate),
 * the axis runs from there to 16, and the width at the waist is one third of the waist
 * surplus. The last of those is the one MTOC has to be told by the tailor
 * (*"standard ½″ if nothing else specified"*) — and on this book's own figures it comes
 * to ½in, which is that answer arrived at by arithmetic instead.
 */
export function fcFrontDart(points: FcWaistcoatPoints, d: FcWaistcoatDerived): FcFrontDart {
  const belly = points['33'];
  const toward = points['16'];
  const len = dist(belly, toward);
  const axis = { x: (toward.x - belly.x) / len, y: (toward.y - belly.y) / len };
  // Named by a landmark rather than a sign (`docs/mistakes.md` §11): 27 is the centre
  // front on the waist line, so it names the side of the axis the front lies on.
  const across = normalTo(belly, toward, belly, points['27']);
  return { belly, axis, across, width: d.surplus * (1 - SURPLUS_AT_SIDE_SEAM) };
}
