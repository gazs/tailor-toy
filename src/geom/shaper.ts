/**
 * Tailor's-ruler curves: shapes defined by how they bend, not by control points.
 *
 * ---------------------------------------------------------------------------
 * WHY NOT JUST FIT A SPLINE
 * ---------------------------------------------------------------------------
 * An interpolating spline decides the shape between two points from where the
 * *neighbouring* points happen to be, which spreads curvature evenly along a
 * run. Seams are not like that. A tailor lays a hip curve on the upper part of
 * a side seam and a straight edge on the lower, and the two meet without a
 * corner because the ruler's curvature has run out to nothing by the time the
 * straight edge takes over.
 *
 * That last clause is the whole design. Consider the topside side seam, whose
 * hip stretch runs from 6 to 5 and is followed by an almost straight run down
 * to 13:
 *
 *  - As a **circular arc** bulging 3/16in, the hip arrives at 5 turned about
 *    13.5° off its chord. The straight run below then cannot start without a
 *    13.5° corner in the seam.
 *  - As a **clothoid whose curvature falls to zero at 5**, it arrives already
 *    straight, and the run below is genuinely straight.
 *
 * So the useful family is one whose curvature *varies* along the curve, and
 * "run flat by the end" has to be something a caller can ask for directly.
 *
 * ---------------------------------------------------------------------------
 * THE REPRESENTATION
 * ---------------------------------------------------------------------------
 * A planar curve is fixed, up to position and rotation, by its curvature along
 * its length. Scaling by k maps curvature κ(s) to κ(s/k)/k, so the *shape*
 * alone — size removed — is the dimensionless product
 *
 *     κ̂(σ) = curvature × arc length,   σ = fraction along the curve, 0 to 1
 *
 * For the clothoid κ̂ is linear, so a whole shape is two numbers: `k0` and `k1`,
 * the dimensionless curvature where the ruler is set down and where it is
 * lifted. Their reciprocals times the length are the radii at each end, which
 * is a figure a tailor can read: "6in radius at the top, dead flat at the
 * bottom".
 *
 * Those two numbers are also exactly "which stretch of the ruler am I using";
 * a digitised ruler (`draft/curveStick.ts`) says the same thing as positions
 * along its traced edge.
 *
 * Pure and DOM-free.
 */

import { EPS, FLATTEN_TOL } from './eps';
import { evalCubic } from './bezier';
import { applyToPath } from './mat';
import { wrapAngle } from './vec';
import type { Mat, Point, Segment } from './types';

/**
 * A dimensionless shape: curvature × arc length, over unit arc length.
 *
 * `turn` is the total change of direction, ∫κ̂ — worth carrying because it
 * bounds how hard the shape is to integrate accurately.
 */
export interface ArcShape {
  /** κ̂ at fraction σ along the curve. */
  readonly kappaHat: (sigma: number) => number;
  /** ∫₀^σ κ̂, in closed form where the family knows it. */
  readonly thetaHat: (sigma: number) => number;
  /** Total turn in radians, θ̂(1). */
  readonly turn: number;
}

/**
 * A clothoid: curvature running linearly from `k0` at the start to `k1` at the
 * end. `k0 === k1` is a circular arc; both zero is a straight line.
 */
export function clothoid(k0: number, k1: number): ArcShape {
  return {
    kappaHat: (s) => k0 + (k1 - k0) * s,
    // ∫₀^σ (k0 + (k1-k0)s) ds — exact, no quadrature needed.
    thetaHat: (s) => k0 * s + ((k1 - k0) * s * s) / 2,
    turn: (k0 + k1) / 2,
  };
}

/**
 * A two-parameter family of shapes, which is what a solve searches over.
 *
 * The two parameters are always **the total turn** and **an asymmetry**, because
 * that pairing is what makes the solve well conditioned: a depth constraint is
 * governed almost entirely by the turn and an end tangent by the asymmetry, and
 * `solve` relies on driving each with the residual it can actually move.
 *
 * The clothoid is one such family. A **digitised ruler** is another: its
 * asymmetry is how much of the drawn curve's own curvature profile is kept, and
 * the turn is met by bending the whole of it. That is what
 * `draft/seatRuler.ts` builds, and it is why this is an interface rather than a
 * hard-wired `clothoid` call.
 */
export interface ShapeFamily {
  /** The member with this total turn and this asymmetry. */
  at(turn: number, skew: number): ArcShape;
  /** How far the asymmetry may run before the curvature changes sign. */
  skewBound(turn: number, allowInflection: boolean): number;
}

/** The default: curvature linear along the run. */
export const CLOTHOID: ShapeFamily = {
  at: (turn, skew) => clothoid(turn - skew / 2, turn + skew / 2),
  skewBound: (turn, allowInflection) => skewBound(turn, allowInflection),
};

/** The shape as traced in its own frame: starting at the origin, heading along +x. */
export interface Trace {
  /** Where the curve ends, for unit arc length. */
  readonly chord: Point;
  /** Length of that chord. At most 1, and exactly 1 only for a straight line. */
  readonly chordLength: number;
  /** Bearing of the chord from the starting direction. */
  readonly chordAngle: number;
  readonly turn: number;
}

/**
 * 20-point Gauss–Legendre on [0,1], as 10 symmetric pairs.
 *
 * The integrand here is `e^{iθ̂(σ)}`, which is entire, so Gauss–Legendre
 * converges geometrically: 20 points is machine precision for turns up to
 * about half a turn, which is far more than any seam bends. Beyond that the
 * trace splits into panels rather than adding nodes.
 */
const GL20_NODES = [
  0.0765265211334973, 0.2277858511416451, 0.3737060887154195, 0.5108670019508271,
  0.6360536807265150, 0.7463319064601508, 0.8391169718222188, 0.9122344282513259,
  0.9639719272779138, 0.9931285991850949,
] as const;
const GL20_WEIGHTS = [
  0.1527533871307258, 0.1491729864726037, 0.1420961093183820, 0.1316886384491766,
  0.1181945319615184, 0.1019301198172404, 0.0832767415767048, 0.0626720483341091,
  0.0406014298003869, 0.0176140071391521,
] as const;

/** Beyond this much turn in one panel, split — keeps the quadrature exact. */
const MAX_TURN_PER_PANEL = Math.PI;

/** One panel of Gauss–Legendre quadrature of `e^{iθ̂(σ)}` over `[a, b]`. */
function integratePanel(shape: ArcShape, a: number, b: number): Point {
  const half = (b - a) / 2;
  const mid = (a + b) / 2;
  let x = 0;
  let y = 0;
  for (let i = 0; i < GL20_NODES.length; i++) {
    const d = half * GL20_NODES[i]!;
    const w = GL20_WEIGHTS[i]! * half;
    for (const s of [mid - d, mid + d]) {
      const th = shape.thetaHat(s);
      x += w * Math.cos(th);
      y += w * Math.sin(th);
    }
  }
  return { x, y };
}

/** 4-point Gauss–Legendre on [0,1], as 2 symmetric pairs — for a panel turning under a few degrees. */
const GL4_NODES = [0.3399810435848563, 0.8611363115940526] as const;
const GL4_WEIGHTS = [0.6521451548625461, 0.3478548451374538] as const;

/** `integratePanel` for a panel a sixty-fourth of the run long, where 4 points are already exact. */
function integrateShortPanel(shape: ArcShape, a: number, b: number): Point {
  const half = (b - a) / 2;
  const mid = (a + b) / 2;
  let x = 0;
  let y = 0;
  for (let i = 0; i < GL4_NODES.length; i++) {
    const d = half * GL4_NODES[i]!;
    const w = GL4_WEIGHTS[i]! * half;
    for (const s of [mid - d, mid + d]) {
      const th = shape.thetaHat(s);
      x += w * Math.cos(th);
      y += w * Math.sin(th);
    }
  }
  return { x, y };
}

/**
 * Integrate the shape's tangent to find where it ends.
 *
 * The curve in its own frame is the integral of (cos θ̂, sin θ̂), so this is
 * one quadrature and everything about placement follows from it.
 */
export function traceShape(shape: ArcShape): Trace {
  const panels = Math.max(1, Math.ceil(Math.abs(shape.turn) / MAX_TURN_PER_PANEL));
  let x = 0;
  let y = 0;

  for (let p = 0; p < panels; p++) {
    const panel = integratePanel(shape, p / panels, (p + 1) / panels);
    x += panel.x;
    y += panel.y;
  }

  return {
    chord: { x, y },
    chordLength: Math.hypot(x, y),
    chordAngle: Math.atan2(y, x),
    turn: shape.turn,
  };
}

/** A point on the shape, in its own frame, at fraction σ along it. */
export function shapePointAt(shape: ArcShape, sigma: number): Point {
  return integratePanel(shape, 0, sigma);
}

/**
 * The similarity that lays a traced shape so it runs from `a` to `b`.
 *
 * Position, rotation and scale are all fixed by the two endpoints — there is
 * nothing to solve. Which is why the only thing a fit ever searches for is the
 * *shape* itself.
 *
 * The determinant stays positive: turning a ruler over is a change of sign in
 * the curvature, not a mirror in the placement, so winding is never disturbed.
 */
export function placeShape(t: Trace, a: Point, b: Point): { mat: Mat; scale: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const span = Math.hypot(dx, dy);
  if (span < EPS) throw new Error('placeShape: the two endpoints coincide, so there is no chord to lay against');
  if (t.chordLength < 0.2) {
    throw new Error(
      `placeShape: the shape doubles back on itself (arc is ${(1 / t.chordLength).toFixed(1)}x its chord) — ` +
        'that is a runaway solve, not a seam',
    );
  }

  const scale = span / t.chordLength;
  const rot = Math.atan2(dy, dx) - t.chordAngle;
  const c = Math.cos(rot) * scale;
  const s = Math.sin(rot) * scale;
  return { mat: { a: c, b: s, c: -s, d: c, e: a.x, f: a.y }, scale };
}

/** What the solve settled on, in terms a tailor can read. */
export interface ShapeReport {
  readonly k0: number;
  readonly k1: number;
  readonly turnDeg: number;
  /** Radius at each end, in inches. Infinite where the curve runs flat. */
  readonly startRadius: number;
  readonly endRadius: number;
  /** How far the curve stands off its chord at its fullest, in inches. */
  readonly depth: number;
  /** Where that fullest point falls, as a fraction of the run. */
  readonly depthAt: number;
  readonly length: number;
  readonly converged: boolean;
}

export interface ShapedRun {
  readonly segments: Segment[];
  readonly report: ShapeReport;
}

/**
 * How the curve is asked to behave. Two of these must be given — a clothoid
 * has two degrees of freedom once its endpoints are fixed — or exactly three
 * where one is a `curvature`: that constraint brings its own third degree of
 * freedom with it (`withPinch`), and needs the two tangents beside it.
 *
 * Every direction is named by a landmark rather than a sign — the rule the
 * rest of this codebase already follows, after two shipped bugs from bare
 * left/right signs.
 */
export type ShapeConstraint =
  /** The seam leaves or arrives in this direction. Magnitude ignored. */
  | { kind: 'tangent'; end: 'start' | 'end'; dir: Point }
  /**
   * The ruler lifts here: curvature runs out to nothing, so a straight edge
   * can take over with no corner and no bow. The constraint that makes a hip
   * curve meet a straight side seam properly.
   */
  | { kind: 'flat'; end: 'start' | 'end' }
  /**
   * Stand `by` inches off the chord at its fullest, bowing towards `toward`.
   *
   * The side is named by a **landmark**, never by a sign: "bows towards the
   * seat line" survives a change of coordinate handedness, and "positive means
   * left" does not. The draft has already shipped two bugs from bare signs.
   */
  | { kind: 'depth'; by: number; toward: Point }
  /**
   * Bend exactly this much at this end, in 1/inch — the **G2 handover**: give a
   * span its neighbour's own end curvature (`report.k1 / report.length` of the
   * span before it) and the two meet with no curvature step for the comb to show.
   *
   * A third constraint, so it needs a third degree of freedom: `shapeBetween`
   * accepts it only alongside two `tangent`s, and adds a zero-turn quadratic term
   * to whatever family it was given (see `withPinch`). Signed, in the same sense
   * `kappaHat` carries — which way a positive bend turns is the travel frame's
   * business, so take the figure from a neighbouring span's report rather than
   * writing a sign down.
   */
  | { kind: 'curvature'; end: 'start' | 'end'; kappa: number };

export interface ShapeOptions {
  /** Allow the curvature to change sign — an S rather than a simple bow. */
  readonly allowInflection?: boolean;
  /** Deviation of the emitted cubics from the true shape, in inches. */
  readonly tol?: number;
  /** Which ruler is being laid. Defaults to `CLOTHOID`. */
  readonly family?: ShapeFamily;
}

/** Half of FLATTEN_TOL, so discretisation never dominates a flattened measurement. */
const SHAPE_TOL = FLATTEN_TOL / 2;

/** Curvature beyond this in one stretch is a runaway, not a seam. */
const K_LIMIT = Math.PI;

/**
 * Build a curve from `a` to `b` obeying the constraints.
 *
 * The endpoints are hit exactly — a drafted point is a measurement, not a
 * suggestion — and the constraints decide the shape between them.
 */
export function shapeBetween(
  a: Point,
  b: Point,
  constraints: readonly ShapeConstraint[],
  opts: ShapeOptions = {},
): ShapedRun {
  const tol = opts.tol ?? SHAPE_TOL;
  const chordAngle = Math.atan2(b.y - a.y, b.x - a.x);
  const span = Math.hypot(b.x - a.x, b.y - a.y);
  if (span < EPS) throw new Error('shapeBetween: the two endpoints coincide');

  const family = opts.family ?? CLOTHOID;
  let shape: ArcShape;
  let converged: boolean;
  if (constraints.length === 3) {
    ({ shape, converged } = solveWithCurvature(constraints, chordAngle, span, family));
  } else {
    const solved = solve(a, b, chordAngle, span, constraints, opts, family);
    shape = family.at(solved.turn, solved.skew);
    converged = solved.converged;
  }
  const trace = traceShape(shape);
  const { mat, scale } = placeShape(trace, a, b);

  const segments = discretise(shape, trace, mat, scale, tol);
  const depth = depthOf(shape, trace);

  const k0 = shape.kappaHat(0);
  const k1 = shape.kappaHat(1);
  return {
    segments,
    report: {
      k0,
      k1,
      turnDeg: (shape.turn * 180) / Math.PI,
      startRadius: Math.abs(k0) < 1e-9 ? Infinity : scale / k0,
      endRadius: Math.abs(k1) < 1e-9 ? Infinity : scale / k1,
      depth: depth.offset * scale,
      depthAt: depth.at,
      length: scale,
      converged,
    },
  };
}

// -- solving ------------------------------------------------------------------

/**
 * Find the `(k0, k1)` the constraints ask for.
 *
 * Two unknowns, so exactly two constraints. A `flat` eliminates one outright,
 * which leaves a single unknown and a one-dimensional search — the common case
 * and the cheap one. Bisection rather than Newton: deterministic, cannot
 * diverge, needs no derivative, and stops on a bracket width rather than on a
 * gradient, so the same input always gives bit-identical output.
 */
function solve(
  a: Point,
  b: Point,
  chordAngle: number,
  span: number,
  constraints: readonly ShapeConstraint[],
  opts: ShapeOptions,
  family: ShapeFamily,
): { turn: number; skew: number; converged: boolean } {
  if (constraints.length !== 2) {
    throw new Error(
      `shapeBetween: needs exactly 2 constraints, got ${constraints.length} — ` +
        'a clothoid has two degrees of freedom once its endpoints are fixed',
    );
  }

  const flatStart = constraints.some((c) => c.kind === 'flat' && c.end === 'start');
  const flatEnd = constraints.some((c) => c.kind === 'flat' && c.end === 'end');
  const others = constraints.filter((c) => c.kind !== 'flat');
  const allowS = opts.allowInflection === true;

  if (flatStart || flatEnd) {
    // `flat` is eliminated in closed form from the clothoid's own parametrisation
    // (k0 = 0 or k1 = 0 is turn = ±skew/2), and a traced ruler has no such form:
    // where its curvature runs out is the drawing's business, not the caller's.
    if (family !== CLOTHOID) {
      throw new Error('shapeBetween: a `flat` end is a clothoid constraint — a traced ruler runs out where it was drawn to');
    }
    if (flatStart && flatEnd) return { turn: 0, skew: 0, converged: true };

    // One end pinned flat leaves a single unknown: the curvature at the other.
    const residual = residualFor(others[0]!, a, b, chordAngle, span);
    const free = (k: number): { turn: number; skew: number } =>
      flatStart ? { turn: k / 2, skew: k } : { turn: k / 2, skew: -k };
    const found = bisect((k) => residual(family.at(free(k).turn, free(k).skew)), -K_LIMIT, K_LIMIT);
    return { ...free(found.value), converged: found.converged };
  }

  // Both tangents pinned is closed form in the SUM and one-dimensional in the
  // difference. Writing a = start bearing off the chord and b = end bearing:
  //
  //     chordAngle = -a          and          turn - chordAngle = b
  //
  // so turn = b - a exactly, and turn is (k0 + k1)/2. Only the asymmetry
  // between the ends is left to search for.
  const bothTangents =
    others.length === 2 && others[0]!.kind === 'tangent' && others[1]!.kind === 'tangent';
  if (bothTangents) {
    const first = others[0] as Extract<ShapeConstraint, { kind: 'tangent' }>;
    const other = others[1] as Extract<ShapeConstraint, { kind: 'tangent' }>;
    if (first.end === other.end) {
      throw new Error('shapeBetween: the two tangents name the same end');
    }
    const start = first.end === 'start' ? first : other;
    const end = first.end === 'start' ? other : first;
    const aAng = wrapAngle(Math.atan2(start.dir.y, start.dir.x) - chordAngle);
    const bAng = wrapAngle(Math.atan2(end.dir.y, end.dir.x) - chordAngle);
    const turn = wrapAngle(bAng - aAng);

    const bound = family.skewBound(turn, allowS);
    const found = bisect(
      (S) => wrapAngle(-traceShape(family.at(turn, S)).chordAngle - aAng),
      -bound,
      bound,
    );
    return { turn, skew: found.value, converged: found.converged };
  }

  // What is left is one tangent and one depth. Two depths would be either
  // redundant or contradictory — there is only one fullest point on a chord —
  // so that is a mistake in the recipe rather than a curve to go looking for.
  const depth = others.find((c) => c.kind === 'depth');
  const tangent = others.find((c) => c.kind === 'tangent');
  if (depth === undefined || tangent === undefined) {
    throw new Error(`shapeBetween: two constraints must be two tangents, or one tangent and one depth — got ${others.map((c) => c.kind).join(' and ')}`);
  }

  // Alternating one-dimensional searches over the total turn and the asymmetry
  // between the ends. Which residual drives which unknown is **not** a free
  // choice and must not follow the order the constraints were written in:
  // depth is governed almost entirely by the turn, and a tangent at one end by
  // the asymmetry. Pairing them the other way round leaves each search barely
  // able to move its residual, and the loop runs out of rounds having gone
  // nowhere — 3½° of corner on a join asked to be smooth.
  const byTurn = residualFor(depth, a, b, chordAngle, span);
  const bySkew = residualFor(tangent, a, b, chordAngle, span);

  let turn = 0;
  let skew = 0;
  let converged = false;
  for (let round = 0; round < 24; round++) {
    turn = bisect((T) => byTurn(family.at(T, skew)), -K_LIMIT, K_LIMIT).value;
    const bound = family.skewBound(turn, allowS);
    skew = bisect((S) => bySkew(family.at(turn, S)), -bound, bound).value;

    const shape = family.at(turn, skew);
    if (Math.abs(byTurn(shape)) < 1e-9 && Math.abs(bySkew(shape)) < 1e-9) {
      converged = true;
      break;
    }
  }
  return { turn, skew, converged };
}

/**
 * The zero-turn quadratic that gives a family its third degree of freedom.
 *
 *     B(σ) = σ² − σ + 1/6,   ∫₀¹ B = 0
 *
 * Added at `q` times its size on top of any two-parameter member, it moves the
 * two end curvatures together (each by q/6) against the middle (by −q/12), and
 * changes the total turn not at all — so `turn` and `skew` keep exactly the
 * meanings the two-parameter solve gave them, and the third parameter answers
 * the one question they cannot: how much bend the run carries *at an end*,
 * independent of where its two bearings point.
 */
function withPinch(base: ArcShape, q: number): ArcShape {
  return {
    kappaHat: (s) => base.kappaHat(s) + q * (s * s - s + 1 / 6),
    thetaHat: (s) => base.thetaHat(s) + q * ((s * s * s) / 3 - (s * s) / 2 + s / 6),
    turn: base.turn,
  };
}

/**
 * The three-constraint solve: two tangents and one end curvature — a **G2
 * handover**, a span that leaves and arrives on its bearings *and* meets a
 * neighbour's bend exactly where they join.
 *
 * The turn is closed-form from the two tangents, exactly as in the
 * two-constraint path. What is left is two unknowns for two residuals: the
 * asymmetry places the chord (the same residual the two-constraint path
 * drives with it), and the pinch `q` moves the end curvatures, which the
 * bearings alone cannot. Alternating bisections, paired by which unknown can
 * actually move which residual — the same argument, and the same round count,
 * as the tangent-and-depth case above.
 *
 * The curvature figure is in real 1/inch, and the shape is dimensionless, so
 * the residual converts through the arc length the candidate itself implies:
 * κ = κ̂ · chordLength / span. Inflections are not forbidden here — a caller
 * dictating a specific end curvature is explicitly shaping, and the natural
 * use is a chain of spans whose curvature flows through the junctions in one
 * sign anyway.
 */
function solveWithCurvature(
  constraints: readonly ShapeConstraint[],
  chordAngle: number,
  span: number,
  family: ShapeFamily,
): { shape: ArcShape; converged: boolean } {
  const tangents = constraints.filter((c) => c.kind === 'tangent');
  const curvature = constraints.find((c) => c.kind === 'curvature');
  if (tangents.length !== 2 || curvature === undefined) {
    throw new Error('shapeBetween: three constraints must be two tangents and one curvature');
  }
  const first = tangents[0] as Extract<ShapeConstraint, { kind: 'tangent' }>;
  const other = tangents[1] as Extract<ShapeConstraint, { kind: 'tangent' }>;
  if (first.end === other.end) {
    throw new Error('shapeBetween: the two tangents name the same end');
  }
  const start = first.end === 'start' ? first : other;
  const end = first.end === 'start' ? other : first;
  const aAng = wrapAngle(Math.atan2(start.dir.y, start.dir.x) - chordAngle);
  const bAng = wrapAngle(Math.atan2(end.dir.y, end.dir.x) - chordAngle);
  const turn = wrapAngle(bAng - aAng);

  const at = (skew: number, q: number): ArcShape => withPinch(family.at(turn, skew), q);
  const byTangent = (shape: ArcShape): number => wrapAngle(-traceShape(shape).chordAngle - aAng);
  const sigma = curvature.end === 'start' ? 0 : 1;
  const byKappa = (shape: ArcShape): number => {
    const t = traceShape(shape);
    if (t.chordLength < 0.2) return Number.POSITIVE_INFINITY;
    return (shape.kappaHat(sigma) * t.chordLength) / span - curvature.kappa;
  };

  const skewBoundHere = family.skewBound(turn, true);
  const qBound = 6 * K_LIMIT;
  let skew = 0;
  let q = 0;
  let converged = false;
  for (let round = 0; round < 24; round++) {
    skew = bisect((S) => byTangent(at(S, q)), -skewBoundHere, skewBoundHere).value;
    q = bisect((Q) => byKappa(at(skew, Q)), -qBound, qBound).value;

    const shape = at(skew, q);
    if (Math.abs(byTangent(shape)) < 1e-9 && Math.abs(byKappa(shape)) < 1e-9) {
      converged = true;
      break;
    }
  }
  return { shape: at(skew, q), converged };
}

/**
 * How far the two ends may differ before the curvature changes sign.
 *
 * Forbidding an inflection is done by **bounding the search**, not by clamping
 * the result: clamping makes the residual discontinuous, and a discontinuous
 * residual cannot be bracketed, so the solve silently fails. With `k0` and
 * `k1` averaging `turn`, they keep one sign exactly while `|skew| <= 2|turn|`.
 */
function skewBound(turn: number, allowInflection: boolean): number {
  if (allowInflection) return 2 * K_LIMIT;
  return Math.max(2 * Math.abs(turn), 1e-9);
}

/** Turn one constraint into a residual that a search can drive to zero. */
function residualFor(
  c: ShapeConstraint,
  a: Point,
  b: Point,
  chordAngle: number,
  span: number,
): (shape: ArcShape) => number {
  switch (c.kind) {
    case 'flat':
      // Handled by elimination before we get here.
      return () => 0;

    case 'curvature':
      // Only the three-constraint path may take one, and it never comes here.
      throw new Error('shapeBetween: a curvature constraint needs two tangents beside it — three constraints in all');

    case 'tangent': {
      const want = wrapAngle(Math.atan2(c.dir.y, c.dir.x) - chordAngle);
      return (shape) => {
        const t = traceShape(shape);
        // Bearing of the curve at that end, measured off the chord.
        const got = c.end === 'start' ? -t.chordAngle : t.turn - t.chordAngle;
        return wrapAngle(got - want);
      };
    }

    case 'depth': {
      // Which side is "towards the landmark"? Named, never signed.
      const nx = -(b.y - a.y) / span;
      const ny = (b.x - a.x) / span;
      const towards = (c.toward.x - a.x) * nx + (c.toward.y - a.y) * ny;
      const want = (towards >= 0 ? 1 : -1) * Math.abs(c.by);
      return (shape) => {
        const t = traceShape(shape);
        if (t.chordLength < 0.2) return Number.POSITIVE_INFINITY;
        return (depthOf(shape, t).offset * span) / t.chordLength - want;
      };
    }
  }
}

/**
 * How far the shape stands off its own chord, and where.
 *
 * In the shape's own frame, sampled along the arc. Cheap, and it is what the
 * `depth` constraint drives and what the report quotes.
 */
function depthOf(shape: ArcShape, t: Trace): { offset: number; at: number } {
  if (t.chordLength < EPS) return { offset: 0, at: 0.5 };
  // Unit normal to the chord, in the shape's own frame.
  const ux = t.chord.x / t.chordLength;
  const uy = t.chord.y / t.chordLength;

  // Walked cumulatively, a short panel at a time, rather than integrated from 0 to each
  // station afresh: the same 63 stations for a twentieth of the trigonometry, and this
  // is the residual every `depth` solve bisects on.
  let best = 0;
  let bestAt = 0.5;
  const p = { x: 0, y: 0 };
  for (let i = 1; i < 64; i++) {
    const step = integrateShortPanel(shape, (i - 1) / 64, i / 64);
    p.x += step.x;
    p.y += step.y;
    const off = -p.x * uy + p.y * ux;
    if (Math.abs(off) > Math.abs(best)) {
      best = off;
      bestAt = (p.x * ux + p.y * uy) / t.chordLength;
    }
  }
  return { offset: best, at: bestAt };
}

/**
 * Bisection on a bracket.
 *
 * Chosen over Newton for the reasons this codebase already prefers
 * golden-section in `closestOnCubic`: no derivative, cannot diverge, and it
 * terminates on bracket width, which makes the result a pure function of the
 * input rather than of how many steps happened to run.
 */
function bisect(f: (x: number) => number, lo: number, hi: number): { value: number; converged: boolean } {
  let flo = f(lo);
  let fhi = f(hi);
  if (!Number.isFinite(flo) || !Number.isFinite(fhi) || flo * fhi > 0) {
    // No sign change across the bracket: return whichever end is closer to
    // zero rather than throwing, and say it did not converge.
    return { value: Math.abs(flo) <= Math.abs(fhi) ? lo : hi, converged: false };
  }

  let a = lo;
  let b = hi;
  for (let i = 0; i < 60 && b - a > 1e-12; i++) {
    const mid = (a + b) / 2;
    const fm = f(mid);
    if (fm === 0) return { value: mid, converged: true };
    if (flo * fm < 0) {
      b = mid;
      fhi = fm;
    } else {
      a = mid;
      flo = fm;
    }
  }
  return { value: (a + b) / 2, converged: true };
}

// -- discretisation -----------------------------------------------------------

/**
 * Turn the traced shape into cubic segments.
 *
 * Recursive bisection on the arc, in the same shape as `flattenCubic`'s
 * subdivision: fit one cubic, check it against the true curve at a few
 * stations, split if it strays. A seam turning less than about 30° needs a
 * single cubic, so in practice a shaped stretch is still one segment and the
 * named points either side of it stay addressable.
 */
function discretise(shape: ArcShape, t: Trace, mat: Mat, scale: number, tol: number): Segment[] {
  const out: Segment[] = [];
  // Tolerance is checked in the shape's own frame, so scale it down.
  subdivideShape(shape, 0, 1, tol / scale, 0, out);
  return [...applyToPath(mat, { start: { x: 0, y: 0 }, segments: out }).segments];
}

function subdivideShape(
  shape: ArcShape,
  s0: number,
  s1: number,
  tol: number,
  depth: number,
  out: Segment[],
): void {
  const cubic = cubicForSpan(shape, s0, s1);
  if (depth >= 6 || spanError(shape, s0, s1, cubic) <= tol) {
    out.push({ kind: 'cubic', c1: cubic.c1, c2: cubic.c2, to: cubic.p3 });
    return;
  }
  const mid = (s0 + s1) / 2;
  subdivideShape(shape, s0, mid, tol, depth + 1, out);
  subdivideShape(shape, mid, s1, tol, depth + 1, out);
}

/**
 * One cubic spanning `[s0, s1]` of the shape.
 *
 * Endpoints and end directions come from the shape exactly; the two handle
 * lengths are chosen so the cubic matches the true curve at its quarter
 * points. That is a 2x2 least-squares fit with a closed-form solution — no
 * iteration, and it minimises the error that actually matters rather than
 * relying on a tangent-length rule of thumb.
 */
function cubicForSpan(
  shape: ArcShape,
  s0: number,
  s1: number,
): { p0: Point; c1: Point; c2: Point; p3: Point } {
  const p0 = shapePointAt(shape, s0);
  const p3 = shapePointAt(shape, s1);
  const th0 = shape.thetaHat(s0);
  const th1 = shape.thetaHat(s1);
  const d0 = { x: Math.cos(th0), y: Math.sin(th0) };
  const d1 = { x: Math.cos(th1), y: Math.sin(th1) };

  // Least squares over the two handle lengths, sampled at the quarter points.
  let a11 = 0;
  let a12 = 0;
  let a22 = 0;
  let b1 = 0;
  let b2 = 0;
  for (const u of [0.25, 0.5, 0.75]) {
    const target = shapePointAt(shape, s0 + (s1 - s0) * u);
    // Hermite basis: the handles enter linearly.
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
    const h01 = -2 * u ** 3 + 3 * u ** 2;
    const h10 = u ** 3 - 2 * u ** 2 + u;
    const h11 = u ** 3 - u ** 2;
    const rx = target.x - (h00 * p0.x + h01 * p3.x);
    const ry = target.y - (h00 * p0.y + h01 * p3.y);
    const c0x = h10 * d0.x;
    const c0y = h10 * d0.y;
    const c1x = h11 * d1.x;
    const c1y = h11 * d1.y;
    a11 += c0x * c0x + c0y * c0y;
    a12 += c0x * c1x + c0y * c1y;
    a22 += c1x * c1x + c1y * c1y;
    b1 += c0x * rx + c0y * ry;
    b2 += c1x * rx + c1y * ry;
  }

  const det = a11 * a22 - a12 * a12;
  const chord = Math.hypot(p3.x - p0.x, p3.y - p0.y);
  let m0 = chord;
  let m1 = chord;
  if (Math.abs(det) > 1e-15) {
    m0 = (b1 * a22 - b2 * a12) / det;
    m1 = (b2 * a11 - b1 * a12) / det;
  }
  // Never let a handle invert or run away: either is a cusp or a loop.
  m0 = clamp(m0, 1e-6, 2 * chord);
  m1 = clamp(m1, 1e-6, 2 * chord);

  return {
    p0,
    c1: { x: p0.x + (d0.x * m0) / 3, y: p0.y + (d0.y * m0) / 3 },
    c2: { x: p3.x - (d1.x * m1) / 3, y: p3.y - (d1.y * m1) / 3 },
    p3,
  };
}

/** Worst distance from the fitted cubic to the true shape, over a few stations. */
function spanError(
  shape: ArcShape,
  s0: number,
  s1: number,
  c: { p0: Point; c1: Point; c2: Point; p3: Point },
): number {
  let worst = 0;
  for (const u of [0.15, 0.35, 0.5, 0.65, 0.85]) {
    const want = shapePointAt(shape, s0 + (s1 - s0) * u);
    const got = evalCubic(c, u);
    worst = Math.max(worst, Math.hypot(got.x - want.x, got.y - want.y));
  }
  return worst;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
