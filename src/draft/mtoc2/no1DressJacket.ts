/**
 * The No. 1 Dress Jacket — **MTOC Vol. II, Chapter XX, Diagram 71, pp. 229–232** — as a
 * reviewable table of points.
 *
 * One record per point: `book:` verbatim as printed, `reading:` in plain English,
 * `resolve:` in code. `npm run draft:table -- mtoc2-no1-dress-jacket` prints them beside
 * their coordinates. The transcription, the blurred fractions and the plate's frame are in
 * `docs/sources/mtoc2/no1-dress-jacket/README.md`.
 *
 * ---------------------------------------------------------------------------
 * THE PATROL BACK
 * ---------------------------------------------------------------------------
 * Three body pieces a side: a **back**, a **side body** and a **forepart**. The back has no
 * centre seam — *"0–1–2–3–4–5 is the centre back, laid on the crease edge of the material"*
 * — and is seamed to the side body on a curve that springs from the scye at 12, 3in below
 * the shoulder, sweeps back to 13, 3in from the centre back on the chest line, and runs
 * down to the hem at 15. The back's edge is 12 → 13 → 14 → 15; the side body's is
 * X → 13 → 28 → 15. The two meet at 13 and 15 and stand 1in apart at the waist (14, 28).
 *
 * The side body carries the **side seam**, *"from 17 through 16"*: its front edge to N, ½in
 * behind the line from 16 at the waist, then forward to 29 at the seat; the forepart's back
 * edge to 27 in front of the line, then back to 30. The two edges cross between the waist
 * and the seat, and the side vents are cut in the overlap — the Notes' *"seat overlap at
 * side seams"*.
 *
 * Vol. I's system: the working scale and the chest scale on Vol. I's measures, the
 * forepart's chest line (18 → 19 → 20 → 22 → 21) Diagram 15's (11 → 20 → 21 → 23 → 22), its
 * waist split between the side seam and an under-arm dart off E, and a ¼in step at the
 * top of the side seam. Where a construction is Diagram 15's the record says so; Vol. I
 * does not vote on a figure here.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * y-up, origin at 0, x from the centre back toward the front; everything below the top
 * line has negative y. Lines squared from 0: the top line (0, 6, 23), line 1 (1, 9), the
 * chest line 2 (2, 13, 18, 8, 16, 19, 20, 22, 21), the waist 3 (3, 14, 28, N, M, 27, K, E,
 * B), the seat line 4, and the bottom 5 (5, 15, C).
 */

import type { Point } from '../../geom/types';
import type { PointDef as GenericPointDef } from '../engine';
import { resolvePoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { along, at, dist, down, left, normalTo, right, up, halfway } from '../bookGeometry';
import type { JacketDerived } from '../jacketMeasures';
import { deriveJacket, JACKET_SEAM_ALLOWANCE } from '../jacketMeasures';
import { frontNeckPoint, frontScye, hemYAt, scyeAtHeight, ventTop } from './no1DressJacketSeams';
import { NO1_DRESS_EXAMPLE_MEASURES, type UniformJacketMeasures } from './uniformMeasures';

export type No1DressPointId =
  // the frame
  | '0' | '1' | '2' | '3' | '4' | '5'
  // the back
  | '6' | '7' | '8' | '9' | '10' | '11' | '12' | 'A' | '13' | '14' | '15S' | '15'
  // the side body, and the side seam's frame
  | 'X' | '16' | '17' | '17B' | 'M' | 'N' | '28' | 'HS' | '4S' | '29' | 'V29' | 'V29X' | '29H'
  // the forepart's chest line, shoulder and scye
  | '18' | '19' | '20' | '21' | '22' | '23' | '24' | '25' | '26' | 'SK' | '17F'
  // the forepart's side seam and waist
  | 'B' | 'C' | 'D' | 'E' | '27' | '30' | 'V30' | 'V30X' | '30H' | 'K' | 'H' | 'UW' | 'UP' | 'FP'
  // the neck and the front edge
  | '31' | '32' | '33' | 'F' | 'G'
  // the pockets
  | 'BPT' | 'SPF' | 'SPB' | 'SBF';

type PointDef = GenericPointDef<No1DressPointId, UniformJacketMeasures, JacketDerived>;
export type No1DressPoints = Record<No1DressPointId, Point>;

// -- figures the page states ---------------------------------------------------------

/**
 * The step at 17. *"make a 'step' at the latter point"* and *"another 'step' is formed at
 * 17"* — no size; the tailor: "step is a seam". One seam, ¼in, as on Vol. I's Diagram 15.
 */
export const STEP = JACKET_SEAM_ALLOWANCE;

/** *"4 from 3 = 8″ for seat line"*. */
const WAIST_TO_SEAT = 8;

/** *"The front one is ¾″ above 20"* — the sleeve's front pitch, on the jacket's scye. */
const FRONT_PITCH_ABOVE_20 = 0.75;

/** Where the tailor set the side body's bow over the seat: 2.9in below the waist. */
const SIDEBODY_HIP_BELOW_WAIST = 2.9;


/** *"Patrol pattern, with side vents 4½″ long."* */
export const VENT_LENGTH = 4.5;

/** The right forepart's button-stand: *"advanced 1″ for a button-stand"*. */
export const BUTTON_STAND = 1;

/** *"The front will have five buttons, the top one being always 1¼″ from the collar-seam."* */
export const BUTTON_COUNT = 5;
const TOP_BUTTON_BELOW_COLLAR = 1.25;

/**
 * Breast pockets: *"approximately 6½″ wide and 7″ deep from the top edge of flap"*, *"pleats
 * to be 1½″ wide"*. The depth and the pleat are drafted; the width follows the plate
 * (`breastPocketWidth`).
 */
export const BREAST_POCKET = { deep: 7, pleat: 1.5 };

/**
 * The front dart at K: *"A single-seam front dart is located at K"* and no width; the
 * tailor: "just a seam, ½ total" — sewn, not cut, taking ½in at the waist.
 */
export const FRONT_DART_WIDTH = 0.5;

/**
 * Where the front dart at K starts: 2.2in below the chest line, under the breast pocket.
 * The tailor: "chest dart should be longer", pinned there; the plate draws its line from
 * the breast pocket's bottom.
 */
export const FRONT_DART_TOP_BELOW_CHEST = 2.2;

/** A patch's back edge kicks out ¼in at the bottom — the tailor: "as we always do". */
export const POCKET_BACK_KICK = 0.25;


/** 32 ligne, the trade's jacket-front button, as Vol. I's lounge takes it. The page names no size. */
export const BUTTON_DIAMETER = 32 / 40;

// -- the figures the page leaves to the drawing --------------------------------------

export const NO1_DRESS_STYLE_FIGURES: readonly SeamFigure[] = [
  {
    key: 'neckLineSlope',
    label: 'the line from 31 through 32 to 33, fall per inch',
    value: 0.11,
    min: 0,
    max: 0.3,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"Draw a line from 31, on a slight slope" — the plate draws it falling 0.45in over the 4.2in from 31 to 33',
  },
  {
    key: 'underArmDartFrom19',
    label: 'H, in front of 19',
    value: 0.9,
    min: 0,
    max: 2,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"H is about 1″ below the chest line" gives its height only; the plate draws it 0.87in in front of 19, between 19 and 20',
  },
  {
    key: 'sidebodySeatSpring',
    label: 'The side body\'s patrol edge below the waist, bowed out toward the back',
    value: 0.18,
    min: 0,
    max: 0.4,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'The tailor, on the board: no hollow below the waist, and ¼in further back 2.9in down than the S drawn before — 0.18 behind the chord 28 → 15 there. The plate\'s line from 28 to 15 is within 0.03 of straight',
  },
  {
    key: 'underArmDartBelowMouth',
    label: 'the under-arm dart\'s point, below the side pocket\'s mouth',
    value: 2,
    min: 0.5,
    max: 4,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: '"strike the under-arm dart from this point to the pocket" — the tailor: it runs "a few inches under the pocket mouth". The plate closes it about 1½in under the flap\'s top',
  },
  {
    key: 'underArmDartLean',
    label: 'the under-arm dart, leaning forward off plumb',
    value: 3.3,
    min: 0,
    max: 15,
    step: 0.1,
    unit: 'deg',
    basis: 'read',
    why: 'The plate runs it from H to its point 0.56in forward over 9.7in; the tailor: "angled more forward" than plumb',
  },
  {
    key: 'ventForepart',
    label: 'the forepart\'s vent extension, behind 30\'s line',
    value: 0.75,
    min: 0.25,
    max: 2,
    step: 0.0625,
    unit: 'in',
    basis: 'read',
    why: '"mark the vents" and no width. The plate hatches a strip 0.74in wide behind the forepart\'s edge, from the vent\'s top to the bottom',
  },
  {
    key: 'ventSidebody',
    label: 'the side body\'s vent extension, in front of 29\'s line',
    value: 1.125,
    min: 0.25,
    max: 2,
    step: 0.0625,
    unit: 'in',
    basis: 'read',
    why: 'The plate hatches a strip 1.16in wide in front of the side body\'s edge; the two lap over the seat',
  },
  {
    key: 'sidePocketTop',
    label: 'the side pocket flap\'s top, down from the waist to the hem',
    value: 0.16,
    min: 0,
    max: 0.4,
    step: 0.01,
    unit: 'x',
    basis: 'read',
    why: '"top of flap, which will be placed in line with bottom button" — and no button is placed. The plate draws the flap\'s top 1.85in below the waist on an 11.6in waist-to-hem there: 16% of the way. The tailor: follow the diagram\'s proportions',
  },
  {
    key: 'sidePocketBottom',
    label: 'the side pocket\'s bottom, down from the waist to the hem',
    value: 0.9,
    min: 0.6,
    max: 0.98,
    step: 0.01,
    unit: 'x',
    basis: 'read',
    why: 'The plate draws the patch\'s bottom 90% of the way from the waist to the hem under it. On the example\'s 29½in that makes the patch 9.9in deep from the flap\'s top, the spec\'s "10″ deep"',
  },
  {
    key: 'sidePocketBehindCentreLine',
    label: 'the side pocket\'s front edge, behind the centre line',
    value: 3.75,
    min: 2,
    max: 6,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Not stated. The plate draws the patch\'s front edge 3.76in behind the centre line; the tailor: follow the diagram\'s proportions, not the stated measurements',
  },
  {
    key: 'sidePocketWidth',
    label: 'the side pocket\'s width',
    value: 6.7,
    min: 5,
    max: 8,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The spec says "approximately 7½″ wide at the mouth, 9½″ wide at the bottom"; the plate draws the patch square, 6.7in, its back edge ½in clear of the side seam, and the tailor rules for the diagram',
  },
  {
    key: 'breastPocketWidth',
    label: 'the breast pocket\'s width',
    value: 5.25,
    min: 4,
    max: 7,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The spec says "approximately 6½″ wide"; the plate draws the patch 5.25in, and the tailor: make it proportional to the diagram',
  },
  {
    key: 'breastPocketForward',
    label: 'the breast pocket\'s middle, in front of 22\'s vertical',
    value: 0.3,
    min: 0,
    max: 1.5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Not stated. The plate centres the patch and its pleat 0.3in in front of the line from 22',
  },
  {
    key: 'breastPocketAboveChest',
    label: 'the breast pocket flap\'s top, above the chest line',
    value: 1.35,
    min: 0,
    max: 3,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Not stated. The plate draws the flap\'s top 1.33in above the chest line, the pocket centred on 22\'s vertical',
  },
];

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(NO1_DRESS_STYLE_FIGURES, key, t);

// -- constructions the pieces and annotations share ----------------------------------

/** The five buttons, on the centre line: the top one 1¼in below 33, the bottom one level with the side pocket flap. */
export function frontButtons(p: No1DressPoints): readonly Point[] {
  const top = p['33'].y - TOP_BUTTON_BELOW_COLLAR;
  const bottom = p['SPF'].y;
  const out: Point[] = [];
  for (let i = 0; i < BUTTON_COUNT; i++) out.push(at(p['21'].x, top + ((bottom - top) * i) / (BUTTON_COUNT - 1)));
  return out;
}

/**
 * The under-arm dart's share of E → B at the waist. The text reads *"the remaining ½"*
 * (the fraction blurred); the plate draws the dart 0.38 on its E → B of 1.52, a quarter.
 * The tailor, on the waist taking too much: "try to match the proportions of the
 * illustration".
 */
export const UNDER_ARM_DART_SHARE = 0.25;

/** The under-arm dart's width at the waist: `UNDER_ARM_DART_SHARE` of E → B. */
export function underArmDartWidth(p: No1DressPoints): number {
  return (p['B'].x - p['E'].x) * UNDER_ARM_DART_SHARE;
}

// -- the draft ------------------------------------------------------------------------

export const NO1_DRESS_POINTS: readonly PointDef[] = [
  // -- the frame ---------------------------------------------------------------------
  {
    id: '0',
    part: 'frame',
    book: 'Square lines from 0',
    reading: 'The origin, at the top of the centre back.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'frame',
    book: '1 from 0 = ⅛ working scale',
    reading: 'Line 1, 2¼in down. It carries 9, where the forepart\'s shoulder line is aimed. The fraction is blurred; the plate draws 0→1 a quarter of 0→2, which is ⅛ against ½.',
    resolve: (c) => down(c.p('0'), c.d.workingScale / 8),
  },
  {
    id: '2',
    part: 'frame',
    book: '2 from 0 = ½ working scale',
    reading: 'The **chest line**, 9in down — Diagram 15\'s scye depth, the same figure.',
    resolve: (c) => down(c.p('0'), c.d.workingScale / 2),
  },
  {
    id: '3',
    part: 'frame',
    book: '3 from 0 is the natural waist plus ¼″',
    reading: 'The **waist line**. Diagram 15\'s figure. The ¼ is blurred; the plate draws 16.76 for 16.75.',
    resolve: (c) => down(c.p('0'), c.m.naturalWaist + 0.25),
  },
  {
    id: '4',
    part: 'frame',
    book: '4 from 3 = 8″ for seat line',
    reading: 'The **seat line**. 29 and 30 are set on it.',
    resolve: (c) => down(c.p('3'), WAIST_TO_SEAT),
  },
  {
    id: '5',
    part: 'frame',
    book: '5 from 0 is the full length plus ¼″',
    reading: 'The **bottom line**, at the example\'s 29½ (the tailor\'s reading of a blurred digit) plus ¼. The ¼ is blurred too (Diagram 15 adds ½). The plate draws its hem only 3in below the seat line where this puts it 5: it draws the coat about 2in short.',
    resolve: (c) => down(c.p('0'), c.m.fullLength + 0.25),
  },

  // -- the back ---------------------------------------------------------------------
  {
    id: '6',
    part: 'back',
    book: '6 from 0 = ⅙ working scale plus ¼″, or ⅙ neck measure plus ¾″',
    reading: 'The back neck width on the top line, 3¼in. The two alternatives agree only as sixths (3¼ both at a 36 chest and a 15 neck); the scale\'s is drafted, Diagram 15\'s own.',
    resolve: (c) => right(c.p('0'), c.d.workingScale / 6 + 0.25),
  },
  {
    id: '7',
    part: 'back',
    book: '7 from 6 = 1″; shape the back neck from 7 to 0',
    reading: 'The **back neck point**, 1in above the top line — Diagram 15 raises its ¾.',
    resolve: (c) => up(c.p('6'), 1),
  },
  {
    id: '8',
    part: 'back',
    book: '8 from 2 is the across back plus ¼″',
    reading: 'The **across-back** on the chest line, plus one seam — Diagram 15\'s *"plus one seam"*, though here the centre back is a fold and not a seam. The ¼ is blurred; the plate draws 7.68 for 8, nearer the bare across back. On the list.',
    resolve: (c) => right(c.p('2'), c.m.xBack + 0.25),
  },
  {
    id: '9',
    part: 'back',
    book: 'square up to locate 9, 10, and 11',
    reading: 'On 8\'s vertical at line 1. The forepart\'s shoulder line is drawn from 23 toward it.',
    resolve: (c) => at(c.p('8').x, c.p('1').y),
  },
  {
    id: '10',
    part: 'back',
    book: '10 from 9 is ⅞″, 11 from 10 is ¾″.',
    reading: '⅞in up 8\'s vertical from 9. The plate draws 0.85.',
    resolve: (c) => up(c.p('9'), 0.875),
  },
  {
    id: '11',
    part: 'back',
    book: '10 from 9 is ⅞″, 11 from 10 is ¾″.',
    reading: 'The **back shoulder point**, ¾in out from 10, level. The back shoulder is drawn to it from 7 and the scye leaves it for 12. The plate draws 0.66.',
    resolve: (c) => right(c.p('10'), 0.75),
  },
  {
    id: '12',
    part: 'back',
    book: '12 from 10 = 3″, A from 12 = ⅜″',
    reading: 'Down 8\'s vertical from 10, 3in. **The back pitch** (the sleeve: *"the back one is at 12"*), the foot of the back scye and **the top of the patrol seam** on the back — *"draw the back side body seam from 12"*.',
    resolve: (c) => down(c.p('10'), 3),
  },
  {
    id: 'A',
    part: 'back',
    book: '12 from 10 = 3″, A from 12 = ⅜″',
    reading: '⅜in on down the same vertical. A construction point: X is set off it. The plate draws no dot, and the vertical\'s own ink stops there.',
    resolve: (c) => down(c.p('12'), 0.375),
  },
  {
    id: '13',
    part: 'back',
    book: '13 from 2 = 3″; 14 from 3 = ⅛ working scale plus ¼″',
    reading: '3in along the chest line from the centre back: the **turn of the patrol seam**. Both edges pass through it; above it they are the two arcs from 12 and X, below it they part for 14 and 28.',
    resolve: (c) => right(c.p('2'), 3),
  },
  {
    id: '14',
    part: 'back',
    book: '13 from 2 = 3″; 14 from 3 = ⅛ working scale plus ¼″',
    reading: 'The back\'s edge at the **waist**, 2½in from the centre back — the back\'s narrowest. The eighth is blurred; the plate draws 2.23 (a twelfth gives 1.75, a sixth 3.25).',
    resolve: (c) => right(c.p('3'), c.d.workingScale / 8 + 0.25),
  },
  {
    id: '15S',
    part: 'back',
    book: '15 from 5 = ½″ more than 3–14',
    reading: 'Where the patrol seam reaches its **hip**, on the seat line plumb above 15: both edges come out over the seat to here and run plumb together to the hem — the tailor: "from hip to hem the sideseams will always be like this, because they go over the seat". Not lettered on the page.',
    resolve: (c) => at(c.p('5').x + c.p('14').x - c.p('3').x + 0.5, c.p('4').y),
  },
  {
    id: '15',
    part: 'back',
    book: '15 from 5 = ½″ more than 3–14',
    reading: 'The **foot of the patrol seam**, on the bottom line, 3in from the centre back. Both edges end here.',
    resolve: (c) => right(c.p('5'), c.p('14').x - c.p('3').x + 0.5),
  },

  // -- the side body --------------------------------------------------------------------
  {
    id: '16',
    part: 'side body',
    book: '16 from 8 = 1″, square down to bottom',
    reading: 'On the chest line, 1in in front of 8. The **side seam** passes through it and its vertical carries M, and 29 and 30 either side of it.',
    resolve: (c) => right(c.p('8'), 1),
  },
  {
    id: '17',
    part: 'side body',
    book: '17 from 16 = ¹⁄₁₂ working scale plus ¼″, squared up',
    reading: '1¾in above 16: **the top of the side seam**, where both side-seam edges start. Each piece\'s scye stops a step short of it — see 17B and 17F.',
    resolve: (c) => up(c.p('16'), c.d.workingScale / 12 + 0.25),
  },
  {
    id: 'X',
    part: 'side body',
    book: 'X is ½″ in front of A; join X to 17 on a slight curve and make a "step" at the latter point.',
    reading: 'The **side body\'s top corner**, ½in in front of A, level. Its scye leaves X for 17 and its edge of the patrol seam leaves X for 13, on the plate just below the back\'s own arc from 12.',
    resolve: (c) => right(c.p('A'), 0.5),
  },
  {
    id: '17B',
    part: 'side body',
    book: 'join X to 17 on a slight curve and make a "step" at the latter point.',
    reading: 'Where the **side body\'s scye ends**: a step (¼in, Vol. I\'s) behind 17, level. The side seam starts at 17 and the jog between them is the seam\'s allowance, so the scye keeps its size. Not lettered on the page.',
    resolve: (c) => left(c.p('17'), STEP),
  },
  {
    id: 'M',
    part: 'side body',
    book: 'M is located at the waist line on the line squared down from 16, N from M ½″',
    reading: 'On the waist line under 16. A station: N is behind it and 27 in front.',
    resolve: (c) => at(c.p('16').x, c.p('3').y),
  },
  {
    id: 'N',
    part: 'side body',
    book: 'M is located at the waist line on the line squared down from 16, N from M ½″',
    reading: 'The side body\'s side seam at the **waist**, ½in **behind** M — the plate draws it there, 0.45.',
    resolve: (c) => left(c.p('M'), 0.5),
  },
  {
    id: '28',
    part: 'side body',
    book: '28 from 14 1″',
    reading: 'The side body\'s edge of the patrol seam at the **waist**, 1in in front of the back\'s: the patrol seam\'s suppression.',
    resolve: (c) => right(c.p('14'), 1),
  },
  {
    id: 'HS',
    part: 'side body',
    book: '28 from 14 1″ … draw the back side body seam from 12 through 13, and 14 to 15',
    reading: 'A knot on the side body\'s patrol edge below the waist, 2.9in down: `sidebodySeatSpring` behind its chord 28 → 15 — the tailor: the edge bows out over the seat from the waist, with no hollow under it. Not lettered on the page.',
    resolve: (c) => {
      const y = c.p('3').y - SIDEBODY_HIP_BELOW_WAIST;
      const u = (c.p('28').y - y) / (c.p('28').y - c.p('15').y);
      return at(c.p('28').x + (c.p('15').x - c.p('28').x) * u - figure('sidebodySeatSpring', c.t), y);
    },
  },
  {
    id: '4S',
    part: 'side body',
    book: '29 and 30 are each ½″ from the line down from 16',
    reading: 'Where the line squared down from 16 crosses the seat line — the plate draws 29 and 30 there. Not lettered on the page.',
    resolve: (c) => at(c.p('16').x, c.p('4').y),
  },
  {
    id: '29',
    part: 'side body',
    book: '29 and 30 are each ½″ from the line down from 16',
    reading: 'The side body\'s side seam at the **seat**, ½in **in front** of the line: the side body springs forward over the seat, crossing the forepart\'s edge between the waist and here. Which of 29 and 30 is which side the plate settles.',
    resolve: (c) => right(c.p('4S'), 0.5),
  },
  {
    id: 'V29',
    part: 'side body',
    book: 'Patrol pattern, with side vents 4½″ long. … continuing to the bottom; mark the vents',
    reading: 'The **top of the vent** on the side body\'s side seam: where the seam comes down to 4½in above the bottom line — on the example, half an inch below the seat line, on the plumb run below 29. The seam is sewn down to here; below it the seam line is the vent\'s fold. Not lettered on the page.',
    resolve: (c) => ventTop(new Proxy({} as No1DressPoints, { get: (_, id) => c.p(id as No1DressPointId) }), 'sidebody', c.p('5').y + VENT_LENGTH),
  },
  {
    id: 'V29X',
    part: 'side body',
    book: '…mark the vents',
    reading: 'The side body\'s **vent extension**, `ventSidebody` in front of V29 — the strip the plate hatches in front of the side body\'s edge. Not lettered on the page.',
    resolve: (c) => right(c.p('V29'), figure('ventSidebody', c.t)),
  },
  {
    id: '29H',
    part: 'side body',
    book: '…mark the vents',
    reading: 'The side body\'s vent extension at the bottom: `ventSidebody` in front of the seam line\'s own foot, plumb below 29. Not lettered on the page.',
    resolve: (c) => at(c.p('29').x + figure('ventSidebody', c.t), c.p('5').y),
  },

  // -- the forepart's chest line, shoulder and scye -------------------------------------
  {
    id: '18',
    part: 'forepart',
    book: '18 from 2 = ⅓ chest scale',
    reading: '6in along the chest line — Diagram 15\'s *"11 from 1 is ⅓ chest scale"*. A station only. The fraction is blurred; the plate draws 6.17.',
    resolve: (c) => right(c.p('2'), c.d.chestScale / 3),
  },
  {
    id: '19',
    part: 'forepart',
    book: '19 from 18 = ¼ chest scale',
    reading: '4½in on: the **bottom of the forepart\'s scye** — Diagram 15\'s 20. The scye passes through it.',
    resolve: (c) => right(c.p('18'), c.d.chestScale / 4),
  },
  {
    id: '20',
    part: 'forepart',
    book: '20 from 19 = 2″, 21 from 2 = ½ chest plus 2½″.',
    reading: '2in on — Diagram 15\'s 21, which is 2¼ on there. **The front of scye**: 26 is 1in above it and the front pitch ¾in.',
    resolve: (c) => right(c.p('19'), 2),
  },
  {
    id: '21',
    part: 'forepart',
    book: '20 from 19 = 2″, 21 from 2 = ½ chest plus 2½″.',
    reading: 'The **centre line** on the chest line, 20½in from the centre back — Diagram 15\'s 22 at 2¾. The ½ is blurred; the tailor reads 2½, and the plate draws 20.42.',
    resolve: (c) => right(c.p('2'), c.m.chest / 2 + 2.5),
  },
  {
    id: '22',
    part: 'forepart',
    book: '22 from 20 = ⅙ working scale plus ½″',
    reading: '3½in in front of 20 — Diagram 15\'s 23. The glyph looks like an eighth, which would put 22 at 15¼; the plate draws 16.04, a sixth\'s 16.',
    resolve: (c) => right(c.p('20'), c.d.workingScale / 6 + 0.5),
  },
  {
    id: '23',
    part: 'forepart',
    book: 'Square up from 22 to locate 23 on the line from 0',
    reading: 'The **front neck point**, on the top line above 22 — Diagram 15 squares its 24 above the line; this page puts it on it.',
    resolve: (c) => at(c.p('22').x, c.p('0').y),
  },
  {
    id: '26',
    part: 'forepart',
    book: '25 from 24 = 1″, 26 from 20 = 1″',
    reading: '1in above 20: the **front of scye**, where the guide line from 25 comes down.',
    resolve: (c) => up(c.p('20'), 1),
  },
  {
    id: '24',
    part: 'forepart',
    book: 'Draw a line from 23 to 9, and on this line mark 24 from 23 the same as from 7 to 11 on the back, less ¼″',
    reading: 'On the line 23 → 9, the back shoulder\'s length less ¼in from 23 — the tailor reads the blurred fraction as ¼, Vol. I\'s shoulder ease. A construction point: the shoulder seam ends at 25, an inch on toward 26.',
    resolve: (c) => along(c.p('23'), c.p('9'), dist(c.p('7'), c.p('11')) - 0.25),
  },
  {
    id: '25',
    part: 'forepart',
    book: '25 from 24 = 1″, 26 from 20 = 1″',
    reading: 'The **forepart\'s shoulder point**, 1in from 24 **on the line 24 → 26** (the tailor) — down toward the front of scye, which is where the plate draws it. The shoulder seam is 23 → 25.',
    resolve: (c) => along(c.p('24'), c.p('26'), 1),
  },
  {
    id: 'SK',
    part: 'forepart',
    book: 'Connect 25–26 by guide line, and shape the scye from 25 through 26 and 19 to 17, hollowing ½″ behind the guide line',
    reading: 'The **hollow**: ½in off the middle of the guide 25 → 26, **away from the armhole** — hollowed into the forepart, the guide left behind it. The plate draws the scye 0.63in in front of its dashed guide there, and Diagram 15\'s 29 is the same ½in the same way. The page does not say where along the guide; the middle is Diagram 15\'s. Not lettered.',
    resolve: (c) => {
      const mid = halfway(c.p('25'), c.p('26'));
      const n = normalTo(c.p('25'), c.p('26'), mid, c.p('23'));
      return { x: mid.x + n.x * 0.5, y: mid.y + n.y * 0.5 };
    },
  },
  {
    id: '17F',
    part: 'forepart',
    book: 'shape the scye from 25 through 26 and 19 to 17, … another "step" is formed at 17',
    reading: 'Where the **forepart\'s scye ends**: the step\'s width in front of 17, level — the side body\'s 17B the other way round. Not lettered on the page.',
    resolve: (c) => right(c.p('17'), STEP),
  },

  // -- the waist ------------------------------------------------------------------------
  {
    id: 'B',
    part: 'forepart',
    book: 'Square down from 21 to locate B, C and D, the centre line',
    reading: 'The centre line on the waist line.',
    resolve: (c) => at(c.p('21').x, c.p('3').y),
  },
  {
    id: 'C',
    part: 'forepart',
    book: 'Square down from 21 to locate B, C and D, the centre line',
    reading: 'The centre line on the bottom line — the page does not say where C is; the plate draws it on line 5.',
    resolve: (c) => at(c.p('21').x, c.p('5').y),
  },
  {
    id: 'D',
    part: 'forepart',
    book: 'D is 1″ below C; F from 21 and G from D are each ¾″.',
    reading: '1in below C: the front drops an inch below the back\'s bottom line.',
    resolve: (c) => down(c.p('C'), 1),
  },
  {
    id: 'E',
    part: 'forepart',
    book: 'Measure from 3 to E ½ waist measure plus 2¾″',
    reading: 'On the waist line, ½ waist + 2¾ from the centre back — Diagram 15 applies ½ waist + 2½. The fraction is blurred on the scan; the tailor reads 2¾, and the plate draws 18.90. What lies between E and B is split between the side seam and the under-arm dart.',
    resolve: (c) => right(c.p('3'), c.m.waist / 2 + 2.75),
  },
  {
    id: '27',
    part: 'forepart',
    book: 'Measure from B to E and take out ½† of this amount from M to 27,',
    reading: 'The forepart\'s side seam at the **waist**, half of E → B in front of M. The glyph is blurred and first read ⅓; ½ is what the plate draws — its M → 27 is 0.89 against ½ of its E → B, 0.875 with E at 2¾ — and what makes sense of the under-arm dart taking *"the remaining ½"*. The tailor: the illustration takes a bigger cut here.',
    resolve: (c) => right(c.p('M'), (c.p('B').x - c.p('E').x) / 2),
  },
  {
    id: '30',
    part: 'forepart',
    book: '29 and 30 are each ½″ from the line down from 16',
    reading: 'The forepart\'s side seam at the **seat**, ½in **behind** the line.',
    resolve: (c) => left(c.p('4S'), 0.5),
  },
  {
    id: 'V30',
    part: 'forepart',
    book: 'Patrol pattern, with side vents 4½″ long. … continuing to the bottom; mark the vents',
    reading: 'The **top of the vent** on the forepart\'s side seam: where it comes down to 4½in above the bottom line — on the example, below 30. Not lettered on the page.',
    resolve: (c) => ventTop(new Proxy({} as No1DressPoints, { get: (_, id) => c.p(id as No1DressPointId) }), 'forepart', c.p('5').y + VENT_LENGTH),
  },
  {
    id: 'V30X',
    part: 'forepart',
    book: '…mark the vents',
    reading: 'The forepart\'s **vent extension**, `ventForepart` behind V30 — the strip the plate hatches behind the forepart\'s edge. Not lettered on the page.',
    resolve: (c) => left(c.p('V30'), figure('ventForepart', c.t)),
  },
  {
    id: '30H',
    part: 'forepart',
    book: '…mark the vents',
    reading: 'The forepart\'s vent extension at the bottom line: `ventForepart` behind the seam line\'s own foot, plumb below 30. The forepart\'s hem leaves it for G. Not lettered on the page.',
    resolve: (c) => at(c.p('30').x - figure('ventForepart', c.t), c.p('5').y),
  },
  {
    id: 'K',
    part: 'forepart',
    book: 'A single-seam front dart is located at K, about 3″ back from E',
    reading: 'On the waist line, 3in behind E. The dart through it is **single-seam** — sewn, not cut — and takes ½in at the waist (the tailor: "just a seam, ½ total"), running from `FRONT_DART_TOP_BELOW_CHEST` under the chest line, inside the breast pocket, down to the side pocket (the plate draws its line from the breast pocket\'s bottom; the tailor wants it longer).',
    resolve: (c) => left(c.p('E'), 3),
  },
  {
    id: 'H',
    part: 'forepart',
    book: 'H is about 1″ below the chest line, strike the under-arm dart from this point to the pocket.',
    reading: 'The **under-arm dart\'s point**, 1in below the chest line, `underArmDartFrom19` in front of 19 (read). The dart runs plumb from it to the side pocket and is **½ of E → B** wide at the waist.',
    resolve: (c) => at(c.p('19').x + figure('underArmDartFrom19', c.t), c.p('2').y - 1),
  },

  // -- the neck and the front edge --------------------------------------------------------
  {
    id: '31',
    part: 'forepart',
    book: '31 from 23 = ⅙ neck measure less ¼″',
    reading: 'Down 22\'s vertical, 2¼in: the depth of the front neck. The plate draws 2.12.',
    resolve: (c) => down(c.p('23'), c.m.neck / 6 - 0.25),
  },
  {
    id: 'F',
    part: 'forepart',
    book: 'D is 1″ below C; F from 21 and G from D are each ¾″.',
    reading: 'The left forepart\'s **front edge** on the chest line, ¾in in front of the centre line.',
    resolve: (c) => right(c.p('21'), 0.75),
  },
  {
    id: 'G',
    part: 'forepart',
    book: 'D is 1″ below C; F from 21 and G from D are each ¾″.',
    reading: 'The front edge at the bottom, ¾in in front of D.',
    resolve: (c) => right(c.p('D'), 0.75),
  },
  {
    id: '33',
    part: 'forepart',
    book: 'Draw a line from 31, on a slight slope, thus locating 32 and 33',
    reading: 'Where the line from 31 meets the **centre line**: the top of the front edge — *"Draw the front edge of the left forepart from 33 through F down to G"*. The page does not say what fixes 33; the plate draws it 0.26in short of the centre line, inside its hand, and the tailor confirms it. The slope is `neckLineSlope`, read.',
    resolve: (c) => at(c.p('21').x, c.p('31').y - figure('neckLineSlope', c.t) * (c.p('21').x - c.p('31').x)),
  },
  {
    id: '32',
    part: 'forepart',
    book: 'For the final establishment of 32, measure from 0 to 7 on the back neck, place this amount at 23 and continue to 32, half the neck measure plus 1″. (This measurement should be checked, allowing for a ½″ dart being taken out)',
    reading: 'On the line 31 → 33, where the back neck and the front neck from 23 together come to ½ neck + 1in **once the ½in neck dart is sewn** — so the drafted front neck is ½in longer than that leaves it. The front neck is drawn plumb from 23 and arrives along the line. **The plate\'s neck is 1.3in shorter**: its drawn neck reaches this length at 33, not 32. On the list.',
    resolve: (c) => frontNeckPoint(c.p('0'), c.p('7'), c.p('1'), c.p('23'), c.p('31'), c.p('33'), c.m.neck / 2 + 1 + 0.5, c.t),
  },

  // -- the pockets -------------------------------------------------------------------------
  {
    id: 'BPT',
    part: 'pocket',
    book: 'Two breast pockets with centre pleats with three-point flaps and buttons; … Pockets approximately 6½″ wide and 7″ deep from the top edge of flap.',
    reading: 'The **breast pocket flap\'s top**, at its middle: `breastPocketForward` in front of 22\'s vertical and `breastPocketAboveChest` above the chest line — both read off the plate, the pocket following the diagram\'s proportions (the tailor). Not lettered.',
    resolve: (c) => at(c.p('22').x + figure('breastPocketForward', c.t), c.p('2').y + figure('breastPocketAboveChest', c.t)),
  },
  {
    id: 'SPF',
    part: 'pocket',
    book: 'The patches should be approximately 7½″ wide at the mouth, 9½″ wide at the bottom, and 10″ deep—measured from top of flap, which will be placed in line with bottom button.',
    reading: 'The **side pocket\'s top front corner**: `sidePocketBehindCentreLine` behind the centre line, the mouth\'s middle `sidePocketTop` of the way from the waist to the hem, and the mouth **parallel to the hem** (the tailor), falling toward the front as the hem does beneath it. The patch follows the diagram\'s proportions, not the spec\'s figures (the tailor). Not lettered.',
    resolve: (c) => {
      const p = new Proxy({} as No1DressPoints, { get: (_, id) => c.p(id as No1DressPointId) });
      const xf = c.p('21').x - figure('sidePocketBehindCentreLine', c.t);
      const xb = xf - figure('sidePocketWidth', c.t);
      const slope = (hemYAt(p, xf) - hemYAt(p, xb)) / (xf - xb);
      const mid = hemYAt(p, (xf + xb) / 2);
      return at(xf, c.p('3').y + figure('sidePocketTop', c.t) * (mid - c.p('3').y) + (slope * (xf - xb)) / 2);
    },
  },
  {
    id: 'SPB',
    part: 'pocket',
    book: 'The patches should be approximately 7½″ wide at the mouth …',
    reading: 'The side pocket\'s top back corner, `sidePocketWidth` behind SPF on the line parallel to the hem. The under-arm dart closes just under the mouth.',
    resolve: (c) => {
      const p = new Proxy({} as No1DressPoints, { get: (_, id) => c.p(id as No1DressPointId) });
      const xf = c.p('SPF').x;
      const xb = xf - figure('sidePocketWidth', c.t);
      const slope = (hemYAt(p, xf) - hemYAt(p, xb)) / (xf - xb);
      return at(xb, c.p('SPF').y - slope * (xf - xb));
    },
  },
  {
    id: 'SBF',
    part: 'pocket',
    book: 'The patches should be approximately 7½″ wide at the mouth, 9½″ wide at the bottom, and 10″ deep—measured from top of flap',
    reading: 'The side patch\'s **bottom front corner**, plumb below SPF, `sidePocketBottom` of the way from the waist to the hem beneath it — the bottom runs parallel to the hem (the tailor). On the example the patch is 9.9in deep, the spec\'s 10. Not lettered.',
    resolve: (c) => {
      const p = new Proxy({} as No1DressPoints, { get: (_, id) => c.p(id as No1DressPointId) });
      const hem = hemYAt(p, c.p('SPF').x);
      return at(c.p('SPF').x, c.p('3').y + figure('sidePocketBottom', c.t) * (hem - c.p('3').y));
    },
  },
  // -- the under-arm dart, and the front pitch ------------------------------------------------
  {
    id: 'UW',
    part: 'forepart',
    book: 'strike the under-arm dart from this point to the pocket. This dart is suppressed the remaining ½ of the amount between E and B',
    reading: 'The dart\'s **back leg at the waist**, on its straight line from H to UP leaning `underArmDartLean` forward. The front leg stands `UNDER_ARM_DART_SHARE` of E → B in front of it here (a quarter, the plate\'s proportion, where the text reads *"the remaining ½"*): the plate takes the whole suppression on the front side and runs the back leg straight. Not lettered.',
    resolve: (c) => {
      const lean = Math.tan((figure('underArmDartLean', c.t) * Math.PI) / 180);
      return at(c.p('H').x + lean * (c.p('H').y - c.p('3').y), c.p('3').y);
    },
  },
  {
    id: 'UP',
    part: 'forepart',
    book: 'strike the under-arm dart from this point to the pocket.',
    reading: 'The under-arm dart\'s **lower point**, on its back leg `underArmDartBelowMouth` under the side pocket\'s mouth — the tailor\'s *"a few inches under the pocket mouth"*. Both legs close here; below the waist the dart is a long slender taper. Not lettered.',
    resolve: (c) => {
      const lean = Math.tan((figure('underArmDartLean', c.t) * Math.PI) / 180);
      const xAt = (y: number): number => c.p('H').x + lean * (c.p('H').y - y);
      const mouth = c.p('SPB').y + ((c.p('SPF').y - c.p('SPB').y) * (xAt(c.p('SPB').y) - c.p('SPB').x)) / (c.p('SPF').x - c.p('SPB').x);
      const y = mouth - figure('underArmDartBelowMouth', c.t);
      return at(xAt(y), y);
    },
  },
  {
    id: 'FP',
    part: 'forepart',
    book: 'First mark the pitches on the jacket. The front one is ¾″ above 20 and the back one is at 12.',
    reading: 'The **front pitch**, on the front scye ¾in above the chest line, where the scye comes down past 26 — the plate draws its cross there. The sleeve\'s pitch is set to it. Not lettered on the page.',
    resolve: (c) => {
      const p = new Proxy({} as No1DressPoints, { get: (_, id) => c.p(id as No1DressPointId) });
      return scyeAtHeight(p, frontScye(p, c.t).segments, c.p('20').y + FRONT_PITCH_ABOVE_20, c.p('19').x);
    },
  },
];

export function draftNo1DressJacket(
  m: UniformJacketMeasures = NO1_DRESS_EXAMPLE_MEASURES,
  t?: SeamTuning,
): { points: No1DressPoints } {
  const points = resolvePoints(NO1_DRESS_POINTS, m, deriveJacket(m), 'draftNo1DressJacket', t);
  return { points };
}
