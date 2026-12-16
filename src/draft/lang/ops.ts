/**
 * The operations a point's construction may name, and the words it names them with.
 *
 * **The words come from `docs/reading-tailoring-drafts.md`'s verb glossary, not from
 * invention.** That glossary opens by saying each of its phrases was read wrong at least
 * once as axis-aligned, which is the exact failure a language like this could bake in
 * permanently: a line that reads like tailoring and means something else is worse than
 * one that reads like code, because nobody checks it.
 *
 * Two consequences visible below.
 *
 * *"Square"* is reserved for a perpendicular, which is what the glossary's "square out
 * from P" means. It is deliberately **not** used for taking one point's x and another's
 * y — that operation really is axis-aligned, and giving it the book's word for the thing
 * that isn't would encode the misreading. It is called `plumb from … , level from …`,
 * which says what it does.
 *
 * *"Sweep"* keeps the glossary's meaning — an arc about a pivot, the distance measured
 * **along the arc** — and its direction is spelled `clockwise` / `anticlockwise` rather
 * than `1` / `-1`. `bookGeometry.sweep` rotates by `[cos −sin; sin cos]`, which in this
 * y-up space is anticlockwise for a positive sign, so `anticlockwise` is `1`. Writing
 * the sign as a word is the point: a sign is the thing the books never state and this
 * repo keeps having to recover.
 *
 * The registry is **closed**. An unknown operation is a parse error, not a runtime
 * surprise, and that is what makes a generated variation safe: it can only reach
 * operations that already exist and have already been read against a book.
 */

import {
  along,
  alongBisector,
  at,
  diagonalUpLeft,
  dist,
  down,
  halfway,
  sweptWith,
  tapeMeetsArc,
  tapeMeetsLine,
  left,
  normalTo,
  onHorizontal,
  onLineAtY,
  rayMeetsLine,
  right,
  sweep,
  up,
} from '../bookGeometry';
import type { Point } from '../../geom/types';

/** What an operation's argument is. */
export type OpKind = 'point' | 'number' | 'direction';

export interface OpDef {
  /** How many arguments. */
  readonly arity: number;
  /**
   * What each argument is, where it matters. The language decides whether `19` is point
   * 19 or the length 19 by the slot it sits in, and the verbs carry that in their
   * grammar — but a helper written as `name(...)` has no grammar to carry it, so it says
   * so here. Without this, `outOffSeatAngle(19, ½)` reads 19 as a length and the point
   * lands nowhere.
   */
  readonly argKinds?: readonly OpKind[];
  readonly fn: (...args: never[]) => unknown;
}

/** The operations a construction can name. Nothing else can be called. */
export const BOOK_OPS: Readonly<Record<string, OpDef>> = {
  /** `origin` */
  origin: { arity: 0, fn: () => at(0, 0) },

  /** `8 down from 0` and its three siblings. */
  up: { arity: 2, fn: (p: Point, d: number) => up(p, d) },
  down: { arity: 2, fn: (p: Point, d: number) => down(p, d) },
  left: { arity: 2, fn: (p: Point, d: number) => left(p, d) },
  right: { arity: 2, fn: (p: Point, d: number) => right(p, d) },

  /** `at x = …, y = …` — the general constructor, for coordinates that are computed. */
  at: { arity: 2, fn: (x: number, y: number) => at(x, y) },

  /**
   * `plumb from 9, level from 7` — the point where the plumb line through one crosses
   * the level line through the other. Named for the two lines rather than "square"; see
   * the header.
   */
  plumbLevel: { arity: 2, fn: (a: Point, b: Point) => at(a.x, b.y) },

  /** `halfway 4 to 5` */
  halfway: { arity: 2, fn: (a: Point, b: Point) => halfway(a, b) },

  /**
   * `1½ diagonally up-left from O` — 45°, and the distance is along the diagonal rather
   * than along either axis. Spelled out because a diagonal written as two axis steps is
   * the misreading, not the reading.
   */
  diagonal: { arity: 2, fn: (p: Point, d: number) => diagonalUpLeft(p, d) },

  /** `22-25` — the length of a named line, in numeric position. */
  span: { arity: 2, fn: (a: Point, b: Point) => dist(a, b) },

  /**
   * `3½ from 25 toward 22` — the glossary's "shape up N": N measured **along a named
   * construction line**, never vertically.
   */
  along: { arity: 3, fn: (a: Point, b: Point, d: number) => along(a, b, d) },

  /** `on 19-20, 2½ above 1` / `on 19-20, level with 1` */
  onLine: {
    arity: 3,
    fn: (a: Point, b: Point, y: number) => onLineAtY(a, b, y),
  },

  /**
   * `apply 12 from 20, level with 3` — the glossary's "apply from A to B": hold the tape
   * at A and swing it until it meets a named line. A circle-line intersection, not a
   * horizontal offset.
   */
  apply: {
    arity: 3,
    fn: (from: Point, y: number, d: number) => onHorizontal(from, y, d),
  },

  /** `sweep 9 about 14 by 2½, anticlockwise` — the distance is along the arc. */
  sweep: {
    arity: 4,
    fn: (from: Point, pivot: Point, d: number, sign: 1 | -1) => sweep(pivot, from, d, sign),
  },

  /**
   * `1½ square off 22-25 from 26, away from 6` — the glossary's "square out from P",
   * with the side named by a landmark rather than by a sign. Folds the perpendicular and
   * the step along it into one verb because that is how the drafts use it: a bare
   * direction is never the answer, only a point offset along one.
   */
  squareOff: {
    arity: 5,
    fn: (a: Point, b: Point, from: Point, landmark: Point, d: number) => {
      const n = normalTo(a, b, from, landmark);
      return { x: from.x + n.x * d, y: from.y + n.y * d };
    },
  },
  squareOffAway: {
    arity: 5,
    fn: (a: Point, b: Point, from: Point, landmark: Point, d: number) => {
      const n = normalTo(a, b, from, landmark, true);
      return { x: from.x + n.x * d, y: from.y + n.y * d };
    },
  },

  /**
   * `bisect 6-4-5 by 4-5 / 2 + ¼` — the middle name is the vertex, and the angle bisected
   * is the one *at* it. Named that way round because of the note under "Right angles" in
   * the reading guide: "at right angles to A and B" is about the angle at the vertex, not
   * about being perpendicular to the line AB, and the same trap is here.
   */
  bisect: {
    arity: 4,
    fn: (a: Point, vertex: Point, b: Point, d: number) => alongBisector(vertex, a, b, d),
  },

  /**
   * `apply 12 from 16, reaching 22-below, nearer below` — the glossary's "apply from A to
   * B" again, but landing on a named line rather than a level one. Two roots, so the side
   * is named by a landmark.
   */
  reachingLine: {
    arity: 5,
    fn: (from: Point, d: number, a: Point, b: Point, toward: Point) =>
      tapeMeetsLine(from, d, a, b, toward),
  },

  /** `apply 12 from D, reaching the arc 19-10, nearer 8` — the tape meets a swept arc. */
  reachingArc: {
    arity: 5,
    fn: (from: Point, d: number, pivot: Point, through: Point, toward: Point) =>
      tapeMeetsArc(from, d, pivot, through, toward),
  },

  /**
   * `swing 11 as 10 goes to 27, about 19` — take the rotation that carries one point onto
   * another and apply it to a third. The book's device for keeping two seams the same
   * length when a part is swung.
   */
  swing: {
    arity: 4,
    fn: (other: Point, from: Point, to: Point, pivot: Point) => sweptWith(pivot, from, to, other),
  },

  /** `from 28 along dartDirection(), meeting 23-24` */
  meeting: {
    arity: 4,
    fn: (from: Point, dir: Point, a: Point, b: Point) => rayMeetsLine(from, dir, a, b),
  },

  /**
   * `normalTo(midChest, midWaist, frontPitchTop, midChest)` — the perpendicular to a line
   * at a point, on the side a landmark names. `square off` is this followed by a step
   * along it, and is what a construction should say when it steps; this bare form is for
   * the few places that hand the direction to something else.
   */
  normalTo: {
    arity: 4,
    argKinds: ['point', 'point', 'point', 'point'],
    fn: (a: Point, b: Point, at: Point, landmark: Point) => normalTo(a, b, at, landmark),
  },

  /**
   * `heading(cfWaist, cfHip)` — the way one point lies from another. Deliberately not a
   * unit vector: it is handed to constructions that only use the direction, and
   * normalising it would change the arithmetic for no gain.
   */
  heading: {
    arity: 2,
    argKinds: ['point', 'point'],
    fn: (a: Point, b: Point) => ({ x: b.x - a.x, y: b.y - a.y }),
  },

  /**
   * `atAngle(20)` — the direction at a stated bearing in degrees. The four places in four
   * books that turn degrees into a direction all wrote the conversion out; naming it here
   * is what keeps `Math` out of the language entirely.
   */
  atAngle: {
    arity: 1,
    fn: (deg: number) => {
      const rad = (deg * Math.PI) / 180;
      return { x: Math.cos(rad), y: Math.sin(rad) };
    },
  },

  /** `28 offset by dartDirection() × 4½` — step a point along a direction. */
  offsetBy: {
    arity: 3,
    fn: (p: Point, dir: Point, d: number) => ({ x: p.x + dir.x * d, y: p.y + dir.y * d }),
  },
};

/** The words that are themselves rather than references. */
export const WORDS = new Set(['clockwise', 'anticlockwise']);

export function signOf(word: string): 1 | -1 {
  if (word === 'anticlockwise') return 1;
  if (word === 'clockwise') return -1;
  throw new Error(`sweep: expected clockwise or anticlockwise, got ${word}`);
}
