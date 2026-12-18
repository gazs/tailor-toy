/**
 * The Lounge Jacket — **The London Academy of Bespoke** — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as the source has it, `reading:` in plain
 * English, `resolve:` in code. Correct a `reading` and its `resolve` together, never one
 * alone. `npm run draft:table -- lab-lounge-jacket` prints them beside the coordinates
 * they produce.
 *
 * **`book:` here quotes the handwriting**, not the Google Sheet. The sheet is the
 * tailor's own typing-up of the two photographed pages of notes and a transcription is
 * not the source (CLAUDE.md); where a line is easier to read on the sheet the quote is
 * still the page's. `docs/sources/lab/README.md` sets out the precedence in full.
 *
 * ---------------------------------------------------------------------------
 * THE THIRD LOUNGE, AND THE FIRST ENGLISH ONE WITH A SIDEBODY
 * ---------------------------------------------------------------------------
 * MTOC's Diagram 15 and First Course's pp. 69–72 are the same garment from one house
 * twenty years apart, and both put an **under-arm dart** where a modern coat has a side
 * body. This one cuts the side body, and the notes say so outright — *"draw line from
 * 31 → 9. **sidebody!**"* — so it has three body pieces a side. MTOC's morning coat has a
 * sidebody too, but a morning coat is a body-coat cut across at
 * the waist and shares nothing else with a lounge.
 *
 * The correspondence with the other two is **not** written down point by point the way
 * First Course's is, and deliberately: this is a different house. LAB does not get to be
 * checked against the Tailor and Cutter's numbering, and MTOC does not get a vote on what
 * these notes mean (`docs/sources/lab/README.md`, precedence rule 3).
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here. The origin is the source's own point
 * **0** at the top of the back construction line; the draft builds **downward**, so every
 * y below the top line is negative. x runs from the centre back toward the front.
 *
 * The frame is five lines, and the notes number the four horizontals as *axes*:
 *
 *     0, 28, 33, P . . . . . . . the top line (`axis 0` is the VERTICAL through 0)
 *     1, 1X, 9, 14…, 16, 20, 22, 23, 39 . . . . the chest line, **axis 1**
 *     2, 2X, 17, 24, 31, 41, B  . . . . . . . . the waist line, **axis 2**
 *     3, 3X, 18, 25 . . . . . . . . . . . . . . the seat line, **axis 3**
 *     4, 4X, 19, 26, 32, 40 . . . . . . . . . . the hem line, **axis 4**
 *
 * and two more the notes name only as *"the 5 line"* and *"the 6 line"*: 5 is ¼ of the
 * chest below 0 and 6 is ⅛ of it, so **6 is above 5**.
 *
 * ---------------------------------------------------------------------------
 * WHICH SCALE — THERE IS ONLY ONE
 * ---------------------------------------------------------------------------
 * *"working scale = ½ chest"*, written on the plate. Every `1/6 scale`, `1/4 scale` and
 * `1/12 scale` below divides that. `labMeasures.ts` has the argument that settles it,
 * which is the measurement table's arithmetic and not the handwriting.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE PLATE IS EVIDENCE FOR — AND WHY THERE IS NO OVERLAY
 * ---------------------------------------------------------------------------
 * `diagram.jpg` is a **photograph, at an angle, of a hand-worked paper draft**, and the
 * tailor's own caveat is *"the diagram is for reference only, it is not going to be fully
 * to scale."* The distortion is a perspective one — not a scale and an offset — so no
 * honest `<image>-frame.json` can be written for it, and the module deliberately declares
 * the plate `plateUnframed` — shown beside the draft, never under it. A frame fitted to
 * the drafted points would make the overlay agree with the draft by construction, which is
 * worse than no overlay.
 *
 * It is still the only evidence there is for **directions**, and it has settled several
 * below: that 12 → 13 is squared *across* where both written sources say "up", that 3
 * and 4's ¼in go *forward*, that A is *below* 22, that 39 is *behind* 20. Each of those
 * says so in its own `reading`.
 *
 * The consequence for shape figures is that **every one of them is `guessed`**. There is
 * nothing to measure a hollow against.
 */

import type { Point } from '../../geom/types';
import type { PointDef as GenericPointDef } from '../engine';
import { resolvePoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { FRONT_EDGE_REACH } from '../frontEdgeRuler';
import { NOTCH_FROM_LAPEL_EDGE, lapelEdgeBelly } from '../lapel';
import type { PocketMouth } from '../pockets';
import {
  along,
  at,
  dist,
  down,
  halfway,
  left,
  onLineAtY,
  rayMeetsLine,
  right,
  up,
} from '../bookGeometry';
import {
  LAB_JACKET_EXAMPLE_MEASURES,
  labJacketDerived,
  type LabJacketDerived,
  type LabJacketMeasures,
} from './labMeasures';

export type LabJacketPointId =
  // the frame
  | '0' | '1' | '2' | '3' | '4' | '5' | '6'
  // the back seam
  | '2X' | '3X' | '4X' | '1X'
  // the back's neck, shoulder and scye
  | '7' | '8' | '9' | '10' | '11' | '12' | '13'
  | '14' | '15' | 'S' | '16' | '17' | '18' | '18X' | '19' | 'BB'
  // the forepart's frame
  | '20' | '21' | '22' | '23' | '24' | '25' | '26' | '27'
  | '28' | '29' | '30' | '31' | '32' | '33'
  // buttons, wrap, lapel and collar stand
  | '34' | '35' | '36' | '37' | '38' | 'G' | 'P' | '24X' | '34X' | '35X' | 'NP' | 'LB' | 'RH'
  // the front round, the tailor's shaper laid on
  | 'RD' | 'RS'
  // the pocket and the front dart
  | 'A' | 'B' | 'C' | 'PB' | 'PF' | 'BX' | 'BZ' | 'CX' | 'CZ'
  // the under-arm cut, between sidebody and forepart
  | '39' | '40' | '41' | '41X' | '42' | '43' | '44' | '45' | 'US' | '41A' | '41B' | 'FB';

type PointDef = GenericPointDef<LabJacketPointId, LabJacketMeasures, LabJacketDerived>;
export type LabJacketPoints = Record<LabJacketPointId, Point>;

// -- figures the source states -------------------------------------------------

/** *"2 - 3 = STANDARD 8" (MORE FOR WOMEN)"*. A flat 8in, not a proportion. */
const WAIST_TO_SEAT = 8;

/** *"22 → A  ⅙ scale − ½"* and *"C is 3" down from B"* — the front dart's own line. */
const B_TO_C = 3;

/** *"41 → 41X : 2"."* Up the 39–40 line. */
const UNDER_ARM_ABOVE_WAIST = 2;

/** *"mark ¼ on either side : 43 & 42"* — the under-arm cut's half-width at 41X. */
const UNDER_ARM_HALF = 0.25;

/** *"front dart : ½" from waist : ¼" each side of B / ¼" each side of C on pocket line"* */
export const FRONT_DART_HALF = 0.25;

/** *"45 from 44, reduce by amount of C on pocket line"* — the whole dart, ½in. */
const FOREPART_REDUCE_AT_POCKET = 2 * FRONT_DART_HALF;

/** *"24 → 24X : 1¼" wrap"* and *"28 → P 1¼"* — the same figure twice, for two different things. */
const WRAP = 1.25;
const COLLAR_STAND = 1.25;

/** *"lapel width : 3¼"* — stated, and the only lapel figure the notes give. */
const LAPEL_WIDTH = 3.25;

/** *"BUTTON 3:"* ~~8″~~ *"24 → 34 : (4")  24 → 35 = (4")"* — 4in up and 4in down from 24. */
const BUTTON_FROM_WAIST = 4;

/**
 * How wide a button is: **32 ligne**, the trade's size for a single-breasted jacket front,
 * as MTOC's and First Course's lounges take it. A ligne is 1/40in. Not stated by any source.
 */
export const LIGNE = 1 / 40;
export const BUTTON_DIAMETER = 32 * LIGNE;

/**
 * **The pocket mouth's length is not stated anywhere in these notes**, and neither is where
 * along the pocket line it sits. Both are the tailor's house rules, and both are his words:
 *
 * > *"the standard hip pocket width is going to be 6 1/2\" … the pocket always starts at
 * > least 1/2 in front of the chest dart"*
 *
 * and, asked about this draft in particular:
 *
 * > *"if it's not specified otherwise, the hip pocket sits 1/4\" in front of the dart (eg
 * > in this case 1/2 from C)"*
 *
 * The two are one rule said twice: the front dart is ¼in either side of C, so a quarter
 * inch clear of its front leg is half an inch from C. It places the mouth's **front** end,
 * which is the end `test/draft/pockets.test.ts` holds every English coat here to.
 *
 * So the mouth runs **back** 6½in from ½in in front of C. Filed as a guess because neither
 * figure is in the notes, but a guess with a rule behind it rather than a placement of
 * convenience.
 */
export const POCKET_MOUTH = 6.5;

/** *"1/4in in front of the dart … 1/2 from C"* — the mouth's front end, off the dart's foot. */
export const POCKET_AHEAD_OF_DART = 0.5;

/**
 * The **flap**, as `pockets.ts` wants it. Not in the notes at all — they draw a pocket
 * *line* and mark 44 on it, and nothing else. The three figures are MTOC's Diagram 15's,
 * which draws a flap on this pocket on this garment. A guess with a source.
 */
export const LAB_POCKET_FLAP = { depth: 2, backKick: 0.25, frontRound: 0.7 } as const;

// -- the lapel's one style figure ----------------------------------------------

/**
 * The notch. **These notes draw none**: the gorge line 36–37 runs straight out to the
 * lapel point at 38 and stops, so where the collar's seam ends is not on the page.
 * `NOTCH_FROM_LAPEL_EDGE` — the tailor's 1⅝in back along the gorge from the point, for a
 * single-breasted coat — is used, as it is on First Course's lounge for the same reason.
 */
const LAPEL_EDGE_ROUND = 0.43;

export const LAB_LOUNGE_LAPEL_FIGURES: readonly SeamFigure[] = [
  {
    key: 'notchBackFromPoint',
    label: 'the notch, back along the gorge from 38',
    value: NOTCH_FROM_LAPEL_EDGE,
    min: 1,
    max: 2.5,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: "The tailor's rule for a single-breasted coat. These notes draw no notch and give no figure: the gorge runs straight out to the lapel point at 38",
  },
  {
    key: 'lapelEdgeRound',
    label: 'the lapel edge, round off its chord',
    value: LAPEL_EDGE_ROUND,
    min: 0,
    max: 0.8,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: "Nothing here states or draws it to scale. MTOC's three plates measure 0.35-0.43in and the tailor sets his own at 0.43 because \"a certain amount is lost during padding and shaping\" — that figure, carried, and it is his to move",
  },
];



// -- constructions the seams, pieces and annotations share ----------------------

/**
 * The **hem line**, 32 → 27, as a direction. Everything below the seat hangs off it: the
 * pocket line is drawn parallel to it, and three of the four pieces end on it.
 *
 * *"connect 32 → 27"*, and 27 is ¾in **below** 26 — so the hem is not level. It drops
 * toward the front, which is what a coat's bottom does.
 */
export function hemDir(p: LabJacketPoints): Point {
  const dx = p['27'].x - p['32'].x;
  const dy = p['27'].y - p['32'].y;
  const len = Math.hypot(dx, dy);
  return { x: dx / len, y: dy / len };
}

/** Where the hem line is under `x` — how 40, FB and RH are all found. */
export function hemAt(p: LabJacketPoints, x: number): Point {
  const d = hemDir(p);
  const t = (x - p['32'].x) / d.x;
  return { x, y: p['32'].y + d.y * t };
}

/**
 * The **pocket line**: through C, parallel to the hem.
 *
 * *"measure C to 27 → 32 (hemline). mark that distance along hemline, draw a line"*, and
 * that sentence is read as the construction it describes rather than word by word — set
 * the same distance up from the hem at a second place and join the two, which is how a
 * pocket is got parallel to the bottom of a coat. The alternative readings all put the
 * pocket somewhere no pocket goes. **Confirmed by the tailor**, as a rule of the trade:
 * *"unless you have a slanted pocket you normally want it to be parallel to the hem. (even if
 * you have a slanted pocket, you want the line it slants from to be parallel to the hem)"*.
 */
export function pocketLineAt(p: LabJacketPoints, x: number): Point {
  const d = hemDir(p);
  const t = (x - p['C'].x) / d.x;
  return { x, y: p['C'].y + d.y * t };
}

/** The pocket mouth, back end first — `POCKET_MOUTH` forward along the pocket line from 45. */
export function pocketMouth(p: LabJacketPoints): PocketMouth {
  return { back: p['PB'], front: p['PF'] };
}

/**
 * The **front dart**, as its lens: a point at A, ¼in either side of B on the waist line,
 * and ¼in either side of C on the pocket line, which is where it dies.
 *
 * Not a `dartMouth` call, because this source gives the widths at *both* stations
 * outright — ¼in at B and ¼in at C — so there is nothing to derive. A parallel-sided fish
 * between the waist and the pocket, tapering to nothing at A.
 */
export function frontDartRing(p: LabJacketPoints): readonly Point[] {
  return [p['A'], p['BX'], p['CX'], p['CZ'], p['BZ'], p['A']];
}

/**
 * The three front buttons, top down: 34, 24 and 35 on the **centre line**.
 *
 * *"BUTTON 3:"* with an 8in struck out, then 24 → 34 and 24 → 35 both circled at 4in.
 * Read as 4in up and 4in down, which makes the struck 8in the whole spread and puts the
 * middle button of the three at 24, on the waist. Settled by the tailor. A 4in pitch is
 * wide and meant.
 */
export function frontButtons(p: LabJacketPoints): readonly Point[] {
  return [p['34'], p['24'], p['35']];
}

// -- the draft ------------------------------------------------------------------

export const LAB_JACKET_POINTS: readonly PointDef[] = [
  // -- the frame ---------------------------------------------------------------
  {
    id: '0',
    part: 'frame',
    book: 'Square lines from 0.',
    reading:
      'The origin, at the **top** of the back construction line — the nape. `axis 0` in the notes is the vertical through it; the horizontal through it is what the forepart calls "the 0 axis" at 28. The draft builds downward and every y below is negative.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'frame',
    book: '0-1 = HALF WS (OR QUARTER OF WS)   depth of scye',
    reading:
      'The **chest line**, `axis 1` — 9in at a 36in chest. Half the working scale, the working scale being ½ chest, so ¼ chest. The sheet\'s comment column glosses the same step as *"depth of scye"* and the measurement table\'s depth-of-scye column **is** chest/4 at every one of its rows, which is what proves the scale (`labMeasures.ts`). The parenthesis on the plate is a hand correcting itself, not a second reading.',
    resolve: (c) => down(c.p('0'), c.d.depthOfScye),
  },
  {
    id: '2',
    part: 'frame',
    book: '0-2 = NW LENGTH   natural waist length',
    reading:
      'The **waist line**, `axis 2`, straight down the back construction line. The waist length is the table\'s — a quarter of the height — so 16½in at 66in. No quarter-inch addition, as MTOC and First Course both make for a coat worn over a waistcoat; this system does not.',
    resolve: (c) => down(c.p('0'), c.d.waistLength),
  },
  {
    id: '3',
    part: 'frame',
    book: '2-3 = STANDARD 8" (MORE FOR WOMEN)',
    reading:
      'The **seat line**, `axis 3`, a flat 8in below the waist — the same flat 8in First Course prints and for the same reason, that the distance is not proportional to anything the draft knows. Nothing is measured on this line: **no seat girth is taken at all** and the line only carries 18 and 25.',
    resolve: (c) => down(c.p('2'), WAIST_TO_SEAT),
  },
  {
    id: '4',
    part: 'frame',
    book: '0-4 = BACK LENGTH MEASURE   coat length',
    reading:
      'The **hem line**, `axis 4`. The full length is the table\'s — half the height less 4in — so 29in at 66in, which is MTOC\'s own printed full length exactly.',
    resolve: (c) => down(c.p('0'), c.d.fullLength),
  },
  {
    id: '5',
    part: 'frame',
    book: '0-5 half of 0-1',
    reading:
      'The **5 line**, a quarter of the chest below the top line. The sheet\'s comment column calls it *"1/4 scale"*, which is the same thing said in scale rather than in halves, and is one of the two corroborations that the scale is ½ chest. It carries 10 and nothing else.',
    resolve: (c) => down(c.p('0'), dist(c.p('0'), c.p('1')) / 2),
  },
  {
    id: '6',
    part: 'frame',
    book: '6 half of 0-5',
    reading:
      'The **6 line**, an eighth of the chest below the top line — so **6 is above 5**, which the plate draws. Glossed *"1/8 scale"*. It carries 11, and it is where the centre back seam starts.',
    resolve: (c) => down(c.p('0'), dist(c.p('0'), c.p('5')) / 2),
  },

  // -- the centre back seam ----------------------------------------------------
  {
    id: '2X',
    part: 'back',
    book: '2X  ½" from 2',
    reading:
      'The centre back seam\'s waist point, ½in **toward the front** — the back\'s own suppression, as MTOC\'s 5 and First Course\'s 6 are. Forward because the seam is drawn away from the construction line below the chest, and the plate draws the dashed run that way.',
    resolve: (c) => right(c.p('2'), 0.5),
  },
  {
    id: '3X',
    part: 'back',
    book: '3X   ¼" inside from 3',
    reading:
      '¼in in on the **seat line**. *"Inside"* is toward the front, the same direction 2X goes. The denominator is a 4 and not a 6: read at ×2.2 beside the plain ⅙ four lines below it on the same page, the two glyphs are different hands — `docs/reading-tailoring-drafts.md` §6 method 13.',
    resolve: (c) => right(c.p('3'), 0.25),
  },
  {
    id: '4X',
    part: 'back',
    book: '4X   ¼" inside from 4',
    reading:
      'The same ¼in on the **hem line**, and the foot of the centre back seam. So the seam goes ½in in at the waist and comes back out to ¼in at the seat and the hem — it does not run straight on down, and the plate has **"NOT"** written in a circle along `axis 0` below the waist saying exactly that.',
    resolve: (c) => right(c.p('4'), 0.25),
  },
  {
    id: '1X',
    part: 'back',
    book: '23 from 1X   ½ chest + 2½". square down to find 24, 25, 26',
    reading:
      '**Not placed by any instruction** — it is used, at 23, and never defined. Read as where the centre back seam crosses the **chest line**: the run is *"connect 4X – 3X – 2X – 6"*, its top leg is 6 → 2X, and the plate labels 1X on that dashed line where it meets `axis 1`. So the front of the coat is measured from the seam rather than from the construction line, which is the same choice First Course makes at its 6. **Confirmed by the tailor**: *"correct, on this draft we have labeled the point where the back seam meets the 1 axis 1x"*.',
    resolve: (c) => onLineAtY(c.p('6'), c.p('2X'), c.p('1').y),
  },

  // -- the back's neck and shoulder --------------------------------------------
  {
    id: '7',
    part: 'back',
    book: '0-7   ⅙ scale + ¼"',
    reading:
      'The back neck width, squared out from 0 along the top line — 3¼in at a 36in chest. A construction point: the neck is shaped to 8 and 7 only carries its height. The same ⅙-scale-plus-a-quarter both Tailor and Cutter books use, on a scale that means something different here.',
    resolve: (c) => right(c.p('0'), c.d.scale / 6 + 0.25),
  },
  {
    id: '8',
    part: 'back',
    book: '7-8   square up ¾"',
    reading:
      'The **back neck point**, ¾in above the top line — the only point in the draft above it. Both runs at the top of the back start here: the neck is shaped 8 → 0 and the shoulder seam runs 8 → 13.',
    resolve: (c) => up(c.p('7'), 0.75),
  },
  {
    id: '9',
    part: 'back',
    book: '1-9   cross back + ¼"',
    reading:
      'The **across-back point**, on the chest line. The cross-back is the table\'s half measure — ⅛ chest + 3½in, so 8in at a 36in chest — and the ¼in is one seam. This system measures the across-back on the **chest line** and squares up from it, where First Course measures it on its own 5 line. 9 does a great deal of work: 10, 11, 14 and 16 are all found from it, 20 is stepped off it, and the sidebody\'s back edge runs to it.',
    resolve: (c) => right(c.p('1'), c.d.xBack + 0.25),
  },
  {
    id: '10',
    part: 'back',
    book: 'square across, find 10 & 11',
    reading:
      'Squared **up** from 9 — the notes say "across" for what the plate draws as a vertical, which is the usual slip when a draft is worked with a square. 10 is where that vertical crosses the **5 line**. It is a waypoint on the back scye and nothing else: *"connect 13 – 10 – S"*.',
    resolve: (c) => at(c.p('9').x, c.p('5').y),
  },
  {
    id: '11',
    part: 'back',
    book: 'square across, find 10 & 11',
    reading:
      'The same vertical crossing the **6 line**. 11 carries the back shoulder\'s height up to 12 — and it is also the far end of the forepart\'s shoulder guide, *"connect 28 to 11"*, which is the one place the two pieces\' constructions touch above the chest.',
    resolve: (c) => at(c.p('9').x, c.p('6').y),
  },
  {
    id: '12',
    part: 'back',
    book: '11-12   ¾" up',
    reading:
      '¾in up the same vertical. A construction point: the shoulder seam ends at 13, not here.',
    resolve: (c) => up(c.p('11'), 0.75),
  },
  {
    id: '13',
    part: 'back',
    book: '12-13   ¾" up. connect 13-8',
    reading:
      'The **back shoulder point**. ¾in **squared across** from 12 — and both written sources say *"up"*. The plate draws a short horizontal from 12 out to 13 with the two at the same height, and the diagram wins on a direction (`docs/sources/lab/README.md`, precedence rule 2). Two further arguments, and then the tailor\'s ruling: 12 would not be a point at all if both steps went up, the two being one 1½in step up one line; and read across it gives a back shoulder of 6.17in at a 36in chest against 5.22 read up, where MTOC\'s own measures 6.05 and First Course\'s 6.04 on the same body. **Settled by the tailor; recorded because the writing says otherwise.**',
    resolve: (c) => right(c.p('12'), 0.75),
  },

  // -- the back's scye and side seam --------------------------------------------
  {
    id: '14',
    part: 'back',
    book: '9-14   2½" up.',
    reading:
      '2½in up the across-back vertical from 9, and the **sidebody\'s top corner** — per the tailor: *"a step (seam) left from S is the top corner of the sidebody, which connects to 9."* S is the seam line and 14 is a quarter inch behind it, so 14 is where this piece\'s allowance laps past the seam, exactly as 15 is on the back. The sidebody\'s back edge runs from here down through 9 to 31 and on to 32.',
    resolve: (c) => up(c.p('9'), 2.5),
  },
  {
    id: '15',
    part: 'back',
    book: '14-15   ½" square across. split in half: S',
    reading:
      'Squared **out**, toward the front. The top of the back\'s **side seam**: *"connect 15 – 17 – 18X (long shaper)"*, and the back\'s cut edge where the sidebody\'s is at 14 — a quarter inch either side of the seam line at S. An earlier version of this step is struck out on the page — *"9–15 ¾" square across"* — and the correction is what stands, which is one reason to read the handwriting and not only the typed-up sheet.',
    resolve: (c) => right(c.p('14'), 0.5),
  },
  {
    id: 'S',
    part: 'back',
    book: '14-15   ½" square across. split in half: S',
    reading:
      'The midpoint of 14 → 15, and **the seam line at the top of the back-to-sidebody seam** — which is what the halving is for. The back scye ends here (*"connect 13 – 10 – S"*) and the **underarm curve leaves here** for 39, so the armhole runs 13 → 10 → S → 39 with S a point on it rather than an end. Each piece\'s quarter inch laps past S toward the other: the back\'s forward to 15, the sidebody\'s back to 14. Per the tailor: *"S-39 is the underarm curve. A step (seam) left from S is the top corner of the sidebody, which connects to 9"*, and earlier, shown the ¼in flat: *"there is some overlap of the seams happening here that might be slightly different than other English systems."* Read that way the two edges sewn to each other come out 22.62in and 22.60in, where reading the sidebody\'s as ending at 9 left them two and a half inches apart.',
    resolve: (c) => halfway(c.p('14'), c.p('15')),
  },
  {
    id: '16',
    part: 'back',
    book: '9-16   ¾"; square down. find 17, 18, 19',
    reading:
      '¾in **back** along the chest line from 9, and the head of the line that is squared down to find the back\'s three lower stations. The note gives the figure and not the direction; the plate gives the direction and the diagram wins on one (`docs/sources/lab/README.md`, precedence rule 2). It draws the across-back vertical **stopping** at the chest line at 9 and a **second** vertical squared down from a tick on the chest line behind it, with 16 written under that tick. Read *down* instead, 16 would sit on 9\'s own vertical and the step would place nothing — the same argument that settled 12 → 13. **The plate\'s own gap measures about ½in rather than ¾** — 9 falls halfway between 17 and 31 on it, where ¾ puts it three quarters of the way — but the plate is not evidence for a distance, so the written figure stands. **On the tailor\'s list.**',
    resolve: (c) => left(c.p('9'), 0.75),
  },
  {
    id: '17',
    part: 'back',
    book: '9-16   ¾"; square down. find 17, 18, 19',
    reading:
      'The vertical through 16 crossing the **waist line** — the back\'s waist point, and the second station on its side seam. It stands ¾in **behind** the across-back point, so the back comes in 1¼in between 15 and the waist. 31 is measured from here.',
    resolve: (c) => at(c.p('16').x, c.p('2').y),
  },
  {
    id: '18',
    part: 'back',
    book: '9-16   ¾"; square down. find 17, 18, 19',
    reading:
      'The same vertical at the **seat line**. It is used twice and by two different pieces: 18X is ½in from it on the back, and the *sidebody\'s* back edge is drawn *"through 31 → 18"*.',
    resolve: (c) => at(c.p('16').x, c.p('3').y),
  },
  {
    id: '19',
    part: 'back',
    book: '9-16   ¾"; square down. find 17, 18, 19',
    reading:
      'The same vertical at the **hem line**. Nothing else in the notes uses it — the back\'s side seam reaches the hem by continuing 17 → 18X straight on, not by coming down to 19 — so it is carried as the station the instruction names and not as a corner of anything.',
    resolve: (c) => at(c.p('16').x, c.p('4').y),
  },
  {
    id: '18X',
    part: 'back',
    book: '18X   ½"',
    reading:
      '½in **out** from 18, toward the front, which is how the plate draws it. So the back\'s side seam goes in at the waist (17) and springs back out over the seat (18X) — half an inch of suppression at the waist and none at the seat, which is the shape of every back in these books.',
    resolve: (c) => right(c.p('18'), 0.5),
  },
  {
    id: 'BB',
    part: 'back',
    book: 'connect 15 - 17 - 18X (long shaper) - to 4th',
    reading:
      '**This repo\'s id, not the source\'s:** the foot of the back\'s side seam, where *"to 4th"* — on to the 4 line — arrives. The run is continued straight on from 17 through 18X, which is the only reading *"to 4th"* admits once 19 has been left off the shaper.',
    resolve: (c) => onLineAtY(c.p('17'), c.p('18X'), c.p('4').y),
  },

  // -- the forepart's frame -----------------------------------------------------
  {
    id: '20',
    part: 'forepart',
    book: '20 from 9   ¼ scale + 1"',
    reading:
      'Stepped forward along the **chest line** from 9 — 5½in at a 36in chest. The forepart\'s own origin: 21, 22 and 39 are all found from it, and 40 is squared down from it. The equivalent of MTOC\'s "front of scye" division, though this system does not name it.',
    resolve: (c) => right(c.p('9'), c.d.scale / 4 + 1),
  },
  {
    id: '21',
    part: 'forepart',
    book: '21 square up 1"',
    reading:
      '1in above 20 — the instruction gives no "from", and 20 is the point it follows on the sheet and the point the plate puts it above. The **front of scye pitch**: the forepart\'s armhole is drawn down through it to 39.',
    resolve: (c) => up(c.p('20'), 1),
  },
  {
    id: '22',
    part: 'forepart',
    book: '22 from 20   ⅙ scale + ½"',
    reading:
      'Further forward along the chest line — 3½in at a 36in chest. A construction point that carries a vertical: 28 is squared up from it to the top line, and A is dropped from it. So the whole of the forepart above the chest hangs off this one division.',
    resolve: (c) => right(c.p('20'), c.d.scale / 6 + 0.5),
  },
  {
    id: '23',
    part: 'forepart',
    book: '23 from 1X   ½ chest + 2½". square down to find 24, 25, 26',
    reading:
      'The **centre line** at the chest — 20½in at a 36in chest, measured from the centre back *seam* and not from the construction line. That is the coat\'s finished half-chest before turnings, and it is ¼in less than MTOC\'s and First Course\'s own ½ chest + 2¾in on the same body.',
    resolve: (c) => right(c.p('1X'), c.m.chest / 2 + 2.5),
  },
  {
    id: '24',
    part: 'forepart',
    book: 'square down to find 24, 25, 26',
    reading: 'The centre line at the **waist**. The middle of the three buttons sits here, and the wrap is measured from it.',
    resolve: (c) => at(c.p('23').x, c.p('2').y),
  },
  {
    id: '25',
    part: 'forepart',
    book: 'square down to find 24, 25, 26',
    reading: 'The centre line at the **seat**. Named by the instruction and used by nothing else.',
    resolve: (c) => at(c.p('23').x, c.p('3').y),
  },
  {
    id: '26',
    part: 'forepart',
    book: 'square down to find 24, 25, 26',
    reading: 'The centre line at the **hem line**. 27 hangs off it.',
    resolve: (c) => at(c.p('23').x, c.p('4').y),
  },
  {
    id: '27',
    part: 'forepart',
    book: '27 from 26   ¾".',
    reading:
      '¾in **below** 26, which is how the plate draws it. The front end of the coat\'s bottom: *"connect 32 → 27"*, so the hem is not level but drops three quarters of an inch from the sidebody\'s corner to the centre line. Everything below the seat is squared off that slope — the pocket line included.',
    resolve: (c) => down(c.p('26'), 0.75),
  },
  {
    id: '28',
    part: 'forepart',
    book: '28 squared up from 22 on 0 axis',
    reading:
      'Squared up from 22 to the level of the **0 line** — "on 0 axis" naming the horizontal through 0 here, where the notes elsewhere use "axis" for the four numbered horizontals. The forepart\'s **neck point**: the shoulder seam runs from here to 29, the collar stand is measured from here to P, the gorge drops from here past 36, and 33 is stepped forward from it.',
    resolve: (c) => at(c.p('22').x, c.p('0').y),
  },
  {
    id: '29',
    part: 'forepart',
    book: 'connect 28 to 11. measure 8-13, take ¼" off = 29',
    reading:
      'A **length mark on the guide** 28 → 11, at the back shoulder\'s own length less ¼in — **not the shoulder point**, which is 30. The quarter inch is got back by stretching the forepart\'s shoulder onto the back\'s, which is the trade\'s way and what MTOC and First Course both do with the same figure. Nothing is cut here: 29 exists to carry the scye\'s guide to 21 and to have the ⅜in stepped down it.',
    resolve: (c) => along(c.p('28'), c.p('11'), dist(c.p('8'), c.p('13')) - 0.25),
  },
  {
    id: '30',
    part: 'forepart',
    book: 'connect 29-21.  30 from 29 ⅜". draw scye (roughly)',
    reading:
      '⅜in down the chord 29 → 21, and the forepart\'s **shoulder point** — per the tailor: *"the front shoulder seam is 30-28."* So the ⅜in is the shoulder-point drop, the same figure MTOC and First Course take *square off* their own shoulder guide; this house takes it *along* the scye\'s chord instead. Two edges meet here, the shoulder seam from 28 and the front scye down to 21, and the collar stand is that seam produced: *"continue line 30 → 28 to add collar stand."* Reading 30 as a point on a guide rather than as the corner was `docs/mistakes.md` §3 from the other side.',
    resolve: (c) => along(c.p('29'), c.p('21'), 0.375),
  },
  {
    id: '31',
    part: 'forepart',
    book: '31 from 17 = 1". draw line through 31 → 18. 32 is at axis 4',
    reading:
      '1in **forward** of 17 on the waist line — the **sidebody\'s** waist point. The inch between them is the side seam\'s whole suppression at the waist: the back comes in to 17 and the sidebody starts at 31, and sewing the two together takes the inch out.',
    resolve: (c) => right(c.p('17'), 1),
  },
  {
    id: '32',
    part: 'forepart',
    book: 'draw line through 31 → 18. 32 is at axis 4',
    reading:
      'The line 31 → 18 continued to the **hem line** — the sidebody\'s back corner at the bottom, and the back end of the hem: *"connect 32 → 27"*. So the sidebody\'s back edge is one straight run from 31 through 18 to here, and only the stretch above the waist (31 → 9) turns.',
    resolve: (c) => onLineAtY(c.p('31'), c.p('18'), c.p('4').y),
  },
  {
    id: '33',
    part: 'forepart',
    book: '28 → 33   ⅙ scale. connect 23-33',
    reading:
      'Stepped **forward** along the top line from 28 — 3in at a 36in chest. The head of the front edge\'s own construction line: *"connect 23 – 33"* runs from here down to the centre line at the chest, so the front edge leans back about half an inch over the nine inches above the chest. 37 is stepped down it.',
    resolve: (c) => right(c.p('28'), c.d.scale / 6),
  },

  // -- buttons, wrap, gorge and lapel --------------------------------------------
  {
    id: '34',
    part: 'front',
    book: 'BUTTON 3:  8"  24 → 34 : (4")   24 → 35 = (4")',
    reading:
      'The **top button**, 4in above 24 on the centre line. The 8in before the two circled fours is struck out and is read as the whole spread — three buttons over 8in, the middle one at 24 on the waist, so a 4in pitch. Settled by the tailor. Wide, and meant.',
    resolve: (c) => up(c.p('24'), BUTTON_FROM_WAIST),
  },
  {
    id: '35',
    part: 'front',
    book: 'BUTTON 3:  8"  24 → 34 : (4")   24 → 35 = (4")',
    reading: 'The **bottom button**, 4in below 24 on the centre line.',
    resolve: (c) => down(c.p('24'), BUTTON_FROM_WAIST),
  },
  {
    id: '24X',
    part: 'front',
    book: '24 → 24X : 1¼" wrap',
    reading:
      'The **wrap** — how far the front laps past the centre line — 1¼in at the waist. Single-breasted, so the wrap is the same all the way down and the front edge is the vertical through here.',
    resolve: (c) => right(c.p('24'), WRAP),
  },
  {
    id: '34X',
    part: 'front',
    book: 'connect P → 34X',
    reading:
      '**Not placed by any instruction**, and the break line needs it. Read as 34 — the top button — carried out to the wrap line, which is what an X means everywhere else on this page and where the plate labels it. So the lapel breaks at the height of the top button, at the front edge. 35X is the same for the bottom button and nothing uses it. **Confirmed by the tailor**: *"correctly guessed"*.',
    resolve: (c) => at(c.p('24X').x, c.p('34').y),
  },
  {
    id: '35X',
    part: 'front',
    book: '(labelled on the plate; no instruction)',
    reading:
      'The bottom button carried out to the wrap line, by the same reading as 34X. Drawn because the plate labels it; used by nothing.',
    resolve: (c) => at(c.p('24X').x, c.p('35').y),
  },
  {
    id: 'P',
    part: 'front',
    book: 'connect 36 → 37. continue line 30 → 28 to add collar stand:  28 → P 1¼"',
    reading:
      'The **collar stand**: the line **30 → 28** continued 1¼in past 28, exactly as the note names it. 30 is the ⅜in mark on the scye\'s guide, so the line it makes with 28 lies 3½° off the shoulder guide 29 → 28 and P lands 0.08in from where the shoulder line continued would put it — which is why the phrase can be read literally instead of being explained away. The plate draws two lines converging on 28 from the scye, one from 29 and one from 30, and the short run leaving 28 upward and forward carries on from the lower of the two. The break line is *"connect P → 34X"*: from the stand\'s end down to the top button.',
    resolve: (c) => along(c.p('30'), c.p('28'), dist(c.p('30'), c.p('28')) + COLLAR_STAND),
  },
  {
    id: '36',
    part: 'front',
    book: '28 → 36   1/12 scale + ¼"',
    reading:
      '1¾in **below** 28, straight down the 22 → 28 vertical. The **gorge**\'s inner end: *"connect 36 → 37"*. Above it the notes draw no edge at all, and the tailor\'s instruction is *"also draw in the usual front neck curve"* — so 36 is a point ON the edge rather than a corner in it: the gorge is ruled up to here, and the neck scoops back from here to 28 leaving 36 in the gorge line\'s own direction. See `loungeJacketSeams.ts#gorge`.',
    resolve: (c) => down(c.p('28'), c.d.scale / 12 + 0.25),
  },
  {
    id: '37',
    part: 'front',
    book: '33 → 37   ⅙ scale − ½"',
    reading:
      '2½in from 33 **down the front edge\'s own line, 33 → 23** — so the gorge ends on the front edge, which is what a gorge does. Straight down from 33 instead would put it 0.13in away, so nothing much hangs on the choice; the construction does.',
    resolve: (c) => along(c.p('33'), c.p('23'), c.d.scale / 6 - 0.5),
  },
  {
    id: 'G',
    part: 'front',
    book: '38: where 36 → 37 is 3¼" from P → 34X',
    reading:
      '**This repo\'s id:** where the break line P → 34X crosses the gorge line 36 → 37. The notes use it without naming it — 38 is set off 3¼in along the gorge *from here* — and it is also **where the front neck meets the gorge**, per the tailor: *"the front neck curve does not connect to point 36. It connects to the intersection of P-34X of the 36-38 line."* So the forepart\'s top edge is the neck curve 28 → G and then the ruled gorge G → 38, and **36 is not on the edge at all**: it is what fixes the gorge line\'s direction, and the vertical it stands on is what the neck leaves 28 along.',
    resolve: (c) => {
      const dir = { x: c.p('37').x - c.p('36').x, y: c.p('37').y - c.p('36').y };
      return rayMeetsLine(c.p('36'), dir, c.p('P'), c.p('34X'));
    },
  },
  {
    id: '38',
    part: 'front',
    book: '38: where 36 → 37 is 3¼" from P → 34X.   lapel width: 3¼"',
    reading:
      'The **lapel point**. The gorge line 36 → 37 is continued past 37, and 38 is 3¼in along it from G, where the break line P → 34X crosses it — the lapel\'s width, measured square to nothing and simply along the gorge, which is how the note reads and how the plate\'s own pencilled 3¼ is drawn.',
    resolve: (c) => along(c.p('G'), c.p('37'), LAPEL_WIDTH),
  },
  {
    id: 'NP',
    part: 'front',
    book: '(not drawn — the notes give no notch)',
    reading:
      "**This repo's id and the tailor's rule, not the source's.** These notes draw the gorge straight out to the lapel point and stop, so where the collar's seam ends is nowhere on the page. 1⅝in back along the gorge from 38, which is his figure for a single-breasted coat. See `LAB_LOUNGE_LAPEL_FIGURES`.",
    resolve: (c) => along(c.p('38'), c.p('36'), figureIn(LAB_LOUNGE_LAPEL_FIGURES, 'notchBackFromPoint', c.t)),
  },
  {
    id: 'LB',
    part: 'front',
    book: 'connect P → 34X',
    reading:
      "**This repo's id:** the belly of the lapel's own edge, from 34X up to 38 — the fullest point of the round, placed by `lapel.ts`'s shared rule so that this lapel's edge is drawn the same way every other one here is. The round is a style figure and the notes say nothing about it.",
    resolve: (c) => lapelEdgeBelly(c.p('38'), c.p('34X'), c.p('22'), figureIn(LAB_LOUNGE_LAPEL_FIGURES, 'lapelEdgeRound', c.t), c.t),
  },
  {
    id: 'RH',
    part: 'front',
    book: 'connect 32 → 27',
    reading:
      "**This repo's id:** the forepart's front bottom corner, where the hem line continued past 27 meets the wrap. The notes stop the hem at 27, on the centre line, and a single-breasted front laps 1¼in past it — so the corner is off the end of the drawn line. **Off the finished edge**: the front round (`RS` → `RD`) cuts it away. A construction corner, kept because the round is placed against the two lines that meet here.",
    resolve: (c) => hemAt(pointsSoFar(c), c.p('24X').x),
  },
  {
    id: 'RD',
    part: 'front',
    book: '(the front edge is not shaped below the buttons)',
    reading:
      "**This repo's id, and the tailor's choice of shape, not the source's:** where the front round meets the hem. The notes draw the front square; the tailor asked for *\"a normal front edge\"* and *\"can try to just place the front edge shaper we have\"*. The shaper is laid with its straight part on the wrap line and its end on the hem line — a slide, no turning — so this is where the vertical 4.966in behind the wrap line (the ruler's own reach) crosses the hem line. Not a figure: the ruler's geometry and the two lines place it. See `frontEdgeRuler.ts`.",
    resolve: (c) => hemAt(pointsSoFar(c), c.p('24X').x + FRONT_EDGE_REACH.x),
  },
  {
    id: 'RS',
    part: 'front',
    book: '(the front edge is not shaped below the buttons)',
    reading:
      "**This repo's id:** the top of the front-edge shaper, on the wrap line, 9.813in above `RD` — the ruler's own drop. Above it the front edge is the straight wrap line up to 34X; below it the ruler's curve is the edge, straight for its first 6in and then the round. Falls out of the shaper against the wrap and hem lines, as `RD` does.",
    resolve: (c) => at(c.p('24X').x, c.p('RD').y - FRONT_EDGE_REACH.y),
  },

  // -- the pocket and the front dart ----------------------------------------------
  {
    id: 'A',
    part: 'forepart',
    book: '22 → A   ⅙ scale − ½"',
    reading:
      '2½in **below** 22, straight down. The **top of the front dart** — the plate draws the dart\'s point here and "NETT" written down its length. Below is the trade\'s direction and the plate\'s; the note gives none.',
    resolve: (c) => down(c.p('22'), c.d.scale / 6 - 0.5),
  },
  {
    id: 'B',
    part: 'forepart',
    book: 'B is on axis 2.',
    reading:
      'A brought straight down to the **waist line** — the dart at its waist station, where it is ¼in either side. The line 22 → A → B → C is the dart\'s own axis and it is drawn plumb; the plate leans it very slightly forward and nothing states a lean.',
    resolve: (c) => at(c.p('A').x, c.p('2').y),
  },
  {
    id: 'C',
    part: 'forepart',
    book: 'C is 3" down from B',
    reading:
      'The **foot of the dart**, 3in below the waist, and the point the pocket line is drawn through. Both of the things that follow hang off it: the pocket, and the ½in the forepart is reduced by at 45.',
    resolve: (c) => down(c.p('B'), B_TO_C),
  },
  {
    id: 'BX',
    part: 'forepart',
    book: 'front dart: ½" from waist : ¼" each side of B',
    reading:
      'The dart\'s **back** side at the waist. The ½in at the head of the line is the whole dart and the ¼in is what comes off each side of it — the tailor\'s own reading of his page. Named 41B\'s neighbour in the waist check, which sums *"41B → BX + BZ → 24X"*.',
    resolve: (c) => left(c.p('B'), FRONT_DART_HALF),
  },
  {
    id: 'BZ',
    part: 'forepart',
    book: 'front dart: ½" from waist : ¼" each side of B',
    reading: 'The dart\'s **front** side at the waist.',
    resolve: (c) => right(c.p('B'), FRONT_DART_HALF),
  },
  {
    id: 'CX',
    part: 'forepart',
    book: '¼" each side of C on pocket line',
    reading:
      'The dart\'s **back** side where it dies into the pocket mouth — ¼in back along the **pocket line**, not square to the dart\'s axis, because the mouth is what it opens into. So the dart is parallel-sided between the waist and the pocket rather than tapering, which is unusual and is what the page says.',
    resolve: (c) => along(c.p('C'), pocketLineAt(pointsSoFar(c), c.p('C').x - 1), FRONT_DART_HALF),
  },
  {
    id: 'CZ',
    part: 'forepart',
    book: '¼" each side of C on pocket line',
    reading: 'The dart\'s **front** side on the pocket mouth.',
    resolve: (c) => along(c.p('C'), pocketLineAt(pointsSoFar(c), c.p('C').x + 1), FRONT_DART_HALF),
  },

  // -- the under-arm cut, sidebody against forepart ---------------------------------
  {
    id: '39',
    part: 'sidebody',
    book: '20 → 39   1/12 scale',
    reading:
      '1½in **behind** 20 on the chest line, which is where the plate labels it. The **top of the under-arm cut**, and the one point both new edges start from: *"connect 43 – 39"* and *"connect 42 – 39"*. So the sidebody and the forepart meet at a point here and open like a lens below it, rather than parting at a corner.',
    resolve: (c) => left(c.p('20'), c.d.scale / 12),
  },
  {
    id: '40',
    part: 'sidebody',
    book: '40: square down on axis line 1 from 20 to hem',
    reading:
      'Squared down from 20 — which is on `axis 1` — to the **hem line**. The foot of the cut\'s guide, and where the sidebody\'s bottom front corner is run to: *"curve bottom of sidebody of 43 – 44 line to near 40, give it a good run."* Drawn to 40 itself; *"near"* is not a figure.',
    resolve: (c) => hemAt(pointsSoFar(c), c.p('20').x),
  },
  {
    id: '41',
    part: 'sidebody',
    book: 'draw line 39 → 40 from pocket line to 39.  41 is where this line crosses axis 2',
    reading:
      'The guide 39 → 40 crossing the **waist line**. A construction point: nothing is cut here, and 41X is stepped up from it.',
    resolve: (c) => onLineAtY(c.p('39'), c.p('40'), c.p('2').y),
  },
  {
    id: '41X',
    part: 'sidebody',
    book: '41 → 41X : 2".',
    reading:
      '2in **up** the 39 → 40 line from 41, which is the direction the plate puts it. Where the under-arm cut is at its widest — 42 and 43 are ¼in either side of it.',
    resolve: (c) => along(c.p('41'), c.p('39'), UNDER_ARM_ABOVE_WAIST),
  },
  {
    id: '43',
    part: 'sidebody',
    book: 'mark ¼ on either side : 43 & 42',
    reading:
      'The **back** side of the cut, ¼in square off the 39 → 40 line — so it belongs to the **sidebody**, whose front edge runs 39 → 43 and on through 44. The plate puts 43 to the left of 41X and 42 to the right, which is what says which is which.',
    resolve: (c) => squareOff(c.p('41X'), c.p('39'), c.p('40'), -UNDER_ARM_HALF),
  },
  {
    id: '42',
    part: 'sidebody',
    book: 'mark ¼ on either side : 43 & 42',
    reading:
      'The **front** side of the cut, ¼in the other way — the **forepart**\'s back edge, which runs 39 → 42 → 44.',
    resolve: (c) => squareOff(c.p('41X'), c.p('39'), c.p('40'), UNDER_ARM_HALF),
  },
  {
    id: '44',
    part: 'sidebody',
    book: '44 : where it crosses pocket.',
    reading:
      'The 39 → 40 line crossing the **pocket line** — where the lens closes again. Both edges come back to it: *"connect 42 – 44"* on the forepart, and the sidebody\'s own *"draw line through 43 – 44"*. So the under-arm cut is a fish 2½in long, ½in at its widest, between the chest and the pocket.',
    resolve: (c) => {
      const p = pointsSoFar(c);
      const a = c.p('39');
      const b = c.p('40');
      const dir = { x: b.x - a.x, y: b.y - a.y };
      const on = pocketLineAt(p, a.x);
      const to = pocketLineAt(p, a.x + 1);
      return rayMeetsLine(a, dir, on, to);
    },
  },
  {
    id: 'US',
    part: 'sidebody',
    book: 'draw line through 43 - 44, stop at axis 3',
    reading:
      "**This repo's id:** where the sidebody's front edge, run on straight from 43 through 44, is stopped at the **seat line**. Below it the edge is curved away to 40 — *\"give it a good run\"* — so this is where the ruler ends and the shaper begins.",
    resolve: (c) => onLineAtY(c.p('43'), c.p('44'), c.p('3').y),
  },
  {
    id: '45',
    part: 'forepart',
    book: '45 from 44, reduce by amount of C on pocket line. square down (parallel on Y axis) -- forepart sideseam',
    reading:
      '½in **forward** of 44 along the pocket line — the whole of the dart at C, per the tailor\'s reading of that line. *"Reduce"* is read as narrowing the forepart, so the step goes toward the front, and the plate agrees on the direction: it labels 45 in front of 44 and drops the plumb from there. From here the forepart\'s side seam is plumb to the hem. **The direction is nowhere written; it is the plate that settles it, so it stays on the tailor\'s list.**',
    resolve: (c) => along(c.p('44'), pocketLineAt(pointsSoFar(c), c.p('44').x + 1), FOREPART_REDUCE_AT_POCKET),
  },
  {
    id: 'FB',
    part: 'forepart',
    book: 'square down (parallel on Y axis) -- forepart sideseam',
    reading:
      "**This repo's id:** the foot of the forepart's side seam, plumb below 45 on the hem line. It lands a quarter of an inch *behind* the sidebody's own corner at 40, so the two pieces overlap slightly on the paper below the pocket — which is what a draft laid out on shared construction lines does, and First Course's lounge does the same at its waist.",
    resolve: (c) => hemAt(pointsSoFar(c), c.p('45').x),
  },
  {
    id: '41A',
    part: 'check',
    book: '2X → 17 + 31 → underarm dart at axis 2 (41A) + 41B → BX + BZ → 24X',
    reading:
      "**A point the check names and the draft never places.** Read as the **sidebody's** front edge where it crosses the waist line — on the 43 → 44 line — which is what *\"underarm dart at axis 2\"* describes. The tape is run from 31 to here.",
    resolve: (c) => onLineAtY(c.p('43'), c.p('44'), c.p('2').y),
  },
  {
    id: '41B',
    part: 'check',
    book: '2X → 17 + 31 → underarm dart at axis 2 (41A) + 41B → BX + BZ → 24X',
    reading:
      "The **forepart's** back edge at the waist line — on the 42 → 44 line — and the far side of the same gap. 41A → 41B is the under-arm cut's own suppression at the waist, which comes out at about ³⁄₁₀in. Both names are the check's alone; neither appears in the draft.",
    resolve: (c) => onLineAtY(c.p('42'), c.p('44'), c.p('2').y),
  },

  // -- the pocket mouth ------------------------------------------------------------
  {
    id: 'PF',
    part: 'forepart',
    book: '(the mouth is not placed or given a length)',
    reading:
      "**This repo's id and the tailor's rule, not the source's:** the **front** end of the pocket mouth, ½in in front of C along the pocket line. *\"If it's not specified otherwise, the hip pocket sits ¼in in front of the dart (eg in this case ½ from C)\"* — the dart is ¼in either side of C, so a quarter clear of its front leg is a half from its centre, which is the same clearance `test/draft/pockets.test.ts` holds every English coat here to. See `POCKET_MOUTH`.",
    resolve: (c) =>
      along(c.p('C'), pocketLineAt(pointsSoFar(c), c.p('C').x + 1), POCKET_AHEAD_OF_DART),
  },
  {
    id: 'PB',
    part: 'forepart',
    book: '(the mouth is not placed or given a length)',
    reading:
      "The back end, `POCKET_MOUTH` back along the pocket line from PF — 6½in, the tailor's standard, because these notes give none. **It lands behind the forepart's own side seam**, which is a finding about this coat rather than about the rule: LAB finishes at the chest plus 3in where both Tailor and Cutter lounges finish at plus 4½, and it gives a sidebody's width away besides, so its forepart is the narrowest of the three. **Confirmed by the tailor**, placement and all: *\"there’s no problem with crossing the seam. instead, think about where it will fall on the body when the jacket is sewn together. the hip pocket should sit mostly below the sleeve\"*, and of this one, *\"current placement is fine!\"*.",
    resolve: (c) =>
      along(c.p('PF'), pocketLineAt(pointsSoFar(c), c.p('PF').x - 1), POCKET_MOUTH),
  },
];

// -- helpers the table uses -------------------------------------------------------

/**
 * `d` square off the line `a` → `b`, at `from`. Positive is toward the front, which on a
 * line running down the draft is the left-hand normal — named by the sign here because
 * both callers are one line apart and the plate says which of 42 and 43 is which.
 */
function squareOff(from: Point, a: Point, b: Point, d: number): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  return { x: from.x + (-dy / len) * d, y: from.y + (dx / len) * d };
}

/**
 * The resolved points so far, as the record the `hemAt` / `pocketLineAt` helpers want.
 *
 * Those two are written against `LabJacketPoints` because the seams and the pieces use
 * them as well, and a `PointDef`'s `resolve` only has `c.p`. This is the adapter, and it
 * is a proxy rather than a copy so that a point that has not been resolved yet still
 * throws `resolvePoints`'s own "used before it was defined" rather than reading
 * `undefined`.
 */
function pointsSoFar(c: { p: (id: LabJacketPointId) => Point }): LabJacketPoints {
  return new Proxy({} as LabJacketPoints, { get: (_t, id) => c.p(id as LabJacketPointId) });
}

// -- the draft ---------------------------------------------------------------------

export interface DraftedLabJacket {
  readonly points: LabJacketPoints;
}

export function draftLabJacket(
  m: LabJacketMeasures = LAB_JACKET_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedLabJacket {
  return {
    points: resolvePoints(LAB_JACKET_POINTS, m, labJacketDerived(m), 'draftLabJacket', t),
  };
}
