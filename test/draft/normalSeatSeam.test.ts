import { describe, expect, it } from 'vitest';
import { EXAMPLE_MEASURES } from '../../src/draft/measures';
import { draftNormalTrousers } from '../../src/draft/cpg/normalTrousers';
import { FRONT_REJOIN_FIGURE, buildNormalSeatSeam, fallClearanceAt3 } from '../../src/draft/cpg/normalSeatSeam';
import { sewnTransform } from '../../src/draft/seatSeam';
import { draftNormalTrouserPieces, inseamEdges } from '../../src/draft/cpg/normalTrouserPieces';
import { breakDeg } from '../../src/draft/joins';
import { deviationFromChord, startTangent } from '../../src/geom/path';
import { apply, applyToPath, determinant, invert, multiply } from '../../src/geom/mat';
import { cubicCurvature, tangentAt } from '../../src/geom/bezier';
import { pointAt } from '../../src/geom/path';
import { runPointAtLength } from '../../src/geom/arclen';
import { sub } from '../../src/geom/vec';
import { fitThrough } from '../../src/geom/fit';
import type { Cubic } from '../../src/geom/bezier';
import type { Path, Point } from '../../src/geom/types';

const { points: P } = draftNormalTrousers(EXAMPLE_MEASURES);
const { seams: SEAMS } = draftNormalTrouserPieces(EXAMPLE_MEASURES);
const INSEAMS = inseamEdges(P, SEAMS);
const seam = buildNormalSeatSeam(P, INSEAMS);

const near = (a: number, b: number, digits = 9): void => expect(a).toBeCloseTo(b, digits);
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** The cubic of `path`'s segment `i`, with its implicit start filled in. */
function cubicOf(path: Path, i: number): Cubic {
  const seg = path.segments[i]!;
  if (seg.kind !== 'cubic') throw new Error(`segment ${i} is a ${seg.kind}, not a cubic`);
  const p0 = i === 0 ? path.start : path.segments[i - 1]!.to;
  return { p0, c1: seg.c1, c2: seg.c2, p3: seg.to };
}

const startOf = (path: Path, i: number): Point => (i === 0 ? path.start : path.segments[i - 1]!.to);

/** Direction of travel entering (`t=1`) or leaving (`t=0`) segment `i`, whatever its kind. */
function tangentOfSegment(path: Path, i: number, t: 0 | 1): Point {
  const seg = path.segments[i]!;
  if (seg.kind === 'cubic') return tangentAt(cubicOf(path, i), t);
  const from = startOf(path, i);
  return { x: seg.to.x - from.x, y: seg.to.y - from.y };
}

/** Unit direction, so tangents of different magnitudes can be compared. */
function unit(p: Point): Point {
  const len = Math.hypot(p.x, p.y);
  return { x: p.x / len, y: p.y / len };
}

describe('the sewn-space transform', () => {
  it('is orientation-reversing — opening two pieces out flat reflects one', () => {
    // A rotation alone would leave the underside lying on top of the topside
    // rather than beside it.
    expect(determinant(sewnTransform(INSEAMS))).toBeCloseTo(-1, 9);
  });

  it('is an isometry: it preserves every length', () => {
    const T = sewnTransform(INSEAMS);
    const pairs: [Point, Point][] = [
      [P['16'], P['17']],
      [P['22'], P['20']],
      [P['20'], P['16']],
      [P['18'], P['21']],
    ];
    for (const [a, b] of pairs) near(dist(apply(T, a), apply(T, b)), dist(a, b));
  });

  it('lands the underside fork exactly on the topside fork', () => {
    const T = sewnTransform(INSEAMS);
    const moved = apply(T, P['16']);
    near(moved.x, P['9'].x);
    near(moved.y, P['9'].y);
  });

  it('lays the two inseams along each other, over the stretch it is fitted on', () => {
    // What "sewn together" means, measured where it matters: walk both seams
    // from the fork and they are together for the first couple of inches.
    //
    // Asking instead that the underside's KNEE point land on the straight chord
    // 9-14 is a much weaker claim: it lines up a point 13.6in away and lets
    // everything between wander, and it passes whenever the alignment is that
    // same chord. `JOIN_ALIGNMENT_CHORD` is what does not do that.
    const T = sewnTransform(INSEAMS);
    for (const s of [0.5, 1, 1.5, 2]) {
      const top = runPointAtLength(INSEAMS.onto.start, INSEAMS.onto.segments, s);
      const under = apply(T, runPointAtLength(INSEAMS.moving.start, INSEAMS.moving.segments, s));
      // Looser than the other drafts' 0.005: the underside is a placed shaper
      // stretch (`NORMAL_LEG_FIGURES` — Long Curve 1 turned over) arriving at the
      // fork steeply out of its hollow, while the topside keeps the plain smooth
      // run, so even the best rigid alignment holds them together less tightly
      // near the fork. The gap is the stretch the trade works into that seam.
      // 0.04 since 16 was placed by the tailor an inch inside the sweep's arc
      // (`FORK_FROM_O`), which steepens the underside's arrival a little more.
      expect(dist(top, under)).toBeLessThan(0.04);
    }
  });

  it('pays for it at the knee, because the two inseams are not the same shape', () => {
    // Aligning the fork does not create this gap, it relocates it. The two leg
    // seams are placed stick portions (`NORMAL_LEG_FIGURES`) and the plate draws
    // the underside cut hollower than the topside, so the two arrive at their
    // forks at different angles and the mirror alignment adds the difference: ~6°
    // between the sewn seams, 1.46in at the knee. (13° and 3.0in while the
    // underside's lay was chosen against the raw ink, which reached for the
    // plate's displaced fork and cut the hollow 9° too deep — mistakes.md §58.)
    // The drawn construction's own scissor, not a fault; pinned loosely so a
    // change of shaper or interval moves this and says so.
    //
    // Also still open: the two inseams come out different in length
    // (`test/draft/inseams.test.ts`), open question 2.
    const T = sewnTransform(INSEAMS);
    const knee = apply(T, P['17']);
    expect(dist(knee, P['14'])).toBeCloseTo(1.46, 1);
    expect(breakDeg(sub(P['14'], P['9']), sub(knee, P['9']))).toBeCloseTo(6.0, 0);
  });

  it('puts the two bodies on opposite sides of the seam', () => {
    const T = sewnTransform(INSEAMS);
    const axis = { x: P['14'].x - P['9'].x, y: P['14'].y - P['9'].y };
    const side = (p: Point): number => axis.x * (p.y - P['9'].y) - axis.y * (p.x - P['9'].x);
    // 5 is out in the body of the topside; 21 is out in the body of the
    // underside. Opened out flat they must fall either side of the inseam.
    expect(Math.sign(side(P['5']))).toBe(-Math.sign(side(apply(T, P['21']))));
  });

  it('round-trips through its own inverse', () => {
    const T = sewnTransform(INSEAMS);
    const back = invert(T)!;
    const identity = multiply(back, T);
    near(identity.a, 1);
    near(identity.b, 0);
    near(identity.c, 0);
    near(identity.d, 1);
    near(identity.e, 0);
    near(identity.f, 0);
  });
});

/**
 * Where the one ruled stretch sits in a run.
 *
 * Not a fixed index any more: the fork curve is drawn with the shaper
 * (`seatSeam.ts#ruledAtTheFork`) and a shaped stretch comes out as however many cubics its
 * own tolerance asks for. What is fixed is the *order* — on the topside the fork curve then
 * the straight run to 1, on the underside 22-23-20, the straight, then the fork curve — so
 * the tests locate the line and count from it.
 */
function lineAt(path: Path): number {
  const i = path.segments.findIndex((s) => s.kind === 'line');
  expect(i).toBeGreaterThanOrEqual(0);
  return i;
}

describe('the seat seam', () => {
  it('passes exactly through every point the book names', () => {
    // Topside: fork (9) -> (the rejoin on the fly line above 3) -> 1. The fall does
    // NOT pass through 3 — the tailor: "the fly misses 3 by about 3/8" — it clears it
    // and rejoins the fly line FRONT_REJOIN_FIGURE above it; asserted separately below.
    near(seam.topside.start.x, P['9'].x);
    near(seam.topside.start.y, P['9'].y);
    const straight = lineAt(seam.topside);
    expect(seam.topside.segments).toHaveLength(straight + 1);
    near(pointAt(seam.topside, { segIndex: straight - 1, t: 1 }).x, P['3'].x);
    near(pointAt(seam.topside, { segIndex: straight - 1, t: 1 }).y, P['3'].y + FRONT_REJOIN_FIGURE.value);
    near(pointAt(seam.topside, { segIndex: straight, t: 1 }).x, P['1'].x);
    near(pointAt(seam.topside, { segIndex: straight, t: 1 }).y, P['1'].y);

    // Underside: 22 -> 23 -> 20 -> (straight) -> 16.
    near(seam.underside.start.x, P['22'].x);
    near(seam.underside.start.y, P['22'].y);
    expect(lineAt(seam.underside)).toBe(2);
    for (const [i, id] of [
      [0, '23'],
      [1, '20'],
      [seam.underside.segments.length - 1, '16'],
    ] as const) {
      near(pointAt(seam.underside, { segIndex: i, t: 1 }).x, P[id].x);
      near(pointAt(seam.underside, { segIndex: i, t: 1 }).y, P[id].y);
    }
  });

  it('runs the back seam straight down the 19-20 line, past the seat line', () => {
    // The cutter draws this stretch against a straight edge. Fairing the whole
    // back seam as one spline bowed it.
    const straight = seam.underside.segments[2]!;
    expect(straight.kind).toBe('line');

    // Both ends of that stretch are on the 19-20 line...
    const onLine = (q: Point): number =>
      (P['20'].x - P['19'].x) * (q.y - P['19'].y) - (P['20'].y - P['19'].y) * (q.x - P['19'].x);
    near(onLine(P['20']), 0);
    near(onLine(straight.to), 0, 6);

    // ... and it carries on 0.3in past the seat line before the fork curve
    // starts — the tailor's figure, set by where the seat curve is fullest
    // (`SEAT_LINE_DROP`).
    near(straight.to.y, P['3'].y - 0.3, 6);
    // The seam arrives at 20 already travelling along the line, so there is no
    // corner where the curve meets the straight run.
    const arriving = unit(tangentOfSegment(seam.underside, 1, 1));
    const along = unit({ x: straight.to.x - P['20'].x, y: straight.to.y - P['20'].y });
    near(arriving.x, along.x, 6);
    near(arriving.y, along.y, 6);
  });

  it('runs THROUGH 23, so the ⅜in hollow actually shapes the seam', () => {
    // 23 is easy to compute and draw as a mark and then never route the seam
    // through, which leaves the book's one shaping instruction doing nothing.
    const onSeam = pointAt(seam.underside, { segIndex: 0, t: 1 });
    near(onSeam.x, P['23'].x);
    near(onSeam.y, P['23'].y);
    // And the hollow is a real displacement off the seam's own straight
    // construction line, the 19-20 line extended.
    const crossingX =
      P['19'].x + ((P['20'].x - P['19'].x) * (P['1'].y - P['19'].y)) / (P['20'].y - P['19'].y);
    near(P['23'].x - crossingX, 0.375);
  });

  it('makes the fork the extremity: the seam neither dips below the fork line nor reaches past it', () => {
    // Left to itself the fitter took the fork at about -20deg, which tipped
    // the topside seam 3/32in below the fork line and hollowed it into the
    // piece. The fork must be the lowest and outermost point of the seam.
    for (let i = 0; i <= 60; i++) {
      const p = pointAt(seam.topside, { segIndex: 0, t: i / 60 });
      expect(p.y).toBeGreaterThanOrEqual(P['9'].y - 1e-9);
      expect(p.x).toBeGreaterThanOrEqual(P['9'].x - 1e-9);
    }
  });

  it('crosses the fork square to the inseam', () => {
    // Sewn up, the two inseams lie along one line and the seat seam crosses it
    // at the fork. Crossing square is what puts the fork at the extremity.
    // NOT square to the *fork line*: the seam arrives from the upper left and
    // leaves to the upper right, so a vertical tangent there would reverse its
    // direction — a cusp rather than a fair seam.
    //
    // Square to the inseam's OWN tangent at the fork, not to the straight chord
    // 9-14: the inseam is curved into the fork, and the two differ by 0.4°.
    // Measured against the chord this passes for the wrong reason, the chord
    // being what the seam would then be squared to.
    const leaving = unit(tangentOfSegment(seam.topside, 0, 0));
    const inseam = unit(startTangent(INSEAMS.onto.start, INSEAMS.onto.segments));
    near(leaving.x * inseam.x + leaving.y * inseam.y, 0, 9);
  });

  it('keeps the topside seam dead straight from 1 down to the rejoin', () => {
    // The plate draws this stretch as a plain vertical — the fly line itself.
    // Fairing one spline through 1 as well let the hook at D bow it out by 11/64in.
    const straight = lineAt(seam.topside);
    for (const t of [0.25, 0.5, 0.75]) {
      near(pointAt(seam.topside, { segIndex: straight, t }).x, P['3'].x);
    }
  });

  it('clears 3 by about half an inch, without being forced through a knot there', () => {
    // "the fly misses 3 by about 3/8, consistent with some other drafts" — and the
    // plate's dashed fall stands 0.41in off the fly line at 3's height. The miss is
    // emergent — bearings and the diagonal waypoint spent, no knot at 3 — and it
    // moved with the tailor's 3/16 of ease at the curviest point
    // (`NORMAL_FLY_DIAGONAL`, 1⅜ → 1 9/16): 0.38 before, 0.49 after. Pinned to a
    // sixteenth so a change to the fall shows up here.
    expect(fallClearanceAt3(P, INSEAMS)).toBeCloseTo(0.49, 1.2);
  });

  it('still has no corner where the straight run meets the fork curve at 3', () => {
    // Straightening 1–3 must not buy itself a kink at 3: the curve is pinned
    // to arrive vertically so the two stay tangent-continuous.
    const straight = lineAt(seam.topside);
    const arriving = unit(tangentOfSegment(seam.topside, straight - 1, 1));
    const leaving = unit(tangentOfSegment(seam.topside, straight, 0));
    near(arriving.x, leaving.x, 6);
    near(arriving.y, leaving.y, 6);
  });

  it('would NOT be continuous if each half were faired on its own', () => {
    // Guards the milestone against being quietly reduced to "fit two curves".
    // Fitting the underside run by itself gives a different tangent at the
    // fork, so this test fails the moment the master-curve approach is lost.
    const separate = fitThrough([
      apply(seam.sewn, P['22']),
      apply(seam.sewn, P['20']),
      P['9'],
    ]);
    const lone = cubicOf({ start: apply(seam.sewn, P['22']), segments: separate }, separate.length - 1);
    const joint = unit(tangentAt(cubicOf(seam.topside, 0), 0));
    const alone = unit(tangentAt(lone, 1));
    expect(Math.abs(alone.x - joint.x) + Math.abs(alone.y - joint.y)).toBeGreaterThan(1e-3);
  });

  it('is smooth within each half as well as across the join', () => {
    for (const path of [seam.topside, applyToPath(seam.sewn, seam.underside)]) {
      for (let i = 1; i < path.segments.length; i++) {
        const inDir = unit(tangentOfSegment(path, i - 1, 1));
        const outDir = unit(tangentOfSegment(path, i, 0));
        near(inDir.x, outDir.x, 6);
        near(inDir.y, outDir.y, 6);
      }
    }
  });

  it('is parametric — it rebuilds for any figure', () => {
    const measures = { ...EXAMPLE_MEASURES, seat: 44, waist: 38, sideseam: 46, leg: 32 };
    const other = draftNormalTrouserPieces(measures);
    const s = buildNormalSeatSeam(other.points, inseamEdges(other.points, other.seams));
    const opened = applyToPath(s.sewn, s.underside);
    const inDir = unit(tangentAt(cubicOf(opened, opened.segments.length - 1), 1));
    const outDir = unit(tangentAt(cubicOf(s.topside, 0), 0));
    near(inDir.x, outDir.x);
    near(inDir.y, outDir.y);
  });

  it('runs the topside crotch curve as one sweep, without reversing which way it bends', () => {
    // The property the Pleated draft had to be corrected into having (its arrival
    // at the seat line was left to the fitter, and inflected). This draft already
    // pins that arrival vertical, so it holds here — asserted so it stays true.
    const signs = new Set<number>();
    const c = cubicOf(seam.topside, 0);
    for (let t = 0; t <= 1; t += 0.05) signs.add(Math.sign(cubicCurvature(c, Math.min(1, t))));
    expect(signs.size).toBe(1);
  });

  it('inflects between 23 and 20 — which the book\'s own construction requires', () => {
    // NOT a fitting artifact, and not to be "fixed": 22 and 20 both lie on the
    // 19-20 line, the seam is hollowed 3/8in off that line at 23, and it has to
    // arrive at 20 tangent to the line because it runs straight down it below 20.
    // A bump that leaves a line and returns to it tangentially must reverse which
    // way it bends on the way back. Sweeping every possible tangent at 22 confirms
    // it: no choice removes this inflection.
    const c = cubicOf(applyToPath(seam.sewn, seam.underside), 1);
    const signs = new Set<number>();
    for (let t = 0; t <= 1; t += 0.05) signs.add(Math.sign(cubicCurvature(c, Math.min(1, t))));
    expect(signs.size).toBeGreaterThan(1);
  });
});

/**
 * The other join. The pieces are sewn along the **side seam** as well as the
 * inseam, and the edge crossing that join is the waistline — see `draft/joins.ts`.
 */
describe('the side-seam join, at the waist', () => {
  // The stitching starts at 8 and 25, not at 7 and 24: the 8-to-7 and 25-to-24
  // stretches are the ¼in shaped out at the top of the seam, they are sewn to each
  // other, and they are the identical vector, which is what makes them match.
  it('sews 8-7 to 25-24, which are the same vector — so the two edges match', () => {
    near(P['7'].x - P['8'].x, P['24'].x - P['25'].x);
    near(P['7'].y - P['8'].y, P['24'].y - P['25'].y);
  });

  it('runs all but straight for the 3½in from 25 up to 28, and puts the shape in the tail', () => {
    // The tailor: "you can extend the straight line further into the topside and
    // make the curve a little more dramatic." Both halves of that fall out of the
    // blend rather than being dialled in — pinning the direction at 25 flattens
    // this stretch to 1/32in over 3½in, finer than a draft is marked, and throws
    // all the shape up into the fishtail above 28.
    const sweep = SEAMS['underside waist sweep']!;
    const [tail, lower] = [sweep.stretches[0]!, sweep.stretches[1]!];
    expect(lower.to).toBe('25');
    expect(deviationFromChord(P['28'], lower.segments)).toBeLessThan(1 / 32);
    // An order of magnitude more shape in the tail than below it.
    expect(deviationFromChord(P['27'], tail.segments)).toBeGreaterThan(
      10 * deviationFromChord(P['28'], lower.segments),
    );
  });
});
