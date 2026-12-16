/**
 * The **Tailor & Cutter's two-piece sleeve**, 15 April 1938, p. 404 — the point table.
 *
 * The lower half of the reefer's page, and the same kind of document: a drawing with
 * figures written on it and **no prose whatever**. So the `book:` fields below are labels
 * off a drawing, arrows and all, exactly as `reefer.ts`'s are, and a **bracketed** one
 * means the page writes nothing there and the reading is a measurement through
 * `plate-frame.json`.
 *
 * ---------------------------------------------------------------------------
 * IT IS DRAWN LYING DOWN, AND IT IS DRAFTED WHERE THE PAGE DRAWS IT
 * ---------------------------------------------------------------------------
 * **Cuff to the left, head to the right, forearm along the bottom, hindarm along the
 * top.** The two edges say which is which without any label: the bottom one is hollowed
 * `¼` at the elbow and the top one is rounded `1½` there, which is a forearm and a
 * hindarm and cannot be the other way about.
 *
 * Every point below is in **the coat's own frame** — x from the reefer's centre back, y up
 * from its top line — because the sleeve shares the reefer's plate and the plate has one
 * frame. So the sleeve sits where the page draws it, out at x ≈ 0 to 25 and thirty-odd
 * inches below the top line, and `npm run dev` → P → Overlay lays it on its own drawing.
 * `SLEEVE_ORIGIN` is the whole of that placement and means nothing else.
 *
 * The page's drawing is a shade out of square with the coat's — its base line falls about
 * 0.16° across the width of the sleeve — and that is print, not construction, so it is not
 * modelled. The overlay drifts about a twentieth of an inch by the cuff.
 *
 * ---------------------------------------------------------------------------
 * THE THREE RULERS, AGAIN
 * ---------------------------------------------------------------------------
 * `SC` = 18, the coat's scale. `SCYE` = the coat's **armhole**, and which armhole is the
 * page's own open question — `sleeveMeasures.ts` has the arithmetic. `Full Length` is the
 * one measure.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE FRAME IS
 * ---------------------------------------------------------------------------
 *     ⊙ ....... the target, on the base line at the back of the sleeve. Everything
 *               along the sleeve is stepped from it.
 *     B ....... `1/12 SCYE` forward of ⊙, and the vertical the cap's top stands on.
 *     A ....... `½ SC − ¾` above B — the crown depth. The page marks the figure on ⊙'s
 *               vertical and squares across to B's, and both drawn dots are on file.
 *     Half Way A-B ... squared across from the middle of that vertical, and where it
 *               meets ⊙'s vertical is **the back of the cap**: the drawn cap is tangent
 *               to ⊙'s vertical there, which is what the `1/12 SCYE` is for.
 *
 * Then the two ends: `¼ SCYE − ¾` forward of B is the underarm on the base line, `9″`
 * further is the elbow, and `Full Length` from ⊙ is the cuff.
 */

import { runLength, runPointAtLength } from '../../geom/arclen';
import { shapeBetween } from '../../geom/shaper';
import type { Point, Segment } from '../../geom/types';
import { along, at, dist, down, halfway, left, rayMeetsLine, up } from '../bookGeometry';
import { resolvePoints, type PointDef as GenericPointDef } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { REEFER_SEAM_ALLOWANCE } from './reeferMeasures';
import {
  REEFER_SLEEVE_EXAMPLE_MEASURES,
  reeferSleeveDerived,
  type ReeferSleeveDerived,
  type ReeferSleeveMeasures,
} from './sleeveMeasures';

export type ReeferSleevePointId =
  // the frame
  | 'O' | 'B' | 'TR' | 'A' | 'HW' | 'CR'
  // the cap, both halves — `SU` and `SUF` are the under sleeve's two steps
  | 'T' | 'U' | 'FA' | 'UF' | 'UP' | 'SU' | 'SUF' | 'CX'
  // the elbow line
  | 'E' | 'EF' | 'EU' | 'EH'
  // the cuff
  | 'F' | 'C0' | 'C1' | 'TH' | 'UH';

type PointDef = GenericPointDef<ReeferSleevePointId, ReeferSleeveMeasures, ReeferSleeveDerived>;
export type ReeferSleevePoints = Record<ReeferSleevePointId, Point>;

/**
 * Where the page draws the sleeve on its own sheet, in the coat's frame: the drawn target
 * at (24.92, 38.92 below the top line), measured through `plate-frame.json`.
 *
 * A layout constant and nothing more. Nothing is drafted from it except along the base
 * line, and moving it moves the whole sleeve as one.
 */
export const SLEEVE_ORIGIN: Point = at(24.92, -38.92);

/**
 * The bearing the cap's top run takes off `A`, in degrees from plumb, leaning toward the
 * cuff.
 *
 * The page writes `½` there and no direction. Drawn, `A` and the cap's back corner are
 * 0.53in apart at 40° off plumb — 0.34 along the sleeve and 0.40 across it — and a
 * straight between them is what the plate draws. The ½ is the page's; the bearing is
 * measured, so it is a slider and this is where it is declared rather than in the seams,
 * because it places a **point**.
 */
export const CAP_TOP_FIGURES: readonly SeamFigure[] = [
  {
    key: 'capRaiseAtB',
    label: 'Top cap raised where it crosses B\'s vertical',
    value: 0.25,
    min: 0,
    max: 0.75,
    step: 0.05,
    unit: 'in',
    basis: 'guessed',
    why: 'The tailor\'s instruction, and nothing the page says: where the cap runs from the crown at `CR` down to the underarm at `FA` it crosses the vertical `HW`–`B`, and that crossing is taken a quarter of an inch up it, toward `HW`. Unraised the crossing sits 1.45in above the base line and the run there is the deepest part of the top sleeve\'s scye; a quarter inch of it is what the sleeve was asked for. At zero the point is the plain run\'s own crossing and the cap keeps the shape it had',
  },
  {
    key: 'underStepBearing',
    label: 'Under sleeve step, bearing off the vertical',
    value: 39,
    min: 20,
    max: 50,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'Measured off the plate, which draws a small V at each end of the under sleeve\'s cap. The forearm one is the cleaner of the two: its two legs are 0.247in — the seam, to a thousandth — its base stands 0.386in up the underarm vertical from the corner and its apex kicks 0.155in out toward the head, which is 39° off plumb. The back corner\'s is the same mark drawn smaller, 0.18in legs on a 0.23in base, and is taken at the forearm\'s. Square to the seam is 0°; the page plainly does not draw it there',
  },
  {
    key: 'capTopBearing',
    label: 'Cap top bearing off A',
    value: 40,
    min: 30,
    max: 59,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'Measured off the plate: the drawn run from A to the cap\'s back corner is 0.53in long at 40° off plumb, against the page\'s own ½. Nothing on the page states a direction there, and the hindarm chord drawn back to the cuff passes within 0.03in of where this puts the corner. The range is what the construction allows and no wider — outside about 30° to 60° the cap can no longer leave that corner smoothly and still reach the crown plumb, so the ½ and the crown between them nearly settle this on their own',
  },
];

/**
 * How far past `F` the top sleeve's forearm meets the hem: **1.55in**, off the plate.
 *
 * The hem is the straight from `C1` at the top of the cuff line down through `F` — the
 * drawn corner sits 0.09in off that line, which is a pencil's width — and it is *produced*
 * past `F`, because both forearm edges finish below the base line. The page writes no
 * figure there; the two drawn corners are 1.53 and 0.55 beyond `F` along it, an inch
 * apart, and the inch IS written (`1″`, with its arrow). So this is the one span at the
 * cuff that is a measurement and not a transcription. On the module's `open`.
 */
const FOREARM_RUNOFF = 1.55;

/**
 * The **step** at each end of the under sleeve's cap: ¼in, the seam allowance it is cut for.
 *
 * MTOC's own sleeve has the pair, and its book asks for them in a sentence — *"Make small
 * 'steps' at 16 and 19, as shown, for the seams."* This page writes nothing, having no prose
 * at all, but it DRAWS them: a small V at each end of the under sleeve's cap, standing on
 * the vertical the corner is on and kicking out toward the head. So the length below is the
 * seam the step is cut for (`REEFER_SEAM_ALLOWANCE`) and the bearing is a measurement.
 */
const STEP = REEFER_SEAM_ALLOWANCE;

/**
 * A step: `by` from the corner, on the bearing the plate draws — `toward` the cap along the
 * vertical the step stands on, leaning `UNDER_STEP_BEARING` degrees out toward the head.
 *
 * `toward` is +1 when the cap lies up the page from the corner and −1 when it lies down;
 * out is always toward the head, which on this lying-down draft is +x, because that is the
 * way both drawn V's kick.
 */
function stepped(corner: Point, toward: 1 | -1, by: number, bearingDeg: number): Point {
  const rad = (bearingDeg * Math.PI) / 180;
  return {
    x: corner.x + by * Math.sin(rad),
    y: corner.y + toward * by * Math.cos(rad),
  };
}

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(CAP_TOP_FIGURES, key, t);

/**
 * Where the top sleeve's cap crosses `B`'s vertical on its way from the crown to the
 * underarm — the plain run, before the raise.
 *
 * The run itself lives in `sleeveSeams.ts`; what is rebuilt here is the ONE stretch the
 * crossing is on, on its own two constraints — plumb out of the crown, because `CR` is the
 * extremum, and running out flat into `FA`. It is here rather than there because it places a
 * point, which is this file's job, and because the seam that follows is drawn THROUGH the
 * point and so cannot be what defines it.
 */
function crownToUnderarm(cr: Point, fa: Point): { start: Point; segments: Segment[] } {
  const run = shapeBetween(cr, fa, [
    { kind: 'tangent', end: 'start', dir: { x: 0, y: -1 } },
    { kind: 'flat', end: 'end' },
  ]);
  return { start: cr, segments: run.segments };
}

/** ...and the crossing itself, walked off that run. */
function crossesVerticalAt(run: { start: Point; segments: Segment[] }, x: number): Point {
  const total = runLength(run.start, run.segments);
  let prev = run.start;
  for (let i = 1; i <= 400; i++) {
    const at = runPointAtLength(run.start, run.segments, (total * i) / 400);
    if ((prev.x - x) * (at.x - x) <= 0) {
      // One bisection pass on the sampled span, which is a hundredth of an inch of run.
      let lo = ((i - 1) / 400) * total;
      let hi = (i / 400) * total;
      for (let k = 0; k < 40; k++) {
        const mid = (lo + hi) / 2;
        const p = runPointAtLength(run.start, run.segments, mid);
        if ((prev.x - x) * (p.x - x) <= 0) hi = mid;
        else lo = mid;
      }
      return runPointAtLength(run.start, run.segments, (lo + hi) / 2);
    }
    prev = at;
  }
  throw new Error('crossesVerticalAt: the cap never reaches that vertical');
}

export const REEFER_SLEEVE_POINTS: readonly PointDef[] = [
  // -- the frame ----------------------------------------------------------------
  {
    id: 'O',
    part: 'frame',
    book: '[the drawn target at the back of the sleeve]',
    reading:
      'The origin: the filled target the page draws on the base line at the head end, the same mark it puts at the head of the coat\'s back construction line. `1/12 SCYE`, the sleeve\'s `Full Length` and the crown\'s own vertical are all measured from it. Its position on the sheet is `SLEEVE_ORIGIN`, off the plate, and carries no meaning beyond where the drawing sits.',
    resolve: () => at(SLEEVE_ORIGIN.x, SLEEVE_ORIGIN.y),
  },
  {
    id: 'B',
    part: 'frame',
    book: '1/12 SCYE ←',
    reading:
      'The page letters this one. `1/12` of the coat\'s armhole forward of the target, on the base line — and the vertical squared up from it carries `A` and the whole crown depth. Drawn 1.480, against 1.478 on the coat\'s own drafted armhole and 1.542 on the printed 18½.',
    resolve: (c) => left(c.p('O'), c.d.scye / 12),
  },
  {
    id: 'TR',
    part: 'frame',
    book: '½ SC − ¾ ↑',
    reading:
      'The **crown depth**, and the page marks it on the target\'s own vertical: half the scale less ¾in above the base line, with the arrow pointing up. Drawn 8.24 against 8.25 — the closest span on this half of the page.',
    resolve: (c) => up(c.p('O'), c.d.scale / 2 - 0.75),
  },
  {
    id: 'A',
    part: 'frame',
    book: '[the drawn dot on B\'s vertical, squared across from ½ SC − ¾]',
    reading:
      'The page\'s **A**: the same height squared across to B\'s vertical, joined to `TR` by a dash-dot horizontal the drawing carries the whole way. This is the point *"Half Way A-B"* names one end of.',
    resolve: (c) => at(c.p('B').x, c.p('TR').y),
  },
  {
    id: 'HW',
    part: 'frame',
    book: 'Half Way A-B',
    reading:
      'Written down B\'s vertical, with a dash-dot squared across from it to the target\'s vertical. Half of `½ SC − ¾`, so 4⅛in above the base line. **The plate draws the mark ⅜in higher, at 4.50** — see the module\'s open list; the page\'s own words are drafted, as they are at the coat\'s `¼ ↓`.',
    resolve: (c) => halfway(c.p('A'), c.p('B')),
  },
  {
    id: 'CR',
    part: 'cap',
    book: '[where the Half Way A-B line meets the target\'s vertical]',
    reading:
      'The **back of the cap**, and the reason the page steps `1/12 SCYE` at all: followed row by row the drawn cap stands furthest back at 1139px for four rows together and touches the target\'s vertical there — a vertical tangent at the half-way line. So the crown is not a chosen bulge, it is the extremum the frame states, and the cap carries no figure of its own at that end.',
    resolve: (c) => at(c.p('O').x, c.p('HW').y),
  },

  // -- the cap, both halves ------------------------------------------------------
  {
    id: 'T',
    part: 'cap',
    book: '½',
    reading:
      'The **top sleeve\'s back corner**, where the cap meets the hindarm: half an inch from `A`, on the bearing the plate draws (`capTopBearing`). The hindarm chord ruled back from the cuff passes within 0.03in of it, which is the check that says the ½ ends here.',
    resolve: (c) => {
      const rad = (figure('capTopBearing', c.t) * Math.PI) / 180;
      return at(c.p('A').x - 0.5 * Math.sin(rad), c.p('A').y + 0.5 * Math.cos(rad));
    },
  },
  {
    id: 'U',
    part: 'cap',
    book: '¾',
    reading:
      'The **under sleeve\'s back corner**, ¾in square below `T` — the page writes the ¾ between the two and draws the short vertical that joins them. Drawn 0.65. This is where the under half\'s cap starts and where its hindarm runs from, the same arrangement Müller\'s two-piece sleeve has at 6.2cm.',
    resolve: (c) => down(c.p('T'), 0.75),
  },
  {
    id: 'FA',
    part: 'cap',
    book: '¼ SCYE − ¾ ←',
    reading:
      'The **underarm point**: a quarter of the coat\'s armhole less ¾in forward of `B`, on the base line. The top sleeve\'s cap ends here and its forearm seam starts here. Drawn 3.776, against 3.683 on the coat\'s drafted armhole and 3.875 on the printed 18½.',
    resolve: (c) => left(c.p('B'), c.d.scye / 4 - 0.75),
  },
  {
    id: 'UF',
    part: 'cap',
    book: '1"',
    reading:
      'The **under sleeve\'s forearm corner**, an inch square above `FA` on the same vertical, with the figure and its mark between them. That inch is the whole of the difference between the two halves at the front: the under sleeve\'s forearm edge is the top sleeve\'s carried an inch toward the hindarm, at the cap, at the elbow and at the hem.',
    resolve: (c) => up(c.p('FA'), 1),
  },
  {
    id: 'UP',
    part: 'cap',
    book: '⅙ SC + ¾ ↑',
    reading:
      'A point **on the under sleeve\'s cap**, marked with a dot on the underarm vertical and an arrow pointing up: ⅙ of the scale and ¾in, measured from `UF` — **the under sleeve\'s own forearm corner, not the base line**, per the tailor. The drawing splits that vertical in two and dimensions each part: the `1"` between the two forearm corners carries its own pair of arrows below, and this label is written on the run above them, against a point that is on the under sleeve. **The plate draws that run at 3.32 where the figure gives 3.75** — the largest disagreement on this half of the page, and it is on the open list at both ends. Drafted at the figure.',
    resolve: (c) => at(c.p('UF').x, c.p('UF').y + c.d.scale / 6 + 0.75),
  },

  // -- the elbow line ------------------------------------------------------------
  {
    id: 'E',
    part: 'elbow',
    book: '9″ ←',
    reading:
      'The **elbow line**: nine inches forward of the underarm point along the base line, squared across the sleeve. Drawn 9.08. The page marks it with a dot on the base line and runs the dash-dot vertical up through the whole draft.',
    resolve: (c) => left(c.p('FA'), 9),
  },
  {
    id: 'EF',
    part: 'elbow',
    book: '¼',
    reading:
      'The **forearm\'s hollow at the elbow**: a quarter of an inch above the base line, where the page puts its tick. Drawn 0.20 to 0.27 depending which of the base line\'s dashes is measured to. The top sleeve\'s forearm passes through here.',
    resolve: (c) => up(c.p('E'), 0.25),
  },
  {
    id: 'EU',
    part: 'elbow',
    book: '[the second drawn dot on the elbow line]',
    reading:
      'And the **under sleeve\'s forearm at the elbow**, an inch above it — the same inch as at `UF`, and the plate holds the two long forearm lines a drawn 0.97 to 1.02 apart the whole length of the sleeve.',
    resolve: (c) => up(c.p('EF'), 1),
  },
  // -- the cuff ------------------------------------------------------------------
  {
    id: 'F',
    part: 'cuff',
    book: 'Full Length ---- 23½″ ⊙',
    reading:
      'The **sleeve\'s length**, measured from the target along the base line, with the leader running the whole way back to it. The dash before the figure is the leader, not a minus: 23½in is the length and not something taken off one. Drawn 23.36.',
    resolve: (c) => left(c.p('O'), c.m.sleeveLength),
  },
  {
    id: 'C0',
    part: 'cuff',
    book: '1½',
    reading:
      'The **cuff line\'s foot**, an inch and a half beyond the length on the base line, with the arrow pointing back at `F`. That inch and a half is what rakes the hem: the hindarm corner finishes that much further out than the forearm one, which is the way round a sleeve is cut. Drawn 1.37.',
    resolve: (c) => left(c.p('F'), 1.5),
  },
  {
    id: 'C1',
    part: 'cuff',
    book: '⅓ SC − 1',
    reading:
      'The **cuff width**, written down the dash-dot vertical it measures: a third of the scale less an inch, squared up from `C0`. Five inches at a 36in breast, drawn 4.99 — the truest span on this half of the page. `C1` is the hindarm\'s cuff corner and both halves\' hems start here.',
    resolve: (c) => up(c.p('C0'), c.d.scale / 3 - 1),
  },
  {
    id: 'EH',
    part: 'elbow',
    book: '1½',
    reading:
      'The **hindarm\'s round at the elbow**: an inch and a half outside the chord the page rules from the cuff\'s top corner to the cap\'s. That chord is drawn dash-dot the whole way and the hindarm edge bows above it — 0.65 at three inches from each end, 1.42 at its fullest, and the fullest is at the elbow. Drawn 1.44.',
    resolve: (c) => up(rayMeetsLine(c.p('E'), { x: 0, y: 1 }, c.p('T'), c.p('C1')), 1.5),
  },

  {
    id: 'TH',
    part: 'cuff',
    book: '[the drawn corner the lower long line ends at]',
    reading:
      'The **top sleeve\'s hem corner**. The hem is the straight from `C1` through `F` — the drawn line passes 0.09in from `F` — produced past it until the forearm edge lands on it, which the plate puts 1.55in beyond (`FOREARM_RUNOFF`). Both forearm edges finish below the base line at the cuff; the page writes no figure for it.',
    resolve: (c) => along(c.p('C1'), c.p('F'), dist(c.p('C1'), c.p('F')) + FOREARM_RUNOFF),
  },
  {
    id: 'UH',
    part: 'cuff',
    book: '1" →',
    reading:
      'The **under sleeve\'s hem corner**, an inch back up the hem from the top sleeve\'s, with the figure and its arrow written beside the two drawn rings. Drawn 0.99 apart, and along the hem rather than square to anything — which is what says the two forearm edges meet one hem line rather than two.',
    resolve: (c) => along(c.p('TH'), c.p('C1'), 1),
  },

  // -- the under sleeve's two steps -----------------------------------------------
  {
    id: 'SU',
    part: 'cap',
    book: '[the page draws no step; the tailor asks for the pair MTOC\'s own sleeve carries]',
    reading:
      '**This repo\'s id, not the page\'s:** the end of the **step** at the under sleeve\'s back corner — ¼in from `U`, on the bearing the plate\'s own V is drawn at (`underStepBearing`), kicking out toward the head. The under half\'s cap is drawn between this and `SUF` rather than corner to corner, and the two short jogs are the steps themselves: they carry no allowance, because a turning inside a turning is not a thing. MTOC\'s `S19` is the same mark on the same corner of the same kind of sleeve.',
    resolve: (c) => stepped(c.p('U'), -1, STEP, figure('underStepBearing', c.t)),
  },
  {
    id: 'SUF',
    part: 'cap',
    book: '[the page draws no step; the tailor asks for the pair MTOC\'s own sleeve carries]',
    reading:
      '**This repo\'s id, not the page\'s:** and the step at the under sleeve\'s forearm corner — ¼in from `UF`, on the same bearing, which is where the page draws the clearer of its two V\'s: legs of 0.247in, a base of 0.386in up the underarm vertical and an apex 0.155in out. What the maker matches the two halves on when the forearm seam is closed: the top sleeve\'s own corner at `FA` lands here, not on `UF`. MTOC\'s `S16`.',
    resolve: (c) => stepped(c.p('UF'), 1, STEP, figure('underStepBearing', c.t)),
  },

  // -- the raise on the top sleeve's cap --------------------------------------------
  {
    id: 'CX',
    part: 'cap',
    book: '[the page draws the cap crossing this vertical; it writes nothing about it]',
    reading:
      '**This repo\'s id, not the page\'s, and the tailor\'s instruction rather than a reading:** where the cap runs from the crown at `CR` down to the underarm at `FA` it crosses the vertical from `HW` to `B`, and this is that crossing taken a quarter of an inch UP it, toward `HW` (`capRaiseAtB`). The unraised crossing is walked off the plain run — plumb out of the crown, flat into the underarm — so that the seam drawn through this point cannot be what places it. The cap runs `CR` → `CX` → `FA`, and because the under sleeve\'s own cap takes its ends from this one, the raise carries across both seams into the under half as well.',
    resolve: (c) => {
      const crossing = crossesVerticalAt(crownToUnderarm(c.p('CR'), c.p('FA')), c.p('B').x);
      return at(crossing.x, crossing.y + figure('capRaiseAtB', c.t));
    },
  },
];

export interface DraftedReeferSleeve {
  readonly points: ReeferSleevePoints;
}

export function draftReeferSleeve(
  m: ReeferSleeveMeasures = REEFER_SLEEVE_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedReeferSleeve {
  return {
    points: resolvePoints(REEFER_SLEEVE_POINTS, m, reeferSleeveDerived(m), 'draftReeferSleeve', t),
  };
}
