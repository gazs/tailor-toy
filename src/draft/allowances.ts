/**
 * How far the pieces lap at each join, and how the lap is shared between them.
 *
 * ---------------------------------------------------------------------------
 * WHY THERE IS A LAP AT ALL
 * ---------------------------------------------------------------------------
 * A drafted edge is not the line the pieces are sewn on. Where an edge carries a
 * seam allowance, the stitching runs a quarter inch inside it, so butting the two
 * drafted edges together leaves the two *sewing* lines apart by however much
 * allowance the pair carries between them. Sliding the pieces together by that
 * much — lapping them — is what puts the seam they are actually joined along in
 * one place. `joins.ts#sewnFlat` takes the figure and does the sliding.
 *
 * ---------------------------------------------------------------------------
 * HOW FAR
 * ---------------------------------------------------------------------------
 * Both long seams carry ¼in on **both** pieces, so at either join the pieces lap
 * ½in and the stitching runs ¼in inside each drafted edge.
 *
 * **The topside inseam carries an allowance too** (the tailor). The underside's
 * inseam sits further out than the topside's — a full inch at the knee — but that
 * is the "1in. for seams" at 17/18, which is not the seam allowance: the tailor
 * reads it as **width**, all four ¼in seams drafted onto the underside because the
 * side seam in this system sits a seam off the true half.
 *
 * `toward` names a landmark in the body of the piece that stays put, so which way
 * to slide is picked by a landmark rather than a sign — the same rule as
 * everywhere else here, and for the same reason: a sign silently inverts when a
 * run is built the other way round.
 */

import { insetRing, offsetRun, type OffsetStretch } from '../geom/offset';
import { signedArea } from '../geom/path';
import type { Path, Point, Segment } from '../geom/types';
import type { JoinOverlap } from './joins';
import { SEAM_ALLOWANCE } from './measures';

/**
 * ---------------------------------------------------------------------------
 * WHICH EDGES CARRY A SEAM, BEFORE ANY PARTICULAR BOOK SAYS OTHERWISE
 * ---------------------------------------------------------------------------
 * The tailor's rule of thumb for trousers, in the order they gave it, which is
 * also the order of how safe each one is:
 *
 *   "Usually for trousers you would have a seam allowance on the long seams
 *    (inside leg, outside leg). Sometimes on the seat/crotch seam. Hem is
 *    usually net unless stated otherwise. Waist usually does have a seam."
 *
 * So it is a default plus exceptions, not a rule the geometry can work out. A
 * draft states what its own book states — Diagram 1 gives its bottom line as "leg
 * length plus a seam" — and takes these for the rest.
 *
 * Where a draft has to guess, it should say so at the point it guesses, not
 * here: this table is what is *known* about trousers in general.
 */
/**
 * A coat's **finished edges** carry nothing: they are turned or faced, not sewn to
 * another piece. The tailor: *"front edge should be net"* — the front edge below the
 * break, the lapel's edge above it and the lapel's top out to the notch; not the gorge,
 * which the collar is sewn to.
 *
 * The **hem** is decided by each draft's own length, per the tailor: *"if it says full
 * length plus seam, then there is a seam in there (and you know there isn't a seam at
 * neck)"*. A book that adds a seam to the full length has a seam at the hem, which keeps
 * its ¼in; one that takes the length bare drafts the hem net.
 */
export const FINISHED_EDGE = 0;

export const TROUSER_ALLOWANCES = {
  /** Inside leg and outside leg. The safe ones — always, on both pieces, unless a book moves it. */
  longSeam: SEAM_ALLOWANCE,
  /**
   * The rise: the topside's fly and the underside's seat seam.
   *
   * "Sometimes" in general; CPG's three diagrams do carry it, settled by the waist
   * arithmetic rather than by the drawing — Diagram 3 itemises its waist total
   * as "plus 2ins. for seams and waist dart", and 2in less 1in of dart leaves
   * four ¼in seams, exactly the number of cut ends the waist edge of a half has.
   */
  rise: SEAM_ALLOWANCE,
  /** The top edge, sewn to a waistband or a curtain. Confirmed for CPG's three diagrams. */
  waist: SEAM_ALLOWANCE,
  /**
   * Net — a hem is not a seam, and a trouser bottom carries nothing unless the book
   * says so. Where a book says so it says something different each time — a ¼in turned up on Diagram 1, a 4½in permanent turn-up on
   * Diagrams 2 and 3 — so each states its own figure rather than taking one from a
   * shared table.
   */
  hem: 0,
} as const;

/**
 * A pattern piece's outline with each stretch's allowance recorded alongside it,
 * so both the line it is **cut** on and the line it is **sewn** on can be had
 * from one description.
 *
 * Kept as stretches rather than as a finished ring because the allowance is
 * exactly the thing a finished ring has thrown away: once the outline is one
 * anonymous loop of segments, nothing can say which part of it is cloth that
 * gets turned under.
 */
export interface AllowedRing {
  /** Additional stretch starts where equal allowances cross at an acute corner. */
  readonly trueCorners?: readonly number[];
  readonly start: Point;
  /** Paired straight dart legs. A fish includes the bridge to and from the hem. */
  readonly stretches: readonly (OffsetStretch & { readonly dart?: 'fish' | 'wedge' })[];
}

/** The line the cloth is cut on: the outline as drafted. */
export function cutLine(ring: AllowedRing): Path {
  return { start: { x: ring.start.x, y: ring.start.y }, segments: ring.stretches.flatMap((s) => [...s.segments]) };
}

/** The line the cloth is sewn on: every stretch taken in by what it carries. */
export function sewingLine(ring: AllowedRing): Path {
  return insetRing(ring.start, ring.stretches);
}

/**
 * The same ring, but **stretch by stretch** — each edge taken in by what it carries, on the
 * side the ring's own winding says is inward.
 *
 * What it is for: measuring one edge on the line it is *sewn* on rather than the line it is
 * *cut* on. The tailor's rule for judging a sleeve is exactly that — *"measure the length of
 * the armhole a seam in […] and compare it with the sleevehead length, a seam in"* — and the
 * two lines are not the same length by a long way. An armhole is a hole, so a seam in makes it
 * **longer**; a sleevehead is a bulge, so a seam in makes it **shorter**. Comparing one of each
 * on the cut line flatters the fit by three quarters of an inch on this coat.
 *
 * Not a substring of `sewingLine`'s ring: the mitres there belong to the junctions between
 * stretches, and an edge measured for its own length wants its own two ends.
 */
export function sewingStretches(ring: AllowedRing): Path[] {
  const whole: Segment[] = ring.stretches.flatMap((s) => [...s.segments]);
  const side: 'left' | 'right' = signedArea({ start: ring.start, segments: whole }) > 0 ? 'left' : 'right';
  const out: Path[] = [];
  let from = ring.start;
  for (const stretch of ring.stretches) {
    out.push(offsetRun(from, stretch.segments, stretch.by, side));
    const last = stretch.segments[stretch.segments.length - 1];
    if (last !== undefined) from = last.to;
  }
  return out;
}

/** `sewingLine` for a whole draft's worth of rings, keyed the same way. */
export function sewingLinesOf(rings: Readonly<Record<string, AllowedRing>>): Readonly<Record<string, Path>> {
  return Object.fromEntries(Object.entries(rings).map(([label, ring]) => [label, sewingLine(ring)]));
}

/**
 * How far two pieces lap along a seam they are sewn by: ½in, a quarter inch of
 * allowance from each of them, with the stitching down the middle.
 *
 * One figure serves both joins: the topside inseam carries an allowance as well
 * as the underside's (tailor-confirmed, see `SEAM_ALLOWANCE`), so the inseam and
 * the side seam lap by the same amount.
 */
export function seamOverlap(toward: Point): JoinOverlap {
  return { by: 2 * SEAM_ALLOWANCE, ontoAllowance: SEAM_ALLOWANCE, toward };
}
