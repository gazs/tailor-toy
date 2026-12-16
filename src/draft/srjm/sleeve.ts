/**
 * The **two-piece sleeve** — Savile Row Jacket Masterclass, Lee Marsh — as a reviewable
 * table of points. `npm run draft:table -- srjm-sleeve`.
 *
 * Drafted **off the jacket's own armhole**, as every sleeve here is: 0 → 2 is the coat's
 * 12 → 13, 0 → 3 is a third of its armhole, 1 → 4 is its front armhole swung, 4 → 5 its
 * back armhole swung. So a correction to `jacket.ts` moves this draft with it.
 *
 * Its own frame: 0 at the front, on the chest line's level, y up, x **toward the
 * front** — so the crown and the back of the sleeve are at negative x, which is how the
 * photograph lays it (the 0 line down its right-hand edge). The under sleeve is drafted
 * on top of the top sleeve, inset 1, 1½ and 2in at the hindarm and sharing the forearm
 * line, which is what the handout draws.
 *
 * Three sentences carry the sleeve's whole shape and all three are in the photograph:
 * *"7 is midway between five and four. Square out half inch"*, *"4-8 Third of the
 * measurement between four and 1. Square out 1 inch"* and *"Complete your under-sleeve
 * armhole using your side body"* — the last read as the sidebody used as a SHAPER: its
 * underarm curve, 18S → 37 on the coat, scaled between the under sleeve's 18 and 6, so
 * the head is one scoop with the coat's own shape, steep off 18 and level into 6.
 *
 * The photograph is **at an angle** and carries no frame; it settles directions only.
 */

import { runLength } from '../../geom/arclen';
import { flatten } from '../../geom/path';
import type { Point, Segment } from '../../geom/types';
import type { PointDef as GenericPointDef } from '../engine';
import { resolvePoints } from '../engine';
import type { SeamTuning } from '../figures';
import { at, dist, down, halfway, left, onLineAtY, right, up } from '../bookGeometry';
import { draftSrjmJacket } from './jacket';
import { backScyeAbovePitch } from './jacketSeams';
import { draftSrjmJacketPieces } from './jacketPieces';
import { SRJM_SEAM_ALLOWANCE } from './srjmMeasures';
import { SRJM_SLEEVE_EXAMPLE_MEASURES, type SrjmSleeveMeasures } from './sleeveMeasures';

export type SrjmSleevePointId =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | '10' | '11' | 'E' | '13' | '14' | '15' | '16'
  | '12' | '17' | '18';

type PointDef = GenericPointDef<SrjmSleevePointId, SrjmSleeveMeasures, SrjmSleeveDerived>;
export type SrjmSleevePoints = Record<SrjmSleevePointId, Point>;

const A = SRJM_SEAM_ALLOWANCE;
/** *"4-5 (BP) measurement to 16 + 3/4 inch ease and 3/8 seam allowance."* */
const BACK_CAP_EASE = 0.75;

/** What this sleeve takes off the coat. */
export interface SrjmSleeveDerived {
  /** The coat's 12 → 13: the chest line up to the back pitch. 0 → 2. */
  readonly chestToBackPitch: number;
  /** The whole drafted armhole, cut line, all three pieces. */
  readonly armhole: number;
  /** The front scye from the front pitch up to 34. 1 → 4. */
  readonly frontArmhole: number;
  /** The back scye from 13 up to 16. 4 → 5, before the ease and the seam. */
  readonly backArmhole: number;
  /** The coat's underarm curve as drawn, 18S → 37, in the coat's own frame — the shaper *"using your side body"* names. */
  readonly underarm: { readonly segments: readonly Segment[]; readonly start: Point };
}

export function srjmSleeveDerived(m: SrjmSleeveMeasures): SrjmSleeveDerived {
  const c = draftSrjmJacket(m).points;
  const { edges } = draftSrjmJacketPieces(m);
  const front = edges['front scye']!;
  const back = edges['back scye']!;
  // The front scye runs 34 → ... → 37; the front pitch is where it stands ¼in above the
  // chest line on its way down, so walk it from 34 and stop there.
  const fpY = c['1'].y + 0.25;
  const pts = flatten(front, 0.005);
  let frontArmhole = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if (b.y <= fpY && a.y > fpY) {
      frontArmhole += dist(a, b) * ((a.y - fpY) / (a.y - b.y));
      break;
    }
    frontArmhole += dist(a, b);
  }
  // The back scye runs 16 → 13 → 18; the pitch is 13, so take the run above it.
  const above = backScyeAbovePitch(c);
  const backArmhole = runLength(c['16'], above.segments);
  const armhole = runLength(front.start, front.segments) + runLength(back.start, back.segments) +
    runLength(edges['sidebody scye']!.start, edges['sidebody scye']!.segments);
  // The underarm as drawn, 18S → 37 on the coat, untouched: the under sleeve scales it
  // between its own 18 and 6.
  const under = edges['sidebody scye']!;
  return {
    chestToBackPitch: c['13'].y - c['1'].y,
    armhole,
    frontArmhole,
    backArmhole,
    underarm: { segments: under.segments, start: under.start },
  };
}

/** Squared out `d` from `p`, perpendicular to `a → b`, on the side away from `awayFrom`. */
function squaredOut(p: Point, a: Point, b: Point, d: number, awayFrom: Point): Point {
  const len = dist(a, b);
  let nx = -(b.y - a.y) / len;
  let ny = (b.x - a.x) / len;
  if ((awayFrom.x - p.x) * nx + (awayFrom.y - p.y) * ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  return at(p.x + nx * d, p.y + ny * d);
}

/** Where a tape of length `r` from `from` meets the horizontal at `y`, on the back (−x) side. */
function tapeMeetsLevel(from: Point, r: number, y: number): Point {
  const dy = y - from.y;
  if (Math.abs(dy) > r) throw new Error(`srjm sleeve: a ${r.toFixed(2)}in tape from (${from.x.toFixed(2)}, ${from.y.toFixed(2)}) cannot reach the line at y=${y.toFixed(2)}`);
  return at(from.x - Math.sqrt(r * r - dy * dy), y);
}

export const SRJM_SLEEVE_POINTS: readonly PointDef[] = [
  {
    id: '0',
    part: 'frame',
    book: 'Square out from 0 up and down',
    reading: 'The origin, at the front of the sleeve on the level of the coat\'s chest line. The 0 line is plumb through it; the forearm hangs on it.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'frame',
    book: '0-1 Front pitch measurement . The ¼ inch mark up from chest line.',
    reading: '¼in above 0 — the front pitch\'s own height above the chest line, carried to the sleeve. The front armhole is swung from here.',
    resolve: (c) => up(c.p('0'), 0.25),
  },
  {
    id: '2',
    part: 'frame',
    book: '0-2 Measurement from 12 up to back pitch 13',
    reading: 'The coat\'s 12 → 13, up the 0 line — 4 15/16in on the worked figure. The **2 line** is squared across it and carries 5 and 18.',
    resolve: (c) => up(c.p('0'), c.d.chestToBackPitch),
  },
  {
    id: '3',
    part: 'frame',
    book: '0-3 armhole measurement divided by 3 + 3/8 seam square cross',
    reading: 'A third of the coat\'s drafted armhole plus one seam, up the 0 line — the **crown line**. 4 stands on it.',
    resolve: (c) => up(c.p('0'), c.d.armhole / 3 + A),
  },
  {
    id: '4',
    part: 'top sleeve',
    book: '1-4 The finish front arm hole measurement from the (FP) Mark 1/4 up from chest line.',
    reading: 'The **crown top**: the coat\'s front armhole, from the front pitch up to 34, swung from 1 to meet the crown line. Toward the back.',
    resolve: (c) => tapeMeetsLevel(c.p('1'), c.d.frontArmhole, c.p('3').y),
  },
  {
    id: '5',
    part: 'top sleeve',
    book: '4-5 (BP) measurement to 16 + 3/4 inch ease and 3/8 seam allowance.',
    reading: 'The **back of the crown**: the coat\'s back armhole from 13 up to 16, plus ¾ of ease and one seam, swung from 4 to meet the 2 line, toward the back.',
    resolve: (c) => tapeMeetsLevel(c.p('4'), c.d.backArmhole + BACK_CAP_EASE + A, c.p('2').y),
  },
  {
    id: '6',
    part: 'top sleeve',
    book: '0-6 Half an inch squared down with dotted line.',
    reading: '½in below 0 on the 0 line — the **underarm corner**, where the head meets the forearm seam.',
    resolve: (c) => down(c.p('0'), 0.5),
  },
  {
    id: '7',
    part: 'top sleeve',
    book: '7 is midway between five and four. Square out half inch. Draw curve line from 5 to 4',
    reading: 'Midway on the chord 5 → 4, squared out ½in — **outward**, above the chord. The back of the head passes through it.',
    resolve: (c) => squaredOut(halfway(c.p('5'), c.p('4')), c.p('5'), c.p('4'), 0.5, c.p('0')),
  },
  {
    id: '8',
    part: 'top sleeve',
    book: '4 -8 Third of the measurement between four and 1. Square out 1 inch. Now draw in sleeve head. 3.4,5,4,6',
    reading: 'A third of the way down the chord 4 → 1, squared out 1in — outward, toward the front. The front of the head passes through it on its way from 4 down to 6.',
    resolve: (c) => {
      const on = at(c.p('4').x + (c.p('1').x - c.p('4').x) / 3, c.p('4').y + (c.p('1').y - c.p('4').y) / 3);
      return squaredOut(on, c.p('4'), c.p('1'), 1, c.p('5'));
    },
  },
  {
    id: '9',
    part: 'top sleeve',
    book: '5-9. 3/8 inches',
    reading: '⅜in **above** 5 — where the head and the hindarm meet on the top sleeve; the photograph puts it above 5. 5 is the swung mark, 9 the corner.',
    resolve: (c) => up(c.p('5'), A),
  },
  {
    id: '10',
    part: 'top sleeve',
    book: '4-10 sleeve length minus 3/8 seam. Square across 1/2 cuff size plus 3/8 inches. Mark 13 mark 14 from 10',
    reading: 'The sleeve length less one seam from 4, taken PLUMB — a reading, and the photograph does not draw it so: there the line from 4 leans forward about 7° and its 10 sits about ⅜in behind 14, nearly on the 0 line. Plumb keeps the cuff level and puts 10 2.06in in front of 13; on the drawn reading the cuff line, squared to 4 → 10, would tilt about 9° and 13 → 14 would stand as it does with 10 at its front end. On the list.',
    resolve: (c) => down(c.p('4'), c.m.sleeveLength - A),
  },
  {
    id: '14',
    part: 'top sleeve',
    book: '... Mark 13 mark 14 from 10',
    reading: 'The cuff\'s **front** corner: where the cuff line meets the 0 line. The forearm seam 6 → 14 ends here. The photograph draws it a bare ⅜in in front of 10 — "mark 14 from 10" read as the ⅜ of "½ cuff size plus 3/8" — where this draft has 10 plumb below 4 and 14 4.94in in front of it.',
    resolve: (c) => at(c.p('0').x, c.p('10').y),
  },
  {
    id: '13',
    part: 'top sleeve',
    book: 'Square across 1/2 cuff size plus 3/8 inches. Mark 13',
    reading: 'The cuff\'s **back** corner: half the cuff plus one seam back from 14 along the cuff line — so 13 → 14 is the whole cuff. On the photograph\'s reading it is the same point: ½ cuff behind 10 with 10 a ⅜ behind 14.',
    resolve: (c) => left(c.p('14'), c.m.cuff / 2 + A),
  },
  {
    id: '11',
    part: 'top sleeve',
    book: '10-11 half measurement. 1-10 Square across.',
    reading: 'The **elbow line**: half way down from 1 to the cuff, on the 0 line, squared across.',
    resolve: (c) => at(c.p('0').x, (c.p('1').y + c.p('10').y) / 2),
  },
  {
    id: 'E',
    part: 'top sleeve',
    book: 'Join 6-14 curve in at elbow 1/2 inch',
    reading: 'This repo\'s id: the forearm seam\'s hollow, ½in **in** — into the sleeve — from the 0 line at the elbow.',
    resolve: (c) => left(c.p('11'), 0.5),
  },
  {
    id: '15',
    part: 'top sleeve',
    book: 'Join 13-5 mark at the elbow mark 15.',
    reading: 'Where the guide 13 → 5 crosses the elbow line.',
    resolve: (c) => onLineAtY(c.p('13'), c.p('5'), c.p('11').y),
  },
  {
    id: '16',
    part: 'top sleeve',
    book: 'Mark 1inch out from 15 Mark 16. Now complete back sleeve seam run.',
    reading: '1in **out** — toward the back — from 15. The top sleeve\'s hindarm runs 9 → 16 → 13.',
    resolve: (c) => left(c.p('15'), 1),
  },
  {
    id: '12',
    part: 'under sleeve',
    book: '13-12. Mark 1" inch in from 13.',
    reading: 'The under sleeve\'s back cuff corner, 1in in — forward — from 13 on the cuff line.',
    resolve: (c) => right(c.p('13'), 1),
  },
  {
    id: '17',
    part: 'under sleeve',
    book: '16-17. Mark 1. 5 inch in from 16 Mark 17.',
    reading: 'The under sleeve\'s hindarm at the elbow, 1½in forward of 16.',
    resolve: (c) => right(c.p('16'), 1.5),
  },
  {
    id: '18',
    part: 'under sleeve',
    book: '5-18. Mark 2 inch in from 5 Mark 18. Complete your under-sleeve armhole using your side body. Then double check your armhole circumference measurement. Draw in back undersleeve through 18-12.',
    reading: 'The top of the under sleeve\'s hindarm, 2in forward of 5 on the 2 line. Its head runs from here to 6 — the coat\'s underarm curve used as a shaper, scaled between the two — and its hindarm 18 → 17 → 12.',
    resolve: (c) => right(c.p('5'), 2),
  },
];

export interface DraftedSrjmSleeve {
  readonly points: SrjmSleevePoints;
  readonly derived: SrjmSleeveDerived;
}

export function draftSrjmSleeve(m: SrjmSleeveMeasures = SRJM_SLEEVE_EXAMPLE_MEASURES, t?: SeamTuning): DraftedSrjmSleeve {
  const derived = srjmSleeveDerived(m);
  const points = resolvePoints(SRJM_SLEEVE_POINTS, m, derived, 'draftSrjmSleeve', t) as SrjmSleevePoints;
  return { points, derived };
}
