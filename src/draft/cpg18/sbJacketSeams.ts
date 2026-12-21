/**
 * The shaped edges of Diagram 14's back and forepart.
 *
 * The page shapes almost nothing in words — "Shape the centre back seam", "shape front
 * shoulder", "shape gorge and complete shape of lapel", "shape front edge", "Shape the
 * bottom edge run" — so every run here is built from the book's points and the plate's
 * drawing, and every figure that drawing supplies is declared below with the rows it was
 * read from. No run is ruled between two points unless the ink is straight there.
 */

import { crossingY } from '../../geom/split';
import { applyToPath, fromRotate } from '../../geom/mat';
import { pointAt, reverseRun } from '../../geom/path';
import { along } from '../bookGeometry';
import type { Path, Point } from '../../geom/types';
import { buildRun, fairThrough, type SeamRun } from '../seams';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { dist } from '../../geom/vec';
import type { SbJacketPointId, SbJacketPoints } from './sbJacket';

export const SB_JACKET_SEAM_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backNeckSag',
    label: 'Back neck sag, below the O→10 chord',
    value: 0.25,
    min: 0.15,
    max: 0.27,
    step: 0.005,
    unit: 'in',
    basis: 'read',
    why: 'The drawn neck lies on the top line out to about 1.8in and then rises to 10: 0.03in above the line at 1.3in and 1.8, 0.29 at 2.3, 0.54 at 2.8. Against the O→10 chord that is about a third of an inch at the middle — DEEPER than this run can be built, because it leaves O square to the back seam; the window is 0.15 to 0.27 and this sits near the top of it. The page says nothing about the neck',
  },
  {
    key: 'backShoulderHollow',
    label: 'Back shoulder hollow, below the 10→26 chord',
    value: 0.12,
    min: 0,
    max: 0.2,
    step: 0.005,
    unit: 'in',
    basis: 'read',
    why: 'The tailor: "hollow". The drawn shoulder stands 0.07in below its 10→26 chord at 4in across, 0.13 at 5, 0.11 at 6, 0.02 at 7 and on it after',
  },
  {
    key: 'forepartSeamRound',
    label: 'Forepart side seam, rounded back off the 30→34 chord',
    value: 0.22,
    min: 0,
    max: 0.4,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The drawn seam stands 0.18in behind its 30→34 chord at the chest line, 0.22 at 3in below it, 0.21 at 6; drafted on the chord it looked "very hollow" to the tailor against the drawing',
  },

  {
    key: 'frontScyeBow',
    label: 'Front scye bow, off the 28→29 chord',
    value: 0.5,
    min: 0.3,
    max: 0.7,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The plate draws the 28→29 chord as a dash line and the scye beside it: 0.55in off it across at 5in below the top line, 0.57 at 5½, which is 0.49 and 0.51 square to it',
  },

  {
    key: 'scyeLeaving28',
    label: 'Front scye, off plumb leaving 28',
    value: 40,
    min: 39,
    max: 50,
    step: 0.5,
    unit: 'deg',
    basis: 'guessed',
    why: 'The drawn run from 28 toward the bow reads 36° off plumb over its first readable half inch, 3½ to 4in below the top line, and steepens going down, so it is flatter than that at 28, where the ink runs into the shoulder\'s. Below about 39° the run bends the wrong way for its first inch',
  },
  {
    key: 'scyeRiseAtStep',
    label: 'Front scye, off level arriving at its step',
    value: 55,
    min: 35,
    max: 75,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'The drawn underarm from 37 rises at about 55° off level over its last half inch, then turns level into 30 — the step',
  },
  {
    key: 'gorgeLeaving20',
    label: 'The neck curve, off plumb leaving 20',
    value: 15,
    min: 0,
    max: 35,
    step: 1,
    unit: 'deg',
    basis: 'guessed',
    why: 'The drawn neck leaves 20 steeply and sweeps forward through the ¾in station off 42 into the gorge line. Its first quarter inch is merged with the shoulder\'s ink; a guess',
  },
];

const fig = (key: string, t: SeamTuning | undefined): number => figureIn(SB_JACKET_SEAM_FIGURES, key, t);
const deg = (d: number): number => (d * Math.PI) / 180;
const PLUMB_DOWN: Point = { x: 0, y: -1 };
const PLUMB_UP: Point = { x: 0, y: 1 };
const unit = (a: Point, b: Point): Point => {
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
};

// -- the back -------------------------------------------------------------------

export function backNeck(p: SbJacketPoints, t?: SeamTuning): SeamRun<SbJacketPointId> {
  return buildRun(p, 'O', [
    {
      kind: 'curve',
      to: '10',
      shape: [
        // Square across the back seam, which is plumb from O to 7.
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        { kind: 'depth', by: fig('backNeckSag', t), toward: p['1'] },
      ],
    },
  ]);
}

/**
 * The back shoulder, hollowed as drawn: 0.07in below its 10→26 chord at 4in across, 0.13
 * at 5, 0.11 at 6, 0.02 at 7 and none after — the hollow sits toward the neck and runs out
 * before 26.
 */
export function backShoulder(p: SbJacketPoints, t?: SeamTuning): SeamRun<SbJacketPointId> {
  return buildRun(p, '10', [
    {
      kind: 'curve',
      to: '26',
      shape: [
        { kind: 'depth', by: fig('backShoulderHollow', t), toward: p['1'] },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * The back scye, the standard shape — the tailor: "standard back scye shape from
 * 26-22-30". From 26, its curvature running out there as the ruler lifts at the shoulder
 * point (the house's other lounges draw theirs so), round to 22 on the line squared up
 * from 21, arriving plumb, and down the line to the step at 30's height. It bends one way
 * from end to end. The plate draws it leaving 26 steeper, 8° off plumb against the 26→22
 * chord's 18°, which cannot come round into the step without turning back at 22.
 */
export function backScye(p: SbJacketPoints): SeamRun<SbJacketPointId> {
  return buildRun(p, '26', [
    {
      kind: 'curve',
      to: '22',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: PLUMB_DOWN },
      ],
    },
    { kind: 'line', to: 'SB' },
  ]);
}

/** The house's step, ¼in, on each piece either side of 30: "½in. for two seams". */
export const STEP = 0.25;

/** The back's step, from the foot of its scye forward to 30: net. */
export function backStep(p: SbJacketPoints): Path {
  return { start: { ...p['SB'] }, segments: [{ kind: 'line', to: { ...p['30'] } }] };
}

/**
 * The back's side seam, from 30: back to the construction line by 21, in to the waist at
 * 32, out over the seat through 33, plumb to the bottom. The drawn one runs 8.65in across
 * at the chest line, 8.39 at 3in below it, 7.99 at 5, 7.69 at the waist and plumb there,
 * 8.12 at the seat line and plumb below.
 */
export function backSideSeam(p: SbJacketPoints): Path {
  return {
    start: { ...p['30'] },
    segments: fairThrough([p['30'], p['21'], p['32'], p['33'], p['BB']], { start: unit(p['30'], p['21']), end: PLUMB_DOWN }),
  };
}

export function backHem(p: SbJacketPoints): SeamRun<SbJacketPointId> {
  return buildRun(p, 'BB', [{ kind: 'line', to: 'CB' }]);
}

/**
 * The back seam leaves the construction line this far below 7, as drawn: the ink is on
 * the line to about 6in below the top and ruled from there to the waist.
 */
const BACK_SEAM_LEAVES_BELOW_7 = 2;

/**
 * "Shape the centre back seam". Up plumb from the bottom to 6, springing out to 5 at the
 * waist — the drawn run is 0.54in in at the seat line, 0.65 at 4in above it, 0.84 an inch
 * below the waist, and arrives at 5 leaning about 3° — then RULED up toward 7, because the
 * ink is straight there: 0.10in in at 8in below the top, 0.21 at 9, 0.35 at 11, 0.44 at 12,
 * 0.61 at 14, 0.78 at 16, within 0.02in of one line. It rounds onto the construction line
 * about 2in below 7 and runs up the line to O. The waist at 5 is the seam's corner, as
 * drawn: the ruled run above meets the springing run below there.
 */
export function centreBackSeam(p: SbJacketPoints): Path {
  const toSeven = unit(p['5'], p['7']);
  const rejoin = along(p['5'], p['7'], Math.hypot(p['7'].x - p['5'].x, p['7'].y - p['5'].y) - BACK_SEAM_LEAVES_BELOW_7);
  const lean = deg(3);
  return {
    start: { ...p['CB'] },
    segments: [
      { kind: 'line', to: { ...p['6'] } },
      ...fairThrough([p['6'], p['5']], { start: PLUMB_UP, end: { x: Math.sin(lean), y: Math.cos(lean) } }),
      { kind: 'line', to: rejoin },
      ...fairThrough([rejoin, p['7']], { start: toSeven, end: PLUMB_UP }),
      { kind: 'line', to: { ...p['O'] } },
    ],
  };
}

// -- the forepart -----------------------------------------------------------------

/**
 * "shape front shoulder": the drawn run leaves 20 along the guide line to 24 — the ink
 * lies on the dash line for the first four inches — and drops the half inch to 28 at its
 * end.
 */
export function forepartShoulder(p: SbJacketPoints): SeamRun<SbJacketPointId> {
  const guide = unit(p['20'], p['24']);
  return buildRun(p, '20', [
    {
      kind: 'curve',
      to: '28',
      shape: [
        { kind: 'tangent', end: 'start', dir: guide },
        { kind: 'flat', end: 'start' },
      ],
    },
  ]);
}

/** The forepart's scye ends a step in front of 30, level with it. */
export function scyeEnd(p: Pick<SbJacketPoints, '30'>): Point {
  return { x: p['30'].x + STEP, y: p['30'].y };
}

/** The forepart's step, from the scye's end back to 30: net. */
export function forepartStep(p: SbJacketPoints): Path {
  const end = scyeEnd(p);
  return { start: end, segments: [{ kind: 'line', to: { ...p['30'] } }] };
}

function frontScyeLeaving(t?: SeamTuning): Point {
  const a = deg(fig('scyeLeaving28', t));
  return { x: Math.sin(a), y: -Math.cos(a) };
}

function frontScyeArriving(t?: SeamTuning): Point {
  const r = deg(fig('scyeRiseAtStep', t));
  return { x: -Math.cos(r), y: Math.sin(r) };
}

/**
 * The front scye, one fair run: from 28 at `scyeLeaving28`, bowed half an inch off the
 * 28→29 chord, through 29, round the base at 37 on the chest line, and up to its step in
 * front of 30. Only its
 * two end directions are pinned; 37, the lowest point, takes whatever direction the fair
 * run gives it.
 */
export function frontScye(p: Pick<SbJacketPoints, '28' | '29' | '37' | '30'>, t?: SeamTuning): Path {
  return jacketFrontScye(p['28'], p['29'], p['37'], scyeEnd(p), t);
}

/** Diagram 15 transfers this same round to the sleeve. Keep each style's own stations. */
export function jacketFrontScye(a: Point, b: Point, base: Point, foot: Point, t?: SeamTuning): Path {
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  const bow = fig('frontScyeBow', t);
  // The chord runs down and forward; its forward normal is (−dy, dx) over its length.
  const m = {
    x: (a.x + b.x) / 2 - ((b.y - a.y) / chord) * bow,
    y: (a.y + b.y) / 2 + ((b.x - a.x) / chord) * bow,
  };
  return {
    start: { ...a },
    segments: fairThrough([a, m, b, base, foot], { start: frontScyeLeaving(t), end: frontScyeArriving(t) }),
  };
}

export function jacketPitch(scye: Path, station: Point): Point {
  // Walk from the side seam so the shoulder cannot supply the first crossing.
  const lower = reverseRun(scye);
  const loc = crossingY(applyToPath(fromRotate(Math.PI / 2), lower), station.x - 0.625);
  if (!loc) throw Error('Front pitch falls outside the scye');
  return pointAt(lower, loc);
}

/** A single cubic for 26–22 in the panel drafts. Leave the shoulder flat
 * (collinear controls), covering half the inset per third, and arrive plumb. */
export function jacketBackHead(a: Point, b: Point) {
  return {
    kind: 'cubic' as const,
    c1: { x: (a.x + b.x) / 2, y: a.y + (b.y - a.y) / 3 },
    c2: { x: b.x, y: b.y + (a.y - b.y) / 3 },
    to: b,
  };
}

/**
 * The forepart's side seam, 30 through 34 and 35 to 36, ROUNDED toward the back above the
 * waist as drawn: the ink stands 0.18in off the 30→34 chord at the chest line, 0.22 at 3in
 * below it and 0.21 at 6 (`forepartSeamRound`) — the tailor: "this bit looks very hollow,
 * see curve". Below the waist it runs back to 35 and plumb to the bottom.
 */
export function forepartSideSeam(p: SbJacketPoints, t?: SeamTuning): Path {
  const a = p['30'];
  const b = p['34'];
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  const round = fig('forepartSeamRound', t);
  // The chord runs down; its normal toward the back is (dy, −dx) over its length.
  const m = {
    x: (a.x + b.x) / 2 + ((b.y - a.y) / chord) * round,
    y: (a.y + b.y) / 2 - ((b.x - a.x) / chord) * round,
  };
  return {
    start: { ...a },
    segments: fairThrough([a, m, b, p['35'], p['36']], { start: unit(a, m), end: PLUMB_DOWN }),
  };
}

export function forepartHem(p: SbJacketPoints): SeamRun<SbJacketPointId> {
  return buildRun(p, '36', [{ kind: 'line', to: 'FH' }]);
}

/** The hem's direction, 36 → 18: what "parallel to the hem" means on this coat. */
export function hemDir(p: SbJacketPoints): Point {
  const len = dist(p['36'], p['18']);
  return { x: (p['18'].x - p['36'].x) / len, y: (p['18'].y - p['36'].y) / len };
}

/**
 * "shape front edge": plumb down from 43, 1¼in out at the waist, in to the seat line and
 * round onto the hem, arriving along it. Built downward.
 */
export function frontEdge(p: SbJacketPoints): Path {
  const d = hemDir(p);
  return {
    start: { ...p['43'] },
    segments: fairThrough([p['43'], p['FW'], p['FS'], p['FH']], { start: PLUMB_DOWN, end: { x: -d.x, y: -d.y } }),
  };
}

/** The lapel's edge, the point down to the break at 43: drawn straight. */
export function lapelEdge(p: SbJacketPoints): SeamRun<SbJacketPointId> {
  return buildRun(p, 'LP', [{ kind: 'line', to: '43' }]);
}

/** The lapel's top edge, from the notch at 41 out to the point: drawn straight. */
export function lapelTop(p: SbJacketPoints): SeamRun<SbJacketPointId> {
  return buildRun(p, '41', [{ kind: 'line', to: 'LP' }]);
}

/**
 * "shape gorge": from 20 through the ¾in station off 42 into the gorge line at 45,
 * arriving along it, and on along the line to 41.
 */
export function gorge(p: SbJacketPoints, t?: SeamTuning): Path {
  const len = Math.hypot(p['41'].x - p['45'].x, p['41'].y - p['45'].y);
  const along = { x: (p['41'].x - p['45'].x) / len, y: (p['41'].y - p['45'].y) / len };
  const leaving = deg(fig('gorgeLeaving20', t));
  return {
    start: { ...p['20'] },
    segments: [
      ...fairThrough([p['20'], p['GN'], p['45']], { start: { x: Math.sin(leaving), y: -Math.cos(leaving) }, end: along }),
      { kind: 'line', to: { ...p['41'] } },
    ],
  };
}
