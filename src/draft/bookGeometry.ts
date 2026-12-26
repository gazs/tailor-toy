/**
 * The book-to-code vocabulary: small geometric primitives that translate the
 * book's own instruction verbs into code.
 *
 * Every function here is a pure `Point -> Point` (or `Point -> number`)
 * operation with no dependency on any particular draft's point ids — shared across
 * every draft, not specific to one garment.
 * See `docs/reading-tailoring-drafts.md` §2's verb glossary for the
 * instruction phrasing each one answers ("shape up N", "apply from A to B",
 * "pivoting from P, sweep A to B, N", "square out from P", …).
 */

import type { Point } from '../geom/types';
import { EPS } from '../geom/eps';
import { dist } from '../geom/vec';

export const at = (x: number, y: number): Point => ({ x, y });
export const up = (p: Point, d: number): Point => ({ x: p.x, y: p.y + d });
export const down = (p: Point, d: number): Point => ({ x: p.x, y: p.y - d });
export const right = (p: Point, d: number): Point => ({ x: p.x + d, y: p.y });
export const left = (p: Point, d: number): Point => ({ x: p.x - d, y: p.y });
export { dist };
export const halfway = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * The point on the infinite line through `a` and `b` at height `y`.
 *
 * How a construction line drawn between two points gets extended past both of
 * them — the underside back seam is set out this way, from 19 through 20.
 */
export function onLineAtY(a: Point, b: Point, y: number): Point {
  const rise = b.y - a.y;
  if (Math.abs(rise) < EPS) {
    throw new Error('onLineAtY: the line is horizontal, so it never reaches that height');
  }
  const t = (y - a.y) / rise;
  return { x: a.x + (b.x - a.x) * t, y };
}

/**
 * Unit diagonal, 45 degrees up and to the left of `from`, at distance `d`.
 *
 * The only direction this book calls "diagonally" rather than naming an axis or
 * a line — read as the literal 45 degrees its "square" (90 degrees) implies by
 * contrast, confirmed by Diagram 3's engraving drawing point 14 at a true 45°.
 * Also how the tailor reads a back-fork waypoint off an engraving: a line
 * diagonally up from the construction point 19 to where it meets the drawn seat
 * seam, on Diagrams 2 and 3 alike.
 */
export function diagonalUpLeft(from: Point, d: number): Point {
  const step = d / Math.SQRT2;
  return { x: from.x - step, y: from.y + step };
}

/** `d` from `a` in the direction of `b`. */
export function along(a: Point, b: Point, d: number): Point {
  const len = dist(a, b);
  if (len === 0) return { ...a };
  return { x: a.x + ((b.x - a.x) / len) * d, y: a.y + ((b.y - a.y) / len) * d };
}

/** Where the ray from `from` along `dir` meets the infinite line through `a` and `b`. */
export function rayMeetsLine(from: Point, dir: Point, a: Point, b: Point): Point {
  const bx = b.x - a.x;
  const by = b.y - a.y;
  const denom = dir.x * by - dir.y * bx;
  if (Math.abs(denom) < EPS) {
    throw new Error('rayMeetsLine: the ray runs parallel to the line, so they never meet');
  }
  const t = ((a.x - from.x) * by - (a.y - from.y) * bx) / denom;
  return { x: from.x + dir.x * t, y: from.y + dir.y * t };
}

/**
 * `d` from `vertex` along the **bisector** of the angle `a`–`vertex`–`b`.
 *
 * MTOC's "Halve the angle at 4 and draw a short line to 13." The two arms are
 * named by the points that lie on them rather than by an angle, so nothing here
 * has to know that this particular angle happens to be a right one — the same
 * instruction on a draft where it is not would still read correctly.
 */
export function alongBisector(vertex: Point, a: Point, b: Point, d: number): Point {
  const la = dist(vertex, a);
  const lb = dist(vertex, b);
  if (la < EPS || lb < EPS) throw new Error('alongBisector: an arm of the angle has no length');
  const bx = (a.x - vertex.x) / la + (b.x - vertex.x) / lb;
  const by = (a.y - vertex.y) / la + (b.y - vertex.y) / lb;
  const len = Math.hypot(bx, by);
  if (len < EPS) {
    throw new Error('alongBisector: the two arms are opposite, so the angle has no single bisector');
  }
  return { x: vertex.x + (bx / len) * d, y: vertex.y + (by / len) * d };
}

/**
 * Hold a tape of length `d` at `from`, swing it until it crosses the **arc**
 * centred on `pivot` through `through`, and take the crossing on the side
 * `toward` lies.
 *
 * MTOC places 27 with two instructions that have to be satisfied at once:
 * "with 19 as a pivot, sweep from 10 … to 27" fixes its distance from the pivot,
 * and the waist application fixes its distance from D. So it is a circle meeting
 * a circle, where CPG's "apply from A to B" is a circle meeting a line
 * (`onHorizontal`) — the same act of holding a tape and swinging it, against a
 * curved guide instead of a straight one.
 *
 * Throws when the two cannot reach each other, for the same reason
 * `onHorizontal` does: a silently clamped point makes a plausible wrong pattern.
 */
export function tapeMeetsArc(from: Point, d: number, pivot: Point, through: Point, toward: Point): Point {
  const r = dist(pivot, through);
  const span = dist(pivot, from);
  if (span < EPS) throw new Error('tapeMeetsArc: the tape is held at the pivot, so it meets the arc everywhere or nowhere');
  if (d + r < span || Math.abs(d - r) > span) {
    throw new Error(
      `tapeMeetsArc: a tape of ${d.toFixed(3)}in held at (${from.x.toFixed(3)}, ${from.y.toFixed(3)}) ` +
        `never reaches the arc of radius ${r.toFixed(3)}in — the measurements are inconsistent`,
    );
  }

  return circleCrossingToward(pivot, r, from, d, toward);
}

/** Projection of the common chord along the line of centres and its squared half-length.
 * Keep the reachability check and the choice of crossing with the drafting instruction. */
export function circleChord(span: number, radius: number, other: number) {
  const projection = (span * span + radius * radius - other * other) / (2 * span);
  return { projection, heightSq: radius * radius - projection * projection };
}

/** Two reachable sweeps with a landmark identifying which crossing to take. */
export function circleCrossingToward(pivot: Point, r: number, from: Point, d: number, toward: Point): Point {
  const span = dist(pivot, from);
  if (span < EPS || d + r < span || Math.abs(d - r) > span) throw new Error('The sweeps have no distinct crossing');
  // Subtract the squared radii first to retain precision for similar radii.
  const a = (r * r - d * d + span * span) / (2 * span);
  const h = Math.sqrt(Math.max(0, r * r - a * a));
  const ux = (from.x - pivot.x) / span;
  const uy = (from.y - pivot.y) / span;
  const mid = { x: pivot.x + ux * a, y: pivot.y + uy * a };

  // Which of the two, named by a landmark rather than a sign — see `normalTo`.
  const side = (toward.x - mid.x) * -uy + (toward.y - mid.y) * ux >= 0 ? 1 : -1;
  return { x: mid.x + side * h * -uy, y: mid.y + side * h * ux };
}

/**
 * The **same swing** about `pivot` that carried `from` to `to`, applied to
 * `other`.
 *
 * "With 19 as a pivot, sweep from 10 and 11 to 27 and 28" is one movement of the
 * tape carrying two points, not two independent sweeps: 27 is fixed by the waist
 * measure and 28 follows it round. Writing it this way is what makes the book's
 * next sentence come out for nothing — "make the contour of the 'spring' from 27
 * to 28 correspond with that on the topside from 10 to 11" — because a rotation
 * carries the 10→11 vector onto the 27→28 one exactly.
 */
export function sweptWith(pivot: Point, from: Point, to: Point, other: Point): Point {
  const a = Math.atan2(from.y - pivot.y, from.x - pivot.x);
  const b = Math.atan2(to.y - pivot.y, to.x - pivot.x);
  const theta = b - a;
  const dx = other.x - pivot.x;
  const dy = other.y - pivot.y;
  return {
    x: pivot.x + dx * Math.cos(theta) - dy * Math.sin(theta),
    y: pivot.y + dx * Math.sin(theta) + dy * Math.cos(theta),
  };
}

/**
 * Swing an arc centred on `pivot` through `from`, and take the point `d` along
 * it. The book's "Pivoting from 14, sweep from 9 to 16, 2½ins."
 *
 * `d` is measured **along the arc**. A tape swung round a pivot measures arc,
 * not chord; at these radii the two differ by well under a sixteenth, but arc
 * is what the instruction describes.
 *
 * `sign` picks which way round the arc to go: +1 is counter-clockwise in this
 * y-up space.
 */
export function sweep(pivot: Point, from: Point, d: number, sign: 1 | -1): Point {
  const r = dist(pivot, from);
  if (r === 0) return { ...from };
  const theta = (sign * d) / r;
  const dx = from.x - pivot.x;
  const dy = from.y - pivot.y;
  return {
    x: pivot.x + dx * Math.cos(theta) - dy * Math.sin(theta),
    y: pivot.y + dx * Math.sin(theta) + dy * Math.cos(theta),
  };
}

/**
 * The point at distance `d` from `from`, on the horizontal line `y`, taking
 * the right-hand solution. The book's "apply from 20 and 21" — a tape held at
 * 20 and swung down until it crosses the seat line.
 *
 * Throws if the circle cannot reach the line, because that means the
 * measurements are inconsistent and a silently clamped point would produce a
 * plausible-looking but wrong pattern.
 */
export function onHorizontal(from: Point, y: number, d: number): Point {
  const dy = y - from.y;
  const inside = d * d - dy * dy;
  if (inside < 0) {
    throw new Error(
      `onHorizontal: cannot reach the line y=${y.toFixed(3)} from (${from.x.toFixed(3)}, ${from.y.toFixed(3)}) ` +
        `with only ${d.toFixed(3)}in — the measurements are inconsistent`,
    );
  }
  return { x: from.x + Math.sqrt(inside), y };
}

/**
 * Hold a tape of length `d` at `from`, swing it until it crosses the **line**
 * through `a` and `b`, and take the crossing nearer `toward`.
 *
 * The general form of `onHorizontal`, which is this against a horizontal — the
 * same act of holding a tape and swinging it, but against a guide line that is
 * named by two points rather than by a height. MTOC's waistcoat needs it twice
 * and both times the guide is not horizontal: the opening is applied from 16 to
 * the **centre-front line**, and the length from 16 to the **vertical squared
 * down from 22**.
 *
 * Throws when the tape cannot reach, for the reason `onHorizontal` does: a point
 * quietly clamped onto the nearest reachable spot makes a plausible wrong
 * pattern, and nothing downstream would notice.
 */
export function tapeMeetsLine(from: Point, d: number, a: Point, b: Point, toward: Point): Point {
  const len = dist(a, b);
  if (len < EPS) throw new Error('tapeMeetsLine: the two points defining the line coincide');
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;

  // Foot of the perpendicular from `from` onto the line, and how far off it sits.
  const t = (from.x - a.x) * ux + (from.y - a.y) * uy;
  const foot = { x: a.x + ux * t, y: a.y + uy * t };
  const off = dist(from, foot);
  if (off > d + EPS) {
    throw new Error(
      `tapeMeetsLine: a tape of ${d.toFixed(3)}in held at (${from.x.toFixed(3)}, ${from.y.toFixed(3)}) ` +
        `never reaches the line — it passes ${off.toFixed(3)}in away at its closest`,
    );
  }

  const half = Math.sqrt(Math.max(0, d * d - off * off));
  const one = { x: foot.x + ux * half, y: foot.y + uy * half };
  const two = { x: foot.x - ux * half, y: foot.y - uy * half };
  return dist(one, toward) <= dist(two, toward) ? one : two;
}

/**
 * Unit normal to the line `a`->`b`, taken at `at`, pointing to whichever side
 * `landmark` lies on — or the opposite side when `away` is set.
 *
 * Naming the side by a landmark rather than by a sign is deliberate: a bare
 * left/right sign silently inverts whenever the line happens to be built in
 * the other direction, which puts a dart outside the pattern and hollows a seam
 * the wrong way.
 */
export function normalTo(a: Point, b: Point, at: Point, landmark: Point, away = false): Point {
  const len = dist(a, b);
  if (len < EPS) throw new Error('normalTo: the two points coincide, so the line has no direction');
  let nx = (b.y - a.y) / len;
  let ny = -(b.x - a.x) / len;
  const towards = (landmark.x - at.x) * nx + (landmark.y - at.y) * ny;
  if (away ? towards > 0 : towards < 0) {
    nx = -nx;
    ny = -ny;
  }
  return { x: nx, y: ny };
}

/**
 * A point far out on the side of the chord `a`→`b` **away** from `landmark` — so a bow
 * can be aimed *away* from something when there is nothing on the near side to name.
 *
 * `shapeBetween`'s `depth.toward` names its side by a landmark, never by a sign, and
 * that is right: `docs/mistakes.md` §11 is two shipped bugs that came from bare
 * left/right signs. But a waistcoat's back hem bows **downward, away from the waist**,
 * and a lapel's edge bows **outward, away from the centre line**, and neither has a
 * drafted point out there to point at. Naming the landmark the run bows away from keeps
 * the rule — the direction still comes from a point in the draft, and still survives
 * the run being built the other way round.
 *
 * Twelve units out on the chord's own normal, which is far enough that only the side
 * of it matters.
 */
export function awayFrom(a: Point, b: Point, landmark: Point): Point {
  const n = normalTo(a, b, a, landmark, true);
  const mid = halfway(a, b);
  return { x: mid.x + n.x * 12, y: mid.y + n.y * 12 };
}

/**
 * An **even bow**: stand `by` off the chord `a`→`b` at the middle, and leave `a` on the
 * direction a circular arc of that depth leaves it — so the run comes out symmetric
 * rather than leaning to one end.
 *
 * `shapeBetween` takes exactly two constraints, and a depth is one. Most seams have
 * something to say for the second — a tangent the book draws, a flat handover to a
 * straight edge. A plain round has nothing: *"a similar curve to the back curve"* is a
 * statement about how full it is and about nothing else, and left to the solver the free
 * degree of freedom lands wherever the family's zero happens to be. An arc's own end
 * direction is the honest choice, because it is the shape with no lean in it: for a
 * sagitta `h` on a chord `L` the tangent makes `2·atan(2h/L)` with the chord.
 */
export function evenBow(
  a: Point,
  b: Point,
  by: number,
  toward: Point,
): [{ kind: 'depth'; by: number; toward: Point }, { kind: 'tangent'; end: 'start'; dir: Point }] {
  const len = dist(a, b);
  if (len < EPS) throw new Error('evenBow: the two points coincide, so the chord has no direction');
  const n = normalTo(a, b, a, toward);
  const half = Math.atan((2 * by) / len);
  const chord = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
  const c = Math.cos(2 * half);
  const s = Math.sin(2 * half);
  // The chord direction turned toward the bow's own side, which `n` already names.
  const turned = { x: chord.x * c + n.x * s, y: chord.y * c + n.y * s };
  return [
    { kind: 'depth', by, toward },
    { kind: 'tangent', end: 'start', dir: turned },
  ];
}
