/**
 * The No. 1 Dress Jacket's shaped edges.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE PAGE SAYS ABOUT SHAPE
 * ---------------------------------------------------------------------------
 * *"shape the back neck"*, *"Draw back shoulder seam"*, *"Connect 11–12"*, *"draw the back
 * side body seam from 12 through 13, and 14 to 15"*, *"join X to 17 on a slight curve"*,
 * *"shape the scye … hollowing ½″ behind the guide line"*, *"draw the side-seams"*, *"Shape
 * the bottom edges, as shown"*. One figure (the ½in hollow, a point in the table) and the
 * rest is the plate's. What the construction settles, and so needs no figure:
 *
 * - **the back neck leaves 0 level**: the centre back is a fold, a mirror join;
 * - **every waist point is the seam's extremum**, so plumb: 14 and 28 on the patrol seam,
 *   N and 27 on the side seam; and the waist is the inflection of each, not a corner;
 * - **the side seams are plumb at 29 and 30** and ruled plumb from there to the bottom, as
 *   the plate draws them;
 * - **the armhole is carried across the shoulder seam and the patrol seam** through the
 *   sewn transform, so it has no corner at either;
 * - **the front neck leaves 23 plumb** down 22's vertical and arrives along the line
 *   from 31, a quarter-oval.
 *
 * Measured on the plate, drawn minus chord at half-inch rows through the frame:
 *
 * - back scye 11 → 12: within 0.06in of its chord everywhere — ruled;
 * - back shoulder 7 → 11: up to 0.11in below its chord — Vol. I's hollow;
 * - forepart shoulder 23 → 25: up to 0.26in above its chord; drawn with the back's figure,
 *   the tailor's rule that the front shoulder takes the back's curve;
 * - back neck 0 → 7: up to 0.30in below its chord;
 * - the side body's edge 28 → 15 within 0.03in of its chord; the back's 14 → 15 comes out to
 *   3.0in by the seat line and runs plumb to 15.
 */

import type { Path, Point, Segment } from '../../geom/types';
import { shapeBetween } from '../../geom/shaper';
import { edgeLength } from '../../geom/arclen';
import { endTangent, reverseRun, startTangent } from '../../geom/path';
import { applyToVector, invert } from '../../geom/mat';
import { joinSide, sewnFlat, type JoinSide } from '../joins';
import { buildRun, fairThrough, type SeamRun, type Stretch } from '../seams';
import { awayFrom, evenBow, halfway } from '../bookGeometry';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { No1DressPointId, No1DressPoints } from './no1DressJacket';

export const NO1_DRESS_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backNeckSag',
    label: 'Back neck, depth below its chord 0 → 7',
    value: 0.3,
    min: 0.1,
    max: 0.4,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The plate\'s back neck leaves 0 level and stands 0.30in below its chord at its fullest',
  },
  {
    key: 'backShoulderHollow',
    label: 'Back shoulder hollow, and the forepart shoulder\'s round',
    value: 0.11,
    min: 0,
    max: 0.3,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The plate\'s back shoulder stands 0.11in below its chord, Vol. I\'s 0.10. The forepart\'s is drawn with the same figure, the tailor\'s rule for MTOC\'s shoulders; the plate rounds it 0.26',
  },
  {
    key: 'backScyeHollow',
    label: 'Back scye 11 → 12, hollowed into the back off its chord',
    value: 0.19,
    // 0.07 to 0.22 builds: outside it the side body scye and the forepart's cannot run on from the arrival at 12.
    min: 0.07,
    max: 0.22,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'The tailor: this part of the armhole "is missing the curve". The plate\'s ink stands only 0.06 off the chord; 0.19 brings the scye to plumb at 12, and the side body\'s scye, carried on from it at X, then leaves X about as the plate draws it',
  },
  {
    key: 'sidebodyScyeBow',
    label: 'The side body\'s scye X → 17B, bowed toward the back off its chord',
    value: 0.2,
    // 0.15 to 0.20 builds: leaving X on the back scye's direction, a shallower bow leaves the
    // forepart's scye nothing it can run on from, and a deeper one cannot hold that start.
    min: 0.15,
    max: 0.2,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'The tailor, on the armhole laid together: "this part looks flat". Drawn straight into the step it bent about 22° in 2½in, a radius near 6½in between the back scye\'s 6in and the forepart\'s tight turn under the arm; bowed 0.2in, the most that builds, it arrives at the step 27° forward of plumb and the armhole tightens toward the bottom',
  },
  {
    key: 'forepartShoulderRound',
    label: 'Forepart shoulder 23 → 25, rounded outward off its chord',
    value: 0.26,
    min: 0,
    max: 0.4,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The plate rounds it 0.26 above its chord; the tailor: "needs to be slightly curving outwards". At the back\'s 0.11 it read as straight',
  },
  {
    key: 'patrolLeaves12',
    label: 'The back\'s patrol seam leaving 12, below level',
    value: 16,
    // 12 to 32 degrees builds; the arc through 13 to plumb at 14 cannot be drawn from outside it.
    min: 12,
    max: 32,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: '"draw the back side body seam from 12 through 13" — the plate\'s arc leaves 12 16° below level, heading back',
  },
  {
    key: 'patrolLeavesX',
    label: 'The side body\'s patrol seam leaving X, below level',
    value: 8,
    // 0 to 12 degrees builds; steeper, the side body's arc cannot reach 13 fair.
    min: 0,
    max: 12,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'The plate\'s second arc leaves X 8° below level and joins the back\'s about 2.5in behind 12',
  },
];

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(NO1_DRESS_FIGURES, key, t);

type Run = SeamRun<No1DressPointId>;

const PLUMB_DOWN: Point = { x: 0, y: -1 };
const PLUMB_UP: Point = { x: 0, y: 1 };

const unit = (a: Point, b: Point): Point => {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
};

const deg = (d: number): number => (d * Math.PI) / 180;

const reversed = (v: Point): Point => ({ x: -v.x, y: -v.y });

// -- the neck, shared with the point table ------------------------------------------------

/** The back neck 0 → 7: level at 0, `backNeckSag` below the chord toward line 1. */
function backNeckSegments(p0: Point, p7: Point, toward: Point, sag: number): Segment[] {
  return shapeBetween(p0, p7, [
    { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
    { kind: 'depth', by: sag, toward },
  ]).segments;
}

/** The front neck 23 → 32: plumb down from 23, arriving along the line from 31. */
function frontNeckSegments(p23: Point, p32: Point, along: Point): Segment[] {
  return shapeBetween(p23, p32, [
    { kind: 'tangent', end: 'start', dir: PLUMB_DOWN },
    { kind: 'tangent', end: 'end', dir: along },
  ]).segments;
}

/**
 * 32: on the line 31 → 33, where the back neck and the front neck together measure
 * `drafted` — the page's ½ neck + 1in plus the ½in dart. Found by halving the interval;
 * if the front neck is still short at 33, 32 is 33.
 */
export function frontNeckPoint(
  p0: Point,
  p7: Point,
  p1: Point,
  p23: Point,
  p31: Point,
  p33: Point,
  drafted: number,
  t: SeamTuning | undefined,
): Point {
  const back = edgeLength({ start: p0, segments: backNeckSegments(p0, p7, p1, figure('backNeckSag', t)) });
  const along = unit(p31, p33);
  const at = (x: number): Point => ({ x, y: p31.y + (along.y / along.x) * (x - p31.x) });
  const front = (x: number): number => edgeLength({ start: p23, segments: frontNeckSegments(p23, at(x), along) });
  const want = drafted - back;
  let lo = p23.x + 0.5;
  let hi = p33.x;
  if (front(hi) <= want) return at(hi);
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (front(mid) < want) lo = mid;
    else hi = mid;
  }
  return at((lo + hi) / 2);
}

/**
 * Where a run from 25 crosses the height `y` in front of `xMin` — sampled; the front pitch
 * is a mark on the front scye as it comes down past 26.
 */
export function scyeAtHeight(p: No1DressPoints, segments: readonly Segment[], y: number, xMin: number): Point {
  let from = p['25'];
  let best: Point | null = null;
  for (const seg of segments) {
    const at = (u: number): Point => {
      if (seg.kind === 'line') return { x: from.x + (seg.to.x - from.x) * u, y: from.y + (seg.to.y - from.y) * u };
      const v = 1 - u;
      return {
        x: v ** 3 * from.x + 3 * v * v * u * seg.c1.x + 3 * v * u * u * seg.c2.x + u ** 3 * seg.to.x,
        y: v ** 3 * from.y + 3 * v * v * u * seg.c1.y + 3 * v * u * u * seg.c2.y + u ** 3 * seg.to.y,
      };
    };
    let prev = at(0);
    for (let i = 1; i <= 200; i++) {
      const q = at(i / 200);
      if ((prev.y - y) * (q.y - y) <= 0 && prev.y !== q.y) {
        const w = (y - prev.y) / (q.y - prev.y);
        const hit = { x: prev.x + (q.x - prev.x) * w, y };
        if (hit.x > xMin && (best === null || hit.x > best.x)) best = hit;
      }
      prev = q;
    }
    from = seg.to;
  }
  if (best === null) throw new Error('scyeAtHeight: the scye does not reach that height in front of the given line');
  return best;
}

// -- the back ---------------------------------------------------------------------------

export function backNeck(p: No1DressPoints, t?: SeamTuning): Run {
  return buildRun(p, '0', [{ kind: 'placed', to: '7', segments: backNeckSegments(p['0'], p['7'], p['1'], figure('backNeckSag', t)) }]);
}

/** The back shoulder 7 → 11, hollowed evenly toward 9. */
export function backShoulder(p: No1DressPoints, t?: SeamTuning): Run {
  return buildRun(p, '7', [{ kind: 'curve', to: '11', shape: evenBow(p['7'], p['11'], figure('backShoulderHollow', t), p['9']) }]);
}

/**
 * *"Connect 11–12 for the upper part of back scye"* — hollowed evenly into the back by
 * `backScyeHollow`, so the armhole runs round rather than ruled (the tailor).
 */
export function backScye(p: No1DressPoints, t?: SeamTuning): Run {
  return buildRun(p, '11', [{ kind: 'curve', to: '12', shape: evenBow(p['11'], p['12'], figure('backScyeHollow', t), p['9']) }]);
}

/**
 * The back's edge of the patrol seam, 12 → 13 → 14 → 15S → 15. One fair curve through 13
 * from `patrolLeaves12` to plumb at the waist, 14 being the back's narrowest; then out over
 * the seat to the hip at 15S, and plumb from there to the hem.
 */
export function backPatrol(p: No1DressPoints, t?: SeamTuning): Run {
  const a = deg(figure('patrolLeaves12', t));
  return buildRun(p, '12', [
    { kind: 'placed', to: '14', segments: fairThrough([p['12'], p['13'], p['14']], { start: { x: -Math.cos(a), y: -Math.sin(a) }, end: PLUMB_DOWN }) },
    // Out over the seat to the hip at 15S, plumb at both ends — the waist its inflection —
    // and plumb on to the hem (the tailor).
    {
      kind: 'curve',
      to: '15S',
      shape: [
        { kind: 'tangent', end: 'start', dir: PLUMB_DOWN },
        { kind: 'tangent', end: 'end', dir: PLUMB_DOWN },
        { kind: 'curvature', end: 'start', kappa: 0 },
      ],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: '15' },
  ]);
}

export function backHem(p: No1DressPoints): Run {
  return buildRun(p, '15', [{ kind: 'line', to: '5' }]);
}

/** *"0–1–2–3–4–5 is the centre back, laid on the crease edge of the material"* — a fold. */
export function centreBackFold(p: No1DressPoints): Run {
  return buildRun(p, '5', [{ kind: 'line', to: '0' }]);
}

// -- the side body ---------------------------------------------------------------------

/**
 * The side body's edge of the patrol seam, walked up: 15 → 28 → 13 → X. From the hem
 * bowed out toward the back by `sidebodySeatSpring` into 28 plumb, then one fair curve through 13 arriving at X on `patrolLeavesX`
 * reversed. Built from those four points alone, so the scye can be carried across it.
 */
export function sidebodyPatrol(p: No1DressPoints, t?: SeamTuning): Run {
  const a = deg(figure('patrolLeavesX', t));
  return buildRun(p, '15', [
    // Plumb at 28, the side body's waist, and bowed out toward the back over the seat
    // through HS, the tailor's.
    { kind: 'placed', to: '28', segments: sidebodyBelowWaist(p) },
    { kind: 'placed', to: 'X', segments: fairThrough([p['28'], p['13'], p['X']], { start: PLUMB_UP, end: { x: Math.cos(a), y: Math.sin(a) } }) },
  ]);
}

/**
 * The side body's patrol edge from 15 up to 28: plumb from the hem to the hip at 15S, then one
 * fair curve through the knot HS the tailor set behind the chord to 28, plumb at both ends;
 * walked up.
 */
function sidebodyBelowWaist(p: No1DressPoints): Segment[] {
  const down = fairThrough([p['28'], p['HS'], p['15S']], { start: PLUMB_DOWN, end: PLUMB_DOWN });
  return [{ kind: 'line', to: { ...p['15S'] } }, ...reverseRun({ start: p['28'], segments: down }).segments];
}

/**
 * A direction in one piece, carried onto the other across the seam they are sewn by —
 * through the sewn transform, never by angle arithmetic (`waistline.ts`'s one idea).
 */
function acrossJoin(onto: Path, ontoBody: Point, moving: Path, movingBody: Point, dir: Point): Point {
  const ontoSide: JoinSide = { ...joinSide(onto), body: ontoBody };
  const movingSide: JoinSide = { ...joinSide(moving), body: movingBody };
  const unsewn = invert(sewnFlat(ontoSide, movingSide));
  if (unsewn === null) throw new Error('acrossJoin: the sewn transform is singular');
  return applyToVector(unsewn, dir);
}

/**
 * The side body's scye, X → 17B: *"join X to 17 on a slight curve"*. Leaves X on the back
 * scye's own direction at 12, carried across the patrol seam, and bows `sidebodyScyeBow` off
 * its chord toward the back; the forepart's scye runs on from wherever it arrives.
 */
export function sidebodyScye(p: No1DressPoints, t?: SeamTuning): Run {
  const backPatrolEdge: Path = { start: p['12'], segments: backPatrol(p, t).segments };
  const sidebodyEdge = reverseRun({ start: p['15'], segments: sidebodyPatrol(p, t).segments });
  const leaving = acrossJoin(backPatrolEdge, halfway(p['1'], p['9']), sidebodyEdge, p['M'], endTangent(p['11'], backScye(p, t).segments));
  return buildRun(p, 'X', [
    { kind: 'curve', to: '17B', shape: [{ kind: 'tangent', end: 'start', dir: leaving }, { kind: 'depth', by: figure('sidebodyScyeBow', t), toward: awayFrom(p['X'], p['17B'], p['19']) }] },
  ]);
}

export function sidebodyStep(p: No1DressPoints): Run {
  return buildRun(p, '17B', [{ kind: 'line', to: '17' }]);
}

/**
 * A side seam from the chest line to the seat: in to the waist and plumb there with its
 * curvature run out, then out over the seat to plumb again. `waist` and `seat` are the
 * seam's own points.
 */
function sideSeamStretches(waist: No1DressPointId, seat: No1DressPointId): Stretch<No1DressPointId>[] {
  return [
    {
      kind: 'curve',
      to: waist,
      shape: [
        { kind: 'tangent', end: 'start', dir: PLUMB_DOWN },
        { kind: 'tangent', end: 'end', dir: PLUMB_DOWN },
        { kind: 'curvature', end: 'end', kappa: 0 },
      ],
      opts: { allowInflection: true },
    },
    {
      kind: 'curve',
      to: seat,
      shape: [
        { kind: 'tangent', end: 'start', dir: PLUMB_DOWN },
        { kind: 'tangent', end: 'end', dir: PLUMB_DOWN },
        { kind: 'curvature', end: 'start', kappa: 0 },
      ],
      opts: { allowInflection: true },
    },
  ];
}

/** The side body's side seam, the whole of it: 17 → 16 → N → 29, and plumb on to the bottom. */
function sidebodySeamLine(p: No1DressPoints): Segment[] {
  return buildRun(p, '17', [{ kind: 'line', to: '16' }, ...sideSeamStretches('N', '29')]).segments.concat([
    { kind: 'line', to: { x: p['29'].x, y: p['5'].y } },
  ]);
}

/** The forepart's side seam, the whole of it: 17 → 16 → 27 → 30, and plumb on to the bottom. */
function forepartSeamLine(p: No1DressPoints): Segment[] {
  return buildRun(p, '17', [{ kind: 'line', to: '16' }, ...sideSeamStretches('27', '30')]).segments.concat([
    { kind: 'line', to: { x: p['30'].x, y: p['5'].y } },
  ]);
}

/** Split a run from `start` where it first comes down to the height `y`. */
function splitAtY(start: Point, segments: readonly Segment[], y: number): { at: Point; before: Segment[]; after: Segment[] } {
  const before: Segment[] = [];
  let from = start;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]!;
    const lo = Math.min(from.y, seg.to.y);
    const hi = Math.max(from.y, seg.to.y);
    if (y >= lo && y <= hi && from.y !== seg.to.y) {
      if (seg.kind === 'line') {
        const u = (y - from.y) / (seg.to.y - from.y);
        const at = { x: from.x + (seg.to.x - from.x) * u, y };
        return { at, before: [...before, { kind: 'line', to: at }], after: [{ kind: 'line', to: seg.to }, ...segments.slice(i + 1)] };
      }
      const ys = (u: number): number => {
        const v = 1 - u;
        return v ** 3 * from.y + 3 * v * v * u * seg.c1.y + 3 * v * u * u * seg.c2.y + u ** 3 * seg.to.y;
      };
      let a = 0;
      let b = 1;
      for (let k = 0; k < 60; k++) {
        const m = (a + b) / 2;
        if (Math.sign(ys(m) - y) === Math.sign(ys(a) - y)) a = m;
        else b = m;
      }
      const u = (a + b) / 2;
      const lerp = (P: Point, Q: Point): Point => ({ x: P.x + (Q.x - P.x) * u, y: P.y + (Q.y - P.y) * u });
      const p01 = lerp(from, seg.c1), p12 = lerp(seg.c1, seg.c2), p23 = lerp(seg.c2, seg.to);
      const p012 = lerp(p01, p12), p123 = lerp(p12, p23);
      const at = lerp(p012, p123);
      return {
        at,
        before: [...before, { kind: 'cubic', c1: p01, c2: p012, to: at }],
        after: [{ kind: 'cubic', c1: p123, c2: p23, to: seg.to }, ...segments.slice(i + 1)],
      };
    }
    before.push(seg);
    from = seg.to;
  }
  throw new Error('splitAtY: the run never comes down to that height');
}

/** The vent's top on each side seam: where it comes down to 4½in above the bottom. Used by the point table. */
export function ventTop(p: No1DressPoints, piece: 'sidebody' | 'forepart', y: number): Point {
  return splitAtY(p['17'], piece === 'sidebody' ? sidebodySeamLine(p) : forepartSeamLine(p), y).at;
}

/** *"draw the side-seams from 17 through 16 to N and 29"* — the side body's, sewn from 17 down to the vent's top at V29. */
export function sidebodySideSeam(p: No1DressPoints): Path {
  return { start: { ...p['17'] }, segments: splitAtY(p['17'], sidebodySeamLine(p), p['V29'].y).before };
}

/** Below the vent's top the seam line is the vent's fold: on through 29 and plumb to the bottom. */
export function sidebodyVentFold(p: No1DressPoints): Path {
  return { start: { ...p['V29'] }, segments: splitAtY(p['17'], sidebodySeamLine(p), p['V29'].y).after };
}

/** The side body's vent: out square to V29X and plumb down to the bottom. *"mark the vents"*. */
export function sidebodyVent(p: No1DressPoints): Run {
  return buildRun(p, 'V29', [{ kind: 'line', to: 'V29X' }, { kind: 'line', to: '29H' }]);
}

export function sidebodyHem(p: No1DressPoints): Run {
  return buildRun(p, '29H', [{ kind: 'line', to: '15' }]);
}

// -- the forepart ------------------------------------------------------------------------

/** The forepart shoulder 23 → 25, rounded outward, away from the scye, by `forepartShoulderRound`. */
export function forepartShoulder(p: No1DressPoints, t?: SeamTuning): Run {
  return buildRun(p, '23', [
    { kind: 'curve', to: '25', shape: evenBow(p['23'], p['25'], figure('forepartShoulderRound', t), awayFrom(p['23'], p['25'], p['19'])) },
  ]);
}

/**
 * The front scye, 25 → SK → 26 → 19 → 17F: *"shape the scye from 25 through 26 and 19 to
 * 17, hollowing ½″ behind the guide line"*. One fair curve through the book's points and
 * the hollow, both ends carried across their seams: it leaves 25 on the back scye's
 * direction at 11 (the shoulder seam), and arrives at the step on the side body scye's own
 * arrival at its step (the side seam, whose two edges run as one line from 17).
 */
export function frontScye(p: No1DressPoints, t?: SeamTuning): Run {
  const backShoulderEdge = reverseRun({ start: p['7'], segments: backShoulder(p, t).segments });
  const foreShoulderEdge = reverseRun({ start: p['23'], segments: forepartShoulder(p, t).segments });
  const leaving = acrossJoin(backShoulderEdge, halfway(p['1'], p['9']), foreShoulderEdge, p['22'], reversed(startTangent(p['11'], backScye(p, t).segments)));
  const intoStep = endTangent(p['X'], sidebodyScye(p, t).segments);
  const sidebodySeam: Path = sidebodySideSeam(p);
  const forepartSeam: Path = forepartSideSeam(p);
  const carried = acrossJoin(sidebodySeam, halfway(p['28'], p['N']), forepartSeam, p['22'], intoStep);
  return buildRun(p, '25', [
    {
      kind: 'placed',
      to: '17F',
      segments: fairThrough([p['25'], p['SK'], p['26'], p['19'], p['17F']], { start: leaving, end: { x: -carried.x, y: -carried.y } }),
    },
  ]);
}

export function forepartStep(p: No1DressPoints): Run {
  return buildRun(p, '17F', [{ kind: 'line', to: '17' }]);
}

/** *"… and 27 and 30, continuing to the bottom"* — the forepart's, sewn from 17 down to the vent's top at V30. */
export function forepartSideSeam(p: No1DressPoints): Path {
  return { start: { ...p['17'] }, segments: splitAtY(p['17'], forepartSeamLine(p), p['V30'].y).before };
}

/** The forepart's vent fold: its seam line below the vent's top. */
export function forepartVentFold(p: No1DressPoints): Path {
  return { start: { ...p['V30'] }, segments: splitAtY(p['17'], forepartSeamLine(p), p['V30'].y).after };
}

/** The forepart's vent: back square to V30X and plumb down to the bottom. */
export function forepartVent(p: No1DressPoints): Run {
  return buildRun(p, 'V30', [{ kind: 'line', to: 'V30X' }, { kind: 'line', to: '30H' }]);
}

/**
 * *"Shape the bottom edges, as shown"*: falling from the side seam and coming round to run
 * level into D, then straight across to G — the tailor: D–G is horizontal.
 */
export function forepartHem(p: No1DressPoints): Run {
  return buildRun(p, '30H', [
    { kind: 'curve', to: 'D', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 1, y: 0 } }] },
    { kind: 'line', to: 'G' },
  ]);
}

/** The forepart's hem height at `x`, sampled off its drawn run — what a pocket is set parallel to. */
export function hemYAt(p: No1DressPoints, x: number): number {
  let from = p['30H'];
  let best = { d: Infinity, y: from.y };
  for (const seg of forepartHem(p).segments) {
    for (let i = 0; i <= 64; i++) {
      const u = i / 64;
      const v = 1 - u;
      const q = seg.kind === 'line'
        ? { x: from.x + (seg.to.x - from.x) * u, y: from.y + (seg.to.y - from.y) * u }
        : {
            x: v ** 3 * from.x + 3 * v * v * u * seg.c1.x + 3 * v * u * u * seg.c2.x + u ** 3 * seg.to.x,
            y: v ** 3 * from.y + 3 * v * v * u * seg.c1.y + 3 * v * u * u * seg.c2.y + u ** 3 * seg.to.y,
          };
      if (Math.abs(q.x - x) < best.d) best = { d: Math.abs(q.x - x), y: q.y };
    }
    from = seg.to;
  }
  return best.y;
}

/**
 * The front edge, walked up: G → F ruled, plumb, then F → 33 turning back to the top of
 * the centre line with its curvature run out there. *"Draw the front edge of the left
 * forepart from 33 through F down to G."*
 */
export function frontEdge(p: No1DressPoints): Run {
  return buildRun(p, 'G', [
    { kind: 'line', to: 'F' },
    { kind: 'curve', to: '33', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** The neck line 33 → 32, on the line from 31. */
export function neckLine(p: No1DressPoints): Run {
  return buildRun(p, '33', [{ kind: 'line', to: '32' }]);
}

/** The front neck, walked 32 → 23 — the quarter-oval of `frontNeckSegments`, reversed. */
export function frontNeck(p: No1DressPoints): Path {
  return reverseRun({ start: p['23'], segments: frontNeckSegments(p['23'], p['32'], unit(p['31'], p['33'])) });
}

// -- everything, by name -----------------------------------------------------------------

export function no1DressEdges(p: No1DressPoints, t?: SeamTuning): Record<string, Path> {
  const asPath = (run: Run, start: Point): Path => ({ start: { ...start }, segments: [...run.segments] });
  return {
    'back neck': asPath(backNeck(p, t), p['0']),
    'back shoulder': asPath(backShoulder(p, t), p['7']),
    'back scye': asPath(backScye(p, t), p['11']),
    'back patrol seam': asPath(backPatrol(p, t), p['12']),
    'back hem': asPath(backHem(p), p['15']),
    'centre back fold': asPath(centreBackFold(p), p['5']),
    'sidebody scye': asPath(sidebodyScye(p, t), p['X']),
    'sidebody step': asPath(sidebodyStep(p), p['17B']),
    'sidebody side seam': sidebodySideSeam(p),
    'sidebody vent fold': sidebodyVentFold(p),
    'sidebody vent': asPath(sidebodyVent(p), p['V29']),
    'sidebody hem': asPath(sidebodyHem(p), p['29H']),
    'sidebody patrol seam': asPath(sidebodyPatrol(p, t), p['15']),
    'forepart shoulder': asPath(forepartShoulder(p, t), p['23']),
    'front scye': asPath(frontScye(p, t), p['25']),
    'forepart step': asPath(forepartStep(p), p['17F']),
    'forepart side seam': forepartSideSeam(p),
    'forepart vent fold': forepartVentFold(p),
    'forepart vent': asPath(forepartVent(p), p['V30']),
    'forepart hem': asPath(forepartHem(p), p['30H']),
    'front edge': asPath(frontEdge(p), p['G']),
    'neck line': asPath(neckLine(p), p['33']),
    'front neck': frontNeck(p),
  };
}
