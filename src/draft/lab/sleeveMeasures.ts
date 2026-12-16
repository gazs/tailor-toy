/**
 * What both **LAB sleeves** are measured from — one body figure, and the rest taken on
 * the coat's own armhole.
 *
 * ---------------------------------------------------------------------------
 * FOUR MEASURES, AND ONLY ONE OF THEM IS NEW
 * ---------------------------------------------------------------------------
 * The three the lounge takes (`labMeasures.ts`) plus a **sleeve length**. Everything
 * else either comes off the table — the across-back, which is deducted from that length
 * — or is measured on the drafted armhole, which is the whole method:
 *
 * > Front Arm hole = ½" Arm hole circumference net + 1"
 * > Top Sleeve = Front armhole (1, 2, 3 to 4) + 1 ½". Scale up & down from 40 chest
 * > Under Sleeve: Back armhole (4 to 1) + 1. Scale up & down from 40 chest. Ease should
 * > be evenly distributed.
 *
 * (`docs/sources/lab/sleeve/calculations.png`, and the `sleeve` tab repeats all three.)
 *
 * So the armhole is divided in two at a pair of pitch marks — 1 at the front pitch, 4 at
 * the back — and the **front armhole is a formula rather than a walk**: half the armhole
 * and an inch. The back is what is left, half the armhole *less* an inch. The tailor's
 * own worked figures are pencilled in the margin of `draft-0-16.jpg`, and they are that
 * arithmetic exactly: **20, 11, 9, and 9 + 11 = 20**.
 *
 * ---------------------------------------------------------------------------
 * NET, AND THIS DRAFT'S ARMHOLE IS THE CUT LINE
 * ---------------------------------------------------------------------------
 * *"½ Arm hole circumference **net**"*. LAB's lounge is drafted with *"1/4" seams in the
 * usual places"*, so every line this repo has for it — the armhole included — is the
 * line the cloth is **cut** on, and the finished hole is a quarter inch bigger all round
 * than the drawn one. Round a hole of this size that is about 1½in of difference, which
 * is three quarters of an inch on the front armhole and the same again on the sleeve
 * head, so it is not a rounding.
 *
 * `ARMHOLE_NET` is that difference, declared rather than chosen: at 0 the armhole is
 * measured on the drafted line, and the coat's own 18.7in stands. It ships at 0 because
 * that is the number this repo has actually drawn and can be checked; the tailor's
 * pencilled 20 is what the other end of the range looks like.
 */

import type { Point } from '../../geom/types';
import { alongBisector } from '../bookGeometry';
import type { SeamFigure, SeamTuning } from '../figures';
import { tuned } from '../figures';
import { positiveMeasureProblems } from '../measures';
import { sample } from '../plateTrace';
import {
  LAB_JACKET_EXAMPLE_MEASURES,
  labJacketDerived,
  type LabJacketDerived,
  type LabJacketMeasures,
} from './labMeasures';
import { draftLabJacket } from './loungeJacket';
import { draftLabJacketPieces, labScyeLength } from './loungeJacketPieces';

/** The lounge's three, and the sleeve's own length. */
export interface LabSleeveMeasures extends LabJacketMeasures {
  /**
   * Sleeve length, as this house takes it: the across-back is deducted from it, so it is
   * measured from the **centre back** rather than from the shoulder.
   *
   * *"8-4 = SLEEVE LEN − XBACK + 1/4""* — written along the bottom of `draft-0-16.jpg`,
   * with `24 1/2` pencilled beside the line it places. The table's across-back at a 36in
   * chest is 8in, so the sheet was drafted on 32¼in and that is the figure used here.
   */
  readonly sleeveLength: number;
}

export const LAB_SLEEVE_EXAMPLE_MEASURES: LabSleeveMeasures = {
  ...LAB_JACKET_EXAMPLE_MEASURES,
  sleeveLength: 32.25,
};

export function validateLabSleeve(m: LabSleeveMeasures): string[] {
  return positiveMeasureProblems(m);
}

/**
 * How much longer the **net** armhole is than the drafted one — the quarter inch of
 * turning, all the way round.
 *
 * Nothing in the notes states it; what they state is that the armhole figure wanted is
 * the net one and that the draft carries ¼in seams. Both cannot be true of one line.
 * Committed at **0** — the armhole this repo has drawn, 18.7in — with the range going up
 * to the 1½in a quarter inch of offset is worth round a hole this size, which lands on
 * the tailor's own pencilled 20.
 */
export const ARMHOLE_NET: SeamFigure = {
  key: 'armholeNet',
  label: 'Net armhole over the drafted one',
  value: 0,
  min: 0,
  max: 2,
  step: 0.05,
  unit: 'in',
  basis: 'guessed',
  why: 'The calculations page asks for the armhole "net"; the lounge is drafted to the CUT line. A ¼in turning taken all the way round a hole of 18.7in is worth about 1½in, and the tailor\'s own margin note works a 20in armhole',
};

/**
 * How far the **crown line** stands beyond the back pitch line.
 *
 * The one figure in the frame the first sheet loses — its row reads *"crown height"* and
 * nothing else — and the second sheet gives as *"52 from 50 = 49 to 47"*, a step between
 * marks on paper this repo does not have. Every other station on that frame is a height
 * measured on the coat; 47 is the one this repo cannot place, so what is drafted is the
 * **gap** rather than the height, and it is this figure.
 *
 * **Nothing derives it.** Three ends bear on it, 0.71in apart:
 *
 * - **2in**, where it is committed, leaves the first sheet's head 0.97in over what the
 *   calculations page allows it, and the second sheet's 0.76in;
 * - **1.67in** is what the cap sheet draws the gap at, measured against its own chord —
 *   and a photograph is not evidence for a distance, so it is a corroboration and not a
 *   reading;
 * - **1.29in** is what closes the first sheet's cap check exactly, and 1.44in the
 *   second's.
 *
 * Which of the three the tailor wants is on the module's open list.
 */
export const CROWN_OVER_BACK_PITCH: SeamFigure = {
  key: 'crownOverBackPitch',
  label: 'Crown beyond the back pitch line',
  value: 2,
  min: 0.25,
  max: 3.5,
  step: 0.05,
  unit: 'in',
  basis: 'guessed',
  why: 'The second sheet steps its crown line to 47, which is on paper this repo does not have, so the gap is drafted rather than the height. Nothing derives the 2in; the cap sheet draws the gap at 1.67in and the page\'s own cap rule closes at 1.29in.',
};

/**
 * **The front run of the top sleeve's head, 1 → 7, is a portion of the tailor's armhole
 * shaper** — laid by the tailor on the Shaper page and saved beside the plate
 * (`docs/sources/lab/sleeve/shaper-portions.json`, "topscye curve (suggestion)"): portion
 * 12.57–18.40 of the ruler, its front side from 3in past the underarm to 0.87in short of
 * the front end, not turned over, at a realised scale of 0.836 — the morning coat's two
 * scye portions sit at 0.82, which is what one shaper at one size looks like.
 *
 * What it says about the shape, which nothing else here did: the front run leaves 1 at 62°
 * to the forearm line and arrives at 7 at 19°, lying 0.38in on the piece's side of the
 * straight line 1 → 7 — a HOLLOW, the front scye's own, where the sheet draws a straight
 * line and the first correction here put a bulge. It is the tailor's *"steeper, from 7
 * heading towards 0 before curving out to 1"* read the right way round: from 7 the run heads
 * flat along the sleeve, then drops steeply into the front pitch.
 *
 * Where the shaper is cut is the only thing free once 1 and 7 are drafted; the two ends are
 * the figures, read off the tailor's own lay.
 */
export const FRONT_RUN_SHAPER_FROM: SeamFigure = {
  key: 'frontRunShaperFrom',
  label: 'the front run: the shaper cut at, 1 end',
  value: 12.57,
  min: 10.5,
  max: 15,
  step: 0.05,
  unit: 'in',
  basis: 'read',
  why: 'The tailor\'s own lay on the Shaper page, "topscye curve (suggestion)": portion 12.57–18.40 of the armhole shaper between 1 and 7, not turned over, at scale 0.836. The front side of the ruler, from 3in past its underarm',
};

export const FRONT_RUN_SHAPER_TO: SeamFigure = {
  key: 'frontRunShaperTo',
  label: 'the front run: the shaper cut at, 7 end',
  value: 18.4,
  min: 16,
  max: 19.25,
  step: 0.05,
  unit: 'in',
  basis: 'read',
  why: 'The other end of the same lay, 0.87in short of the ruler\'s front end. Cut further toward the end and the run arrives at 7 flatter and hollows deeper',
};

/**
 * The notch's V at the under sleeve's back corner: the step's bearing off the hindarm
 * produced. **Guessed** — the sheet draws the strokes at 15 and 16 and gives no angle.
 * 39° is what the two engraved sleeves here draw (`mtoc2/sleeve.ts#notchBearing`, the
 * Tailor & Cutter's `underStepBearing`), and the tailor asks for the same V.
 */
export const NOTCH_BEARING: SeamFigure = {
  key: 'notchBearing',
  label: 'Notch step at 16, bearing off the hindarm produced',
  value: 39,
  min: 0,
  max: 90,
  step: 1,
  unit: 'deg',
  basis: 'guessed',
  why: 'The sheet pencils the V and gives no angle. 39° is the bearing both engraved two-piece sleeves here draw their V at; 90° would be Vol. I\'s plain step, square to the seam, and 0° would run the head straight out of the hindarm\'s end',
};

export interface LabSleeveArmhole {
  /** What the coat's three scye edges measure as drawn. */
  readonly drafted: number;
  /** …plus `ARMHOLE_NET`. What the two formulas below are taken on. */
  readonly net: number;
  /** *"½ Arm hole circumference net + 1""* — the part the top sleeve fills. */
  readonly front: number;
  /** What is left of it: half the armhole less an inch. The under sleeve's. */
  readonly back: number;
}

export function labSleeveArmhole(m: LabJacketMeasures, t?: SeamTuning): LabSleeveArmhole {
  const drafted = labScyeLength(m).total;
  const net = drafted + tuned(ARMHOLE_NET, t);
  return { drafted, net, front: net / 2 + 1, back: net / 2 - 1 };
}

/**
 * The **pitch marks on the coat**, which is where the two armhole figures above are
 * divided and where this sleeve is hung.
 *
 * Neither is in the notes. Both are the tailor's, asked and answered: *"front is diagonal
 * from 20, not 21. back is 10."*
 *
 * - **Back pitch: point 10**, which the back scye is already run through — *"connect
 *   13 - 10 - S"*. Nothing to find.
 * - **Front pitch: the diagonal from 20.** 20 is the corner the front of the scye is set
 *   out from, with the chest line running back from it to 39 and the vertical running up
 *   to 21; the diagonal is that corner's own bisector, and the pitch is where it strikes
 *   the drawn scye. No distance is given and none is needed — the crossing places it.
 *   **21 is not the pitch**, which is the point of the tailor's "not 21": 21 is the
 *   armhole's frontmost point, squared an inch up from 20, and the scye is run *through*
 *   it.
 *
 * What they buy is a check rather than a construction: walk the armhole from one to the
 * other over the shoulder and the answer should be the *"½ armhole + 1""* the front
 * armhole is defined as. `frontToBack` is that walk.
 */
export interface LabPitches {
  readonly front: Point;
  readonly back: Point;
  /** Front pitch, up the front scye and down the back one, to the back pitch. */
  readonly frontToBack: number;
}

export function labPitches(m: LabJacketMeasures): LabPitches {
  const p = draftLabJacket(m).points;
  const { edges } = draftLabJacketPieces(m);
  const front = sample(edges['front scye']!.segments, edges['front scye']!.start);
  const back = sample(edges['back scye']!.segments, edges['back scye']!.start);

  // The corner at 20: the chest line back to 39, and the square up to 21. Its bisector,
  // struck far enough to cross the scye whatever the chest.
  const dir = alongBisector(p['20'], p['39'], p['21'], 1);
  const hit = crossing(front, p['20'], { x: dir.x - p['20'].x, y: dir.y - p['20'].y });

  // The front scye is drawn from the shoulder down to 39, so what has been walked to the
  // pitch is the run above it; the back scye is drawn 13 -> 10 -> S, so what is walked to
  // 10 is the run below the shoulder. The two together are the armhole over the top.
  const toBack = along(back, p['10']);
  return { front: hit.at, back: back[toBack.i]!, frontToBack: hit.along + toBack.along };
}

/** Where a ray first crosses a sampled run, and how far along the run that is. */
function crossing(pts: readonly Point[], from: Point, dir: Point): { at: Point; along: number } {
  let walked = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const seg = { x: b.x - a.x, y: b.y - a.y };
    const det = dir.x * -seg.y - dir.y * -seg.x;
    if (Math.abs(det) > 1e-12) {
      const rx = a.x - from.x;
      const ry = a.y - from.y;
      const t = (rx * -seg.y - ry * -seg.x) / det;
      const u = (dir.x * ry - dir.y * rx) / det;
      if (t > 0 && u >= 0 && u <= 1) {
        const at = { x: a.x + seg.x * u, y: a.y + seg.y * u };
        return { at, along: walked + Math.hypot(at.x - a.x, at.y - a.y) };
      }
    }
    walked += Math.hypot(seg.x, seg.y);
  }
  throw new Error('labPitches: the diagonal from 20 never crosses the front scye');
}

/** How far along a sampled run a drafted point lies. */
function along(pts: readonly Point[], p: Point): { i: number; along: number } {
  let walked = 0;
  let best = { i: 0, along: 0, d: Infinity };
  for (let i = 0; i < pts.length; i++) {
    if (i > 0) walked += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
    const d = Math.hypot(pts[i]!.x - p.x, pts[i]!.y - p.y);
    if (d < best.d) best = { i, along: walked, d };
  }
  return { i: best.i, along: best.along };
}

/**
 * **How high the two pitches stand above the coat's chest line**, which is what the
 * sleeve's frame is stepped in.
 *
 * Both sheets step their first two stations off marks on the coat — *"A from 50 = axis 1
 * to A"*, *"51 from 50 = 49 to 50"* — and `axis 1` is the coat's chest line. So 0 is that
 * line's level and each station is a height measured on the coat: 1 where the front pitch
 * stands above it, 2 where the back pitch does.
 *
 * The back one needs no reading: 10 is the back pitch and it sits half the depth of scye
 * above the chest line, 4½in at a 36in chest. The front one is the diagonal from 20 struck
 * onto the scye, and since 20 is **on** the chest line the stand is small — ⅓in as this
 * repo draws the diagonal, against the tailor's *"about ½"*, the difference being the
 * diagonal's own slop rather than a second reading.
 */
export interface LabPitchStand {
  /** 0 → 1 / 50 → A: the front pitch above the chest line. */
  readonly front: number;
  /** 0 → 2 / 50 → 51: the back pitch above it — 10, at half the depth of scye. */
  readonly back: number;
}

export function labPitchStand(m: LabJacketMeasures): LabPitchStand {
  const chestLine = draftLabJacket(m).points['1'].y;
  const { front, back } = labPitches(m);
  return { front: front.y - chestLine, back: back.y - chestLine };
}

/** The lounge's derived table, plus what both sleeves add to it. */
export interface LabSleeveScale extends LabJacketDerived {
  /** *"1/4 Scale + 1/2" + 2 seams"* — 5½in at a 36in chest, so an 11in cuff. */
  readonly cuffWidth: number;
  readonly armhole: LabSleeveArmhole;
  readonly pitchStand: LabPitchStand;
}

export function labSleeveScale(m: LabSleeveMeasures, t?: SeamTuning): LabSleeveScale {
  const d = labJacketDerived(m);
  return {
    ...d,
    cuffWidth: m.chest / 8 + 0.5 + 0.5,
    armhole: labSleeveArmhole(m, t),
    pitchStand: labPitchStand(m),
  };
}
