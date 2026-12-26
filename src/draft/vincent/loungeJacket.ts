/**
 * The S.B. Lounge, button two — Vincent and Iley, *A Beginner's First Course in Cutting*,
 * Part I: Lesson 14, "The Lounge System in Brief" (p. 30), on p. 31's plate, read with
 * Lessons 12–13 (pp. 24–29, Diagrams 50–53). One record per point: `book:` verbatim,
 * `reading:` in plain English, `resolve:` in code. `npm run draft:table --
 * vincent-lounge-jacket` prints them beside their coordinates.
 *
 * ---------------------------------------------------------------------------
 * A DIRECT-MEASURE SYSTEM
 * ---------------------------------------------------------------------------
 * The other English coats here divide the breast for their depths and widths. This one
 * measures them: depth of scye, across back and across chest are taken on the figure, and
 * the neck and shoulder points are found by **sweeps** — the front shoulder (nape over the
 * front of the shoulder to the bottom of the armhole) swung from the front of scye, and the
 * over-shoulder (centre back at the scye, up over the shoulder and down to the scye level in
 * front) swung from a point 1½in above it, less what the back already spends of it, A → B.
 * The breast enters only at 20½, the neck widths and the back's waist.
 *
 * ---------------------------------------------------------------------------
 * TWO VERSIONS, ONE LETTERING
 * ---------------------------------------------------------------------------
 * Drafted in the brief's lettering, the figures it names its points by (2½, 7½, 7⅞, 12½,
 * 20½, 1½) and X, Y, Z, A, B. Lessons 12–13 use the same figures and letter the neck
 * differently — **X → J → K** for the brief's X → Y → Z, and the two neck sweeps **C–D**
 * and **E–F**, the over-shoulder sweep **G–H**. Each reading names the counterpart. Where
 * one version states a figure and the other is silent, the figure is read and both are
 * cited (`docs/sources/vincent/README.md`, precedence 2). Where they disagree it is a
 * slider and on the open list: the shoulder ease (⅜ against ¼), where the underarm cut ends
 * (3½ against 3), and the forepart side seam's round (¼ in the text, ⅜ on the plate).
 *
 * Ids this repo mints, because the book draws the point and names it by no figure or
 * letter: BN, CW, CWD, SS, FS, HQ, K, U, BW, FW, BH, FH, UB, UF, UE, 22w, 20.5w, BK, CR,
 * LP, NP, LB, R, RH. Each says so.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * y up, O at the nape on the top line, so the draft builds downward and every depth is
 * negative. x runs from the back construction line toward the front.
 *
 *     BN . . . . . . . back neck point        y = +¾
 *     O, 2.5 . . . . . the top line           y = 0
 *     3, 7.875 . . . . line 3                 ⅓ depth of scye
 *     5, 7.5 . . . . . line 5                 2in below 3
 *     SS . . . . . . . top of sideseam        2in above the depth of scye
 *     9, A, 20.5, 12.5, U, 22   depth of scye
 *     17, CW, BW, FW, UB, UF, 20.5w, 22w      natural waist
 *     32, BH, FH, R  . the bottom line        full length
 *     RH . . . . . . . the fronts dropped     an inch below it
 *
 * ---------------------------------------------------------------------------
 * WHAT P. 31'S PLATE IS WORTH
 * ---------------------------------------------------------------------------
 * Framed off its own construction lines (`docs/sources/vincent/lounge-jacket/
 * plate-p31-frame.json`): 101.7 px/in across, 99.8 down, worst residual 0.02in over the four
 * lines O, 9, 17, 32. Drafted against drawn, about a quarter inch either way — the README
 * has the table. The back and both side seams are drawn a quarter inch wide all the way
 * down, and the button stand 0.35in wide. Distances off it are not evidence; directions,
 * which points a run passes, and ratios along one line are.
 */

import { BREAST_WELT_HEIGHT } from '../pockets';
import type { Point } from '../../geom/types';
import { along, at, dist, down, normalTo, right, tapeMeetsArc, up } from '../bookGeometry';
import { resolvePoints, type DraftCtx as GenericDraftCtx, type DraftPoints as GenericDraftPoints, type PointDef as GenericPointDef } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { LAPEL_EDGE_FIGURES, lapelEdgeBelly } from '../lapel';
import type { FlapFigures, PocketMouth } from '../pockets';
import type { VincentLoungeMeasures } from './loungeMeasures';

export type VincentJacketPointId =
  | 'O' | '3' | '5' | '9' | '17' | '32'
  | '2.5' | 'BN' | 'CW' | '7.5' | '7.875' | 'SS' | 'A' | 'B'
  | '20.5' | '12.5' | 'X' | '1.5' | 'FS' | 'HQ' | 'K' | 'U'
  | 'BW' | 'FW' | 'CWD' | 'BH' | '6' | 'FH' | 'UB' | 'UF' | 'UE'
  | 'VT' | 'VS' | 'VH'
  | '20.5w' | 'Y' | 'Z' | '22' | '22w' | 'BK' | 'CR' | 'LP' | 'NP' | 'LB' | 'R' | 'RH';

/** Nothing is derived from the measures before drafting: every instruction names its own. */
export type VincentDerived = Readonly<Record<string, never>>;
type DraftCtx = GenericDraftCtx<VincentJacketPointId, VincentLoungeMeasures, VincentDerived>;
type PointDef = GenericPointDef<VincentJacketPointId, VincentLoungeMeasures, VincentDerived>;
export type VincentJacketPoints = GenericDraftPoints<VincentJacketPointId>;

// -- the figures --------------------------------------------------------------

/**
 * Every figure a slider moves. The first five are the book's own where its two versions
 * disagree or leave the figure to the plate; the rest are shapes read off p. 31.
 */
export const VINCENT_LOUNGE_FIGURES: readonly SeamFigure[] = [
  {
    key: 'shoulderEase',
    label: 'Forepart shoulder, short of the back\'s',
    value: 0.375,
    min: 0.25,
    max: 0.375,
    step: 0.125,
    unit: 'in',
    basis: 'read',
    why: 'Lesson 12, p. 27: "The width of the shoulder is made ⅜in. less than that of the back", and again in Black\'s question, p. 28. The brief, p. 30: "Make width of shoulder ¼in. less than that of the back." ⅜ confirmed by the tailor: "do 3/8"',
  },
  {
    key: 'ventWidth',
    label: 'Vent, width out from the back seam',
    value: 1.25,
    min: 1,
    max: 1.5,
    step: 0.125,
    unit: 'in',
    basis: 'read',
    why: 'p. 31 draws the vent and neither text mentions it; the tailor: "draft it". Its outer edge stands 1.1in off the back seam at the tack and 1.3 at the hem; drafted parallel to the seam at 1¼.',
  },
  {
    key: 'yzStyle',
    label: 'Y → Z, over one-twelfth breast',
    value: 0.25,
    min: -0.5,
    max: 0.5,
    step: 0.125,
    unit: 'in',
    basis: 'read',
    why: 'The brief: "Y to Z is one-twelfth breast, but varies with the style of front desired. It is made 3¼ inches in this case." p. 28: "in long rolls J K could be lowered ½in., and in extremely high-buttoning Lounges it could be raised ½in." The plate draws 3.29',
  },
  {
    key: 'gorgeAngle',
    label: 'Gorge line through Z, below level',
    value: 21.4,
    min: 12,
    max: 28,
    step: 0.5,
    unit: 'deg',
    basis: 'read',
    why: '"Shape gorge as shown." p. 31 draws the gorge straight from the crease through Z to the lapel point at 21.4° below level; Diagram 53 draws its own at about 14°. Style, and the book says so: "The length and width of lapels is a matter of taste and current style"',
  },
  {
    key: 'lapelWidth',
    label: 'Lapel point, across from the crease',
    value: 3.5,
    min: 2.5,
    max: 4.5,
    step: 0.125,
    unit: 'in',
    basis: 'read',
    why: 'Printed on both plates, 3½ across from the crease to the lapel point; drawn 3.79 on p. 31. Neither text gives it',
  },
  {
    ...LAPEL_EDGE_FIGURES[0]!,
    value: 0.5,
    why: 'On p. 31 the lapel is equally full at 9 and 11 inches down, halfway from the tip to the break.',
  },
  {
    key: 'frontEdgeBow',
    label: 'Lapel edge bow',
    value: 0.39,
    min: 0,
    max: 0.7,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured off p. 31 against the drawn LP → break chord: 0.34, 0.39, 0.39, 0.33 at −7, −9, −11, −13. The drafted 22 on the depth-of-scye line sits near the fullest',
  },
  {
    key: 'frontEdgeAtBottomLine',
    label: 'Front edge at the bottom line, behind the centre line',
    value: 1,
    min: 0.6,
    max: 1.7,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"Drop fronts 1 inch and complete as illustrated." The plate\'s edge crosses the bottom line 1.05in behind its centre line',
  },
  {
    key: 'frontRoundEnds',
    label: 'Front edge, where it runs into the hem, behind the centre line',
    value: 2.6,
    min: 2,
    max: 3.1,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Where the plate\'s round becomes the level hem, an inch below the bottom line: 2.6in behind its centre line. "The buttons will stand back 1½in., grading down to 1¼ at the bottom, or even a little less, according to how much the fronts are cut away"',
  },
];

const fig = (key: string, t: SeamTuning | undefined): number => figureIn(VINCENT_LOUNGE_FIGURES, key, t);


/** *"Connect 1½ to end of shoulder, and hollow ½in."* */
const FRONT_SCYE_HOLLOW = 0.5;

/** *"Add on 1½in. for button-stand"* */
const BUTTON_STAND = 1.5;

/** p. 32: *"the step, which is invariably fixed at 1½in."* — read as the notch's distance back from the lapel point. */
const STEP = 1.5;

/** p. 30: *"The flap pockets are placed 12 inches below scye"*. */
const POCKET_BELOW_SCYE = 12;

/** The vent's length up the back seam from the bottom line: p. 31 prints 10½ beside it (drawn 10.7). */
const VENT_LENGTH = 10.5;

/** p. 30: *"the flaps are made 6½ inches long and 2¼ inches wide"*. */
export const POCKET_MOUTH = 6.5;

/**
 * The flap: 2¼in deep (the book's), its back end kicked out 0.4in and its front corner
 * turned 0.5in — both read off p. 31, the second the plate's version of p. 27's *"the front
 * arranged to run in harmony with the round of the bottom of the front edge"*.
 */
export const VINCENT_POCKET_FLAP: FlapFigures = { depth: 2.25, backKick: 0.4, frontRound: 0.5 };

/**
 * The breast welt, read off p. 31 and accepted by the tailor: back end on the depth-of-scye line 1¼in in front of
 * 12½, falling 14.7° to the front, 5½in long (the plate's figure; the text says *"about 5
 * or 5½ inches long, and the welt 1 inch wide"*). Its ends hang plumb, as drawn.
 */
const WELT_FROM_FRONT_OF_SCYE = 1.25;
const WELT_FALL_DEG = 14.7;
const WELT_LENGTH = 5.5;
export const WELT_DEPTH = BREAST_WELT_HEIGHT;

/** The second button, 4in below the first down the centre line — read off p. 31. */
const BUTTON_PITCH = 4;

/** 32 ligne, the trade's single-breasted jacket button, as on every English coat here. */
export const BUTTON_DIAMETER = 32 / 40;

// -- constructions the seams and pieces share ---------------------------------------

/** The back seam's x at height `y`, between O and CW: the seam is ruled from O to ½in in at 17. */
function backSeamX(c: DraftCtx, y: number): number {
  return c.p('CW').x * (y / c.p('CW').y);
}

/** The centre line's x at height `y` below the depth of scye: 20½ → 20½w, continued. */
export function centreLineX(p: (id: VincentJacketPointId) => Point, y: number): number {
  const a = p('20.5');
  const b = p('20.5w');
  return a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y);
}

/**
 * The flap pocket's mouth: 12in below the depth of scye, level, 6½in long, and placed
 * *"about 1 inch nearer sideseam than centre line of fronts"* — read as the gap from its back
 * end to the side seam an inch less than the gap from its front end to the centre line. The
 * plate puts the two gaps equal, 3.4 and 3.55; on the open list.
 */
export function pocketMouth(p: VincentJacketPoints): PocketMouth {
  const y = p['9'].y - POCKET_BELOW_SCYE;
  const side = p['FW'].x + ((y - p['FW'].y) * (p['FH'].x - p['FW'].x)) / (p['FH'].y - p['FW'].y);
  const centre = centreLineX((id) => p[id], y);
  const gap = (centre - side - POCKET_MOUTH - 1) / 2;
  return { back: at(side + gap, y), front: at(side + gap + POCKET_MOUTH, y) };
}

/** The breast welt's top edge, as a mouth. */
export function weltMouth(p: VincentJacketPoints): PocketMouth {
  const back = at(p['12.5'].x + WELT_FROM_FRONT_OF_SCYE, p['9'].y);
  const r = (WELT_FALL_DEG * Math.PI) / 180;
  return { back, front: at(back.x + WELT_LENGTH * Math.cos(r), back.y - WELT_LENGTH * Math.sin(r)) };
}

/** The two buttons, on the centre line: at the waist (the plate's 20½ dot) and 4in below. */
export function frontButtons(p: VincentJacketPoints): Point[] {
  const top = p['20.5w'];
  const y = top.y - BUTTON_PITCH;
  return [top, at(centreLineX((id) => p[id], y), y)];
}

/**
 * The underarm cut: *"take out ¾in. fish under arms"*, from the bottom of the scye at U,
 * widest at the waist, closing at UE. Marked on the forepart, not cut out of its ring.
 */
export function underarmCut(p: VincentJacketPoints): { tipUp: Point; tipDown: Point; belly: Point; width: number } {
  return { tipUp: p['U'], tipDown: p['UE'], belly: at((p['UB'].x + p['UF'].x) / 2, p['UB'].y), width: p['UF'].x - p['UB'].x };
}

/** The gorge line's direction through Z, forward and down. */
export function gorgeDir(t: SeamTuning | undefined): Point {
  const r = (fig('gorgeAngle', t) * Math.PI) / 180;
  return { x: Math.cos(r), y: -Math.sin(r) };
}

// -- the draft ------------------------------------------------------------------

export const VINCENT_JACKET_POINTS: readonly PointDef[] = [
  // -- the back's construction lines --------------------------------------------
  {
    id: 'O',
    part: 'back',
    book: 'O to 32 full length of back.',
    reading: 'The nape, at the top of the back construction line. Lesson 12: "Draw perpendicular line the length of back near to edge of paper opposite you, as line O 32"; "O is located at the nape of neck".',
    resolve: () => at(0, 0),
  },
  {
    id: '3',
    part: 'back',
    book: 'O to 3 is one-third depth of scye.',
    reading: 'A third of the measured depth of scye down the back line — 3in. Lesson 12 the same, and p. 25 says it is taste: "if a customer had very square shoulders it would not be necessary to come down one-third". The back shoulder point 7⅞ is on this line.',
    resolve: (c) => down(c.p('O'), c.m.scyeDepth / 3),
  },
  {
    id: '5',
    part: 'back',
    book: '3 to 5 is 2 inches.',
    reading: 'Two inches below 3 — Lesson 12: "from which to measure off the width of back". A flat figure, not a proportion.',
    resolve: (c) => down(c.p('3'), 2),
  },
  {
    id: '9',
    part: 'back',
    book: 'O to 9 is depth of scye.',
    reading: 'The depth-of-scye line — the measure itself, 9in, not a division of the breast. Lesson 12 the same. The breast line\'s 20½ and the front of scye 12½ are on it.',
    resolve: (c) => down(c.p('O'), c.m.scyeDepth),
  },
  {
    id: '17',
    part: 'back',
    book: 'O to 17 is natural waist.',
    reading: 'The waist line, at the natural waist length bare. Lesson 12 the same.',
    resolve: (c) => down(c.p('O'), c.m.naturalWaist),
  },
  {
    id: '32',
    part: 'back',
    book: 'O to 32 full length of back.',
    reading: 'The bottom line, at the full length bare — so the hem is net. The back seam comes back to the construction line here: p. 31 draws it ½in in at 17 and on the line at 32.',
    resolve: (c) => down(c.p('O'), c.m.fullLength),
  },
  {
    id: 'CW',
    part: 'back',
    book: 'Come in ½in. at 17 and draw back-seam.',
    reading: '**Repo id.** The back seam at the waist, ½in in from 17. Lesson 12: "Mark in at 17 ½in., and draw back-seam"; p. 26: "for current style ½in. of suppression was found to be sufficient". The seam is ruled from O to here — p. 31\'s ink sits on that chord within 0.03in at 5.4, 8.4 and 13.4in down — and from here back to 32.',
    resolve: (c) => right(c.p('17'), 0.5),
  },
  {
    id: 'VT',
    part: 'back',
    book: '(p. 31 draws a vent at the foot of the back seam and prints 10½ beside it; neither text mentions it)',
    reading: '**Repo id.** The vent\'s tack: on the back seam, `VENT_LENGTH` (10½) above the bottom line. The back seam is sewn from here up; below it the vent is open. Drafted at the tailor\'s word, "draft it".',
    resolve: (c) => {
      const a = c.p('32');
      const b = c.p('CW');
      const y = a.y + VENT_LENGTH;
      return at(a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y), y);
    },
  },
  {
    id: 'VS',
    part: 'back',
    book: '(p. 31: the vent\'s top, stepped out from the back seam)',
    reading: '**Repo id.** The vent\'s top outer corner: `ventWidth` out from VT, square to the back seam, away from the back.',
    resolve: (c) => {
      const a = c.p('32');
      const b = c.p('CW');
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const w = fig('ventWidth', c.t);
      // The seam's left-hand normal, going up it, points away from the back.
      return at(c.p('VT').x - ((b.y - a.y) / len) * w, c.p('VT').y + ((b.x - a.x) / len) * w);
    },
  },
  {
    id: 'VH',
    part: 'back',
    book: '(p. 31: the vent\'s outer edge, down to the bottom line)',
    reading: '**Repo id.** The vent\'s outer edge parallel to the back seam, from VS down to the bottom line.',
    resolve: (c) => {
      const a = c.p('32');
      const b = c.p('CW');
      const vs = c.p('VS');
      return at(vs.x + ((b.x - a.x) * (a.y - vs.y)) / (b.y - a.y), a.y);
    },
  },

  // -- the back neck and shoulder ---------------------------------------------------
  {
    id: '2.5',
    part: 'back',
    book: 'O to 2½ is made one-twelfth of breast minus ½in.',
    reading: 'The back neck width, along the top line — 2½in. Lesson 12 the same; p. 28: "one-twelfth of breast minus ½in. had been found to be a reliable standard". A station: the neck point is ¾in above it.',
    resolve: (c) => right(c.p('O'), c.m.breast / 12 - 0.5),
  },
  {
    id: 'BN',
    part: 'back',
    book: 'Go up ¾in. and shape back neck.',
    reading: '**Repo id.** The back neck point, ¾in up from 2½. Lesson 12: "Square up ¾in. above 2½, and shape back neck." The plate prints the ¾ beside it. The back shoulder runs from here to 7⅞.',
    resolve: (c) => up(c.p('2.5'), 0.75),
  },
  {
    id: '7.5',
    part: 'back',
    book: 'Measure off width of back plus ½in. for seams to 7½',
    reading: 'On line 5, the across-back plus two seams — 7½in **from the back seam**, not the construction line: p. 28, "when the Instructor measured off the width of the back stretch he took the actual back-seam as the starting point". Lesson 12: "On line 5 mark off width of back plus ½in. for two seams." The back scye passes through it, and it is the back\'s furthest point back below the shoulder.',
    resolve: (c) => at(backSeamX(c, c.p('5').y) + c.m.xBack + 0.5, c.p('5').y),
  },
  {
    id: '7.875',
    part: 'back',
    book: 'and curve out to 7⅞, and draw shoulder-seam, slightly hollowing it.',
    reading: 'The back shoulder point, on line 3, the across-back plus ⅞in from the back seam. Lesson 12: "On line 3 mark off width of back plus ⅞in." and "Curve out from 7½ to 7⅞, and draw shoulder-seam and slightly hollow it." The back shoulder seam runs BN → here; the back scye starts here.',
    resolve: (c) => at(backSeamX(c, c.p('3').y) + c.m.xBack + 0.875, c.p('3').y),
  },
  {
    id: 'SS',
    part: 'back',
    book: 'The top of sideseam is fixed at 2 inches above depth of scye line.',
    reading: '**Repo id.** The top of both side seams, 2in above the depth-of-scye line and ¼in in front of the line 7½ — Lesson 12: "springing out ¼in. beyond line 7½, as shown"; the plate prints the ¼. Both armholes end here: there is no step. p. 25: it may be 1½ to 2¼in up, "The more the point was lowered the wider was the back".',
    resolve: (c) => at(c.p('7.5').x + 0.25, c.p('9').y + 2),
  },
  {
    id: 'A',
    part: 'back',
    book: 'Sweep again from point 12½ for the over-shoulder measure, 17, less A B of the back.',
    reading: 'Where the over-shoulder measure starts on the figure — "the mark in centre of back at depth of scye" (p. 14) — so on the back seam at the depth-of-scye line. p. 31 draws A there, at the foot of a dashed line up to B. Lesson 12 uses the same letters.',
    resolve: (c) => at(backSeamX(c, c.p('9').y), c.p('9').y),
  },
  {
    id: 'B',
    part: 'back',
    book: 'Sweep again from point 12½ for the over-shoulder measure, 17, less A B of the back.',
    reading: 'Where the over-shoulder tape crosses the back shoulder seam: the shoulder point, 7⅞. p. 14\'s two figures, "Placing the Tape for Overshoulder" and "Measuring the Overshoulder", run the tape from the depth-of-scye mark up over the blade and across the shoulder at the top of the arm, then down the front of the armhole — so what is left of the measure after A → B is swept from 1½ and lands on FS, the same point once sewn. The tailor pointed to those figures. p. 31 letters B 0.56 of the way out from the neck point, which the measuring does not bear out. Lesson 12: "it was necessary to measure from A to B, and place that quantity on 12½".',
    resolve: (c) => c.p('7.875'),
  },

  // -- the breast line and the front of scye ----------------------------------------
  {
    id: '20.5',
    part: 'forepart',
    book: 'On depth of scye line measure out half the breast plus 2½ inches to 20½.',
    reading: 'The centre line on the depth-of-scye line, half breast + 2½in out from 9 — Lesson 12: "for seams, ease, and making up". Measured from 9, the construction line, which the sentence starts from; p. 28 takes the back\'s two widths from the back seam (0.26in further in here) and says nothing of this one. On the open list. The plate\'s tick is the frame\'s second horizontal station.',
    resolve: (c) => right(c.p('9'), c.m.breast / 2 + 2.5),
  },
  {
    id: '12.5',
    part: 'forepart',
    book: 'From this point measure back to 12½ the across-chest measure, 8 inches, which fixes the front of scye.',
    reading: 'The front of scye: the across-chest measure back from 20½. Lesson 12 the same, and p. 26: "the across chest measure as taken on the figure". Both neck sweeps and the over-shoulder sweep are pivoted here. Drawn 12.85.',
    resolve: (c) => right(c.p('20.5'), -c.m.xChest),
  },
  {
    id: 'X',
    part: 'forepart',
    book: 'Sweep from 12½ by the front-shoulder measure, 12½, towards X, less the width of back neck, 2½ inches. Add 1 inch to this quantity and sweep from point 20½, and where the two segments cross each other, as at X, locates the neck-point.',
    reading: 'The **neck point**: 10in from 12½ (the front shoulder less the back neck width) and 11in from 20½, the upper crossing. Lesson 12\'s C–D and E–F sweeps. p. 26: the 1in "would be found a capital quantity", increased for a prominent chest and reduced for a flat one. (The brief\'s column prints these lines out of order; the README has them as set.) Drawn 0.34 forward of the drafted point.',
    resolve: (c) => {
      const r = c.m.frontShoulder - c.p('2.5').x;
      return tapeMeetsArc(c.p('20.5'), r + 1, c.p('12.5'), up(c.p('12.5'), r), up(c.p('12.5'), 100));
    },
  },
  {
    id: '1.5',
    part: 'forepart',
    book: 'This is best done by squaring up above 12½, 1½in., and in sweeping place the thumb on point 1½ when casting the segment.',
    reading: '1½in squared up from 12½. The over-shoulder tape is laid from 12½ up to here and swung from here, so the sweep is a circle about this point. The front scye passes through it — p. 31 draws it on the curve. Lesson 12: "a line was squared up above 12½, 1½in. in length".',
    resolve: (c) => up(c.p('12.5'), 1.5),
  },
  {
    id: 'FS',
    part: 'forepart',
    book: 'Make width of shoulder ¼in. less than that of the back.',
    reading: '**Repo id.** The forepart shoulder point: the back shoulder\'s chord less `shoulderEase` from X, on the over-shoulder sweep — a circle about 1½ of radius 17 less A→B less the 1½in already laid up to the thumb. Lesson 12: "sweep by remainder of measure at G to H. The width of the shoulder is made ⅜in. less than that of the back." The back shoulder is measured as its chord, which its "slight" hollow makes 0.004in shorter than the seam. The back-side crossing of the two circles. Drawn 0.22in from the drafted point.',
    resolve: (c) => {
      const ab = dist(c.p('A'), c.p('B'));
      const remainder = c.m.overShoulder - ab - 1.5;
      const width = dist(c.p('BN'), c.p('7.875')) - fig('shoulderEase', c.t);
      return tapeMeetsArc(c.p('X'), width, c.p('1.5'), up(c.p('1.5'), remainder), c.p('O'));
    },
  },
  {
    id: 'HQ',
    part: 'forepart',
    book: 'Connect 1½ to end of shoulder, and hollow ½in., and shape scye as shown.',
    reading: '**Repo id.** The front scye\'s hollow: ½in off the middle of the FS → 1½ chord, toward the front — the armhole hollowed into the forepart, as MTOC\'s 29 is. Lesson 12 the same words. A knot the scye passes through, not a direction.',
    resolve: (c) => {
      const a = c.p('FS');
      const b = c.p('1.5');
      const mid = at((a.x + b.x) / 2, (a.y + b.y) / 2);
      const n = normalTo(a, b, mid, c.p('20.5'));
      return at(mid.x + n.x * FRONT_SCYE_HOLLOW, mid.y + n.y * FRONT_SCYE_HOLLOW);
    },
  },
  {
    id: 'U',
    part: 'forepart',
    book: 'For underarm cut measure in 3 inches at the top and 3½ inches at waist, and take out ¾in.',
    reading: '**Repo id.** The top of the underarm cut, on the depth-of-scye line 3in in from the top of the side seam — Lesson 12: "Measure in from top of sideseam 3 inches at the top". p. 31 prints 10½ there (7½ + 3); drawn 10.8. It is the bottom of the scye: the drawn armhole sits on the depth-of-scye line from about 10.2 to 11.5.',
    resolve: (c) => at(c.p('SS').x + 3, c.p('9').y),
  },
  {
    id: 'K',
    part: 'forepart',
    book: 'shape scye as shown.',
    reading: '**Repo id.** A knot in the bottom-front round of the scye, between 1½ and U: the 45° point of the quarter-ellipse between them, as the First Course lounge\'s K is. 1½ → U turns about 90° in under 2in, more than one clothoid span carries. A drawing point; no measure reaches it.',
    resolve: (c) => {
      const top = c.p('1.5');
      const bottom = c.p('U');
      return at(bottom.x + (top.x - bottom.x) / Math.SQRT2, top.y - (top.y - bottom.y) / Math.SQRT2);
    },
  },

  // -- the waist and the side seams -------------------------------------------------
  {
    id: 'BW',
    part: 'back',
    book: 'The width of the back at the waist is made 6½ inches for the 36 breast, according to the present fashion.',
    reading: '**Repo id.** The back\'s side seam at the waist, ⅙ breast + ½in from the back seam — Lesson 12: "for the average general purpose it is made one-sixth of breast plus ½in", and p. 28, Black\'s question: "it was measured from the actual back-seam". 6½ at 36, the brief\'s figure; p. 26 says reduce it slightly in the larger sizes.',
    resolve: (c) => right(c.p('CW'), c.m.breast / 6 + 0.5),
  },
  {
    id: 'FW',
    part: 'forepart',
    book: 'Take out 1 inch between back and forepart at waist',
    reading: '**Repo id.** The forepart\'s side seam at the waist, 1in in front of BW. Lesson 12: "One inch is taken out between the back and forepart." p. 28: reduced ½in for a figure five or six inches over the standard waist.',
    resolve: (c) => right(c.p('BW'), 1),
  },
  {
    id: 'CWD',
    part: 'back',
    book: 'Drop below point 17, ½in. to get spring of sideseam, adding on a little round.',
    reading: '**Repo id.** ½in below CW, at the back seam. Lesson 12: "drop down ½in. below 17, and rule side with square". p. 31 draws a dashed line from here to BW; the back\'s side seam below the waist is squared off that line at BW.',
    resolve: (c) => down(c.p('CW'), 0.5),
  },
  {
    id: 'BH',
    part: 'back',
    book: 'Drop below point 17, ½in. to get spring of sideseam, adding on a little round.',
    reading: '**Repo id.** The bottom of the back\'s side seam: squared off the CWD → BW line at BW, down to the bottom line — so it springs forward 1.15in over the 15in. The round is added between BW and here (`backSideRound`); p. 26 says what it is for: "to give the finished sideseam a nice round appearance at that part".',
    resolve: (c) => {
      const a = c.p('CWD');
      const b = c.p('BW');
      const n = { x: b.y - a.y, y: -(b.x - a.x) };
      const s = (c.p('32').y - b.y) / n.y;
      return at(b.x + n.x * s, b.y + n.y * s);
    },
  },
  {
    id: '6',
    part: 'forepart',
    book: 'Take out 1 inch between back and forepart at waist, and measure in 6 inches; drop 1 inch to get run of sideseam, adding on a little round as shown.',
    reading: 'Six inches in from FW along the waist line and an inch below it — p. 31 letters it 6 at the end of an arrow. Lesson 12: "measuring in from sideseam 6 inches, and dropping down below waist line 1 inch". p. 28 gives the same construction with "half the difference between the chest and seat" for the inch.',
    resolve: (c) => at(c.p('FW').x + 6, c.p('FW').y - 1),
  },
  {
    id: 'FH',
    part: 'forepart',
    book: 'drop 1 inch to get run of sideseam, adding on a little round as shown.',
    reading: '**Repo id.** The bottom of the forepart\'s side seam: squared off FW → 6 at FW, down to the bottom line — Lesson 12: "then squaring with this line". It runs back 2½in over the 15in, so the two side seams cross. The plate prints 2¾ across the hem between this and BH; drafted 2.65.',
    resolve: (c) => {
      const a = c.p('FW');
      const b = c.p('6');
      const n = { x: -(b.y - a.y), y: b.x - a.x };
      const dir = n.y < 0 ? n : { x: -n.x, y: -n.y };
      const s = (c.p('32').y - a.y) / dir.y;
      return at(a.x + dir.x * s, a.y + dir.y * s);
    },
  },
  {
    id: 'UB',
    part: 'forepart',
    book: 'For underarm cut measure in 3 inches at the top and 3½ inches at waist',
    reading: '**Repo id.** The underarm cut\'s back leg at the waist, 3½in in from FW. Lesson 12: "about ½in. more at waist". p. 31 prints 3½ from the side seam to the leg and ¾ beside it.',
    resolve: (c) => right(c.p('FW'), 3.5),
  },
  {
    id: 'UF',
    part: 'forepart',
    book: 'and take out ¾in.',
    reading: '**Repo id.** The cut\'s front leg at the waist, ¾in in front of UB. Lesson 12: "take out ¾in. fish under arms". p. 28: omitted on a figure five or six inches over the standard waist.',
    resolve: (c) => right(c.p('UB'), 0.75),
  },
  {
    id: 'UE',
    part: 'forepart',
    book: 'dropping below waist line about 3 inches.',
    reading: '**Repo id.** Where the cut closes: on the line from U through the middle of the cut at the waist, at the level of the flap pocket\'s mouth, 12in below the depth of scye — as p. 31 draws it (3.85in below the waist), confirmed by the tailor: "to mouth, as drawn". The texts\' "about 3 inches" (the brief, p. 29) and "about 3½" (p. 27) are the same place stated roughly; p. 29\'s "1 inch above the pockets" is not taken.',
    resolve: (c) => {
      const top = c.p('U');
      const mid = at((c.p('UB').x + c.p('UF').x) / 2, c.p('UB').y);
      const y = c.p('9').y - POCKET_BELOW_SCYE;
      return at(mid.x + ((mid.x - top.x) * (mid.y - y)) / (top.y - mid.y), y);
    },
  },
  {
    id: '20.5w',
    part: 'forepart',
    book: 'Now measure up waist plus 2½ inches to 20½, and then connect Y, Z, 20½, 20½ for breast line.',
    reading: '**Repo id** for the brief\'s second 20½: the centre line at the waist, half the waist + 2½in measured across the cloth — CW → BW, FW → UB, and on from UF — so the inch between the pieces and the cut are left out. 18½in, landing 20¾ out. The plate\'s top button sits on it.',
    resolve: (c) => {
      const used = c.p('BW').x - c.p('CW').x + (c.p('UB').x - c.p('FW').x);
      return at(c.p('UF').x + c.m.waist / 2 + 2.5 - used, c.p('17').y);
    },
  },

  // -- the gorge, the crease and the front ------------------------------------------
  {
    id: 'Y',
    part: 'forepart',
    book: 'X to Y is one-twelfth breast less ½in.',
    reading: 'Lesson 12\'s J: 2½in forward of X on the level — p. 31 draws X → Y level, 2.46. The breast line starts here and runs down through Z to 20½.',
    resolve: (c) => right(c.p('X'), c.m.breast / 12 - 0.5),
  },
  {
    id: 'Z',
    part: 'forepart',
    book: 'while Y to Z is one-twelfth breast, but varies with the style of front desired. It is made 3¼ inches in this case.',
    reading: 'Lesson 12\'s K: down the breast line from Y toward 20½, one-twelfth breast + `yzStyle`. The gorge passes through it; p. 28 says it is how far the fronts open. Lesson 12 makes it the twelfth bare.',
    resolve: (c) => along(c.p('Y'), c.p('20.5'), c.m.breast / 12 + fig('yzStyle', c.t)),
  },
  {
    id: '22',
    part: 'forepart',
    book: 'Add on 1½in. for button-stand',
    reading: 'The front edge on the depth-of-scye line, 1½in in front of 20½ — the plate letters it 22. A check on the lapel edge, which passes near it at its fullest; not a knot.',
    resolve: (c) => right(c.p('20.5'), BUTTON_STAND),
  },
  {
    id: '22w',
    part: 'forepart',
    book: 'Add on 1½in. for button-stand',
    reading: '**Repo id** for the plate\'s second 22: the front edge at the waist, 1½in in front of 20½w. Lesson 12: "a button-stand of 1½in. is added".',
    resolve: (c) => right(c.p('20.5w'), BUTTON_STAND),
  },
  {
    id: 'BK',
    part: 'forepart',
    book: 'A is ¼in. above top button-hole. (p. 32, the collar system)',
    reading: '**Repo id** for the collar system\'s A: the foot of the crease, on the front edge ¼in above the top button, which is on the waist line. The lapel breaks here. The collar is not drafted; its first two sentences place the crease on the forepart.',
    resolve: (c) => up(c.p('22w'), 0.25),
  },
  {
    id: 'CR',
    part: 'forepart',
    book: 'B is ¼in. less than depth of stand, or 1 inch from hollow of gorge. Rule line from A through B to C. (p. 32)',
    reading: '**Repo id** for the collar system\'s B: the head of the crease, 1in forward of X on X → Y. "From hollow of gorge" gives no direction; p. 31\'s crease crosses X → Y 0.95in in front of X and runs about an inch from the gorge down its upper part. A reading; on the open list.',
    resolve: (c) => right(c.p('X'), 1),
  },
  {
    id: 'LP',
    part: 'forepart',
    book: 'Add on 1½in. for button-stand; drop fronts 1 inch and complete as illustrated.',
    reading: '**Repo id.** The lapel point: on the gorge line through Z (`gorgeAngle`), `lapelWidth` across from the crease. Both plates print 3½ there and Lesson 12 says "The length and width of lapels is a matter of taste and current style".',
    resolve: (c) => {
      const z = c.p('Z');
      const g = gorgeDir(c.t);
      const a = c.p('BK');
      const b = c.p('CR');
      const slope = (b.x - a.x) / (b.y - a.y);
      // LP.x - creaseX(LP.y) = width, with LP = Z + s·g.
      const s = (fig('lapelWidth', c.t) - z.x + a.x + (z.y - a.y) * slope) / (g.x - g.y * slope);
      return at(z.x + g.x * s, z.y + g.y * s);
    },
  },
  {
    id: 'NP',
    part: 'forepart',
    book: 'Point G is dropped ¼in. below the step, which is invariably fixed at 1½in. (p. 32)',
    reading: '**Repo id.** The notch: 1½in back along the gorge from the lapel point, reading the collar system\'s "step" as that gap. p. 31 draws no notch — the gorge runs straight on to the point. A reading; on the open list.',
    resolve: (c) => along(c.p('LP'), c.p('Z'), STEP),
  },
  {
    id: 'LB',
    part: 'forepart',
    book: 'complete as illustrated.',
    reading: '**Repo id.** The lapel edge\'s belly, where it is fullest off the LP → BK chord: `frontEdgeBow` off it, halfway down as drawn on p. 31.',
    resolve: (c) => lapelEdgeBelly(c.p('LP'), c.p('BK'), c.p('20.5'), fig('frontEdgeBow', c.t), { lapelBellyAt: fig('lapelBellyAt', c.t) }),
  },
  {
    id: 'R',
    part: 'forepart',
    book: 'drop fronts 1 inch and complete as illustrated.',
    reading: '**Repo id.** Where the front edge crosses the bottom line, `frontEdgeAtBottomLine` behind the centre line. Lesson 12: the button-stand "is cut away in fronts in accordance with current fashion". Read off the plate.',
    resolve: (c) => at(centreLineX(c.p, c.p('32').y) - fig('frontEdgeAtBottomLine', c.t), c.p('32').y),
  },
  {
    id: 'RH',
    part: 'forepart',
    book: 'drop fronts 1 inch and complete as illustrated.',
    reading: '**Repo id.** Where the round runs into the hem, an inch below the bottom line — "drop fronts 1 inch"; p. 28: "the normal figure required this addition in front to make the jacket appear the same length all the way round". `frontRoundEnds` behind the centre line, read off the plate.',
    resolve: (c) => at(centreLineX(c.p, c.p('32').y) - fig('frontRoundEnds', c.t), c.p('32').y - 1),
  },
];

export interface DraftedVincentJacket {
  readonly points: VincentJacketPoints;
}

export function draftVincentJacket(m: VincentLoungeMeasures, t?: SeamTuning): DraftedVincentJacket {
  return { points: resolvePoints(VINCENT_JACKET_POINTS, m, {} as VincentDerived, 'draftVincentJacket', t) };
}
