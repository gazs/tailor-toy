/**
 * **The LAB sleeve — the `sleeve` tab, and the brown-paper draft numbered 0 to 16.**
 *
 * The London Academy of Bespoke's sleeve for its lounge jacket, and the first of the two
 * sleeves on file from that school. Transcription, the second draft and the open
 * readings: `docs/sources/lab/sleeve/README.md`.
 *
 * ---------------------------------------------------------------------------
 * IT IS DRAFTED OFF THE COAT, LIKE EVERY SLEEVE HERE
 * ---------------------------------------------------------------------------
 * One body measure reaches it — the sleeve length — and the across-back is taken off
 * that. Everything else is measured on `lab-lounge-jacket`'s own armhole
 * (`sleeveMeasures.ts`), so changing the chest redrafts the coat first and this sleeve
 * after it. The three figures that do the work are the calculations page's:
 *
 * > Front Arm hole = ½" Arm hole circumference net + 1"
 * > Top Sleeve = Front armhole (1, 2, 3 to 4) + 1 ½"
 * > Under Sleeve: Back armhole (4 to 1) + 1
 *
 * ---------------------------------------------------------------------------
 * THE FRAME, WHICH IS THE SHEET'S OWN AND IS ON ITS SIDE
 * ---------------------------------------------------------------------------
 * The paper draft lies down: the **cuff at the left, the cap at the right**, and the
 * sleeve's own length running along x. So "up the page" here is *across* the sleeve,
 * from the forearm edge at y = 0 to the hindarm edge, and the height of the cap is an x
 * distance. MTOC's Diagram 24 is drawn the same way round (mirrored), and both drafts are
 * kept in their source's orientation.
 *
 * **0 is the origin**, on the forearm line, at the level of the coat's own **chest line**.
 * That is what both sheets' first steps say in so many words — they are stepped from
 * `axis 1`, which is the coat's chest line, so each of the three stations is a HEIGHT
 * MEASURED ON THE COAT and 0 is the line they are measured from. The whole sleeve length
 * is stepped the other way to 8:
 *
 *     0 -> 1   the front pitch line     the front pitch's stand above the chest line
 *     0 -> 2   the back pitch line      the back pitch's — 10, at half the depth of scye
 *     0 -> 3   the crown line           2in beyond that; see CROWN below
 *     0 -> 8   the sleeve's length      sleeve length − across-back + ¼in, swung from 4
 *
 * The front pitch is the diagonal from 20 and **20 stands on the chest line**, so 0 → 1 is
 * a small amount: ⅓in as this repo strikes the diagonal, where the tailor expects about ½.
 * The back pitch is 10, 4½in above the chest line at a 36in chest.
 *
 * Each of the first three is a line squared across the sleeve, which is what the sheet's
 * *"front pitch line"* and *"back pitch line"* name. **1 is the cap's forearm corner and
 * 4 its hindarm corner**, and both sit on the coat's own pitches when the sleeve is hung.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE TWO SLEEVES SETTLE BETWEEN THEM
 * ---------------------------------------------------------------------------
 * The `sleeve` tab is a transcription of this paper and it loses three amounts —
 * Google Sheets read two of the cells as dates, and two rows carry a point number with no
 * instruction beside it. The **second** LAB sleeve (`lab-front-sleeve`, the draft
 * numbered 50–58) is the same construction written out in full with letters, and it
 * supplies them:
 *
 * | here | there | and the amount is |
 * | --- | --- | --- |
 * | 0 → 1 | *"A from 50 = axis 1 to A"* | the front pitch above the coat's chest line |
 * | 0 → 2 | *"51 from 50 = 49 to 50"* | the back pitch above it |
 * | 1 → 4 | *"D from A = front arm hole less ¾"* | front armhole − ¾in |
 * | 5 | *"53 from D = half of D to 51 less ¼"* | the same words |
 * | 10 | *"measure from C to E and make from C + ¾""* | **not** taken: see the point, and the module |
 * | 11, 12 | *"56 = ½ of E to A. Square across from A to E line"* | the elbow is marked on the forearm's own line |
 * | 12 | *"9 from 56 = ½" to 5/8""* | ½in, and there a range |
 * | 14 | *"H from 57 = 1 to 1½""* | 1in, and there a range |
 *
 * Two sources, one method. Where they differ it is the second that gives a range and this
 * one that gives a single figure, so the single figure stands.
 *
 * ---------------------------------------------------------------------------
 * THE CROWN, WHICH THIS SHEET LOSES AND THE OTHER ONE DRAWS
 * ---------------------------------------------------------------------------
 * Row 3 of the tab is the two words *"crown height"* with the amount gone, and the second
 * sheet gives it as *"52 from 50 = 49 to 47"* — a step between two marks on paper this repo
 * does not have. So what is drafted is not the height but the **gap between the crown line
 * and the back pitch line**, `crownOverBackPitch`, committed at 2in.
 *
 * Nothing derives that 2in. The cap sheet draws the gap at **1.67in** measured against its
 * own chord, and the cap check closes at **1.29in**: committed, drawn and closing span
 * 0.71in. The figure is a slider and it is the tailor's to set.
 *
 * **The cap runs over the page's own rule**: the head comes out at 12.83in where
 * *"Top Sleeve = Front armhole + 1½""* asks for 11.86in, 0.97in over, on this repo's
 * 18.7in armhole. Both heads together, as drawn, are 17.8% more than the armhole they go
 * into, where the page's own two figures come to 13%. Which of the three ends is
 * wrong — the ease figure, the armhole it is taken on, or the crown line — is the module's
 * open list. The under head, built with no figure at all, lands within a quarter of an
 * inch of its own rule; the excess is the top's.
 *
 * ---------------------------------------------------------------------------
 * THE UNDER SLEEVE, WHICH THE SHEET MARKS AND DOES NOT DRAW
 * ---------------------------------------------------------------------------
 * Three marks on the cap end of the paper — 4X, 15, 16 — and one sentence, *"BACK PITCH
 * TO FRONT − 1¼""*. Read as: 4X is 1¼in back from 4 along the chord to 1, and 16 is that
 * radius swung from 1 until it meets the top's hindarm pivoted about the cuff corner 10 —
 * the tailor's own way of finding an under sleeve's top (*"using the topsleeve as a
 * shaper, pivoting from 15 to find 19"*, said of MTOC's). Two things on the photograph
 * pick that out of the alternatives: 16 lies a quarter inch BEYOND the back pitch line,
 * where 15 lies on it, and it stands 1.5in below 4, which a ½in shorter swing cannot
 * reach. `labSleeveEdges` says how the two edges of its own are drawn.
 */

import underHeadTrace from '../../../docs/sources/lab/sleeve/under-head-trace.json';
import { fitThrough } from '../../geom/fit';
import { endTangent, startTangent } from '../../geom/path';
import { shapeBetween } from '../../geom/shaper';
import type { Path, Point, Segment } from '../../geom/types';
import {
  along,
  at,
  dist,
  down,
  halfway,
  left,
  rayMeetsLine,
  right,
  sweptWith,
  tapeMeetsArc,
  tapeMeetsLine,
  up,
} from '../bookGeometry';
import { resolvePoints } from '../engine';
import { placeRulerPortion } from '../armholeRuler';
import { onDraft, plateTrace } from '../plateTrace';
import { fairThrough } from '../seams';
import type {
  DraftCtx as GenericDraftCtx,
  DraftPoints as GenericDraftPoints,
  PointDef as GenericPointDef,
} from '../engine';
import { tuned, type SeamTuning } from '../figures';
import {
  CROWN_OVER_BACK_PITCH,
  FRONT_RUN_SHAPER_FROM,
  NOTCH_BEARING,
  FRONT_RUN_SHAPER_TO,
  LAB_SLEEVE_EXAMPLE_MEASURES,
  labSleeveScale,
  type LabSleeveMeasures,
  type LabSleeveScale,
} from './sleeveMeasures';

export type LabSleevePointId =
  | '0' | '1' | '2' | '3' | '3X' | '4' | '5' | '6' | '7'
  | '8' | '9' | '10' | '11' | '12' | '13' | '14' | '4X' | '15' | '16X' | '16' | '16N';

export interface LabSleeveDerived extends LabSleeveScale {
  /** 0 → 3, the crown line: the back pitch line and `CROWN_OVER_BACK_PITCH`, 2in as committed. */
  readonly crownHeight: number;
  /** 1 → 4, *"front pitch to back pitch − ¾""* — the cap's chord, swung onto the back pitch line. */
  readonly capChord: number;
  /** 4 → 8: *"SLEEVE LEN − XBACK + ¼""*. */
  readonly toCuff: number;
  /** What the cap has to come out at: *"Top Sleeve = Front armhole + 1½""*. */
  readonly topSleeve: number;
  /** And what the under sleeve's has to come out at: *"Back armhole + 1"*. The check on `under head`, which is built without it. */
  readonly underSleeve: number;
}

export type DraftCtx = GenericDraftCtx<LabSleevePointId, LabSleeveMeasures, LabSleeveDerived>;
export type PointDef = GenericPointDef<LabSleevePointId, LabSleeveMeasures, LabSleeveDerived>;
export type LabSleevePoints = GenericDraftPoints<LabSleevePointId>;

/** *"9 from 8 = ½" for sleeve hang"* — what makes the sleeve hang forward instead of straight down. */
const SLEEVE_HANG = 0.5;

/** *"12 from 11 = ½""* — the forearm's hollow at the elbow. The second sleeve allows ½ to ⅝. */
const FOREARM_AT_ELBOW = 0.5;

/** *"14 from 13 = 1""* — the hindarm's round at the elbow. The second sleeve allows 1 to 1½. */
const HINDARM_AT_ELBOW = 1;

/** *"includes 1/4" seams in the usual places"* — the step at the under sleeve's back corner is one seam. */
const LAB_SEAM = 0.25;

/** *"6-7 = ¾""* — how far the cap is hollowed inside its own chord at the back pitch line. */

/**
 * Which of the under-head trace's eighteen knots the run is faired through, besides its two
 * ends: every third, starting where the drawn line lies along the 0 line. The knots nearer
 * the ends are left out on purpose — the ends' directions are the seams' and not the
 * drawing's, and a knot within an inch of either fights them (a kept 15 or 16 puts a
 * 0.2-0.7/in step back in). See `labUnderHead`.
 */
const UNDER_HEAD_KEPT_KNOTS: readonly number[] = [4, 7, 10, 13];
const CAP_HOLLOW = 0.75;

export const LAB_SLEEVE_POINTS: readonly PointDef[] = [
  {
    id: '0',
    part: 'frame',
    book: '0-1  front pitch line',
    reading:
      'The origin, and the sheet never says what it is. Read as the **forearm line at the bottom of the scye**: everything on the cap is stepped from it toward the cap, and the whole sleeve length is stepped from it the other way — *"½ 0 to 8"* is written under 11 on the paper, so 0 and 8 are the two ends of the sleeve.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'frame',
    book: '0-1  front pitch line',
    reading:
      'The **front pitch line**, squared across the sleeve, and 1 is where it meets the forearm. The amount is not on this sheet; the second LAB sleeve gives it as *"A from 50 = axis 1 to A"*, measured on the coat from `axis 1`, its chest line. The front pitch is the diagonal from 20 and **20 stands on that line**, so the stand is small — ⅓in as this repo strikes the diagonal, against the tailor\'s *"about ½"*. **1 is the cap\'s forearm corner**: the head is swung from here and the forearm seam runs down from here.',
    resolve: (c) => right(c.p('0'), c.d.pitchStand.front),
  },
  {
    id: '2',
    part: 'frame',
    book: '0-2  back pitch line',
    reading:
      'The **back pitch line**, the same way, and the amount again off the second sleeve: *"51 from 50 = 49 to 50"*. Read as the back pitch\'s own stand above the chest line, which is what makes this step and the one before it one rule: 10 is the back pitch and it sits at half the depth of scye, 4½in at a 36in chest. 49 and 50 are on paper this repo does not have, so this is a reading — the module\'s open list. 4 sits on this line and so do 5, 6 and 7, which is the order the paper draws them in.',
    resolve: (c) => right(c.p('0'), c.d.pitchStand.back),
  },
  {
    id: '3',
    part: 'frame',
    book: 'crown height',
    reading:
      'The **crown line**, and this sheet loses the amount — the row is those two words and nothing else. Taken from the second LAB sleeve, which squares its crown across to the vertical through **52**; 47 is on the missing paper, so what is drafted is the gap between this line and the back pitch line. That gap is the slider `crownOverBackPitch`, committed at 2in, and the cap sheet draws it at 1.67in measured against its own chord.',
    resolve: (c) => right(c.p('0'), c.d.crownHeight),
  },
  {
    id: '4',
    part: 'cap',
    book: '0-4  front pitch to back pitch - 3/4',
    reading:
      'The **cap\'s hindarm corner**. The armhole measured from pitch to pitch over the shoulder, less ¾in, swung onto the back pitch line. **Swung from 1, not from 0** — the second sleeve writes the same step as *"D from A"*, and A is its 1; a pitch-to-pitch measure has a pitch at each end. The paper draws the chord and letters it along its length.',
    resolve: (c) => tapeMeetsLine(c.p('1'), c.d.capChord, c.p('2'), up(c.p('2'), 1), up(c.p('2'), 10)),
  },
  {
    id: '5',
    part: 'cap',
    book: '4-5  midway 4-2 minus 1/4"',
    reading:
      'Stepped **from 4**, half of 4 to 2 **less** a quarter inch, so 5 stands that quarter inch on 4\'s side of the midpoint. The second LAB sleeve writes the step out in full — *"53 from D = half of D to 51 less ¼"* — and the distance it names is the one from D. The crown is squared across from here, so this is what sets the crown\'s position across the sleeve: a quarter inch back of half the width, toward the hindarm.',
    resolve: (c) => along(c.p('4'), c.p('2'), dist(c.p('4'), c.p('2')) / 2 - 0.25),
  },
  {
    id: '3X',
    part: 'cap',
    book: 'square up to find 3X',
    reading:
      'The **crown of the cap**: squared from 5 across to the crown line. Squared *up* on the paper is along the sleeve here, the draft lying on its side.',
    resolve: (c) => at(c.p('3').x, c.p('5').y),
  },
  {
    id: '6',
    part: 'cap',
    book: 'draw a line from 3X to 1. 6 is on axis 2',
    reading:
      'Where the crown\'s chord back to the cap\'s forearm corner crosses the **back pitch line** — *"axis 2"* being that line, 2 standing on it. A construction point: the cap passes ¾in inside it, at 7.',
    resolve: (c) =>
      rayMeetsLine(c.p('3X'), { x: c.p('1').x - c.p('3X').x, y: c.p('1').y - c.p('3X').y }, c.p('2'), up(c.p('2'), 1)),
  },
  {
    id: '7',
    part: 'cap',
    book: '6-7  3/4"',
    reading:
      '¾in from 6 **toward 2**, so the cap is hollowed that much inside its own chord where it crosses the back pitch line. The paper writes the ¾ between the two ticks and draws the head through 7; the direction is the plate\'s, which is what a plate is evidence for.',
    resolve: (c) => down(c.p('6'), CAP_HOLLOW),
  },
  {
    id: '8',
    part: 'length',
    book: '8-4 =  SLEEVE LEN - XBACK + 1/4"',
    reading:
      'The far end of the sleeve, on the forearm line: the length measure with the across-back deducted, swung from the cap\'s hindarm corner. Written along the bottom of the paper, with `24 1/2` pencilled beside the line — which is the figure at a 32¼in sleeve and the table\'s 8in across-back. **8 is a construction point, not a corner**: the cuff\'s own forearm corner is 9.',
    resolve: (c) => tapeMeetsLine(c.p('4'), c.d.toCuff, c.p('0'), c.p('1'), left(c.p('0'), 10)),
  },
  {
    id: '9',
    part: 'length',
    book: '9 from 8   1/2" for sleeve hang',
    reading:
      'Half an inch **across** the sleeve from 8, toward the hindarm — the cuff\'s forearm corner. That half inch is the whole of this draft\'s forward hang: the forearm edge finishes inside its own construction line and the sleeve turns forward on the arm.',
    resolve: (c) => up(c.p('8'), SLEEVE_HANG),
  },
  {
    id: '10',
    part: 'length',
    book: '10 from 9   pivot from 4 to 8 the cuff width   |   1/4 Scale + 1/2" + 2 seams',
    reading:
      'The cuff\'s hindarm corner: the cuff width measured from 9, landing on the swing the paper names — *"pivot from 4, 9 to 10"*. **A pivot keeps its radius**, so 4 → 10 is 4 → 9 and nothing is added to it. The second LAB sleeve\'s *"measure from C to E and make from C + ¾""* adds three quarters, but it adds them about **C**, a point this repo cannot place; taken about 4 as well they are not the same step. Cuff width is ¼ scale + ½in and two seams: 5½in at a 36in chest, so an 11in cuff.',
    resolve: (c) => tapeMeetsArc(c.p('9'), c.d.cuffWidth, c.p('4'), c.p('9'), up(c.p('9'), 10)),
  },
  {
    id: '11',
    part: 'elbow',
    book: '1/2 0 TO 8',
    reading:
      'The **elbow**, halfway along the sleeve — written on the paper under its tick. **The mark is made on the 0 → 9 line, not on the 0 → 8 one**: the plate draws both, converging toward the cap and a quarter inch apart at this station, and puts 11 on the upper. Halving 0 → 9 is the same halving — 8 and 9 stand on one plumb — so the sheet\'s own words hold and the point lands where it is drawn. The second sheet says the same thing outright: *"56 = ½ of E to A. Square across from A to E line"*, E to A being the line the forearm runs between. The `sleeve` tab has this as *"11 from 1 = half 1 to 9"*, which is the transcription drifting.',
    resolve: (c) => halfway(c.p('0'), c.p('9')),
  },
  {
    id: '12',
    part: 'elbow',
    book: '12 from 11   1/2"',
    reading:
      'Half an inch across from 11, toward the hindarm — and 11 stands on the 0 → 9 line, so the half inch is the hollow of the forearm seam measured from the line it runs between, not from the construction line below it. The plate\'s two ticks are 0.49in apart. Taken from the 0 → 8 line instead the seam is hollowed a quarter of an inch, half what the sheet gives it.',
    resolve: (c) => up(c.p('11'), FOREARM_AT_ELBOW),
  },
  {
    id: '13',
    part: 'elbow',
    book: '13  on line 4 to 10',
    reading:
      'Where the elbow line — squared across from 11 — crosses the hindarm construction line. A point on a guide, not on the edge: the hindarm passes an inch outside it, at 14.',
    resolve: (c) => rayMeetsLine(c.p('11'), { x: 0, y: 1 }, c.p('4'), c.p('10')),
  },
  {
    id: '14',
    part: 'elbow',
    book: '14 from 13   1"',
    reading:
      'An inch further across, and **this is the hindarm edge** — the elbow\'s round. The paper writes the 1" between the two ticks on the elbow line. The second LAB sleeve allows 1 to 1½in here.',
    resolve: (c) => up(c.p('13'), HINDARM_AT_ELBOW),
  },
  {
    id: '4X',
    part: 'under sleeve',
    book: 'BACK PITCH TO FRONT - 1 1/4"   4X',
    reading:
      'A tick **on the chord 1 → 4, 1¼in back from 4 toward the front pitch** — the sheet writes the figure beside the tick and an arrow from the tick to the label. On the cap photograph the tick stands 0.14 of the chord\'s length from 4, and 1¼ over the drafted chord is 0.13; read as ½in from 4 it would stand 0.05. So 4X fixes the radius the under sleeve\'s top corner is swung at: 1 → 4 less 1¼, the top sleeve\'s own swing less ¾ and then 1¼ more. **It is on the paper only** — the `sleeve` tab stops at a bare `15`.',
    resolve: (c) => along(c.p('4'), c.p('1'), 1.25),
  },
  {
    id: '15',
    part: 'under sleeve',
    book: '15',
    reading:
      'Where the swing from 1 through 4X **crosses the back pitch line**, 0.15in short of the corner 16X along the arc. The tailor names what the marks at 15 and 16 are: *"we have similar notches signifying the seam allowance as for the mtoc sleeve"* — the pencilled strokes from 15 to 16 and the short line through 16 are the SEAM-ALLOWANCE V at the under sleeve\'s back corner, the mark MTOC Vol. II\'s UT and the Tailor & Cutter\'s SU draw, and 15 is its other end on the back pitch line. A mark, not a corner.',
    resolve: (c) => tapeMeetsLine(c.p('1'), dist(c.p('1'), c.p('4X')), c.p('2'), up(c.p('2'), 1), up(c.p('2'), 10)),
  },
  {
    id: '16X',
    part: 'under sleeve',
    book: '16',
    reading:
      '**This repo\'s id, not the sheet\'s:** the under sleeve\'s hindarm CUT corner — where the swing from 1 through 4X meets **the top sleeve\'s hindarm pivoted about the cuff corner 10**, the arc about 10 through 4. The tailor\'s own method, stated on MTOC\'s sleeve: *"using the topsleeve as a shaper, pivoting from 15 to find 19"* — there 15 is the cuff corner and 19 the under sleeve\'s top. The swing\'s arc is pencilled over its last half inch on the paper, and two things on it say the corner is not simply the swing\'s crossing with the back pitch line: the mark is pencilled a quarter of an inch BEYOND that line toward the cap, where 15 is on it, and it stands 1.5in below 4 measured against the sheet\'s own 0 → 2 (0.32 of it, against 0.32 for a 1¼in shorter swing and 0.13 for a ½in one). The under hindarm is the top\'s swung about 10 to end here, so the two hindarms are one length and 4 lands here when the seam is closed. The chord 1 → 16X is the back armhole exactly, at every size. **The pivot is a reading, not a sentence**: on the tailor\'s list.',
    resolve: (c) => tapeMeetsArc(c.p('1'), dist(c.p('1'), c.p('4X')), c.p('10'), c.p('4'), c.p('2')),
  },
  {
    id: '16',
    part: 'under sleeve',
    book: '16',
    reading:
      'The **apex of the seam-allowance V at the under sleeve\'s back corner, and where its head starts** — the tailor: *"16 is the top of the triangle"*, and *"we have similar notches signifying the seam allowance as for the mtoc sleeve"*. The V the two engraved two-piece sleeves here draw at the same corner: a ¼in STEP from the cut corner 16X, leaving at `notchBearing` off the hindarm produced — toward the head and into the sleeve — to this apex, which is in the outline; and a ¼in TICK from here back to the hindarm\'s line produced, at 16N, which is a mark. At the 39° both plates draw the apex stands 0.16in inside the hindarm\'s line, which is near enough the *"hindarm 1 seam in"* the tailor reads the short line through 16 as. The bearing is guessed — the sheet pencils the V and gives no angle — and is a slider.',
    resolve: (c) => notchAt16X(c).apex,
  },
  {
    id: '16N',
    part: 'under sleeve',
    book: '16',
    reading:
      '**This repo\'s id, not the sheet\'s:** the end of the notch\'s **tick** — on the under hindarm\'s line produced past 16X, where the V\'s second leg, ¼in from the apex 16, comes back to it. A mark, not an edge. MTOC Vol. II\'s UTN.',
    resolve: (c) => notchAt16X(c).tick,
  },
];

/** *"includes 1/4" seams in the usual places"* — the notch's two legs are one seam each. */
const NOTCH = LAB_SEAM;

/**
 * The under hindarm's direction **produced past its corner** toward the head, as a unit
 * vector: the top's hindarm leaving 4 toward 10, reversed, and swung about 10 the way the
 * under hindarm is (`labSleeveEdges`). Off the same `fitThrough` the edge is drawn with.
 */
function underHindarmProduced(c: DraftCtx): Point {
  const p4 = c.p('4');
  const leaves4 = startTangent(p4, fitThrough([p4, c.p('14'), c.p('10')]));
  const v = swing(c.p('10'), p4, c.p('16X'), { x: -leaves4.x, y: -leaves4.y });
  const n = Math.hypot(v.x, v.y);
  return { x: v.x / n, y: v.y / n };
}

/**
 * The notch's V at 16X — MTOC Vol. II's `notchV`, on this corner: the **apex** `NOTCH` from
 * the corner at `notchBearing` off the hindarm produced (`along`), toward the head and into
 * the sleeve (`inward`, toward the forearm), where the head starts; and the **tick's end**
 * on the hindarm produced, where the second leg, also `NOTCH` long, comes back to it.
 */
function notchAt16X(c: DraftCtx): { apex: Point; tick: Point } {
  const corner = c.p('16X');
  const along = underHindarmProduced(c);
  const inward = { x: along.y, y: -along.x };
  const rad = (tuned(NOTCH_BEARING, c.t) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    apex: { x: corner.x + NOTCH * (cos * along.x + sin * inward.x), y: corner.y + NOTCH * (cos * along.y + sin * inward.y) },
    tick: { x: corner.x + 2 * NOTCH * cos * along.x, y: corner.y + 2 * NOTCH * cos * along.y },
  };
}

/**
 * **The head, 1 → 7 → 3X → 4, and the two things that shape it.**
 *
 * Through the four points the notes put on it, and through nothing else. What the notes do
 * not say is how it leaves either corner — and a run with both ends free takes each end
 * along its own chord, which reads the crown as a nose and the hindarm corner as a 67°
 * kink. Neither is a sleeve head. The crown and the hindarm end are
 * settled by construction rather than by a figure, and the forearm end is left to the run:
 *
 * - **The front run is the tailor's armhole shaper, laid between 1 and 7.** The sheet's
 *   *"draw a line from 3X to 1"* is there to find 6 — *"6 is on axis 2"* — and is not the
 *   head's direction; the sheet's own drawn head is straight from 1 to 7. The tailor laid
 *   portion 12.57–18.40 of the shaper between the two on the Shaper page, and it is a
 *   HOLLOW: it leaves 1 at 62° to the forearm line, arrives at 7 at 19°, and stands 0.38in
 *   on the piece's side of the straight line — *"steeper, from 7 heading towards 0 before
 *   curving out to 1"*, read from 7 downward. Scale 0.836, against the morning coat's 0.82.
 * - **At the crown the head is tangent to the crown line.** That line is as far along the
 *   sleeve as the head reaches, so the head touches it and does not cross it — which is
 *   what *"square up to find 3X"* puts there.
 * - **From the crown to 4 there is then exactly one arc**: tangent to the crown line at 3X
 *   and through 4. Its radius falls out of the two, `(a² + b²) / 2a` for a the step back
 *   along the sleeve and b the step across it, and nothing is chosen.
 *
 * The plate agrees at the back: that arc stands **0.53in** outside its own chord where the
 * drawn head measures about 0.6, and it turns **40.7°** into the hindarm where the drawn
 * head turns about 38 — a distance and a direction off the same photograph, neither asked
 * to be better than it is.
 *
 * Two spans, because the crown is where the description changes hands: 1 → 7 → 3X is drawn
 * through its points, 3X → 4 is that arc.
 */
export function labSleeveHead(p: LabSleevePoints, t?: SeamTuning): Path {
  return {
    start: { ...p['1'] },
    segments: [
      ...frontRunAndCrown(p, tuned(FRONT_RUN_SHAPER_FROM, t), tuned(FRONT_RUN_SHAPER_TO, t)),
      ...roundIntoHindarm(p['3X'], p['4']),
    ],
  };
}

/**
 * 1 → 7 → 3X: **the front run, then the round into the crown.**
 *
 * The front run is a portion of the tailor's armhole shaper laid between 1 and 7 — their
 * own lay, `FRONT_RUN_SHAPER_FROM`/`_TO` — a hollow that leaves 1 steeply and arrives at 7
 * nearly along the sleeve. The round from 7 takes that arrival direction and turns
 * progressively to touch the crown line at 3X: a clothoid with a pinch, starting from no
 * curvature (the shaper is all but straight where it reaches 7), since a plain one cannot
 * start that gently and arrive plumb over this chord without an S. So the head changes
 * sign once, at 7 — hollow below it, round above — which is what a sleeve head does.
 */
function frontRunAndCrown(p: LabSleevePoints, shaperFrom: number, shaperTo: number): Segment[] {
  const lay = placeRulerPortion(shaperFrom, shaperTo, p['1'], p['7'], false);
  const at7 = endTangent(p['1'], lay.segments);
  const round = shapeBetween(p['7'], p['3X'], [
    { kind: 'tangent', end: 'start', dir: at7 },
    { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } },
    { kind: 'curvature', end: 'start', kappa: 0 },
  ]);
  if (!round.report.converged) throw new Error('frontRunAndCrown: the round from 7 to the crown did not solve');
  return [...lay.segments, ...round.segments];
}

/** The realised scale of the front run's shaper lay — one shaper, one size, so it should sit near the morning coat's 0.82. */
export function frontRunShaperScale(p: LabSleevePoints, t?: SeamTuning): number {
  return placeRulerPortion(tuned(FRONT_RUN_SHAPER_FROM, t), tuned(FRONT_RUN_SHAPER_TO, t), p['1'], p['7'], false).scale;
}

/**
 * The arc tangent to the crown line at the crown and through the hindarm corner.
 *
 * `crown` sits on the crown line, which runs across the sleeve, so the circle's centre is
 * level with it and `radius` back along the sleeve. Solving |centre − corner| = radius for
 * that one unknown is the whole of it.
 */
export function roundIntoHindarm(crown: Point, corner: Point): Segment[] {
  const back = crown.x - corner.x;
  const across = corner.y - crown.y;
  if (back < 1e-6) throw new Error('roundIntoHindarm: the crown does not stand beyond the corner, so no arc closes');
  const radius = (back * back + across * across) / (2 * back);
  const centre = { x: crown.x - radius, y: crown.y };
  // Tangent at the corner: square to the radius there, taken the way the head is travelling.
  const arm = { x: corner.x - centre.x, y: corner.y - centre.y };
  const run = shapeBetween(crown, corner, [
    { kind: 'tangent', end: 'start', dir: { x: 0, y: 1 } },
    { kind: 'tangent', end: 'end', dir: { x: -arm.y, y: arm.x } },
  ]);
  if (!run.report.converged) throw new Error('roundIntoHindarm: the arc did not solve');
  return run.segments;
}

/**
 * The edges both sleeves are cut on, off the resolved points.
 *
 * The top sleeve's four are the sheet's: cap 1 → 4, hindarm 4 → 14 → 10, cuff 10 → 9,
 * forearm 1 → 12 → 9. The under sleeve shares the forearm with it — the paper rules no
 * second forearm line, and the tailor confirms it: *"most english sleeves dont do a false
 * forearm"*, where MTOC's and the Tailor & Cutter's both draw the under half's an inch
 * inside the top's — and has three edges of its own:
 *
 * - **`under hindarm`, 16X → 10: the top's hindarm swung about 10** until 4 lands on 16X —
 *   and **`under step`, 16 → 16X**, the first leg of the seam-allowance V the sheet draws
 *   at that corner (*"16 is the top of the triangle"*): ¼in from the apex back to the cut
 *   corner, at `notchBearing` off the hindarm produced. The tick 16 → 16N is the V's
 *   other leg and is a mark. The tailor's own method (*"using the topsleeve as a shaper,
 *   pivoting from 15 to find 19"*), and what the reading of 16X says the sheet did. A
 *   pivot keeps every control point's distance from 10, so the two hindarms are one shape
 *   and one length and meet at the cuff.
 * - **`hem` and `under hem`, 10 → 9, each SQUARED TO ITS OWN HINDARM at 10** — the tailor's
 *   instruction, *"square the hind cuff"* — and running out straight into 9; see `squaredCuff`
 *   for why the forearm end is not squared too. The sheet's
 *   cuff is the plain line 9 → 10, a chord of the arc about 4 and square to nothing, so
 *   sewn it turned 5.8° at the hindarm seam; squared on each piece the two cuffs meet
 *   there in one line, and differ from each other only by the 3.5° the hindarms do at 10.
 * - **`under head`, 1 → 16: the hollow under the arm**, and the one run in the two sleeves
 *   with no drawn line and no figure. What it does have is two sewn corners, and a sleeve
 *   head goes round an arm that does not know where the seams are — so at each corner
 *   the under head is made to CONTINUE the top's cap across the seam. At 1 the cap's
 *   arriving direction is carried on and reflected in the forearm, the seam the two
 *   pieces open about; at 16 it is carried on past 4, reflected in the hindarm, and swung
 *   about 10 with the rest of the under hindarm. Two tangents, a clothoid's two freedoms:
 *   no depth is chosen, and the head's length is the check (*"Back armhole + 1"*) — which
 *   it meets within a quarter of an inch, with nothing in the construction told that
 *   figure. The chord 1 → 16 is the back armhole exactly, at every size: 1 → 4 is the
 *   front armhole less ¾, 4X takes 1¼ more off, and the front armhole is the back plus 2.
 */
export function labSleeveEdges(p: LabSleevePoints, t?: SeamTuning): Readonly<Record<string, Path>> {
  const cap = labSleeveHead(p, t);
  const hindarm: Path = { start: { ...p['4'] }, segments: fitThrough([p['4'], p['14'], p['10']]) };
  const forearm: Path = { start: { ...p['1'] }, segments: fitThrough([p['1'], p['12'], p['9']]) };
  const underHindarm: Path = { start: { ...p['16X'] }, segments: swungAbout(p['10'], p['4'], p['16X'], hindarm.segments) };
  return {
    cap,
    hindarm,
    hem: squaredCuff(p, hindarm),
    forearm,
    'under head': labUnderHead(p, cap, hindarm, forearm),
    'under hindarm': underHindarm,
    'under hem': squaredCuff(p, underHindarm),
    // The notch's first leg at the back corner: the apex 16 back out to the cut corner
    // 16X. A jog, not a seam; it carries no allowance of its own.
    'under step': { start: { ...p['16'] }, segments: [{ kind: 'line', to: { ...p['16X'] } }] },
  };
}

/**
 * 10 → 9, leaving 10 square to the hindarm it closes and running out straight into 9.
 *
 * Square at the hindarm only. The sheet's own cuff, the ruled line 9 → 10, already meets
 * the top's hindarm at 91° — and the forearm at 102°, because 10 stands 1¼in nearer the
 * cuff end than 9 (the hindarm is the longer seam). Squaring the forearm end as well with
 * both corners where the sheet puts them forces an S that bows 0.16in INTO the sleeve,
 * which the tailor saw and did not expect; squaring it honestly moves a corner by over an
 * inch — 10 up the hindarm by 1.12in (cuff 5.60 for 5.50) or 9 out past the forearm's end —
 * and which, if either, is on the module's open list.
 */
function squaredCuff(p: LabSleevePoints, hindarm: Path): Path {
  const h = endTangent(hindarm.start, hindarm.segments);
  // Square to the hindarm, on the forearm's side of it.
  const run = shapeBetween(p['10'], p['9'], [
    { kind: 'tangent', end: 'start', dir: { x: -h.y, y: h.x } },
    { kind: 'flat', end: 'end' },
  ]);
  if (!run.report.converged) throw new Error('squaredCuff: the cuff did not solve between 10 and 9');
  return { start: { ...p['10'] }, segments: run.segments };
}

/** The direction `a` → `b`, given at length `len`. */
export function alongAt(a: Point, b: Point, len: number): Point {
  const n = dist(a, b);
  return { x: ((b.x - a.x) / n) * len, y: ((b.y - a.y) / n) * len };
}

/** The same swing about `pivot` that carries `from` to `to`, applied to every control point of a run. */
export function swungAbout(pivot: Point, from: Point, to: Point, segments: readonly Segment[]): Segment[] {
  const map = (q: Point): Point => sweptWith(pivot, from, to, q);
  return segments.map((s): Segment =>
    s.kind === 'line' ? { kind: 'line', to: map(s.to) } : { kind: 'cubic', c1: map(s.c1), c2: map(s.c2), to: map(s.to) },
  );
}

/** `v` reflected in a line along `axis`. */
function reflectIn(v: Point, axis: Point): Point {
  const n = Math.hypot(axis.x, axis.y);
  const ux = axis.x / n;
  const uy = axis.y / n;
  const d = v.x * ux + v.y * uy;
  return { x: 2 * d * ux - v.x, y: 2 * d * uy - v.y };
}

/**
 * 1 → 16, the under sleeve's head — see `labSleeveEdges`. The sheet's own drawn line,
 * scaled between the draft's 1 and 16 (`docs/sources/lab/sleeve/under-head-trace.json`),
 * with each end's direction taken from the top cap: continued across the seam and brought
 * back into the drafted (overlapping) position — reflected in the seam, and at the hindarm
 * end swung about 10 as well. The body of the run is the drawing; the ends are the seams'.
 *
 * **Faired through four of the trace's knots, not splined through all eighteen.** The
 * trace was read by eye off a photograph, ±3px a knot, and a Catmull-Rom through every one
 * draws each of those wobbles as a bend: the comb stepped 1.2/in at its worst and changed
 * sign seven times. Clothoid spans through the kept knots with no curvature step between
 * them (`fairThrough`) step 0.05/in, change sign once at the drawn line's own inflection,
 * and stray 0.08in from the trace at the furthest — the ladies' sleeve's head is drawn the
 * same way, for the same reason.
 */
export function labUnderHead(p: LabSleevePoints, cap: Path, hindarm: Path, forearm: Path): Path {
  // At 1 the cap is walked 4 -> 1, so it arrives travelling against its own start tangent.
  const capLeaves1 = startTangent(cap.start, cap.segments);
  const arrivesAt1 = { x: -capLeaves1.x, y: -capLeaves1.y };
  const leaves1 = reflectIn(arrivesAt1, startTangent(forearm.start, forearm.segments));
  // At 4 the cap arrives on its end tangent; past the seam it continues, reflected in the
  // hindarm, and the whole under piece then swings about 10 to lie where it is drafted.
  const arrivesAt4 = endTangent(cap.start, cap.segments);
  const offHindarm = reflectIn(arrivesAt4, startTangent(hindarm.start, hindarm.segments));
  const leaves16 = swing(p['10'], p['4'], p['16X'], offHindarm);
  const drawn = onDraft(plateTrace(underHeadTrace, ['1', '16']), (id) => p[id]);
  const knots = [0, ...UNDER_HEAD_KEPT_KNOTS, drawn.length - 1].map((i) => ({ ...drawn[i]! }));
  return { start: { ...p['1'] }, segments: fairThrough(knots, { start: leaves1, end: { x: -leaves16.x, y: -leaves16.y } }) };
}

/** A direction turned by the swing about `pivot` that carries `from` to `to`. */
function swing(pivot: Point, from: Point, to: Point, v: Point): Point {
  const o = sweptWith(pivot, from, to, pivot);
  const q = sweptWith(pivot, from, to, { x: pivot.x + v.x, y: pivot.y + v.y });
  return { x: q.x - o.x, y: q.y - o.y };
}

export function draftLabSleeve(
  m: LabSleeveMeasures = LAB_SLEEVE_EXAMPLE_MEASURES,
  t?: SeamTuning,
): { points: LabSleevePoints; d: LabSleeveDerived } {
  const base = labSleeveScale(m, t);
  const partial: Omit<LabSleeveDerived, 'crownHeight'> = {
    ...base,
    capChord: base.armhole.front - 0.75,
    toCuff: m.sleeveLength - base.xBack + 0.25,
    topSleeve: base.armhole.front + 1.5,
    underSleeve: base.armhole.back + 1,
  };
  const d: LabSleeveDerived = {
    ...partial,
    crownHeight: base.pitchStand.back + tuned(CROWN_OVER_BACK_PITCH, t),
  };
  return { points: resolvePoints(LAB_SLEEVE_POINTS, m, d, 'draftLabSleeve', t), d };
}
