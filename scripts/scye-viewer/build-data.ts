/**
 * Precompute everything the browser viewer needs, using the repo's own geometry
 * code: today's scye, the front-blend and back-blend parameter sweeps, and the
 * ruler's curve for laying on loose.
 *
 * Run from the repo root:  npm run scye:viewer
 * (or: npx vite-node scripts/scye-viewer/build-data.ts, then open
 * scripts/scye-viewer/index.html)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { WAISTCOAT_EXAMPLE_MEASURES } from '../../src/draft/waistcoatMeasures';
import {
  draftWaistcoat,
  FRONT_SCYE_HOLLOW,
} from '../../src/draft/mtoc/singleBreastedWaistcoat';
import { backScye, frontScye } from '../../src/draft/mtoc/waistcoatSeams';
import { flatten, startTangent } from '../../src/geom/path';
import { shapeBetween } from '../../src/geom/shaper';
import { at, normalTo } from '../../src/draft/bookGeometry';
import type { Path, Point } from '../../src/geom/types';

const { points: p } = draftWaistcoat(WAISTCOAT_EXAMPLE_MEASURES);
const TOL = 0.002;

const front = frontScye(p);
const back = backScye(p);
const leaving18 = startTangent(front.start, front.segments);
const plToday = flatten(front, TOL);
const plBack = flatten(back, TOL);

const n = normalTo(p['18'], p['20'], p['21'], p['15']);
const hollow21 = at(p['21'].x + n.x * FRONT_SCYE_HOLLOW, p['21'].y + n.y * FRONT_SCYE_HOLLOW);

// -- helpers -------------------------------------------------------------------
function nearest(pl: Point[], t: Point): { d: number; q: Point } {
  let best = Infinity, bq: Point = pl[0]!;
  for (let i = 1; i < pl.length; i++) {
    const a = pl[i - 1]!, b = pl[i]!;
    const vx = b.x - a.x, vy = b.y - a.y;
    const L2 = vx * vx + vy * vy;
    let u = L2 === 0 ? 0 : ((t.x - a.x) * vx + (t.y - a.y) * vy) / L2;
    u = Math.max(0, Math.min(1, u));
    const q = { x: a.x + u * vx, y: a.y + u * vy };
    const d = Math.hypot(q.x - t.x, q.y - t.y);
    if (d < best) { best = d; bq = q; }
  }
  return { d: best, q: bq };
}
const round = (v: number): number => Math.round(v * 1e4) / 1e4;
const packed = (pl: Point[]): number[][] => pl.map((q) => [round(q.x), round(q.y)]);

// -- one clothoid 18 -> 24 (kept for comparison) --------------------------------
const bare = shapeBetween(p['18'], p['24'], [
  { kind: 'tangent', end: 'start', dir: leaving18 },
  { kind: 'tangent', end: 'end', dir: { x: -1, y: 0 } },
], { allowInflection: true });
const plBare = flatten({ start: { ...p['18'] }, segments: bare.segments }, TOL);

// -- two clothoids blended at 20 -------------------------------------------------
// The tangent direction at 20 is the one free parameter. Sweep it around the
// direction today's spline passes through 20 with.
const at20 = nearest(plToday, p['20']);
let i20 = 0, bestD = Infinity;
for (let i = 0; i < plToday.length; i++) {
  const d = Math.hypot(plToday[i]!.x - at20.q.x, plToday[i]!.y - at20.q.y);
  if (d < bestD) { bestD = d; i20 = i; }
}
const t20 = {
  x: plToday[Math.min(i20 + 3, plToday.length - 1)]!.x - plToday[Math.max(i20 - 3, 0)]!.x,
  y: plToday[Math.min(i20 + 3, plToday.length - 1)]!.y - plToday[Math.max(i20 - 3, 0)]!.y,
};
const theta0 = Math.atan2(t20.y, t20.x);
console.log('tangent at 20 today:', ((theta0 * 180) / Math.PI).toFixed(1), 'deg');

interface Blend {
  thetaDeg: number;
  pl: number[][];
  miss13: number;
  hollowDev: number;
  ok: boolean;
}
const blends: Blend[] = [];
for (let step = -36; step <= 36; step++) {
  const theta = theta0 + (step * 0.5 * Math.PI) / 180;
  const dir = { x: Math.cos(theta), y: Math.sin(theta) };
  try {
    const a = shapeBetween(p['18'], p['20'], [
      { kind: 'tangent', end: 'start', dir: leaving18 },
      { kind: 'tangent', end: 'end', dir },
    ], { allowInflection: true });
    const b = shapeBetween(p['20'], p['24'], [
      { kind: 'tangent', end: 'start', dir },
      { kind: 'tangent', end: 'end', dir: { x: -1, y: 0 } },
    ], { allowInflection: true });
    const run: Path = { start: { ...p['18'] }, segments: [...a.segments, ...b.segments] };
    const pl = flatten(run, TOL);
    blends.push({
      thetaDeg: round((theta * 180) / Math.PI),
      pl: packed(pl),
      miss13: round(nearest(pl, p['13']).d),
      hollowDev: round(nearest(pl, hollow21).d),
      ok: a.report.converged && b.report.converged,
    });
  } catch {
    // an unbuildable tangent is information, not an error to hide — it just
    // has no curve to show
  }
}
let defaultBlend = 0;
for (let i = 0; i < blends.length; i++) {
  if (blends[i]!.ok && blends[i]!.miss13 < blends[defaultBlend]!.miss13) defaultBlend = i;
}
console.log(`blends: ${blends.length} of 73 buildable; best hits 13 to ${blends[defaultBlend]!.miss13}" at theta ${blends[defaultBlend]!.thetaDeg} deg`);

// -- the back, re-drawable: two clothoids blended at the hollow at W --------------
// Free parameters for the tailor: the hollow's depth off the 9-10 line, and the
// tangent at the hollow (the current draft pins it vertical by reading the
// hollow as an extremum; the slider frees that reading). Flat at 11 and level
// at 24 stay, as before.
interface BackBlend {
  depth: number; thetaDeg: number; pl: number[][];
  off65: number | null; crossY: number | null; ok: boolean;
}
const packed3 = (pl: Point[]): number[][] => pl.map((q) => [Math.round(q.x * 1e3) / 1e3, Math.round(q.y * 1e3) / 1e3]);
function xAtHeight(pl: Point[], yCode: number): number | null {
  for (let i = 1; i < pl.length; i++) {
    const a = pl[i - 1]!, b = pl[i]!;
    if ((a.y - yCode) * (b.y - yCode) <= 0 && a.y !== b.y) {
      return a.x + ((yCode - a.y) / (b.y - a.y)) * (b.x - a.x);
    }
  }
  return null;
}
function yWhereCrosses(pl: Point[], xLine: number): number | null {
  // only the crossing below W matters; the run STARTS on the line at 11
  for (let i = 1; i < pl.length; i++) {
    const a = pl[i - 1]!, b = pl[i]!;
    if (a.y > -5.5) continue;
    if ((a.x - xLine) * (b.x - xLine) <= 0 && a.x !== b.x) {
      return -(a.y + ((xLine - a.x) / (b.x - a.x)) * (b.y - a.y));
    }
  }
  return null;
}
const backBlends: BackBlend[] = [];
const DEPTHS = [0.375, 0.4375, 0.5, 0.5625, 0.625, 0.6875, 0.75];
for (const depth of DEPTHS) {
  const hollow = at(p['W'].x - depth, p['W'].y);
  for (let step = -30; step <= 30; step++) {
    const theta = (-90 + step * 0.5) * Math.PI / 180;
    const dir = { x: Math.cos(theta), y: Math.sin(theta) };
    try {
      const a = shapeBetween(p['11'], hollow, [
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir },
      ], { allowInflection: true });
      const b = shapeBetween(hollow, p['24'], [
        { kind: 'tangent', end: 'start', dir },
        { kind: 'tangent', end: 'end', dir: { x: 1, y: 0 } },
      ], { allowInflection: true });
      const run: Path = { start: { ...p['11'] }, segments: [...a.segments, ...b.segments] };
      const pl = flatten(run, TOL);
      const x65 = xAtHeight(pl, -6.5);
      backBlends.push({
        depth, thetaDeg: round(-90 + step * 0.5), pl: packed3(pl),
        off65: x65 === null ? null : round(7.75 - x65),
        crossY: yWhereCrosses(pl, 7.75),
        ok: a.report.converged && b.report.converged,
      });
    } catch { /* unbuildable tangent: nothing to show */ }
  }
}
console.log(`back blends: ${backBlends.length} of ${DEPTHS.length * 61} buildable`);

// -- the lower back, W -> 24, its own shape blended in ------------------------------
// The tailor: 11-W looks best at a 9/16 hollow and a -94 degree
// tangent at it, "however from W to 24 we will need a separate shape blended
// in". So the top stretch is pinned at those values and the lower run gets its
// own two knobs: where it crosses the 9-10 line, and the tangent there. Two
// clothoids, hollow -> crossing -> 24, still level into 24 for the side seam.
const BACK_DEPTH_PINNED = 0.5625;
const BACK_THETA_PINNED = (-94 * Math.PI) / 180;
const pinnedHollow = at(p['W'].x - BACK_DEPTH_PINNED, p['W'].y);
const pinnedDir = { x: Math.cos(BACK_THETA_PINNED), y: Math.sin(BACK_THETA_PINNED) };
const pinnedA = shapeBetween(p['11'], pinnedHollow, [
  { kind: 'flat', end: 'start' },
  { kind: 'tangent', end: 'end', dir: pinnedDir },
], { allowInflection: true });
console.log('pinned 11-W stretch converged:', pinnedA.report.converged);
const plPinnedA = flatten({ start: { ...p['11'] }, segments: pinnedA.segments }, TOL);

interface LowerBack {
  crossY: number; thetaDeg: number; pl: number[][]; off65: number | null; ok: boolean;
}
const lowerBacks: LowerBack[] = [];
const CROSS_YS: number[] = [];
for (let h = 69; h <= 81; h += 1) CROSS_YS.push(h / 10);
for (const h of CROSS_YS) {
  const crossing = at(7.75, -h);
  for (let s = 0; s <= 24; s++) {
    const thetaDeg = -85 + s * 2.5;
    const theta = (thetaDeg * Math.PI) / 180;
    const dir = { x: Math.cos(theta), y: Math.sin(theta) };
    try {
      const b = shapeBetween(pinnedHollow, crossing, [
        { kind: 'tangent', end: 'start', dir: pinnedDir },
        { kind: 'tangent', end: 'end', dir },
      ], { allowInflection: true });
      const c = shapeBetween(crossing, p['24'], [
        { kind: 'tangent', end: 'start', dir },
        { kind: 'tangent', end: 'end', dir: { x: 1, y: 0 } },
      ], { allowInflection: true });
      const run: Path = {
        start: { ...p['11'] },
        segments: [...pinnedA.segments, ...b.segments, ...c.segments],
      };
      const pl = flatten(run, TOL);
      const x65 = xAtHeight(pl, -6.5);
      lowerBacks.push({
        crossY: h, thetaDeg, pl: packed3(pl),
        off65: x65 === null ? null : round(7.75 - x65),
        ok: pinnedA.report.converged && b.report.converged && c.report.converged,
      });
    } catch { /* unbuildable pair: nothing to show */ }
  }
}
console.log(`lower backs: ${lowerBacks.length} of ${CROSS_YS.length * 25} buildable`);
void plPinnedA;

// -- the ruler --------------------------------------------------------------------
const shaperJson = JSON.parse(
  readFileSync('docs/sources/shapers/armhole/curve.json', 'utf8'),
);
function cubicPoly(s: Point, c1: Point, c2: Point, e: Point, steps: number): Point[] {
  const out: Point[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    out.push({
      x: u * u * u * s.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * e.x,
      y: u * u * u * s.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * e.y,
    });
  }
  return out;
}
let cur: Point = { x: shaperJson.frontEndFirst.start[0], y: shaperJson.frontEndFirst.start[1] };
let shaperPl: Point[] = [{ ...cur }];
for (const c of shaperJson.frontEndFirst.cubics) {
  shaperPl = shaperPl.concat(
    cubicPoly(cur, { x: c.c1[0], y: c.c1[1] }, { x: c.c2[0], y: c.c2[1] }, { x: c.to[0], y: c.to[1] }, 64),
  );
  cur = { x: c.to[0], y: c.to[1] };
}

// -- the plate fit -----------------------------------------------------------------
const lmJson = JSON.parse(
  readFileSync('docs/sources/mtoc/single-breasted-waistcoat/landmarks.json', 'utf8'),
);
const lms: { px: [number, number]; in: [number, number] }[] = Object.values(lmJson.landmarks);
function fitAffineRow(target: (l: (typeof lms)[0]) => number): [number, number, number] {
  let Sxx = 0, Sxy = 0, Sx = 0, Syy = 0, Sy = 0, S1 = 0, Tx = 0, Ty = 0, T1 = 0;
  for (const l of lms) {
    const [x, y] = l.px, t = target(l);
    Sxx += x * x; Sxy += x * y; Sx += x; Syy += y * y; Sy += y; S1 += 1;
    Tx += t * x; Ty += t * y; T1 += t;
  }
  const M = [[Sxx, Sxy, Sx, Tx], [Sxy, Syy, Sy, Ty], [Sx, Sy, S1, T1]];
  for (let i = 0; i < 3; i++) {
    let piv = i;
    for (let r = i + 1; r < 3; r++) if (Math.abs(M[r]![i]!) > Math.abs(M[piv]![i]!)) piv = r;
    [M[i], M[piv]] = [M[piv]!, M[i]!];
    for (let r = 0; r < 3; r++) {
      if (r === i) continue;
      const f = M[r]![i]! / M[i]![i]!;
      for (let c2 = i; c2 < 4; c2++) M[r]![c2]! -= f * M[i]![c2]!;
    }
  }
  return [M[0]![3]! / M[0]![0]!, M[1]![3]! / M[1]![1]!, M[2]![3]! / M[2]![2]!];
}
const rowX = fitAffineRow((l) => l.in[0]);
const rowY = fitAffineRow((l) => -l.in[1]);

// -- emit ---------------------------------------------------------------------------
const data = {
  points: {
    '11': p['11'], '18': p['18'], '20': p['20'], '13': p['13'], '21': p['21'], '24': p['24'],
    hollow21,
  },
  today: packed(plToday),
  back: packed(plBack),
  bare: packed(plBare),
  bareStats: { miss20: round(nearest(plBare, p['20']).d), miss13: round(nearest(plBare, p['13']).d) },
  blends,
  defaultBlend,
  backBlends,
  backDepths: DEPTHS,
  lowerBacks,
  lowerCrossYs: CROSS_YS,
  // the ruler in its own frame (inches, y up, back end of the curve at the
  // origin) — the viewer moves it as a rigid object, the way the real one is used
  ruler: packed(shaperPl),
  plate: {
    href: '../../docs/sources/mtoc/single-breasted-waistcoat/diagram-10.png',
    w: 3150, h: 4430,
    rowX, rowY, // px -> draft inches (y up)
  },
};
const out = 'scripts/scye-viewer/viewer-data.js';
writeFileSync(out, 'const DATA = ' + JSON.stringify(data) + ';\n');
console.log('wrote', out);
