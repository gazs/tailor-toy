/**
 * The Standard Single-Breasted, No-Collar Waistcoat — MTOC Vol. I, Diagram 10,
 * pp. 78–81 — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as printed, `reading:` in plain English,
 * `resolve:` in code. Correct a `reading` and its `resolve` together, never one
 * alone. `npm run draft:table:waistcoat` prints them beside the coordinates they
 * produce, which is the form to check against the engraving.
 *
 * **It names no counterpart point** in another book, as the trouser drafts do —
 * First Course's waistcoat points at this one, not the other way about. What
 * replaces it is the source README, which records for every direction below *how it
 * was settled*: `docs/sources/mtoc/single-breasted-waistcoat/`.
 * Nearly every instruction here gives a distance and no direction, and the plate
 * is calibrated (1.9° of rotation, 5.7% of horizontal stretch, ⅜in of scatter) so
 * that those directions can be read off it.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here.
 *
 * The origin is the book's own point **0**, at the top of the back construction
 * line. The draft builds **downward** from the neck, so every y below the top line
 * is negative — the opposite of the trouser drafts, which build up from the bottom
 * line. x runs from the centre back toward the front, so x is positive throughout
 * and the back is at the left.
 *
 * The frame is kept as the book draws it, rather than flipped to resemble anything
 * else, so a printed coordinate can be checked against the engraving directly.
 *
 * Heights, for orientation:
 *
 *     0 . . . . . . the top line          y = 0
 *     7 . . . . . . the across-back line  ¼ of 0→1 below the top line
 *     1 . . . . . . the chest line        ½ working scale below the top line
 *     2 . . . . . . the waist line        the natural waist length below the top line
 *     4, 26 . . . . the bottom of the back
 *     31, 32  . . . the bottom of the front
 *
 * ---------------------------------------------------------------------------
 * WHICH SCALE
 * ---------------------------------------------------------------------------
 * Two scales, both off the chest, and **equal at the 36in chest the book works** —
 * see `waistcoatMeasures.ts`, which is where that trap is set out in full. Every
 * `reading` below says which scale its instruction names.
 */

import type { Point } from '../../geom/types';
import { deriveWaistcoat, type WaistcoatDerived, type WaistcoatMeasures } from '../waistcoatMeasures';
import { along, at, dist, down, halfway, left, normalTo, right, tapeMeetsLine, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type WaistcoatPointId =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20'
  | '21' | '22' | '23' | '24' | '25' | '26' | '27' | '28' | '29' | '30'
  | '31' | '32'
  | 'A' | 'B' | 'C' | 'M' | 'W' | 'BM';

export type DraftCtx = GenericDraftCtx<WaistcoatPointId, WaistcoatMeasures, WaistcoatDerived>;
export type PointDef = GenericPointDef<WaistcoatPointId, WaistcoatMeasures, WaistcoatDerived>;
export type WaistcoatPoints = GenericDraftPoints<WaistcoatPointId>;

// -- figures the book states -------------------------------------------------

/**
 * What the back dart takes out: *"If a dart is adopted, ¾″ is taken out at the
 * suppression points marked on the waist line."*
 *
 * It is referenced twice, and the second reference is what makes it structural
 * rather than decorative: A is *"the same amount as taken out at the dart"* beyond
 * 3, and the whole waist application then hangs off A. So dropping the dart moves
 * every point from A rightward — this is not a feature that can be turned off
 * without re-reading the waist.
 */
const BACK_DART = 0.75;

/**
 * *"the front scye … has ½″ hollow at 21"* — off the 18–20 guide line.
 *
 * Exported because it is the seam builder that has to apply it. A hollow that is
 * computed and then never applied to a curve has been misread
 * (`docs/mistakes.md` §7), so it lives here with the point it belongs to and is
 * consumed there.
 */
export const FRONT_SCYE_HOLLOW = 0.5;

/**
 * How far the back scye is hollowed at W: **⅝in**, where the book says *"hollowing about
 * ¾″ at W"*.
 *
 * A departure from a stated figure, authorised by the tailor and supported by the plate,
 * so it is worth setting out why all three agree.
 *
 * **The tailor**, looking at the armhole: *"the armsyce back looks a little too curved as
 * it reaches 11. I would make the 1½ around the shoulder seam on each side almost dead
 * straight. Maybe make the hollow at W a little smaller."* The hollow is what sets the
 * back scye's direction at 11 — the run is flat there and hollowest in line with W — so
 * shrinking it is exactly the lever that straightens the top of the armhole. ¾in leaves
 * the run bowing 0.018in off straight over its first 1½in and 0.108in over its first 3in;
 * ⅝in gives 0.015in and 0.090in.
 *
 * **The plate** measures the drawn hollow at **0.65in**, which is closer to ⅝ than to ¾.
 * ⅜in is what this engraving is worth, so it agrees with either; it is read as the drawing
 * being right and the text rounded.
 *
 * **The book hedges.** *"About ¾″"*, not ¾″. It is one of three figures on this whole
 * draft that carries an "about", and the others are treated as approximations too.
 *
 * It also settles the front scye. The forepart's tangent at 18 follows from the back's at
 * 11 through the shoulder join. At ¾in that tangent is 5° too steep for the ½in hollow the
 * book puts at 21: the run has to bend the wrong way to reach it, and a reverse of a 15in
 * radius sits in the front scye a quarter inch below the shoulder point. At ⅝in there is
 * no reverse. The over-constraint in the source README is this figure being a sixteenth
 * too big.
 *
 * ---------------------------------------------------------------------------
 * PENDING: THE TAILOR HAS AGREED 9⁄16, NOT YET COMMITTED
 * ---------------------------------------------------------------------------
 * A second plate measurement — row-relative, the scye ink against the 9–10 line's own
 * ink in the same pixel row, which mostly cancels the calibration error the 0.65in
 * figure above is exposed to — reads the hollow at **≈0.50in**, and the whole engraved
 * run below W shallower than this draft (see the shaper README). Working over the plate
 * in the viewer, the tailor settled 11–W at a **9⁄16in hollow with a −94° tangent at
 * it** — between the two measurements, and dropping the hollow-as-extremum reading —
 * but the lower run's figures are not settled, so this constant stays at ⅝. The two
 * measurements disagree (0.65 against 0.50) and were taken by different methods; the
 * row-relative one is the better-founded. Change this constant only together with the
 * back scye construction in `waistcoatSeams.ts` — the ROADMAP carries the state.
 */
export const BACK_SCYE_HOLLOW = 0.625;

/** *"is dropped ½″ below 12, thus meeting the back"* — where the two scyes meet, at 24. */
const SCYE_DROP_BELOW_CHEST = 0.5;

/** *"28, which is ⅜″ above 26"* — the forepart's hem corner stands above the back's. */
const HEM_STEP = 0.375;

/**
 * *"balance marks at the side-seams … about 2″ below point 24"* (p. 81).
 *
 * A note about marking the pattern, and it turned out to be a **statement about the
 * shape of two seams**. The engraving draws the back's side seam and the forepart's as
 * one line from 24 down to the arrows, and forking only below them — so down to here
 * the two edges are the same line, squared down from 24, and the waist suppression
 * opens beneath.
 *
 * That is what lets the scye cross the side seam smoothly, and nothing else does. Two
 * seams that leave 24 in *different* directions turn one piece against the other when
 * they are sewn, and turn the armhole with it. See `waistcoatSeams.ts#backSideSeam`.
 *
 * "About", so it is an approximation the book states as one; 2in exactly is the reading.
 */
const BALANCE_MARK_BELOW_24 = 2;

/** *"Continue the run of forepart shoulder ¾″ beyond 16 to C"*. */
const SHOULDER_BEYOND_16 = 0.75;

/** *"apply from 16 to 30, adding ½″"* — the opening. */
const OPENING_ADD = 0.5;

/** *"32 from 31 is … ¾″ on a slanting line"*. */
const HEM_POINT_FROM_31 = 0.75;

// -- figures that are a choice, and say so -----------------------------------

/**
 * *"apply the length measure from 16 to 31 … adding ¾″ to 1″."*
 *
 * A stated **range**, so a figure has to be picked and recorded as picked
 * (new-garment-draft skill, step 12). The midpoint.
 *
 * ---------------------------------------------------------------------------
 * IT IS **DEDUCTED**, WHERE THE BOOK PRINTS "ADDING" — THE TAILOR'S DECISION
 * ---------------------------------------------------------------------------
 * The second place in this draft where a printed word does not govern, and the only one
 * where the word is not hedged. `BACK_SCYE_HOLLOW` moves a figure the book itself calls
 * *"about"*; this reverses a plain verb, so the case is set out at length.
 *
 * **What the sentence as printed does.** 26 − 3.640 back neck + ⅞ is a tape of 23.235in
 * swung from 16, which puts 31 at **23.14in** below the top line. Diagram 10 draws it at
 * about **21.1in**. Two inches, on a plate whose worst scatter is ⅜in, and every point
 * around it lands.
 *
 * **What deducting does.** 26 − 3.640 − ⅞ is 21.485in, and 31 lands at **21.36in**. The
 * range's other ends give 21.49 (¾) and 21.23 (1); all three are inside what this
 * engraving is worth, so the midpoint stays the midpoint — the plate is not fine enough
 * to choose between them and the recorded rule is not overturned by a figure it cannot
 * resolve.
 *
 * **The second witness is in the book, not on the plate.** Diagram 9's `11–11` is *"the
 * position of the average waistcoat length"*, and its text names the garment: *"The points
 * of the forepart would fall on this line, in the case of a standard single-breasted,
 * no-collar waistcoat."* Measured off `diagram-9.png` by its own horizontals it sits
 * **20.6–21.1in** below 0, while the line above it — 6, *"the average length of the
 * waistcoat back"* — sits at 18.4–18.8in where this draft puts its own 4 at 18.50in. One
 * page, one scale, the back landing and the front two inches out.
 *
 * **What it costs.** The sentence
 * *before* this one applies the opening the same way and says *"adding ½″"*, and that one
 * lands: 12 − 3.640 + ½ = 8.860 against 8.81in drawn. So the book adds on one measure and,
 * on this reading, deducts on the next, in consecutive sentences. That is a real cost and
 * it is not explained away here. What is on the other side of it: nothing else within
 * reach lands. The deduction would have to be **5.64in** where the back neck is 3.640
 * (chord) or 3.68 (curve); swinging from C rather than 16 — the whole ¾in of shoulder, and
 * the way the sister book words it — is worth 0.15in; and for the tape to reach 21.1in as
 * printed the vertical it crosses would have to stand at **x = 25.75in** where the centre
 * front is 19.5.
 *
 * **The sister book is not evidence either way.** *A First Course* pp. 47–49 prints the
 * same sentence, applies it the same way with the same 26in measure, and lands on its own
 * engraving — which makes the arithmetic stable, not the verb right. It has no second look
 * at this page in it. See `docs/mistakes.md` §41.
 */
const FRONT_LENGTH_ADD = 0.875;

/**
 * How far 4 springs out past the centre-back seam continued — **widening the back**.
 *
 * *"4 from 3 is about 2″ and is 'sprung' out a little, as shown."* The spring is over
 * the **seat**: below the waist the body gets wider again, so the seam swings back toward
 * the centre back line and gives the piece more cloth.
 *
 * **Which way is −x**, and the sign is the whole content: the centre back is at `x = 0`
 * with the piece to its right, so the seam swings *toward* it and away from the piece.
 * Three things say so —
 * the tailor, *"it is almost completely flat between 0-7-1, then curves in at the waist,
 * then flairs out to the seat"*; the engraving, which draws the seam 0.13in on the wider
 * side of the straight 1→3 line an inch below the waist; and the body, wider at the seat
 * than at the waist. `docs/mistakes.md` §11.
 *
 * ¼in, confirmed by the tailor against the engraving's own figure.
 */
const BACK_HEM_FLARE = 0.25;

/**
 * How far 26 springs past the 24–B line, and 28 past 26.
 *
 * *"The last point is 'sprung' out just over the line from B"* and *"is 'sprung'
 * out a little, as shown"* — twice told to spring and twice not given a figure.
 * "Just over" is the smaller of the two. Both measured off the plate: 26 sits
 * 0.10in past the B line, 28 a further 0.24in.
 */
const HEM_SPRING_26 = 0.1;
const HEM_SPRING_28 = 0.24;

/**
 * Where 21 falls along the 18–20 guide line.
 *
 * The book names 21 only as the place the front scye is hollowed ½in, and never
 * says where along the line it is. The engraving puts it at **0.52** of the way
 * from 18 to 20, so: halfway, which is what a cutter would do with a scye and what
 * the plate draws to within the width of a dot.
 */
const HOLLOW_21_ALONG = 0.5;

/**
 * The front hem's slant, in degrees below horizontal, running back from 31.
 *
 * *"32 from 31 is … ¾″ on a slanting line"* gives the distance and calls the line
 * slanting, and never gives its angle. Measured off the plate: 32 sits 0.51in back
 * of 31 and 0.21in below it, which is 22.4°.
 */
const FRONT_HEM_SLANT_DEG = 22.4;

/**
 * The back neck, 0→6, as the **chord**.
 *
 * Deducted from both the opening and the length measures — *"Deduct the back neck
 * amount (0 to 6) from the opening measure"* — so it is wanted before any curve
 * has been drawn, which is why the chord and not the run. The cost of that is
 * 1/16in and it is measured, not assumed: the drawn neck curve traces **3.54in**
 * against a **3.48in** chord, sagging ¼in in the middle.
 *
 * The chord is not where the length application's missing 2in goes (see
 * `FRONT_LENGTH_ADD` and the source README): the curve and the chord differ by a
 * sixteenth.
 */
function backNeck(c: DraftCtx): number {
  return dist(c.p('0'), c.p('6'));
}

// -- the draft ---------------------------------------------------------------

export const WAISTCOAT_POINTS: readonly PointDef[] = [
  // -- the back --------------------------------------------------------------
  {
    id: '0',
    part: 'back',
    book: 'Square from 0.',
    reading:
      'The origin, at the **top** of the back construction line. Diagram 9 (p. 74) defines it for the whole chapter: *"O is the starting-point, with the back construction line running straight down from it and the first horizontal line squared from it."* So the draft builds downward, and every y below is negative.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'back',
    book: '1 from 0 is ½ working scale.',
    reading:
      'The **chest line**, and the depth of scye. Straight down the back construction line. Note **working** scale, not chest scale — at the book\'s 36in chest the two are both 18in and this reads 9in either way, which is exactly why the printed example cannot check it. The theory half of the book can: Ch IV (p. 27) gives depth of scye as ⅙ chest + 3in, which is ½ working scale identically and ½ chest scale only at 36in.',
    resolve: (c) => down(c.p('0'), c.d.workingScale / 2),
  },
  {
    id: '2',
    part: 'back',
    book: '2 from 0 is the natural waist length.',
    reading: 'The **waist line**, straight down the back construction line. A measured length, not a proportion.',
    resolve: (c) => down(c.p('0'), c.m.naturalWaist),
  },
  {
    id: '3',
    part: 'back',
    book: '3 from 2 is ½″.',
    reading:
      'Out from the back line, along the waist line — so the centre-back seam slants away from the vertical below the chest line. Direction from the plate, which draws 2 and 3 0.53in apart with 3 to the front.',
    resolve: (c) => right(c.p('2'), 0.5),
  },
  {
    id: '4',
    part: 'back',
    book: '4 from 3 is about 2″ and is "sprung" out a little, as shown.',
    reading:
      'The bottom of the back at the centre-back seam: 2in on **down the 1→3 seam continued**, then sprung ¼in **toward the centre back**, which makes the piece wider over the seat. The engraving, the tailor and the body all say so — see `BACK_HEM_FLARE`. This is the point that turns the seam from *narrowing* to *widening*, so it is what makes the centre back an S rather than a taper.',
    resolve: (c) => {
      const onSeam = along(c.p('1'), c.p('3'), dist(c.p('1'), c.p('3')) + 2);
      // Toward x = 0, the centre back: the piece gets WIDER here, over the seat.
      return left(onSeam, BACK_HEM_FLARE);
    },
  },
  {
    id: '5',
    part: 'back',
    book: '5 from 0 is ⅙ working scale plus ½″; 6 from 5 is 1″.',
    reading:
      'The back neck width, out along the top line squared from 0. **Working** scale. The ⅙ was checked against the plate with every other scale fraction on the page: 3.43in drawn against 3.5in stated.',
    resolve: (c) => right(c.p('0'), c.d.workingScale / 6 + 0.5),
  },
  {
    id: '6',
    part: 'back',
    book: '5 from 0 is ⅙ working scale plus ½″; 6 from 5 is 1″.',
    reading:
      'The back neck point, 1in **up** from 5 — above the top line, and the only point in the draft meaningfully above it (C computes a hundredth of an inch above, which is arithmetic noise, not a rise). The plate measures the rise at 0.91in.',
    resolve: (c) => up(c.p('5'), 1),
  },
  {
    id: '7',
    part: 'back',
    book: '7 from 0 is one-fourth of the distance from 0 to 1.',
    reading:
      'The **across-back line**, down the back construction line. A quarter of the depth of scye — so it is a fraction of a fraction of the working scale, and moves with it.',
    resolve: (c) => down(c.p('0'), dist(c.p('0'), c.p('1')) / 4),
  },
  {
    id: '8',
    part: 'back',
    book: '8 from 1 is ⅓ of chest scale.',
    reading:
      'Along the chest line toward the front. **Chest** scale here, where 1 took the working scale — the first place in the draft the two part company. Drawn 6.04in against 6in stated.',
    resolve: (c) => right(c.p('1'), c.d.chestScale / 3),
  },
  {
    id: '9',
    part: 'back',
    book: '9 from 8 is 1¾″; square up to 10.',
    reading:
      'Further along the chest line. 9 fixes the width of the back: with 8 it puts the across-back at ⅓ chest scale + 1¾in from the centre back, 7¾in on the book\'s figures.',
    resolve: (c) => right(c.p('8'), 1.75),
  },
  {
    id: '10',
    part: 'back',
    book: '9 from 8 is 1¾″; square up to 10.',
    reading: 'Squared up from 9 onto the across-back line through 7. The end of the across-back.',
    resolve: (c) => at(c.p('9').x, c.p('7').y),
  },
  {
    id: '11',
    part: 'back',
    book: '11 from 10 is ¾″; draw the back shoulder-seam from 11 to 6, hollowing a little, as indicated. A useful guide for this is provided by striking a line from 11 to a point half-way between 5 and 6.',
    reading:
      'The back shoulder point, ¾in **up** from 10 — above the across-back line. The second sentence is the book\'s own construction for the hollow, and it is what the drawn seam turns out to be: the seam leaves 11 along the line 11→halfway(5, 6), and the hollow measured off the plate puts it there to within 0.03° at every chest from 32 to 48. See `waistcoatSeams.ts#BACK_SHOULDER_HOLLOW`.',
    resolve: (c) => up(c.p('10'), 0.75),
  },
  {
    id: '12',
    part: 'forepart',
    book: '12 from 8 is ¼ chest scale; 13 from 12 is 1½″.',
    reading:
      'The **underarm**, along the chest line. **Chest** scale. Drawn 4.46in from 8 against 4.5in stated. It is not a point on any edge: the draft uses it twice, both times to place the bottom of the armhole — 24 is ½in behind it, and the front scye is *"dropped ½″ below 12, thus meeting the back"*. **Not the front of scye**, which is 13; see the note on Diagram 9\'s numbering in the source README.',
    resolve: (c) => right(c.p('8'), c.d.chestScale / 4),
  },
  {
    id: '13',
    part: 'forepart',
    book: '12 from 8 is ¼ chest scale; 13 from 12 is 1½″.',
    reading:
      'The **front of scye**, along the chest line. The text says the run *"passes through 20 and 13"*; the front is two clothoids blended at 20 and passes about **⅛in inside 13** — the tailor chose that shape over the engraving and the shaper, so 13 places the run rather than sitting on it. This is the point Diagram 9 numbers 12 (*"12 marks the front of scye"*, *"D–D is the across-chest measure, from the front of scye at 12 to the centre line"*); Diagram 10 inserts its own 12 ahead of it, so the two numberings differ by one from here on.',
    resolve: (c) => right(c.p('12'), 1.5),
  },
  {
    id: '14',
    part: 'forepart',
    book: '14 from 13 is ⅙ working scale plus ½″.',
    reading:
      'Along the chest line. Back to the **working** scale, and the same ⅙ + ½in as 5 — the neck width at the front matching the neck width at the back is the system being economical rather than a coincidence. Drawn 3.57in against 3.5in. This is Diagram 9\'s 13, *"the squaring position for establishing the front neck point"* — and 16 is duly squared up from it.',
    resolve: (c) => right(c.p('13'), c.d.workingScale / 6 + 0.5),
  },
  {
    id: '15',
    part: 'forepart',
    book: '15 from 1 is the full chest scale (or ½ chest measure) plus 1½″.',
    reading:
      'The **centre front**, on the chest line. The book glosses its own scale here — "the full chest scale (or ½ chest measure)" — which is the one place it says outright that the chest scale is half the chest.',
    resolve: (c) => right(c.p('1'), c.d.chestScale + 1.5),
  },
  {
    id: '16',
    part: 'forepart',
    book: 'Square up from 14 to 16—¼″ less than from 1 to 0.',
    reading:
      'The **front neck point**, squared up from 14 to a quarter inch less than the depth of scye — so it sits ¼in below the level of 0. The plate draws the 14→16 line leaning +0.036 dx/dy, which is the plate\'s own 1.9° of rotation and nothing else.',
    resolve: (c) => at(c.p('14').x, c.p('14').y + (dist(c.p('0'), c.p('1')) - 0.25)),
  },
  {
    id: '17',
    part: 'forepart',
    book: 'Connect 16 to 10. 17 from 16 is ¼″ less than from 6 to 11 on the back.',
    reading:
      'Along the **16–10 line**, which is the guide for the slope of the front shoulder (Diagram 9: *"From 15 a line is struck to the front neck point, to be used as a guide for the slope of front shoulder"* — **that 15 is Diagram 9\'s**, the shoulder-height point, which is this draft\'s 10; it is not this draft\'s 15, the centre front). Its length is the back shoulder\'s, less ¼in — taken as the **chord** 6→11, a recorded choice: the back shoulder is hollowed 0.175in, so its drawn run measures about 1/64in more, and "from 6 to 11" is read as the straight span rather than the traced seam (the back-neck record weighs the same chord-vs-curve question and comes down the other way, on the plate\'s evidence). Drawn within 0.2in of this.',
    resolve: (c) => along(c.p('16'), c.p('10'), dist(c.p('6'), c.p('11')) - 0.25),
  },
  {
    id: '18',
    part: 'forepart',
    book: '18 is ½″ below 17; shape front shoulder-seam, as shown.',
    reading:
      'The **forepart shoulder point**, dropped ½in below 17. Diagram 9 explains the drop for the whole chapter: *"the forepart shoulder point of coats and waistcoats being dropped slightly, as indicated."*',
    resolve: (c) => down(c.p('17'), 0.5),
  },
  {
    id: 'C',
    part: 'forepart',
    book: 'Continue the run of forepart shoulder ¾″ beyond 16 to C.',
    reading:
      'The shoulder run carried ¾in past the neck point, along the 18→16 line extended. **Tailor-confirmed to take this at face value**, and the outline does run to C. But C is *beyond* the shoulder **seam**, not on it, and the instruction says so in a word: you continue a run *beyond* where it had got to, so the shoulder run\'s own end is 16. That is also where the book measures the forepart shoulder from, placing 17 and then 18 off 16. So 18→16 is sewn to the back and 16→C is the top of the opening, where the neck-pieces are attached. Measured to C, the two shoulders look ⅝in different; the sewn stretches differ by 0.117in, the back longer.',
    resolve: (c) => along(c.p('18'), c.p('16'), dist(c.p('18'), c.p('16')) + SHOULDER_BEYOND_16),
  },
  {
    id: '19',
    part: 'forepart',
    book: '19 from 13 is ¹⁄₁₂ working scale; 20 from 19 is ¾″.',
    reading:
      'Squared **up** from 13. **Working** scale, and the only twelfth in the draft. Direction from the plate, which draws 19 above 13 at 1.56in against 1.5in stated. This is the unnumbered "location basis for the run of the front scye" that Diagram 9 promises would be explained in the drafts — which it draws above *its* 12, i.e. above this draft\'s 13, exactly where this squares up from.',
    resolve: (c) => up(c.p('13'), c.d.workingScale / 12),
  },
  {
    id: '20',
    part: 'forepart',
    book: '19 from 13 is ¹⁄₁₂ working scale; 20 from 19 is ¾″.',
    reading:
      'Toward the front from 19, level with it — the front scye passes through 20. Direction from the plate: 20 lands within 0.12in of this, which is the tightest agreement in the scye.',
    resolve: (c) => right(c.p('19'), 0.75),
  },
  {
    id: 'W',
    part: 'back',
    book: 'W from 10 is 2½″; shape the back scye from 11 down to a position ½″ below the chest line, as indicated, hollowing about ¾″ at W.',
    reading:
      'Straight **down** from 10, on the 9–10 vertical. Drawn 2.47in below 10. W is a shaping point and nothing else — the back scye is hollowed `BACK_SCYE_HOLLOW` there (⅝in, departing from the stated ¾: the constant sets out the case, and the tailor asked for the smaller hollow) — so it is one of those points that does nothing unless a curve uses it (`docs/mistakes.md` §7).',
    resolve: (c) => down(c.p('10'), 2.5),
  },
  {
    id: '24',
    part: 'forepart',
    book: 'this point is squared down from 24, which is ½″ to the side of 12. […] is dropped ½″ below 12, thus meeting the back.',
    reading:
      'The **bottom of the scye**, where the back\'s and the forepart\'s meet and the side seam hangs from. ½in **toward the back** of 12 and ½in below the chest line. Both directions from the plate, and the horizontal one lands within **1 px** of `12 − ½in` — the closest agreement anywhere on the engraving.',
    resolve: (c) => at(c.p('12').x - 0.5, c.p('12').y - SCYE_DROP_BELOW_CHEST),
  },
  {
    id: 'BM',
    part: 'forepart',
    book: 'It is a good plan to insert balance marks at the side-seams, as shown by the arrows (about 2″ below point 24), as a guide to the tailor.',
    reading:
      'The **balance mark**, squared down from 24 — and it belongs to **both** pieces, because down to here the two side seams are the same line. The engraving draws them so: one line from 24 to the arrows, forking below them into the runs to 25 and 27 with the dashed 24–B square-down between. That is why a mark from the notes on p. 81 is in the point table at all — it is where the seams part, and the scye can only cross the side seam smoothly if they leave 24 together.',
    resolve: (c) => down(c.p('24'), BALANCE_MARK_BELOW_24),
  },
  {
    id: '21',
    part: 'forepart',
    book: 'Connect 18 and 20, using this as a guide line for shaping the front scye; this has ½″ hollow at 21, […]',
    reading:
      'A point **on the 18–20 guide line**, where the front scye is hollowed ½in away from it (into the forepart, away from 24). The book never says where along the line 21 falls; the plate puts it at 0.52 of the way, so halfway. Note 21 is on the *guide*, not on the scye — the scye passes ½in from it.',
    resolve: (c) => along(c.p('18'), c.p('20'), dist(c.p('18'), c.p('20')) * HOLLOW_21_ALONG),
  },
  {
    id: '22',
    part: 'forepart',
    book: 'Square down from 15 to 22.',
    reading: 'The centre front on the waist line. The 15–22–31 vertical is what the book calls "the centre line".',
    resolve: (c) => at(c.p('15').x, c.p('2').y),
  },
  {
    id: 'M',
    part: 'back',
    book: 'M from 8 is half the distance from 8 to 1, less 1″. Square down from M to the waist line, thus locating the dart.',
    reading:
      'Back **toward 1** from 8 — so M sits between the centre back and 8, and the back dart hangs from it. Predicted x of 4in on the book\'s figures, and the plate draws M\'s dot at exactly that.',
    resolve: (c) => left(c.p('8'), dist(c.p('8'), c.p('1')) / 2 - 1),
  },
  {
    id: 'A',
    part: 'back',
    book: 'A from 3 is the same amount as taken out at the dart.',
    reading:
      'Further out along the waist line from 3, by the dart\'s ¾in. A is where the waist tape is held, and taking the dart out of the draft first is what makes the tape measure the *finished* back. Drawn 0.82in from 3.',
    resolve: (c) => right(c.p('3'), BACK_DART),
  },
  {
    id: '23',
    part: 'forepart',
    book: '23 from A is ½ waist measure plus 1½″.',
    reading:
      'Along the waist line from A, across **both** pieces at once — this is one tape laid from the back to the front, not a per-piece share. The ½ is confirmed three ways over: the glyph in the photograph, the same glyph read off the finer scan (sources/mtoc-vol1-338pp.pdf, PDF 93), and the plate, which draws A→23 at **17.54in** against 17.5in computed. Under ¼ waist it would land 8¾in short of where it is drawn.',
    resolve: (c) => right(c.p('A'), c.m.waist / 2 + 1.5),
  },
  {
    id: 'B',
    part: 'back',
    book: 'The distance from 22 to 23 is the amount to be taken out at the side-seams, at B; this point is squared down from 24',
    reading:
      'On the waist line, squared down from 24. B is not on either finished piece — it is the position the side seam is taken out around, with 25 and 27 either side of it.',
    resolve: (c) => at(c.p('24').x, c.p('2').y),
  },
  {
    id: '25',
    part: 'back',
    book: '25 from B is ¼″; shape the back side-seam from 24 through 25 to 26.',
    reading:
      'Toward the **back** from B, on the waist line — the back\'s edge at the waist. Direction from the plate: the three dots at the side seam measure 9.58 / 10.08 / 10.52in for 25 / B / 27 against 9.75 / 10.00 / 10.50 predicted.',
    resolve: (c) => left(c.p('B'), 0.25),
  },
  {
    id: '27',
    part: 'forepart',
    book: '27 from 25 is the same as 22 to 23',
    reading:
      'Toward the **front** from 25 by the side-seam suppression, ¾in on the book\'s figures — the forepart\'s edge at the waist. The gap 25→27 is what disappears into the side seam when the two are sewn.',
    resolve: (c) => right(c.p('25'), dist(c.p('22'), c.p('23'))),
  },
  {
    id: '26',
    part: 'back',
    book: 'The last point is "sprung" out just over the line from B and is about 2¾″ below 25.',
    reading:
      'The back\'s hem corner at the side seam: 2¾in below 25, and just past the 24–B vertical. "Just over the line" is the smaller of the draft\'s two springs — 0.10in on the plate.',
    resolve: (c) => at(c.p('B').x + HEM_SPRING_26, c.p('25').y - 2.75),
  },
  {
    id: '28',
    part: 'forepart',
    book: 'shape the forepart side-seam from 24 through 27 to 28, which is ⅜″ above 26 and is "sprung" out a little, as shown.',
    reading:
      'The forepart\'s hem corner, ⅜in **above** 26 and a little further out. So the back hangs ⅜in lower here, and the tailor confirms that is intended: *"the back IS longer. the pieces are only joined until the balance mark above"* — the seam is sewn from 24 down to the slit about 1½in up from the hem, and the step is below it.',
    resolve: (c) => at(c.p('26').x + HEM_SPRING_28, c.p('26').y + HEM_STEP),
  },
  {
    id: '29',
    part: 'forepart',
    book: '29 from 16 is ⅙ working scale; draw a curved line from 29 to 15.',
    reading:
      'Toward the front from 16, level with it. 29–15 is the **centre-front line**, the guide for a waistcoat buttoning high at the neck. **Transcribed as ⅛ and it is ⅙** — the plate draws 2.94in where ⅛ working scale would be 2.25in, which is 0.69in out against the ⅜in the plate is good for, while every other scale fraction on the page lands inside 0.07in.',
    resolve: (c) => right(c.p('16'), c.d.workingScale / 6),
  },
  {
    id: '30',
    part: 'forepart',
    book: 'Deduct the back neck amount (0 to 6) from the opening measure and apply from 16 to 30, adding ½″.',
    reading:
      'A tape held at 16, swung until it crosses the **centre-front line** 29–15: the bottom of the opening. The back neck comes off because the opening is measured over the shoulder from the nape. The crossing is taken against the **straight** 29–15 line — a recorded choice: the book draws that guide as a curve (`CENTRE_FRONT_BOW`, 0.42in at its fullest), but 30 lands close to 15, where curve and chord have converged, so the difference is small at the book\'s measures. Drawn at 8.81in against 8.86in computed — the best-fitting of the three applied measures.',
    resolve: (c) =>
      tapeMeetsLine(c.p('16'), c.m.opening - backNeck(c) + OPENING_ADD, c.p('29'), c.p('15'), c.p('15')),
  },
  {
    id: '31',
    part: 'forepart',
    book: 'Again deducting the back neck amount, apply the length measure from 16 to 31 (squared down from 22), adding ¾″ to 1″.',
    reading:
      'A tape held at 16, swung until it crosses the **centre line squared down from 22**: the bottom of the front. The ¾in to 1in is **DEDUCTED, where the book prints "adding"** — the draft\'s one reversal of a plain printed word, decided by the tailor, and `FRONT_LENGTH_ADD` sets out the whole case. As printed the tape computes 23.24in and puts 31 at 23.14in below the top line, where the plate draws about 21.1in and Diagram 9\'s average-waistcoat-length line 11–11 falls at 20.6–21.1in; deducted it lands at 21.36in, on both. First Course prints the same sentence and applies it to the same 26in measure, so it is not a second opinion about this page.',
    resolve: (c) => {
      // DEDUCTED, where the book prints "adding" — the tailor's decision; see the
      // constant, which sets out what says so and what it costs.
      const drop = c.m.length - backNeck(c) - FRONT_LENGTH_ADD;
      const below = down(c.p('22'), 1);
      return tapeMeetsLine(c.p('16'), drop, c.p('22'), below, below);
    },
  },
  {
    id: '32',
    part: 'forepart',
    book: '32 from 31 is decided according to the style required. In this case it is ¾″ on a slanting line',
    reading:
      'The finished bottom of the front, ¾in back and down from 31 — the corner cut away *"for a waistcoat which will be worn with the bottom button unfastened"*. The book calls the line slanting and never gives its angle; the plate measures 22.4° below horizontal.',
    resolve: (c) => {
      const rad = (FRONT_HEM_SLANT_DEG * Math.PI) / 180;
      const p = c.p('31');
      return at(p.x - HEM_POINT_FROM_31 * Math.cos(rad), p.y - HEM_POINT_FROM_31 * Math.sin(rad));
    },
  },
];

export interface DraftedWaistcoat {
  readonly points: WaistcoatPoints;
  readonly m: WaistcoatMeasures;
  readonly d: WaistcoatDerived;
}

export function draftWaistcoat(m: WaistcoatMeasures): DraftedWaistcoat {
  const d = deriveWaistcoat(m);
  return { points: resolvePoints(WAISTCOAT_POINTS, m, d, 'draftWaistcoat'), m, d };
}

/**
 * The front dart, which the drafting text never places.
 *
 * Section A describes putting one in and says only *"position indicated on the
 * main draft"* — so the book leaves its placement to the engraving. The tailor
 * gives the construction:
 *
 * > *"there is also a dart on the main illustration, only difference is it is a
 * > fish. it is widest at halfway between 23 and 27, and points in the direction
 * > of the center of chest (14)."*
 *
 * Three things, and each replaces a measurement with a construction:
 *
 * - it is a **fish** — closed at both ends, a lens taken out of the cloth, exactly
 *   as CPG Diagram 1's underside dart is;
 * - its widest point is **halfway between 23 and 27** on the waist line, which is
 *   the same rule the trouser drafts follow (*a fish dart is widest where it
 *   crosses the waistline*), arrived at here independently;
 * - its axis **points at 14**, the centre of chest.
 *
 * The width the tailor gives as *"standard ½″ if nothing else specified"*. The
 * plate draws 0.40in, and puts the crossing 0.5in back of the construction — both
 * inside what this engraving is worth, and the construction wins over the
 * measurement for the reason `docs/reading-tailoring-drafts.md` §3 gives: a good
 * guess is still a guess.
 */
export const FRONT_DART_WIDTH = 0.5;

export interface FrontDart {
  /** Where it crosses the waist line, and where it is widest. */
  readonly belly: Point;
  /** Unit vector up the dart's axis, toward 14. */
  readonly axis: Point;
  /** Unit vector across it, toward the front. */
  readonly across: Point;
  readonly width: number;
}

export function frontDart(points: WaistcoatPoints): FrontDart {
  const belly = halfway(points['23'], points['27']);
  const toward = points['14'];
  const len = dist(belly, toward);
  const axis = { x: (toward.x - belly.x) / len, y: (toward.y - belly.y) / len };
  // Named by a landmark rather than a sign, per `docs/mistakes.md` §11: 22 is the
  // centre front, so it names the side of the dart's axis the front lies on.
  const across = normalTo(belly, toward, belly, points['22']);
  return { belly, axis, across, width: FRONT_DART_WIDTH };
}
