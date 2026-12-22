/**
 * The Jacket — **Savile Row Jacket Masterclass**, Lee Marsh — as a reviewable table of
 * points.
 *
 * One record per point: `book:` verbatim from the typed handout, `reading:` in plain
 * English, `resolve:` in code. `npm run draft:table -- srjm-jacket` prints them beside
 * the coordinates they produce. `docs/sources/srjm/README.md` has the handout whole.
 *
 * ---------------------------------------------------------------------------
 * THE FOURTH ENGLISH LOUNGE, THE SECOND WITH A SIDEBODY, AND A ⅜in SEAM
 * ---------------------------------------------------------------------------
 * Three body pieces a side — back, sidebody, forepart — like LAB's and unlike the two
 * Tailor and Cutter lounges, which fold the sidebody into an under-arm dart. The seam
 * is **⅜in, included in the block**, where every other English draft here runs ¼; the
 * front edge, hem, neck and back seam are net.
 *
 * Nine measures and no scale. The one division of a measure is *"6th of chest minus 1
 * inch"* at 29, and the handout works the arithmetic out in the text so there is no
 * doubt which chest: 39 ÷ 6 = 6½, less 1 = 5½.
 *
 * ---------------------------------------------------------------------------
 * THE PHOTOGRAPH IS NEARLY TO SCALE
 * ---------------------------------------------------------------------------
 * `docs/sources/srjm/jacket/draft.jpg` is a half-scale draft on dotted paper,
 * photographed close to square-on. Its frame is proved off its own construction lines
 * (five verticals across, six horizontals down) at 42.0 px/in across and 41.84 down, the
 * worst station 0.15in — so unlike LAB's, this plate goes UNDER the draft, and a shape
 * figure can be judged against it. It is still a pen drawing at half scale: a line is a
 * sixteenth wide, and it draws the hem at 29½ where the text says 30 and the measures 29.
 *
 * Ids are the handout's numerals. The letters are this repo's, for points the handout
 * uses without naming: `UA` and `FA`, the two 45° guide points for the armhole; `G`,
 * where the break line crosses line 3; `CS`, the collar-stand point; the dart's and
 * pocket's ends.
 */

import { BREAST_WELT_HEIGHT } from '../pockets';
import type { Point } from '../../geom/types';
import type { PointDef as GenericPointDef } from '../engine';
import { resolvePoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { lapelEdgeBelly } from '../lapel';
import { flatten } from '../../geom/path';
import { frontScye } from './jacketSeams';
import { along, at, dist, down, halfway, left, onLineAtY, rayMeetsLine, right, up } from '../bookGeometry';
import {
  SRJM_JACKET_EXAMPLE_MEASURES,
  SRJM_SEAM_ALLOWANCE,
  srjmJacketDerived,
  type SrjmJacketDerived,
  type SrjmJacketMeasures,
} from './srjmMeasures';

export type SrjmJacketPointId =
  // the frame and the back seam
  | '0' | '1' | '2' | '2X' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  // the back's neck, shoulder and scye
  | '10' | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '18S'
  // the back-to-sidebody seam
  | '7X' | '20X' | '23X' | '20' | '22' | '23' | '19' | '24'
  // the forepart's frame
  | '25' | '26' | '27' | '28' | '29' | '30' | '31' | '32' | '47' | '33' | '34' | '35' | '36'
  // the armhole's guides and its foot
  | 'UA' | 'FA' | '37' | '43'
  // the sidebody-to-forepart seam, and the front pitch, which is placed on the run built off it
  | '38' | '39' | '42' | '40' | '41' | '48' | '49' | 'FP'
  // the dart and the pockets
  | '50' | 'DB' | 'DF' | '47B' | '47F' | 'PF' | '51' | '52' | '53' | '52T' | '53T'
  // the front edge, break line and neck
  | '54' | '56' | '57' | '58' | 'CS' | 'G' | 'LP' | 'LB';

type PointDef = GenericPointDef<SrjmJacketPointId, SrjmJacketMeasures, SrjmJacketDerived>;
export type SrjmJacketPoints = Record<SrjmJacketPointId, Point>;

const A = SRJM_SEAM_ALLOWANCE;

// -- figures the handout states ------------------------------------------------

/** *"4-5  8 inch (seat line)"*. */
const WAIST_TO_SEAT = 8;
/** *"4-7  5/8 inch"* — the back seam's waist suppression. */
const BACK_SEAM_IN_AT_WAIST = 0.625;
/** *"From 2 Mark 1/8 for back curve"*. */
export const BACK_CURVE_OUT = 0.125;
/** *"11-16 ... Adding 5/8 easy"* — the back shoulder's ease over the front's. */
const SHOULDER_EASE = 0.625;
/** *"Complete ½ inch dart"* — the front dart's whole width. */
export const DART_WIDTH = 0.5;
/** *"Mark 2inch down below chest line for Top of dart"*. */
const DART_TOP_BELOW_CHEST = 2;
/** *"26-54 ... adding 1.1/4 inch. (button Rapp)"* and *"Mark 1.1/4 inch out from neck point"*. */
const WRAP = 1.25;
const COLLAR_STAND = 1.25;
/** *"54-57 4 inch; lower button position"*. */
const BUTTON_PITCH = 4;
/** *"28-58 2.5 inch"* — where the front's round leaves the hem. */
const FRONT_ROUND_FROM_28 = 2.5;
/** *"52-53 4.1/4 inch"* — the breast pocket's length. */
const BREAST_POCKET = 4.25;
/**
 * The breast pocket's depth, squared up from 52 and 53. **Not stated** — *"from 52 &
 * 53;draw Out breast pocket"* — and the photograph draws it 1in. A guess off the drawing.
 */
export const BREAST_POCKET_DEPTH = BREAST_WELT_HEIGHT;
/** The breast pocket's back edge kicks out toward the back by this at the top; the front edge is plumb. The tailor's rule. */
export const BREAST_POCKET_KICK = 0.125;

/**
 * The lapel's two figures, both read off the photograph, which is the only place this
 * lapel exists: how far the point stands behind the front edge's line, and how far the
 * edge bellies off its chord. `lapel.ts`'s shared rule places the belly.
 */
export const SRJM_JACKET_LAPEL_FIGURES: readonly SeamFigure[] = [
  {
    key: 'lapelPointIn',
    label: 'the lapel point, behind the front edge\'s line',
    value: 0.3,
    min: 0,
    max: 0.75,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The ink reaches line 3 about 0.3in behind the plumb line through 54 and 56',
  },
  {
    key: 'lapelEdgeRound',
    label: 'the lapel edge, round off its chord',
    value: 0.7,
    min: 0,
    max: 1,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The ink stands 0.65in in front of 54\'s line at its fullest, about two thirds of the way down from the point to 56 — a full "front shape pattern" round, where MTOC\'s plates measure 0.35 to 0.43',
  },
];

/** A 32-ligne button, as MTOC's and First Course's lounges take. Not stated. */
export const BUTTON_DIAMETER = 32 / 40;

/** The unit direction from `a` to `b`. */
function dirTo(a: Point, b: Point): Point {
  const d = dist(a, b);
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
}

/** Where the line through `a` and `b` is under `x`. */
function onLineAtX(a: Point, b: Point, x: number): Point {
  const t = (x - a.x) / (b.x - a.x);
  return { x, y: a.y + t * (b.y - a.y) };
}

/** The **hem line**, *"join 28-24"* — it drops 1in toward the front. Where it is under `x`. */
export function hemAt(p: SrjmJacketPoints, x: number): Point {
  return onLineAtX(p['24'], p['28'], x);
}

/** The front dart as its lens: 50, ¼ either side of the waist, ¼ either side of 47. */
export function frontDartRing(p: SrjmJacketPoints): readonly Point[] {
  return [p['50'], p['DB'], p['47B'], p['47F'], p['DF'], p['50']];
}

/** The two front buttons: 26 on the waist, and 4in below it. */
export function frontButtons(p: SrjmJacketPoints): readonly Point[] {
  return [p['26'], down(p['26'], BUTTON_PITCH)];
}

export const SRJM_JACKET_POINTS: readonly PointDef[] = [
  // -- the frame ---------------------------------------------------------------
  {
    id: '0',
    part: 'frame',
    book: 'Square both ways from 0',
    reading: 'The origin, at the top of the back construction line. The draft builds downward; every y below is negative.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'frame',
    book: '0-1. Scye depth plus 3/8 inch; square across.',
    reading: 'The **chest line** — the taken scye depth plus one seam, 9⅞in on the worked figure.',
    resolve: (c) => down(c.p('0'), c.d.chestLine),
  },
  {
    id: '2',
    part: 'frame',
    book: '0-2. ½ measurement 0-1; square across. From 2 Mark 1/8 for back curve',
    reading: 'Half way down to the chest line. The back seam bows ⅛in out — behind the construction line, over the blades — here; 2X is that mark.',
    resolve: (c) => down(c.p('0'), c.d.chestLine / 2),
  },
  {
    id: '2X',
    part: 'back',
    book: 'From 2 Mark 1/8 for back curve ... Complete back seam line including the 1/8 curve out from Mark 2.',
    reading: '⅛in **behind** 2 — out of the block, the way a back seam is rounded over the blades to give them room. The photograph draws it so: between lines 3 and 2 the seam runs a sixth of an inch behind the construction line and is back on it by the chest line. Read forward at first, which would have taken blade room away — mistakes.md.',
    resolve: (c) => left(c.p('2'), BACK_CURVE_OUT),
  },
  {
    id: '3',
    part: 'frame',
    book: '0-3. ¼ scye depth; square across.',
    reading: 'The **3 line**, a quarter of the scye depth down — 2⅜in. Above 2, not below it: the handout numbers the lines in the order it draws them. It carries 14 and 34, and the gorge ends on it.',
    resolve: (c) => down(c.p('0'), c.m.scyeDepth / 4),
  },
  {
    id: '4',
    part: 'frame',
    book: '0-4. Back neck to waist; square across.',
    reading: 'The **waist line**, the back neck to waist measure down from 0.',
    resolve: (c) => down(c.p('0'), c.m.backNeckToWaist),
  },
  {
    id: '5',
    part: 'frame',
    book: '4-5  8 inch (seat line); square across.',
    reading: 'The **seat line**, a flat 8in below the waist — as LAB and First Course place theirs.',
    resolve: (c) => down(c.p('4'), WAIST_TO_SEAT),
  },
  {
    id: '6',
    part: 'frame',
    book: '0-6 Jacket length;30 inch square across.',
    reading: 'The **hem line** at the back. The measures list says 29 and the step says 30; the measure is used and the inch is on the list. The photograph draws 29½.',
    resolve: (c) => down(c.p('0'), c.m.jacketLength),
  },
  // -- the back seam -----------------------------------------------------------
  {
    id: '7',
    part: 'back',
    book: '4-7  5/8 inch square down to 8 and 9; join 7-1 to Complete back seam line including the 1/8 curve out from Mark 2.',
    reading: 'The back seam at the waist, ⅝in **forward** of 4. From here the seam is plumb to the hem and runs up to 1 with ⅛in taken in 3in above 7 (see the seams file).',
    resolve: (c) => right(c.p('4'), BACK_SEAM_IN_AT_WAIST),
  },
  {
    id: '8',
    part: 'back',
    book: '4-7  5/8 inch square down to 8 and 9',
    reading: 'Under 7 on the seat line.',
    resolve: (c) => at(c.p('7').x, c.p('5').y),
  },
  {
    id: '9',
    part: 'back',
    book: '4-7  5/8 inch square down to 8 and 9',
    reading: 'Under 7 on the hem line — the back seam\'s foot.',
    resolve: (c) => at(c.p('7').x, c.p('6').y),
  },
  // -- the back's neck and shoulder --------------------------------------------
  {
    id: '10',
    part: 'back',
    book: '0-10 ¼ neck size minus 3/8 inch; square up.',
    reading: 'The back neck width along the top line: 3⅜in on a 15in neck. A construction point; 11 is above it.',
    resolve: (c) => right(c.p('0'), c.m.neckSize / 4 - A),
  },
  {
    id: '11',
    part: 'back',
    book: '10-11 7/8 inch; draw in neck curve.',
    reading: 'The back neck point, ⅞in above 10. The neck curve runs 0 → 11 and the shoulder leaves from here.',
    resolve: (c) => up(c.p('10'), 0.875),
  },
  {
    id: '12',
    part: 'back',
    book: '1-12. half back plus 3/8 inch; square up to 13 and 14.',
    reading: 'The across-back point on the chest line, 8⅞in from 1. Its vertical carries 13, 14, 15 and 17.',
    resolve: (c) => right(c.p('1'), c.m.halfBack + A),
  },
  {
    id: '13',
    part: 'back',
    book: '1-12. half back plus 3/8 inch; square up to 13 and 14.',
    reading: 'Above 12 on the 2 line. **The back pitch**: *"Mark Back pitch on 13(BP)"*.',
    resolve: (c) => at(c.p('12').x, c.p('2').y),
  },
  {
    id: '14',
    part: 'back',
    book: '1-12. half back plus 3/8 inch; square up to 13 and 14.',
    reading: 'Above 12 on the 3 line. The line 32 → 14 is the front shoulder\'s guide.',
    resolve: (c) => at(c.p('12').x, c.p('3').y),
  },
  {
    id: '15',
    part: 'back',
    book: '14-15. 1.1/4 inch.',
    reading: '1¼in **above** 14, on the same vertical — the photograph draws it straight up. The back shoulder line runs 11 → 15 and on to 16.',
    resolve: (c) => up(c.p('14'), 1.25),
  },
  {
    id: '16',
    part: 'back',
    book: '11-16. Now complete correct shoulder length Adding 5/8 easy throught 11-15. Example shoulder 6 inch with added easy= 6.5/8 Then complete back armhole from 18 join to 13-16.',
    reading: 'The back shoulder point: on the line 11 → 15 produced, 6⅝in from 11 — the shoulder measure plus ⅝in of ease. It lands a little in front of 15.',
    resolve: (c) => along(c.p('11'), c.p('15'), c.m.shoulder + SHOULDER_EASE),
  },
  {
    id: '17',
    part: 'back',
    book: '12-17. ¼ armhole depth minus 3/8 inch. 17-18 is 3/8 inch',
    reading: 'Up 12\'s vertical, a quarter of the scye depth less ⅜ — 2in on the worked figure. A construction mark that places 18: the photograph draws the back\'s armhole leaving 12\'s vertical below 13 and arriving at 18, not at 17.',
    resolve: (c) => up(c.p('12'), c.m.scyeDepth / 4 - A),
  },
  {
    id: '18',
    part: 'back',
    book: '17-18 is 3/8 inch ... make a step of 3/8 inch at 18.',
    reading: '⅜in **forward** of 17. Where the back\'s armhole arrives — *"complete back armhole from 18 join to 13-16"* — and the top of both side seams, the back\'s (18, 23, 24) and the sidebody\'s (18, 20, 19).',
    resolve: (c) => right(c.p('17'), A),
  },
  {
    id: '18S',
    part: 'sidebody',
    book: 'Draw in armhole shape; make a step of 3/8 inch at 18.',
    reading: 'This repo\'s id: the step\'s far end, ⅜in **forward** of 18 on the same level. The photograph draws the level bar running from 17 through 18 to here, and the underarm curve leaving from here, not from 18 — the sidebody\'s armhole starts one allowance in front of where the back\'s ends, the allowance made visible, as MTOC\'s and LAB\'s steps are.',
    resolve: (c) => right(c.p('18'), A),
  },
  // -- the back-to-sidebody seam -----------------------------------------------
  {
    id: '20',
    part: 'sidebody',
    book: '18-20 square down to waistline for 20.',
    reading: 'Under 18 on the waist line — the sidebody\'s back edge at the waist.',
    resolve: (c) => at(c.p('18').x, c.p('4').y),
  },
  {
    id: '22',
    part: 'back',
    book: '12-22. 1 inch; square down to waistline for 23 and hem line to Mark19.',
    reading: '1in **behind** 12 on the chest line. A construction point: its vertical carries 23 and 19.',
    resolve: (c) => left(c.p('12'), 1),
  },
  {
    id: '23',
    part: 'back',
    book: '12-22. 1 inch; square down to waistline for 23',
    reading: 'Under 22 on the waist line — the back\'s side seam at the waist. 1⅜in behind 20, and that gap is what the seam takes in at the waist.',
    resolve: (c) => at(c.p('22').x, c.p('4').y),
  },
  {
    id: '7X',
    part: 'back',
    book: 'Mark up 3 inches from from 7. Then mark in 1/8 of inch',
    reading: '⅛in forward of the 7–1 guide at the level 3in above 7.',
    resolve: (c) => right(onLineAtY(c.p('7'), c.p('1'), c.p('7').y + 3), 0.125),
  },
  {
    id: '23X',
    part: 'back',
    book: 'Mark up 1 inch from 23. Then mark in 1/8 inch.',
    reading: '⅛in behind the 23–18 guide at the level 1in above 23.',
    resolve: (c) => left(onLineAtY(c.p('23'), c.p('18'), c.p('23').y + 1), 0.125),
  },
  {
    id: '20X',
    part: 'sidebody',
    book: 'Mark up 1 inch from from 20. Then mark in 1/8 inch.',
    reading: '⅛in forward of the vertical 20–18 at the level 1in above 20.',
    resolve: (c) => right(up(c.p('20'), 1), 0.125),
  },
  {
    id: '19',
    part: 'sidebody',
    book: '... and hem line to Mark19.',
    reading: 'Under 22 on the hem line — the sidebody\'s back edge at the hem (*"back seam of side body 18,20,19"*).',
    resolve: (c) => at(c.p('22').x, c.p('6').y),
  },
  {
    id: '24',
    part: 'back',
    book: 'mark ½ inch out to 24',
    reading: '½in **forward** of 19 on the hem line — the back\'s side seam at the hem (*"back seam 18,23,24"*), and where the front hem line starts: *"join 28-24"*.',
    resolve: (c) => right(c.p('19'), 0.5),
  },
  // -- the forepart's frame ----------------------------------------------------
  {
    id: '25',
    part: 'forepart',
    book: '1-25. ½ chest plus 3 inch ½ chest ease; square down to 26 and 27.',
    reading: 'The **centre front** on the chest line: 22½in from 1 on a 39in chest — half the chest and half the stated 6in ease.',
    resolve: (c) => right(c.p('1'), c.d.halfChestWithEase),
  },
  {
    id: '26',
    part: 'forepart',
    book: '1-25 ... square down to 26 and 27.',
    reading: 'Under 25 on the waist line. The **top button** sits here.',
    resolve: (c) => at(c.p('25').x, c.p('4').y),
  },
  {
    id: '27',
    part: 'forepart',
    book: '1-25 ... square down to 26 and 27.',
    reading: 'Under 25 on the hem line.',
    resolve: (c) => at(c.p('25').x, c.p('6').y),
  },
  {
    id: '28',
    part: 'forepart',
    book: '27-28. 1 inch; join 28-24',
    reading: '1in **below** 27 — the photograph draws it straight down. The hem line 28 → 24 drops an inch toward the front.',
    resolve: (c) => down(c.p('27'), 1),
  },
  {
    id: '29',
    part: 'forepart',
    book: '12-29 6th of chest minus 1 inch; square up 7/8 inch to 30. Example: 39 chest Divided by 6=6.1/2 minus 1 inch= 5.1/2 Then Mark 12-29',
    reading: 'The front of scye on the chest line, 5½in in front of 12. A construction point: the armhole passes above it (30) and behind it (37).',
    resolve: (c) => right(c.p('12'), c.m.chest / 6 - 1),
  },
  {
    id: '30',
    part: 'forepart',
    book: '12-29 ... square up 7/8 inch to 30.',
    reading: '⅞in above 29. The armhole passes through it; 34 → 30 is the front scye\'s guide.',
    resolve: (c) => up(c.p('29'), 0.875),
  },
  {
    id: '31',
    part: 'forepart',
    book: '29-31. ½ measurement 29-25 minus 3/8 inch. Square up to 32 Neck point & Square Down below waist line 3 inch to Mark 47.',
    reading: 'Half way from 29 to 25, less ⅜ — 3 11/16in in front of 29. Its vertical carries the neck point 32 and the dart\'s line down to 47.',
    resolve: (c) => right(c.p('29'), dist(c.p('29'), c.p('25')) / 2 - A),
  },
  {
    id: '32',
    part: 'forepart',
    book: '29-31 ... Square up to 32 Neck point',
    reading: 'The **neck point**, plumb above 31 on the top line.',
    resolve: (c) => at(c.p('31').x, c.p('0').y),
  },
  {
    id: '47',
    part: 'forepart',
    book: '29-31 ... Square Down below waist line 3 inch to Mark 47.',
    reading: '3in below the waist on 31\'s vertical. The **pocket line** is at this height, and the dart dies on it.',
    resolve: (c) => at(c.p('31').x, c.p('4').y - 3),
  },
  {
    id: '33',
    part: 'forepart',
    book: 'Now Join 32 to 14. 32-33. Shoulder 6 inch Square down 3/8 inch to. 34.',
    reading: '6in from 32 along the line 32 → 14 — the shoulder measure with no ease. A guide: 34 is squared down from it.',
    resolve: (c) => along(c.p('32'), c.p('14'), c.m.shoulder),
  },
  {
    id: '34',
    part: 'forepart',
    book: '32-33. Shoulder 6 inch Square down 3/8 inch to. 34. Join 34 to 30. Join 34 to 32 with a slight curve.',
    reading: 'The **front shoulder point**, ⅜in plumb below 33 — "square down" is plumb everywhere else in this text. The front shoulder is 32 → 34 with a slight curve; 34 → 30 is the front scye\'s guide.',
    resolve: (c) => down(c.p('33'), A),
  },
  {
    id: '35',
    part: 'forepart',
    book: '30-35. 3rd measurement 30-34; 35-36 is 5/8 inch.',
    reading: 'A third of the way from 30 up the guide to 34. A construction point.',
    resolve: (c) => along(c.p('30'), c.p('34'), dist(c.p('30'), c.p('34')) / 3),
  },
  {
    id: '36',
    part: 'forepart',
    book: '35-36 is 5/8 inch.',
    reading: '⅝in **out** from 35 — square off the guide, toward the front, where the photograph puts it. The front scye passes through 36.',
    resolve: (c) => {
      const d = dirTo(c.p('30'), c.p('34'));
      return at(c.p('35').x + 0.625 * d.y, c.p('35').y - 0.625 * d.x);
    },
  },
  // -- the armhole's guides and its foot ---------------------------------------
  {
    id: 'UA',
    part: 'sidebody',
    book: 'Mark 1.3/4inc at 45 degrees angle from point 12 to help with angle guideline',
    reading: 'This repo\'s id. 1¾in from 12 on the 45° diagonal up and forward — the underarm curve passes through it on its way down from 18.',
    resolve: (c) => at(c.p('12').x + 1.75 / Math.SQRT2, c.p('12').y + 1.75 / Math.SQRT2),
  },
  {
    id: 'FA',
    part: 'forepart',
    book: '... and ½ inch out from 29. This will help create armhole curve guideline.',
    reading: 'This repo\'s id. ½in from 29 on the 45° diagonal up and **back**, between 30 and 37 — the front scye passes through it as it turns down onto the chest line.',
    resolve: (c) => at(c.p('29').x - 0.5 / Math.SQRT2, c.p('29').y + 0.5 / Math.SQRT2),
  },
  {
    id: '37',
    part: 'sidebody',
    book: '29-37. 1.1/8 inch; square down to waistline 38 and then hemline 39.',
    reading: '1⅛in **behind** 29 on the chest line. Where the armhole leaves the chest line for the front, where the sidebody\'s front edge starts, and the vertical the sidebody-to-forepart seam is built on.',
    resolve: (c) => left(c.p('29'), 1.125),
  },
  {
    id: '43',
    part: 'forepart',
    book: 'Add seam on 37 Mark 43.',
    reading: '⅜in **behind** 37 on the chest line, where the photograph puts it — the forepart\'s back edge at the chest. Its ⅜ overlaps the sidebody\'s edge; see the open list.',
    resolve: (c) => left(c.p('37'), A),
  },
  // -- the sidebody-to-forepart seam -------------------------------------------
  {
    id: '38',
    part: 'forepart',
    book: '29-37 ... square down to waistline 38',
    reading: 'Under 37 on the waist line. A construction point: 40 and 41 are placed off it.',
    resolve: (c) => at(c.p('37').x, c.p('4').y),
  },
  {
    id: '39',
    part: 'sidebody',
    book: '29-37 ... and then hemline 39.',
    reading: 'Under 37 on the hem line 28 → 24 — the sidebody\'s front corner at the hem.',
    resolve: (c) => onLineAtX(c.p('24'), c.p('28'), c.p('37').x),
  },
  {
    id: '42',
    part: 'forepart',
    book: '39-42. Mark 3/8 inch. Back from 39 for 42 Mark',
    reading: '⅜in back from 39 along the hem line — the forepart\'s back corner at the hem.',
    resolve: (c) => along(c.p('39'), c.p('24'), A),
  },
  {
    id: '40',
    part: 'sidebody',
    book: 'From 38 Mark up 1inch then Mark ½ inch in on left side Mark 40',
    reading: '1in above the waist and ½in **behind** 37\'s vertical — the sidebody\'s front edge at its narrowest (*"Side body seam from 37, ½ inch in to 40 - 48"*).',
    resolve: (c) => at(c.p('38').x - 0.5, c.p('38').y + 1),
  },
  {
    id: '41',
    part: 'forepart',
    book: '... and 3/8 inch out on right side of 38 Mark 41',
    reading: '1in above the waist and ⅜in **in front of** 37\'s vertical — the forepart\'s back edge (*"43-41-49"*). ⅞in in front of 40: the two edges stand apart here, which is the waist suppression the seam takes.',
    resolve: (c) => at(c.p('38').x + A, c.p('38').y + 1),
  },
  {
    id: '48',
    part: 'sidebody',
    book: 'Square across to 37 line from 47 to mark 48.',
    reading: 'On 37\'s vertical at the pocket line — the sidebody\'s front edge there and the start of the lower forepart curve to 42.',
    resolve: (c) => at(c.p('37').x, c.p('47').y),
  },
  {
    id: '49',
    part: 'forepart',
    book: 'Mark ½ inch pass 48 to 49.',
    reading: '½in **behind** 48 on the pocket line — the forepart\'s back edge there, and the back end of the hip pocket.',
    resolve: (c) => left(c.p('48'), 0.5),
  },
  {
    id: 'FP',
    part: 'forepart',
    book: 'Mark Front pitch (FP) ¼ inch up from chest line.',
    reading: 'The **front pitch**: on the front scye where it stands ¼in above the chest line, walked down from 34 on the drawn run itself — jacketSeams builds it from the points already placed — not on a chord. Marked, and what the sleeve\'s 0 → 1 is measured from.',
    resolve: (c) => {
      const y = c.p('1').y + 0.25;
      const run = frontScye(pointsSoFar(c), c.t);
      const pts = flatten({ start: c.p('34'), segments: run.segments }, 0.002);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]!;
        const b = pts[i]!;
        if (a.y >= y && b.y <= y) return at(a.x + ((a.y - y) / (a.y - b.y)) * (b.x - a.x), y);
      }
      throw new Error('srjm jacket: the front scye never stands 1/4in above the chest line');
    },
  },
  // -- the dart and the pockets ------------------------------------------------
  {
    id: '50',
    part: 'forepart',
    book: 'Complete dart Mark 2inch down below chest line for Top of dart for 50. Complete ½ inch dart.',
    reading: 'The dart\'s top, 2in below the chest line on 31\'s vertical.',
    resolve: (c) => at(c.p('31').x, c.p('1').y - DART_TOP_BELOW_CHEST),
  },
  {
    id: 'DB',
    part: 'forepart',
    book: 'Complete ½ inch dart.',
    reading: 'The dart\'s back leg at the waist, ¼in behind 31\'s vertical.',
    resolve: (c) => at(c.p('31').x - DART_WIDTH / 2, c.p('4').y),
  },
  {
    id: 'DF',
    part: 'forepart',
    book: 'Complete ½ inch dart.',
    reading: 'The dart\'s front leg at the waist, ¼in in front of 31\'s vertical.',
    resolve: (c) => at(c.p('31').x + DART_WIDTH / 2, c.p('4').y),
  },
  {
    id: '47B',
    part: 'forepart',
    book: '(the dart is drawn parallel-sided from the waist down to the pocket line)',
    reading: 'The dart\'s back leg on the pocket line, ¼in behind 47 — the photograph draws the legs parallel below the waist, as LAB\'s are.',
    resolve: (c) => left(c.p('47'), DART_WIDTH / 2),
  },
  {
    id: '47F',
    part: 'forepart',
    book: 'Extend from 47 front pocket line ¼ pass ½ inch dart front to complete pocket line.',
    reading: 'The dart\'s front leg on the pocket line, ¼in in front of 47.',
    resolve: (c) => right(c.p('47'), DART_WIDTH / 2),
  },
  {
    id: 'PF',
    part: 'forepart',
    book: 'Extend from 47 front pocket line ¼ pass ½ inch dart front to complete pocket line.',
    reading: 'The hip pocket\'s front end, ¼in in front of the dart\'s front leg. The mouth runs from 49 to here along the pocket line.',
    resolve: (c) => right(c.p('47F'), 0.25),
  },
  {
    id: '51',
    part: 'forepart',
    book: '29-51 1.1/4 inch; mark up1 inch to 52.',
    reading: '1¼in in front of 29 on the chest line. A construction point for the breast pocket.',
    resolve: (c) => right(c.p('29'), 1.25),
  },
  {
    id: '52',
    part: 'forepart',
    book: '29-51 1.1/4 inch; mark up1 inch to 52.',
    reading: '1in above 51 — the breast pocket\'s back end.',
    resolve: (c) => up(c.p('51'), 1),
  },
  {
    id: '53',
    part: 'forepart',
    book: '52-53 4.1/4 inch, Angle to chest line.',
    reading: 'The breast pocket\'s front end: 4¼in from 52, on the chest line — so the mouth slopes down an inch over its length, toward the front.',
    resolve: (c) => {
      const dy = c.p('52').y - c.p('1').y;
      return at(c.p('52').x + Math.sqrt(BREAST_POCKET ** 2 - dy * dy), c.p('1').y);
    },
  },
  {
    id: '52T',
    part: 'forepart',
    book: 'from 52 & 53;draw Out breast pocket.',
    reading: 'The pocket\'s back top corner: the drawn depth — 1in, not stated — plumb above 52, and the back edge kicked out ⅛in toward the back at the top. The tailor\'s: the pocket\'s sides are not squared off the sloping mouth.',
    resolve: (c) => at(c.p('52').x - BREAST_POCKET_KICK, c.p('52').y + BREAST_POCKET_DEPTH),
  },
  {
    id: '53T',
    part: 'forepart',
    book: 'from 52 & 53;draw Out breast pocket.',
    reading: 'The pocket\'s front top corner: the drawn depth plumb above 53 — the front edge is dead vertical.',
    resolve: (c) => up(c.p('53'), BREAST_POCKET_DEPTH),
  },
  // -- the front edge, break line and neck -------------------------------------
  {
    id: '54',
    part: 'forepart',
    book: '26-54 Square out from 26 to 54 Button position adding 1.1/4 inch. (button Rapp)',
    reading: 'The **front edge** at the waist, 1¼in of wrap in front of 26. The edge is plumb through it to the hem.',
    resolve: (c) => right(c.p('26'), WRAP),
  },
  {
    id: '56',
    part: 'forepart',
    book: 'Then Square up 3/8 inch for 56 Top break line position & square down front edge to hem.',
    reading: '⅜in above 54 on the front edge — the foot of the break line.',
    resolve: (c) => up(c.p('54'), A),
  },
  {
    id: '57',
    part: 'forepart',
    book: '54-57 4 inch; lower button position square in to front edge Mark 57.',
    reading: '4in below 54 on the front edge, level with the lower button. The front\'s round starts here.',
    resolve: (c) => down(c.p('54'), BUTTON_PITCH),
  },
  {
    id: '58',
    part: 'forepart',
    book: '28-58 2.5 inch; join 57-58 with curve ruler and front shape pattern.',
    reading: '2½in **back** from 28 along the hem line — where the front\'s round leaves the hem. The photograph draws it so.',
    resolve: (c) => along(c.p('28'), c.p('24'), FRONT_ROUND_FROM_28),
  },
  {
    id: 'CS',
    part: 'forepart',
    book: 'Mark 1.1/4 inch out from neck point shoulder angle. Draw Break line to 56 from collar stand neck point 1.1/4.',
    reading: 'The **collar stand point**: 1¼in past 32 on the shoulder line 34 → 32 produced. The break line is CS → 56.',
    resolve: (c) => along(c.p('34'), c.p('32'), dist(c.p('34'), c.p('32')) + COLLAR_STAND),
  },
  {
    id: 'G',
    part: 'forepart',
    book: 'Complete neck curve from across Scye line 3 crossing over to break line.',
    reading: 'This repo\'s id: where the break line crosses the 3 line — the **notch**. The gorge runs from 32 to here, *"crossing over to break line"*, and the lapel\'s top edge runs level from here along line 3 to the front edge at LP. The photograph draws that top edge heavy on line 3.',
    resolve: (c) => rayMeetsLine(c.p('CS'), dirTo(c.p('CS'), c.p('56')), c.p('3'), halfway(c.p('3'), c.p('14'))),
  },
  {
    id: 'LP',
    part: 'forepart',
    book: '(the front edge is drawn on up from 56 to line 3, and the lapel\'s top edge along line 3 back to the break line)',
    reading: 'This repo\'s id: the **lapel point**, on line 3, a read 0.3in behind the plumb line through 54 and 56. The handout states no lapel; the photograph draws one — the edge rolling out from 56 to here and the top edge along line 3 to G — and the point is read off it.',
    resolve: (c) => at(c.p('54').x - figureIn(SRJM_JACKET_LAPEL_FIGURES, 'lapelPointIn', c.t), c.p('3').y),
  },
  {
    id: 'LB',
    part: 'forepart',
    book: '(the lapel\'s edge is drawn rounded from 56 up to the point)',
    reading: 'This repo\'s id: the belly of the lapel\'s edge, the fullest point of its round, placed by `lapel.ts`\'s shared rule — the same way every other lapel here is drawn — at the read round off the chord LP → 56.',
    resolve: (c) => lapelEdgeBelly(c.p('LP'), c.p('56'), c.p('31'), figureIn(SRJM_JACKET_LAPEL_FIGURES, 'lapelEdgeRound', c.t), c.t),
  },
];

/**
 * The resolved points so far, as the record `jacketSeams` wants. Only FP asks, and every
 * point the front scye is built on precedes it in the table; a missing one throws there.
 */
function pointsSoFar(c: { p: (id: SrjmJacketPointId) => Point }): SrjmJacketPoints {
  return new Proxy({} as SrjmJacketPoints, { get: (_, id) => c.p(id as SrjmJacketPointId) });
}

export interface DraftedSrjmJacket {
  readonly points: SrjmJacketPoints;
  readonly derived: SrjmJacketDerived;
}

export function draftSrjmJacket(m: SrjmJacketMeasures = SRJM_JACKET_EXAMPLE_MEASURES, t?: SeamTuning): DraftedSrjmJacket {
  const derived = srjmJacketDerived(m);
  const points = resolvePoints(SRJM_JACKET_POINTS, m, derived, 'draftSrjmJacket', t) as SrjmJacketPoints;
  return { points, derived };
}
