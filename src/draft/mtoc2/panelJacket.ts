/**
 * The S.B. Panel Jacket — **MTOC Vol. II, Diagram 39, pp. 131–133** — as a reviewable
 * table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as printed, `reading:` in plain English,
 * `resolve:` in code. Correct a `reading` and its `resolve` together, never one alone.
 * `npm run draft:table -- mtoc2-sb-panel-jacket` prints them beside the coordinates they
 * produce. The transcription and the plate's calibration are in
 * `docs/sources/mtoc2/sb-panel-jacket/README.md`.
 *
 * ---------------------------------------------------------------------------
 * THE FIRST LADIES' COAT, AND THE FIRST WITH FOUR BODY PIECES A SIDE
 * ---------------------------------------------------------------------------
 * A back, a **side-body**, a **side panel** and a **front panel**. The page names three —
 * *"a centre back-seam, side-body, and front panel"* — and draws four: the front is
 * divided again by a seam from the shoulder at 18/22 over the bust point at 19 to the hem,
 * the trade's panel seam, and the *"difference taken out between 18 and 22"* is that
 * seam's shoulder dart. So the armhole crosses three seams and the shoulder seam is sewn
 * to two pieces, which no other coat here does.
 *
 * It is the same house as Vol. I's lounge — the scale is Vol. I's working scale with
 * "bust" for "chest", 6 and 7 are the lounge's 7 and 8, the ¼in step at the top of the
 * side seam is the lounge's step at 18, and the back scye ending ⅜in past it is the
 * lounge's *"⅜″ below the step"* — and a different author, F. Whitworth Green, whose
 * drafts are **net** and whose bust is applied **net**. Vol. I does not get a vote on what
 * a figure here means; where a construction is the lounge's, the record says so.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**. The origin is the page's own 0 at the top of the back
 * construction line; the draft builds **downward**, so every y below the top line is
 * negative, and x runs from the centre back toward the front. The frame is six lines
 * squared from 0: the top line (0, 6, 11), line 1 (9, 10), line 2 the bust line (2, 8,
 * 14, 15, 19, 24), line 3 the waist (3x, 12, 26, 28, 30, X, 20, B, C), line 4 the hip
 * (13, 27, 31, 29) and line 5 the bottom.
 *
 * **Three points are measured from the back SEAM and not from the line.** *"8 from the
 * back-seam at 2"*, *"14 from the back-seam at 2"*, *"15 from the same position on the
 * back-seam"*: the centre back seam is drawn straight from 0 to 3x, ½in in at the waist,
 * so at the bust line it stands ¼in in front of the construction line and the three
 * widths start there. p. 130 explains why — the half bust is applied *"from the centre
 * back seam (on the bust-line) to the centre front … net"* — and the plate draws 14 and
 * 15 from the line instead; see the module's `drawn` table.
 */

import type { Point } from '../../geom/types';
import type { PointDef as GenericPointDef } from '../engine';
import { resolvePoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { lapelEdgeBelly } from '../lapel';
import type { PocketMouth } from '../pockets';
import { along, at, dist, down, halfway, left, onLineAtY, right, tapeMeetsArc, up } from '../bookGeometry';
import { PANEL_JACKET_FIGURES, lowerBackScye, pointOnSegmentsAtY, underarmDeparture } from './panelJacketSeams';
import {
  LADIES_JACKET_EXAMPLE_MEASURES,
  ladiesJacketDerived,
  type LadiesJacketDerived,
  type LadiesJacketMeasures,
} from './ladiesMeasures';

export type PanelJacketPointId =
  // the frame
  | '0' | '1' | '2' | '3' | '4' | '5' | '3X' | '2X' | '5X'
  // the back
  | '6' | '7' | '8' | '8X' | '9' | '10' | 'H' | '11' | 'SP' | 'D' | '25' | 'BS'
  | '12' | '13' | 'BH'
  // the side-body's top corner and its two edges
  | '8XS' | '26' | '27' | '28' | '29' | '27H' | '29H'
  // the front's frame, shoulder and scye
  | '14' | '15' | '16' | '17' | '21' | '18' | '19' | '20' | '22' | '23' | '24' | 'FP'
  // the panel seam and the side panel's back edge
  | 'A' | 'X' | '30' | '31' | '31H' | 'FH'
  // the centre front, the front edge, the revers and the gorge
  | 'B' | 'C' | 'CH' | 'CF' | 'FW' | 'FEH' | 'BK' | 'BT' | '32' | 'N' | 'LP' | 'LB'
  // the pocket and the small dart above it
  | 'PB' | 'PF' | 'DT' | 'DL' | 'DR';

type PointDef = GenericPointDef<PanelJacketPointId, LadiesJacketMeasures, LadiesJacketDerived>;
export type PanelJacketPoints = Record<PanelJacketPointId, Point>;

// -- figures the page states ---------------------------------------------------------

/** *"4 from 3 is 7″ for the hip line"* — and p. 130: the hip *"applied … about 7″ down from the waist"*. */
const WAIST_TO_HIP = 7;

/** *"3x from 3 = ½″"* — the centre back seam's run-in at the waist. */
const BACK_SEAM_AT_WAIST = 0.5;

/** *"8x from 8 = 2″"* — up, on the across-back vertical. */
const STEP_ABOVE_BUST = 2;

/** *"…making a ¼″ "step" at the last point"* — at 8x, on the side-body. */
const STEP = 0.25;

/** *"…to a position ⅜″ in front of 8x"* — where the back scye ends. */
const BACK_SCYE_PAST_STEP = 0.375;

/** *"D … is 2¼″ below 9"* and *"25, 1½″ below D"* — the two back pitches. */
const D_BELOW_9 = 2.25;
const LOWERED_PITCH_BELOW_D = 1.5;

/** *"Mark front pitch ½″ above 14."* */
const FRONT_PITCH_ABOVE_14 = 0.5;

/** *"…make the front edge 1½″ beyond this line"* — the wrap, off the centre front line. */
const FRONT_EDGE_BEYOND_CENTRE = 1.5;

/**
 * How wide a button is: **32 ligne**, the trade's size for a jacket front, as MTOC Vol. I's
 * lounge takes it. Not stated by the page, which draws none.
 */
export const LIGNE = 1 / 40;
export const BUTTON_DIAMETER = 32 * LIGNE;

/**
 * The jets on the pocket: a quarter inch each, the tailor's figure for a welt, as on the
 * dinner jacket — the page says only *"A jetted side pocket is shown."*
 */
export const POCKET_JETS = 0.5;

// -- the figures the page leaves to the drawing, declared ---------------------------

/**
 * Everything below is either **read off the plate** through its proven frame — the
 * revers, the pocket and the panel seam's hem are *"as shown"* and *"to taste"* on the
 * page — or **guessed** where the page draws nothing to scale.
 */
export const PANEL_JACKET_STYLE_FIGURES: readonly SeamFigure[] = [
  {
    key: 'shoulderEase',
    label: 'the back shoulder, longer than the two front shoulders by',
    value: 0.25,
    min: 0,
    max: 0.5,
    step: 0.0625,
    unit: 'in',
    basis: 'guessed',
    why: '"with the usual allowance for a little of the back to be eased in" — the amount is not printed. A quarter inch is the house\'s own, Vol. I\'s "25 from 24 is the same as from 8 to 16, less ¼″"',
  },
  {
    key: 'lapelPointBeyond',
    label: 'the lapel point, beyond the front edge line',
    value: 1.4,
    min: 0.5,
    max: 2.5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"Shape lines of revers to taste." Read off the plate: the point stands 1.4in in front of the front edge\'s line at its own height',
  },
  {
    key: 'lapelPointBelow',
    label: 'the lapel point, below the top line at 16',
    value: 2.3,
    min: 1,
    max: 4,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Read off the plate, which draws the point 2.3in below 16\'s level — about half an inch below 32',
  },
  {
    key: 'gorgeRun',
    label: 'the gorge, from 32 out to the notch',
    value: 1.7,
    // Below about 1.05 the gorge with its ¾ drop stands too steep for the front neck to
    // leave 32 along it and still arrive at 17 plumb.
    min: 1.1,
    max: 2.5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The collar\'s seam from 32 to the notch, 1.7in on the plate. The page draws a notch and gives it no figure',
  },
  {
    key: 'gorgeDrop',
    label: 'the notch, below 32',
    value: 0.75,
    // Inside the gorge's own run: 1.7in out cannot drop more than 1.7.
    min: 0.15,
    max: 1.25,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The gorge runs down and forward from 32 on the plate: its far end is ¾in lower than 32',
  },
  {
    key: 'breakBelowWaist',
    label: 'the button and the break, below the waist line',
    value: 1,
    min: 0,
    max: 3,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: '"The revers turn low to a single button just below the waist line." Just below is not a figure; an inch is a guess and the plate\'s crease line meets the front edge about there',
  },
  {
    key: 'lapelEdgeRound',
    label: 'the lapel edge, round off its chord',
    value: 0.43,
    min: 0,
    max: 0.8,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: '"to taste". The tailor\'s own 0.43, carried from the other English lapels here, because the plate draws a fourteen-inch roll whose belly a 1-bit scan does not settle',
  },
  {
    key: 'frontPanelHemSpring',
    label: 'the panel seam\'s hem corner, in front of 20\'s vertical',
    value: 0.3,
    min: 0,
    max: 1,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"Shape the front panels, as shown." Both edges of the panel seam meet again at the hem on the plate, 0.3in in front of the line squared down from 19 — so the ½in at X is suppression that dies out by the bottom',
  },
  {
    key: 'sidePanelHemSpring',
    label: 'the side panel\'s hem corner, behind 31',
    value: 0.28,
    min: 0,
    max: 0.75,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"Shape the side panels, as shown." The plate runs the side panel\'s back edge on past 31 to the bottom on the same lean, ending 0.28in behind 31\'s vertical, where every other seam here drops plumb from its hip point',
  },
  {
    key: 'pocketBelowWaist',
    label: 'the pocket mouth, below the waist line',
    value: 2,
    min: 0.5,
    max: 4,
    step: 0.125,
    unit: 'in',
    basis: 'read',
    why: '"A jetted side pocket is shown." Level, 2in below the waist on the plate',
  },
  {
    key: 'pocketBehind30',
    label: 'the pocket mouth\'s back end, in front of 30',
    value: 1,
    min: 0,
    max: 3,
    step: 0.125,
    unit: 'in',
    basis: 'read',
    why: 'The mouth starts an inch in front of the side panel\'s back edge on the plate',
  },
  {
    key: 'pocketMouth',
    label: 'the pocket mouth',
    value: 4,
    min: 3,
    max: 6.5,
    step: 0.125,
    unit: 'in',
    basis: 'read',
    why: '4.1in on the plate — shorter than the 6½ every men\'s coat here takes, and the page gives no figure',
  },
  {
    key: 'pocketDartHeight',
    label: 'the small dart above the pocket, mouth to point',
    value: 5.3,
    min: 2,
    max: 8,
    step: 0.1,
    unit: 'in',
    basis: 'read',
    why: 'The plate draws a narrow dart rising from the middle of the pocket mouth to 3.3in above the waist; the page never mentions it',
  },
];

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(PANEL_JACKET_STYLE_FIGURES, key, t);

/** The pocket dart's width at the mouth — a guess; the plate's lens is a pen-stroke wide. */
export const POCKET_DART_WIDTH = 0.25;

// -- constructions the seams, pieces and annotations share --------------------------

/** The pocket mouth, back end first. */
export function pocketMouth(p: PanelJacketPoints): PocketMouth {
  return { back: p['PB'], front: p['PF'] };
}

/** The one button, on the centre front line at the break. */
export function frontButtons(p: PanelJacketPoints): readonly Point[] {
  return [p['BT']];
}

/** The pocket dart, as its lens: the point, and the two legs at the mouth. */
export function pocketDartRing(p: PanelJacketPoints): readonly Point[] {
  return [p['DT'], p['DL'], p['DR'], p['DT']];
}

// -- the draft ------------------------------------------------------------------------

export const PANEL_JACKET_POINTS: readonly PointDef[] = [
  // -- the frame ---------------------------------------------------------------------
  {
    id: '0',
    part: 'frame',
    book: 'Square from 0.',
    reading: 'The origin, at the top of the back construction line. The draft builds downward and every y below is negative.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'frame',
    book: '1 from 0 = ¹⁄₁₂ scale.',
    reading: 'Line 1, 1½in below the top line at an 18in scale. It carries 9 and 10 and nothing else — the line the back shoulder is built over, where the men\'s lounge has 9 and 10 at a quarter and a half of the scye depth.',
    resolve: (c) => down(c.p('0'), c.d.scale / 12),
  },
  {
    id: '2',
    part: 'frame',
    book: '2 from 0 = ¼ scale plus 3″.',
    reading: 'The **bust line** — the depth of scye, 7½in at an 18in scale. Vol. I takes half the scale (9in) for a man; a quarter plus 3in is 1½in less.',
    resolve: (c) => down(c.p('0'), c.d.scale / 4 + 3),
  },
  {
    id: '3',
    part: 'frame',
    book: '3 from 0 = waist length.',
    reading: 'The **waist line**, the taken length straight down the back — 15½in. No quarter-inch added, as Vol. I adds for a coat worn over a waistcoat.',
    resolve: (c) => down(c.p('0'), c.m.waistLength),
  },
  {
    id: '4',
    part: 'frame',
    book: '4 from 3 is 7″ for the hip line',
    reading: 'The **hip line**, a flat 7in below the waist — p. 130: the hip is taken at its widest, about 10in down, *"but is applied on the draft … about 7″ down from the waist"*. Nothing is measured on it here: 13, 27, 31 and 29 are all stated inches.',
    resolve: (c) => down(c.p('3'), WAIST_TO_HIP),
  },
  {
    id: '5',
    part: 'frame',
    book: '5 from 0 is the full length.',
    reading: 'The **bottom line**, 26½in down.',
    resolve: (c) => down(c.p('0'), c.m.fullLength),
  },
  {
    id: '3X',
    part: 'back',
    book: '3x from 3 = ½″; the centre back seam is drawn from 0 to 3x and is continued straight from the last point to the bottom.',
    reading: 'The centre back seam\'s waist point, ½in **in** (toward the front). The seam is one straight line from 0 through 3x, produced to the bottom — a real seam on this coat, *"a centre back-seam"*, where the men\'s lounge presses its shaping open.',
    resolve: (c) => right(c.p('3'), BACK_SEAM_AT_WAIST),
  },
  {
    id: '5X',
    part: 'back',
    book: '…and is continued straight from the last point to the bottom.',
    reading: 'Where that line reaches the bottom line — ⅞in in at 26½in. Not lettered on the page.',
    resolve: (c) => onLineAtY(c.p('0'), c.p('3X'), c.p('5').y),
  },
  {
    id: '2X',
    part: 'back',
    book: '8 from the back-seam at 2 …',
    reading: 'Where the centre back seam crosses the **bust line** — ¼in in front of the construction line at 7½in down, since the seam runs straight from 0 to ½in at 15½. Not lettered on the page, and three widths are measured from it: 8, 14 and 15.',
    resolve: (c) => onLineAtY(c.p('0'), c.p('3X'), c.p('2').y),
  },

  // -- the back's neck and shoulder --------------------------------------------------
  {
    id: '6',
    part: 'back',
    book: '6 from 0 = ⅙ scale less ¼″; 7 is ¾″ up from 6.',
    reading: 'The back neck width along the top line, 2¾in. A construction point: the neck is shaped to 7. Vol. I\'s lounge takes ⅙ scale **plus** ¼ for the same point; a lady\'s neck is half an inch narrower.',
    resolve: (c) => right(c.p('0'), c.d.scale / 6 - 0.25),
  },
  {
    id: '7',
    part: 'back',
    book: '6 from 0 = ⅙ scale less ¼″; 7 is ¾″ up from 6.',
    reading: 'The **back neck point**, ¾in above the top line. The neck is shaped from 0 to it and the shoulder seam leaves it.',
    resolve: (c) => up(c.p('6'), 0.75),
  },
  {
    id: '8',
    part: 'back',
    book: '8 from the back-seam at 2 is the across-back measure.',
    reading: 'The **across-back point**, on the bust line, the half across-back forward of the **seam** at 2X — not of the construction line. No figure is printed; the example takes 6¾, which is about what the plate draws. The side seam\'s two edges run down past it, on one line for their top two inches on the plate, and neither is drafted through it.',
    resolve: (c) => right(c.p('2X'), c.m.halfBack),
  },
  {
    id: '8X',
    part: 'back',
    book: 'Square up to locate 8x and 9. 8x from 8 = 2″; …',
    reading: '2in straight up from 8. The **top of the side seam**: the side-body\'s scye rounds to it with a ¼in step, and the back\'s scye ends ⅜in in front of it. The plate draws its dot a quarter inch behind the vertical, at the step\'s far end.',
    resolve: (c) => up(c.p('8'), STEP_ABOVE_BUST),
  },
  {
    id: '9',
    part: 'back',
    book: '…9 is fixed on the line squared from 1.',
    reading: 'The same vertical crossing line 1. It is where the back pitch D is measured down from, and the line 8–9 is what the shoulder point stands outside of.',
    resolve: (c) => at(c.p('8').x, c.p('1').y),
  },
  {
    id: '10',
    part: 'back',
    book: '10 from 1 = ⅓ scale; square up and down.',
    reading: '6in along line 1 from the construction line — Vol. I\'s *"11 from 1 is ⅓ chest scale"*, the same construction. Squared up to 11 and down to H. The plate draws it a quarter inch short.',
    resolve: (c) => right(c.p('1'), c.d.scale / 3),
  },
  {
    id: 'H',
    part: 'back',
    book: 'H from 10 is ½″ and 11 is located on the line squared from 0.',
    reading: '½in below 10. **The far end of the front shoulder\'s guide line**: 21 is marked on the line from 17 to H, and it is the only thing H does — Vol. I\'s 14, which its forepart neck point is also joined to.',
    resolve: (c) => down(c.p('10'), 0.5),
  },
  {
    id: '11',
    part: 'back',
    book: 'H from 10 is ½″ and 11 is located on the line squared from 0.',
    reading: 'Above 10 on the top line. The back shoulder seam passes through it: a point the seam is ruled through, not a corner.',
    resolve: (c) => at(c.p('10').x, c.p('0').y),
  },
  {
    id: 'SP',
    part: 'back',
    book: 'Draw the back shoulder-seam from 7 through 11 to a position ⅚″ outside the line 8–9.',
    reading: 'The **back shoulder point**: the line from 7 through 11 produced until it is ⅚in in front of the 8–9 vertical. **The fraction is doubtful** — its denominator matches the page\'s 6 and not its 8, but ⅚ is an odd figure and the plate draws about ⅝. On the list. The shoulder seam is 5.2in long at ⅚.',
    resolve: (c) => {
      const x = c.p('8').x + 5 / 6;
      const a = c.p('7');
      const b = c.p('11');
      return { x, y: a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x) };
    },
  },

  // -- the back's scye and side seam -------------------------------------------------
  {
    id: 'D',
    part: 'back',
    book: 'D marks the standard back-pitch point: it is 2¼″ below 9.',
    reading: 'The **back pitch**, on the 8–9 vertical 2¼in below line 1. The back scye passes through it plumb.',
    resolve: (c) => down(c.p('9'), D_BELOW_9),
  },
  {
    id: 'BS',
    part: 'back',
    book: 'Shape the back scye, as shown, from the shoulder-point through D to a position ⅜″ in front of 8x.',
    reading: 'Where the **back scye ends and the back\'s side seam begins**: ⅜in in front of 8x, level with it. Vol. I\'s lounge ends its forepart scye *"⅜″ below the step on the back"* and the ⅜ is eased in; here it is the back that reaches ⅜in past the side-body\'s step, and the plate draws the two edges below as one line for two inches. Not lettered on the page.',
    resolve: (c) => right(c.p('8X'), BACK_SCYE_PAST_STEP),
  },
  {
    id: '12',
    part: 'back',
    book: '12 from 3x = 4″; 13 from 4 = 4½″. (These amounts are variable according to the seam placement desired.)',
    reading: 'The back\'s side seam at the **waist**, 4in in front of the seam at 3x — so the back is 4in wide at the waist net.',
    resolve: (c) => right(c.p('3X'), 4),
  },
  {
    id: '13',
    part: 'back',
    book: '12 from 3x = 4″; 13 from 4 = 4½″. (These amounts are variable according to the seam placement desired.)',
    reading: 'The back\'s side seam at the **hip**, 4½in from the construction line at 4 — from the line this time, the seam being ⅔in in there.',
    resolve: (c) => right(c.p('4'), 4.5),
  },
  {
    id: 'BH',
    part: 'back',
    book: '(not stated)',
    reading: 'The back\'s side seam at the bottom: plumb below 13, which is how the plate draws every seam below the hip line. Not lettered on the page.',
    resolve: (c) => at(c.p('13').x, c.p('5').y),
  },

  // -- the side-body -----------------------------------------------------------------
  {
    id: '8XS',
    part: 'sidebody',
    book: 'Curve the scye from 21 through 23 and 24 round to 8x, making a ¼″ "step" at the last point.',
    reading: 'The **side-body\'s top corner**: the ¼in step taken **back** from 8x, level, which is the way the plate ticks it — from 8x\'s dot to the vertical. The scye ends at 8x and the piece\'s back edge starts here, a quarter inch behind it, so that the edge\'s allowance stands proud of the armhole\'s: Vol. I\'s step at 18, on the side-body instead of the back. Not lettered on the page.',
    resolve: (c) => left(c.p('8X'), STEP),
  },
  {
    id: '26',
    part: 'sidebody',
    book: '26 from 12 = 1½″; 27 from 13 = ½″.',
    reading: 'The side-body\'s back edge at the **waist**, 1½in in front of the back\'s — the seam\'s whole suppression at the waist.',
    resolve: (c) => right(c.p('12'), 1.5),
  },
  {
    id: '27',
    part: 'sidebody',
    book: '26 from 12 = 1½″; 27 from 13 = ½″.',
    reading: 'The side-body\'s back edge at the **hip**, ½in in front of the back\'s: the two edges run ½in apart from the hip to the bottom, which is the flare over the seat.',
    resolve: (c) => right(c.p('13'), 0.5),
  },
  {
    id: '28',
    part: 'sidebody',
    book: '28 from 26 = 2¼″; 29 from 27 = 3½″.',
    reading: 'The side-body\'s front edge at the **waist**: the piece is 2¼in wide there.',
    resolve: (c) => right(c.p('26'), 2.25),
  },
  {
    id: '29',
    part: 'sidebody',
    book: '28 from 26 = 2¼″; 29 from 27 = 3½″.',
    reading: 'The side-body\'s front edge at the **hip**, 3½in from 27 — a quarter inch in front of 28, so the front edge runs plumb-ish while the back edge springs. **Which of 29 and 31 is which edge the plate settles**: the line from 28 runs to 29 and the line from 30 to 31, crossing between the waist and the hip.',
    resolve: (c) => right(c.p('27'), 3.5),
  },
  {
    id: '27H',
    part: 'sidebody',
    book: '(not stated)',
    reading: 'The side-body\'s back edge at the bottom, plumb below 27. Not lettered on the page.',
    resolve: (c) => at(c.p('27').x, c.p('5').y),
  },
  {
    id: '29H',
    part: 'sidebody',
    book: '(not stated)',
    reading: 'The side-body\'s front edge at the bottom, plumb below 29. Not lettered on the page.',
    resolve: (c) => at(c.p('29').x, c.p('5').y),
  },

  // -- the front's frame -------------------------------------------------------------
  {
    id: '14',
    part: 'side panel',
    book: '14 from the back-seam at 2 = ¼ bust measure plus 2″.',
    reading: 'The **front of scye** on the bust line, 11in in front of the seam at 2X — Vol. I\'s 20 from its seam-line 12. 23 is above it, 24 behind it, and the front pitch ½in above it.',
    resolve: (c) => right(c.p('2X'), c.m.bust / 4 + 2),
  },
  {
    id: '15',
    part: 'front panel',
    book: '15 from the same position on the back-seam is ½ bust measure',
    reading: 'The **half bust, net**, from the seam at 2X — p. 130\'s whole argument: *"the half-bust measure net — applied without allowance for ease"*. 18in in front of the seam, so 18¼ from the construction line; the plate draws it at 18 from the line. Its vertical carries 16 above and B below.',
    resolve: (c) => right(c.p('2X'), c.m.bust / 2),
  },
  {
    id: '16',
    part: 'front panel',
    book: 'Square up from 15 to 16, which is the same amount as that from 0 to 2 on the back, plus ¹⁄₁₂ scale and ¼″.',
    reading: 'The **top of the front**, 9¼in above the bust line — the back\'s 7½ plus 1½ plus ¼, so 16 stands 1¾in above 0\'s level. The neck is measured back from it, the gorge down from it, and the centre front line is drawn from it through C.',
    resolve: (c) => up(c.p('15'), dist(c.p('0'), c.p('2')) + c.d.scale / 12 + 0.25),
  },
  {
    id: '17',
    part: 'front panel',
    book: '17 from 16 = ⅛ scale less ½″; 18 from 17 = 1¼″.',
    reading: 'The **front neck point**, 1¾in back from 16 along the line squared from it. The plate draws it a third of an inch lower and two inches back; the text is drafted. The crease line of the revers is drawn from it.',
    resolve: (c) => left(c.p('16'), c.d.scale / 8 - 0.5),
  },
  {
    id: '21',
    part: 'side panel',
    book: 'Draw a line from 17 to H, and on this line mark 21 at ⅙ scale plus ½″ from H.',
    reading: 'The **front shoulder point**, on the line from the neck point 17 to H on the back, 3½in from H — the same construction as Vol. I\'s 23 on its 24–14 line. The whole front shoulder, 17 → 21, is 7.64in; the back\'s is 5.21, and the difference is the panel seam\'s dart.',
    resolve: (c) => along(c.p('H'), c.p('17'), c.d.scale / 6 + 0.5),
  },
  {
    id: '18',
    part: 'front panel',
    book: '17 from 16 = ⅛ scale less ½″; 18 from 17 = 1¼″.',
    reading: 'The **front panel\'s shoulder end**, 1¼in from 17 **along the shoulder line 17 → 21**, so that the two front shoulders lie on one line once the dart at 18/22 is closed. The plate draws 17 → 18 level, which would leave a corner in the sewn shoulder; the construction is drafted.',
    resolve: (c) => along(c.p('17'), c.p('21'), 1.25),
  },
  {
    id: '19',
    part: 'side panel',
    book: '19 from 15 = 2¼″; square down to 20',
    reading: 'The **bust point**, 2¼in behind 15 on the bust line, and the apex of the panel seam\'s shoulder dart: both edges of the seam run through it.',
    resolve: (c) => left(c.p('15'), 2.25),
  },
  {
    id: '20',
    part: 'front panel',
    book: '19 from 15 = 2¼″; square down to 20',
    reading: 'Plumb below 19 on the waist line: the **front panel\'s** edge at the waist.',
    resolve: (c) => at(c.p('19').x, c.p('3').y),
  },
  {
    id: '22',
    part: 'side panel',
    book: 'Measure the length of the back shoulder-seam and compare this with the distance from 17 to 21. Whatever is the difference is taken out between 18 and 22, with the usual allowance for a little of the back to be eased in.',
    reading: 'The **side panel\'s shoulder end**, and the dart\'s far leg. The dart is closed on the bust point: 22 is as far from 19 as 18 is (so the two legs sew together), and 21 → 22 is the back shoulder less the ease less 17 → 18, so that once 18 lies on 22 the front shoulder is the back\'s less the ease. Which is the plate\'s own drawing — its 22 stands 0.7in above the 17 → H line, 9.06in from 19 exactly as 18 is. A tape from 21 meeting the arc about 19 through 18, on 18\'s side.',
    resolve: (c) => {
      const backShoulder = dist(c.p('7'), c.p('SP'));
      const sidePanelShoulder = backShoulder - figure('shoulderEase', c.t) - dist(c.p('17'), c.p('18'));
      return tapeMeetsArc(c.p('21'), sidePanelShoulder, c.p('19'), c.p('18'), c.p('18'));
    },
  },
  {
    id: '23',
    part: 'side panel',
    book: '23 from 14 = 1¼″; 24 from 14 = 2¼″.',
    reading: '1¼in **above** 14 on its vertical: the frontmost point of the scye, which passes it plumb. Vol. I\'s 27 stands 1in above its 21 the same way.',
    resolve: (c) => up(c.p('14'), 1.25),
  },
  {
    id: '24',
    part: 'side panel',
    book: '23 from 14 = 1¼″; 24 from 14 = 2¼″.',
    reading: '2¼in **behind** 14 on the bust line: the bottom of the scye, and the top of the seam between the side-body and the side panel — both pieces\' edges leave it.',
    resolve: (c) => left(c.p('14'), 2.25),
  },
  {
    id: '25',
    part: 'back',
    book: 'Mark the lowered back pitch at 25, 1½″ below D.',
    reading: 'The **lowered back pitch**, a mark **on the scye** 1½in below D. The scye leaves D plumb and turns forward in its last inch and three quarters to BS, so 25 lies a little in front of the vertical — found on the drawn run. Placed after 24 because the run\'s arrival bearing is the underarm\'s departure.',
    resolve: (c) =>
      pointOnSegmentsAtY(
        c.p('D'),
        lowerBackScye(
          c.p('D'),
          c.p('BS'),
          underarmDeparture(c.p('8X'), c.p('23'), c.p('24'), figureIn(PANEL_JACKET_FIGURES, 'underarmHollow', c.t)),
        ),
        c.p('D').y - LOWERED_PITCH_BELOW_D,
      ),
  },
  {
    id: 'FP',
    part: 'side panel',
    book: 'Mark front pitch ½″ above 14.',
    reading: 'The **front pitch**, a mark ½in above 14 on the scye — the sleeve\'s 5 is measured to it.',
    resolve: (c) => up(c.p('14'), FRONT_PITCH_ABOVE_14),
  },

  // -- the panel seam and the side panel's back edge ---------------------------------
  {
    id: 'A',
    part: 'front panel',
    book: 'A is 1½ below 19 and X is ½″ from 20.',
    reading: '1½in below the bust point, **on the line 18 → 19 produced** — the plate draws A on that line, a sixth of an inch in front of 19\'s vertical, and the diagram wins on a direction. The panel seam is one edge from the shoulder to A; below A its two sides part.',
    resolve: (c) => along(c.p('18'), c.p('19'), dist(c.p('18'), c.p('19')) + 1.5),
  },
  {
    id: 'X',
    part: 'side panel',
    book: 'A is 1½ below 19 and X is ½″ from 20.',
    reading: '½in **behind** 20 on the waist line — the **side panel\'s** edge at the waist, so the panel seam takes ½in out at the waist.',
    resolve: (c) => left(c.p('20'), 0.5),
  },
  {
    id: '30',
    part: 'side panel',
    book: '30 from 28 = 1¼″; 31 from 29 = 1″.',
    reading: 'The side panel\'s back edge at the **waist**, 1¼in in front of the side-body\'s 28: that seam\'s suppression. **The fraction is doubtful** — the plate draws 1.36, halfway between ¼ and ½; the denominator reads as a 4. On the list.',
    resolve: (c) => right(c.p('28'), 1.25),
  },
  {
    id: '31',
    part: 'side panel',
    book: '30 from 28 = 1¼″; 31 from 29 = 1″.',
    reading: 'The side panel\'s back edge at the **hip**, 1in **behind** the side-body\'s 29 — so the two pieces overlap by an inch on the paper below the waist, which is the flare: each is cut an inch wider than the frame. The plate labels 31 behind 29 and runs the line from 30 to it.',
    resolve: (c) => left(c.p('29'), 1),
  },
  {
    id: '31H',
    part: 'side panel',
    book: '(not stated)',
    reading: 'The side panel\'s back edge at the bottom, `sidePanelHemSpring` behind 31\'s vertical — the plate runs this edge on past the hip on its lean where every other seam drops plumb. Not lettered on the page.',
    resolve: (c) => at(c.p('31').x - figure('sidePanelHemSpring', c.t), c.p('5').y),
  },
  {
    id: 'FH',
    part: 'front panel',
    book: 'Shape the front panels, as shown.',
    reading: 'The **panel seam at the bottom**, where the plate brings both of its edges back together — `frontPanelHemSpring` in front of 20\'s vertical. Not lettered on the page.',
    resolve: (c) => at(c.p('20').x + figure('frontPanelHemSpring', c.t), c.p('5').y),
  },

  // -- the centre front, the front edge and the revers ---------------------------------
  {
    id: 'B',
    part: 'front panel',
    book: 'Square down from 15 to locate B on the waist line.',
    reading: 'Plumb below 15 on the waist line.',
    resolve: (c) => at(c.p('15').x, c.p('3').y),
  },
  {
    id: 'C',
    part: 'front panel',
    book: 'C from B = ½″.',
    reading: '½in **in front of** B: the centre front line leans forward from 16 through it, which is what throws the revers open at the waist. **The fraction is doubtful** and the plate draws C only ⅛in from B; on the list.',
    resolve: (c) => right(c.p('B'), 0.5),
  },
  {
    id: 'CH',
    part: 'front panel',
    book: 'Draw a line from 16 through C to the bottom and make the front edge 1½″ beyond this line',
    reading: 'The **centre front line** at the bottom: 16 through C produced to line 5. Not lettered on the page.',
    resolve: (c) => onLineAtY(c.p('16'), c.p('C'), c.p('5').y),
  },
  {
    id: 'CF',
    part: 'front panel',
    book: '(not stated)',
    reading: 'The same line crossing the bust line — the centre front the half bust is measured to. Not lettered on the page; only the girth check reads it.',
    resolve: (c) => onLineAtY(c.p('16'), c.p('C'), c.p('2').y),
  },
  {
    id: 'FW',
    part: 'front panel',
    book: '…and make the front edge 1½″ beyond this line',
    reading: 'The **front edge** at the waist, 1½in in front of C. Not lettered on the page.',
    resolve: (c) => right(c.p('C'), FRONT_EDGE_BEYOND_CENTRE),
  },
  {
    id: 'FEH',
    part: 'front panel',
    book: '…and make the front edge 1½″ beyond this line',
    reading: 'The **front edge** at the bottom, 1½in in front of CH — so the edge runs parallel to the centre front line. Square: the plate rounds nothing away below the button. Not lettered on the page.',
    resolve: (c) => right(c.p('CH'), FRONT_EDGE_BEYOND_CENTRE),
  },
  {
    id: 'BK',
    part: 'lapel',
    book: 'The revers turn low to a single button just below the waist line.',
    reading: 'The **break**: where the revers\' crease meets the front edge, `breakBelowWaist` below the waist on the front edge\'s line. Not lettered on the page.',
    resolve: (c) => onLineAtY(c.p('FW'), c.p('FEH'), c.p('3').y - figure('breakBelowWaist', c.t)),
  },
  {
    id: 'BT',
    part: 'lapel',
    book: 'The revers turn low to a single button just below the waist line.',
    reading: 'The **button**, on the centre front line level with the break.',
    resolve: (c) => onLineAtY(c.p('16'), c.p('C'), c.p('BK').y),
  },
  {
    id: '32',
    part: 'lapel',
    book: 'For the gorge make 32 from 16 about 3½″.',
    reading: 'The **gorge point**, 3½in down the centre front line from 16 — the plate draws it on that line. The front neck curves from 17 round to it and the collar\'s seam runs out from it to the notch.',
    resolve: (c) => along(c.p('16'), c.p('C'), 3.5),
  },
  {
    id: 'N',
    part: 'lapel',
    book: 'Shape lines of revers to taste.',
    reading: 'The **notch**: the end of the gorge, `gorgeRun` from 32 along a line that drops `gorgeDrop` — both read off the plate, which draws a notch the page gives no figure for. Not lettered on the page.',
    resolve: (c) => {
      const run = figure('gorgeRun', c.t);
      const drop = figure('gorgeDrop', c.t);
      return at(c.p('32').x + Math.sqrt(Math.max(0, run * run - drop * drop)), c.p('32').y - drop);
    },
  },
  {
    id: 'LP',
    part: 'lapel',
    book: 'Shape lines of revers to taste.',
    reading: 'The **lapel point**, `lapelPointBelow` below 16\'s level and `lapelPointBeyond` in front of the front edge\'s line there — both read off the plate. Not lettered on the page.',
    resolve: (c) => {
      const y = c.p('16').y - figure('lapelPointBelow', c.t);
      const onEdge = onLineAtY(c.p('FW'), c.p('FEH'), y);
      return right(onEdge, figure('lapelPointBeyond', c.t));
    },
  },
  {
    id: 'LB',
    part: 'lapel',
    book: 'Shape lines of revers to taste.',
    reading: 'The lapel edge\'s **belly** — the shared rule in `lapel.ts`: `lapelBellyAt` of the way from the point to the break, `lapelEdgeRound` off the chord, away from the body. Not lettered on the page.',
    resolve: (c) => lapelEdgeBelly(c.p('LP'), c.p('BK'), c.p('19'), figure('lapelEdgeRound', c.t), c.t),
  },

  // -- the pocket ----------------------------------------------------------------------
  {
    id: 'PB',
    part: 'pocket',
    book: 'A jetted side pocket is shown.',
    reading: 'The pocket mouth\'s **back end**: `pocketBehind30` in front of the side panel\'s back edge, `pocketBelowWaist` below the waist, level — all three read off the plate. Not lettered on the page.',
    resolve: (c) => at(c.p('30').x + figure('pocketBehind30', c.t), c.p('3').y - figure('pocketBelowWaist', c.t)),
  },
  {
    id: 'PF',
    part: 'pocket',
    book: 'A jetted side pocket is shown.',
    reading: 'The mouth\'s **front end**, `pocketMouth` forward of the back end. Not lettered on the page.',
    resolve: (c) => right(c.p('PB'), figure('pocketMouth', c.t)),
  },
  {
    id: 'DT',
    part: 'pocket',
    book: '(the plate draws it; the page does not mention it)',
    reading: 'The point of the **small dart** the plate draws rising from the middle of the pocket mouth — `pocketDartHeight` above it, read off the plate. Not lettered on the page.',
    resolve: (c) => up(halfway(c.p('PB'), c.p('PF')), figure('pocketDartHeight', c.t)),
  },
  {
    id: 'DL',
    part: 'pocket',
    book: '(the plate draws it; the page does not mention it)',
    reading: 'That dart\'s back leg at the mouth, half `POCKET_DART_WIDTH` behind the mouth\'s middle. A guess: the plate\'s lens is a pen-stroke wide.',
    resolve: (c) => left(halfway(c.p('PB'), c.p('PF')), POCKET_DART_WIDTH / 2),
  },
  {
    id: 'DR',
    part: 'pocket',
    book: '(the plate draws it; the page does not mention it)',
    reading: 'And its front leg, the same half-width in front of the mouth\'s middle.',
    resolve: (c) => right(halfway(c.p('PB'), c.p('PF')), POCKET_DART_WIDTH / 2),
  },
];

export function draftPanelJacket(
  m: LadiesJacketMeasures = LADIES_JACKET_EXAMPLE_MEASURES,
  t?: SeamTuning,
): { points: PanelJacketPoints } {
  const points = resolvePoints(PANEL_JACKET_POINTS, m, ladiesJacketDerived(m), 'draftPanelJacket', t);
  return { points };
}
