/**
 * **A seam lifted off a book's own engraving and deformed onto the draft.**
 *
 * The book states where the points go and then says *"shape the front edge as shown"*. This
 * is how "as shown" is read: the drawn line is followed off the plate, the drafted points it
 * has to pass through are named, and the run is scaled between them. The drawing becomes the
 * shaper.
 *
 * The tailor's ask, on the lounge jacket's front edge and then on its side seam: *"use the
 * illustration itself as a shaper; it might not be 1:1 accurate but surely you can deform it
 * proportionally to fit?"* — and then *"can you use the draft as a shaper for F-34-33?"*
 *
 * ---------------------------------------------------------------------------
 * WHEN THIS IS THE RIGHT INSTRUMENT, AND WHEN IT IS NOT
 * ---------------------------------------------------------------------------
 * There are four ways a curve gets drawn in this repo and they are not interchangeable:
 *
 * - **`shapeBetween`** (a clothoid, or a family with a curvature constraint) when the book
 *   *legislates* the run — two tangents, a depth, a point it passes through. Most seams. It
 *   is the right answer whenever the construction determines the shape, because then the
 *   shape follows the measures at every size.
 * - **`seatRuler`** when a shape is a *fixed instrument* the trade applies — the one crotch
 *   curve, placed by its ends. A curvature profile, dimensionless, so it stretches.
 * - **A tailor's shaper** (`docs/sources/shapers/`) when the tailor supplies one. Placed as
 *   a piece of shaper is, never fitted.
 * - **This**, when the book draws a line it does not describe, and the drawing is the only
 *   evidence there is.
 *
 * For a run the book *legislates*, reach for this one **last**: a traced run is frozen at
 * the size the plate was drawn for — it deforms with the anchors, so it will follow a
 * bigger figure, but nothing inside it responds to a measure. It also carries the
 * engraver's hand — the lounge jacket's front edge has six small curvature reversals in
 * it, none tighter than about an 8in radius, and they are the drawing rather than the
 * draft. Prefer a construction that can be *argued* from the book.
 *
 * But for a run the book **draws and does not describe**, this is the **first** instrument,
 * not the last. Per the tailor: engravings are no evidence for absolute distances, *"but the
 * shapes of the curves are very important and should be copied."* The drawn shape is the
 * only record of such a run: trace it and scale it between the drafted points.
 *
 * ---------------------------------------------------------------------------
 * THE DEFORMATION IS THE WHOLE IDEA
 * ---------------------------------------------------------------------------
 * **Between two anchors, x and y are scaled independently.** No rotation and no shear, so a
 * line the drawing keeps plumb stays plumb and a hem it keeps level stays level. On MTOC's
 * Diagram 15 the scales come out within a percent and a half of 1, which is the plate's own
 * error and nothing more.
 *
 * **Adding an anchor is how a point the line MUST pass through is added.** The stretches
 * either side of it are scaled separately, so the run lands on it exactly. The trace's knots
 * are resampled per stretch by the tracer, which is what makes "exactly" true rather than
 * nearly true — knots spaced evenly along the whole run straddle a middle anchor and the
 * curve then passes near it.
 *
 * That an anchor is a *drafted* point matters more than it looks. The drawing supplies the
 * shape between the points; the draft supplies the points. Anything the book computes stays
 * computed — the lounge jacket's 34 is the difference between the half chest and the half
 * seat, and it is the seat measure's only entry into that draft.
 *
 * ---------------------------------------------------------------------------
 * GETTING A TRACE
 * ---------------------------------------------------------------------------
 * `scripts/plate-follow.py` — its header is the method and the failure modes:
 *
 *     python3 scripts/plate-follow.py <plate>/landmarks.json --through 41,M --out <run>.json
 *
 * `--through` is the anchor list, in the order the run is walked. The points must be in the
 * plate's `landmarks.json` (the Plate page is how a dot is picked), and a run's shape is
 * worth checking on the plate with `--check` before it is drawn from.
 *
 * **`--knots` has to beat the run's tightest bend**, and that is the one figure worth
 * measuring before settling it: no interpolant resolves a turn it is sampled at. The lounge
 * jacket's front edge turns on 1.7in of radius at its round; walked at fifteen knots, 1.7in
 * apart, it draws that round at 2.05in, and at twenty-five at 1.77. Take the tightest radius
 * off the file's own `raw` samples and put two or three knots inside it.
 */

import { evalCubic } from '../geom/bezier';
import { EPS } from '../geom/eps';
import { dist } from '../geom/vec';
import type { Point, Segment } from '../geom/types';

/** How a point is looked up.
 *
 * A function rather than the resolved record, so that a run can be drawn **while the point
 * table is still resolving** — the lounge jacket's RD is *where this run meets the hem*, so
 * it has to be computed before RD itself exists.
 */
export type PointsAt<Id extends string> = (id: Id) => Point;

/** What `plate-follow.py` writes. `raw` is carried in the file for checking and is not read. */
export interface TraceFile {
  readonly knots: readonly (readonly number[])[];
  readonly anchors: Record<string, unknown>;
  readonly lengthIn?: number;
}

/** A traced run, and the drafted points it is registered on. */
interface PlateTrace<Id extends string> {
  /** The anchors **in the order the run is walked**; each must be in the file's `anchors`. */
  readonly anchors: readonly Id[];
  /** The knots, in the plate's own frame. */
  readonly knots: readonly Point[];
  /** Where an anchor sits on the plate. */
  onPlate(id: Id): Point;
  /** Which knot each anchor is — the tracer makes every anchor a knot. */
  readonly atKnot: readonly number[];
}

export function plateTrace<Id extends string>(file: TraceFile, anchors: readonly Id[]): PlateTrace<Id> {
  const knots = file.knots.map((k) => ({ x: k[0]!, y: k[1]! }));
  const onPlate = (id: Id): Point => {
    const a = file.anchors[id];
    if (!Array.isArray(a)) throw new Error(`plateTrace: no plate position recorded for ${id}`);
    return { x: a[0] as number, y: a[1] as number };
  };
  // Which stretch a knot is in is its POSITION IN THE RUN, not its height. A run that
  // doubles back in y — a hem that descends to M and a front edge that climbs from there
  // to 41 — has knots either side of the turn at the same height, and splitting by height
  // sends them to different stretches: the hem's own knots get scaled on the front edge's
  // mapping and the run breaks where the two meet. The tracer resamples one stretch per
  // anchor gap, so every anchor is a knot and the split is exact.
  const atKnot = anchors.map((id) => {
    const p = onPlate(id);
    let best = 0;
    for (let i = 1; i < knots.length; i++) {
      if (Math.hypot(knots[i]!.x - p.x, knots[i]!.y - p.y) < Math.hypot(knots[best]!.x - p.x, knots[best]!.y - p.y)) {
        best = i;
      }
    }
    return best;
  });
  return { anchors, knots, onPlate, atKnot };
}

/** The traced knots moved onto the draft: one stretch per anchor gap, x and y scaled apart. */
export function onDraft<Id extends string>(trace: PlateTrace<Id>, at: PointsAt<Id>): Point[] {
  return trace.knots.map((k, i) => deform(k, i, trace, at));
}

/**
 * The direction the deformed run leaves one of its ends, pointing **into** the run.
 *
 * What it is for: a stretch the book does legislate, drawn as a clothoid, has to hand over
 * to the traced part without a corner. The lounge jacket's forepart side seam is the case —
 * pinned plumb at the handoff it carried an 11° break, because the drawing is already
 * leaning 10.8° there.
 */
export function leaves<Id extends string>(trace: PlateTrace<Id>, at: PointsAt<Id>, end: 'start' | 'end'): Point {
  const k = onDraft(trace, at);
  const [a, b] = end === 'start' ? [k[0]!, k[1]!] : [k[k.length - 1]!, k[k.length - 2]!];
  return { x: b.x - a.x, y: b.y - a.y };
}

/** One traced point, moved onto the draft. */
function deform<Id extends string>(k: Point, knot: number, of: PlateTrace<Id>, at: PointsAt<Id>): Point {
  // Which pair of anchors this point falls between, by its place along the run.
  let i = 0;
  while (i < of.anchors.length - 2 && knot >= of.atKnot[i + 1]!) i++;
  const pa = of.onPlate(of.anchors[i]!);
  const pb = of.onPlate(of.anchors[i + 1]!);
  const da = at(of.anchors[i]!);
  const db = at(of.anchors[i + 1]!);
  // A stretch whose two anchors share a coordinate — one plumb, or one level — has no span
  // to scale on that axis, so it is carried across as it is. Dividing by the span instead
  // is a silent NaN and then an empty piece.
  const along = (v: number, p0: number, p1: number, d0: number, d1: number): number =>
    p1 === p0 ? d0 + (v - p0) : d0 + ((v - p0) * (d1 - d0)) / (p1 - p0);
  return {
    x: along(k.x, pa.x, pb.x, da.x, db.x),
    y: along(k.y, pa.y, pb.y, da.y, db.y),
  };
}

/**
 * A **curvature-continuous** cubic spline through the knots, as cubic Béziers.
 *
 * The knots are interpolated exactly and the parameter is chord length, so what is drawn
 * still passes through every traced point. C2 rather than Catmull-Rom, which sets each knot's
 * tangent from its neighbours and leaves the curvature free to jump at every knot: on the
 * hacking jacket's traced front edge Catmull-Rom's comb steps 0.39 1/in span to span, a saw
 * along a line the engraver drew fair, where C2 gives 0.13 — the comb's own 0.2in sampling.
 *
 * The knots do not move, so over that edge's twenty-eight inches the two differ by at most
 * 0.006in. At the peak C2 is better: Catmull-Rom overshoots a bend its knots are too coarse
 * to carry, drawing the round at that edge's foot on a 1.18in radius where the ink turns on
 * 1.69; C2 draws 1.47. Against each trace file's own `raw` samples, C2 is closer to the
 * drawing on every traced run, mean and worst alike.
 *
 * `ends` overrides the tangent the run leaves its first knot on and arrives at its last on —
 * a clamped end condition, where a free end takes the natural one (no curvature at the end
 * knot). What that is for: a run drawn through named points, with no tangent stated anywhere,
 * that still has to **carry a direction across a join** — the sleeve's under-half head is the
 * case, since the armhole it forms with the top-half's head has to be one fair curve once the
 * two are sewn. Without it the ends take whatever direction the knots happen to give.
 */
export function spline(k: readonly Point[], ends?: { start?: Point; end?: Point }): Segment[] {
  const n = k.length - 1;
  if (n < 1) return [];
  // Chord length, floored: two knots on top of each other would divide by zero and take the
  // whole run with them.
  const h = Array.from({ length: n }, (_, i) => Math.max(dist(k[i]!, k[i + 1]!), EPS));
  const mx = tangents(k, h, 'x', ends);
  const my = tangents(k, h, 'y', ends);
  return Array.from({ length: n }, (_, i) => ({
    kind: 'cubic' as const,
    c1: { x: k[i]!.x + (mx[i]! * h[i]!) / 3, y: k[i]!.y + (my[i]! * h[i]!) / 3 },
    c2: { x: k[i + 1]!.x - (mx[i + 1]! * h[i]!) / 3, y: k[i + 1]!.y - (my[i + 1]! * h[i]!) / 3 },
    to: { ...k[i + 1]! },
  }));
}

/**
 * The knot tangents on one axis, solved so the second derivative matches across every knot.
 *
 * The standard tridiagonal system for an interpolating C2 cubic, run by the Thomas
 * algorithm: one equation per interior knot, and an end condition at each end — the given
 * direction where `ends` states one, and otherwise the natural one, which is the free end
 * taking no curvature at all. A traced run's ends are where the drawing stopped, not places
 * it turns, so natural is the honest reading of them.
 */
function tangents(
  k: readonly Point[],
  h: readonly number[],
  axis: 'x' | 'y',
  ends?: { start?: Point; end?: Point },
): number[] {
  const n = h.length;
  const slope = (i: number): number => (k[i + 1]![axis] - k[i]![axis]) / h[i]!;
  // The three diagonals and the right-hand side.
  const a = new Array<number>(n + 1).fill(0);
  const b = new Array<number>(n + 1).fill(0);
  const c = new Array<number>(n + 1).fill(0);
  const d = new Array<number>(n + 1).fill(0);
  const clamp = (v: Point | undefined): number | undefined =>
    v === undefined ? undefined : v[axis] / Math.hypot(v.x, v.y);
  const first = clamp(ends?.start);
  const last = clamp(ends?.end);
  if (first === undefined) {
    b[0] = 2;
    c[0] = 1;
    d[0] = 3 * slope(0);
  } else {
    b[0] = 1;
    d[0] = first;
  }
  for (let i = 1; i < n; i++) {
    a[i] = h[i]!;
    b[i] = 2 * (h[i - 1]! + h[i]!);
    c[i] = h[i - 1]!;
    d[i] = 3 * (h[i]! * slope(i - 1) + h[i - 1]! * slope(i));
  }
  if (last === undefined) {
    a[n] = 1;
    b[n] = 2;
    d[n] = 3 * slope(n - 1);
  } else {
    b[n] = 1;
    d[n] = last;
  }
  for (let i = 1; i <= n; i++) {
    const w = a[i]! / b[i - 1]!;
    b[i] = b[i]! - w * c[i - 1]!;
    d[i] = d[i]! - w * d[i - 1]!;
  }
  const m = new Array<number>(n + 1).fill(0);
  m[n] = d[n]! / b[n]!;
  for (let i = n - 1; i >= 0; i--) m[i] = (d[i]! - c[i]! * m[i + 1]!) / b[i]!;
  return m;
}

/** A spline, walked as a polyline. For measuring, cutting and respacing a drawn run. */
export function sample(segs: readonly Segment[], from: Point): Point[] {
  const out: Point[] = [{ ...from }];
  let prev = from;
  for (const seg of segs) {
    if (seg.kind === 'line') {
      out.push({ ...seg.to });
      prev = seg.to;
      continue;
    }
    for (let i = 1; i <= 40; i++) out.push(evalCubic({ p0: prev, c1: seg.c1, c2: seg.c2, p3: seg.to }, i / 40));
    prev = seg.to;
  }
  return out;
}

/**
 * `n` points evenly along a polyline's own length.
 *
 * Wanted after a run is cut: cutting the knots instead leaves whatever stub the cut falls in
 * — an inch and three quarters of spacing followed by nine hundredths, on the front edge —
 * and a spline through that comes back with a 0.03in radius at the end.
 */
export function resample(pts: readonly Point[], n: number): Point[] {
  const at: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    at.push(at[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y));
  }
  const total = at[at.length - 1]!;
  const out: Point[] = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const want = (total * i) / (n - 1);
    while (j < at.length - 2 && at[j + 1]! < want) j++;
    const span = at[j + 1]! - at[j]!;
    const t = span === 0 ? 0 : (want - at[j]!) / span;
    out.push({ x: pts[j]!.x + (pts[j + 1]!.x - pts[j]!.x) * t, y: pts[j]!.y + (pts[j + 1]!.y - pts[j]!.y) * t });
  }
  return out;
}

/**
 * Cut a drawn run where it settles onto a line the book states, and lay that end **on** the
 * line.
 *
 * A plate is true along a line and drifts across it, and no proportional deformation takes
 * that out — it is an error the anchors cannot see. Where the book states the line, the book
 * wins and the drawing is only being asked for the shape approaching it.
 *
 * So: find where the run is furthest across the line — the bottom of the sag, which is where
 * it is running parallel and is the natural end of the turn — cut there, and slide the run
 * back perpendicular by an amount that is nothing at the far end and exactly the sag at the
 * cut. On the lounge jacket's front edge that is a shear of 0.18in over nineteen inches: it
 * moves the round's own shape by less than the width of the drawn line, and it turns a 45°
 * corner at the hem into a 1.8° one.
 */
export function ontoLine(dense: readonly Point[], a: Point, b: Point): Point[] {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  // Signed distance from the line, positive on the side the run starts.
  const side = (q: Point): number => ux * (q.y - a.y) - uy * (q.x - a.x);
  const up = side(dense[0]!) >= 0 ? 1 : -1;

  let cut = dense.length - 1;
  let worst = up * side(dense[cut]!);
  for (let i = 1; i < dense.length; i++) {
    const d = up * side(dense[i]!);
    if (d < worst) {
      worst = d;
      cut = i;
    }
  }

  const kept = dense.slice(0, cut + 1);
  const lengths: number[] = [0];
  for (let i = 1; i < kept.length; i++) {
    lengths.push(lengths[i - 1]! + Math.hypot(kept[i]!.x - kept[i - 1]!.x, kept[i]!.y - kept[i - 1]!.y));
  }
  const total = lengths[lengths.length - 1]!;
  const lift = -worst * up;
  return kept.map((q, i) => {
    const f = total === 0 ? 0 : lengths[i]! / total;
    return { x: q.x - uy * lift * f, y: q.y + ux * lift * f };
  });
}
