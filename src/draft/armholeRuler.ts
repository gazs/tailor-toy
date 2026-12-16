/**
 * **The armhole's shaper**: the tailor's own jacket ruler, as the instrument every jacket
 * scye is drawn with.
 *
 * The tailor's rule, given plainly: *"all jacket armscyes should be drawn using portions of
 * the curve of the shaper."* And earlier, on what the ruler is and how it is used:
 *
 * > tailors either draw this shape by "rock of eye" (freehand, around the construction
 * > points) or use a shaper. […] the top of the shaper is flat, but it is not used, only the
 * > curvy parts are used. labels show which part of the pattern pieces they should be laid
 * > against to use as a shaper
 *
 * > In reality, the shaper is placed to the fixed points, eg 11, 24, and moved around and
 * > rotated until the shape we are looking for can be drawn.
 *
 * *Armhole — Bespoke Jacket Ruler Template*, International School of Tailoring. Its geometry
 * is `docs/sources/shapers/armhole/curve.json` — the PDF's own stroked path, control points
 * lifted from the content stream, nothing traced. That README is the provenance and the
 * account of what the ruler has already caught.
 *
 * ---------------------------------------------------------------------------
 * WHAT A PORTION IS, AND WHY PLACING IT NEEDS NO SOLVE
 * ---------------------------------------------------------------------------
 * The ruler is one curved edge, 19.266in long, running back end → underarm → front end. A
 * **portion** is an arc-length interval of it, `[from, to]` measured in inches from the back
 * end. Laying that portion between two drafted points is a similarity — slide, swing, and
 * one uniform scale — and all three are fixed by the two points. There is nothing to solve.
 *
 * So a scye edge drawn this way is **two drafted points and one interval**, and the interval
 * is the only thing free. That is the same division `geom/shaper.ts#placeShape` already makes
 * for clothoids ("the only thing a fit ever searches for is the *shape* itself") and the same
 * one `seatRuler.ts` makes at the fork. Here the shape is not a family with parameters: it is
 * a fixed piece of shaper, and choosing where to cut it is what *"moved around and rotated
 * until the shape we are looking for can be drawn"* comes to on paper.
 *
 * **The scale is an output, and it is a check.** One garment is drafted on one body, so its
 * portions should all come out at about one scale — the waistcoat that first established the
 * correspondence sat at about 0.97. Three portions at three different scales are three
 * shapers, not one, and `matchPortion` reports the scale for exactly that reason.
 *
 * ---------------------------------------------------------------------------
 * THE RULER DOES NOT REACH THE SHOULDER POINTS
 * ---------------------------------------------------------------------------
 * Read before assuming a scye can be one portion end to end. An armhole is a closed curve, so
 * it turns 360°; on MTOC's waistcoat the shoulder join takes 133.7° of that and leaves 226.3°
 * for the flat run. **The ruler turns 206.8°.** It stops short at both ends — consistent with
 * its flat top being a closure rather than a working edge, and with a tailor finishing the
 * last inch at each shoulder point by eye.
 *
 * A three-piece body is not one continuous arc either: its three portions are laid against
 * three separate pieces, each placed on its own, so together they can turn more than the
 * ruler does in one sweep. Which is the reading the labels themselves suggest.
 *
 * ---------------------------------------------------------------------------
 * MATCHING IS A MEASUREMENT, NOT A DRAWING METHOD
 * ---------------------------------------------------------------------------
 * `matchPortion` searches for the portion nearest an already-drafted edge. **That is a
 * fitting, and the tailor has ruled that fitting is the wrong model for placing a shaper.**
 * It is here to answer one question and no other: *what is the armhole this draft already
 * draws, said in the ruler's own coordinates* — so a portion can be chosen with the
 * disagreement in front of you, rather than guessed. Nothing that draws a seam may call it.
 */

import curve from '../../docs/sources/shapers/armhole/curve.json';
import { resample } from './plateTrace';
import { loadStick, placeOnStick, type Stick } from './curveStick';
import { evalCubic } from '../geom/bezier';
import type { Point, Segment } from '../geom/types';
import { wrapAngle } from '../geom/vec';

/** How finely the ruler is walked, in inches. Its tightest radius is about 2in. */
const STEP_IN = 0.005;

function arcLengths(pts: readonly Point[]): number[] {
  const at = [0];
  for (let i = 1; i < pts.length; i++) {
    at.push(at[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y));
  }
  return at;
}

/**
 * The ruler as a `Stick`, back end first and y down (the file is y up), so an arc position
 * here is the same `s` as everywhere else in this file. Back end at s = 0 is what makes an
 * interval readable against the labels, which run back to front.
 *
 * The file stores the run front end first; reversing a cubic run is reversing the list
 * and swapping each cubic's two handles.
 */
export const RULER_STICK: Stick = (() => {
  const raw = curve.frontEndFirst;
  const flip = (p: readonly number[]): number[] => [p[0]!, -p[1]!];
  const ends = [raw.start, ...raw.cubics.map((c) => c.to)];
  const cubics = raw.cubics
    .map((c, i) => ({ c1: flip(c.c2), c2: flip(c.c1), to: flip(ends[i]!) }))
    .reverse();
  return loadStick({ start: flip(ends[ends.length - 1]!), cubics });
})();

/**
 * The ruler walked densely off `RULER_STICK`'s own cubics — 600 steps each, far under
 * `STEP_IN` — back end first, y down.
 */
const DENSE: Point[] = RULER_STICK.cubics.flatMap((c, k) =>
  Array.from({ length: k === 0 ? 601 : 600 }, (_, i) => evalCubic(c, (k === 0 ? i : i + 1) / 600)),
);
const DENSE_AT = arcLengths(DENSE);

/** The ruler's whole curved edge, in inches. The file's own `measured` block says 19.266. */
export const RULER_LENGTH = DENSE_AT[DENSE_AT.length - 1]!;

/**
 * Where the ruler's lowest point falls, in inches from the back end.
 *
 * The one division the file records — it is where the two halves in its `measured` block are
 * split, and it is what a waistcoat's underarm point sits at. The **Back Scye / Side Panel
 * Scye / Front Scye** boundaries the printed template carries are not in the file and are not
 * known here.
 */
export const RULER_UNDERARM = DENSE_AT[
  DENSE.reduce((best, p, i) => (p.y > DENSE[best]!.y ? i : best), 0)
]!;

/** The point `s` inches along the ruler from its back end. */
export function rulerPointAt(s: number): Point {
  const t = Math.min(Math.max(s, 0), RULER_LENGTH);
  let lo = 0;
  let hi = DENSE_AT.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (DENSE_AT[mid]! <= t) lo = mid;
    else hi = mid;
  }
  const span = DENSE_AT[hi]! - DENSE_AT[lo]!;
  const f = span < 1e-12 ? 0 : (t - DENSE_AT[lo]!) / span;
  return {
    x: DENSE[lo]!.x + f * (DENSE[hi]!.x - DENSE[lo]!.x),
    y: DENSE[lo]!.y + f * (DENSE[hi]!.y - DENSE[lo]!.y),
  };
}

/**
 * The stretch of ruler between two arc positions, walked at `STEP_IN`, in the ruler's own
 * frame. `from` above `to` gives the same stretch drawn the other way.
 */
export function rulerPortion(from: number, to: number): Point[] {
  const n = Math.max(2, Math.round(Math.abs(to - from) / STEP_IN) + 1);
  return Array.from({ length: n }, (_, i) => rulerPointAt(from + ((to - from) * i) / (n - 1)));
}

/**
 * That stretch laid so its ends fall on `a` and `b`: one slide, one swing, one uniform scale.
 *
 * `flip` turns the shaper over — a reflection, which is a different placement from a rotation
 * and changes which way the edge bulges. A portion that has to be flipped to sit on a draft is
 * worth noticing rather than accommodating quietly.
 */
export function placePortion(
  from: number,
  to: number,
  a: Point,
  b: Point,
  flip = false,
): { points: Point[]; scale: number } {
  const raw = rulerPortion(from, to);
  const head = raw[0]!;
  const tail = raw[raw.length - 1]!;
  const rx = tail.x - head.x;
  const ry = tail.y - head.y;
  const rlen = Math.hypot(rx, ry);
  const span = Math.hypot(b.x - a.x, b.y - a.y);
  if (rlen < 1e-9 || span < 1e-9) {
    throw new Error('placePortion: a portion or a target with no chord cannot be placed');
  }
  const scale = span / rlen;
  // Chord to chord: the rotation that carries the portion's own chord onto a → b.
  const rot = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(flip ? -ry : ry, rx);
  const cs = Math.cos(rot) * scale;
  const sn = Math.sin(rot) * scale;
  return {
    points: raw.map((p) => {
      const dx = p.x - head.x;
      const dy = (flip ? -1 : 1) * (p.y - head.y);
      return { x: a.x + cs * dx - sn * dy, y: a.y + sn * dx + cs * dy };
    }),
    scale,
  };
}


/**
 * **A portion of the ruler laid between two drafted points, as the shaper's own cubics.**
 *
 * The drawing form of `placePortion`: the same similarity, returned as a handful of
 * smooth segments a `{ kind: 'placed' }` stretch can carry into a seam and the allowance
 * and join machinery can work on. `placePortion`'s polyline stays for measuring.
 *
 * `from` and `to` are inches along the shaper from its back end; `from > to` lays the shaper
 * the other way about. `flip` turns it over. The realised `scale` is the check — one
 * garment, one shaper, one size (0.82–0.93 on the English coats measured so far).
 */
export function placeRulerPortion(
  from: number,
  to: number,
  a: Point,
  b: Point,
  flip = false,
): { segments: Segment[]; scale: number } {
  // The shaper is an open run: an arc position past either end is the end, not a wrap.
  const clamp = (v: number): number => Math.min(Math.max(v, 0), RULER_STICK.length - 1e-9);
  return placeOnStick(RULER_STICK, clamp(from), clamp(to), a, b, flip, 'placeRulerPortion');
}

/** What a run is, in the terms the shaper's README compares armholes in. */
export interface RunShape {
  readonly length: number;
  readonly turnDeg: number;
  /** How far the run stands off the straight line between its ends, at its fullest. */
  readonly bulge: number;
  readonly kappaMin: number;
  readonly kappaMax: number;
  /** How far along the run its tightest bend falls, as a fraction of its length. */
  readonly kappaMaxAt: number;
  /** Sign changes in the curvature. A scye's own edge holds one sign end to end. */
  readonly reversals: number;
}

/**
 * How wide a chord each heading is read over, in inches.
 *
 * Headings are differenced against the run's start, never summed step to step — summing
 * carries every step's error forward and random-walks away from the truth, which is the
 * lesson `seatRuler.ts#turning` records at length.
 */
const HEADING_WINDOW_IN = 0.25;

/**
 * Below this curvature a run counts as straight rather than as bending one way — a radius of
 * 50in, which is flatter than any stretch of the ruler except the last half inch at its back
 * end (about 59in there, and that is the flattest thing in the file).
 */
const REVERSAL_DEADBAND = 0.02;

export function measureRun(pts: readonly Point[]): RunShape {
  const at = arcLengths(pts);
  const length = at[at.length - 1]!;
  const n = Math.max(8, Math.round(length / 0.02));
  const even = resample(pts, n);
  const step = length / (n - 1);
  const w = Math.max(1, Math.round(HEADING_WINDOW_IN / step));

  const heading = (i: number): number => {
    // Symmetric about i, narrowed rather than lopsided where the run ends: a one-sided chord
    // reads the heading half a step along from where it is wanted.
    const half = Math.min(w, i, n - 1 - i);
    const p = even[half === 0 ? Math.max(0, i - 1) : i - half]!;
    const q = even[half === 0 ? Math.min(n - 1, i + 1) : i + half]!;
    return Math.atan2(q.y - p.y, q.x - p.x);
  };

  const theta: number[] = [];
  for (let i = 0; i < n; i++) {
    const raw = heading(i);
    const prev = theta[i - 1];
    theta.push(prev === undefined ? raw : prev + wrapAngle(raw - prev));
  }

  const head = even[0]!;
  const tail = even[n - 1]!;
  const cx = tail.x - head.x;
  const cy = tail.y - head.y;
  const clen = Math.hypot(cx, cy);
  let bulge = 0;
  if (clen > 1e-9) {
    for (const p of even) {
      bulge = Math.max(bulge, Math.abs((p.x - head.x) * cy - (p.y - head.y) * cx) / clen);
    }
  }

  // Curvature over the same window the heading is read over: any narrower and it reports the
  // sampler's own wobble rather than the curve's bend.
  const kappa: number[] = [];
  for (let i = w; i < n - w; i++) {
    kappa.push(wrapAngle(theta[i + w]! - theta[i - w]!) / (2 * w * step));
  }
  // A reversal counted only once the curve has committed to the new sign. A run that flattens
  // out crosses zero and wobbles there by the sampler's own noise; counting each crossing turns
  // one straight stretch into twenty reversals and buries the one finding this number is for.
  let reversals = 0;
  let sign = 0;
  for (const k of kappa) {
    if (Math.abs(k) < REVERSAL_DEADBAND) continue;
    const now = Math.sign(k);
    if (sign !== 0 && now !== sign) reversals++;
    sign = now;
  }

  const abs = kappa.map(Math.abs);
  const peak = abs.reduce((bestAt, k, i) => (k > abs[bestAt]! ? i : bestAt), 0);
  return {
    length,
    turnDeg: (Math.abs(theta[n - 1]! - theta[0]!) * 180) / Math.PI,
    bulge,
    kappaMin: abs.length === 0 ? 0 : Math.min(...abs),
    kappaMax: abs.length === 0 ? 0 : Math.max(...abs),
    kappaMaxAt: abs.length === 0 ? 0 : (peak + w) / (n - 1),
    reversals,
  };
}

/** Which stretch of ruler an already-drafted edge turns out to be. */
export interface PortionMatch {
  /**
   * Arc positions on the ruler, in inches from its back end. `to` below `from` is the same
   * stretch of shaper laid down tail first, which is a placement of its own.
   */
  readonly from: number;
  readonly to: number;
  readonly flip: boolean;
  /** The size the shaper is laid at, which the two endpoints determine rather than choose. */
  readonly scale: number;
  /** Furthest the drafted edge strays from the placed portion, in inches. */
  readonly maxOff: number;
  readonly rmsOff: number;
}

/** One shaper, laid at one size, against every scye edge of one garment. */
export interface GarmentMatch {
  readonly scale: number;
  readonly edges: readonly (PortionMatch | null)[];
  /** The worst `maxOff` over the edges that could be laid at all. */
  readonly worst: number;
}

/**
 * Every stretch of ruler that will lie on a drafted edge, with the scale each one implies.
 *
 * Scanned once per edge rather than once per scale, because the scale is not something to
 * search: a similarity's three degrees of freedom are all spent by the two endpoints, so a
 * chosen stretch *determines* the size it gets laid at. What is searched is where to cut.
 *
 * The prefilter is the honest one and costs nothing: arc over chord is scale-free, so a
 * stretch whose arc stands in a different ratio to its chord than the edge's does cannot be
 * that edge at any size.
 */
function portionScan(target: readonly Point[], samples: number): PortionMatch[] {
  const want = resample(target, samples);
  const a = want[0]!;
  const b = want[samples - 1]!;
  const span = Math.hypot(b.x - a.x, b.y - a.y);
  const targetArc = arcLengths(want)[samples - 1]!;
  if (span < 1e-9) return [];
  const targetRatio = targetArc / span;

  const out: PortionMatch[] = [];
  for (let from = 0; from <= RULER_LENGTH; from += SCAN_STEP_IN) {
    const head = rulerPointAt(from);
    // Both ways along the shaper, and both faces of it — four placements, not two. Laying a
    // stretch tail-first is a half turn about the chord's middle, which is a different thing
    // from turning the shaper over, and neither is a rotation of the other. Scanning only one
    // direction hides half the ways a piece of shaper can be put down, and it hid the one that
    // agrees with the printed labels: LAB's front scye comes out as the FRONT limb laid top
    // downwards, and read the other way round it came out as the back limb and fitted worse.
    for (const dir of [1, -1]) {
      for (let len = 0.5; from + dir * len >= 0 && from + dir * len <= RULER_LENGTH; len += SCAN_STEP_IN) {
      const to = from + dir * len;
      const tail = rulerPointAt(to);
      const chord = Math.hypot(tail.x - head.x, tail.y - head.y);
      if (chord < 1e-9) continue;
      if (Math.abs(len / chord - targetRatio) > RATIO_TOL) continue;
      for (const flip of [false, true]) {
        const got = placeSampled(from, to, a, b, flip, samples);
        let maxOff = 0;
        let sum = 0;
        for (let i = 0; i < samples; i++) {
          const d = Math.hypot(got[i]!.x - want[i]!.x, got[i]!.y - want[i]!.y);
          maxOff = Math.max(maxOff, d);
          sum += d * d;
        }
        out.push({ from, to, flip, scale: span / chord, maxOff, rmsOff: Math.sqrt(sum / samples) });
      }
      }
    }
  }
  return out;
}

/**
 * A portion placed at exactly the samples the comparison needs, instead of walked whole and
 * then thinned. The scan does this hundreds of thousands of times and only ever looks at
 * `samples` points of each, so walking a stretch at `STEP_IN` first is twenty times the work
 * for the same answer.
 */
function placeSampled(
  from: number,
  to: number,
  a: Point,
  b: Point,
  flip: boolean,
  samples: number,
): Point[] {
  const head = rulerPointAt(from);
  const tail = rulerPointAt(to);
  const rx = tail.x - head.x;
  const ry = tail.y - head.y;
  const scale = Math.hypot(b.x - a.x, b.y - a.y) / Math.hypot(rx, ry);
  const rot = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(flip ? -ry : ry, rx);
  const cs = Math.cos(rot) * scale;
  const sn = Math.sin(rot) * scale;
  return Array.from({ length: samples }, (_, i) => {
    const p = rulerPointAt(from + ((to - from) * i) / (samples - 1));
    const dx = p.x - head.x;
    const dy = (flip ? -1 : 1) * (p.y - head.y);
    return { x: a.x + cs * dx - sn * dy, y: a.y + sn * dx + cs * dy };
  });
}

/** How finely the two cut positions are swept, in inches of ruler. */
const SCAN_STEP_IN = 0.05;

/**
 * How far a stretch's arc-over-chord may sit from the edge's before it is dropped unplaced.
 * Scale-free, so this throws away shapes rather than sizes.
 */
const RATIO_TOL = 0.04;

/**
 * The portion nearest a drafted edge at a stated scale.
 *
 * The scale has to be stated. Left free the answer is meaningless: with both endpoints
 * spending the placement's three degrees of freedom, a short gently-bent edge agrees with a
 * short gently-bent stretch of ruler to a thousandth of an inch at any size at all. Scale is
 * the whole content of "this is that shaper" — one shaper, at one size, against one body — so
 * it is an input here and a garment-level answer in `matchGarment`.
 *
 * **A measurement, not a way of drawing** — see this file's header. Returns null when no
 * stretch of the ruler will span the edge's ends at that scale.
 */
export function matchPortion(
  target: readonly Point[],
  scale: number,
  samples = 60,
): PortionMatch | null {
  return best(portionScan(target, samples), scale);
}

function best(
  scan: readonly PortionMatch[],
  scale: number,
  face?: boolean,
): PortionMatch | null {
  let out: PortionMatch | null = null;
  for (const c of scan) {
    if (Math.abs(c.scale - scale) > SCALE_TOL) continue;
    if (face !== undefined && c.flip !== face) continue;
    if (out === null || c.rmsOff < out.rmsOff) out = c;
  }
  return out;
}

/**
 * The best portion for each face of the shaper separately, at one scale.
 *
 * A "flipped" answer is the shaper turned over, which is a real thing to do with a piece of
 * shaper and a different placement from swinging it round. Whether a scye wants one face or the
 * other is only worth saying when the two differ: on a gently bent edge both faces fit about
 * as well, and reading a preference into a hundredth of an inch would be inventing one.
 */
export function matchBothFaces(
  target: readonly Point[],
  scale: number,
  samples = 60,
): { asDrawn: PortionMatch | null; turnedOver: PortionMatch | null } {
  const scan = portionScan(target, samples);
  return { asDrawn: best(scan, scale, false), turnedOver: best(scan, scale, true) };
}

/** How far the realised scale may sit from the one asked for, before the stretch is rejected. */
const SCALE_TOL = 0.01;

/**
 * The one scale at which the whole garment's scye edges sit closest to the ruler, and where
 * each of them falls on it.
 *
 * This is the question the tailor's rule actually poses. A garment is drafted on one body and
 * the shaper is one piece of shaper, so its portions all come off the same shaper at the same
 * size; three portions wanting three different scales are three shapers. Sweeping the scale
 * and scoring the whole armhole at once is what makes that testable instead of assumed.
 */
export function matchGarment(
  edges: readonly (readonly Point[])[],
  lo = 0.5,
  hi = 2.0,
  step = 0.01,
): GarmentMatch {
  const scans = edges.map((e) => portionScan(e, 60));
  let out: GarmentMatch | null = null;
  let bestScore = Infinity;
  for (let k = lo; k <= hi + 1e-9; k += step) {
    const matched = scans.map((scan) => best(scan, k));
    if (matched.some((m) => m === null)) continue;
    const score = matched.reduce((sum, m) => sum + m!.rmsOff * m!.rmsOff, 0);
    if (score < bestScore) {
      bestScore = score;
      out = { scale: k, edges: matched, worst: Math.max(...matched.map((m) => m!.maxOff)) };
    }
  }
  if (out === null) throw new Error('matchGarment: no one scale lays the ruler on all these edges');
  return out;
}

/* ---------------------------------------------------------------------------
 * A CIRCLE AT THE UNDERARM, AND THE SHAPER ABOVE IT
 * ---------------------------------------------------------------------------
 * The tailor's proposal, on being shown that every front scye here bends tighter than the
 * shaper can: *"can you draw a circle there and then continue with the shaper?"*
 *
 * One drawn edge in two constructions, and it asks the draft for nothing the shaper alone does
 * not already ask. The shaper is laid from the shoulder end to a join on the edge, at the
 * garment's own scale; the arc carries on from there and runs to the underarm point.
 *
 * **The arc has nothing free about it.** A circle through a point, leaving it in a stated
 * direction, and passing through a second point is one circle. So once the join is chosen the
 * radius is not a figure anybody picks — the shaper's own parting direction and the underarm
 * point settle it between them. That is what makes this a way of drawing rather than a fit:
 * the compass point falls where the shaper leaves off.
 *
 * Tangency is imposed, not measured, which is the whole difference from fitting an arc and a
 * portion to the two halves separately. Fitted separately they meet at a corner of 30° while
 * both stay a tenth of an inch from the drafted edge — a tailor would see that corner, and
 * the number that hid it was the offset. Here the join is smooth by construction and the only
 * thing left to report is how far the pair strays from what the draft draws.
 *
 * The join is swept along the whole edge rather than reasoned to. It could be guessed at —
 * where the drafted bend crosses what the shaper can carry — but that guess goes marginal on
 * exactly the edges whose curve runs near the shaper's own tightest, which is where it would be
 * relied on. A coarse sweep and a refinement costs seconds and cannot go quiet like that.
 */

/** A drafted edge drawn as a stretch of shaper, then an arc that finishes it. */
export interface ArcAfterPortion {
  /** Which stretch of shaper is laid from the far end to the join, and which way up. */
  readonly portion: PortionMatch;
  /** Where the join falls, as a fraction of the drafted edge's length. */
  readonly splitAt: number;
  /** How much drafted edge the arc carries, in inches. */
  readonly arcLength: number;
  /** Settled by the shaper's parting direction and the underarm point, not chosen. */
  readonly radius: number;
  readonly turnDeg: number;
  /** True when the arc is at the run's start rather than its end. */
  readonly arcAtStart: boolean;
  /** How far the two together stray from the drafted edge, in inches. */
  readonly maxOff: number;
  readonly rmsOff: number;
}

/**
 * The arc that leaves `from` in direction `dir` and passes through `to`.
 *
 * Its centre sits square to `dir`, so the radius is `|m|² / 2(n·m)` for `m` the chord and `n`
 * that square direction — one number, off two points and a heading. A near-straight run gives
 * a centre at infinity; there is no arc then and the caller gets nothing.
 */
export function arcTangentThrough(
  from: Point,
  dir: Point,
  to: Point,
): { points: Point[]; radius: number; turnDeg: number } | null {
  const dl = Math.hypot(dir.x, dir.y);
  if (dl < 1e-12) return null;
  const ux = dir.x / dl;
  const uy = dir.y / dl;
  const mx = to.x - from.x;
  const my = to.y - from.y;
  // Square to the heading, taken on the side the far point lies.
  const side = -uy * mx + ux * my >= 0 ? 1 : -1;
  const nx = -uy * side;
  const ny = ux * side;
  const dot = nx * mx + ny * my;
  if (dot < 1e-9) return null;
  const radius = (mx * mx + my * my) / (2 * dot);
  if (!Number.isFinite(radius) || radius > 1e4) return null;
  const cx = from.x + nx * radius;
  const cy = from.y + ny * radius;
  const a0 = Math.atan2(from.y - cy, from.x - cx);
  let sweep = wrapAngle(Math.atan2(to.y - cy, to.x - cx) - a0);
  // The way round the stated direction actually leaves in.
  if (sweep * side < 0) sweep += 2 * Math.PI * Math.sign(side);
  const n = Math.max(2, Math.round((Math.abs(sweep) * radius) / STEP_IN) + 1);
  return {
    points: Array.from({ length: n }, (_, i) => {
      const t = a0 + (sweep * i) / (n - 1);
      return { x: cx + radius * Math.cos(t), y: cy + radius * Math.sin(t) };
    }),
    radius,
    // The circle's own sweep, not a reading taken back off the drawn polyline.
    turnDeg: (Math.abs(sweep) * 180) / Math.PI,
  };
}

/**
 * A drafted edge read as a stretch of shaper and an arc finishing it at the tight end.
 *
 * `scale` is the garment's — the one the whole armhole is laid at, from `matchGarment`. The
 * arc has no scale of its own: a circle is a circle, and the shaper and the drafted underarm
 * point fix its radius between them.
 */
export function arcAfterPortion(
  target: readonly Point[],
  scale: number,
  step = 0.02,
): ArcAfterPortion | null {
  const dense = resample(target, 801);
  const shape = measureRun(target);
  const arcAtStart = shape.kappaMaxAt < 0.5;

  const tryJoin = (at: number): ArcAfterPortion | null => {
    if (at < 0.06 || at > 0.94) return null;
    const cut = Math.round(at * 800);
    const arcPart = arcAtStart ? dense.slice(0, cut + 1) : dense.slice(cut);
    const shaperPart = arcAtStart ? dense.slice(cut) : dense.slice(0, cut + 1);
    const portion = matchPortion(shaperPart, scale);
    if (portion === null) return null;

    const shaper = placePortion(
      portion.from,
      portion.to,
      shaperPart[0]!,
      shaperPart[shaperPart.length - 1]!,
      portion.flip,
    ).points;
    // The direction the shaper leaves the join in, read over a tenth of an inch of it, outwards
    // towards where the arc goes.
    const window = Math.round(0.1 / STEP_IN);
    const j = shaper[arcAtStart ? 0 : shaper.length - 1]!;
    const back = arcAtStart
      ? shaper[Math.min(shaper.length - 1, window)]!
      : shaper[Math.max(0, shaper.length - 1 - window)]!;
    const far = arcAtStart ? arcPart[0]! : arcPart[arcPart.length - 1]!;
    const arc = arcTangentThrough(j, { x: j.x - back.x, y: j.y - back.y }, far);
    if (arc === null) return null;

    const off = deviation(arc.points, arcAtStart ? [...arcPart].reverse() : arcPart);
    return {
      portion,
      splitAt: at,
      arcLength: (arcAtStart ? at : 1 - at) * shape.length,
      radius: arc.radius,
      turnDeg: arc.turnDeg,
      arcAtStart,
      maxOff: Math.max(portion.maxOff, off.maxOff),
      rmsOff: Math.sqrt((portion.rmsOff ** 2 + off.rmsOff ** 2) / 2),
    };
  };

  let out: ArcAfterPortion | null = null;
  const keep = (got: ArcAfterPortion | null): void => {
    if (got !== null && (out === null || got.maxOff < out.maxOff)) out = got;
  };
  for (let at = 0.1; at <= 0.9 + 1e-9; at += step) keep(tryJoin(at));
  if (out === null) return null;
  const around: number = (out as ArcAfterPortion).splitAt;
  for (let d = -step; d <= step + 1e-9; d += step / 4) keep(tryJoin(around + d));
  return out;
}

/** How far one run strays from another, sampled evenly along both. */
function deviation(
  got: readonly Point[],
  want: readonly Point[],
  samples = 60,
): { maxOff: number; rmsOff: number } {
  const a = resample(got, samples);
  const b = resample(want, samples);
  let maxOff = 0;
  let sum = 0;
  for (let i = 0; i < samples; i++) {
    const d = Math.hypot(a[i]!.x - b[i]!.x, a[i]!.y - b[i]!.y);
    maxOff = Math.max(maxOff, d);
    sum += d * d;
  }
  return { maxOff, rmsOff: Math.sqrt(sum / samples) };
}

/**
 * The shaper's own hardest bend, over its whole curved edge, at the shaper's printed size.
 * Nothing on it bends tighter, so `TIGHTEST / scale` is the tightest a garment's armhole can
 * be drawn with it — the number every front scye drawn with it sits above.
 */
export const TIGHTEST = measureRun(rulerPortion(0, RULER_LENGTH)).kappaMax;
