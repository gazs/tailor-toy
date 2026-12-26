/**
 * What is true of **every** garment's pieces — trouser, waistcoat, or whatever
 * comes next.
 *
 * Kept apart from `trouserPieces.ts` because a shared file that has only ever seen
 * one garment has not been generalised, it has been *fitted* (`docs/mistakes.md`
 * §19 is the worked case). The tell is a second garment importing from a file
 * named for the first. Nothing in here knows a knee from a shoulder:
 *
 *  - **the drafting-space boundary** — drafts work y-up, the way the books draw;
 *    the editor is y-down. `FLIP` is the one transform, applied once, at the
 *    boundary, by the helpers here (and by `annotations.ts#toWorld`, which is the
 *    same flip for the marks).
 *  - **mirror joins** — a piece sewn to its own reflection at a centre line, which
 *    every symmetric garment has somewhere: the fly and seat seams on a trouser,
 *    the centre back on a waistcoat.
 *  - **a dart's mouth** — spread square to its own axis, whatever the garment.
 *
 * The rule for what goes where is unchanged and is stated in `trouserPieces.ts`:
 * if correcting a misreading of one book page would change it, it belongs in that
 * draft's file; if getting it wrong would spoil every draft, it belongs in the
 * shared half. This file is the "every draft of every garment" end of that.
 */

import { apply, applyToPath, applyToVector, fromScale } from '../geom/mat';
import { reverse, reverseRun, signedArea } from '../geom/path';
import type { Path, Point, Segment } from '../geom/types';
import { add, copy, dist, sub } from '../geom/vec';
import { runLength, runPointAtLength, trimRun } from '../geom/arclen';
import { normalTo } from './bookGeometry';
import type { Annotation, Piece } from '../model/types';
import type { AllowedRing } from './allowances';
import type { DraftPoints } from './engine';
import { breakAcross, joinSideAtTangent, sewnAlong, type DraftJoin, type JoinDef, type JoinSide } from './joins';
import type { SeamRun } from './seams';

// ---------------------------------------------------------------------------
// WHAT A DRAFT HANDS BACK
// ---------------------------------------------------------------------------

/**
 * The shaped runs, by name, so they can be inspected without being unpicked from
 * a finished outline.
 *
 * `npm run draft:table` reports each one's length, bow and curvature, which is how
 * a seam is judged before anything is cut.
 */
export type DraftedSeams<Id extends string> = Readonly<Record<string, SeamRun<Id>>>;

export interface DraftedPieces<Id extends string> {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: DraftPoints<Id>;
  readonly seams: DraftedSeams<Id>;
  /**
   * Each piece's outline **with its allowances recorded**, by label, in the same
   * local space as the piece — so what each edge carries can be inspected and
   * checked against the book without unpicking it from a finished ring, exactly as
   * `seams` exists for the shaped runs.
   *
   * Every piece is here. A ring of zeroes says the piece is drafted net.
   */
  readonly rings: Readonly<Record<string, AllowedRing>>;
}

// ---------------------------------------------------------------------------
// DRAFTING SPACE TO WORLD SPACE
// ---------------------------------------------------------------------------

/**
 * Drafting space (y up) -> editor world space (y down).
 *
 * One flip, applied once at the boundary. Everything upstream of it is in the
 * orientation the book draws in, so a run can be read against the engraving
 * without holding a mirror up to it.
 */
export const FLIP = fromScale(1, -1);

/**
 * A `JoinSide` computed in drafting space, converted to the same local space the
 * finished pieces are in — so it can be transformed through a `Piece`'s own
 * transform later and still land correctly.
 */
export function flipJoinSide(side: JoinSide): JoinSide {
  return {
    at: apply(FLIP, side.at),
    along: applyToVector(FLIP, side.along),
    // Landmarks, so they flip like `at` and not like `along`. Spread in only when
    // there is one: `exactOptionalPropertyTypes` is on, and `{ body: undefined }`
    // does not satisfy `{ body?: Point }`.
    ...(side.body === undefined ? {} : { body: apply(FLIP, side.body) }),
    ...(side.inset === undefined ? {} : { inset: apply(FLIP, side.inset) }),
  };
}

/** Measure the break in drafting space. Some drafts intentionally withhold it. */
export function joinToWorld(join: DraftJoin, angle: 'measure' | 'omit' = 'measure'): JoinDef {
  const { sides, crossing, lap } = join;
  return {
    onto: { pieceLabel: join.onto, side: flipJoinSide(sides.onto) },
    moving: { pieceLabel: join.moving, side: flipJoinSide(sides.moving) },
    crossingEdge: join.crossingEdge,
    ...(angle === 'omit' ? {} : { breakDeg: breakAcross(crossing.arriving, crossing.leaving, sewnAlong(join)) }),
    overlap: { by: lap.by, ontoAllowance: lap.ontoAllowance, toward: flipPoint(join.toward) },
  };
}

/** The same conversion for a bare landmark, such as a join overlap's `toward`. */
export function flipPoint(p: Point): Point {
  return apply(FLIP, p);
}

/** And for a whole ring, allowances and all — they are lengths, so the flip leaves them alone. */
export function flipRing(ring: AllowedRing): AllowedRing {
  return {
    ...ring,
    start: flipPoint(ring.start),
    stretches: ring.stretches.map((s) => ({
      ...s,
      segments: applyToPath(FLIP, { start: ring.start, segments: [...s.segments] }).segments,
    })),
  };
}

/**
 * Draft space to world space for a closed outline, normalising the winding.
 *
 * The flip has a negative determinant, so it reverses the ring's direction. Rather
 * than reason about which way each outline happened to be built, this checks the
 * result and reverses it if it came out the wrong way — every piece in the scene
 * then reads clockwise on screen, as `geom/path.signedArea` documents.
 */
export function flipOutline(path: Path): Path {
  const world = applyToPath(FLIP, path);
  return signedArea(world) >= 0 ? world : reverse(world);
}

// ---------------------------------------------------------------------------
// DARTS
// ---------------------------------------------------------------------------

/**
 * The two corners of a dart's mouth: half `width` either side of `at`, square to the
 * dart's own axis.
 *
 * Perpendicular to the axis and not along the edge, which is the standard reading and
 * the one every draft so far wants: a dart's mouth spreads across its own length.
 * Where the axis is square to the edge it opens from the two readings coincide, and
 * where it is not, following the edge instead would put a jog in the edge at the
 * mouth.
 *
 * Returned nearer-to-`toward` first, so a caller walking the outline in a known
 * direction meets them in a known order — and a lens cut out of a ring is traversed
 * opposite to the ring, so that its area subtracts.
 */
export function dartMouth(
  axis: { readonly from: Point; readonly to: Point },
  at: Point,
  width: number,
  toward: Point,
): [near: Point, far: Point] {
  const along = sub(axis.to, axis.from);
  const len = Math.hypot(along.x, along.y);
  if (len < 1e-9) throw new Error('dartMouth: the dart has no axis, so its mouth has no direction to spread across');

  const half = width / 2;
  const perp = { x: (-along.y / len) * half, y: (along.x / len) * half };
  const a = add(at, perp);
  const b = sub(at, perp);
  return dist(a, toward) < dist(b, toward) ? [a, b] : [b, a];
}

/**
 * A dart's mouth **on a shaped edge**: both corners ON the run, `width` apart along it,
 * centred `at` a fraction of the way along.
 *
 * The sibling of `dartMouth`, and the one to reach for when the edge a dart opens from is
 * curved. `dartMouth` spreads a mouth square to the dart's own axis, which is right for a
 * dart in the middle of a piece; a dart cut from an EDGE has to have both corners on that
 * edge, or the mouth stands off the cloth.
 *
 * MTOC's gorge is hollowed a third of an inch inside its 24→L chord, so a gorge dart with
 * its mouth on the chord floats outside the forepart — the tailor, on the dinner jacket:
 * *"the neck dart is floating outside of the jacket forepart"*.
 *
 * Returned in the run's own direction, so a caller walking the edge meets them in order.
 */
export function mouthOnEdge(
  run: { readonly start: Point; readonly segments: readonly Segment[] },
  at: number,
  width: number,
): [Point, Point] {
  const total = runLength(run.start, run.segments);
  const centre = total * at;
  const half = width / 2;
  return [
    runPointAtLength(run.start, run.segments, centre - half),
    runPointAtLength(run.start, run.segments, centre + half),
  ];
}

// ---------------------------------------------------------------------------
// MIRROR JOINS
// ---------------------------------------------------------------------------

/**
 * Both sides of a join where a piece is sewn to its own **mirror image** — a
 * trouser's fly seam at the centre front and seat seam at the centre back, a
 * waistcoat's centre back.
 *
 * The two sides are the same side, so `sewnFlat` of it onto itself is a pure
 * reflection in the seam's own tangent at the corner. `joins.ts#joinSideAtTangent`
 * explains why a tangent and not the 2in alignment chord the other joins use: a
 * mirror join has no second edge to settle against.
 */
export function mirrorJoinSides(edge: Path): { onto: JoinSide; moving: JoinSide } {
  const side = joinSideAtTangent(edge);
  return { onto: side, moving: side };
}

/**
 * The two halves of the edge crossing a mirror join: this piece's **arriving** at the
 * corner, and the mirror image's **leaving** it — which, in that piece's own space, is
 * the very same edge walked the other way.
 *
 * A direction is carried onto its own reflection only where it is **square to the
 * seam**, so there is no give to distribute here and no blend to make: either the
 * crossing edge meets the seam at a right angle or the crossing edge has a corner in
 * it. CPG's Diagrams 1 and 3 get that for nothing from a vertical front edge and a
 * level top edge; Diagram 2's raised front is what breaks it, and shaping its top
 * edge is what puts it back.
 */
export function mirrorCrossingEdges(edge: Path): { arriving: Path; leaving: Path } {
  return { arriving: reverseRun(edge), leaving: edge };
}

// ---------------------------------------------------------------------------
// CUTS TAKEN OUT OF AN EDGE
// ---------------------------------------------------------------------------

/** How a run of small darts is spaced along an edge, and what each takes out. */
interface EdgeCuts {
  /** How many. Both books' plus-fours take three. */
  readonly count: number;
  /** How wide each mouth is, on the edge. */
  readonly width: number;
  /** How far each runs up into the piece, from the mouth's midpoint. */
  readonly reach: number;
}

/**
 * An edge with a run of small darts cut out of it — the device both books use to
 * draw a plus-four's bottom into its garter.
 *
 * Each is a **V taken out of the edge**, mouth on the edge and point up the piece:
 * the run detours in at the mouth's first corner, up to the apex, back out at the
 * second, and carries on. That is the open V dart of a banded draft rather than a
 * fish — a fish belongs to a piece that runs on past the line, and a bottom stops at
 * the garter.
 *
 * They are spaced **one in the middle of each of `count` equal parts**, so with three
 * they fall at 1/6, 1/2 and 5/6 and the middle one lands on the leg centre. Position
 * is a fraction of the run's own **arc length**, not of the chord — over an edge that
 * bows ⅜in in 8¼ the two agree to a hundredth, and arc length is what a cutter
 * stepping along the edge with a tape would use.
 *
 * The apex is put **square to the edge** at the mouth's midpoint, which is a direction
 * rather than a figure: neither book leans them, and both engravings draw them
 * standing off the hem. `into` names which way is up the piece, by a landmark rather
 * than a sign.
 *
 * Shared by MTOC's plus-fours and A First Course's, which the tailor confirmed cuts the
 * same three in the same places.
 */
export function withCuts(edge: Path, cuts: EdgeCuts, into: Point): Path {
  const total = runLength(edge.start, edge.segments);
  let out: Path = edge;

  // Back to front, so each splice leaves the arc lengths ahead of it untouched.
  for (let i = cuts.count - 1; i >= 0; i--) {
    const at = ((2 * i + 1) / (2 * cuts.count)) * total;
    const length = runLength(out.start, out.segments);
    const before = trimRun(out.start, out.segments, 0, length - (at - cuts.width / 2)).segments;
    const after = trimRun(out.start, out.segments, at + cuts.width / 2, 0).segments;
    const near = runPointAtLength(out.start, out.segments, at - cuts.width / 2);
    const far = runPointAtLength(out.start, out.segments, at + cuts.width / 2);
    const mid = { x: (near.x + far.x) / 2, y: (near.y + far.y) / 2 };
    const n = normalTo(near, far, mid, into);
    const apex = { x: mid.x + n.x * cuts.reach, y: mid.y + n.y * cuts.reach };
    out = {
      start: out.start,
      segments: [...before, { kind: 'line', to: copy(apex) }, { kind: 'line', to: copy(far) }, ...after],
    };
  }
  return out;
}

/**
 * Both plus-four drafts add ½in to the garter strip in Section B.
 * Neither specifies another allowance around the cuts. Treat them
 * as net and keep each mouth and tip as a sampling boundary so that
 * both legs receive the same number of stitches on a curved bottom.
 */
export function netDartedEdge(edge: Path): AllowedRing['stretches'] {
  return edge.segments.map(segment => ({ segments: [segment], by: 0 }));
}

/** `geom/vec.ts#copy`, for the drafts that take it from here. */
export { copy };
