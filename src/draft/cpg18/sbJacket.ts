/**
 * The S.B. Jacket, Button Three — Pocket CPG, 18th edition, Diagram 14, pp. 38–39 — as a
 * reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as the 18th prints it, `reading:` in plain
 * English, `resolve:` in code. `npm run draft:table -- cpg18-sb-jacket` prints them
 * beside the coordinates they produce.
 *
 * ---------------------------------------------------------------------------
 * THE PAGE AND THE PLATE
 * ---------------------------------------------------------------------------
 * The 18th reprints the 17th's text for this draft word for word but for two places:
 * "28 from 27 equals ½in., shape front shoulder", where the 17th prints "26 from 27" (26
 * is the back's shoulder point, so only the 18th's sentence places a point), and
 * "tapering off at the seam" for "off of the seam". The engraving is the 17th's block;
 * the plate on file is the 17th's 600 dpi scan of it, framed from its own construction
 * lines (`docs/sources/cpg/diagram-14-sb-jacket/diagram-14-frame.json`): 73.4 px/in
 * across, 76.1 down, the waist and seat lines drawn about 0.2in high against the O-to-4
 * span. So a drawn distance here is a reading to a fifth of an inch, not evidence; every
 * figure below that comes off the plate says so and is a slider.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**. The origin is the book's **O**, the nape, at the top of the
 * back construction line; the draft builds downward, so every y below the top line is
 * negative. x runs from the centre back toward the front.
 *
 *     10 . . . . . . the back neck point        ¾in above the top line
 *     O, 9, 20, 40, 44 the top line
 *     1, A, 11–14, 19, 21, 37 the chest line  ½ scale below O
 *     2, 5, 15, 31–34, 38 the waist line     waist length + a seam below O
 *     3, 6, 16, 33, 35  the seat line          9in below the waist
 *     4, 17, 36 . . . . the bottom line        full length + a seam below O
 *
 * ---------------------------------------------------------------------------
 * ONE SCALE
 * ---------------------------------------------------------------------------
 * "Scale equals one-third of chest plus 6 ins." — `JacketDerived.workingScale`, the
 * same figure MTOC's Ch X calls working scale. Every "scale" below is that one; the
 * chest measure itself is named where the page names it ("half chest", "one-fourth of
 * chest").
 */

import type { Point } from '../../geom/types';
import { deriveJacket, type JacketDerived, type JacketMeasures } from '../jacketMeasures';
import { along, at, dist, down, halfway, left, normalTo, rayMeetsLine, right, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type SbJacketPointId =
  | 'O' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20'
  | '21' | '22' | '23' | '24' | '25' | '26' | '27' | '28' | '29' | '30'
  | '31' | '32' | '33' | '34' | '35' | '36' | '37' | '38' | '39' | '40'
  | '41' | '42' | '43' | '44' | '45' | 'A' | 'B' | 'C' | 'D' | 'P'
  // This repo's ids, for places the plate draws and the page does not letter.
  | 'SB' | 'BB' | 'CB' | 'GN' | 'LP' | 'FW' | 'FS' | 'FH' | 'UC' | 'FC' | 'FT';

export type DraftCtx = GenericDraftCtx<SbJacketPointId, JacketMeasures, JacketDerived>;
export type PointDef = GenericPointDef<SbJacketPointId, JacketMeasures, JacketDerived>;
export type SbJacketPoints = GenericDraftPoints<SbJacketPointId>;

/**
 * The book's worked example: *"Measures.—36 chest, 33 waist, 38 seat, 16¾ waist length,
 * 29 full length."* The page's "waist length" is `naturalWaist`, nape to waist. The
 * across-back and the sleeve's two lengths are not on this page and not read; they are
 * carried at the other lounges' values so the coats lie on one set of numbers.
 */
export const SB_JACKET_EXAMPLE_MEASURES: JacketMeasures = {
  chest: 36,
  waist: 33,
  seat: 38,
  naturalWaist: 16.75,
  fullLength: 29,
  xBack: 7.75,
  toElbow: 21,
  toCuff: 32,
};

/** "a seam" wherever the page adds one to a length: this book's ¼in. */
const SEAM = 0.25;

// -- the figures the plate settles and the page does not ------------------------

export const SB_JACKET_POINT_FIGURES: readonly SeamFigure[] = [
  {
    key: 'sideSeamTopAboveChest',
    label: '30, above the chest line',
    value: 1.9,
    min: 1,
    max: 3,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"30 equals ½in. for two seams at top of sideseam" gives 30 its offset from the back\'s line and not its height. The plate draws the dot and the level step to it 1.92in above the chest line',
  },
  {
    key: 'breakAboveWaist',
    label: '43, the break and top button, above the waist',
    value: 3.5,
    min: 2.5,
    max: 5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"Add 1¼ins. for the front edge at 43 … allowing for the centre button to come in the waist" places 43 across and not down. Drawn 3.5in above the drawn waist line (3.7 against the frame); the button pitch follows from it',
  },
  {
    key: 'frontCutAhead13',
    label: 'The front cut 39, in front of 13',
    value: 2.25,
    min: 1,
    max: 3.5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"Mark the front cut at 39, suppressing ¼in." and no position. Drawn 2.25in in front of 13 at the waist',
  },
  {
    key: 'frontCutTopAboveWaist',
    label: 'The front cut\'s head, above the waist',
    value: 3.7,
    min: 2,
    max: 5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Drawn 3.7in above the drawn waist line. Its foot is drawn level with the under-arm cut\'s, 1in above the pocket mouth, and is taken there',
  },
  {
    key: 'lapelPointOut',
    label: 'The lapel point, in front of the 14–15 line',
    value: 1.9,
    min: 1.25,
    max: 2.75,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"complete shape of lapel" — style. Drawn 1.92in in front of the 14 line',
  },
  {
    key: 'lapelPointBelow41',
    label: 'The lapel point, below 41',
    value: 0.7,
    min: 0,
    max: 1.5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Drawn 0.68in below 41: the lapel\'s top edge runs down and forward from the notch',
  },
  {
    key: 'frontEdgeAtSeat',
    label: 'The front edge at the seat line, in front of 16',
    value: 0.8,
    min: 0,
    max: 1.25,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The drawn edge, row by row: 1.60in in front of the 14 line at 43, 1.46 at the waist, 1.34 two inches below the seat line\'s 4in above it, 0.80 at the seat line, 0.18 three inches below it. The page puts it 1¼in out at 43 and says no more',
  },
  {
    key: 'frontRoundBehind18',
    label: 'Where the front round meets the hem, behind 18',
    value: 1.6,
    min: 0.5,
    max: 3,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The drawn edge crosses the 17–18 line 0.4in above the bottom line and comes on down and back into the hem 1.6in behind 18',
  },
];

const fig = (key: string, t: SeamTuning | undefined): number => figureIn(SB_JACKET_POINT_FIGURES, key, t);

// -- what the page gives for the cuts, the pocket and the buttons ----------------

/** "Make pocket 6½ins. in length." */
export const POCKET_LENGTH = 6.5;
/** "Mark the front cut at 39, suppressing ¼in." */
export const FRONT_CUT_WIDTH = 0.25;
/** A jacket button, as the other lounges draw it. */
export const BUTTON_DIAMETER = 0.75;

/** The under-arm cut's width at the waist: "the remaining one-third of 31 to 15". */
export function underArmCutWidth(p: SbJacketPoints): number {
  return dist(p['31'], p['15']) / 3;
}

/** The hem's direction, 36 → 18: what "parallel to the hem" means on this coat. */
export function hemDir(p: SbJacketPoints): Point {
  const len = dist(p['36'], p['18']);
  return { x: (p['18'].x - p['36'].x) / len, y: (p['18'].y - p['36'].y) / len };
}

/** The pocket mouth off the table as it resolves — the darts die on it. */
function mouthOf(c: DraftCtx): { back: Point; front: Point } {
  const len = dist(c.p('36'), c.p('18'));
  const d = { x: (c.p('18').x - c.p('36').x) / len, y: (c.p('18').y - c.p('36').y) / len };
  const h = POCKET_LENGTH / 2;
  return {
    back: at(c.p('D').x - d.x * h, c.p('D').y - d.y * h),
    front: at(c.p('D').x + d.x * h, c.p('D').y + d.y * h),
  };
}

/** The hip pocket's mouth: 6½in through D, its midpoint, parallel to the hem. */
export function pocketMouth(p: SbJacketPoints): { back: Point; front: Point } {
  const d = hemDir(p);
  const h = POCKET_LENGTH / 2;
  return {
    back: at(p['D'].x - d.x * h, p['D'].y - d.y * h),
    front: at(p['D'].x + d.x * h, p['D'].y + d.y * h),
  };
}

/** The three buttons on the centre line: at the break, at the waist, and one pitch below. */
export function frontButtons(p: SbJacketPoints): readonly Point[] {
  const pitch = p['43'].y - p['2'].y;
  return [at(p['14'].x, p['43'].y), at(p['14'].x, p['2'].y), at(p['14'].x, p['2'].y - pitch)];
}

/**
 * The breast pocket welt, drawn at 19 and not mentioned: its mouth from 15.2in across
 * and 0.38in above the chest line, 3.9in long, falling 0.63in toward the front; ⅝in deep.
 * Every figure the plate's.
 */
export function breastWelt(p: SbJacketPoints): readonly Point[] {
  const back = at(p['A'].x + 14.85, p['1'].y + 0.38);
  const front = at(back.x + 3.85, back.y - 0.63);
  return [back, front, down(front, 0.625), down(back, 0.625), back];
}

// -- the table -------------------------------------------------------------------

export const SB_JACKET_POINTS: readonly PointDef[] = [
  {
    id: 'O',
    part: 'back',
    book: '(the origin)',
    reading: 'The nape, at the top of the back construction line. Every point hangs off it.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'back',
    book: '1 from O equals half scale.',
    reading: 'Down the back line by half the scale: the chest line, 9in on the book\'s 36 chest.',
    resolve: (c) => down(c.p('O'), c.d.workingScale / 2),
  },
  {
    id: '2',
    part: 'back',
    book: '2 from O equals waist length plus a seam.',
    reading: 'Down the back line by the waist length and ¼in: the waist line.',
    resolve: (c) => down(c.p('O'), c.m.naturalWaist + SEAM),
  },
  {
    id: '3',
    part: 'back',
    book: '3 from 2 equals 9ins. for seat level.',
    reading: 'Down 9in from the waist: the seat line.',
    resolve: (c) => down(c.p('2'), 9),
  },
  {
    id: '4',
    part: 'back',
    book: '4 from O equals full length plus a seam.',
    reading: 'Down the back line by the full length and ¼in: the bottom line.',
    resolve: (c) => down(c.p('O'), c.m.fullLength + SEAM),
  },
  {
    id: '5',
    part: 'back',
    book: '5 from 2 equals 1in.',
    reading: 'In from the back line 1in at the waist: the centre back seam\'s suppression.',
    resolve: (c) => right(c.p('2'), 1),
  },
  {
    id: '6',
    part: 'back',
    book: '6 from 3 equals ¾in. Shape the centre back seam.',
    reading: 'In ¾in at the seat line. The seam runs down the back line from O to 7, out through 5 and back to 6, then plumb to the bottom.',
    resolve: (c) => right(c.p('3'), 0.75),
  },
  {
    id: '7',
    part: 'back',
    book: '7 is half O to 1.',
    reading: 'Half way from O to the chest line: the across-back line, and where the back seam leaves the construction line.',
    resolve: (c) => halfway(c.p('O'), c.p('1')),
  },
  {
    id: '8',
    part: 'back',
    book: '8 is half O to 7.',
    reading: 'A quarter of the way down to the chest line: the line 23 sits on.',
    resolve: (c) => halfway(c.p('O'), c.p('7')),
  },
  {
    id: '9',
    part: 'back',
    book: '9 from O equals one-sixth scale plus ¼in.',
    reading: 'Along the top line: the back neck\'s width, 3¼in.',
    resolve: (c) => right(c.p('O'), c.d.workingScale / 6 + 0.25),
  },
  {
    id: '10',
    part: 'back',
    book: '10 from 9 equals ¾in.',
    reading: 'Up from 9 by ¾in: the back neck point, the one point above the top line. The plate draws it straight above 9.',
    resolve: (c) => up(c.p('9'), 0.75),
  },
  {
    id: 'A',
    part: 'back',
    book: '11 from A equals one-third scale.',
    reading:
      '**Lettered on the plate and never defined:** the page measures from A and never places it. The plate draws it on the chest line where the shaped back seam crosses it, 0.33in in from 1; the back seam\'s line from 7 to 5 crosses the chest line 0.35in in. Taken as that crossing — so every chest-line width below is measured from the back seam, which is what a half chest wants.',
    resolve: (c) => {
      const hit = rayMeetsLine(c.p('7'), { x: c.p('5').x - c.p('7').x, y: c.p('5').y - c.p('7').y }, c.p('1'), right(c.p('1'), 1));
      return hit;
    },
  },
  {
    id: '11',
    part: 'back',
    book: '11 from A equals one-third scale.',
    reading: 'Along the chest line from A, 6in.',
    resolve: (c) => right(c.p('A'), c.d.workingScale / 3),
  },
  {
    id: '12',
    part: 'forepart',
    book: '12 from 11 equals one-fourth scale.',
    reading: 'On along the chest line 4½in.',
    resolve: (c) => right(c.p('11'), c.d.workingScale / 4),
  },
  {
    id: '13',
    part: 'forepart',
    book: '13 from 12 equals 3ins.',
    reading: 'On 3in: the front of the scye, the line 29 and the hip pocket are squared from.',
    resolve: (c) => right(c.p('12'), 3),
  },
  {
    id: '14',
    part: 'forepart',
    book: '14 from A equals half chest plus 3½ins.',
    reading: 'From A along the chest line, half chest and 3½in: the centre front line.',
    resolve: (c) => right(c.p('A'), c.m.chest / 2 + 3.5),
  },
  {
    id: '15',
    part: 'forepart',
    book: 'Square from 14 to 15, 16 and 17.',
    reading: 'The centre line squared down to the waist line.',
    resolve: (c) => at(c.p('14').x, c.p('2').y),
  },
  {
    id: '16',
    part: 'forepart',
    book: 'Square from 14 to 15, 16 and 17.',
    reading: 'The centre line at the seat line.',
    resolve: (c) => at(c.p('14').x, c.p('3').y),
  },
  {
    id: '17',
    part: 'forepart',
    book: 'Square from 14 to 15, 16 and 17.',
    reading: 'The centre line at the bottom line.',
    resolve: (c) => at(c.p('14').x, c.p('4').y),
  },
  {
    id: '18',
    part: 'forepart',
    book: '18 from 17 equals ¾in.',
    reading: 'Down from 17 by ¾in: the front drops below the bottom line. The hem runs back from here to 36.',
    resolve: (c) => down(c.p('17'), 0.75),
  },
  {
    id: '19',
    part: 'forepart',
    book: '19 from 13 equals one-sixth scale plus ½in.',
    reading: 'Along the chest line from 13, 3½in: the neck point\'s station.',
    resolve: (c) => right(c.p('13'), c.d.workingScale / 6 + 0.5),
  },
  {
    id: '20',
    part: 'forepart',
    book: '20 from 19 equals one-fourth of chest.',
    reading: 'Squared up from 19 by a quarter of the chest, 9in: the front neck point. On the 36 chest it lands on the top line, as the plate draws it.',
    resolve: (c) => up(c.p('19'), c.m.chest / 4),
  },
  {
    id: '21',
    part: 'back',
    book: '21 from 13 for the scye width equals one-fourth of half chest plus ¾in.',
    reading: 'Back from 13 along the chest line, 5¼in: the back of the scye. The back\'s side seam comes down through it.',
    resolve: (c) => left(c.p('13'), c.m.chest / 8 + 0.75),
  },
  {
    id: '22',
    part: 'back',
    book: 'Square up to 22 and 23.',
    reading: 'Squared up from 21 to the across-back line through 7.',
    resolve: (c) => at(c.p('21').x, c.p('7').y),
  },
  {
    id: '23',
    part: 'back',
    book: 'Square up to 22 and 23.',
    reading: 'Squared up from 21 to the line through 8.',
    resolve: (c) => at(c.p('21').x, c.p('8').y),
  },
  {
    id: '24',
    part: 'back',
    book: '24 and 25 are each ¾in. from 23.',
    reading: '¾in below 23: the station the front shoulder\'s guide line is aimed at from 20.',
    resolve: (c) => down(c.p('23'), 0.75),
  },
  {
    id: '25',
    part: 'back',
    book: '24 and 25 are each ¾in. from 23.',
    reading: '¾in above 23: the station the back shoulder point is squared out from.',
    resolve: (c) => up(c.p('23'), 0.75),
  },
  {
    id: '26',
    part: 'back',
    book: '26 from 25 equals 1in. for present day styling.',
    reading: 'Out from 25 by 1in: the back shoulder point.',
    resolve: (c) => right(c.p('25'), 1),
  },
  {
    id: '27',
    part: 'forepart',
    book: '27 from 20 equals 10 to 26 less ⅜in.',
    reading: 'Along the guide line from 20 toward 24, the back shoulder\'s length less ⅜in: the back shoulder is the longer by that much, the trade\'s ease.',
    resolve: (c) => along(c.p('20'), c.p('24'), dist(c.p('10'), c.p('26')) - 0.375),
  },
  {
    id: '28',
    part: 'forepart',
    book: '28 from 27 equals ½in., shape front shoulder.',
    reading:
      '½in off 27, square to the guide line and down: the forepart\'s shoulder point. **The 17th prints "26 from 27" here**; 26 is the back\'s shoulder point, so only this edition\'s sentence places a point, and the plate letters it 28.',
    resolve: (c) => {
      const n = normalTo(c.p('20'), c.p('24'), c.p('27'), c.p('13'));
      return at(c.p('27').x + n.x * 0.5, c.p('27').y + n.y * 0.5);
    },
  },
  {
    id: '29',
    part: 'forepart',
    book: '29 from 13 equals 1½ins.',
    reading: 'Squared up from 13 by 1½in: the front scye passes it.',
    resolve: (c) => up(c.p('13'), 1.5),
  },
  {
    id: '30',
    part: 'forepart',
    book: '30 equals ½in. for two seams at top of sideseam.',
    reading:
      'The top of both side seams, a quarter inch in front of the line squared up from 21: the "½in. for two seams" is the house\'s step, ¼in on each piece either side of 30 — the back steps forward from its line to 30, the forepart\'s scye ends ¼in in front of 30 and steps back. The plate draws exactly that: one level stroke 0.57in long from the back\'s line to where the forepart\'s scye starts, with 30 at 0.29, halfway. **The height is not printed**; the plate draws 30 1.9in above the chest line — `sideSeamTopAboveChest`.',
    resolve: (c) => at(c.p('21').x + 0.25, c.p('1').y + fig('sideSeamTopAboveChest', c.t)),
  },

  {
    id: 'SB',
    part: 'back',
    book: '30 equals ½in. for two seams at top of sideseam.',
    reading: '**This repo\'s id:** the foot of the back scye, on the line squared up from 21, level with 30; the back\'s ¼in step runs from here to 30.',
    resolve: (c) => at(c.p('21').x, c.p('30').y),
  },
  {
    id: '31',
    part: 'forepart',
    book: '31 from 5 equals half waist plus 3 ins., this allows for all seams and a ¼in. taken out of the front cut.',
    reading: 'Along the waist line from 5, half the waist and 3in. What stands between 31 and 15 is the suppression the side seam and the under-arm cut share.',
    resolve: (c) => right(c.p('5'), c.m.waist / 2 + 3),
  },
  {
    id: '32',
    part: 'back',
    book: '32 from 5 equals one-third scale plus ¾in. as a guide for style.',
    reading: 'Along the waist line from 5, 6¾in: the back\'s side seam at the waist.',
    resolve: (c) => right(c.p('5'), c.d.workingScale / 3 + 0.75),
  },
  {
    id: '33',
    part: 'back',
    book: '33 from 6 is ¾in. more than 5 to 32.',
    reading: 'Along the seat line from 6: the back\'s side seam at the seat.',
    resolve: (c) => right(c.p('6'), dist(c.p('5'), c.p('32')) + 0.75),
  },
  {
    id: '34',
    part: 'forepart',
    book: '34 from 32 equals two-thirds of the quantity shown from 31 to 15.',
    reading: 'On from 32 by two-thirds of 31→15: the forepart\'s side seam at the waist. The gap 32→34 is taken out at the side seam; the last third goes in the under-arm cut.',
    resolve: (c) => right(c.p('32'), (2 * dist(c.p('31'), c.p('15'))) / 3),
  },
  {
    id: '35',
    part: 'forepart',
    book: '35 from 33 equals half the difference between chest and seat less ¼in. This allows for an allowance of 2¾ins. over the half seat measure.',
    reading: 'Back from 33 along the seat line: the forepart\'s side seam at the seat, behind the back\'s, so the two overlap there — the seat\'s room.',
    resolve: (c) => left(c.p('33'), (c.m.seat - c.m.chest) / 2 - 0.25),
  },
  {
    id: '36',
    part: 'forepart',
    book: 'Shape the bottom edge run from 18 to 36.',
    reading: 'The forepart\'s side seam at the bottom line, plumb below 35, as drawn.',
    resolve: (c) => at(c.p('35').x, c.p('4').y),
  },
  {
    id: 'BB',
    part: 'back',
    book: 'Shape the bottom edge run from 18 to 36.',
    reading: '**This repo\'s id:** the back\'s side seam at the bottom line, plumb below 33, as drawn.',
    resolve: (c) => at(c.p('33').x, c.p('4').y),
  },
  {
    id: 'CB',
    part: 'back',
    book: '6 from 3 equals ¾in. Shape the centre back seam.',
    reading: '**This repo\'s id:** the back seam at the bottom line, plumb below 6.',
    resolve: (c) => at(c.p('6').x, c.p('4').y),
  },
  {
    id: 'B',
    part: 'forepart',
    book: 'Mark the hip pocket line ½in. in front of 13 and then come down 12ins. and up 10ins. to B and C.',
    reading: 'On the line ½in in front of 13, 12in below the chest line.',
    resolve: (c) => at(c.p('13').x + 0.5, c.p('1').y - 12),
  },  {
    id: 'C',
    part: 'forepart',
    book: 'Mark the hip pocket line ½in. in front of 13 and then come down 12ins. and up 10ins. to B and C.',
    reading: 'On the same line, 10in below the chest line.',
    resolve: (c) => at(c.p('13').x + 0.5, c.p('1').y - 10),
  },  {
    id: 'D',
    part: 'forepart',
    book: 'D is midway for the pocket mouth line. Make pocket 6½ins. in length.',
    reading: 'Half way between B and C: the pocket mouth\'s midpoint, as the plate centres the drawn mouth on it. The mouth runs parallel to the hem.',
    resolve: (c) => halfway(c.p('B'), c.p('C')),
  },  {
    id: '37',
    part: 'forepart',
    book: '37 from 13 equals 2ins. for the position of the cut.',
    reading: 'Back from 13 along the chest line by 2in: the base of the scye, and the head of the under-arm cut.',
    resolve: (c) => left(c.p('13'), 2),
  },
  {
    id: '38',
    part: 'forepart',
    book: 'Suppress the remaining one-third of 31 to 15 at 38, marking the cut to finish 1in. above the pocket mouth to allow for tapering off at the seam.',
    reading: 'On the waist line, the last third of 31→15 back from the line squared down from 37: the under-arm cut\'s back leg. Its front leg is on 37\'s own line, as drawn.',
    resolve: (c) => at(c.p('37').x - dist(c.p('31'), c.p('15')) / 3, c.p('2').y),
  },
  {
    id: 'UC',
    part: 'forepart',
    book: 'Suppress the remaining one-third of 31 to 15 at 38, marking the cut to finish 1in. above the pocket mouth to allow for tapering off at the seam.',
    reading: '**This repo\'s id:** the dart\'s foot, ON the pocket mouth — the tailor: "dart goes until pocket mouth". Its axis runs from 37 through the middle of its waist, half the width behind 37\'s line. The page\'s 1in above the mouth is where the cut itself, the slit, finishes; the suppression tapers on to the mouth.',
    resolve: (c) => {
      const waistMid = at(c.p('37').x - dist(c.p('31'), c.p('15')) / 6, c.p('2').y);
      const m = mouthOf(c);
      return rayMeetsLine(c.p('37'), { x: waistMid.x - c.p('37').x, y: waistMid.y - c.p('37').y }, m.back, m.front);
    },
  },

  {
    id: '39',
    part: 'forepart',
    book: 'Mark the front cut at 39, suppressing ¼in.',
    reading: 'On the waist line; the page gives the width and not the place. Drawn 2¼in in front of 13 — `frontCutAhead13`.',
    resolve: (c) => at(c.p('13').x + fig('frontCutAhead13', c.t), c.p('2').y),
  },
  {
    id: 'FT',
    part: 'forepart',
    book: 'Mark the front cut at 39, suppressing ¼in.',
    reading: '**This repo\'s id:** the front cut\'s head, on its axis AIMED AT 19 — the chest prominence, ⅙ scale and ½in in front of 13 on the chest line, the house\'s station for it — per the tailor: "angle front dart towards chest". Drawn 3.7in above the waist — `frontCutTopAboveWaist`.',
    resolve: (c) => {
      const h = fig('frontCutTopAboveWaist', c.t);
      const k = h / (c.p('19').y - c.p('39').y);
      return at(c.p('39').x + (c.p('19').x - c.p('39').x) * k, c.p('39').y + h);
    },
  },

  {
    id: 'FC',
    part: 'forepart',
    book: 'Mark the front cut at 39, suppressing ¼in.',
    reading: '**This repo\'s id:** the front cut\'s foot, on the same axis down to the pocket mouth, as the under-arm dart\'s.',
    resolve: (c) => {
      const m = mouthOf(c);
      return rayMeetsLine(c.p('39'), { x: c.p('39').x - c.p('19').x, y: c.p('39').y - c.p('19').y }, m.back, m.front);
    },
  },

  {
    id: '40',
    part: 'forepart',
    book: '40 from 20 equals one-sixth scale plus ½in.',
    reading: 'Along the top line from 20, 3½in.',
    resolve: (c) => right(c.p('20'), c.d.workingScale / 6 + 0.5),
  },
  {
    id: '41',
    part: 'forepart',
    book: '41 from 40 equals one-sixth scale.',
    reading:
      '3in from 40, down the dash line the plate draws from 40 toward the centre front — read as the line to 14. The page names no direction. Drawn 0.4in forward of where this puts it; plumb below 40 would be 0.7 out.',
    resolve: (c) => along(c.p('40'), c.p('14'), c.d.workingScale / 6),
  },
  {
    id: '42',
    part: 'forepart',
    book: '42 from 20 equals 2ins.',
    reading: 'Down from 20 by 2in. The gorge line runs from 41 back toward it; the neck curve passes ¾in off it, the figure the plate letters there.',
    resolve: (c) => down(c.p('20'), 2),
  },
  {
    id: 'GN',
    part: 'forepart',
    book: '45 is ¾in. back for the gorge cut, shape gorge and complete shape of lapel.',
    reading: '**This repo\'s id:** the neck curve\'s station, ¾in from 42 on the diagonal up and forward — the plate letters the ¾" there with an arrow to the curve.',
    resolve: (c) => at(c.p('42').x + 0.75 / Math.SQRT2, c.p('42').y + 0.75 / Math.SQRT2),
  },
  {
    id: '43',
    part: 'forepart',
    book: 'Add 1¼ins. for the front edge at 43 and shape front edge, allowing for the centre button to come in the waist for present styling.',
    reading:
      '1¼in in front of the centre line: the front edge at the break, and the top button. The page places it across and not down; "allowing for the centre button to come in the waist" says the three are spaced about the waist. Drawn 3½in above the waist — `breakAboveWaist`.',
    resolve: (c) => at(c.p('14').x + 1.25, c.p('2').y + fig('breakAboveWaist', c.t)),
  },
  {
    id: '44',
    part: 'forepart',
    book: '44 from 20 equals 1in., which allows for 1¼ collar stand finished.',
    reading: 'Along the top line from 20 by 1in: the head of the crease line, which runs from here to 43.',
    resolve: (c) => right(c.p('20'), 1),
  },
  {
    id: '45',
    part: 'forepart',
    book: '45 is ¾in. back for the gorge cut, shape gorge and complete shape of lapel.',
    reading: '¾in back from 41 along the gorge line toward 42: where the collar ends and the gorge is cut in.',
    resolve: (c) => along(c.p('41'), c.p('42'), 0.75),
  },
  {
    id: 'LP',
    part: 'forepart',
    book: '45 is ¾in. back for the gorge cut, shape gorge and complete shape of lapel.',
    reading: '**This repo\'s id:** the lapel point. Style, "complete shape of lapel"; drawn 1.9in in front of the centre line and 0.7in below 41 — two sliders.',
    resolve: (c) => at(c.p('14').x + fig('lapelPointOut', c.t), c.p('41').y - fig('lapelPointBelow41', c.t)),
  },
  {
    id: 'FW',
    part: 'forepart',
    book: 'Add 1¼ins. for the front edge at 43 and shape front edge, allowing for the centre button to come in the waist for present styling.',
    reading: '**This repo\'s id:** the front edge at the waist, 1¼in in front of 15, as at 43.',
    resolve: (c) => right(c.p('15'), 1.25),
  },
  {
    id: 'FS',
    part: 'forepart',
    book: 'Add 1¼ins. for the front edge at 43 and shape front edge, allowing for the centre button to come in the waist for present styling.',
    reading: '**This repo\'s id:** the front edge at the seat line, where the round has begun. Drawn 0.8in in front of 16 — `frontEdgeAtSeat`.',
    resolve: (c) => right(c.p('16'), fig('frontEdgeAtSeat', c.t)),
  },
  {
    id: 'FH',
    part: 'forepart',
    book: 'Shape the bottom edge run from 18 to 36.',
    reading: '**This repo\'s id:** where the front round settles onto the hem, on the 36→18 line, drawn 1.6in behind 18 — `frontRoundBehind18`.',
    resolve: (c) => along(c.p('18'), c.p('36'), fig('frontRoundBehind18', c.t)),
  },



  {
    id: 'P',
    part: 'forepart',
    book: 'The pitch P is ⅝in. square from line 13, 29.',
    reading: 'The sleeve pitch: on the front scye where it stands ⅝in back from the 13–29 line. The page gives the offset and the scye gives the height, which the plate draws 0.25in above the chest line; the drafted scye passes within a few hundredths of it.',
    resolve: (c) => at(c.p('13').x - 0.625, c.p('1').y + 0.25),
  },
];

export function draftSbJacket(m: JacketMeasures, t?: SeamTuning): { points: SbJacketPoints; d: JacketDerived } {
  const d = deriveJacket(m);
  return { points: resolvePoints(SB_JACKET_POINTS, m, d, 'draftSbJacket', t), d };
}
