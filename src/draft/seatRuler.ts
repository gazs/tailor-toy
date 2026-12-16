/**
 * **The seat seam's shaper**: Müller's own drawn crotch seam, off book p. 19, as a ruler
 * every draft's fork run is drawn with.
 *
 * The tailor's argument, and it is the fly shaper's and the armhole's one garment up: the
 * books draft for the same body, so the run between the legs is one curve. What a
 * book states is the **points**; the shape between them is the ruler's. And p. 19's "Blend
 * the Seam Transitions" is the only figure in any book here that draws that curve **whole** —
 * front and back joined at the inseam, which is exactly the object `seatSeam.ts` builds.
 * `docs/sources/muller/one-pleat-trousers/blend-seam.json` is the trace;
 * `scripts/muller-trace-seam.py` made it, and `compare/ruler.ts` is where its provenance
 * and its one caveat are written down.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE DRAWN SEAM DOES, WHICH IS WHY IT IS NOT A CLOTHOID
 * ---------------------------------------------------------------------------
 * Measured off the trace: the back arrives dead straight, leaves that line 18.8 cm before
 * the fork, tightens to about a 7 cm radius 11 cm behind it — the fullest part of the seat
 * — then **eases off into the fork**, which at about 25 cm radius is the *slackest* part of
 * the whole crotch run. Above the fork it tightens again to about 5.5 cm five centimeters
 * up, the ball of the fly, and runs out flat 9.4 cm up where the centre front takes over.
 *
 * So the curvature is **two humps with a valley at the fork**. That is the opposite of what
 * a spline does: `faired` pins a tangent at the fork and dumps its curvature there, bending
 * hardest at the one crossing the drawing bends least at — a tight little notch at the fork
 * in the compare view.
 *
 * ---------------------------------------------------------------------------
 * HOW IT IS USED, AND WHAT STAYS THE DRAFT'S
 * ---------------------------------------------------------------------------
 * Not by placing a traced polyline — a draft's crotch run has **both** its end tangents
 * already fixed (the back leaves its straight construction line, the fly meets the centre
 * front, and both are pinned to the shared fork direction), so there is no freedom left to
 * place anything with. What transfers is the **profile**: how the curvature is distributed
 * along the run, which is what a shaper is and is dimensionless, so it is the same shape on
 * a two-inch fly and a six-inch one.
 *
 * `shapeBetween` therefore gets a `ShapeFamily` whose members are
 *
 *     κ̂(σ) = turn · (1 + the drawn hump) + tilt · (σ − ½)
 *
 * The hump is the drawing's and is a **multiplier on the run's own mean curvature**, so a
 * run turning half as far as the drawing gets half of it — that is what makes it a shape
 * rather than a size. `turn` and `tilt` are the clothoid's own two parameters and are what
 * the draft's two bearings determine. So the ends of the run are the draft's and the middle
 * is the drawing's, which is also the honest division: see the note on fitting below.
 *
 * `seatRuler(side, hump)` takes the hump at a multiple of its drawn size, and
 * `SEAT_RULER_FIGURES` puts that multiple on a slider per draft. It is **the only thing left
 * free on a crotch run** — both bearings are fixed, and `seatSeam.ts#forkTangent` sets out
 * why the fork's cannot move — so it is the knob the shape gets settled with, one draft at a
 * time.
 *
 * Everything else stays the book's: the points are exact and the ruled stretches stay ruled.
 * This changes *only* how the curve gets from one stated point to the next.
 *
 * ---------------------------------------------------------------------------
 * WHY THE PROFILE IS FITTED AND NOT SAMPLED
 * ---------------------------------------------------------------------------
 * The trace is a 200-ppi JPEG read at 0.5 cm spacing, so its vertex-to-vertex heading
 * wobbles by a few degrees — differentiate that and the curvature is noise. So the **turn**
 * is fitted (which is integration, where the noise cancels) and the profile is its
 * derivative, in a basis that dies away at both ends because that is where the trace can say
 * least. `TEMPLATE_FIT` is how far the fit strays from the trace's own turning.
 *
 * ---------------------------------------------------------------------------
 * THE SAME DRAWING IS ALSO A STICK
 * ---------------------------------------------------------------------------
 * `seatStick.ts` is the other instrument off this figure: the trace splined into a `Stick`,
 * so a portion can be laid between two drafted points by hand. "No freedom left to place
 * anything with" is why a fork run drawn by *this* file takes the profile; it is not a claim
 * that the shape may never be laid on. Every trouser draws its fork through
 * `seatSeam.ts#ruledAtTheFork` with the profile; the stick is what the Shaper page hands
 * the tailor.
 */

import blendSeam from '../../docs/sources/muller/one-pleat-trousers/blend-seam.json';
import { flatten } from '../geom/path';
import { CLOTHOID, type ArcShape, type ShapeFamily } from '../geom/shaper';
import type { Path, Point } from '../geom/types';
import { wrapAngle } from '../geom/vec';
import type { SeamFigure, SeamTuning } from './seatSeam';

/** The drawn crotch run's own extent either side of the fork, in centimeters of ruler. */
const BACK_REACH_CM = 18.8;
const FLY_REACH_CM = 9.4;

/**
 * How many bump terms carry the drawing's shape. Three is enough to rise, peak and fall
 * inside one run and to put the peak off centre, which is what both halves do.
 */
const BUMPS = 3;

/**
 * A traced vertex standing further than this off the line between its neighbours is a spike
 * in the tracing, not a bend in the seam, and is dropped before anything is measured.
 *
 * All of this trace's are **at the fork**: point 83 sits 0.26 cm below the run its two
 * neighbours make, where every honest vertex on a 5 cm radius at 0.5 cm
 * spacing stands about 0.006 cm off and the trace's own noise is around 0.03. It is the
 * notch the figure draws at the fork, picked up by the silhouette tracer. Left in, it turns
 * the single most important stretch of the ruler — the crossing itself — into a 100° spike,
 * and the fitted profile that comes back says the drawn fly bends the wrong way at the fork.
 *
 * `compare/ruler.ts` keeps the trace unfiltered on purpose: there it is evidence, drawn to
 * be looked at. Here it is a measuring instrument.
 */
const SPIKE_CM = 0.1;

const TRACE = despiked((blendSeam.points as [number, number][]).map(([x, y]) => ({ x, y })));

/**
 * Repeated until nothing more goes, because one spike hides the next. Here the first round
 * drops points 82 and 83 (0.19 and 0.26 cm off); only then does point 84 show as a 0.12 cm
 * bump of its own, and the second round drops it. Three in all.
 */
function despiked(points: readonly { x: number; y: number }[]): { x: number; y: number }[] {
  let kept = [...points];
  for (;;) {
    const next = kept.filter((p, i) => {
      const a = kept[i - 1];
      const b = kept[i + 1];
      if (a === undefined || b === undefined) return true;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 1e-9) return true;
      return Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / len <= SPIKE_CM;
    });
    if (next.length === kept.length) return kept;
    kept = next;
  }
}

/** The traced fork: the point the trace was registered on, at its origin. */
const FORK = TRACE.reduce(
  (best, p, i) => (Math.hypot(p.x, p.y) < Math.hypot(TRACE[best]!.x, TRACE[best]!.y) ? i : best),
  0,
);

/**
 * The despiked trace and where its fork sits, for the other instrument off the same
 * drawing.
 *
 * `seatStick.ts` splines these into a stick that is placed by hand. It takes them from here
 * rather than reading the JSON again because the despiking is part of the reading: two
 * files each dropping their own idea of a spike is how the two shapes drift apart, and the
 * spikes in this trace are at the fork itself.
 */
export { TRACE as SEAT_TRACE_CM, FORK as SEAT_TRACE_FORK };

/**
 * How wide a chord each heading is read over, in traced points either side.
 *
 * Two, so about a centimeter each way. One is the trace's own step and reads ±3-5° of
 * wobble; three starts flattening the tightest bend on the run, which is the ball of the
 * fly at about a 5.5 cm radius.
 */
const HEADING_WINDOW = 2;

/**
 * The turn along one stretch of the trace, against fraction of the way along it.
 *
 * `from` and `to` are indices into the trace, in the direction the seam is drawn.
 *
 * Turn is read as **heading now less heading at the start**, never as a running sum of
 * step-to-step turns: a sum keeps every step's error, so the samples random-walk away from
 * the truth and the fitted profile is unstable. A difference of two headings carries one
 * measurement's error and no more. It is exact as long as the stretch turns less than
 * half a revolution, and these turn 80° and 59°.
 */
function turning(from: number, to: number): { sigma: number[]; theta: number[] } {
  const pts = TRACE.slice(from, to + 1);
  const lengths = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i]!.x, p.y - pts[i]!.y));
  const total = lengths.reduce((a, b) => a + b, 0);
  const at = [0, ...lengths.map(((sum) => (d: number) => (sum += d))(0))];

  const heading = (i: number): number => {
    // Symmetric about i, narrowed rather than lopsided where the run ends: a one-sided
    // chord reads the heading half a step along from where it is wanted.
    const half = Math.max(1, Math.min(HEADING_WINDOW, i, pts.length - 1 - i));
    const a = pts[i - half] ?? pts[0]!;
    const b = pts[i + half] ?? pts[pts.length - 1]!;
    return Math.atan2(b.y - a.y, b.x - a.x);
  };

  const start = heading(0);
  const sigma: number[] = [];
  const theta: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    sigma.push(at[i]! / total);
    theta.push(wrapAngle(heading(i) - start));
  }
  return { sigma, theta };
}

/**
 * The basis the turn is fitted in: a straight run, plus **bumps that die away at both ends**.
 *
 *     θ̂(σ) ≈ c₀·σ + Σ cⱼ · σ²(1−σ)² · σ ʲ⁻¹
 *
 * The bump factor σ²(1−σ)² is zero at both ends *and so is its slope*, which is the whole
 * point. What this ruler is for is the shape in the middle of a run; what it cannot resolve
 * is the curvature at the very ends of one, because the trace is a 200-ppi raster read at
 * 0.5 cm spacing and a free polynomial wiggles there. Fitted free, the fly's curvature at the
 * fork came back at −0.27 where measuring the trace directly gives +0.19 — the same thing
 * said twice, "the drawing is near enough straight at the fork", with the *sign* undecided.
 *
 * So the ends are left to the clothoid, which is the part of the family the draft's own two
 * tangents determine anyway, and the drawing carries the middle. The finding survives intact
 * either way: with the total turn fixed and the middle fuller, the ends necessarily come out
 * slacker, which is what "the fork is the slackest part of the run" means.
 *
 * The straight term is fitted alongside and then discarded — it is the run's total turn, and
 * that belongs to the draft's tangents, not to the drawing.
 */
function fitTurn(
  sigma: readonly number[],
  theta: readonly number[],
  bumps: number,
): { coefficients: number[]; errorDeg: number } {
  const basisAt = (s: number): number[] => [s, ...bump(s, bumps)];
  const n = bumps + 1;
  const a: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const b = new Array<number>(n).fill(0);
  for (let k = 0; k < sigma.length; k++) {
    const basis = basisAt(sigma[k]!);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) a[i]![j]! += basis[i]! * basis[j]!;
      b[i]! += basis[i]! * theta[k]!;
    }
  }
  const solved = solveSymmetric(a, b);

  let worst = 0;
  for (let k = 0; k < sigma.length; k++) {
    const got = basisAt(sigma[k]!).reduce((sum, v, j) => sum + solved[j]! * v, 0);
    worst = Math.max(worst, Math.abs(got - theta[k]!));
  }

  // The bumps come back **as a fraction of the drawing's own total turn**, which is the
  // straight term. That is what makes them a shape rather than a size: a run turning half as
  // far as the drawing gets half the hump, and the profile below is a plain multiplier on
  // whatever the run's own curvature averages. Left unnormalised, the drawing's hump is an
  // absolute quantity added to a smaller run and swamps it — Diagram 3's fly turns 38° where
  // the drawing's turns 63°, and the raw hump drove its curvature negative a tenth of the way
  // up, which is a seam that leaves the fork bending the wrong way.
  return {
    coefficients: solved.slice(1).map((c) => c / solved[0]!),
    errorDeg: (worst * 180) / Math.PI,
  };
}

/** The bump basis at σ. */
function bump(s: number, count: number): number[] {
  const w = s * s * (1 - s) * (1 - s);
  return Array.from({ length: count }, (_, j) => w * s ** j);
}

/** Gaussian elimination with partial pivoting — `BUMPS + 1` unknowns, once, at module load. */
function solveSymmetric(a: number[][], b: number[]): number[] {
  const n = b.length;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(a[r]![col]!) > Math.abs(a[pivot]![col]!)) pivot = r;
    [a[col], a[pivot]] = [a[pivot]!, a[col]!];
    [b[col], b[pivot]] = [b[pivot]!, b[col]!];
    const d = a[col]![col]!;
    if (Math.abs(d) < 1e-12) throw new Error('seatRuler: the turning fit is singular');
    for (let r = col + 1; r < n; r++) {
      const f = a[r]![col]! / d;
      for (let c = col; c < n; c++) a[r]![c]! -= f * a[col]![c]!;
      b[r]! -= f * b[col]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = b[r]!;
    for (let c = r + 1; c < n; c++) sum -= a[r]![c]! * x[c]!;
    x[r] = sum / a[r]![r]!;
  }
  return x;
}

/** Where the trace stands `cm` of arc from the fork, `step` −1 back and +1 forward. */
function indexAt(step: -1 | 1, cm: number): number {
  let run = 0;
  for (let i = FORK; i > 0 && i < TRACE.length - 1; i += step) {
    run += Math.hypot(TRACE[i + step]!.x - TRACE[i]!.x, TRACE[i + step]!.y - TRACE[i]!.y);
    if (run >= cm) return i + step;
  }
  return step < 0 ? 0 : TRACE.length - 1;
}

/**
 * One stretch of the drawing as a family of shapes: **the drawn hump, verbatim, plus the
 * clothoid the run's own ends demand**.
 *
 *     κ̂(σ) = turn · (1 + the drawn hump) + tilt · (σ − ½)
 *
 * The hump is fixed — it is the drawing, a multiplier on the run's own mean curvature. `turn`
 * and `tilt` are the clothoid family exactly as `geom/shaper.ts` defines it, and they are
 * what the solve moves to meet the two end tangents.
 *
 * **The asymmetry is added, not got by scaling the drawing.** The drawn crotch is nearly
 * symmetric — slack at both ends, fullest in the middle — while an English draft's crotch
 * span usually demands asymmetry (Diagram 1's back run wants to be tight where it leaves the
 * seat line and flat where it meets the fork). Asking a symmetric template to supply it
 * drives the scale factor to about −5, which inverts the hump and draws a seam that dives an
 * inch below the crotch line and hooks back.
 */
function family(coefficients: readonly number[]): ShapeFamily & { fitError: number } {
  // The drawing's departure from a plain arc. Zero at both ends, with zero slope there, by
  // the basis's own construction — so `turn` and `tilt` still mean exactly what they mean
  // for a clothoid, and only the middle of the run is the drawing's.
  // Closed form, no arrays: θ̂ is evaluated at every quadrature node of every bisection
  // step of every run drawn with this ruler, and the Compare page draws every trouser.
  //     departure(s) = w(s)·P(s),   w = s²(1−s)²,   P = Σ cⱼ sʲ
  const poly = (s: number): number => {
    let sum = 0;
    for (let j = coefficients.length - 1; j >= 0; j--) sum = sum * s + coefficients[j]!;
    return sum;
  };
  const polyRate = (s: number): number => {
    let sum = 0;
    for (let j = coefficients.length - 1; j >= 1; j--) sum = sum * s + j * coefficients[j]!;
    return sum;
  };
  const departure = (s: number): number => s * s * (1 - s) * (1 - s) * poly(s);
  const departureRate = (s: number): number =>
    2 * s * (1 - s) * (1 - 2 * s) * poly(s) + s * s * (1 - s) * (1 - s) * polyRate(s);

  return {
    at(turn: number, tilt: number): ArcShape {
      // The tilt is the clothoid's own second parameter, to the letter: this gives
      // κ̂(0) = turn − tilt/2 and κ̂(1) = turn + tilt/2, exactly as `clothoid(k0, k1)` does.
      // Writing it any other way silently invalidates the bound below, which is stated in
      // those terms: `tilt·(2σ − 1)` is twice too steep, and the no-inflection search then
      // ranges over shapes that inflect and finds one.
      return {
        kappaHat: (s) => turn * (1 + departureRate(s)) + tilt * (s - 0.5),
        thetaHat: (s) => turn * (s + departure(s)) + (tilt * (s * s - s)) / 2,
        turn,
      };
    },
    /**
     * The clothoid's own bound on the tilt, for the same reason it has one: bounding the
     * search is how an inflection is forbidden, since clamping the answer would make the
     * residual discontinuous and a discontinuous residual cannot be bracketed. Approximate
     * here — the drawn hump rides on top of the tilt and can carry the curvature over zero
     * by itself — which is honest, because the drawing does inflect slightly where it leaves
     * the straight run.
     */
    skewBound: (turn, allowInflection) =>
      allowInflection ? 2 * Math.PI : Math.max(2 * Math.abs(turn), 1e-9),
    fitError: 0,
  };
}

function built(step: -1 | 1, reachCm: number): ShapeFamily & { fitError: number } {
  const end = indexAt(step, reachCm);
  const { sigma, theta } = turning(Math.min(FORK, end), Math.max(FORK, end));
  const { coefficients, errorDeg } = fitTurn(sigma, theta, BUMPS);
  return { ...family(coefficients), fitError: errorDeg };
}

/**
 * The drawing's back stretch — 18.8 cm of it, ending at the fork — as the ruler a draft's
 * run **down to** the fork is drawn with. Its fullest point is a little past halfway.
 */
export const SEAT_RULER_BACK = built(-1, BACK_REACH_CM);

/**
 * The drawing's fly stretch — the fork to 9.4 cm up — as the ruler a draft's run **up from**
 * the fork is drawn with. This is the ball of the fly: slack leaving the fork, fullest
 * around the middle, running out where the centre front takes over.
 */
export const SEAT_RULER_FLY = built(1, FLY_REACH_CM);

/**
 * The same ruler with the drawn hump taken at `hump` times its drawn size.
 *
 * **The one knob on this seam's shape**, and the reason it exists is what the fork bearing
 * cannot do. `seatSeam.ts#forkTangent` sets out why the seam must cross the fork square:
 * anything else and the two pieces' crotch stitches land an eighth of an inch apart. Both
 * bearings on a crotch run are therefore fixed, and a clothoid between two fixed bearings
 * has nothing left to give. What is still free is **where between them the fullness sits**,
 * and that is exactly what the drawn hump carries.
 *
 * At 0 the run is a plain clothoid and the fullness sits wherever the two bearings put it,
 * usually hard against the fork. At 1 it is the drawing's own. Above 1 the fullness is
 * pushed further off the fork and into the middle of the run, which is a rounder ball on the
 * fly and a fuller seat behind it — more than the drawing, and the constant's `basis` says
 * so.
 *
 * Rebuilt per call rather than cached: a slider drags through hundreds of values and a
 * `ShapeFamily` is two closures over four numbers.
 */
export function seatRuler(side: 'back' | 'fly', hump: number): ShapeFamily {
  const drawn = side === 'back' ? SEAT_RULER_BACK : SEAT_RULER_FLY;
  if (hump === 1) return drawn;
  return {
    at: (turn, tilt) => {
      const full = drawn.at(turn, tilt);
      const plain = CLOTHOID.at(turn, tilt);
      return {
        kappaHat: (s) => plain.kappaHat(s) + hump * (full.kappaHat(s) - plain.kappaHat(s)),
        thetaHat: (s) => plain.thetaHat(s) + hump * (full.thetaHat(s) - plain.thetaHat(s)),
        turn,
      };
    },
    skewBound: drawn.skewBound,
  };
}

/**
 * The hump amount as a figure the compare view puts a slider on, one per side.
 *
 * Declared here rather than in each draft because it is the *same* figure on all of them —
 * one shaper, one knob per side of the fork — and `SeamFigure`'s whole point is that a
 * number the repo chose is visible and swept rather than buried. Most English seat seams
 * re-export the pair as their own, so each draft gets its own sliders and they are settled
 * one draft at a time. The two plain tops are the exception on the back: their books print
 * the hollow's depth, so their back hump is **solved** from it (`humpForHollow` below) and
 * only the fly figure is theirs to offer.
 */
export const BACK_HUMP_FIGURE: SeamFigure = {
  key: 'backHump',
  label: 'seat: how much of the drawn hump',
  value: 1,
  min: 0,
  max: 3,
  step: 0.05,
  unit: 'x',
  basis: 'guessed',
  why: 'How much of Müller p.19’s drawn fullness the run behind the fork carries. 1 is the drawing’s own; 0 is a plain clothoid, which puts the fullness hard against the fork; above 1 pushes it further back into the seat. The two bearings are fixed either way, so this is the only thing left free on the run.',
};

export const FLY_HUMP_FIGURE: SeamFigure = {
  key: 'flyHump',
  label: 'fly: how much of the drawn hump',
  value: 1,
  min: 0,
  max: 3,
  step: 0.05,
  unit: 'x',
  basis: 'guessed',
  why: 'The same knob on the ball of the fly. The tailor’s "the one fly shaper option makes the fly on all of them look better" is a vote for the fullness sitting further up off the fork than a plain clothoid puts it — and this is the way to move it, because the fork bearing itself cannot move without opening the crotch stitch by an eighth of an inch.',
};

export const SEAT_RULER_FIGURES: readonly SeamFigure[] = [BACK_HUMP_FIGURE, FLY_HUMP_FIGURE];

/**
 * The back hump solved from a book's own hollow figure, for a draft that states one.
 *
 * Both plain tops print the depth of the scoop under the seat — MTOC *"hollowed about ½″
 * behind the line below point L"*, First Course *"hollowing about ⅜in. behind the line
 * below 22"* — and the plates settle the side: the seam runs along the seat angle line
 * above L/22 and on the **side-seam side** of it below (`docs/mistakes.md` §25). That
 * depth is exactly the quantity the back hump moves, and both bearings on the run are
 * already spent, so the book's figure and the knob are the same degree of freedom: a
 * draft that states the hollow has no back slider left to offer, and its hump is solved
 * here instead of guessed.
 *
 * `stretch` builds the fork run at a given family — the draft's own `ruledAtTheFork`
 * call, unchanged — and `line` is the seat angle line with a landmark naming the
 * side-seam side (a landmark, never a sign: §11 of the mistakes file). The deepest the
 * run stands off that line, on that side, is driven to `hollow` by bisection; the depth
 * grows monotonically with the hump, about a quarter inch per unit of it on both drafts.
 *
 * Refuses when the figure is out of the knob's reach rather than returning the nearest
 * end: a hollow the ruler cannot draw is a misreading signal, not a rounding matter.
 */
export function humpForHollow(
  stretch: (back: ShapeFamily) => Path,
  line: { from: Point; to: Point; toward: Point },
  hollow: number,
): number {
  const dx = line.to.x - line.from.x;
  const dy = line.to.y - line.from.y;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const side = Math.sign((line.toward.x - line.from.x) * nx + (line.toward.y - line.from.y) * ny) || 1;

  const deepest = (h: number): number => {
    let max = -Infinity;
    for (const q of flatten(stretch(seatRuler('back', h)))) {
      const off = side * ((q.x - line.from.x) * nx + (q.y - line.from.y) * ny);
      if (off > max) max = off;
    }
    return max;
  };

  let lo = 0;
  let hi = BACK_HUMP_FIGURE.max;
  if (deepest(lo) > hollow || deepest(hi) < hollow) {
    throw new Error(
      `humpForHollow: a ${hollow}in hollow is outside what the ruler draws between hump ${lo} and ${hi} — ` +
        'suspect the line or the landmark, not the figure',
    );
  }
  for (let i = 0; i < 40 && hi - lo > 1e-6; i++) {
    const mid = (lo + hi) / 2;
    if (deepest(mid) < hollow) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The two hump amounts a draft is being drawn at, out of its slider overrides. */
export function hump(tuning: SeamTuning): { back: ShapeFamily; fly: ShapeFamily } {
  return {
    back: seatRuler('back', tuning['backHump'] ?? 1),
    fly: seatRuler('fly', tuning['flyHump'] ?? 1),
  };
}

/**
 * How far each fitted profile strays from the trace's own turning, in degrees.
 *
 * Not asserted here, because what it is worth is a judgement about the trace and not about
 * the arithmetic; `test/draft/seatRuler.test.ts` is where a bound is put on it.
 */
export const TEMPLATE_FIT = {
  back: SEAT_RULER_BACK.fitError,
  fly: SEAT_RULER_FLY.fitError,
} as const;

