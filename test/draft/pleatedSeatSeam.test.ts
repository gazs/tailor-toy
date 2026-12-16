import { describe, expect, it } from 'vitest';
import { PLEATED_EXAMPLE_MEASURES, draftPleatedTrousers } from '../../src/draft/cpg/pleatedTrousers';
import { draftPleatedTrouserPieces, inseamEdges } from '../../src/draft/cpg/pleatedTrouserPieces';
import { FRONT_MISS_FIGURE, buildPleatedSeatSeam, frontEdge } from '../../src/draft/cpg/pleatedSeatSeam';
import { forkBreakDeg, sewnTransform } from '../../src/draft/seatSeam';
import { breakDeg } from '../../src/draft/joins';
import { apply, determinant, invert, multiply } from '../../src/geom/mat';
import { cubicCurvature, tangentAt } from '../../src/geom/bezier';
import { flatten, startTangent } from '../../src/geom/path';
import { runPointAtLength } from '../../src/geom/arclen';
import { fitThrough } from '../../src/geom/fit';
import type { Cubic } from '../../src/geom/bezier';
import type { Path, Point } from '../../src/geom/types';

const { points: P } = draftPleatedTrousers(PLEATED_EXAMPLE_MEASURES);
const { seams } = draftPleatedTrouserPieces(PLEATED_EXAMPLE_MEASURES);

/** Both inseams walked from their own fork, exactly as `pleatedTrouserPieces.ts` passes them. */
const INSEAMS = inseamEdges(P, seams);

const seam = buildPleatedSeatSeam(P, INSEAMS);

/** The direction the topside's inseam leaves the fork in — down the leg. */
const DOWN_THE_INSEAM = startTangent(INSEAMS.onto.start, INSEAMS.onto.segments);

const near = (a: number, b: number, digits = 9): void => expect(a).toBeCloseTo(b, digits);
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

function cubicOf(path: Path, i: number): Cubic {
  const seg = path.segments[i]!;
  if (seg.kind !== 'cubic') throw new Error(`segment ${i} is a ${seg.kind}, not a cubic`);
  const p0 = i === 0 ? path.start : path.segments[i - 1]!.to;
  return { p0, c1: seg.c1, c2: seg.c2, p3: seg.to };
}

const startOf = (path: Path, i: number): Point => (i === 0 ? path.start : path.segments[i - 1]!.to);

function tangentOfSegment(path: Path, i: number, t: 0 | 1): Point {
  const seg = path.segments[i]!;
  if (seg.kind === 'cubic') return tangentAt(cubicOf(path, i), t);
  const from = startOf(path, i);
  return { x: seg.to.x - from.x, y: seg.to.y - from.y };
}

function unit(p: Point): Point {
  const len = Math.hypot(p.x, p.y);
  return { x: p.x / len, y: p.y / len };
}

/** How far a drafted point sits off a path, by flattening it fine. */
function offPath(path: Path, at: Point): number {
  let best = Infinity;
  for (const q of flatten(path, 0.0005)) best = Math.min(best, dist(q, at));
  return best;
}

describe('the sewn-space transform', () => {
  const T = sewnTransform(INSEAMS);

  it('is orientation-reversing — opening the two pieces out flat reflects one', () => {
    near(determinant(T), -1);
  });

  it('is an isometry: it preserves every length', () => {
    const pairs: [Point, Point][] = [
      [P['26'], P['27']],
      [P['20'], P['21']],
      [P['26'], P['20']],
      [P['23'], P['28']],
    ];
    for (const [a, b] of pairs) near(dist(apply(T, a), apply(T, b)), dist(a, b));
  });

  it('lands the underside fork (26) exactly on the topside fork (13)', () => {
    const moved = apply(T, P['26']);
    near(moved.x, P['13'].x);
    near(moved.y, P['13'].y);
  });

  it('lays the two inseams along each other, over the stretch it is fitted on', () => {
    // Walk both seams from the fork and they are together for the first couple
    // of inches — see `JOIN_ALIGNMENT_CHORD`. Not by their tangents at the fork:
    // a tangent lines up the one instant at the corner and lets the curves part
    // company straight after it, and both inseams are curved there (the
    // underside's bows 7/16in).
    //
    // Looser than the 0.005 of the drafts drawn without a shaper: the underside is a placed
    // shaper stretch (`PLEATED_LEG_FIGURES` — Long Curve 1 turned over) arriving at
    // the fork steeply out of its hollow, while the topside keeps the plain
    // smooth run, so even the best rigid alignment holds them together less
    // tightly near the fork. Slightly wider than Normal's 0.035 for the same
    // lay: this shaper takes a fuller stretch (51→36½ against 51→37½), so its
    // hollow parts from the plain run a shade more at the 1in mark (0.040).
    for (const s of [0.5, 1, 1.5, 2]) {
      const top = runPointAtLength(INSEAMS.onto.start, INSEAMS.onto.segments, s);
      const under = apply(T, runPointAtLength(INSEAMS.moving.start, INSEAMS.moving.segments, s));
      expect(dist(top, under)).toBeLessThan(0.045);
    }
  });

  it('puts the two bodies on opposite sides of the inseam', () => {
    const axis = DOWN_THE_INSEAM;
    const side = (p: Point): number => axis.x * (p.y - P['13'].y) - axis.y * (p.x - P['13'].x);
    // 3 is out in the body of the topside; 22 is out in the body of the underside.
    expect(Math.sign(side(P['3']))).toBe(-Math.sign(side(apply(T, P['22']))));
  });

  it('round-trips through its own inverse', () => {
    const identity = multiply(invert(T)!, T);
    near(identity.a, 1);
    near(identity.b, 0);
    near(identity.c, 0);
    near(identity.d, 1);
    near(identity.e, 0);
    near(identity.f, 0);
  });
});

describe('the seat seam', () => {
  it('passes exactly through every point the book names, and clears 2 by the read miss', () => {
    for (const id of ['13', '14', '1'] as const) expect(offPath(seam.topside, P[id])).toBeLessThan(1e-6);
    for (const id of ['21', '20', '26'] as const) expect(offPath(seam.underside, P[id])).toBeLessThan(1e-6);
    // 2 is bowed toward, not threaded: the curve ends at the miss point beside it and
    // the edge runs straight from there to 1. The tailor's reading of the engraving —
    // `pleatedSeatSeam.ts#FRONT_MISS_FIGURE`.
    expect(offPath(seam.topside, frontEdge(P).missPoint)).toBeLessThan(1e-6);
    expect(offPath(seam.topside, P['2'])).toBeCloseTo(FRONT_MISS_FIGURE.value, 3);
  });

  it('would NOT be continuous if each half were faired on its own', () => {
    // What the first pass did, kept as the reason this file exists: each half
    // fitted through its own points met the other 3.7 degrees off.
    const alone = fitThrough([P['13'], P['14'], P['2']]);
    const onItsOwn = tangentAt(
      { p0: P['13'], c1: (alone[0] as { c1: Point }).c1, c2: (alone[0] as { c2: Point }).c2, p3: alone[0]!.to },
      0,
    );
    expect(breakDeg(seam.forkTangent, onItsOwn)).toBeGreaterThan(3);
  });

  it('crosses the fork square to the inseam the two pieces are sewn along', () => {
    // Square is what makes the fork the crotch — the extremity of both pieces —
    // rather than a place the seam wanders past. Diagram 3 confirms it: the fork
    // curve leaves 13 horizontally, and the inseam there is within 7 degrees of
    // vertical.
    const inseam = unit(DOWN_THE_INSEAM);
    near(breakDeg(inseam, seam.forkTangent), 90, 6);
  });

  it('makes the fork the extremity: nothing on the seam reaches further down the inseam', () => {
    // The topside half, projected onto the inseam's own direction: the fork is
    // its far end, exact by construction — it leaves square and curves away.
    const down = unit(DOWN_THE_INSEAM);
    const alongInseam = (p: Point): number => (p.x - P['13'].x) * down.x + (p.y - P['13'].y) * down.y;
    for (const q of flatten(seam.topside, 0.001)) expect(alongInseam(q)).toBeLessThan(1e-9);
  });

  it('crosses the stitching once, at the fork, and never again', () => {
    // The making-up half of the extremity claim, and what "poke past the
    // stitching" really forbids. The projection form the topside half enjoys is
    // no longer meaningful for the underside half: its inseam is a placed shaper
    // (`PLEATED_LEG_FIGURES`) arriving 16° steeper than the topside's, and the
    // whole crotch curve legitimately projects past a plane that leans that far.
    // What must still hold is that the sewn crotch curve leaves the fork and
    // never comes back to the inseam: away from the fork it stays clear of the
    // stitch line by a growing margin.
    const stitch = flatten({ start: INSEAMS.onto.start, segments: INSEAMS.onto.segments }, 0.001);
    const toStitch = (p: Point): number => {
      let best = Infinity;
      for (let i = 1; i < stitch.length; i++) {
        const a = stitch[i - 1]!, b = stitch[i]!;
        const dx = b.x - a.x, dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
        best = Math.min(best, Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)));
      }
      return best;
    };
    for (const q of flatten(seam.underside, 0.001)) {
      const sewnQ = apply(seam.sewn, q);
      const fromFork = dist(sewnQ, P['13']);
      if (fromFork < 0.5) continue; // the fork itself, and the square arrival into it
      expect(toStitch(sewnQ)).toBeGreaterThan(0.2 * fromFork);
    }
  });

  it('keeps the underside seat angle line straight from 21 to 20', () => {
    // "Draw the seat angle line from 19, 20 to 21" — drawn against a rule, so it
    // has to arrive at 20 as a line, not as the end of a curve.
    const first = seam.underside.segments[0]!;
    expect(first.kind).toBe('line');
    near(first.to.x, P['20'].x);
    near(first.to.y, P['20'].y);
  });

  it('leaves 20 without a corner, so the rule and the hollow agree there', () => {
    const arriving = unit(tangentOfSegment(seam.underside, 0, 1));
    const leaving = unit(tangentOfSegment(seam.underside, 1, 0));
    expect(breakDeg(arriving, leaving)).toBeLessThan(0.001);
  });

  it('keeps the topside seam dead straight from 2 up to 1', () => {
    const last = seam.topside.segments[seam.topside.segments.length - 1]!;
    expect(last.kind).toBe('line');
    near(last.to.x, P['1'].x);
    near(last.to.y, P['1'].y);
    // Straight up the seat-seam vertical: 1 and 2 share an x.
    near(P['2'].x, P['1'].x);
  });

  it('runs 13-14-2-1 as ONE continuous sweep, with no kink at 2', () => {
    // Confirmed by the tailor: the front crotch curve is a continuous sweep, not a
    // hollow that corners into the straight run at the seat line.
    const arriving = unit(tangentOfSegment(seam.topside, 1, 1));
    const leaving = unit(tangentOfSegment(seam.topside, 2, 0));
    expect(breakDeg(arriving, leaving)).toBeLessThan(0.001);
  });

  it('never reverses which way it bends between the fork and the seat line', () => {
    // The kink at 2 came with an inflection: unpinned, the curve bent one way out
    // of the fork and the other way into 2, so the hollow bulged back before
    // reaching the seat line. One sweep means one sign of curvature throughout.
    const signs = new Set<number>();
    for (let i = 0; i < 2; i++) {
      const c = cubicOf(seam.topside, i);
      for (let t = 0; t <= 1; t += 0.05) signs.add(Math.sign(cubicCurvature(c, Math.min(1, t))));
    }
    expect(signs.size).toBe(1);
  });

  it('is parametric — it rebuilds continuous for another figure', () => {
    const measures = { waist: 36, seat: 42, sideseam: 44, leg: 31, knee: 24, bottom: 21 };
    const other = draftPleatedTrouserPieces(measures);
    const built = buildPleatedSeatSeam(other.points, inseamEdges(other.points, other.seams));
    expect(forkBreakDeg(built)).toBeLessThan(0.001);
  });
});
