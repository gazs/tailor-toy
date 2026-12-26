/**
 * The Vincent lounge's shaped edges.
 *
 * The book says "shape" and "as shown" and gives four shaping figures: the front scye's
 * ½in hollow, the forepart shoulder's ⅜in round, and the ¼in round on each side seam below
 * the waist (Lesson 12; the plate prints ⅜ on the forepart's). The rest is p. 31, read
 * through its committed frame, and each figure says where it was read.
 *
 * What the construction settles, with no figure:
 *
 * - **the back neck leaves O square to the back seam**, a mirror join;
 * - **the back scye is plumb at 7½**, its furthest point back below the shoulder;
 * - **both side seams are plumb at the waist**, the back's narrowest point and the
 *   forepart's furthest forward: each arrives plumb from above and leaves plumb below,
 *   rounding off the line the book squares — in to the waist, out over the hip, no corner;
 * - **the armhole crosses both seams on one direction**. The front scye leaves FS on the
 *   back scye's bearing at 7⅞, and arrives at SS on the back scye's bearing there, each
 *   carried through the sewn transform. There is no step and no underarm ease in either
 *   version: both scyes end at SS, the top of both side seams.
 */

import { reverseRun, endTangent } from '../../geom/path';
import { applyToVector, invert, reflectAcross } from '../../geom/mat';
import { joinSide, sewnFlat, type JoinSide } from '../joins';
import type { Path, Point, Segment } from '../../geom/types';
import { shapeBetween } from '../../geom/shaper';
import { asPath, buildRun, fairThrough, type SeamRun, type Stretch } from '../seams';
import { awayFrom, evenBow } from '../bookGeometry';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { lerp, sub } from '../../geom/vec';
import { frontButtons, gorgeDir, type VincentJacketPointId, type VincentJacketPoints } from './loungeJacket';

export const VINCENT_SHAPE_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backNeckSag',
    label: 'Back neck sag',
    value: 0.16,
    // Square to the back seam at O and a fixed chord to BN leave no more than this.
    min: 0.15,
    max: 0.26,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"Go up ¾in. and shape back neck." Off p. 31: 0.14 and 0.16 below the O → neck point chord at 1.3 and 1.8in out',
  },
  {
    key: 'backShoulderHollow',
    label: 'Back shoulder hollow',
    value: 0.1,
    min: 0.06,
    max: 0.2,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"draw shoulder-seam, slightly hollowing it" — the plate prints "Slightly Hollowed" along it and draws about 0.1in below the chord at its middle, through the lettering',
  },
  {
    key: 'forepartShoulderRound',
    label: 'Forepart shoulder round',
    value: 0.375,
    min: 0.1,
    max: 0.42,
    step: 0.0625,
    unit: 'in',
    basis: 'read',
    why: 'Lesson 12, p. 27: "and ⅜in. of round added, as shown on Diagram 53". p. 31 prints ⅜ over it and draws about 0.26',
  },
  {
    key: 'backSideRound',
    label: 'Back side seam, round below the waist',
    value: 0.25,
    min: 0.05,
    max: 0.4,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Lesson 12, p. 25: "rule side with square and add on ¼in. of spring"; p. 26 calls it "a ¼in. of round to bottom of sideseam of the back". p. 31 prints ¼',
  },
  {
    key: 'forepartSideRound',
    label: 'Forepart side seam, round below the waist',
    value: 0.25,
    min: 0.05,
    max: 0.45,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Lesson 12, p. 27: "adding on a ¼in. of round". The brief says "a little round as shown" and p. 31 prints ⅜. On the open list',
  },
  {
    key: 'backSideAtWaist',
    label: 'Back side seam at the waist, off plumb toward the front below it',
    value: 4,
    min: 0,
    max: 8,
    step: 0.5,
    unit: 'deg',
    basis: 'read',
    why: 'p. 31\'s back side seam at the waist: 7.36 at 17.3in down, 7.49 at 19 — about 4°. With the forepart\'s it sets where the two cross below the waist: p. 31 crosses them 20.1in down; leaving the waist plumb crossed them at 21.9, and the tailor: "lift it up a bit". The stretch above the waist arrives on the same direction, so the waist turns no corner',
  },
  {
    key: 'forepartSideAtWaist',
    label: 'Forepart side seam at the waist, off plumb toward the back below it',
    value: 11,
    min: 0,
    max: 16,
    step: 0.5,
    unit: 'deg',
    basis: 'read',
    why: 'p. 31\'s forepart side seam at the waist: 8.09 at 17.3in down, 7.97 at 18, 7.77 at 19 — about 11°. See `backSideAtWaist` for the crossing it sets',
  },
  {
    key: 'scyeAtFS',
    label: 'Front scye leaving the shoulder point, below level',
    value: 44,
    // Outside this window the back scye cannot take the direction across the shoulder seam
    // and still be plumb at 7½ bending one way. The plate's 49 is past its top.
    min: 34,
    max: 45,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'p. 31 draws the front scye dead straight off FS for two inches at 49° below level. Carrying the back scye\'s direction at 7⅞ over the shoulder seam left it at 38° and turning — the tailor: "weird little bulbous bit in curve". Now the front sets it and the back scye takes it across the seam, so the armhole still crosses the shoulder on one direction. 44° is as steep as the back scye takes and stays plumb at 7½; on the open list',
  },
  {
    key: 'scyeAtSS',
    label: 'Armhole at the top of the side seam, off plumb',
    value: 18,
    // Below 10.7° the front scye cannot leave SS that steeply and still bend one way to U;
    // above 21.4° the back scye cannot be plumb at 7½ and turn that far forward by SS.
    min: 11,
    max: 21,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'The back scye\'s arrival at SS on p. 31: 7.91 at 6in down to about 8.3 at SS, 18°. The plate\'s forepart scye leaves SS at about 40° — a 22° corner where the sleeve goes in, which neither text mentions or pays for with a step or ease. Drafted as the back\'s direction carried across the seam, no corner. On the open list',
  },
  {
    key: 'gorgeHollow',
    label: 'Gorge hollow, X → Z',
    value: 0.74,
    min: 0.3,
    max: 1.1,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"Shape gorge as shown." Off p. 31 against the X → Z chord: 0.51, 0.74, 0.74, 0.67 down the drawn curve',
  },
];

const fig = (key: string, t: SeamTuning | undefined): number => figureIn(VINCENT_SHAPE_FIGURES, key, t);

type Run = SeamRun<VincentJacketPointId>;
const PLUMB: Point = { x: 0, y: -1 };

// -- the back -----------------------------------------------------------------

/**
 * The back neck, O → BN. Leaves O **square to the back seam**, which is ruled from O to
 * CW and so leans 1.7° off plumb: the centre back is a mirror join and a direction crosses
 * onto its reflection only square to it.
 */
export function backNeck(p: VincentJacketPoints, t?: SeamTuning): Run {
  const s = { x: p['CW'].x - p['O'].x, y: p['CW'].y - p['O'].y };
  return buildRun(p, 'O', [
    {
      kind: 'curve',
      to: 'BN',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: -s.y, y: s.x } },
        { kind: 'depth', by: fig('backNeckSag', t), toward: p['9'] },
      ],
    },
  ]);
}

/** The back shoulder, BN → 7⅞: *"slightly hollowing it"*, an even bow toward the body. */
export function backShoulder(p: VincentJacketPoints, t?: SeamTuning): Run {
  const by = fig('backShoulderHollow', t);
  if (by < 1e-6) return buildRun(p, 'BN', [{ kind: 'line', to: '7.875' }]);
  return buildRun(p, 'BN', [{ kind: 'curve', to: '7.875', shape: evenBow(p['BN'], p['7.875'], by, p['9']) }]);
}

/**
 * The back scye, 7⅞ → 7½ → SS. *"Measure off width of back plus ½in. for seams to 7½,
 * and curve out to 7⅞"*, and on down to the top of the side seam *"springing out ¼in.
 * beyond line 7½"*. Straight off the shoulder point, plumb at 7½ — the back's furthest
 * point back, the extremum rule — and arriving at SS `scyeAtSS` off plumb, the direction
 * the front scye carries on across the side seam. p. 31 draws it within 0.05in of plumb
 * from line 3 to 6in down, a quarter inch wide of the drafted one, then turning forward
 * into SS at about 18°.
 */
export function backScye(p: VincentJacketPoints, t?: SeamTuning): Run {
  const r = (fig('scyeAtSS', t) * Math.PI) / 180;
  return buildRun(p, '7.875', [
    { kind: 'curve', to: '7.5', shape: [{ kind: 'tangent', end: 'start', dir: scyeLeaving7875(p, t) }, { kind: 'tangent', end: 'end', dir: PLUMB }] },
    { kind: 'curve', to: 'SS', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: Math.sin(r), y: -Math.cos(r) } }] },
  ]);
}

/**
 * A side seam below the waist: leaving the waist on `leaving` — the direction the stretch
 * above arrives on, so the waist is an inflection and not a corner — and standing `by` off
 * the chord the book squares, toward `toward`. In to the waist, out over the hip.
 */
function belowWaist(
  p: VincentJacketPoints,
  from: VincentJacketPointId,
  to: VincentJacketPointId,
  by: number,
  toward: Point,
  leaving: Point,
): Stretch<VincentJacketPointId> {
  // `shapeBetween`'s depth is one-sided, so the S is solved here: two tangents, `leaving`
  // at the waist and the arrival bisected until the round stands `by` toward `toward`.
  const a = p[from];
  const b = p[to];
  const chord = Math.atan2(b.y - a.y, b.x - a.x);
  const build = (off: number) =>
    shapeBetween(a, b, [
      { kind: 'tangent', end: 'start', dir: leaving },
      { kind: 'tangent', end: 'end', dir: { x: Math.cos(chord + off), y: Math.sin(chord + off) } },
    ], { allowInflection: true }).segments;
  const round = (off: number) => signedRound(a, b, build(off), toward);
  let lo = -0.6;
  let hi = 0.6;
  if (round(lo) > round(hi)) [lo, hi] = [hi, lo];
  if (by < round(lo) || by > round(hi)) {
    throw new Error(`belowWaist: ${from} → ${to} cannot stand ${by.toFixed(3)}in off its chord on the direction it leaves the waist`);
  }
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (round(mid) < by) lo = mid;
    else hi = mid;
  }
  return { kind: 'placed', to, segments: build((lo + hi) / 2) };
}

/** How far a run stands off its chord on `toward`'s side at its fullest; negative where it never crosses to that side. */
function signedRound(a: Point, b: Point, segments: readonly Segment[], toward: Point): number {
  const cx = b.x - a.x;
  const cy = b.y - a.y;
  const span = Math.hypot(cx, cy);
  const side = Math.sign((toward.x - a.x) * -cy + (toward.y - a.y) * cx);
  let best = -Infinity;
  let from = a;
  for (const seg of segments) {
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const v = 1 - u;
      const q =
        seg.kind === 'line'
          ? { x: from.x + (seg.to.x - from.x) * u, y: from.y + (seg.to.y - from.y) * u }
          : {
              x: v ** 3 * from.x + 3 * v * v * u * seg.c1.x + 3 * v * u * u * seg.c2.x + u ** 3 * seg.to.x,
              y: v ** 3 * from.y + 3 * v * v * u * seg.c1.y + 3 * v * u * u * seg.c2.y + u ** 3 * seg.to.y,
            };
      best = Math.max(best, (side * ((q.x - a.x) * -cy + (q.y - a.y) * cx)) / span);
    }
    from = seg.to;
  }
  return best;
}

/** Heading down the seam at the waist, `deg` off plumb: toward the front (+x) or the back. */
function atWaist(deg: number, forward: boolean): Point {
  const r = (deg * Math.PI) / 180;
  return { x: (forward ? 1 : -1) * Math.sin(r), y: -Math.cos(r) };
}

/** A side seam above the waist: straight off SS, arriving at the waist on `dir`. */
function aboveWaist(to: VincentJacketPointId, dir: Point): Stretch<VincentJacketPointId> {
  return { kind: 'curve', to, shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir }] };
}

/**
 * The back's side seam, SS → BW → BH.
 *
 * Above the waist, *"When drawing the sideseam it is best to avoid making it too rounded
 * towards the top, preferring to keep it fairly straight at that part"*: straight off SS,
 * arriving at BW `backSideAtWaist` off plumb. p. 31 draws it 13° off plumb for the first two inches below SS and plumb
 * from 13in down.
 *
 * Below, the book's own construction: *"drop down ½in. below 17, and rule side with square
 * and add on ¼in. of spring"* — squared off CWD → BW at BW (that is BH's record), with
 * `backSideRound` of round toward the front. p. 31's run: 7.36, 7.49, 7.68, 7.91, 8.09,
 * 8.20, 8.31, 8.38 at −17.3, −19, −21, −23, −25, −27, −29, −31.8 — about 4° off plumb
 * at the waist, 6° four inches down, 3° into the hem.
 */
export function backSideSeam(p: VincentJacketPoints, t?: SeamTuning): Run {
  const w = atWaist(fig('backSideAtWaist', t), true);
  return buildRun(p, 'SS', [aboveWaist('BW', w), belowWaist(p, 'BW', 'BH', fig('backSideRound', t), p['20.5'], w)]);
}

/** The back's bottom, BH → 32 → VH, on the bottom line and on under the vent. */
export function backHem(p: VincentJacketPoints): Run {
  return buildRun(p, 'BH', [{ kind: 'line', to: '32' }, { kind: 'line', to: 'VH' }]);
}

/** The vent, VH → VS → VT: its outer edge up to the top, and the step in to the tack. Ruled, as p. 31 draws it. */
export function backVent(p: VincentJacketPoints): Run {
  return buildRun(p, 'VH', [{ kind: 'line', to: 'VS' }, { kind: 'line', to: 'VT' }]);
}

/**
 * The back seam, VT → CW → O, sewn from the vent's tack up; on the line 32 → CW below it,
 * which is the vent's fold. *"Come in ½in. at 17 and draw back-seam."* Two ruled
 * stretches, as drawn: p. 31's ink stands 0.18, 0.27, 0.48 off the construction line at
 * 5.4, 8.4 and 13.4in down, on the O → CW chord within 0.03in once the plate's own ¼in
 * of extra width at the waist is allowed; and 0.52, 0.34, 0.12 at 19.4, 23.4, 27.4in, back
 * to the line at 32. The corner at CW is 3.6°; on the open list.
 */
export function backSeam(p: VincentJacketPoints): Run {
  return buildRun(p, 'VT', [
    { kind: 'line', to: 'CW' },
    { kind: 'line', to: 'O' },
  ]);
}

// -- the forepart -----------------------------------------------------------------

/** The forepart shoulder, X → FS, rounded `forepartShoulderRound` away from the scye. */
export function forepartShoulder(p: VincentJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, 'X', [
    {
      kind: 'curve',
      to: 'FS',
      shape: evenBow(p['X'], p['FS'], fig('forepartShoulderRound', t), awayFrom(p['X'], p['FS'], p['U'])),
    },
  ]);
}

/**
 * A direction in the back's paper frame, taken across a join into the forepart's —
 * through the sewn transform (`waistline.ts`'s one idea; `docs/mistakes.md` §19). Both
 * edges start at the crossing.
 */
function acrossJoin(onto: Path, moving: Path, p: VincentJacketPoints, dir: Point): Point {
  const ontoSide: JoinSide = { ...joinSide(onto), body: p['9'] };
  const movingSide: JoinSide = { ...joinSide(moving), body: p['20.5'] };
  const unsewn = invert(sewnFlat(ontoSide, movingSide));
  if (unsewn === null) throw new Error('acrossJoin: the sewn transform is singular, which is impossible for an isometry');
  return applyToVector(unsewn, dir);
}

/** The direction the front scye leaves FS: `scyeAtFS` below level, heading down and toward the front. */
function scyeLeavingFS(_p: VincentJacketPoints, t?: SeamTuning): Point {
  const r = (fig('scyeAtFS', t) * Math.PI) / 180;
  return { x: Math.cos(r), y: -Math.sin(r) };
}

/** The direction the back scye leaves 7⅞: the front scye's at FS, carried back across the shoulder seam. */
function scyeLeaving7875(p: VincentJacketPoints, t?: SeamTuning): Point {
  const onto = reverseRun({ start: { ...p['BN'] }, segments: backShoulder(p, t).segments });
  const moving = reverseRun({ start: { ...p['X'] }, segments: forepartShoulder(p, t).segments });
  const ontoSide: JoinSide = { ...joinSide(onto), body: p['9'] };
  const movingSide: JoinSide = { ...joinSide(moving), body: p['20.5'] };
  const d = applyToVector(sewnFlat(ontoSide, movingSide), scyeLeavingFS(p, t));
  return { x: -d.x, y: -d.y };
}

/** The direction the front scye arrives at SS: the back scye's arrival there, carried across the side seam and turned round. */
function scyeArrivingAtSS(p: VincentJacketPoints, t?: SeamTuning): Point {
  const arriving = endTangent(p['7.875'], backScye(p, t).segments);
  const onto = { start: { ...p['SS'] }, segments: backSideSeam(p, t).segments };
  const moving = { start: { ...p['SS'] }, segments: forepartSideSeam(p, t).segments };
  const on = acrossJoin(onto, moving, p, arriving);
  return { x: -on.x, y: -on.y };
}

/**
 * The front scye, FS → HQ → 1½ → K → U → SS.
 *
 * *"Connect 1½ to end of shoulder, and hollow ½in., and shape scye as shown."* One fair
 * curve (`fairThrough`) with only its two ends pinned, both carried across their seams
 * from the back scye. Between: the ½in hollow, the point 1½ the plate draws on the curve,
 * a knot in the bottom-front round, and U, the top of the underarm cut on the
 * depth-of-scye line, where the drawn armhole bottoms out.
 */
export function frontScye(p: VincentJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, 'FS', [
    {
      kind: 'placed',
      to: 'SS',
      segments: fairThrough([p['FS'], p['HQ'], p['1.5'], p['K'], p['U'], p['SS']], {
        start: scyeLeavingFS(p, t),
        end: scyeArrivingAtSS(p, t),
      }),
    },
  ]);
}

/**
 * The forepart's side seam, SS → FW → FH. Straight off SS and `forepartSideAtWaist` off
 * plumb at FW;
 * below, squared off FW → 6 at FW with `forepartSideRound` toward the back. p. 31 draws it
 * within 0.1in of plumb from SS to the waist, leaving the waist plumb and turning back fast
 * — 8.19, 8.09, 7.97, 7.77 at −16, −17.3, −18, −19 — then a long round to the hem: 7.29,
 * 6.89, 6.56, 6.28, 5.98, 5.65 at −21 to −31 every 2in.
 */
export function forepartSideSeam(p: VincentJacketPoints, t?: SeamTuning): Run {
  const w = atWaist(fig('forepartSideAtWaist', t), false);
  return buildRun(p, 'SS', [aboveWaist('FW', w), belowWaist(p, 'FW', 'FH', fig('forepartSideRound', t), p['9'], w)]);
}

/**
 * The forepart's bottom, FH → RH: *"drop fronts 1 inch"*. Leaves the side seam level, on
 * the back's bottom line, and arrives at RH level an inch lower — an S. p. 31's hem is at
 * −32.04, −32.16, −32.59, −32.80, −32.96 at 5, 9, 11, 13, 15in out and level from there.
 */
export function forepartHem(p: VincentJacketPoints): Run {
  return buildRun(p, 'FH', [
    {
      kind: 'curve',
      to: 'RH',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        { kind: 'tangent', end: 'end', dir: { x: 1, y: 0 } },
      ],
      opts: { allowInflection: true },
    },
  ]);
}

/**
 * The edge is plumb at the break and waist. Grade the stand to 1¼in at
 * the lower button (p. 27). On p. 31 about a third of the cutaway from
 * that button to R has gone by 28in down, seven elevenths of the drop.
 * Fair the round through R so it is already turning into the hem there.
 */
export function frontEdge(p: VincentJacketPoints): Run {
  const button = frontButtons(p)[1]!;
  const lower = { x: button.x + 1.25, y: button.y };
  const hip = { x: lerp(lower, p.R, 0.35).x, y: lerp(lower, p.R, 7 / 11).y };
  return buildRun(p, 'BK', [
    { kind: 'line', to: '22w' },
    { kind: 'placed', to: 'RH', segments: fairThrough([p['22w'], lower, hip, p.R, p.RH], {
      start: { x: 0, y: -1 }, end: { x: -1, y: 0 },
    }) },
  ]);
}

/** The belly is parallel to the chord. Turn into the button stand without a kink at BK. */
export function lapelEdge(p: VincentJacketPoints): Run {
  const chord = sub(p.BK, p.LP);
  // Reflect the chord direction about LP → LB for an even upper arc.
  const start = applyToVector(reflectAcross(p.LP, p.LB), chord);
  return buildRun(p, 'LP', [
    { kind: 'curve', to: 'LB', shape: [
      { kind: 'tangent', end: 'start', dir: start },
      { kind: 'tangent', end: 'end', dir: chord },
    ] },
    { kind: 'curve', to: 'BK', shape: [
      { kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
    ], opts: { allowInflection: true } },
  ]);
}

/**
 * The gorge, X → Z → LP. Hollowed `gorgeHollow` off X → Z and arriving at Z along the
 * gorge line, then straight on along it to the lapel point — p. 31 draws no notch and
 * runs the gorge into the point. The notch NP is a mark on the straight.
 */
export function gorge(p: VincentJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, 'X', [
    {
      kind: 'curve',
      to: 'Z',
      shape: [
        { kind: 'depth', by: fig('gorgeHollow', t), toward: p['12.5'] },
        { kind: 'tangent', end: 'end', dir: gorgeDir(t) },
      ],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'LP' },
  ]);
}

/** Every shaped edge, by name. */
export function vincentJacketEdges(p: VincentJacketPoints, t?: SeamTuning): Record<string, Path> {
  return {
    'back neck': asPath(backNeck(p, t), p['O']),
    'back shoulder': asPath(backShoulder(p, t), p['BN']),
    'back scye': asPath(backScye(p, t), p['7.875']),
    'back side seam': asPath(backSideSeam(p, t), p['SS']),
    'back hem': asPath(backHem(p), p['BH']),
    'back vent': asPath(backVent(p), p['VH']),
    'centre back seam': asPath(backSeam(p), p['VT']),
    'forepart shoulder': asPath(forepartShoulder(p, t), p['X']),
    'front scye': asPath(frontScye(p, t), p['FS']),
    'forepart side seam': asPath(forepartSideSeam(p, t), p['SS']),
    'forepart hem': asPath(forepartHem(p), p['FH']),
    'front edge': asPath(frontEdge(p), p['BK']),
    'lapel edge': asPath(lapelEdge(p), p['LP']),
    gorge: asPath(gorge(p, t), p['X']),
  };
}
