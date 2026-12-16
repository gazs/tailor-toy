/**
 * The West End S.B. Lounge Jacket — MTOC Vol. I, Diagram 71, pp. 267–268 — as a
 * reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * One record per point: `book:` verbatim as printed, `reading:` in plain English,
 * `resolve:` in code. Correct a `reading` and its `resolve` together, never one alone.
 * `npm run draft:table -- mtoc-west-end-sb-lounge` prints them beside the coordinates
 * they produce, which is the form to check against the engraving.
 *
 * ---------------------------------------------------------------------------
 * IT IS MTOC'S LOUNGE AGAIN, AND THE POINTS PROVE IT
 * ---------------------------------------------------------------------------
 * The tailor, on the first write-up of this page, which had it down as a construction of
 * its own: *"the west end lounge is just another variation of the same, it will fit the
 * same body, and it has the same points. some details are just exaggerated differently."*
 *
 * That is right, and it is checkable. Drafted on the same 36in chest beside Diagram 15,
 * every point corresponds by role and almost every one by position:
 *
 * | role | D15 | D71 | Δx | Δy |
 * | --- | --- | --- | --- | --- |
 * | back neck width | 7 | 6 | 0.00 | 0.00 |
 * | back neck point | 8 | 7 | 0.00 | 0.00 |
 * | shoulder slope point | 15 | 11 | −0.13 | −0.13 |
 * | forepart shoulder point | 26 | 20 | −0.03 | +0.16 |
 * | across-back width | 12 | 8 | −0.13 | — |
 * | the underarm station on 8's vertical | 17 | 13 | −0.13 | +0.25 |
 * | front neck point | 24 | NP | −0.08 | −0.50 |
 * | centre line | 22 | 18 | +0.42 | −0.50 |
 *
 * `test/draft/westEndLounge.test.ts` pins that table, so an edit here that pulls the two
 * coats apart is caught.
 *
 * **What differs is figures**, and every one of them in the same direction — a fuller,
 * softer coat:
 *
 * - the scye is ½in deeper (½ scale **plus ½in**, where Diagram 15 takes ½ working scale bare);
 * - the waist sits ¼in lower and the coat is ½in shorter;
 * - the back seam is suppressed **¾in** at the waist against Diagram 15's ½in;
 * - and the **drape**: the two pieces OVERLAP at the underarm. The back's scye ends at
 *   A, ¾in in front of 13, and its side seam starts a ¼in step beyond that — while the
 *   forepart's scye rounds to its own ¼in step at 13 (SE) and its side seam drops plumb
 *   from 13. So the top of the forepart's side seam stands a whole inch behind the top
 *   of the back's, which is the "nearly 1″" overlap the page names, cloth doubled over
 *   the blade — where Diagram 15's pieces only touch, its ¼in step being the seam
 *   allowance made visible. That inch is the one device here that Ch X has no
 *   counterpart for.
 *
 * The **measures are Diagram 15's** — `JacketMeasures`, so the lounges that take it lie on
 * one set of numbers and can be laid over each other. p. 267's *"fashion waist"* is the
 * natural waist under another name (the same tape, worn half an inch lower on this model)
 * and its *"half-back"* is the x-back.
 *
 * ---------------------------------------------------------------------------
 * THE SCALE
 * ---------------------------------------------------------------------------
 * *"Working scale is ½ Chest—18″."* Which is the **chest scale** — this page calls Ch IX's
 * chest scale "working", and takes every figure off it. So there is no third scale here,
 * and no new derived type: `d.chestScale` throughout, seven times.
 *
 * That does leave one trap, the same one `jacketMeasures.ts` sets out. At the 36in chest
 * this page works, Ch X's working scale (⅓ chest + 6in) is *also* 18in, so nothing printed
 * on p. 267 can tell them apart — and a reading that took the word "working" at face value
 * would agree with every figure here and be wrong at every other size.
 * `test/draft/westEndLounge.test.ts` pins the divergence at 44in.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here. The origin is the book's own **0** at
 * the top of the back construction line and the draft builds downward, so every y below
 * the top line is negative. x runs from the centre back toward the front.
 *
 * Heights, for orientation:
 *
 *     7  . . . . . the back neck point        y = +¾″, the one point above the top line
 *     0, 6, 19 . . the top line               y = 0
 *     5, 9, 11, 12, 20, 27 . . the 5 line     ¼ of 0→1
 *     4, 8 . . . . the 4 line                 ½ of 0→1
 *     13, A, SS, 21  . . . . . 2¼″ above the chest line
 *     1, 10, 16, 17, 18  . . . the chest line  ½ scale + ½″ below the top line
 *     2, 2x, 14, 22, B, FD, 24 . the waist    the fashion waist below the top line
 *     3, 15, 23, 25 . . . . . . the bottom    the full length below the top line
 *
 * (11 and 12 are ½″ and a little above the 5 line; 20 is ⅛″ below the guide that runs
 * to 9, so a little below it.)
 *
 * ---------------------------------------------------------------------------
 * THE PLATE
 * ---------------------------------------------------------------------------
 * Frame taken from the engraving's own construction lines — three verticals and four
 * horizontals — at **101.94 px/in across and 101.40 down**, worst station 0.070″. Against
 * it the drawing is **exact on the skeleton and loose on the small shaping figures**:
 * every frame span lands inside a tenth of an inch, and the small figures it disagrees
 * with the text over are drawn 0.28″–0.49″ large. So this page is read under CLAUDE.md's
 * ordinary rule and not under Ch X's exception: a drawn *frame* span is evidence, a drawn
 * *shaping* figure is not. `docs/sources/mtoc/west-end-sb-lounge/README.md` has both
 * tables and the tailor's list.
 *
 * But where the page gives a run NO figure — the gorge, the cut-away, the back seam below
 * the waist, the pocket — **the drawing is the only witness and it wins**, and the tailor
 * holds this draft to it: outvote the engraving on those four and the draft looks nothing
 * like the diagram. The plate also settles two things outright. One is a figure,
 * at 14 — see that point. The other is the whole **lapel**: the page never names a crease
 * line and the engraving draws one, dead straight, and it draws the top edge straight
 * too, so between them they put the crease's foot (FE), its head (CH), the gorge corner (LN)
 * and the belly of the front edge (LB). `westEndLoungePieces.ts#westEndLapel` and the
 * source README have it.
 */

import type { Point } from '../../geom/types';
import { along, at, dist, down, halfway, left, normalTo, onLineAtY, rayMeetsLine, right, up } from '../bookGeometry';
import { NOTCH_FROM_LAPEL_EDGE } from '../lapel';
import { resolvePoints } from '../engine';
import { figureIn, type SeamTuning } from '../figures';
import { lapelEdgeBelly } from '../lapel';
import { frontEdgeMeetsHem } from './westEndLoungeFromPlate';
import { deriveJacket, type JacketDerived, type JacketMeasures } from '../jacketMeasures';
import { WEST_END_FIGURES } from './westEndLoungeSeams';
import type { FlapFigures, PocketMouth } from '../pockets';
import type {
  DraftCtx as GenericDraftCtx,
  DraftPoints as GenericDraftPoints,
  PointDef as GenericPointDef,
} from '../engine';

export type WestEndPointId =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20'
  | '21' | '22' | '23' | '24' | '25' | '26' | '27'
  | '2x' | 'A' | 'B'
  // Additional points used by the draft: the back seam's two
  // crossings, the neck point, the top of the back's side seam, the scye's front station,
  // its base and a knot in the round between them, the forepart scye's own end at its
  // step, the front dart's head, where the front edge's round meets the hem, and the six
  // the lapel hangs off — the front edge's one station, the step, LN, NT, the crease's
  // head and the edge's own belly.
  | 'BS1' | 'BSB' | 'NP' | 'SS' | 'SF' | 'SR' | 'SB' | 'SE' | 'FD' | 'FE' | 'FH' | 'LS' | 'LN' | 'NT' | 'CH' | 'LB';

export type DraftCtx = GenericDraftCtx<WestEndPointId, JacketMeasures, JacketDerived>;
export type PointDef = GenericPointDef<WestEndPointId, JacketMeasures, JacketDerived>;
export type WestEndPoints = GenericDraftPoints<WestEndPointId>;

/**
 * The page's own worked example, p. 267 — as `JacketMeasures`, so that this coat, Diagram
 * 15's and First Course's all lie on one set of numbers and can be laid over each other.
 *
 * > MEASURES: 17″ *fashion waist;* 29″ *length;* 7¾″ *half-back;*
 * > 36″ *chest;* 32″ *waist;* 39″ *seat.*
 *
 * **Six printed, eight carried.** The page names them differently and takes two of them
 * bare where Diagram 15 adds to the tape, and that is the whole of the difference:
 *
 * | p. 267 | `JacketMeasures` | D15's own | |
 * | --- | --- | --- | --- |
 * | 17″ fashion waist | `naturalWaist` | 16½″ | same tape, worn ½in lower and taken bare at 2 |
 * | 29″ length | `fullLength` | 29″ | same figure; taken bare at 3 where D15 adds ½in |
 * | 7¾″ half-back | `xBack` | 7¾″ | the same measure under the other name |
 * | 36″ / 32″ / 39″ | `chest` / `waist` / `seat` | 36 / 32 / 38½ | the same body |
 * | — | `toElbow`, `toCuff` | 21″ / 32″ | the sleeve's, and unused by this draft as by D15 |
 *
 * **The seat is printed here and never read**, exactly as `toElbow` and `toCuff` are on
 * p. 95. Carried because the page prints it in this draft's own measure line.
 */
export const WEST_END_EXAMPLE_MEASURES: JacketMeasures = {
  naturalWaist: 17,
  fullLength: 29,
  xBack: 7.75,
  toElbow: 21,
  toCuff: 32,
  chest: 36,
  waist: 32,
  seat: 39,
};

// -- figures the page states -------------------------------------------------

/**
 * The **"step"**, ¼in: *"Join 7–12 for the shoulder-seam and 12–A for the back scye,
 * making ¼″ 'step,' as shown."*
 *
 * Diagram 15's own device at the top of a side seam — the seam allowance made visible:
 * the back's scye ends at A and the back's side seam is drawn from a ¼in step beyond it.
 * With the ¾in from 13 to A, the top of the back's side seam stands a whole inch in
 * front of 13 — and 13 is the top of the *forepart's* side seam, so the two pieces
 * OVERLAP by that inch on the paper: *"The top of the forepart side-seam will overlap
 * that of the back to the extent of nearly 1″, thus providing the back 'drape'
 * allowance."* ¾ + ¼ = 1; the plate draws 0.74 and 0.29.
 */
export const STEP = 0.25;

/**
 * *"The suppression at these darts should be about ⅜″, or according to taste."*
 *
 * One figure for both darts, and the page hands it straight back — *"or according to
 * taste"* — so it is a `SeamFigure` in `westEndLoungeSeams.ts` as well as a constant
 * here. The engraving draws 0.65in at the front dart and 0.73in at the under-arm one,
 * which is this plate's habit of drawing small figures large; see the source README.
 */
export const DART_SUPPRESSION = 0.375;

/** *"The allowance for front edge at 24 is 1¼″."* How far the front edge stands in front of the centre line. */
export const FRONT_EDGE_ALLOWANCE = 1.25;

/** *"locate the front dart at 2¼″ forward from B."* Drawn 2.74in — on the tailor's list. */
export const FRONT_DART_FORWARD_OF_B = 2.25;

/** *"22 is about 1⅛″ from 14."* The book's own "about"; drawn 1.41in. */
export const FOREPART_WAIST_FROM_BACK = 1.125;

/** *"The step of lapel is about ¾″ below 27."* */
export const LAPEL_STEP_BELOW_27 = 0.75;

/** *"The base of the scye is ⅛″ above the chest line."* The height of SB; the page gives no position along the line. */
export const SCYE_BASE_ABOVE_CHEST = 0.125;

/**
 * Where the base of the scye sits **along** the chest line: **1.4in behind 21**, measured
 * off the plate. The page gives the base a height and nothing else. The drawn armhole is
 * lowest at x = 1547 px on row 1515 and 1544 on row 1525 — 11.0in, 1.42in behind 21's
 * 12.42 — and the under-arm dart the page hangs from the base is drawn meeting it there.
 * Halfway between the front station and SE is 0.48in further back.
 */
export const SCYE_BASE_BEHIND_21 = 1.4;

// -- figures the page withholds ----------------------------------------------

/**
 * How far above the waist line the two darts are suppressed.
 *
 * The page gives the darts a width and a position and never a height. Diagram 15's own
 * darts are suppressed *"a little above the waist line"* and this repo drafts that at
 * ¼in (`loungeJacket.ts#DART_ABOVE_WAIST`), measured on that plate at 0.29in. Diagram
 * 71's drawn darts are widest 0.27in above its waist line, which is the same figure
 * again from a second engraving, so it is carried here as a reading rather than a guess.
 */
export const DART_ABOVE_WAIST = 0.25;

/**
 * Where the front dart's head sits above the waist line — measured off the plate, whose
 * drawn tip is 2.78in up. The under-arm dart has no such figure: it runs **all the way
 * to SB**, per the tailor, exactly as Diagram 15's runs to its own scye bottom at 20 —
 * the plate's drawn legs part company lower, under a single line that carries on up
 * toward the scye, which is that same axis drawn. Both feet die on the pocket mouth, as
 * the engraving draws them and as Diagram 15 constructs its own — see `dartToward`.
 */
const FRONT_DART_HEAD_ABOVE_WAIST = 2.8;

/**
 * Where the front dart points: at the **chest**, per the tailor — the axis leans forward
 * going up, aimed at the chest line rather than plumb. How far in front of the dart's own
 * waist station it aims is measured off the plate's ink — the drawn axis produced meets
 * the chest line about 0.3in in front of its own waist station — because neither the page
 * nor the tailor gives it a figure. A guess from the drawing, and on the open list.
 * (Diagram 15's front dart does the same thing by aiming at its 23.)
 */
export const FRONT_DART_AIM_AHEAD_AT_CHEST = 0.3;

/**
 * The pocket, the tailor's house rules over the page's one sentence — *"Side pockets are
 * jetted, with flaps."*
 *
 * The page says what the pocket **is** and never where it is. The mouth is the tailor's
 * for this draft: 6½in, parallel to the hem, and placed by its **front** end, 2½in in
 * front of the front dart's line — the house's ½in, then moved forward 2in on the
 * tailor's own instruction for this coat. The plate agrees about the direction: it draws
 * its mouth's front end 1.6in in front of its own drawn dart, well forward of the house
 * rule. The height is the plate's, 3in below the waist line (drawn 2.99), read the same
 * way the buttons are. The flap's figures are Diagram 15's, which is the same house
 * drawing the same pocket. The plate draws the mouth itself from 10.7 to 16.7 across,
 * with both darts dying on it.
 */
export const POCKET_MOUTH_LENGTH = 6.5;
export const POCKET_BELOW_WAIST = 3;
export const POCKET_AHEAD_OF_DART = 2.5;
export const POCKET_FLAP: FlapFigures = { depth: 2, frontRound: 0.7, backKick: 0.25 };

/**
 * The two buttons of the model the plate draws, down the centre line. Style — the page
 * says *"The style is button-two"* and gives no positions, so both figures are measured:
 * the drawn button rings centre 0.56in and 3.90in below the waist line, a pitch of 3.34in.
 * Drafted at ½in and 3⅜in, those two drawn figures to the nearest eighth.
 */
export const BUTTON_DIAMETER = 0.75;
const TOP_BUTTON_BELOW_WAIST = 0.5;
const BUTTON_PITCH = 3.375;

// -- what the darts and the pocket come to -----------------------------------

export interface Dart {
  readonly tipUp: Point;
  readonly tipDown: Point;
  readonly belly: Point;
  readonly width: number;
}

/**
 * The under-arm dart, running from the pocket mouth **all the way to SB** — the base of
 * the scye — per the tailor: its tip IS SB, exactly as Diagram 15's under-arm dart hangs
 * from its own scye bottom at 20. The plate agrees about the axis: its drawn one
 * produced meets the chest line within a quarter inch of SB. At the waist its **front
 * leg sits on the 16→B guide** — *"Square down from 16 to B, as a guide for the front of
 * under-arm dart"* — so the axis stands half the width behind B there.
 */
export function underArmDart(p: WestEndPoints, width = DART_SUPPRESSION): Dart {
  return dartToward(p, p['B'].x - width / 2, p['SB'], p['SB'].y - p['2'].y, width);
}

/**
 * The front dart, its line 2¼in forward of B at the waist — *"locate the front dart at
 * 2¼″ forward from B"* — and **pointing towards the chest**, per the tailor: the axis
 * leans forward going up, aimed at the chest line. See `FRONT_DART_AIM_AHEAD_AT_CHEST`.
 */
export function frontDart(p: WestEndPoints, width = DART_SUPPRESSION): Dart {
  const aim = at(p['FD'].x + FRONT_DART_AIM_AHEAD_AT_CHEST, p['1'].y);
  return dartToward(p, p['FD'].x, aim, FRONT_DART_HEAD_ABOVE_WAIST, width);
}

/**
 * A dart on an axis anchored at the waist and aimed at a point above it, dying on the
 * pocket mouth's own sloped line, as the plate draws both.
 */
function dartToward(p: WestEndPoints, waistX: number, aim: Point, headAboveWaist: number, width: number): Dart {
  const waist = p['2'].y;
  const anchor = at(waistX, waist);
  const dir = { x: aim.x - anchor.x, y: aim.y - anchor.y };
  const mouth = pocketMouth(p);
  return {
    tipUp: at(anchor.x + (dir.x * headAboveWaist) / dir.y, waist + headAboveWaist),
    tipDown: rayMeetsLine(anchor, dir, mouth.back, mouth.front),
    belly: at(anchor.x + (dir.x * DART_ABOVE_WAIST) / dir.y, waist + DART_ABOVE_WAIST),
    width,
  };
}

/** The hem's direction, 23 → 26 — what "parallel to the hem" means here. */
function hemDir(p: WestEndPoints): Point {
  const len = dist(p['23'], p['26']);
  return { x: (p['26'].x - p['23'].x) / len, y: (p['26'].y - p['23'].y) / len };
}

/** The height of the mouth's line at a given x — where a dart dies on it. */
export function pocketMouthY(p: WestEndPoints, x: number): number {
  const d = hemDir(p);
  return p['2'].y - POCKET_BELOW_WAIST + ((x - p['FD'].x) * d.y) / d.x;
}

/**
 * The pocket mouth: 6½in, parallel to the hem, its **front** end ½in in front of the
 * front dart's line and the rest running back from it.
 */
export function pocketMouth(p: WestEndPoints): PocketMouth {
  const d = hemDir(p);
  const anchor = at(p['FD'].x, p['2'].y - POCKET_BELOW_WAIST);
  const front = along(anchor, at(anchor.x + d.x, anchor.y + d.y), POCKET_AHEAD_OF_DART);
  const back = along(front, at(front.x - d.x, front.y - d.y), POCKET_MOUTH_LENGTH);
  return { back, front };
}

/** The two buttons, down the centre line. */
export function frontButtons(p: WestEndPoints): readonly Point[] {
  const top = at(p['24'].x, p['2'].y - TOP_BUTTON_BELOW_WAIST);
  return [top, down(top, BUTTON_PITCH)];
}

// -- the draft ---------------------------------------------------------------

export const WEST_END_POINTS: readonly PointDef[] = [
  // -- the back's construction lines ----------------------------------------
  {
    id: '0',
    part: 'back',
    book: 'Square both ways from 0.',
    reading:
      'The origin, at the **top** of the back construction line — the nape. "Both ways" is the whole of this draft\'s frame: everything hangs off one plumb line down and one level line out. The draft builds downward, so every y below is negative.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'back',
    book: '1 from 0 is the scye depth—in this case 9½". (This may be computed at ½ scale plus ½".)',
    reading:
      'The **chest line**, straight down the back construction line. The page offers the depth of scye as a measure and then gives the formula it used, and its own measure line does **not** carry a scye depth — so the formula is what this draft computes: ½ scale + ½in, 9½in here. **Half an inch deeper than Diagram 15\'s**, which takes ½ working scale bare and comes to 9in; Ch IV\'s own rule (⅙ chest + 3in) gives 9in too. The extra ½in is this model being cut fuller. Drawn 9.51in.',
    resolve: (c) => down(c.p('0'), c.d.chestScale / 2 + 0.5),
  },
  {
    id: '2',
    part: 'back',
    book: '2 and 3 from 0 are the fashion waist and full length, respectively.',
    reading:
      'The **waist line**, the waist length below 0 and taken **bare** — where Diagram 15 adds ¼in to the same tape. The page calls it a "fashion waist" and Diagram 15 calls it a "natural waist"; it is the same measure worn ½in lower here (17in against 16½), and the drafted line lands only ¼in lower because Diagram 15 adds ¼in to its own. Drawn 17.03in.',
    resolve: (c) => down(c.p('0'), c.m.naturalWaist),
  },
  {
    id: '3',
    part: 'back',
    book: '2 and 3 from 0 are the fashion waist and full length, respectively.',
    reading:
      'The **bottom line**, the full length below 0 and again **bare** — Diagram 15 adds ½in to its, so this coat finishes ½in shorter on the same tape. Drawn 28.98in.',
    resolve: (c) => down(c.p('0'), c.m.fullLength),
  },
  {
    id: '4',
    part: 'back',
    book: '4 is mid-way 0–1; 5 is mid-way 0–4.',
    reading: 'Halfway down the depth of scye. It carries 8, and so the whole across-back line.',
    resolve: (c) => halfway(c.p('0'), c.p('1')),
  },
  {
    id: '5',
    part: 'back',
    book: '4 is mid-way 0–1; 5 is mid-way 0–4.',
    reading:
      'A quarter of the way down the depth of scye. Two things sit on the line squared out from it: 9, which the back\'s shoulder end is measured up from, and 27, which guides the gorge — so this one point reaches both shoulders.',
    resolve: (c) => halfway(c.p('0'), c.p('4')),
  },
  {
    id: '2x',
    part: 'back',
    book: '2x from 2 is ¾". The back-seam is drawn from 0 through 2x to the bottom; it is seamed in the mark.',
    reading:
      'The centre back seam\'s waist point, ¾in **toward the front** along the waist line — the back\'s suppression, half as much again as Diagram 15\'s ½in at its own 5. "Seamed in the mark" is this page\'s one departure from Ch X\'s blanket ¼in: the drafted line is the line the cloth is stitched on. Drawn 0.71in.',
    resolve: (c) => right(c.p('2'), 0.75),
  },
  {
    id: 'BS1',
    part: 'back',
    book: 'The back-seam is drawn from 0 through 2x to the bottom.',
    reading:
      '**This repo\'s id, not the book\'s:** where the back seam crosses the **chest line**. The page measures 16 and 18 "from the back-seam at 1", which is not 1 — the seam has already left the construction line by then — so the crossing has to be a point. On a straight seam from 0 through 2x it is ⁹˙⁵⁄₁₇ of the way to 2x.',
    resolve: (c) => onLineAtY(c.p('0'), c.p('2x'), c.p('1').y),
  },
  {
    id: 'BSB',
    part: 'back',
    book: 'The back-seam is drawn from 0 through 2x to the bottom.',
    reading:
      '**This repo\'s id, not the book\'s:** the bottom of the back seam, on the bottom line — 15 is measured from it. "Through 2x to the bottom" names the run\'s stations, not one ruled line: produced, the 0→2x line would land 1.28in out here, and the plate turns at 2x and goes the OTHER way, back toward the construction line by `backSeamFlareAtHem` — the drawn seam is 0.70in out at the waist and 0.52 at the hem, back at every row between. The tailor: "the center back seam on this flares out a little." Diagram 15\'s own 5→6 is plumb below its waist; this coat flares where Diagram 15 does not.',
    resolve: (c) => at(c.p('2x').x - figureIn(WEST_END_FIGURES, 'backSeamFlareAtHem', c.t), c.p('3').y),
  },

  // -- the back neck and shoulder --------------------------------------------
  {
    id: '6',
    part: 'back',
    book: '6 from 0 is ⅙ scale plus ¼".',
    reading:
      'The back neck width, out along the top line squared from 0 — 3¼in here. A construction point: the neck is shaped from 7 and 6 only carries its width. **Diagram 15\'s own 7 to the hundredth of an inch** — same fraction, same scale, same figure — and the same First Course prints for its waistcoat. Drawn 3.35in.',
    resolve: (c) => right(c.p('0'), c.d.chestScale / 6 + 0.25),
  },
  {
    id: '7',
    part: 'back',
    book: '7 is squared up ¾" from 6.',
    reading:
      'The **back neck point**, ¾in above the top line — the only point in the draft above it, and Diagram 15\'s own 8 exactly. Both back runs start here: the neck is shaped 7→0 and the shoulder seam is joined 7→12. Drawn 0.59in up.',
    resolve: (c) => up(c.p('6'), 0.75),
  },
  {
    id: '8',
    part: 'back',
    book: '8 from 4 is the ½-back plus ⅛".',
    reading:
      'The **across-back**, out along the line squared from 4 — 7⅞in here, an eighth behind Diagram 15\'s 12 (which adds a whole seam to the same measure and says why). Drawn 7.97in, and the ⅛in is what proves the reading: at ¼in or nothing the drawn point is a fifth of an inch out either way. This page adds half a seam and says nothing about it.',
    resolve: (c) => right(c.p('4'), c.m.xBack + 0.125),
  },
  {
    id: '9',
    part: 'back',
    book: 'Square up to 9 and down to 10.',
    reading:
      'Squared **up** from 8 to the line from 5 — the page names no line, and the plate puts 9 within 0.08in of 5\'s height and nothing else. It is where the back\'s shoulder is measured up from, and the far end of the forepart shoulder\'s guide line.',
    resolve: (c) => at(c.p('8').x, c.p('5').y),
  },
  {
    id: '10',
    part: 'back',
    book: 'Square up to 9 and down to 10.',
    reading: 'Squared **down** from 8 to the chest line. 13 is measured up from it, and the forepart\'s side seam passes through it — the plumb run from 13 holds the 8–9–10 vertical to here before easing forward to 22. Drawn on the chest line to a hundredth.',
    resolve: (c) => at(c.p('8').x, c.p('1').y),
  },
  {
    id: '11',
    part: 'back',
    book: '11 from 9 is ½"; 12 from 11 is ¾".',
    reading:
      'Half an inch **up** from 9 — the shoulder\'s slope point. Up rather than out: the plate draws it 0.50in above 9 and on the same vertical to a hundredth of an inch, which is as clean as this engraving gets.',
    resolve: (c) => up(c.p('9'), 0.5),
  },
  {
    id: '12',
    part: 'back',
    book: '11 from 9 is ½"; 12 from 11 is ¾".',
    reading:
      'The **shoulder end**, ¾in beyond 11 **along the line from 7** — a stated figure whose direction the page leaves out, and the plate settles it exactly: 7 produced through 11 by ¾in lands within 0.11in of the drawn 12, where ¾in level or ¾in down land 0.4in and 0.7in away. That also makes the next sentence read straight: "Join 7–12 for the shoulder-seam" joins a line to its own production.',
    resolve: (c) => along(c.p('11'), at(2 * c.p('11').x - c.p('7').x, 2 * c.p('11').y - c.p('7').y), 0.75),
  },

  // -- the underarm, and the drape -------------------------------------------
  {
    id: '13',
    part: 'forepart',
    book: '13 from 10 is 2¼"; A from 13 is ¾".',
    reading:
      'On the 8–9–10 vertical, 2¼in above the chest line. It is the **top of the FOREPART\'s side seam**: the page rounds the forepart\'s scye to it — *"round to 13, as indicated"* — and the plate draws the seam leaving it plumb, down the vertical through 10. The scye itself ends a ¼in step in front, at SE, and the step runs level back to here. Read as the top of the back\'s side seam instead, it cuts the forepart\'s scye short at the step and leaves the drawn run past it unexplained; the tailor\'s reading. Drawn 2.24in above the chest line.',
    resolve: (c) => up(c.p('10'), 2.25),
  },
  {
    id: 'SE',
    part: 'forepart',
    book: 'Square up 2" from 16 to 21 and curve the scye ½" inside this point, round to 13, as indicated.',
    reading:
      '**This repo\'s id, not the book\'s:** where the **forepart\'s scye ends** — a ¼in step in front of 13, level with it. The forepart has the same step at the top of its side seam as the back has beyond A, per the tailor: it is Diagram 15\'s own device on both pieces (*"Make a similar \'step\' at the top of the forepart side-seam"*), the scye ending on its own piece\'s stitching. The plate draws the level run at 13 between the seam top and the scye\'s arrival.',
    resolve: (c) => right(c.p('13'), STEP),
  },
  {
    id: 'A',
    part: 'back',
    book: '13 from 10 is 2¼"; A from 13 is ¾".',
    reading:
      'The **end of the back scye**, ¾in **forward** of 13 and level with it. The direction is the drawing\'s — the page gives the figure only — and the plate draws it 0.74in forward and 0.03in up. The back\'s side seam starts a ¼in step beyond it, so the whole back underarm stands an inch in front of the forepart\'s own side-seam top at 13 — the overlap the page names.',
    resolve: (c) => right(c.p('13'), 0.75),
  },
  {
    id: 'SS',
    part: 'back',
    book: 'Join 7–12 for the shoulder-seam and 12–A for the back scye, making ¼" "step," as shown. … The top of the forepart side-seam will overlap that of the back to the extent of nearly 1", thus providing the back "drape" allowance.',
    reading:
      '**This repo\'s id, not the book\'s:** the **top of the BACK\'s side seam**, ¼in in front of A — the "step", Diagram 15\'s own device: the side seam\'s allowance made visible beyond the armhole\'s end. Two sentences check each other here: ¾in from 13 to A plus this ¼in is the 1in the page calls the overlap — the forepart\'s side-seam top at 13 stands a whole inch behind this one, the two pieces overlapping on the paper — and the plate draws 0.74 and 0.29. Read as the FOREPART\'s side-seam top instead, it turns the overlap into a gap; the tailor\'s reading.',
    resolve: (c) => right(c.p('A'), STEP),
  },

  // -- the back's width and its side seam ------------------------------------
  {
    id: '14',
    part: 'back',
    book: '14 from 2x is ⅙ waist plus 1"; 15 from the bottom of back-seam is ⅓ scale plus 1".',
    reading:
      'The **back\'s width at the waist**, out along the waist line from the seam — 6⅓in here. **The plate settled this fraction.** A ⅓ and a ⅙ are the same blot on this scan; read as ⅓ waist the figure is 11⅔in, and the drawing gives 6.35in. Two things besides the measurement agree: at ⅓ the back\'s side seam would sit ¾in behind the under-arm dart\'s own guide at the waist, and 22 — 1⅛in in front of 14 — would land in front of B. **The page\'s own waist check does not settle it**, though it looks as if it would: 22 is defined off 14, so the 14s cancel out of it.',
    resolve: (c) => right(c.p('2x'), c.m.waist / 6 + 1),
  },
  {
    id: '15',
    part: 'back',
    book: '14 from 2x is ⅙ waist plus 1"; 15 from the bottom of back-seam is ⅓ scale plus 1".',
    reading:
      'The **back\'s side seam at the bottom line** — one sentence gives the back both its widths, the waist\'s and the bottom\'s, each measured from the back seam. 7in from the seam — and the seam has flared back toward the construction line by then, so 7.60in from that line; the plate\'s own back side seam ends at 7.71, its 15 to BSB measuring 7.19 against the printed 7, one more small figure this plate draws large. **Not the forepart\'s bottom**, which would uncross the two side seams — the ink settles it: the drawn run from 14 springs forward over the seat and ends HERE, and the run from 22 hollows back past it to 23. "Curve the back side-seam, as indicated" is the run from the step through 14 to 15.',
    resolve: (c) => right(c.p('BSB'), c.d.chestScale / 3 + 1),
  },
  {
    id: '23',
    part: 'forepart',
    book: '22 is about 1⅛" from 14; 23 is ¾" from 15.',
    reading:
      'The **forepart\'s side seam at the bottom line**, ¾in **behind** 15 — behind the BACK\'s own bottom, so the two seams CROSS mid-thigh: the back springs over the seat past the forepart\'s line and the forepart hollows in to a closer hem, which is "the hips are fairly close" drawn. The pair reads as 22 does off 14: the forepart\'s figure measured off the back\'s point. Drawn at 7.06 against 7.0 drafted. The hem sentence names it — "26 from 25 is 1″; connect with 23" — because 26 and 23 are both FOREPART corners: the hem line runs between them and the front edge\'s round meets it at FH.',
    resolve: (c) => left(c.p('15'), 0.75),
  },
  {
    id: '22',
    part: 'forepart',
    book: '22 is about 1⅛" from 14; 23 is ¾" from 15.',
    reading:
      'The **forepart\'s side seam at the waist**, 1⅛in in front of the back\'s. The page hedges — "about" — and the engraving draws 1.41in, a quarter of an inch more. Drafted at the printed figure and on the tailor\'s list; it is also one of the two spans the page\'s own waist check is made of.',
    resolve: (c) => right(c.p('14'), FOREPART_WAIST_FROM_BACK),
  },

  // -- the forepart's frame --------------------------------------------------
  {
    id: '16',
    part: 'forepart',
    book: '16 from the back-seam at 1 is ⅔ scale; 17 from 16 is ⅙ scale plus ¾".',
    reading:
      'On the chest line, ⅔ scale forward of where the back seam crosses it — 12in here. Everything about the forepart\'s underarm hangs off it: 21 is squared 2in up from it, B is squared down to the waist, and the under-arm dart\'s front leg is that line. Drawn 12.57in from the seam against 12.42 drafted.',
    resolve: (c) => right(c.p('BS1'), (c.d.chestScale * 2) / 3),
  },
  {
    id: '17',
    part: 'forepart',
    book: '16 from the back-seam at 1 is ⅔ scale; 17 from 16 is ⅙ scale plus ¾".',
    reading:
      'On the chest line, 3¾in in front of 16. A construction station and nothing else: 19 is squared up from it, and the neck point hangs off 19. Drawn 3.86in.',
    resolve: (c) => right(c.p('16'), c.d.chestScale / 6 + 0.75),
  },
  {
    id: '18',
    part: 'forepart',
    book: '18 from the back-seam at 1 is ½ chest plus 2¾".',
    reading:
      'The **centre line**, on the chest line — 20¾in from the seam, and the ½ chest here is the **measure** and not the scale, which is the one place on this page the two are distinguishable in words. It is the widest span on the drawing and the plate draws it to within 0.04in. 24, 25 and 27 are all squared off it.',
    resolve: (c) => right(c.p('BS1'), c.m.chest / 2 + 2.75),
  },
  {
    id: '19',
    part: 'forepart',
    book: 'Square up from 17 to locate 19 on the line from 0, and make the neck-point ½" below 19.',
    reading: 'Where the vertical from 17 meets the **top line**. A construction point: the neck point is ½in below it.',
    resolve: (c) => at(c.p('17').x, c.p('0').y),
  },
  {
    id: 'NP',
    part: 'forepart',
    book: 'Square up from 17 to locate 19 on the line from 0, and make the neck-point ½" below 19.',
    reading:
      '**This repo\'s id, not the book\'s** — the page calls it "the neck-point" and never letters it. ½in below 19. Three runs meet here: the forepart\'s shoulder to 20, the gorge, and the guide line to 9 that the shoulder is measured along. Drawn 0.47in below 19.',
    resolve: (c) => down(c.p('19'), 0.5),
  },
  {
    id: '20',
    part: 'forepart',
    book: 'Draw a guide line from it to 9 and make the width of forepart shoulder ½" less than that of the back; drop point 20 ⅛" below the guide line.',
    reading:
      'The **forepart\'s shoulder end**. Measured along the guide from the neck point to 9, ½in shorter than the back\'s 7→12, and then dropped square below that guide — **the usual ½in, per the tailor**, which is Diagram 15\'s own figure for the same point, where this page prints ⅛in. The plate sides with the usual amount: it draws the drop at about 0.44in, while landing the shoulder\'s length within 0.02in. The ⅛ stays verbatim in `book:`; the drafted figure is the house\'s, and it is a slider.',
    resolve: (c) => {
      const guide = c.p('9');
      const back = dist(c.p('7'), c.p('12'));
      const end = along(c.p('NP'), guide, back - 0.5);
      // Square below the guide: the side of it the chest line is on.
      const downward = normalTo(c.p('NP'), guide, end, c.p('1'));
      const drop = figureIn(WEST_END_FIGURES, 'shoulderDropAt20', c.t);
      return at(end.x + downward.x * drop, end.y + downward.y * drop);
    },
  },
  {
    id: '21',
    part: 'forepart',
    book: 'Square up 2" from 16 to 21 and curve the scye ½" inside this point, round to 13, as indicated.',
    reading:
      'Two inches above 16, and level with 13 and A to a hundredth of an inch on the drawing — which is what a scye\'s widest station should be. A **guide**, not a point on the edge: the scye passes ½in from it. Drawn 1.90in up.',
    resolve: (c) => up(c.p('16'), 2),
  },
  {
    id: 'SF',
    part: 'forepart',
    book: 'Square up 2" from 16 to 21 and curve the scye ½" inside this point, round to 13, as indicated.',
    reading:
      '**This repo\'s id, not the book\'s:** the scye\'s **front station** — ½in from 21, at 21\'s own height, **in front of it**. "Inside" is the cutter\'s word, not the armhole\'s: inside the FOREPART, whose cloth lies in front of the scye here, so the curve passes ½in into the piece — which is the side the plate draws it (0.33–0.55 in front of 21) and the reading the tailor confirms. Read into the armhole, it draws the scye an inch too small. A knot the run passes through, not a pinned direction: the drawn armhole is furthest forward within 0.04in over the 0.7in above 21\'s height, and the faired run passes SF within 0.03in of its own frontmost point without being told to run plumb there. The magnitude is the printed ½; the slider spans both sides.',
    resolve: (c) => at(c.p('21').x + figureIn(WEST_END_FIGURES, 'scyeAt21', c.t), c.p('21').y),
  },
  {
    id: 'SB',
    part: 'forepart',
    book: 'The base of the scye is ⅛" above the chest line.',
    reading:
      '**This repo\'s id, not the book\'s:** the **base of the scye**, its lowest point. The page gives its height and not its position along the chest line; the plate gives the position — the drawn armhole is lowest 1.4in behind 21, where the under-arm dart it hangs from meets it (`SCYE_BASE_BEHIND_21`). Halfway between the front station and SE is 0.48in further back. A knot the faired run passes through, and it comes out lowest here without being told to run level.',
    resolve: (c) => at(c.p('21').x - SCYE_BASE_BEHIND_21, c.p('1').y + SCYE_BASE_ABOVE_CHEST),
  },
  {
    id: 'SR',
    part: 'forepart',
    book: 'Square up 2" from 16 to 21 and curve the scye ½" inside this point, round to 13, as indicated.',
    reading:
      '**This repo\'s id, not the book\'s:** a knot in the middle of the **round between the front station and the base**, put there because that quarter turns 90° in under 2in and one clothoid span cannot carry it — Diagram 15\'s SB and First Course\'s K, the same device. Placed at the 45° point of the ellipse quadrant between SF and SB, which is the shape a cutter\'s scye ruler makes there. A *drawing* point: no measure reaches it.',
    resolve: (c) =>
      at(
        c.p('SB').x + (c.p('SF').x - c.p('SB').x) / Math.SQRT2,
        c.p('SF').y - (c.p('SF').y - c.p('SB').y) / Math.SQRT2,
      ),
  },
  {
    id: 'B',
    part: 'forepart',
    book: 'Square down from 16 to B, as a guide for the front of under-arm dart, and locate the front dart at 2¼" forward from B.',
    reading:
      'On the waist line, squared down from 16. The vertical 16→B is the **front leg of the under-arm dart** — the dart is taken out behind it — and B is also where the front dart is measured from. Drawn within 0.02in of the waist line.',
    resolve: (c) => at(c.p('16').x, c.p('2').y),
  },
  {
    id: 'FD',
    part: 'forepart',
    book: 'locate the front dart at 2¼" forward from B.',
    reading:
      '**This repo\'s id, not the book\'s:** the front dart\'s line at the waist, 2¼in in front of B. Drawn 2.74in forward — half an inch more, this page\'s second-worst disagreement, and on the tailor\'s list.',
    resolve: (c) => right(c.p('B'), FRONT_DART_FORWARD_OF_B),
  },

  // -- the centre line, the front edge and the hem ---------------------------
  {
    id: '24',
    part: 'forepart',
    book: 'placing this amount on 24 and measuring to 22—½ waist plus 3". The allowance for front edge at 24 is 1¼".',
    reading:
      '**The page never defines it.** It is used twice — as the front end of the waist check and as what the front-edge allowance is measured from — and both readings put it where the centre line from 18 crosses the waist line, which is where the plate draws it to within 0.08in. The check closes there: 2x→14 plus 22→24 is 19.29in against ½ waist + 3in.',
    resolve: (c) => at(c.p('18').x, c.p('2').y),
  },
  {
    id: '25',
    part: 'forepart',
    book: '26 from 25 is 1"; connect with 23.',
    reading:
      '**The page never defines this one either**, and the drawing is unambiguous: where the centre line meets the **bottom line**. Drawn within 0.01in of both. 26 hangs off it and the hem is drawn from 26 back to 23.',
    resolve: (c) => at(c.p('18').x, c.p('3').y),
  },
  {
    id: '26',
    part: 'forepart',
    book: '26 from 25 is 1"; connect with 23.',
    reading:
      'One inch below 25, on the centre line — the front of the coat hangs an inch longer than the back, and the hem line is the straight run from here to 23. **A construction corner the front edge\'s round cuts away**, exactly what Diagram 15\'s 35 is on its own page: *"The fronts have a gradual curve below the lower button"*, and the engraving sweeps the edge back to meet the hem line well behind here — the finished forepart ends at FH. Drawn 1.10in.',
    resolve: (c) => down(c.p('25'), 1),
  },
  {
    id: 'FE',
    part: 'forepart',
    book: 'The allowance for front edge at 24 is 1¼".',
    reading:
      '**This repo\'s id, not the book\'s:** the **front edge at the waist**, 1¼in in front of 24. The edge is a run and not a point; this is the one place the page gives it a figure, so it is the station the whole front edge is drawn through. Drawn 1.08in forward.',
    resolve: (c) => right(c.p('24'), FRONT_EDGE_ALLOWANCE),
  },
  {
    id: 'FH',
    part: 'forepart',
    book: 'The fronts have a gradual curve below the lower button.',
    reading:
      '**This repo\'s id, not the book\'s:** where the front edge\'s round **settles onto the hem line**, back along it from 26. The page gives the curve no figure, so the round is the ENGRAVING\'s own drawn line, traced and deformed onto the draft (`westEndLoungeFromPlate.ts`, the same instrument Diagram 15\'s front edge uses) — and this point is COMPUTED from it: where that curve stops being the round and becomes the hem, 3.4in behind 26. A sharp corner at 26 is a front no page in this book draws, and a clothoid arrives steep, with a kink; the tailor: "a bigger curve at FH".',
    resolve: (c) => frontEdgeMeetsHem((id) => c.p(id)),
  },

  // -- the lapel -------------------------------------------------------------
  {
    id: '27',
    part: 'forepart',
    book: '27 is located on the junction of the line squared from 5 and the centre line; it is used as a guide for the run of gorge. The step of lapel is about ¾" below 27.',
    reading:
      'Where the line squared out from 5 meets the centre line. A **guide** — the page says so — and the only thing it says about the gorge at all: the gorge runs from the neck point toward it. Drawn within 0.11in.',
    resolve: (c) => at(c.p('18').x, c.p('5').y),
  },
  {
    id: 'LS',
    part: 'forepart',
    book: 'The step of lapel is about ¾" below 27.',
    reading:
      '**This repo\'s id, not the book\'s:** the **lapel\'s step** — *"a slightly rounded \'step\'"* — the corner where the lapel\'s top edge meets the front edge, ¾in below 27 and out on the front edge. It is also the **lapel point** in `lapel.ts`\'s terms, and that is the check on the reading: measured square off the crease it makes the lapel 4⅛in wide, against the 4in Diagram 15 states for its own. The plate draws the corner 0.94in below 27 and rounds it off over the last third of an inch, which is what "slightly rounded" means. The page gives the drop and leaves the rest at "Shape the lapel, as shown."',
    resolve: (c) => at(c.p('FE').x, c.p('27').y - LAPEL_STEP_BELOW_27),
  },
  {
    id: 'LB',
    part: 'forepart',
    book: 'Shape the lapel, as shown, and complete the draft.',
    reading:
      '**This repo\'s id, not the book\'s:** the **lapel edge\'s belly** — the fullest point of the round, where the edge runs parallel to its own LS→FE chord. Two figures put it there: how far down the roll (`lapel.ts#LAPEL_EDGE_FIGURES`, 0.58 of it, the house rule the books here draw) and how much round (`lapelEdgeRound`, traced off this plate at 0.5in). The page shapes this edge with nothing at all; the engraving bows it half an inch off its chord, and drawn straight it would be the only straight lapel edge here.',
    resolve: (c) =>
      lapelEdgeBelly(c.p('LS'), c.p('FE'), c.p('22'), figureIn(WEST_END_FIGURES, 'lapelEdgeRound', c.t), c.t),
  },
  {
    id: 'CH',
    part: 'forepart',
    book: 'Shape the lapel, as shown, and complete the draft.',
    reading:
      '**This repo\'s id, not the book\'s:** the **crease line\'s head** — where the fold the lapel is turned on dies at the neck. A collar-stand in front of the neck point and level with it, which is Diagram 15\'s own rule in this same book ("N from 24 is one collar-stand in front of 24, level with it") because p. 267 gives the crease nothing at all. **The plate draws the crease and draws it dead straight** — a line fitted to eleven of its rows is right to 0.009in over twelve inches, which makes it the cleanest line on the page — and produced to the neck point\'s level it stands at 17.06 where 1⅛in from the drafted neck point puts it at 17.29. Its foot is FE: the drawn crease meets the drawn front edge within 0.07in of the waist line. Slider, spanning both readings.',
    resolve: (c) => right(c.p('NP'), figureIn(WEST_END_FIGURES, 'creaseHeadInFrontOfNeck', c.t)),
  },
  {
    id: 'LN',
    part: 'forepart',
    book: 'Shape the lapel, as shown.',
    reading: 'The gorge corner where the engraved edge straightens. The plate places it 2.68in ahead of the neck point and 2.07in below it. The collar seam continues along the straight edge to NT.',
    resolve: (c) => {
      const run = figureIn(WEST_END_FIGURES, 'notchRun', c.t);
      const drop = figureIn(WEST_END_FIGURES, 'notchDrop', c.t);
      return at(c.p('NP').x + run, c.p('NP').y - drop);
    },
  },
  {
    id: 'NT',
    part: 'forepart',
    book: 'Shape the lapel, as shown.',
    reading: 'The collar notch. Diagram 71 gives no distance, so use the single-breasted rule used for Diagram 15, 1⅝in back from the lapel point along the straight top edge.',
    resolve: (c) => along(c.p('LS'), c.p('LN'), NOTCH_FROM_LAPEL_EDGE),
  },
];

export interface DraftedWestEnd {
  readonly points: WestEndPoints;
  readonly d: JacketDerived;
}

export function draftWestEnd(m: JacketMeasures, t?: SeamTuning): DraftedWestEnd {
  const d = deriveJacket(m);
  return { points: resolvePoints(WEST_END_POINTS, m, d, 'draftWestEnd', t), d };
}
