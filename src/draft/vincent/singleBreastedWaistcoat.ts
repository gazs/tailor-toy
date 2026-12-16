/**
 * The single-breasted no-collar vest — Vincent and Iley, *A Beginner's First Course in
 * Cutting*, Part I: "The S.B. Vest System in Brief", pp. 19–21, Diagrams 1–2 on p. 20
 * ("The C.P.G. Vest System"), cross-checked against Lesson 8, pp. 14–16, Diagrams 28–33.
 *
 * One record per point: `book:` verbatim from the brief, `reading:` in plain English with
 * the Lesson 8 point it corresponds to, `resolve:` in code. Where the brief is silent and
 * Lesson 8 states a figure, the figure is read and both are cited. Where they disagree the
 * brief is drafted and the disagreement is on the module's open list.
 *
 * ---------------------------------------------------------------------------
 * A DIRECT-MEASURE SYSTEM
 * ---------------------------------------------------------------------------
 * Nothing above the scye line is a division of the breast except the back neck, the
 * shoulder width and the front neck. The depth of scye and natural waist set the back's
 * heights; the neck point H′ is two sweeps — the front-shoulder measure from C′, the same
 * plus ¾in from D′ — and the shoulder point I′ is the over-shoulder measure, less what the
 * back has already used of it (G to K), swept from C′. Both shoulder measures are taken
 * over the coat and lose ¼in for the vest.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Inches, y up. Back O, the nape, is the origin; x runs toward the side seam. The
 * forepart is drafted in the same frame with its own O′ on the back's scye line,
 * `FOREPART_X` across, which is where the engraver put Diagram 2 beside Diagram 1, so one
 * frame lays the whole plate under the draft. Forepart letters carry a prime: the brief
 * letters both diagrams from O.
 */

import type { Point } from '../../geom/types';
import { positiveMeasureProblems } from '../measures';
import { along, at, dist, down, onLineAtY, right, tapeMeetsArc, tapeMeetsLine, up } from '../bookGeometry';
import { resolvePoints } from '../engine';
import type { DraftCtx as GenericDraftCtx, DraftPoints, PointDef as GenericPointDef } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';

/**
 * Lesson 7's eight vest measures, p. 13: *"Breast, waist, depth of scye, natural waist,
 * length of opening, full length, front shoulder and over-shoulder."* The two shoulder
 * measures are entered as taken, over the coat; the draft deducts the ¼in.
 */
export interface VincentWaistcoatMeasures {
  readonly chest: number;
  readonly waist: number;
  /** Nape to the level of the armpits, down the back seam. */
  readonly scyeDepth: number;
  /** Nape to the natural waist. A length. */
  readonly naturalWaist: number;
  /** Nape (or over the neck, in the half) down to where the vest opens. */
  readonly opening: number;
  /** The same, to the bottom of the front. */
  readonly length: number;
  /** Nape over the front of the shoulder to the bottom of the front of the armhole. Over the coat. */
  readonly frontShoulder: number;
  /** Scye-depth mark at centre back, up over the shoulder, down to the level of the scye in front. Over the coat. */
  readonly overShoulder: number;
}

export type VincentWaistcoatPointId =
  // the back, Diagram 1
  | 'O' | 'C' | 'D' | 'A' | 'B' | 'E' | 'F' | 'G' | 'J' | 'K' | 'H' | 'I' | 'L' | 'M' | 'N'
  // the forepart, Diagram 2
  | 'O′' | 'A′' | 'B′' | 'C′' | 'D′' | 'P′' | 'H′' | 'G′' | 'I′' | 'E′' | 'F′' | 'J′' | 'H¾'
  | 'K′' | 'L′' | 'M′' | 'Q′' | 'N′'
  // the pockets
  | 'V′' | 'U′' | 'VW' | 'UW' | 'T′' | 'R′' | 'S′' | 'RW' | 'SW';

type Derived = Record<string, never>;
export type DraftCtx = GenericDraftCtx<VincentWaistcoatPointId, VincentWaistcoatMeasures, Derived>;
type PointDef = GenericPointDef<VincentWaistcoatPointId, VincentWaistcoatMeasures, Derived>;
export type VincentWaistcoatPoints = DraftPoints<VincentWaistcoatPointId>;

// -- figures the book states ---------------------------------------------------

/** Where Diagram 2's O′ sits across from the back's O. Layout only: the plate's own gap. */
export const FOREPART_X = 11.7;

/**
 * *"12¼ (¼in. having been deducted from measure taken over jacket)"* and *"The
 * over-shoulder will also need ¼in. deducted if taken over coat."* Lesson 8 allows ¼ or ⅜:
 * *"The reduction of the front and over-shoulder measures by ¼in. or ⅜in. has been found to
 * work very well."* The worked example takes ¼.
 */
export const OVER_COAT_DEDUCTION = 0.25;

/** *"Add ¾in. to this measure and sweep from D"*. */
const SECOND_SWEEP_ADD = 0.75;

/** *"Measure off from H to K the length of opening plus ½in., and the full length from H to M plus 1 inch."* */
const OPENING_ADD = 0.5;
const LENGTH_ADD = 1;

/** *"Add on ¾in. button-stand, as Q."* */
export const BUTTON_STAND = 0.75;

/** *"L to M is about 1½in."* Lesson 8's Diagram 33 writes 1 at the same place; on the open list. */
const POINT_BEHIND_CENTRE = 1.5;

/** *"B to N 2½ inches"* on the forepart; *"L to M of the back is made ½in. longer than B N"*. */
const FORE_SIDE_BELOW_WAIST = 2.5;
const BACK_SIDE_LONGER = 0.5;

/** Pockets. Watch: *"about 3½ inches wide and ¾in. depth of welt"*; bottom: *"welt ⅞in. deep"*. */
const WATCH_WIDTH = 3.5;
const WATCH_WELT = 0.75;
const BOTTOM_WELT = 0.875;
/** Lesson 8: *"placed about 1½in. below breast line at point 1½, and 2½ inches in front"*. */
const WATCH_BELOW_BACK = 1.5;
const WATCH_BELOW_FRONT = 2.5;
/** *"T is about ¾in. in front of U"*. */
const T_BEYOND_U = 0.75;
/** Lesson 8: *"placed on the waist line about 1 inch from the sideseam"*. */
const BOTTOM_POCKET_FROM_SIDE = 1;
/**
 * How far the bottom pocket's mouth falls from R to S: *"sloping to front a little, as
 * shown"*. Read off Diagram 2 as a slope, 0.77in over 4.96in. S is squared down from T, so
 * the mouth's length is an output.
 */
const BOTTOM_POCKET_SLOPE = 0.77 / 4.96;

// -- figures the draft decides -------------------------------------------------

/**
 * Every shape figure the brief and Lesson 8 leave to the plate or to the trade. Points
 * read the first four through `c.t`; `waistcoatSeams.ts` reads the rest.
 */
export const VINCENT_WAISTCOAT_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backHemAtCB',
    label: 'Back hem at the centre back, below the waist',
    value: 2.23,
    min: 1.5,
    max: 3.25,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"Shape back seam as shown through F N" and "shape bottom of back as shown": no figure. Diagram 1 draws N 2.23in below the waist line, through a frame proved off its own construction lines',
  },
  {
    key: 'backSeamSpringAtN',
    label: 'Centre back, spring out over the seat at N',
    value: 0.11,
    min: 0,
    max: 0.35,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Diagram 1 draws N 0.11in toward the centre back from the plumb under F. The text says nothing',
  },
  {
    key: 'backSpringAtM',
    label: 'Back side seam, spring at M',
    value: 0.43,
    min: 0,
    max: 0.8,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'How far M stands outside the plumb from L. Diagram 1 draws 0.43in; Lesson 11 asks for "a little more spring at the bottom of sideseam"',
  },
  {
    key: 'forepartSpringAtN',
    label: 'Forepart side seam, spring at N′',
    value: 0.34,
    min: 0,
    max: 0.7,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'How far N′ stands behind the plumb from B′. Diagram 2 draws 0.34in; the brief gives only "B to N 2½ inches"',
  },
  {
    key: 'frontScyeHollowAt',
    label: 'Front scye, where the ½in hollow is taken',
    value: 0.42,
    min: 0.3,
    max: 0.6,
    step: 0.01,
    unit: 'x',
    basis: 'read',
    why: 'F′ as a fraction of E′→I′ from E′. "Hollow ½in. at F" places F nowhere; Diagram 2 draws it 0.42 of the way up',
  },
];

const fig = (key: string, t: SeamTuning | undefined): number => figureIn(VINCENT_WAISTCOAT_FIGURES, key, t);

// -- helpers -------------------------------------------------------------------

/** The width of back neck the front sweeps deduct: *"less width of back neck, O to A"*. */
function backNeckWidth(c: DraftCtx): number {
  return dist(c.p('O'), c.p('A'));
}

/** The front-shoulder sweep from C′, and the over-shoulder sweep's radius, both as the brief applies them. */
export function frontShoulderRadius(m: VincentWaistcoatMeasures, backNeck: number): number {
  return m.frontShoulder - OVER_COAT_DEDUCTION - backNeck;
}
export function overShoulderRadius(m: VincentWaistcoatMeasures, gk: number): number {
  return m.overShoulder - OVER_COAT_DEDUCTION - gk;
}

/** The centre line J′ → D′ → P′ → L′ is two straight runs; the tape from H′ meets whichever it reaches. */
function onCentreLine(c: DraftCtx, d: number, toward: Point): Point {
  const h = c.p('H′');
  const dd = c.p('D′');
  if (dist(h, dd) >= d) return tapeMeetsLine(h, d, c.p('J′'), dd, dd);
  return tapeMeetsLine(h, d, dd, c.p('P′'), toward);
}

// -- the draft -----------------------------------------------------------------

export const VINCENT_WAISTCOAT_POINTS: readonly PointDef[] = [
  // -- the back, Diagram 1 -----------------------------------------------------
  {
    id: 'O',
    part: 'back',
    book: 'Draw line O D.',
    reading:
      'The nape, at the top of the back line. Lesson 8\'s O: *"This line, gentlemen, is the back construction line … measured off from O to 9 the depth of scye"*.',
    resolve: () => at(0, 0),
  },
  {
    id: 'C',
    part: 'back',
    book: 'O to C is depth of scye, 9 inches.',
    reading: 'The scye line, the depth-of-scye measure down the back line. Lesson 8\'s 9.',
    resolve: (c) => down(c.p('O'), c.m.scyeDepth),
  },
  {
    id: 'D',
    part: 'back',
    book: 'O to D is the natural waist, 17 inches.',
    reading: 'The waist line, the natural-waist measure down the back line. Lesson 8\'s 17.',
    resolve: (c) => down(c.p('O'), c.m.naturalWaist),
  },
  {
    id: 'A',
    part: 'back',
    book: 'Square off from these points. O to A is one-twelfth of breast minus ½in.',
    reading:
      'The back neck width along the top line. Lesson 8\'s 2½: *"O to 2½ is made ½in. less than one-twelfth of the breast"*. Diagram 1 draws it 2.74in, a quarter wider; the text wins on a figure.',
    resolve: (c) => right(c.p('O'), c.m.chest / 12 - 0.5),
  },
  {
    id: 'B',
    part: 'back',
    book: 'Go up ¾in. to B and shape back neck.',
    reading: 'The back neck point, ¾in square up from A. Lesson 8\'s ¾: *"Square up from 2½, ¾in. and curve the back neck"*.',
    resolve: (c) => up(c.p('A'), 0.75),
  },
  {
    id: 'E',
    part: 'back',
    book: 'From D to E is 1 inch,',
    reading: 'In along the waist line from D. Lesson 8\'s 1: *"From point 17 measure in 1 inch … and rule through from point O"*.',
    resolve: (c) => right(c.p('D'), 1),
  },
  {
    id: 'F',
    part: 'back',
    book: 'and E to F is ¾in.',
    reading: 'The back seam at the waist, 1¾in in from D. Lesson 8\'s 1¾: *"Measure in another ¾in. from the 1 inch"*.',
    resolve: (c) => right(c.p('E'), 0.75),
  },
  {
    id: 'G',
    part: 'back',
    book: 'Rule from O to E, and from G shape back seam as shown through F N.',
    reading:
      'Where the ruled line O→E crosses the scye line: the back seam is straight from O to G and shaped below. 9/17in in from C at the worked figures. **Lesson 8 differs**: *"Make a pivot of point ¾ on line 9"* and *"Measure from 9¾ to 10½, one-fourth of the breast measure, plus ¾in."* put the seam ¾in in at the scye line (the point is named 9¾, as Diagram 29 letters it); Diagram 1 draws G at 0.67in. Drafted to the brief; on the open list.',
    resolve: (c) => onLineAtY(c.p('O'), c.p('E'), c.p('C').y),
  },
  {
    id: 'J',
    part: 'back',
    book: 'Make G a pivot and sweep out from O to J. Make B J one-eighth of breast plus ½in.',
    reading:
      'The back shoulder point: on the arc about G through O, ⅛ breast + ½ from B. Lesson 8\'s 5: *"Make a pivot of point ¾ on line 9, and sweep out from O to 5. Make width of shoulder one-eighth of breast plus ½in., 5 inches, and connect to ¾ and slightly hollow it"*.',
    resolve: (c) => tapeMeetsArc(c.p('B'), c.m.chest / 8 + 0.5, c.p('G'), c.p('O'), right(c.p('B'), 10)),
  },
  {
    id: 'K',
    part: 'back',
    book: 'Sweep for over-shoulder from C less G K of the back.',
    reading:
      'Lettered only on the plate: where the arc from O meets the shoulder line B→J, with a dashed line drawn to it from G. On the arc, so G→K is the arc\'s radius, 9.02in at the worked figures. Lesson 8\'s A: *"less the distance from ¾ to A of the back … viz., 9 inches"*. Taken on the ruled B→J, which the hollowed seam passes within a sixth of an inch of.',
    resolve: (c) => {
      const g = c.p('G');
      const r = dist(g, c.p('O'));
      const b = c.p('B');
      return tapeMeetsLine(g, r, b, c.p('J'), b);
    },
  },
  {
    id: 'H',
    part: 'back',
    book: 'G to H is one-fourth breast plus ¾in.',
    reading:
      'The back\'s underarm, along the scye line from G: the top of the back side seam and the end of the back scye. Lesson 8\'s 10½ on the breast line: *"Measure from 9¾ to 10½, one-fourth of the breast measure, plus ¾in."* The ¾in is *"for seams and breathing room"* (p. 15).',
    resolve: (c) => right(c.p('G'), c.m.chest / 4 + 0.75),
  },
  {
    id: 'I',
    part: 'back',
    book: 'Square I with J, and shape back scye.',
    reading:
      'Squared down from J onto the scye line: a guide, not on the edge. Lesson 8\'s 7: *"Square shoulder end with line 9 … hollow ⅜in. and shape back scye"*. The ⅜in hollow off J→I is the brief\'s silence settled by Lesson 8; see `waistcoatSeams.ts#backScye`.',
    resolve: (c) => at(c.p('J').x, c.p('C').y),
  },
  {
    id: 'L',
    part: 'back',
    book: 'F to L is one-fourth of waist plus ¾in.',
    reading: 'The back side seam at the waist, along the waist line from F. Lesson 8\'s 10½ on the waist line: *"from ¾ on waist line to 10½, one-fourth of waist measure plus ¾in."*',
    resolve: (c) => right(c.p('F'), c.m.waist / 4 + 0.75),
  },
  {
    id: 'M',
    part: 'back',
    book: 'Draw sideseam, H L M. … L to M of the back is made ½in. longer than B N of forepart, and shape bottom of back as shown.',
    reading:
      'The back\'s side seam ends 3in below L — the forepart\'s 2½ plus ½. Lesson 8: *"The sideseam of the back is made ½in. longer than that of the forepart"*. The direction is the plate\'s: Diagram 1 springs it `backSpringAtM` outward.',
    resolve: (c) => {
      const len = FORE_SIDE_BELOW_WAIST + BACK_SIDE_LONGER;
      const spring = fig('backSpringAtM', c.t);
      return at(c.p('L').x + spring, c.p('L').y - Math.sqrt(len * len - spring * spring));
    },
  },
  {
    id: 'N',
    part: 'back',
    book: 'Rule from O to E, and from G shape back seam as shown through F N.',
    reading:
      'The bottom of the back seam. Placed by the plate alone: `backHemAtCB` below the waist and `backSeamSpringAtN` back toward the centre from the plumb under F.',
    resolve: (c) => at(c.p('F').x - fig('backSeamSpringAtN', c.t), c.p('D').y - fig('backHemAtCB', c.t)),
  },

  // -- the forepart, Diagram 2 --------------------------------------------------
  {
    id: 'O′',
    part: 'forepart',
    book: 'Square line O A D.',
    reading:
      'The forepart\'s underarm, on the back\'s scye line: the top of its side seam. The line O′A′ is squared down and O′D′ across. Lesson 8\'s 9: *"draw line in front of back about 16 inches long, as 9, 25 … The top line represents the depth of scye line"*.',
    resolve: (c) => at(FOREPART_X, c.p('C').y),
  },
  {
    id: 'A′',
    part: 'forepart',
    book: 'O to A equals the distance from depth of scye to natural waist, viz., 8 inches.',
    reading: 'Down the forepart line to the waist line. Lesson 8\'s 17.',
    resolve: (c) => down(c.p('O′'), c.m.naturalWaist - c.m.scyeDepth),
  },
  {
    id: 'B′',
    part: 'forepart',
    book: 'A to B is 1 inch, and shape sideseam.',
    reading:
      'The forepart side seam at the waist, 1in in. Lesson 8\'s 1: *"Measure in from 17, 1 inch, and shape sideseam"*. Lesson 11 says the inch is the limit: *"guard against hollowing sideseam any more than 1 inch"*.',
    resolve: (c) => right(c.p('A′'), 1),
  },
  {
    id: 'C′',
    part: 'forepart',
    book: 'O to C is 2¼ inches.',
    reading:
      'Along the scye line: the pivot for both shoulder sweeps, and the front of scye squared up from. Lesson 8\'s 2½. **Lesson 8 differs**: *"9 to 2½ is 2½ inches"*, and p. 16 gives 2¼ only for a sleeved vest: *"when 9 to 2½ is reduced to 2¼ or 2 inches, according to width of back"*. Diagram 2 draws C′ at 2.42in. Drafted to the brief; on the open list.',
    resolve: (c) => right(c.p('O′'), 2.25),
  },
  {
    id: 'D′',
    part: 'forepart',
    book: 'O to D is one-fourth breast plus ¾in.',
    reading: 'The centre line on the scye line. Lesson 8\'s 9¾: *"9 to 9¾ is one-fourth of breast plus ¾in."*',
    resolve: (c) => right(c.p('O′'), c.m.chest / 4 + 0.75),
  },
  {
    id: 'P′',
    part: 'forepart',
    book: 'B to P is one-fourth waist plus ¾in.',
    reading:
      'The centre line on the waist line. Lesson 8\'s 9¾ at the waist: *"From sideseam at waist measure out to 9¾, one-fourth of waist plus ¾in."* At every waist with A′→B′ = 1 and the same ¾ added, P′ is plumb under D′ only when chest − waist = 4; at the worked 36/32 it is.',
    resolve: (c) => right(c.p('B′'), c.m.waist / 4 + 0.75),
  },
  {
    id: 'H′',
    part: 'forepart',
    book: 'Making point C a pivot, sweep towards H by the front shoulder measure, 12¼ (¼in. having been deducted from measure taken over jacket), less width of back neck, O to A. Add ¾in. to this measure and sweep from D, and where the two segments cross as at H locates the neckpoint.',
    reading:
      'The neck point: front shoulder less ¼ less the back neck from C′, crossed by the same plus ¾ from D′. Lesson 8\'s X. *"9¾ to X is ¾in. more, in order to give the necessary length required at front from nape to breast, and, at same time, allow for making up."* Thomas asks why only ¾in; the answer (p. 16): *"In fact, ½in. to second sweep will be found a capital quantity … Besides, it gives a closer-fitting front edge"*. Lesson 11 shows both in use. The brief\'s ¾ is drafted. Diagram 2 draws H′ 0.06in from here.',
    resolve: (c) => {
      const r = frontShoulderRadius(c.m, backNeckWidth(c));
      return tapeMeetsArc(c.p('D′'), r + SECOND_SWEEP_ADD, c.p('C′'), up(c.p('C′'), r), up(c.p('C′'), 20));
    },
  },
  {
    id: 'G′',
    part: 'forepart',
    book: 'Sweep for over-shoulder from C less G K of the back. The over-shoulder will also need ¼in. deducted if taken over coat.',
    reading:
      'The over-shoulder sweep\'s radius drawn up from C′, labelled *"O.S − K to G"* on the plate: over-shoulder less ¼ less the back\'s G→K. Diagram 2 leans the radius line 0.8in back; only the arc is used. **Lesson 8 applies it otherwise**: tape 9in at the 2½ point, run up to the point 1½in above it, finger there, sweep at 16¾ — a pivot at E′ with radius less a further 1½. At the worked figures I′ moves 0.06in. Drafted to the brief; on the open list.',
    resolve: (c) => up(c.p('C′'), overShoulderRadius(c.m, dist(c.p('G'), c.p('K')))),
  },
  {
    id: 'I′',
    part: 'forepart',
    book: 'H to I is made ¼in. less than B J of the back.',
    reading:
      'The forepart shoulder point: on the over-shoulder arc, ¼in less than the back shoulder from H′. Lesson 8, Diagram 32: *"The width of shoulder-seam is made ¼in. less than that of the back"*. The back is the longer, as the trade wants. Diagram 2 draws I′ 0.22in from here.',
    resolve: (c) =>
      tapeMeetsArc(c.p('H′'), dist(c.p('B'), c.p('J')) - 0.25, c.p('C′'), c.p('G′'), c.p('O′')),
  },
  {
    id: 'E′',
    part: 'forepart',
    book: 'Square up from C 1½in., and connect to I,',
    reading: 'The front of scye, 1½in above C′; the scye passes through it. Lesson 8\'s 1½ in Diagram 31.',
    resolve: (c) => up(c.p('C′'), 1.5),
  },
  {
    id: 'F′',
    part: 'forepart',
    book: 'and hollow ½in. at F.',
    reading:
      'The front scye, ½in in front of the chord E′→I′ at `frontScyeHollowAt` of its length. Lesson 8: *"shape scye by hollowing it ½in. in front"*.',
    resolve: (c) => {
      const e = c.p('E′');
      const i = c.p('I′');
      const len = dist(e, i);
      const on = along(e, i, len * fig('frontScyeHollowAt', c.t));
      // Square to the chord, toward the front: (dy, -dx) of E→I points forward.
      return at(on.x + ((i.y - e.y) / len) * 0.5, on.y - ((i.x - e.x) / len) * 0.5);
    },
  },
  {
    id: 'J′',
    part: 'forepart',
    book: 'H to J is ½in. less than one-twelfth of breast.',
    reading:
      'Square across from H′, toward the front: the top of the centre line. Lesson 8\'s Y: *"X to Y is ½in. less than one-twelfth of breast"*.',
    resolve: (c) => right(c.p('H′'), c.m.chest / 12 - 0.5),
  },
  {
    id: 'H¾',
    part: 'forepart',
    book: 'Mark forward at H ¾in., and shape opening to K, and complete diagram. It will be noticed that no notch is taken out at H, a rule many tailors follow.',
    reading:
      'The top of the opening, ¾in forward of H′ on the line to J′. Lesson 8\'s P, and what it is for (p. 18): *"it is necessary to fill up the gorge and back neck to the equivalent of the collar-stand of a coat, only the vest is arranged to come not quite so high"*. Lettered by this draft. Lesson 8 marks a ¾in notch here for a back-neck piece; the brief takes none.',
    resolve: (c) => right(c.p('H′'), 0.75),
  },
  {
    id: 'K′',
    part: 'forepart',
    book: 'Measure off from H to K the length of opening plus ½in.,',
    reading:
      'A tape from H′ to the centre line J′D′P′: the opening, less the back neck O→A, plus ½. Lesson 8: *"The line Y Z is continued to 9¾ for centre line, on which is marked off length of opening"*. **The back neck comes off although neither version says so here**: the measure runs from the nape (p. 13, *"simply measure from the nape to desired length of opening"*) and is applied from the neck point, which is why the brief takes O→A off the front-shoulder measure in the same paragraph. Lesson 8\'s *"from X to 10½, plus ½in."* is Poole\'s 13 (p. 13: 26 on the double, *"register this measure in the half"*) less the 2½ back neck, and Lesson 10 states it: *"11 plus ¾in. less the width of the back neck"*. At the worked 13 K′ still lands ½in below D′; both plates draw it above.',
    resolve: (c) => onCentreLine(c, c.m.opening - backNeckWidth(c) + OPENING_ADD, c.p('P′')),
  },
  {
    id: 'L′',
    part: 'forepart',
    book: 'and the full length from H to M plus 1 inch. Draw centre line, J, D, P, L.',
    reading:
      'The full length less the back neck O→A, plus 1, swept from H′ to the centre line below P′; the back neck comes off for the reason given at K′. Lesson 10: *"the full length, 26, plus 1 inch for making up, less width of back neck"*. The inch is for *"the shoulder-seam and bottom seams … and also the drawing in of the fronts"* (p. 16). Lesson 8 says *"from X to 28, plus 1 inch"*, which no full length in the book makes sense of; on the open list.',
    resolve: (c) => onCentreLine(c, c.m.length - backNeckWidth(c) + LENGTH_ADD, down(c.p('P′'), 50)),
  },
  {
    id: 'M′',
    part: 'forepart',
    book: 'L to M is about 1½in.',
    reading:
      'The bottom point, on the same sweep from H′, 1½in behind L′. Diagram 2 draws the sweep through both, which is what puts M′ on it. Lesson 8, p. 16: *"note how the bottom points are cut away in order that when the vest is buttoned the corners will be well apart"*.',
    resolve: (c) => tapeMeetsArc(c.p('L′'), POINT_BEHIND_CENTRE, c.p('H′'), c.p('L′'), c.p('O′')),
  },
  {
    id: 'Q′',
    part: 'forepart',
    book: 'Add on ¾in. button-stand, as Q.',
    reading:
      'The button stand, ¾in beyond the centre line; Q′ marks it midway between the scye and waist lines, where Diagram 2 letters it. Lesson 8: *"the ¾in. beyond centre line was the button-stand, and might be varied according to the overlap desired or the style of edge"*.',
    resolve: (c) => at(c.p('D′').x + BUTTON_STAND, (c.p('D′').y + c.p('P′').y) / 2),
  },
  {
    id: 'N′',
    part: 'forepart',
    book: 'B to N 2½ inches, and connect to M; hollow 1 inch.',
    reading:
      'The forepart\'s side seam ends 2½in below B′, sprung `forepartSpringAtN` back from the plumb as Diagram 2 draws it. Lesson 8: *"by coming down 2½ inches below waist line at sideseam, and connecting to bottom point, and hollowing 1 inch, you get a smart run to the bottom"*.',
    resolve: (c) => {
      const spring = fig('forepartSpringAtN', c.t);
      return at(
        c.p('B′').x - spring,
        c.p('B′').y - Math.sqrt(FORE_SIDE_BELOW_WAIST * FORE_SIDE_BELOW_WAIST - spring * spring),
      );
    },
  },

  // -- the pockets ----------------------------------------------------------------
  {
    id: 'V′',
    part: 'pockets',
    book: 'V U is the watch pocket, made about 3½ inches wide and ¾in. depth of welt;',
    reading:
      'The back end of the watch pocket\'s mouth, below C′. The placing is Lesson 8\'s: *"The watch pocket is placed about 1½in. below breast line at point 1½, and 2½ inches in front, and is made about 3½ inches in width."* Diagram 2 draws the welt\'s top at those heights; the text\'s mouth is taken.',
    resolve: (c) => down(c.p('C′'), WATCH_BELOW_BACK),
  },
  {
    id: 'U′',
    part: 'pockets',
    book: 'V U is the watch pocket, made about 3½ inches wide and ¾in. depth of welt;',
    reading: 'The front end, 3½in from V′ and 2½in below the scye line.',
    resolve: (c) => {
      const drop = WATCH_BELOW_FRONT - WATCH_BELOW_BACK;
      return at(c.p('V′').x + Math.sqrt(WATCH_WIDTH * WATCH_WIDTH - drop * drop), c.p('O′').y - WATCH_BELOW_FRONT);
    },
  },
  {
    id: 'VW',
    part: 'pockets',
    book: '¾in. depth of welt',
    reading: 'The watch welt\'s top, ¾in plumb above V′. The welt\'s ends are plumb on the plate.',
    resolve: (c) => up(c.p('V′'), WATCH_WELT),
  },
  {
    id: 'UW',
    part: 'pockets',
    book: '¾in. depth of welt',
    reading: 'The watch welt\'s top at the front end.',
    resolve: (c) => up(c.p('U′'), WATCH_WELT),
  },
  {
    id: 'T′',
    part: 'pockets',
    book: 'T is about ¾in. in front of U, and is marked as a guide for S.',
    reading: '¾in in front of U′; S′ is squared down from it.',
    resolve: (c) => right(c.p('U′'), T_BEYOND_U),
  },
  {
    id: 'R′',
    part: 'pockets',
    book: 'R S is the bottom pocket, made about 5 to 5½ inches wide, and welt ⅞in. deep.',
    reading:
      'The back end of the bottom pocket\'s mouth: on the waist line 1in in front of the side seam, as Lesson 8 places it (*"on the waist line about 1 inch from the sideseam, and about 5½ inches in length, sloping to front a little"*).',
    resolve: (c) => right(c.p('B′'), BOTTOM_POCKET_FROM_SIDE),
  },
  {
    id: 'S′',
    part: 'pockets',
    book: 'T is about ¾in. in front of U, and is marked as a guide for S.',
    reading:
      'The front end, squared down from T′, falling at the slope Diagram 2 draws. Its length from R′ is an output; at the worked figures it comes short of "5 to 5½", which is on the open list.',
    resolve: (c) => {
      const run = c.p('T′').x - c.p('R′').x;
      return at(c.p('T′').x, c.p('R′').y - run * BOTTOM_POCKET_SLOPE);
    },
  },
  {
    id: 'RW',
    part: 'pockets',
    book: 'welt ⅞in. deep',
    reading: 'The bottom welt\'s top, ⅞in above R′.',
    resolve: (c) => up(c.p('R′'), BOTTOM_WELT),
  },
  {
    id: 'SW',
    part: 'pockets',
    book: 'welt ⅞in. deep',
    reading: 'The bottom welt\'s top at the front end.',
    resolve: (c) => up(c.p('S′'), BOTTOM_WELT),
  },
];

export interface DraftedVincentWaistcoat {
  readonly points: VincentWaistcoatPoints;
  readonly m: VincentWaistcoatMeasures;
}

export function draftVincentWaistcoat(m: VincentWaistcoatMeasures, t?: SeamTuning): DraftedVincentWaistcoat {
  return { points: resolvePoints(VINCENT_WAISTCOAT_POINTS, m, {}, 'draftVincentWaistcoat', t), m };
}

/**
 * The worked example: 36 breast, 32 waist, 9 depth of scye, 17 natural waist, front shoulder
 * 12½ and over-shoulder 17 as taken over the coat (p. 15) — Vincent's Scale's 36 column, p. 15.
 * The vest lessons give no opening or length for this figure. Opening 13 is Poole's, p. 13
 * (*"the tape would register 26 inches"* on the double, registered in the half), and Lesson
 * 8's *"from X to 10½"* is that less the 2½in back neck. Full length 26 is Lesson 10's,
 * worked on the same 36 breast and 32 waist (*"36 chest, 32 waist, 11 opening, 26 full
 * length"*); the Scale gives 25, Hodge's vest in Lesson 11 26½ on a 38 breast.
 */
export const VINCENT_WAISTCOAT_EXAMPLE_MEASURES: VincentWaistcoatMeasures = {
  chest: 36,
  waist: 32,
  scyeDepth: 9,
  naturalWaist: 17,
  opening: 13,
  length: 26,
  frontShoulder: 12.5,
  overShoulder: 17,
};

/** No chest-over-waist check: the trade drafts for a waist over the chest (`waistcoatMeasures.ts`). */
export function validateVincentWaistcoat(m: VincentWaistcoatMeasures): string[] {
  const problems = positiveMeasureProblems(m);
  if (problems.length > 0) return problems;
  if (m.naturalWaist <= m.scyeDepth) {
    problems.push(`natural waist (${m.naturalWaist}") must be longer than the depth of scye (${m.scyeDepth}") — both are taken down from the nape`);
  }
  if (m.opening >= m.length) {
    problems.push(`opening (${m.opening}") must be shorter than the full length (${m.length}")`);
  }
  if (m.frontShoulder >= m.overShoulder) {
    problems.push(`front shoulder (${m.frontShoulder}") must be shorter than the over-shoulder (${m.overShoulder}") — Lesson 7 puts them near ⅓ breast + ½ and ½ breast − 1`);
  }
  return problems;
}
