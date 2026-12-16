/**
 * The Vincent sleeve's edges.
 *
 * The two halves share the **forearm** (one drafted line, 5 → EF → CF — the book shapes
 * one and calls it the forearm for both), the **cuff**, and the **hindarm below the elbow**
 * (21½ → 32½, *"The sleeve is slightly rounded from the elbow to cuff"*). They part above
 * the elbow: the topsleeve's hindarm runs up to 9, the undersleeve's to 7, the two the same
 * length by construction (7 is swept about 21½ from 9).
 *
 * The **cap**: the topsleeve's through the book's two rounds, ⅜in off 9 → 4½ and 1in off
 * 4½ → 5. The undersleeve's through the ¼in hollow off 2½ → 5, with its two end directions
 * carried across the two seams from the topsleeve's cap — so the sleeve's own armhole is one
 * line once sewn, as LAB's and the T&C sleeve's are. The *"little round between 2½ and 7"*
 * has no figure and is what that leaves.
 */

import { applyToVector, invert } from '../../geom/mat';
import { endTangent, startTangent } from '../../geom/path';
import type { Mat, Path, Point } from '../../geom/types';
import { awayFrom, evenBow } from '../bookGeometry';
import { joinSideAtTangent, sewnFlat, type JoinSide } from '../joins';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { buildRun, fairThrough, type SeamRun } from '../seams';
import { CAP_ROUND_BACK, CAP_ROUND_FRONT, type VincentSleevePointId, type VincentSleevePoints } from './sleeve';

export const VINCENT_SLEEVE_FIGURES: readonly SeamFigure[] = [
  {
    key: 'hindarmRound',
    label: 'Hindarm, round from elbow to cuff',
    value: 0.27,
    min: 0,
    max: 0.6,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"add on a little round from elbow to cuff" (Lesson 13); "The sleeve is slightly rounded from the elbow to cuff" (the brief). p. 31 draws it 0.21, 0.27, 0.28, 0.21 off the 21½ → 32½ chord',
  },
  {
    key: 'underHindarmRound',
    label: 'Undersleeve hindarm, round off 7 → 21½',
    value: 0.19,
    min: 0,
    max: 0.4,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'p. 31 draws it 0.13, 0.19, 0.19 off its chord toward the back at 5, 9 and 11in down. Lesson 13 says "slightly hollow seam, after the manner of the topside sleeve" — the other way. On the open list',
  },
];

const fig = (key: string, t: SeamTuning | undefined): number => figureIn(VINCENT_SLEEVE_FIGURES, key, t);
type Run = SeamRun<VincentSleevePointId>;
const PLUMB: Point = { x: 0, y: -1 };
const neg = (v: Point): Point => ({ x: -v.x, y: -v.y });

/** A point inside the topsleeve and one inside the undersleeve, off both seams — what names each piece's side of a seam. */
export function sleeveBodies(p: VincentSleevePoints): { top: Point; under: Point } {
  const y = p['EH'].y;
  return { top: { x: (p['EH'].x + p['EF'].x) / 2, y }, under: { x: (p['EH'].x + p['EF'].x) / 2, y: y - 0.5 } };
}

/** The topsleeve cap, 9 → 4½ → 5: an even ⅜in round to the crown, and on with an inch of round to 5. */
export function topCap(p: VincentSleevePoints): Run {
  return buildRun(p, '9', [
    { kind: 'curve', to: '4.5', shape: evenBow(p['9'], p['4.5'], CAP_ROUND_BACK, awayFrom(p['9'], p['4.5'], p['5'])) },
    { kind: 'curve', to: '5', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'depth', by: CAP_ROUND_FRONT, toward: awayFrom(p['4.5'], p['5'], p['9']) }] },
  ]);
}

/**
 * The forearm, 5 → EF → CF, both halves'. Plumb at EF — its furthest point back, the inch
 * of hollow — and its curvature run out at both ends. p. 31: 35.26, 34.96, 34.70, 34.55 at
 * −6 to −12, about 34.5 at the elbow, then 34.56, 34.80, 35.08, 35.43 to the cuff.
 */
export function forearm(p: VincentSleevePoints): Run {
  return buildRun(p, '5', [
    { kind: 'curve', to: 'EF', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }] },
    { kind: 'curve', to: 'CF', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** The hindarm below the elbow, 21½ → 32½, both halves': an even round toward the back. */
function belowElbow(p: VincentSleevePoints, t?: SeamTuning) {
  const by = fig('hindarmRound', t);
  if (by < 1e-6) return { kind: 'line' as const, to: '32.5' as const };
  return { kind: 'curve' as const, to: '32.5' as const, shape: evenBow(p['EH'], p['32.5'], by, awayFrom(p['EH'], p['32.5'], p['O'])) };
}

/** The direction the hindarm leaves 21½ with — what both halves arrive at the elbow on. */
function atElbow(p: VincentSleevePoints, t?: SeamTuning): Point {
  const run = buildRun(p, 'EH', [belowElbow(p, t)]);
  return startTangent(p['EH'], run.segments);
}

/**
 * A hindarm, from its cap corner down to the elbow and on along the shared round.
 *
 * *"slightly hollow 9 to 21½"* (Lesson 13), and the undersleeve *"after the manner of the
 * topside sleeve"*. p. 31 draws the topsleeve's straight from 9 (within 0.07in) and turning
 * smoothly into the round below the elbow, and the undersleeve's 0.19 round off its chord,
 * meeting the topsleeve's line at 21½ in a V. So the topsleeve's leaves 9 straight and
 * arrives on the round's direction; the undersleeve's is `underHindarmRound` off its chord,
 * and turns the corner at the elbow the plate draws.
 */
function hindarm(p: VincentSleevePoints, from: '9' | '7', t?: SeamTuning): Run {
  const upper =
    from === '9'
      ? { kind: 'curve' as const, to: 'EH' as const, shape: [{ kind: 'flat' as const, end: 'start' as const }, { kind: 'tangent' as const, end: 'end' as const, dir: atElbow(p, t) }] }
      : { kind: 'curve' as const, to: 'EH' as const, shape: evenBow(p['7'], p['EH'], fig('underHindarmRound', t), awayFrom(p['7'], p['EH'], p['5'])) };
  return buildRun(p, from, [upper, belowElbow(p, t)]);
}

/** The cuff, CF → 32½: *"place arm of square on 21½, 32½, and rule line 6¾"*. */
export function cuff(p: VincentSleevePoints): Run {
  return buildRun(p, 'CF', [{ kind: 'line', to: '32.5' }]);
}

/** The two seams as the transforms that lay the undersleeve against the topsleeve. */
export function sleeveSewn(p: VincentSleevePoints, t?: SeamTuning): { forearm: Mat; hindarm: Mat; sides: Record<'forearmTop' | 'forearmUnder' | 'hindarmTop' | 'hindarmUnder', JoinSide> } {
  const b = sleeveBodies(p);
  const fore = { start: { ...p['5'] }, segments: forearm(p).segments };
  const top = { start: { ...p['9'] }, segments: hindarm(p, '9', t).segments };
  const under = { start: { ...p['7'] }, segments: hindarm(p, '7', t).segments };
  const sides = {
    forearmTop: { ...joinSideAtTangent(fore), body: b.top },
    forearmUnder: { ...joinSideAtTangent(fore), body: b.under },
    hindarmTop: { ...joinSideAtTangent(top), body: b.top },
    hindarmUnder: { ...joinSideAtTangent(under), body: b.under },
  };
  return { forearm: sewnFlat(sides.forearmTop, sides.forearmUnder), hindarm: sewnFlat(sides.hindarmTop, sides.hindarmUnder), sides };
}

/**
 * The undersleeve cap, 7 → 2½ → UH → 5: through the ¼in hollow, deepest at UH, its two end
 * directions the topsleeve cap's carried across the hindarm seam at 7 and the forearm seam
 * at 5. An S — round toward 7, hollow toward 5 — as the book asks.
 */
export function underCap(p: VincentSleevePoints, t?: SeamTuning): Path {
  const cap = topCap(p);
  const sewn = sleeveSewn(p, t);
  const unF = invert(sewn.forearm);
  const unH = invert(sewn.hindarm);
  if (unF === null || unH === null) throw new Error('underCap: a sewn transform is singular');
  // Round the sleeve's own armhole: top cap 9 → 5, across the forearm seam, undersleeve cap
  // 5 → 7, across the hindarm seam back to 9. Walked here 7 → 5, so both are turned round.
  const leaves5 = applyToVector(unF, endTangent(p['9'], cap.segments));
  const arrives7 = applyToVector(unH, startTangent(p['9'], cap.segments));
  // The hollow is deepest at UH, so the run passes it parallel to 2½ → 5 (the extremum
  // rule), and is even about it: it arrives at 5 at the angle it left 2½, mirrored. The
  // tailor, of a run that took the top cap's direction across the forearm seam at 5 and
  // hooked into it: "curve is lopsided. it should be steepest at the ¼". So the direction at
  // 5 is not carried, and the armhole turns a corner there once sewn — `capCornerAt5`.
  const len = Math.hypot(p['5'].x - p['2.5'].x, p['5'].y - p['2.5'].y);
  const u = { x: (p['5'].x - p['2.5'].x) / len, y: (p['5'].y - p['2.5'].y) / len };
  const toUH = fairThrough([p['7'], p['2.5'], p['UH']], { start: neg(arrives7), end: u });
  const at2 = toUH.findIndex((seg, i) => i > 0 && Math.hypot(toUH[i - 1]!.to.x - p['2.5'].x, toUH[i - 1]!.to.y - p['2.5'].y) < 1e-9);
  const d2 = startTangent(p['2.5'], toUH.slice(at2));
  // Mirror across the chord's normal: the along-chord part kept, the across part flipped.
  const along = d2.x * u.x + d2.y * u.y;
  const across = { x: d2.x - along * u.x, y: d2.y - along * u.y };
  const at5 = { x: d2.x - 2 * across.x, y: d2.y - 2 * across.y };
  void leaves5;
  return {
    start: { ...p['7'] },
    segments: [...toUH, ...fairThrough([p['UH'], p['5']], { start: u, end: at5 })],
  };
}

/** The corner the sleeve's armhole turns at the forearm pitch once sewn, in degrees. */
export function capCornerAt5(p: VincentSleevePoints, t?: SeamTuning): number {
  const sewn = sleeveSewn(p, t);
  const unF = invert(sewn.forearm);
  if (unF === null) throw new Error('capCornerAt5: the forearm seam\'s sewn transform is singular');
  const carried = neg(applyToVector(unF, endTangent(p['9'], topCap(p).segments)));
  const drawn = endTangent(p['7'], underCap(p, t).segments);
  const c = Math.max(-1, Math.min(1, (carried.x * drawn.x + carried.y * drawn.y) / Math.hypot(carried.x, carried.y) / Math.hypot(drawn.x, drawn.y)));
  return (Math.acos(c) * 180) / Math.PI;
}

/** Every edge, by name. */
export function vincentSleeveEdges(p: VincentSleevePoints, t?: SeamTuning): Record<string, Path> {
  const asPath = (run: Run, start: Point): Path => ({ start: { ...start }, segments: [...run.segments] });
  return {
    'top sleeve cap': asPath(topCap(p), p['9']),
    forearm: asPath(forearm(p), p['5']),
    cuff: asPath(cuff(p), p['CF']),
    'top sleeve hindarm': asPath(hindarm(p, '9', t), p['9']),
    'under sleeve hindarm': asPath(hindarm(p, '7', t), p['7']),
    'under sleeve cap': underCap(p, t),
  };
}

