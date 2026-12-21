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
 * on top of the top sleeve, inset 1, 1½ and 2in at the hindarm and set in by the 0–6
 * distance along the forearm, following the 1938 reefer construction.
 *
 * Three sentences carry the sleeve's whole shape and all three are in the photograph:
 * *"7 is midway between five and four. Square out half inch"*, *"4-8 Third of the
 * measurement between four and 1. Square out 1 inch"* and *"Complete your under-sleeve
 * armhole using your side body"* — the last read as the sidebody used as a SHAPER: its
 * underarm curve, 18S → 37 on the coat, placed with 37 at 0 and joined from 18S
 * on the tangent.
 *
 * The photograph is **at an angle** and carries no frame; it settles directions only.
 */

import { runLength, runPointAtLength } from '../../geom/arclen';
import { shapeBetween } from '../../geom/shaper';
import { buildRun, fairThrough } from '../seams';
import { endTangent, flatten } from '../../geom/path';
import type { Point, Segment } from '../../geom/types';
import type { PointDef as GenericPointDef } from '../engine';
import { resolvePoints } from '../engine';
import type { SeamTuning } from '../figures';
import { along, at, dist, halfway, left, onLineAtY, right, up } from '../bookGeometry';
import { draftSrjmJacket } from './jacket';
import { backScyeAbovePitch } from './jacketSeams';
import { draftSrjmJacketPieces } from './jacketPieces';
import { SRJM_SEAM_ALLOWANCE } from './srjmMeasures';
import { SRJM_SLEEVE_EXAMPLE_MEASURES, type SrjmSleeveMeasures } from './sleeveMeasures';

export type SrjmSleevePointId =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | '10' | '11' | 'E' | '13' | '14' | '15' | '16'
  | '12' | '17' | '18' | '18S' | 'SUF' | 'EU' | 'UH';

type PointDef = GenericPointDef<SrjmSleevePointId, SrjmSleeveMeasures, SrjmSleeveDerived>;
export type SrjmSleevePoints = Record<SrjmSleevePointId, Point>;

const A = SRJM_SEAM_ALLOWANCE;

/** Fair the whole head in one pass so neither offset mark introduces a change of curvature. */
export function crownSegments(p: Pick<SrjmSleevePoints, '1' | '4' | '5' | '6' | '7' | '8'>) {
  const a = p['5'], b = p['4'];
  // Start on the tangent of the circular arc with Marsh's ½in rise at 7.
  const rise = dist(halfway(a, b), p['7']);
  const angle = Math.atan2(b.y - a.y, b.x - a.x) + 2 * Math.atan2(2 * rise, dist(a, b));
  // Take the direction at 6 from the natural run out of the 4–1 guide.
  const front = shapeBetween(p['8'], p['6'], [
    { kind: 'tangent', end: 'start', dir: { x: p['1'].x - b.x, y: p['1'].y - b.y } },
    { kind: 'flat', end: 'end' },
  ]);
  return fairThrough([a, p['7'], b, p['8'], p['6']], {
    start: { x: Math.cos(angle), y: Math.sin(angle) },
    end: endTangent(p['8'], front.segments),
  });
}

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
  // Use the original sidebody sweep at true size from the forearm corner.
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

/** *"Join 6-14 curve in at elbow 1/2 inch"* — plumb at the hollow, straight at both ends. Both pieces. */
export function forearm(p: SrjmSleevePoints, half: 'top' | 'under' = 'top') {
  const [corner, elbow, cuff] = half === 'top' ? ['6', 'E', '14'] as const : ['0', 'EU', 'UH'] as const;
  return buildRun(p, corner, [
    { kind: 'curve', to: elbow, shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } }] },
    { kind: 'curve', to: cuff, shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** 12 → 17 → 18: the under sleeve's hindarm, *"through 18-12"*. */
export function underHindarm(p: Pick<SrjmSleevePoints, '12' | '17' | '18'>) {
  return buildRun(p, '12', [
    { kind: 'curve', to: '17', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } }] },
    { kind: 'curve', to: '18', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

// The notch is the cut step itself. Use the LAB and MTOC II bearing
// relative to the seam tangent. The walk determines the final step length.
function hindarmNotch(c: Parameters<PointDef['resolve']>[0]) {
  const corner = c.p('18');
  const seam = underHindarm({ 12: c.p('12'), 17: c.p('17'), 18: corner });
  const tangent = endTangent(c.p('12'), seam.segments);
  const scale = A / Math.hypot(tangent.x, tangent.y);
  const x = tangent.x * scale, y = tangent.y * scale;
  const angle = 39 * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return at(corner.x + cos * x + sin * y, corner.y + cos * y - sin * x);
}

export const SRJM_SLEEVE_POINTS: readonly PointDef[] = [
  {
    id: '0',
    part: 'frame',
    book: 'Square out from 0 up and down',
    reading: 'The origin, at the front of the sleeve on the level of the coat\'s chest line. The 0 line is plumb through it; point 0 is read as the under forearm corner (UF on the 1938 reefer).',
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
    reading: '½in forward of 0. Square the dotted line down from 6 to 14. This is the top forearm corner, corresponding to FA on the 1938 reefer.',
    resolve: (c) => right(c.p('0'), 0.5),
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
    reading: 'Read 9 as a mark ⅜in along the crown from 5, as drawn. The hindarm meets the crown at 5.',
    resolve: (c) => runPointAtLength(c.p('5'), crownSegments({
      1: c.p('1'), 4: c.p('4'), 5: c.p('5'), 6: c.p('6'), 7: c.p('7'), 8: c.p('8'),
    }), A),
  },
  {
    id: '10',
    part: 'top sleeve',
    book: '4-10 sleeve length minus 3/8 seam. Square across 1/2 cuff size plus 3/8 inches. Mark 13 mark 14 from 10',
    reading: 'Swing the sleeve length less ⅜in forward from 4. The photograph places 14 on the dotted line through 6, one seam beyond 10 on the perpendicular cuff.',
    resolve: (c) => {
      const crown = c.p('4');
      const length = c.m.sleeveLength - A;
      // The right triangle 4–10–14 has legs length and A. Find the direction
      // of 4–14 from the vertical, then turn back by the angle at 4.
      const reach = Math.hypot(length, A);
      const across = c.p('6').x - crown.x;
      if (length <= 0 || across > reach) throw new Error('SRJM sleeve: cuff cannot reach the dotted line');
      const lean = Math.asin(across / reach) - Math.atan2(A, length);
      return at(crown.x + length * Math.sin(lean), crown.y - length * Math.cos(lean));
    },
  },
  {
    id: '14',
    part: 'top sleeve',
    book: '... Mark 13 mark 14 from 10',
    reading: 'Square forward one seam from 10 to the dotted line through 6.',
    resolve: (c) => squaredOut(c.p('10'), c.p('4'), c.p('10'), A, c.p('5')),
  },
  {
    id: '13',
    part: 'top sleeve',
    book: 'Square across 1/2 cuff size plus 3/8 inches. Mark 13',
    reading: 'Half the cuff behind 10 along the square, giving half cuff plus ⅜in from 13 to 14.',
    resolve: (c) => along(c.p('10'), c.p('14'), -c.m.cuff / 2),
  },
  {
    id: '11',
    part: 'top sleeve',
    book: '10-11 half measurement. 1-10 Square across.',
    reading: 'The **elbow line**: half way down from 1 to the cuff, on the dotted line through 6, squared across.',
    resolve: (c) => at(c.p('6').x, (c.p('1').y + c.p('10').y) / 2),
  },
  {
    id: 'E',
    part: 'top sleeve',
    book: 'Join 6-14 curve in at elbow 1/2 inch',
    reading: 'This repo\'s id: the forearm seam\'s hollow, ½in **in** — into the sleeve — from the 6–14 chord at the elbow, landing on the 0 line.',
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
    reading: '1in **out** — toward the back — from 15. The top sleeve\'s hindarm runs 5 → 16 → 13.',
    resolve: (c) => left(c.p('15'), 1),
  },
  {
    id: '12',
    part: 'under sleeve',
    book: '13-12. Mark 1" inch in from 13.',
    reading: 'The under sleeve back cuff guide, 1in forward from 13. Walk the seam to true the finished cuff.',
    resolve: (c) => along(c.p('13'), c.p('14'), 1),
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
    reading: 'The top of the under sleeve\'s hindarm, 2in forward of 5 on the 2 line. The notch starts here. The hindarm runs through 17 to 12.',
    resolve: (c) => right(c.p('5'), 2),
  },
  {
    id: '18S',
    part: 'under sleeve',
    book: 'Complete your under-sleeve armhole using your side body.',
    reading: 'Start with a seam width on the step bearing. True its reach so the inside pencil marks at 5 and 18 are level.',
    resolve: (c) => hindarmNotch(c),
  },
  {
    id: 'SUF',
    part: 'under sleeve',
    book: 'Complete your under-sleeve armhole using your side body.',
    reading: 'As on the 1938 reefer, step one allowance from the under forearm corner (0) toward the hindarm and crown. The 39° bearing is measured from the cross line.',
    resolve: (c) => {
      const rad = 39 * Math.PI / 180;
      return up(left(c.p('0'), A * Math.cos(rad)), A * Math.sin(rad));
    },
  },
  {
    id: 'EU',
    part: 'under sleeve',
    book: 'Join 6-14 curve in at elbow 1/2 inch',
    reading: 'Carry the 0–6 separation through the elbow as on the reefer.',
    resolve: (c) => left(c.p('E'), dist(c.p('0'), c.p('6'))),
  },
  {
    id: 'UH',
    part: 'under sleeve',
    book: 'Mark 13 mark 14 from 10',
    reading: 'Mark the same separation back from 14 along the cuff as a guide before walking the forearm.',
    resolve: (c) => along(c.p('14'), c.p('13'), dist(c.p('0'), c.p('6'))),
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
