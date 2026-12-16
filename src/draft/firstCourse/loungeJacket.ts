/**
 * The Lounge Jacket — *A First Course in Gentlemen's Garment Cutting*, pp. 69–72 — as a
 * reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as printed, `reading:` in plain English,
 * `resolve:` in code. Correct a `reading` and its `resolve` together, never one alone.
 * `npm run draft:table -- fc-lounge-jacket` prints them beside the coordinates they
 * produce, which is the form to check against the engravings on pp. 70 and 72.
 *
 * ---------------------------------------------------------------------------
 * THE SECOND LOUNGE, AND WHAT THAT BUYS
 * ---------------------------------------------------------------------------
 * MTOC's Diagram 15 is the first (`mtoc/loungeJacket.ts`). This is the same garment
 * from the same house twenty years later, drafted on the same body, and it is laid out
 * over **two chapters**: pp. 69–70 build the frame and the back and stop, and pp. 71–72
 * finish the forepart. The numbering is shuffled and a dozen figures differ; the
 * constructions are the same constructions, so every `reading` below names its MTOC
 * counterpart the way the trouser drafts and the waistcoat do.
 *
 * **The correspondence is a checking device, not a source**
 * (`docs/sources/first-course/README.md`, precedence rule 2). Where this book is silent
 * and MTOC states something, that is corroboration for a guess and is filed as a guess.
 *
 * The correspondence, point for point:
 *
 * | here | MTOC | |
 * | --- | --- | --- |
 * | 0 1 2 3 4 | 0 1 2 3 4 | the five construction lines, figure for figure |
 * | 5 | 9 | ¼ of 0→1 — but the across-back is measured **on this line**, not on the chest line |
 * | 6 7 | 5 6 | ½in in; this book takes it at the waist and the **seat**, MTOC at the waist and the hem |
 * | 8 9 | 7 8 | the back neck, ⅙ working + ¼, up ¾ |
 * | 10 10X | 14 12 | the across-back point, and its foot on the chest line |
 * | 11 12 | 15 16 | ½in up, ¾in out — the back shoulder point |
 * | 13 | 17 | the top of the back scye; **2in above the chest line here, ¹⁄₁₂ working scale (1½in) there** |
 * | 14 6X 7X | A B D | the side-seam vertical; **¾in behind 10X here, ⅝in in front of ⅓ chest scale there** |
 * | 15 | 19 | ½in in front of the seat-line station |
 * | 16 17 18 19 20 | 11 20 21 23 22 | the chest line's divisions; 19 takes **+¾in** where MTOC's 23 takes +½ |
 * | 21 | 24 | the front neck point |
 * | 22 | 27 | the scye guide above the front of scye; **1¼in here, 1in there** |
 * | 24 25 | 25 26 | the forepart shoulder; **⅜in off the guide here, ½in there** |
 * | A B 26 | 32 30 33 | the waist tape, the centre line, the side seam's waist point |
 * | 27 28 | 34 — | the seat-line crossing, and the bottom of the forepart's side seam |
 * | 29 30 | 31 35 | the centre line at the hem, and 1in below it |
 * | 31 32 H D 33 | — 40 H 41 N | the gorge and the crease, drafted **differently** — see 32 |
 * | L M | 36 M | the pocket's vertical |
 * | E 34 35 | 20/38 38 39 | the two darts |
 *
 * Two things this book gives that MTOC does not, and one it drops:
 *
 * - it **states the pocket mouth's length** (6¼in), where MTOC gives only its centre and
 *   the figure had to come from the tailor;
 * - it **states the buttons** (button-three, holes 4¼in apart, the centre one just above
 *   the waist), where MTOC's three are read off the engraving;
 * - it says **nothing about ease at the underarm**. MTOC drafts the forepart's scye ⅜in
 *   below the back's and eases the difference in; here the two ends are level and only
 *   the step separates them.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here, and the frame is MTOC's lounge frame so
 * the two coats can be laid over each other: the origin is the book's own point **0** at
 * the top of the back construction line, the draft builds **downward**, so every y below
 * the top line is negative. x runs from the centre back toward the front.
 *
 * Heights, for orientation:
 *
 *     9 . . . . . . the back neck point      y = +¾in, the one point above the top line
 *     0, 8, 21, 33  the top line             y = 0
 *     5, 10, 11, 12 the across-back line     ¼ of 0→1 below the top line
 *     1, 10X, 14, 16–20, 23, E, L  the chest line   ½ working scale below the top line
 *     2, 6, 6X, A, B, C, 26, 34, 35  the waist line  natural waist + ¼in below the top line
 *     3, 7, 7X, 15, 27  the seat line        8in below the waist line
 *     4, 28, 29, CB, BB, R  the bottom line  full length + ½in below the top line
 *
 * ---------------------------------------------------------------------------
 * WHICH SCALE
 * ---------------------------------------------------------------------------
 * The same two scales as MTOC, in the same words, with the same trap in them:
 * *"Working Scale is 1/3 Chest Measure plus 6in.—18in. Chest Scale is Half Chest
 * Measure—18in."* Both are 18in at the 36in chest the book works, so the printed example
 * cannot tell them apart, and code using one throughout would agree with every figure on
 * these four pages and be wrong at every other size. See `jacketMeasures.ts`.
 *
 * This draft, like MTOC's, **names the scale every time it uses one** — working at 1, 8,
 * 19 and 31, chest at 16 and 17 — so no instruction here had to be argued from theory.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE PLATE ON P. 72 IS EVIDENCE FOR
 * ---------------------------------------------------------------------------
 * The book's own rule for this repo (`docs/sources/first-course/README.md`) is that its
 * plates are less distorted than CPG's and MTOC's — about 127 px/in on the
 * trouser pages at 600 dpi, ±2 % over five spans. **This one is looser than that**, and
 * the number is worth having before any figure below is argued from it.
 *
 * Against the committed frame — 140.65 px/in across and 136.83 down on the 600 dpi
 * render, proven off the plate's own construction lines rather than fitted to these points
 * (`docs/sources/first-course/lounge-jacket/diagram-p72-frame.json`):
 *
 * | span | book | plate |
 * | --- | --- | --- |
 * | 0 → 2, the waist line | 16¾in | 16.82in |
 * | 0 → 4, the bottom line | 30in | 29.93in |
 * | **2 → 3, the seat line** | **8in** | **9.15in** |
 * | 8 from 0 (⅙ working + ¼) | 3¼in | 3.35in |
 * | 10 from 5 (x-back + ¼) | 8in | 8.22in |
 * | 16 from 1 (⅓ chest scale) | 6in | 6.17in |
 * | 18 from 17 | 2¼in | 2.64in |
 * | 19 from 18 (⅙ working + ¾) | 3¾in | 3.86in |
 * | 20 from 1 (½ chest + 2¾) | 20¾in | 20.83in |
 * | 23 from 20 | 1½in | 1.47in |
 * | 33 from 21 | 1¼in | 1.37in |
 * | 31 from 21 (⅙ working − 1) | 2in | 1.85in |
 * | H from 32 | 2in | 2.03in |
 * | D from 23 | 2¾in | 2.94in |
 *
 * So the **cumulative** spans are good — the frame's four horizontals land within 0.2in
 * of their stated depths from the top line — and the **local** ones scatter by up to
 * 0.4in. Two disagreements are past that and both are recorded rather than smoothed over.
 *
 * **The seat line is drawn 1.15in low**, and the *other* engraving is what says so: p. 70
 * draws the same four construction lines and puts 2→3 at 8.12in, which is the book's
 * figure to a tenth. What both plates share is the gap below it — 3→4 is drawn 3.98in on
 * p. 72 and 4.06in on p. 70 against a stated 5¼in — so p. 72 keeps the waist and the
 * bottom right and drops the seat, while p. 70 keeps the waist and the seat and lifts the
 * bottom. Two plates of one draft, an inch apart about the length of the coat, which is
 * the engraver rather than a figure.
 *
 * **18 is drawn ⅜in too far forward**: 17→18 reads 2.64 against 2¼, and 19→20 reads 3.87
 * against 4¼. The two errors cancel, so 17→20 comes out right — which is what says the
 * fault is 18's own dot and not either figure.
 *
 * Anything inside ~0.4in is agreement on this page. Anything past it is a finding, and
 * the two above are the only ones.
 */

import type { Point } from '../../geom/types';
import { deriveJacket, type JacketDerived, type JacketMeasures, JACKET_SEAM_ALLOWANCE } from '../jacketMeasures';
import { along, at, dist, down, left, normalTo, onLineAtY, rayMeetsLine, right, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { NOTCH_FROM_LAPEL_EDGE, lapelEdgeBelly } from '../lapel';
import type { FlapFigures } from '../pockets';
import { FC_LOUNGE_FIGURES } from './loungeJacketSeams';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type FcJacketPointId =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | '10' | '10X' | '11' | '12' | '13' | '14' | '6X' | '7X' | '15'
  | '16' | '17' | '18' | '19' | '20' | '21' | '22' | '23' | '24' | '25'
  | '26' | '27' | '28' | '29' | '30' | '31' | '32' | '33' | '34' | '35'
  | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'L' | 'M'
  // Nine ids this repo mints. The book draws every one of them and letters none.
  | 'SS' | 'SE' | 'CB' | 'BB' | 'K' | 'R' | 'RH' | 'NP' | 'LB';

export type DraftCtx = GenericDraftCtx<FcJacketPointId, JacketMeasures, JacketDerived>;
export type PointDef = GenericPointDef<FcJacketPointId, JacketMeasures, JacketDerived>;
export type FcJacketPoints = GenericDraftPoints<FcJacketPointId>;

// -- figures the book states -------------------------------------------------

/**
 * The **"step"**, ¼in, and this book draws only one of them where MTOC letters two ends.
 *
 * *"13 from 10X is 2in.; make a ¼in 'step' for the seam at this point, as indicated.
 * Shape the back scye from 12 to 13."* and, on the forepart, *"round to 13; at the last
 * point a ¼in 'step' is formed similar to that on the back."*
 *
 * It is the seam allowance made visible, exactly as it is on Diagram 15: both side seams
 * are drawn on one line, so the stitching runs ¼in inside it on each piece — ¼in behind
 * on the forepart, ¼in in front on the back — and each scye has to end on its **own
 * piece's stitching** or a quarter inch of armhole disappears into the seam. So the back's
 * scye stops at 13, the shared side-seam line starts a step in front of it at `SS`, and
 * the forepart's scye stops a step in front of that again at `SE`.
 *
 * **The engraving draws all three and settles the reading**: the horizontal jog at 13 is
 * 0.57in end to end — two steps, not one — and the straight side-seam line leaves it from
 * the middle, 0.27in in front of 13. A single ¼in jog would be half that.
 *
 * Equal to `JACKET_SEAM_ALLOWANCE` and stated separately on purpose, as it is on MTOC's
 * draft: they are the same quantity for a reason, and a draft carrying a different
 * allowance on the side seam would take the step with it.
 */
export const STEP = JACKET_SEAM_ALLOWANCE;

/**
 * How far back the gorge guide is pushed at 31: **⅝in**, over the 2in from 21 to 31.
 *
 * *"31 from 21 is 1/6 working scale less 1in. Place the angle of square on 31 and push it
 * back ⅝in. behind the line 19-21, thus locating point 32 on the centre line."*
 *
 * **The figure is the book's; the length it is taken over is not.** A set square held with
 * its corner on 31 and one arm down the line 19–21, then pushed back ⅝in, is a rotation —
 * and how far the arm has been pushed depends where along it you measure. The sentence
 * gives exactly one length: 21 to 31, which is what *"the line 19-21"* hands you at that
 * end. Read that way the second arm runs forward and down at 17.35° and puts 32 at
 * (20.75, −3.33); the engraving draws (21.04, −3.12), which is 0.2in — this plate's own
 * noise. Taken over the whole 7in from 31 down to 19 instead it comes out at 5.1° and 32
 * lands 0.74in high, which the drawing rules out.
 *
 * On the tailor's list: is the square pushed back over the 2in to 21, or over some length
 * of its own?
 */
const SQUARE_PUSHED_BACK = 0.625;

/** *"H from 32 is 2in."* — along the same guide, past 32. The lapel's point. */
const H_FROM_32 = 2;

/** *"The length of pocket mouth is 6¼in."* Stated, which MTOC's own lounge is not. */
export const POCKET_MOUTH = 6.25;

/** *"This line finds the centre of pocket, which is 9¼in. up from M."* */
const POCKET_ABOVE_M = 9.25;

/**
 * The **flap**, as the shape figures `pockets.ts` wants.
 *
 * This page draws the pocket as a mouth with two tacks and nothing hanging off it, and
 * says only *"The length of pocket mouth is 6¼in."* — so whether it is flapped is not
 * stated here. The tailor's standard for a side pocket on a single-breasted coat is a
 * flap, and MTOC's Diagram 15 draws one on the same garment: 2in deep, its front bottom
 * corner rounded away (single-breasted, so it rhymes with the round front edge), its back
 * end kicked out ¼in. All three figures are that plate's, carried here because this one
 * gives none. Listed for the tailor.
 */
export const FC_POCKET_FLAP: FlapFigures = { depth: 2, backKick: 0.25, frontRound: 0.7 };

/** *"F from the back tack of the pocket is 1in.; G from F is 3¾in."* Both along the mouth. */
const F_FROM_BACK_TACK = 1;
const G_FROM_F = 3.75;

/** *"of this, ½in. is taken out at 34 and ¼in. at 35."* */
export const UNDER_ARM_DART_WIDTH = 0.5;
export const FRONT_DART_WIDTH = 0.25;

/**
 * The waist surplus's share at the side seam: **two-thirds**.
 *
 * *"The amount registered between 6 and A is to be regarded as the waist 'surplus';
 * two-thirds of this will be taken out at the side-seam, from 6X to 26, and the remaining
 * one-third will be taken out at the front and under-arm darts."*
 *
 * ---------------------------------------------------------------------------
 * AND THE AMOUNTS DO NOT ADD UP — BY EXACTLY ⅙in
 * ---------------------------------------------------------------------------
 * The surplus is 6 → A: 20¾ − ½ − (16 + 2½) = **1¾in** on the book's own figures. Two
 * thirds of that is 1.167in at the side seam, and the engraving draws 6X→26 at **1.15in**,
 * which is as close as this plate comes to anything. One third is 0.583in for the darts.
 *
 * The book then says *"The remaining amount of the waist 'surplus' is ¾in.; of this, ½in.
 * is taken out at 34 and ¼in. at 35."* — and ½ + ¼ is **not** the third that is left. The
 * two darts take 0.167in more than there is, so the finished half-waist comes out at 18.0
 * − 0.167 = 17⅚in instead of the 18in the tape was applied at.
 *
 * ⅙in is exactly a third of the ½in taken out at the centre back seam, and 2¼ (which would
 * make ¾in a true third) is exactly the surplus measured from **2** rather than from 6. So
 * the likeliest account is that the darts' figures were worked out from the construction
 * line and the side seam's from the seam. Both are printed; both are drawn.
 *
 * **The stated ½in and ¼in win**, because a figure beats a fraction of a figure (the
 * precedence rule: text wins on a figure), and the ⅙in shortfall is on the tailor's list.
 * The draft table prints the whole sum.
 */
const SIDE_SEAM_SHARE = 2 / 3;

/**
 * How far above the waist line the two darts are widest: **nothing**, and that is the
 * book rather than a reading. *"of this, ½in. is taken out at 34 and ¼in. at 35"*, and 34
 * and 35 are both drawn on the waist line — the plate puts them within a dot's width of
 * it. MTOC's own 38 and 39 sit ¼in above their waist line, which is the one place these
 * two drafts differ about where a dart is fullest.
 */
const DART_ABOVE_WAIST = 0;

/**
 * *"the button-holes are placed 4¼in. apart; the centre hole is placed just above the
 * waist line."*
 *
 * The pitch is the book's. **How far above the waist "just above" is, is not**, and a
 * quarter inch is what is drafted here — because it lands the top hole exactly ½in below
 * D, the foot of the lapel's crease, which is where MTOC's own engraving puts its top
 * button below 41 and where Diagram 19 puts its own. A lapel breaks a little above the
 * button it rolls to, and half an inch is what both of that book's plates draw. Filed as a
 * guess, corroborated.
 */
const BUTTON_PITCH = 4.25;
const CENTRE_BUTTON_ABOVE_WAIST = 0.25;

/**
 * How wide a button is: **32 ligne**, the trade's size for a single-breasted jacket front,
 * as on every MTOC coat here. A ligne is 1⁄40in, so 32L is 0.8in. Neither this book nor
 * MTOC states a size; the figure is the trade's and both books' engraved rings are that
 * size at full scale.
 */
export const LIGNE = 1 / 40;
export const BUTTON_DIAMETER = 32 * LIGNE;

/**
 * The lapel's style figures — the two the book leaves at *"the contour of the front edge
 * and of the lapel are subject to changes of style and taste"*, both read off p. 72.
 *
 * Unlike MTOC's lounge this draft has **no notch drawn at all**: the gorge runs 21 → 32 →
 * H and the lapel's edge comes straight back down from H, so H is the lapel *point* and
 * there is no separate top edge. The notch is therefore the tailor's rule and nothing
 * else — 1⅝in back along the gorge from the point (`lapel.ts#NOTCH_FROM_LAPEL_EDGE`).
 */
export const FC_LOUNGE_LAPEL_FIGURES: readonly SeamFigure[] = [
  {
    key: 'notchBackFromPoint',
    label: 'the notch, back along the gorge from H',
    value: NOTCH_FROM_LAPEL_EDGE,
    min: 1,
    max: 2.5,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: "The tailor's rule for a single-breasted coat — \"the notch point is 1 5/8 in from the lapel edge\". This page draws no notch and gives no figure: its gorge runs straight into the lapel point at H",
  },
];

// -- constructions the seams and pieces share ---------------------------------

/**
 * The front buttons, top down the centre line — three of them, 4¼in apart, the centre one
 * `CENTRE_BUTTON_ABOVE_WAIST` above the waist line.
 *
 * On the **centre line**, where a button belongs: the front edge is 1½in in front of it
 * (20 → 23) and carries the buttonhole. *"There are, of course, different spacings of
 * buttons according to the tastes of customers."*
 */
export function frontButtons(p: FcJacketPoints): Point[] {
  const centre = p['2'].y + CENTRE_BUTTON_ABOVE_WAIST;
  return [1, 0, -1].map((i) => at(p['20'].x, centre + i * BUTTON_PITCH));
}

/** The height of the **top** buttonhole — where the lapel breaks to, and the front dart's point. */
export function topButtonY(p: FcJacketPoints): number {
  return p['2'].y + CENTRE_BUTTON_ABOVE_WAIST + BUTTON_PITCH;
}

/**
 * How the forepart's bottom edge runs, as a slope: *"Draw a line from 28 to 30 as a guide
 * for the bottom edge."* 28 is on the bottom line at the side seam and 30 is an inch below
 * it at the centre line, so the hem falls an inch across the front — and both the pocket's
 * foot at M and the front edge's round are placed on it.
 */
export function hemSlope(p: FcJacketPoints): number {
  return (p['30'].y - p['28'].y) / (p['30'].x - p['28'].x);
}

/**
 * The pocket mouth, as its two ends: centred on the point 9¼in above M, `POCKET_MOUTH`
 * long, and **parallel to the bottom hem**.
 *
 * The length and the centre are both the book's, which is what separates this pocket from
 * MTOC's — Diagram 15 gives the centre only and the 6½in had to come from the tailor. The
 * *direction* is still his rule and not the book's: *"[the pocket] is always going to be
 * parallel to the bottom hem."* Both darts die on this line, so it is geometry and not
 * decoration.
 */
export function pocketMouth(p: FcJacketPoints): { back: Point; front: Point } {
  const slope = hemSlope(p);
  const run = POCKET_MOUTH / 2 / Math.hypot(1, slope);
  const centre = at(p['L'].x, p['M'].y + POCKET_ABOVE_M);
  return {
    back: at(centre.x - run, centre.y - run * slope),
    front: at(centre.x + run, centre.y + run * slope),
  };
}

/** A point `d` along the mouth from its back tack — which is how F and G are placed. */
function alongMouth(p: FcJacketPoints, d: number): Point {
  const { back, front } = pocketMouth(p);
  return along(back, front, d);
}

/**
 * The **under-arm dart**: *"E from 17 is ¾in. and marks the top of the under-arm dart"*,
 * down to F on the pocket mouth, ½in wide at 34.
 *
 * E is where the scye bottoms out — the drawn armhole touches the chest line 1.07in in
 * front of 17, which is E to within the plate's own scatter — so this dart hangs from the
 * bottom of the scye exactly as MTOC's hangs from its 20. Both books put the under-arm
 * dart's point at the lowest point of the armhole; only this one letters it.
 */
export function underArmDart(p: FcJacketPoints): { tipUp: Point; tipDown: Point; belly: Point; width: number } {
  return { tipUp: p['E'], tipDown: p['F'], belly: p['34'], width: UNDER_ARM_DART_WIDTH };
}

/**
 * The **front dart**: *"Draw a line from G to 31; this is the line for the front dart."*
 * ¼in wide at 35, its foot on the pocket mouth at G.
 *
 * The line is the book's and the **point on it is not** — 31 is up on the gorge's guide,
 * three inches above the chest line, and no dart runs that far. The tailor's rule already
 * carried by MTOC's draft is used: the dart's point sits at the height of the **top
 * buttonhole**. The engraving draws it at y = −13.0 against −12.25 here.
 */
export function frontDart(p: FcJacketPoints): { tipUp: Point; tipDown: Point; belly: Point; width: number } {
  return {
    tipUp: onLineAtY(p['31'], p['G'], topButtonY(p)),
    tipDown: p['G'],
    belly: p['35'],
    width: FRONT_DART_WIDTH,
  };
}

/**
 * The **gorge guide** — the square's second arm at 31, and the line 32 and H both sit on.
 *
 * The first arm runs from 31 toward a point `SQUARE_PUSHED_BACK` behind 21; the guide is
 * square to it, pointing forward and down into the front. See `SQUARE_PUSHED_BACK`.
 */
export function gorgeGuide(p: (id: FcJacketPointId) => Point): Point {
  // The arm, from 31 UP to the pushed-back point at 21's height. The line leans forward
  // going up, which is the same line as leaning back going down — and "pushed back behind
  // 19-21" is the lower half of it, which is the half that runs toward 19.
  const arm = { x: SQUARE_PUSHED_BACK, y: p('21').y - p('31').y };
  const len = Math.hypot(arm.x, arm.y);
  // Square to it, forward and down: (y, -x) of the up-arm.
  return { x: arm.y / len, y: -arm.x / len };
}

// -- the draft ---------------------------------------------------------------

export const FC_JACKET_POINTS: readonly PointDef[] = [
  // -- the construction lines -------------------------------------------------
  {
    id: '0',
    part: 'back',
    book: 'Square lines from 0.',
    reading:
      'The origin, at the **top** of the back construction line — the nape. Same 0 as MTOC\'s Diagram 15 and as this book\'s own waistcoat (p. 47). The draft builds downward and every y below is negative. The engraving marks it with the engraver\'s rosette rather than a dot.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'back',
    book: '1 from 0 is ½ working scale.',
    reading:
      'The **chest line**, and the depth of scye — 9in on the book\'s figures. **Working** scale, and p. 5 says why at every size: *"The base of the armpit (or tailor\'s depth-of-scye) is equal to one-sixth of the chest circumference plus 3in."*, which is ½ working scale identically and ½ chest scale only at 36in. MTOC\'s 1, word for word.',
    resolve: (c) => down(c.p('0'), c.d.workingScale / 2),
  },
  {
    id: '2',
    part: 'back',
    book: '2 from 0 is the natural waist length plus ¼in.',
    reading:
      'The **waist line**, straight down the back construction line. MTOC\'s 2, quarter inch and all — the waistcoat takes the natural waist bare and the coat adds ¼in for being worn over it. The plate puts it 16.82in below the top line against 16¾in here.',
    resolve: (c) => down(c.p('0'), c.m.naturalWaist + 0.25),
  },
  {
    id: '3',
    part: 'back',
    book: '3 from 2 is 8in. for the seat line; 4 from 0 is the full length plus ½in.',
    reading:
      'The **seat line**, 8in below the waist line — MTOC\'s 3 exactly. A flat 8in, not a proportion. **The engraving draws it 9.15in below the waist**, which is this plate\'s one big disagreement; the text wins, and p. 5 says why the drawing cannot be trusted about it: *"the distance between the waist line, C and the seat line, D could be anything from 7in. to 10in."*',
    resolve: (c) => down(c.p('2'), 8),
  },
  {
    id: '4',
    part: 'back',
    book: '4 from 0 is the full length plus ½in.',
    reading:
      'The **bottom line**. The half inch is the same kind of addition as 2\'s quarter, and MTOC makes it too. The plate draws the bottom line 29.93in below the top line against 30in here.',
    resolve: (c) => down(c.p('0'), c.m.fullLength + 0.5),
  },
  {
    id: '5',
    part: 'back',
    book: '5 from 0 is one-fourth of the distance between 0 and 1. Square outwards from all these points.',
    reading:
      'A quarter of the way down the depth of scye — MTOC\'s 9. **This book does more with it**: the across-back is measured out along *this* line (10 from 5) where MTOC measures it along the chest line and squares up. Same point, one fewer construction. 5 is also named in the centre back seam, which only says the seam passes it — 0, 5 and 1 are all on the construction line.',
    resolve: (c) => down(c.p('0'), dist(c.p('0'), c.p('1')) / 4),
  },
  {
    id: '6',
    part: 'back',
    book: '6 from 2 and 7 from 3 are each ½in.; draw the centre back seam 0-5-1-6-7, continuing to the bottom, as shown.',
    reading:
      'The centre back seam\'s waist point, ½in **toward the front** along the waist line — MTOC\'s 5. "Mark in" is into the pattern: the seam is drawn away from the body\'s own centre line below the chest, which is the back\'s suppression. The waist is applied from here, not from 2.',
    resolve: (c) => right(c.p('2'), 0.5),
  },
  {
    id: '7',
    part: 'back',
    book: '6 from 2 and 7 from 3 are each ½in.; draw the centre back seam 0-5-1-6-7, continuing to the bottom, as shown.',
    reading:
      'The same ½in in, on the **seat line**. So 6→7 is vertical and the seam only slants between 1 and 6. **This is where the two books\' backs differ in shape**: MTOC marks its second ½in at the *hem*, so its seam is straight from the waist to the bottom; this one marks it at the seat and then *"continu[es] to the bottom"* — which is the same straight line, drawn through one more point. The back does not spring out again over the seat in either.',
    resolve: (c) => right(c.p('3'), 0.5),
  },
  {
    id: 'CB',
    part: 'back',
    book: 'draw the centre back seam 0-5-1-6-7, continuing to the bottom, as shown.',
    reading:
      '**This repo\'s id, not the book\'s:** the foot of the centre back seam, where *"continuing to the bottom"* arrives. 6 and 7 are both ½in in, so the continuation is vertical and this is ½in in on the bottom line. The engraving draws the back\'s bottom-left corner 0.54in in from the construction line.',
    resolve: (c) => at(c.p('7').x, c.p('4').y),
  },

  // -- the back's neck and shoulder ------------------------------------------
  {
    id: '8',
    part: 'back',
    book: '8 from 0 is 1/6 working scale plus ¼in.; square up ¾in. from 8 to 9. Shape the back neck from 9 to 0.',
    reading:
      'The back neck width, out along the top line squared from 0 — 3¼in on the book\'s figures. **Working** scale. MTOC\'s 7, figure for figure, and the same ⅙ working scale this book\'s own waistcoat uses at its back neck. A construction point: the neck is shaped from 9 and 8 only carries its height.',
    resolve: (c) => right(c.p('0'), c.d.workingScale / 6 + 0.25),
  },
  {
    id: '9',
    part: 'back',
    book: '8 from 0 is 1/6 working scale plus ¼in.; square up ¾in. from 8 to 9. Shape the back neck from 9 to 0.',
    reading:
      'The **back neck point**, ¾in up from 8 — the only point in the draft above the top line, and MTOC\'s 8. Both shoulder runs start here: the neck is shaped 9→0 and the shoulder seam runs 9→12.',
    resolve: (c) => up(c.p('8'), 0.75),
  },

  // -- the back's width -------------------------------------------------------
  {
    id: '10',
    part: 'back',
    book: '10 from 5 is the across-back measure plus ¼in.; square down to 10X and up to 11.',
    reading:
      'The **across-back**, out along the 5 line — 8in on the book\'s figures, drawn 8.22in. The ¼in is MTOC\'s *"plus one seam (the centre back seam is sewn in the mark)"* with the reason left out: the x-back is measured on the body, the centre back seam takes a ¼in turning out of the drafted back, so the pattern has to be one seam wider than the body for the finished back to measure the body. **This book states the rule and not the reason** — *"The centre seam is sewn in the mark; all other seams are allowed for in the working of the draft"* is on the same page, two paragraphs later.',
    resolve: (c) => right(c.p('5'), c.m.xBack + JACKET_SEAM_ALLOWANCE),
  },
  {
    id: '10X',
    part: 'back',
    book: '10 from 5 is the across-back measure plus ¼in.; square down to 10X and up to 11.',
    reading:
      'Squared down from 10 onto the **chest line** — MTOC\'s 12. Three things hang off it: 13 is 2in above, 14 is ¾in behind, and the drawn side seam passes through it on its way down from the step.',
    resolve: (c) => at(c.p('10').x, c.p('1').y),
  },
  {
    id: '11',
    part: 'back',
    book: '11 from 10 is ½in.; 12 from 11 is ¾in.',
    reading:
      'Half an inch **up** from 10 — MTOC\'s 15, same figure. Direction from the plate, which draws 11 0.44in above 10 on the same vertical. A construction point only: 12 is stepped off it and nothing runs through it.',
    resolve: (c) => up(c.p('10'), 0.5),
  },
  {
    id: '12',
    part: 'back',
    book: '11 from 10 is ½in.; 12 from 11 is ¾in. Shape the back shoulder seam from 9 to 12.',
    reading:
      'The **back shoulder point**, ¾in **out** from 11, level with it — MTOC\'s 16, same figure. Direction from the plate, which draws it 0.79in out and level. The back shoulder seam is 9→12, the back scye starts here, and 24 is measured against 9→12\'s length.',
    resolve: (c) => right(c.p('11'), 0.75),
  },
  {
    id: '13',
    part: 'back',
    book: '13 from 10X is 2in.; make a ¼in. "step" for the seam at this point, as indicated. Shape the back scye from 12 to 13.',
    reading:
      'Squared **up** from 10X — where the back scye stops. MTOC\'s 17 does the same job at ¹⁄₁₂ working scale, which is 1½in on this body, so **this book\'s back scye runs half an inch further down**; it is the largest single difference between the two armholes. The plate draws 13 2.30in above the chest line, which is 0.3in over — inside this page\'s scatter but at the top of it.',
    resolve: (c) => up(c.p('10X'), 2),
  },
  {
    id: 'SS',
    part: 'back',
    book: 'make a ¼in. "step" for the seam at this point, as indicated … shape the side-seam from the "step" at 13 through 6X and 15 to the bottom as shown.',
    reading:
      '**This repo\'s id, not the book\'s:** the forward end of the step, and the top of **both** side seams. The step is drawn as a little horizontal jog at 13 and the side-seam line leaves it from here. See `STEP` for why there are three points in a jog the book gives one figure for, and for the 0.57in of drawn jog that says so.',
    resolve: (c) => right(c.p('13'), STEP),
  },
  {
    id: 'SE',
    part: 'forepart',
    book: 'Now shape the scye from 25 through 22, just clear of 17 and round to 13; at the last point a ¼in. "step" is formed similar to that on the back.',
    reading:
      '**This repo\'s id, not the book\'s:** where the **forepart\'s** scye ends — a second step in front of SS, so that the forepart\'s own stitching line, which lies ¼in behind the drawn side seam, is where its armhole stops. *"Similar to that on the back"* is doing the work: the back\'s step puts its scye ¼in behind the seam and this one puts the forepart\'s ¼in in front of it. **Level with 13**, because unlike MTOC this book drafts no ease at the underarm — Diagram 15 drops its forepart scye ⅜in and eases the difference in; these four pages never mention it.',
    resolve: (c) => right(c.p('SS'), STEP),
  },

  // -- the side seams' vertical ------------------------------------------------
  {
    id: '14',
    part: 'back',
    book: '14 from 10X is ¾in.; square down to the bottom.',
    reading:
      '**Toward the back** of 10X on the chest line — 7¼in from 1, and the vertical both side seams are set out from. MTOC\'s A does the same job from the other end, ⅝in in front of ⅓ chest scale, which lands at 6⅝in: **this book puts the side seam ⅝in further round the body**. Direction from the plate, which draws 14 0.86in behind 10X.',
    resolve: (c) => left(c.p('10X'), 0.75),
  },
  {
    id: '6X',
    part: 'back',
    book: '6X and 7X are located on this line at the waist and seat positions.',
    reading: 'Squared down from 14 onto the **waist line** — MTOC\'s B. The back\'s side seam passes through it, and 26 — the forepart\'s — is measured out from it.',
    resolve: (c) => at(c.p('14').x, c.p('2').y),
  },
  {
    id: '7X',
    part: 'back',
    book: '6X and 7X are located on this line at the waist and seat positions.',
    reading: 'Squared down from 14 onto the **seat line** — MTOC\'s D. A station: 15 is ½in in front of it and 27 is measured back from 15.',
    resolve: (c) => at(c.p('14').x, c.p('3').y),
  },
  {
    id: '15',
    part: 'back',
    book: '15 from 7X is ½in.; shape the side-seam from the "step" at 13 through 6X and 15 to the bottom as shown.',
    reading:
      'Half an inch **toward the front** of 7X, on the seat line — MTOC\'s 19, same figure. The back\'s side seam swings back out to here after coming in to 6X, which is the waist suppression opening again over the seat. The plate draws 15 0.58in in front of 7X.',
    resolve: (c) => right(c.p('7X'), 0.5),
  },
  {
    id: 'BB',
    part: 'back',
    book: '… shape the side-seam from the "step" at 13 through 6X and 15 to the bottom as shown. Connect the bottom of side-seam with the bottom of the back seam and draw the bottom edge.',
    reading:
      '**This repo\'s id, not the book\'s:** the bottom of the **back\'s** side seam, squared down from 15. *"To the bottom"* gives no direction; the plate draws the run plumb below 15 for the last five inches, and MTOC states the same thing outright for its own — *"C, which is immediately below 19"*. The back\'s hem is then level, from here to CB.',
    resolve: (c) => at(c.p('15').x, c.p('4').y),
  },

  // -- the chest line's divisions ----------------------------------------------
  {
    id: '16',
    part: 'forepart',
    book: 'On the line squared out from 1, make the following divisions: 16 from 1 is 1/3 chest scale.',
    reading:
      'Along the chest line toward the front — 6in on the book\'s figures, drawn 6.17in. **Chest** scale here, where 1 took the working scale: the first place in this draft the two part company. MTOC\'s 11, same figure. A station and not an edge; 17 is stepped off it.',
    resolve: (c) => right(c.p('1'), c.d.chestScale / 3),
  },
  {
    id: '17',
    part: 'forepart',
    book: '17 from 16 is ¼ chest scale. … 17 is roughly half-way across the scye and is about ¾in. behind the customary position of the under-arm dart.',
    reading:
      '4½in further along the chest line, 10½in from 1 — MTOC\'s 20. **Chest** scale. The second sentence is the book explaining rather than instructing, and both halves of it check out: the drafted scye runs from 8½ to 12¾ and 17 sits at 10½, near enough half-way; and E, the dart\'s top, is the ¾in in front of it that the same sentence describes from the other side.',
    resolve: (c) => right(c.p('16'), c.d.chestScale / 4),
  },
  {
    id: '18',
    part: 'forepart',
    book: '18 from 17 is 2¼in. … 18 marks the position of the front of scye.',
    reading:
      'The **front of scye**, 12¾in from 1 — MTOC\'s 21, same figure. It carries the vertical the armhole reaches its front on; 22 is 1¼in above it and the scye passes through *that*, not through 18. **This is the one dot on the plate that is out past the page\'s own scatter**: it is drawn ⅜in too far forward, and 19→20 is drawn ⅜in short, so the two cancel and the error is 18\'s dot rather than a figure.',
    resolve: (c) => right(c.p('17'), 2.25),
  },
  {
    id: '19',
    part: 'forepart',
    book: '19 from 18 is 1/6 working scale plus ¾in.',
    reading:
      'On the chest line, 3¾in in front of 18 — the neck width at the front. MTOC\'s 23 takes ⅙ working scale plus **½in**, so **this front neck is a quarter inch wider**; it is one of the dozen figures the twenty years moved. **Working** scale. 21 is squared up from here and the whole gorge hangs off that vertical.',
    resolve: (c) => right(c.p('18'), c.d.workingScale / 6 + 0.75),
  },
  {
    id: '20',
    part: 'forepart',
    book: '20 from 1 is half chest measure plus 2¾in. … 20 is the front centre line.',
    reading:
      'The **centre line** — the front closure — on the chest line, 20¾in from 1, drawn 20.83in. Note *"half chest **measure**"*, not either scale: the one instruction in the draft that names the body measure rather than a scale, and at 36in all three read 18in. The 2¾in is the whole of the coat\'s chest ease on the half, and it is MTOC\'s 22 to the sixteenth — so both books finish this coat at chest + 4½in.',
    resolve: (c) => right(c.p('1'), c.m.chest / 2 + 2.75),
  },
  {
    id: '21',
    part: 'forepart',
    book: '21 is squared up from 19 and is connected to 10, as indicated. … 19-21 is the line of the front neck point.',
    reading:
      'The **front neck point**, squared up from 19 to the **top line** — so it lands exactly level with 0, the nape. MTOC arrives at the same place by a different route (*"square up from 23 to 24, making this distance the same as that from 0 to 1"*); this book squares to the line it already has. Either way the front balance is tied to the back one by construction. The gorge starts here and the shoulder seam runs from here to 25.',
    resolve: (c) => at(c.p('19').x, c.p('0').y),
  },
  {
    id: '22',
    part: 'forepart',
    book: '22 is 1¼in. above 18, as a guide for the scye curve.',
    reading:
      'Squared up from 18 — MTOC\'s 27, which is 1in above its own front of scye. The scye passes **through** it, and that is all: the drawn armhole reaches 22\'s dot at x = 2371 px and goes on to 2383 at row 1250, so its frontmost point is ¾in above 22 and a tenth in front of it, not at it. The run\'s direction here is solved for one fair curve (`loungeJacketSeams.ts#frontScye`), not pinned vertical.',
    resolve: (c) => up(c.p('18'), 1.25),
  },
  {
    id: '23',
    part: 'forepart',
    book: 'Mark out 1½in. from 20 to 23.',
    reading:
      'The **front edge** on the chest line, 1½in in front of the centre line — the same 1½in MTOC marks at its 41 and at its waist. C is squared down from here and D hangs below it, so this one point carries the whole straight part of the front edge. Drawn 1.47in.',
    resolve: (c) => right(c.p('20'), 1.5),
  },

  // -- the forepart's shoulder -------------------------------------------------
  {
    id: '24',
    part: 'forepart',
    book: 'On the line connecting 21 with 10, measure from 21 to 24 the same as from 9 to 12 on the back, less ¼in. … The line connecting 21 with 10 is the slope line of the forepart shoulder seam.',
    reading:
      'Along the **21–10 guide line**, at the back shoulder\'s length less a quarter inch — MTOC\'s 25 exactly, including the quarter. Taken as the **chord** 9→12: the back shoulder is drawn straight on this plate (its ink sits on its own chord to within 0.016in), so chord and run are the same thing here, which is not true of Diagram 15. The quarter inch is meant to be got back by stretching the forepart shoulder in the making. 24 is on the guide, not on the seam: 25 is ⅜in off it.',
    resolve: (c) => along(c.p('21'), c.p('10'), dist(c.p('9'), c.p('12')) - 0.25),
  },
  {
    id: '25',
    part: 'forepart',
    book: '25 from 24 is ⅜in.; draw a line from 25 to 22.',
    reading:
      'The **forepart shoulder point**, ⅜in off the 21–10 line square to it, on the side the body lies — down and toward the front. MTOC takes ½in here; **⅜ is this book\'s figure and the plate agrees**, drawing 25 0.46in from 24 down and forward. p. 74 of MTOC gives the reason both books share: *"the forepart shoulder point of coats and waistcoats being dropped slightly."* The forepart shoulder seam is 21→25 and the front scye starts here.',
    resolve: (c) => {
      const n = normalTo(c.p('21'), c.p('10'), c.p('24'), c.p('17'));
      return at(c.p('24').x + n.x * 0.375, c.p('24').y + n.y * 0.375);
    },
  },
  {
    id: 'E',
    part: 'forepart',
    book: 'E from 17 is ¾in. and marks the top of the under-arm dart.',
    reading:
      'Three quarters of an inch in **front** of 17 on the chest line, and **the bottom of the scye**: the drawn armhole touches the chest line 1.07in in front of 17, which is E within this plate\'s scatter. So the run is level here on the extremum rule and the dart hangs from it, exactly as MTOC\'s hangs from its 20. Direction from the plate and from the book\'s own gloss on 17, *"about ¾in. behind the customary position of the under-arm dart"* — the same ¾in, said from the other end.',
    resolve: (c) => right(c.p('17'), 0.75),
  },
  {
    id: 'K',
    part: 'forepart',
    book: 'Now shape the scye from 25 through 22, just clear of 17 and round to 13.',
    reading:
      '**This repo\'s id, not the book\'s:** a knot in the middle of the **bottom-front quarter of the armhole**, put there because that quarter turns 90° in 1½in and one clothoid cannot draw it — the family caps at 90° per stretch and this corner asks for every degree. Placed at the 45° point of the ellipse quadrant between 22 and E, which is the shape a cutter\'s scye ruler makes there. A *drawing* point: no measure reaches it, and moving it changes only how the turn is shared between the two halves of the corner.',
    resolve: (c) =>
      at(
        c.p('E').x + (c.p('22').x - c.p('E').x) / Math.SQRT2,
        c.p('22').y - (c.p('22').y - c.p('E').y) / Math.SQRT2,
      ),
  },

  // -- the waist ---------------------------------------------------------------
  {
    id: 'B',
    part: 'forepart',
    book: 'Square down from 20 to locate B and from 23 to locate C.',
    reading: 'The **centre line** at the waist — MTOC\'s 30. The waist tape is measured back from here, and the whole surplus lies between it and 6.',
    resolve: (c) => at(c.p('20').x, c.p('2').y),
  },
  {
    id: 'C',
    part: 'forepart',
    book: 'Square down from 20 to locate B and from 23 to locate C.',
    reading:
      'The **front edge** at the waist, squared down from 23 — so the edge is plumb from D right down to here, 1½in in front of the centre line. MTOC\'s own front edge does the same between 41 and its waist. Below C the edge is shaped and the book gives it three things to pass: about 1in from 29, and the bottom edge line.',
    resolve: (c) => at(c.p('23').x, c.p('2').y),
  },
  {
    id: 'A',
    part: 'forepart',
    book: 'Measure from B to A half the waist measure plus 2½in. The amount registered between 6 and A is to be regarded as the waist "surplus".',
    reading:
      'The waist, applied **once across both pieces** along the waist line, measured **back from B** — 18½in on the book\'s figures, landing at x = 2¼. MTOC applies the identical figure the other way round, forward from its 5. Both 6 and A are on the waist line, so the tape lies along it and nothing has to be swung. The drawn B→A is 18.6in, the closest agreement anywhere on this plate.',
    resolve: (c) => left(c.p('B'), c.m.waist / 2 + 2.5),
  },
  {
    id: '26',
    part: 'forepart',
    book: 'two-thirds of this will be taken out at the side-seam, from 6X to 26, and the remaining one-third will be taken out at the front and under-arm darts.',
    reading:
      'The **forepart\'s side seam at the waist**, two-thirds of the surplus in front of 6X — 1.167in on the book\'s figures, drawn 1.15in. The gap 6X→26 is cloth that is not there: the two pieces are drafted overlapping on shared construction lines and this is where they come apart. MTOC\'s 33 is the same construction stated as a distance from B instead. See `SIDE_SEAM_SHARE` for the ⅙in the book\'s own dart figures then fail to close.',
    resolve: (c) => right(c.p('6X'), (c.p('A').x - c.p('6').x) * SIDE_SEAM_SHARE),
  },
  {
    id: '27',
    part: 'forepart',
    book: '27 from 15 is the difference between the half chest and half seat measures.',
    reading:
      '**Toward the back** of 15 on the seat line — 1½in on the book\'s figures, landing 1in behind the 14 vertical and well behind the back\'s own seam. So **the two side seams cross** between the waist and the seat: the back\'s goes in to 6X and out to 15 while the forepart\'s goes out to 26 and back past 7X to here. MTOC\'s 34 does exactly this and it is the same surprise for the same reason — the body is wider at the seat than at the chest, and the forepart gives the seat that difference by overlapping the back rather than by springing away from it. Direction from the plate, which draws 27 1.12in behind 15 with 7X between them.',
    resolve: (c) => left(c.p('15'), c.m.seat / 2 - c.m.chest / 2),
  },
  {
    id: '28',
    part: 'forepart',
    book: '28 is the same distance as 27 from the line squared down from 14.',
    reading:
      'The bottom of the **forepart\'s side seam**, on the bottom line, the same distance from 14\'s vertical as 27 is — **so it is squared down from 27**, and the seam runs plumb for the last five inches. Stated as a transferred distance rather than as "square down" because 27\'s own place moves with the seat measure. The plate draws 28 within 0.2in of 27\'s vertical. MTOC never places its own F at all, and its record carries a page of argument about where it goes; this book simply says.',
    resolve: (c) => at(c.p('27').x, c.p('4').y),
  },
  {
    id: '29',
    part: 'forepart',
    book: 'Continue the line down from B to locate 29; 30 from 29 is 1in.',
    reading: 'The centre line at the **bottom line** — MTOC\'s 31. The front edge passes about an inch behind it and the hem guide runs to 30, an inch below.',
    resolve: (c) => at(c.p('20').x, c.p('4').y),
  },
  {
    id: '30',
    part: 'forepart',
    book: 'Continue the line down from B to locate 29; 30 from 29 is 1in. Draw a line from 28 to 30 as a guide for the bottom edge.',
    reading:
      'One inch **below** 29, off the bottom line — MTOC\'s 35, same inch. So the forepart hangs an inch longer at the front than at the side seam and the hem line 28→30 slopes. **30 is not a point on the finished edge**: the front edge rounds away well inside it, which is what *"passing about 1in. from 29"* is telling you. It is the corner the round cuts off.',
    resolve: (c) => down(c.p('29'), 1),
  },

  // -- the gorge and the lapel --------------------------------------------------
  {
    id: '31',
    part: 'forepart',
    book: '31 from 21 is 1/6 working scale less 1in.',
    reading:
      'Down the **19–21 vertical** from 21 — 2in on the book\'s figures, drawn 1.85in. **Working** scale. Two things hang off it and neither is an edge: the square that locates 32, and the line the front dart is drawn on. MTOC has no counterpart — its gorge is guided by a square at H instead, from the other end.',
    resolve: (c) => down(c.p('21'), c.d.workingScale / 6 - 1),
  },
  {
    id: '32',
    part: 'forepart',
    book: 'Place the angle of square on 31 and push it back ⅝in. behind the line 19-21, thus locating point 32 on the centre line.',
    reading:
      'Where the square\'s second arm meets the **centre line** — the gorge\'s middle. The corner of the square sits on 31; one arm runs down toward 19 and is pushed back ⅝in; the other, square to it, runs forward and down to here. **The length the ⅝in is taken over is the reading**, and only one is in the sentence: the 2in from 21 to 31. That gives 17.35° and puts 32 at (20.75, −3.33); the engraving draws (21.04, −3.12). See `SQUARE_PUSHED_BACK` — it is on the tailor\'s list.',
    resolve: (c) => rayMeetsLine(c.p('31'), gorgeGuide(c.p), c.p('29'), c.p('20')),
  },
  {
    id: 'H',
    part: 'forepart',
    book: 'H from 32 is 2in. The last dimension, which affects the width of lapel, is largely a matter of personal taste; the amount given will be about right for a jacket of this style and size.',
    reading:
      'Two inches on **along the same guide**, past the centre line — the **lapel\'s point**. The direction is the square\'s: 31, 32 and H are one straight line, and the plate draws 31→32 at 16.7°, within a degree of the 17.35° here, but 32→H at 22.5° — it turns 5.8° at 32 where this line runs straight. On the tailor\'s list. The book\'s own sentence marks it as style, which is why the gorge below H and the lapel edge from it are the two runs this draft leaves at "as shown". **Unlike MTOC there is no notch drawn here at all**: the gorge runs into the point, so NP is the tailor\'s rule and nothing else.',
    resolve: (c) => {
      const guide = gorgeGuide(c.p);
      return at(c.p('32').x + guide.x * H_FROM_32, c.p('32').y + guide.y * H_FROM_32);
    },
  },
  {
    id: 'D',
    part: 'forepart',
    book: 'D from 23 is 2¾in.; 33 from 21 is 1¼in. Draw crease line of lapel from 33 to D.',
    reading:
      'Down 23\'s vertical — the **foot of the crease line**, where the lapel breaks and the front edge starts being straight. MTOC\'s 41 does the same job and is placed the same way (out from the centre line and down from the chest line), at 1½in and 3in against 1½in and 2¾in here. Drawn 2.94in below the chest line.',
    resolve: (c) => down(c.p('23'), 2.75),
  },
  {
    id: '33',
    part: 'forepart',
    book: 'D from 23 is 2¾in.; 33 from 21 is 1¼in. Draw crease line of lapel from 33 to D.',
    reading:
      'The **head of the crease line**, 1¼in in front of 21 along the top line — the collar stand, stated as a distance from the neck point. MTOC states its own the same way and calls it that: *"N, which is the amount of the collar-stand from 24—in this case 1⅛in."* An eighth of an inch between the two books. Drawn 1.37in, level with 21.',
    resolve: (c) => right(c.p('21'), 1.25),
  },
  {
    id: 'NP',
    part: 'forepart',
    book: 'shape the gorge from 21 through 32 to H. Shape the edge of lapel from H to D, rounding slightly as shown.',
    reading:
      '**This repo\'s id, not the book\'s: the NOTCH** — where the collar\'s seam ends and the lapel\'s own edge begins. This page draws none: its gorge runs straight into the lapel point at H and the two edges meet there. The tailor\'s rule for a single-breasted coat fills the gap — *"the notch point is 1 5/8 in from the lapel edge"*, measured back along the gorge from the point. A slider, and a guess.',
    resolve: (c) => along(c.p('H'), c.p('32'), figureIn(FC_LOUNGE_LAPEL_FIGURES, 'notchBackFromPoint', c.t)),
  },
  {
    id: 'LB',
    part: 'forepart',
    book: 'Shape the edge of lapel from H to D, rounding slightly as shown.',
    reading:
      '**This repo\'s id, not the book\'s: the lapel edge\'s BELLY** — the fullest point of the round, where the edge runs parallel to its own H→D chord. Two figures put it there: how far down the roll (`lapel.ts#LAPEL_EDGE_FIGURES`, shared by every lapel here) and how much round (`frontEdgeBow`, measured off this plate at 0.35in). The edge is drawn straight off H into here and out of here into D.',
    resolve: (c) => lapelEdgeBelly(c.p('H'), c.p('D'), c.p('20'), figureIn(FC_LOUNGE_FIGURES, 'frontEdgeBow', c.t), c.t),
  },

  // -- the front edge below the waist -------------------------------------------
  {
    id: 'R',
    part: 'forepart',
    book: 'continue for the front edge through C, passing about 1in. from 29 and running into the bottom edge line.',
    reading:
      '**This repo\'s id, not the book\'s:** where the front edge crosses the **bottom line**, an inch behind 29. *"About 1in. from 29"* has to be read as a distance along that line rather than as a radius, and the engraving settles it: the drawn edge crosses the bottom line at 0.92in behind 29\'s dot. The one figure the book gives for the whole cutaway.',
    resolve: (c) => left(c.p('29'), 1),
  },
  {
    id: 'RH',
    part: 'forepart',
    book: '… and running into the bottom edge line.',
    reading:
      '**This repo\'s id, not the book\'s:** where the front edge stops rounding and becomes the hem — it *runs into* the bottom edge line, so it arrives along it rather than crossing it, and this is the point of tangency. The book gives no distance; the plate does, putting it about 2.1in behind the centre line, which is `frontRoundEnds`.',
    resolve: (c) =>
      onLineAtY(
        c.p('28'),
        c.p('30'),
        c.p('28').y + (c.p('20').x - figureIn(FC_LOUNGE_FIGURES, 'frontRoundEnds', c.t) - c.p('28').x) * hemSlopeOf(c.p),
      ),
  },

  // -- the pocket and the darts ---------------------------------------------------
  {
    id: 'L',
    part: 'forepart',
    book: 'L from 18 is ½in.; square down to M on the bottom edge.',
    reading: 'Half an inch **in front** of 18 on the chest line — MTOC\'s 36, same half inch off its own front of scye. Drawn 0.59in. It carries the vertical the pocket is placed on.',
    resolve: (c) => right(c.p('18'), 0.5),
  },
  {
    id: 'M',
    part: 'forepart',
    book: 'L from 18 is ½in.; square down to M on the bottom edge.',
    reading:
      'Where L\'s vertical meets the **bottom edge** — which is the sloping line 28→30, not the level bottom line, because the forepart\'s hem drops an inch to the front. Reading it as the bottom line instead would put the pocket a third of an inch high. MTOC\'s M is the same trap and the same answer.',
    resolve: (c) => onLineAtY(c.p('28'), c.p('30'), c.p('4').y) && at(c.p('L').x, hemYAt(c.p, c.p('L').x)),
  },
  {
    id: 'F',
    part: 'forepart',
    book: 'F from the back tack of the pocket is 1in.; G from F is 3¾in.',
    reading:
      'On the **pocket mouth**, an inch in front of its back end — the foot of the under-arm dart. Measured along the mouth, which slopes with the hem. The book letters the two dart feet and lets the mouth place them, which is neater than MTOC\'s arrangement, where both darts are dropped onto the mouth from axes fixed elsewhere.',
    resolve: (c) => alongMouth(pointsSoFar(c), F_FROM_BACK_TACK),
  },
  {
    id: 'G',
    part: 'forepart',
    book: 'F from the back tack of the pocket is 1in.; G from F is 3¾in. Draw a line from G to 31; this is the line for the front dart.',
    reading: 'Three and three quarter inches on along the mouth — the foot of the **front dart**, and the point its line is drawn from.',
    resolve: (c) => alongMouth(pointsSoFar(c), F_FROM_BACK_TACK + G_FROM_F),
  },
  {
    id: '34',
    part: 'forepart',
    book: 'The remaining amount of the waist "surplus" is ¾in.; of this, ½in. is taken out at 34 and ¼in. at 35.',
    reading:
      'Where the **under-arm dart** is at its widest: on its own axis E→F, at the waist line. The plate draws 34 on the waist line and this book, unlike MTOC, does not lift its darts above it. The ½in is stated; see `SIDE_SEAM_SHARE` for why ½ + ¼ is ⅙in more than the third the same paragraph leaves.',
    resolve: (c) => onLineAtY(c.p('E'), c.p('F'), c.p('2').y + DART_ABOVE_WAIST),
  },
  {
    id: '35',
    part: 'forepart',
    book: 'The remaining amount of the waist "surplus" is ¾in.; of this, ½in. is taken out at 34 and ¼in. at 35.',
    reading: 'Where the **front dart** is at its widest: on the line 31→G, at the waist line. ¼in, stated.',
    resolve: (c) => onLineAtY(c.p('31'), c.p('G'), c.p('2').y + DART_ABOVE_WAIST),
  },
];

/** The hem's slope, off two already-resolved points — used before the whole table exists. */
function hemSlopeOf(p: (id: FcJacketPointId) => Point): number {
  return (p('30').y - p('28').y) / (p('30').x - p('28').x);
}

/** The height of the bottom edge line at a given x. */
function hemYAt(p: (id: FcJacketPointId) => Point, x: number): number {
  return p('28').y + (x - p('28').x) * hemSlopeOf(p);
}

/**
 * The points F and G need — L, M, 28 and 30 — as a partial table, so `pocketMouth` can be
 * shared with the seams and the annotations rather than written out twice.
 */
function pointsSoFar(c: DraftCtx): FcJacketPoints {
  return {
    L: c.p('L'),
    M: c.p('M'),
    '28': c.p('28'),
    '30': c.p('30'),
  } as FcJacketPoints;
}

export interface DraftedFcJacket {
  readonly points: FcJacketPoints;
  readonly d: JacketDerived;
}

export function draftFcJacket(m: JacketMeasures, t?: SeamTuning): DraftedFcJacket {
  const d = deriveJacket(m);
  return { points: resolvePoints(FC_JACKET_POINTS, m, d, 'draftFcJacket', t), d };
}
