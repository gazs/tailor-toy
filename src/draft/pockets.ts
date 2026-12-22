/**
 * How a pocket is **drawn** once a draft has placed its mouth.
 *
 * A draft says where the mouth is and how long — that is the book's business, and it
 * lives in the draft's own file. What the pocket then looks like on the piece is the
 * trade's, and it is the same in every book: a flap hangs off the mouth, a jetted
 * pocket is two jets either side of it, and a flap's two bottom corners are shaped.
 * So the shape machinery is here and the figures are passed in, in the draft's own
 * units — inches for the English drafts, centimetres for Müller's.
 *
 * ---------------------------------------------------------------------------
 * THE HOUSE RULES, AND WHOSE THEY ARE
 * ---------------------------------------------------------------------------
 * The tailor, on what a hip pocket is, in general and not for one draft:
 *
 * > *"the standard hip pocket width is going to be 6 1/2\" and is always going to be
 * > parallel to the bottom hem … the pocket always starts at least 1/2 in front of the
 * > chest dart … if it's a flap, the front edge of the pocket is going to be rounded for
 * > a single breasted and more square for a DB (to rhyme with the front edge shape). the
 * > back of the flap is going to kick out by about 1/4\". … for a welt, they are normally
 * > 1/4 thick each. … for a slanted pocket (on the hacking), the flap sides are more of a
 * > parallelogram (but the back side still flared out the same way)."*
 *
 * Three of those are a draft's own business and are applied where the mouth is placed:
 * the length, the direction and the clearance in front of the chest dart. The rest are
 * shape and are here — `frontRound`, the radius the front bottom corner is turned on;
 * `backKick`, how much wider the flap is at the bottom than at the mouth at its back
 * end; and `sides`, which hangs a slanted pocket's flap plumb instead of square to the
 * mouth, making it a parallelogram. A double-breasted front takes a smaller
 * `frontRound`, not a different construction, which is why none of them is a flag.
 *
 * Every figure passed in is the calling draft's, read off its own plate or stated by
 * its own book; nothing is defaulted here. The quarter-inch kick is the one figure that
 * crosses a book: Müller's fig. 1 draws its flap flat and rounds the outer corner
 * instead, and the tailor rules the kick trade shaping applied to every flap, so the
 * German jackets take it too.
 */

import { along } from './bookGeometry';
import type { Point } from '../geom/types';

/** Finished vertical height in inches, shared by jacket and waistcoat breast welts. */
export const BREAST_WELT_HEIGHT = 1;

/** A mouth as its two ends. `front` is the end toward the centre front. */
export interface PocketMouth {
  readonly back: Point;
  readonly front: Point;
}

export interface FlapFigures {
  /** How deep the flap hangs, measured the way `sides` says it hangs. */
  readonly depth: number;
  /** How much further back the flap's bottom back corner stands than its mouth end. */
  readonly backKick: number;
  /** The radius the front bottom corner is turned on. */
  readonly frontRound: number;
  /** The same at the back corner. Square (0) unless a book draws otherwise. */
  readonly backRound?: number;
  /**
   * Which way the flap's two ends hang, and so which way its depth is measured.
   *
   * `'square'`, the default, hangs them square to the mouth. `'plumb'` hangs them
   * straight down the page and makes the flap a **parallelogram** — the tailor's rule
   * for a slanted pocket: *"for a slanted pocket (on the hacking), the flap sides are
   * more of a parallelogram (but the back side still flared out the same way)."* The
   * bottom edge stays parallel to the mouth either way, and the kick is unchanged.
   */
  readonly sides?: 'square' | 'plumb';
}

/** How many segments a rounded corner is drawn with. Enough that it reads as a curve. */
const ROUND_STEPS = 6;

/**
 * The flap, as the segments a `markings` (or `folds`) list wants: its mouth, its two
 * ends and its bottom, with the corners turned.
 *
 * The mouth is the flap's own top edge, so it is drawn once and not twice.
 */
export function flapRun(
  mouth: PocketMouth,
  figures: FlapFigures,
): readonly (readonly [Point, Point])[] {
  const n = figures.sides === 'plumb' ? PLUMB : downFrom(mouth);
  const u = alongMouth(mouth);
  const frontBottom = offset(mouth.front, n, figures.depth);
  const backBottom = offset(offset(mouth.back, n, figures.depth), u, -figures.backKick);
  const ring: Point[] = [
    mouth.back,
    mouth.front,
    ...corner(frontBottom, mouth.front, backBottom, figures.frontRound),
    ...corner(backBottom, frontBottom, mouth.back, figures.backRound ?? 0),
  ];
  return closedRing(ring);
}

/**
 * A **patch** pocket: the pocket itself, laid on the forepart and hanging from its own
 * mouth.
 *
 * The same ring a flap makes and a different thing entirely — a flap covers a mouth cut
 * in the forepart, a patch *is* the pocket and the mouth is its own top edge. Three of the
 * tailor's rules for it, and each is why this is named rather than left to callers:
 *
 * - **both bottom corners are turned.** A flap's front corner is rounded to rhyme with the
 *   front edge and its back one is square; a patch has no seam to rhyme with, so its two
 *   are shaped alike.
 * - **its front edge hangs plumb**, not square to the mouth — *"the front line of the patch
 *   pocket should be horizontal"*, the tailor, on a mouth that is itself parallel to a
 *   falling hem. So the patch is a **parallelogram**, which is the same `'plumb'` the
 *   tailor gave for a slanted flap on the hacking jacket.
 * - **its back edge kicks out**, an inch on the blazer against a flap's quarter.
 *
 * Top and bottom stay parallel to the mouth, and so to the hem, whichever way the sides
 * hang.
 *
 * MTOC's blazer wants one — p. 110, *"The present model has patch pockets, without
 * flaps"* — and every figure is that draft's, in its own inches.
 */
export function patchRun(
  mouth: PocketMouth,
  figures: { readonly depth: number; readonly backKick: number; readonly cornerRound: number },
): readonly (readonly [Point, Point])[] {
  return flapRun(mouth, {
    depth: figures.depth,
    backKick: figures.backKick,
    frontRound: figures.cornerRound,
    backRound: figures.cornerRound,
    sides: 'plumb',
  });
}

/**
 * A jetted pocket: the mouth, and the two jets as one rectangle round it. `depth` is
 * both jets together, so each is half of it — which is how a plate draws them and how
 * the tailor states them.
 *
 * Square ends, always: a jet is a strip of cloth folded round the mouth and there is
 * nothing to shape.
 */
export function jettedRun(
  mouth: PocketMouth,
  depth: number,
): readonly (readonly [Point, Point])[] {
  const n = downFrom(mouth);
  const half = depth / 2;
  const ring = [
    offset(mouth.back, n, -half),
    offset(mouth.front, n, -half),
    offset(mouth.front, n, half),
    offset(mouth.back, n, half),
  ];
  return [...closedRing(ring), [mouth.back, mouth.front] as const];
}

/** Straight down the page: what a `'plumb'`-sided flap hangs on. Drafting space is y-up. */
const PLUMB: Point = { x: 0, y: -1 };

/** The unit vector along the mouth, back to front. */
function alongMouth(mouth: PocketMouth): Point {
  const dx = mouth.front.x - mouth.back.x;
  const dy = mouth.front.y - mouth.back.y;
  const len = Math.hypot(dx, dy);
  return { x: dx / len, y: dy / len };
}

/** The unit normal to the mouth that points **down** the piece — drafting space is y-up. */
function downFrom(mouth: PocketMouth): Point {
  const u = alongMouth(mouth);
  const n = { x: u.y, y: -u.x };
  return n.y <= 0 ? n : { x: -n.x, y: -n.y };
}

const offset = (p: Point, dir: Point, d: number): Point => ({ x: p.x + dir.x * d, y: p.y + dir.y * d });

/**
 * One corner of the ring, turned on `radius`: the points from where the incoming edge
 * leaves the straight to where the outgoing one picks it up.
 *
 * A quadratic through the corner rather than a true arc. The difference at a flap's
 * corner is under a hundredth of an inch, and this is a drawn mark on a piece, not an
 * edge anything is sewn to.
 */
function corner(at: Point, from: Point, to: Point, radius: number): Point[] {
  const room = Math.min(len(at, from), len(at, to)) / 2;
  const r = Math.min(radius, room);
  if (r <= 0) return [at];
  const a = along(at, from, r);
  const b = along(at, to, r);
  const out: Point[] = [];
  for (let i = 0; i <= ROUND_STEPS; i++) {
    const t = i / ROUND_STEPS;
    const s = 1 - t;
    out.push({
      x: s * s * a.x + 2 * s * t * at.x + t * t * b.x,
      y: s * s * a.y + 2 * s * t * at.y + t * t * b.y,
    });
  }
  return out;
}

const len = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);

/** A ring of points as the consecutive pairs a markings list is given in, closed. */
function closedRing(ring: readonly Point[]): readonly (readonly [Point, Point])[] {
  const out: (readonly [Point, Point])[] = [];
  for (let i = 0; i < ring.length; i++) out.push([ring[i]!, ring[(i + 1) % ring.length]!] as const);
  return out;
}
