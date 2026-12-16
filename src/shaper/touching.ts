/**
 * **Which drafted points the shaper is lying on, and the stretch of shaper that spans them.**
 *
 * The other way of choosing a portion. `main.ts`'s original gesture walks the far cut along
 * the shaper with two keys until it happens to land near a drafted point, which is blind: the
 * hand is nudging an arc position and watching a dot drift. Here the shaper is swung and sized
 * until its outline passes through the points the tailor means, and the portion follows from
 * that — *"placed to the fixed points, eg 11, 24, and moved around and rotated until the
 * shape we are looking for can be drawn."*
 *
 * Nothing here places anything. It answers two questions about a shaper already laid — which
 * points it touches, and which stretch of it spans them — and the two points that come out
 * go to `curveStick.ts#placeOnStick` exactly as the pen-and-cut gesture's do. So the page's
 * own rule survives: what is on the screen is the output of the call that gets written down.
 *
 * Split out of the page because the span is the one piece of arithmetic here that can be
 * wrong quietly — a closed shaper wraps, and an interval that goes the long way round the loop
 * reaches the shaper's other working edge and draws a shape nobody chose.
 */

import type { Point } from '../geom/types';

/** A drafted point the laid shaper passes through, and where along the shaper it does so. */
export interface Hit {
  readonly id: string;
  readonly at: Point;
  /** Arc position on the shaper, in the shaper's own units — what a portion is written in. */
  readonly arc: number;
}

/** One sample of the shaper as it is laid on the paper: its arc position and where it fell. */
export interface Sample {
  readonly arc: number;
  readonly at: Point;
}

/**
 * The shaper as it is laid: its own samples carried onto the paper.
 *
 * `carry` is the hand's own similarity — the same one the page draws the faint whole shaper
 * with — so these are draft-space points and a distance between one and a drafted point is
 * in the draft's own units.
 *
 * The shaper-space samples come in rather than being taken here because they do not change
 * while the shaper is being moved about: one walk of the outline per shaper, and a swing or a
 * size is this map alone.
 */
export function laidSamples(samples: readonly Sample[], carry: (p: Point) => Point): Sample[] {
  return samples.map((s) => ({ arc: s.arc, at: carry(s.at) }));
}

/**
 * The drafted points within `near` of the laid shaper, in shaper order.
 *
 * The same test the pen end has always used — Euclidean, in the draft's own units, so it
 * does not change with the zoom — asked of the whole outline rather than of one end of it.
 * A point near two stretches of the shaper at once (which a shaper doubling back on itself
 * makes possible) is taken at the nearer.
 */
export function touchingPoints(
  samples: readonly Sample[],
  points: readonly { readonly id: string; readonly at: Point }[],
  near: number,
): Hit[] {
  const hits: Hit[] = [];
  for (const p of points) {
    const on = nearestSample(samples, p.at);
    if (on !== null && on.off < near) hits.push({ id: p.id, at: p.at, arc: on.arc });
  }
  return hits.sort((a, b) => a.arc - b.arc);
}

/**
 * Where the laid shaper runs nearest a place on the paper, however far off that is.
 *
 * This is what lets a point be chosen BEFORE the shaper is anywhere near it: a pinned point has
 * to have an arc position and a distance from the moment it is named. The distance is what the
 * hand places by — it falls as the shaper comes onto the point — and the arc is the end of the
 * portion.
 *
 * **Between the samples, not at one of them.** The outline is walked at a fixed step, and an arc
 * rounded to the nearest of those steps can only move a step at a time — which the portion's ends
 * then inherit, so the size the run is drawn at climbs a staircase instead of gliding as the hand
 * moves. The foot of the perpendicular onto the segment between the two samples costs one dot
 * product and takes the step out of it.
 */
export function nearestSample(samples: readonly Sample[], at: Point): { arc: number; at: Point; off: number } | null {
  const first = samples[0];
  if (first === undefined) return null;
  let best = { arc: first.arc, at: first.at, off: Math.hypot(first.at.x - at.x, first.at.y - at.y) };
  // Consecutive pairs only. On a closed shaper the walk comes back to its start, and the pair
  // that would join the last sample to the first spans the whole outline in arc, not one step —
  // so the join itself is answered by its two end samples rather than interpolated across.
  for (let i = 0; i + 1 < samples.length; i++) {
    const a = samples[i]!;
    const b = samples[i + 1]!;
    const dx = b.at.x - a.at.x;
    const dy = b.at.y - a.at.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, ((at.x - a.at.x) * dx + (at.y - a.at.y) * dy) / len2));
    const foot = { x: a.at.x + t * dx, y: a.at.y + t * dy };
    const off = Math.hypot(foot.x - at.x, foot.y - at.y);
    if (off < best.off) best = { arc: a.arc + t * (b.arc - a.arc), at: foot, off };
  }
  return best;
}

/**
 * The shortest stretch of shaper that passes through every PINNED point, as an arc interval.
 *
 * Pinned points are named, so the hand's own grip has no business deciding which way round a
 * closed outline the run goes: holding the shaper at the far side of the loop from the pins
 * would otherwise turn a five-inch stretch into a fifty-inch one drawn between the same two
 * points — the same shape, and a balloon on the screen at three times the size.
 *
 * So: sort the pins along the shaper, take the largest gap between neighbours (round the loop,
 * where it closes), and the run is everything else. That is the one window containing every pin,
 * and the shortest of the ways round on two of them. An open shaper cannot wrap, so it is simply
 * first to last.
 *
 * Null where there is nothing to place: fewer than two pins, or two so close along the shaper
 * that the portion has no length to speak of.
 */
export function spanAcross(
  pins: readonly Hit[],
  length: number,
  closed: boolean,
  minPortion: number,
): { from: Hit; to: Hit; fromArc: number; toArc: number } | null {
  const inOrder = [...pins].sort((a, b) => a.arc - b.arc);
  const first = inOrder[0];
  const last = inOrder[inOrder.length - 1];
  if (first === undefined || last === undefined || inOrder.length < 2) return null;
  if (!closed) {
    return last.arc - first.arc < minPortion
      ? null
      : { from: first, to: last, fromArc: first.arc, toArc: last.arc };
  }
  // The gap after each pin, the one from the last back round to the first included. The widest is
  // the part of the loop the run does not use.
  let widest = length - (last.arc - first.arc);
  let start = first;
  let end = last;
  for (let i = 0; i + 1 < inOrder.length; i++) {
    const gap = inOrder[i + 1]!.arc - inOrder[i]!.arc;
    if (gap > widest) {
      widest = gap;
      start = inOrder[i + 1]!;
      end = inOrder[i]!;
    }
  }
  const span = length - widest;
  if (span < minPortion) return null;
  // As one running interval, which is how `placeOnStick` is asked to walk across the shaper's
  // own start rather than the long way back round to it.
  return { from: start, to: end, fromArc: start.arc, toArc: start.arc + span };
}

/**
 * The stretch of shaper that spans every touched point, as an arc interval.
 *
 * Measured as offsets from `hold` — the arc under the cursor, which is where the hand is
 * holding the shaper — with a closed shaper's offsets wrapped into (-L/2, L/2]. That is what
 * makes the interval unambiguous on a loop: the outermost pair either side of the hand is
 * one contiguous stretch, where the plain lowest and highest arc positions would go the long
 * way round whenever the touched points straddle the shaper's own start.
 *
 * **`reach` is how far the hand may run each way before the shaper stops being a working
 * edge.** A closed stick is one outline with a long side, a tight end, the other long side
 * and the other tight end, and a point touching the FAR side is as much a touch as one on the
 * near side — so without this the outermost pair spans most of the loop and the portion is
 * drawn round through both end caps. A hit past the reach is still a hit, still named: it
 * simply cannot stretch the portion. `Infinity` either way is a shaper with no caps, where
 * there is nothing to be past.
 *
 * Null where there is nothing to place: fewer than two points touched within the reach, or
 * two so close along the shaper that the portion has no length to speak of.
 */
/** Where an arc sits relative to the hand, signed, and inside half a loop on a closed shaper. */
function offsetFrom(arc: number, hold: number, length: number, closed: boolean): number {
  const d = arc - hold;
  if (!closed) return d;
  const w = ((d % length) + length) % length;
  return w > length / 2 ? w - length : w;
}

/**
 * How far the hand may run each way along the shaper before it stops being a working edge.
 *
 * The edge in use is the stretch the hand is holding, bounded by whichever cap it meets first
 * in each direction — a cap being a tight end, where the outline turns round rather than
 * draws, and each shaper's README names its own. This is what stops a point touching the shaper's
 * FAR side from stretching the portion round through both ends.
 *
 * Both zero where the hand is on a cap itself, which is not a stretch to draw with at all;
 * both infinite where the shaper names no caps, where there is nothing to be past.
 */
export function reachOf(
  hold: number,
  length: number,
  caps: readonly (readonly [number, number])[],
): { back: number; forward: number } {
  const round = (d: number): number => ((d % length) + length) % length;
  let forward = Infinity;
  let back = Infinity;
  for (const [c0, c1] of caps) {
    if (round(hold - c0) < round(c1 - c0)) return { back: 0, forward: 0 };
    forward = Math.min(forward, round(c0 - hold));
    back = Math.min(back, round(hold - c1));
  }
  return { back, forward };
}

/** Whether an arc is on the stretch of working edge the hand is holding. */
export function withinReach(
  arc: number,
  hold: number,
  length: number,
  closed: boolean,
  reach: { back: number; forward: number },
): boolean {
  const o = offsetFrom(arc, hold, length, closed);
  return o >= -reach.back && o <= reach.forward;
}

export function spanOf(
  hits: readonly Hit[],
  hold: number,
  length: number,
  closed: boolean,
  minPortion: number,
  reach: { back: number; forward: number } = { back: Infinity, forward: Infinity },
): { from: Hit; to: Hit; fromArc: number; toArc: number } | null {
  const offset = (arc: number): number => offsetFrom(arc, hold, length, closed);
  const within = hits.filter((h) => withinReach(h.arc, hold, length, closed, reach));
  const first = within[0];
  if (first === undefined || within.length < 2) return null;
  let from = first;
  let to = first;
  let lo = offset(first.arc);
  let hi = lo;
  for (const h of within) {
    const o = offset(h.arc);
    if (o < lo) [lo, from] = [o, h];
    if (o > hi) [hi, to] = [o, h];
  }
  if (hi - lo < minPortion) return null;
  // The arcs are handed on as ONE RUNNING INTERVAL rather than as the two hits' own positions.
  // `placeOnStick` walks a closed shaper forward from the smaller arc to the larger, so a stretch
  // straddling the shaper's own start read off the two positions alone comes back as the whole
  // REST of the loop — the drawn portion going round the far side, past both end caps, with a
  // corner in it. Written as `fromArc → fromArc + (hi - lo)` the second may run past the
  // shaper's length, which is exactly how that walk is asked to cross the start.
  const start = hold + lo;
  return {
    from,
    to,
    fromArc: closed ? ((start % length) + length) % length : start,
    toArc: (closed ? ((start % length) + length) % length : start) + (hi - lo),
  };
}
