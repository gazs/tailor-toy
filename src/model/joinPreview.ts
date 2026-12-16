/**
 * Preview of a piece laid open flat against another along a drafted seam — the
 * live-editor view of `draft/joins.ts#sewnFlat`.
 *
 * This is deliberately **not** a `Scene` operation: it does not touch
 * `Piece.transform`, is never part of the `Scene`, and is recomputed fresh
 * every frame from whatever the scene currently looks like. That is what
 * keeps a ghost correctly attached to its `onto` piece wherever the piece
 * sits right now — stacked as drafted, or laid apart by Spread — the
 * `JoinDef`'s points are in each piece's own *local* space, so they are always
 * carried into world space through that piece's current `transform`, not its
 * draft-time one.
 *
 * The pieces are shown **lapped**, not butted, wherever the join carries an
 * allowance figure: a drafted edge is not the line the pieces are sewn on, so
 * butting the drafted edges leaves the two sewing lines apart. `draft/allowances.ts`
 * has the figures. The lap is a translation
 * square to the seam, so it changes no alignment along the seam and no angle
 * anywhere — the pieces sit exactly as they did, slid together.
 */

import { apply, applyToVector, multiply } from '../geom/mat';
import { vertices } from '../geom/path';
import { squareAcross, sewnFlat, type JoinDef, type JoinName, type JoinOverlap, type JoinSide } from '../draft/joins';
import type { Mat, Path, Point } from '../geom/types';
import { add, dot, normalize, scale, sub } from '../geom/vec';
import { worldPath } from './scene';
import type { Piece, Scene } from './types';

export interface JoinGhost {
  /**
   * The join this is a preview of (`'inseam'` / `'sideSeam'`), not the piece
   * label — both joins move the *same* piece (the underside), so the join
   * name is what tells two simultaneous ghosts apart. `held:<piece id>` is a piece of a
   * pattern held for altering (`ui/heldPanel.ts`), drawn in the same ink.
   */
  readonly key: JoinName | `held:${string}`;
  /** Unchanged from the moving piece — only `transform` differs. */
  readonly path: Path;
  /** Local -> world, laying the piece flat against `onto` along the join. */
  readonly transform: Mat;
  /**
   * The line the two pieces are actually joined on, in **world** space — so it
   * is drawn outside the ghost's own transform, unlike `path`.
   *
   * Null when the join carries no lap figure, in which case the drafted edges
   * are butted and there is nothing to say about where inside them the stitching
   * runs.
   */
  readonly stitch: { readonly a: Point; readonly b: Point } | null;
  /**
   * The moved piece's own sewing line, in the same local space as `path` — so it
   * goes through `transform` with the outline and stays glued to it.
   *
   * Null when the caller did not offer one. When it is there, it should land on
   * the other piece's sewing line along the join: that is what lapping the pieces
   * is for, and seeing the two coincide is the check.
   */
  readonly net: Path | null;
}

/**
 * `side`, carried from a piece's local space into world space via its current transform.
 *
 * The body landmark goes through too, and has to: it is what tells `sewnFlat` whether
 * the two pieces are stacked or already open, and it must answer for wherever the
 * piece's transform has put it, not for where it was drafted.
 */
function worldSide(piece: Piece, side: JoinSide): JoinSide {
  return {
    at: apply(piece.transform, side.at),
    along: applyToVector(piece.transform, side.along),
    ...(side.body === undefined ? {} : { body: apply(piece.transform, side.body) }),
    ...(side.inset === undefined ? {} : { inset: apply(piece.transform, side.inset) }),
  };
}

/**
 * `overlap`, carried into world space through the **onto** piece — the piece
 * whose body `toward` names, and whose seam the slide is measured square to.
 *
 * `by` is not transformed. It is a length in inches and every transform a piece
 * can pick up here is rigid (translate, rotate, mirror), so world inches are
 * local inches; a scaling transform would need it scaled, and there is none.
 */
function worldOverlap(onto: Piece, overlap: JoinOverlap): JoinOverlap {
  return { by: overlap.by, ontoAllowance: overlap.ontoAllowance, toward: apply(onto.transform, overlap.toward) };
}

/**
 * The ghost of `def.moving`'s piece, laid flat against `def.onto`'s piece as
 * currently placed in `scene` — or `null` if either piece is not present
 * (a join whose pieces the current sample does not carry).
 */
export function ghostFor(
  scene: Scene,
  name: JoinName,
  def: JoinDef,
  movingSewingLine?: Path,
): JoinGhost | null {
  const onto = scene.pieces.find((p) => p.label === def.onto.pieceLabel);
  const moving = scene.pieces.find((p) => p.label === def.moving.pieceLabel);
  if (onto === undefined || moving === undefined) return null;

  const ontoSide = worldSide(onto, def.onto.side);
  const movingSide = worldSide(moving, def.moving.side);
  const overlap = def.overlap === undefined ? undefined : worldOverlap(onto, def.overlap);

  const sewn = sewnFlat(ontoSide, movingSide, overlap);
  const transform = multiply(sewn, moving.transform);
  const stitch =
    overlap === undefined ? null : stitchLine(ontoSide, overlap, worldPath(onto), { path: moving.path, transform });
  return { key: name, path: moving.path, transform, stitch, net: movingSewingLine ?? null };
}

/**
 * Where the stitching runs, once the pieces are lapped.
 *
 * Two questions, and the landmark answers both. **Which line**: it sits
 * `ontoAllowance` inside the staying piece's drafted edge, square to the seam,
 * on the side its body is — the same `toward` that decided which way the lap
 * slid, so the two can never disagree about which side that is. Where a piece is
 * drafted net the share is zero and the line lands on its drafted edge.
 *
 * **How far it runs**: from the join corner, in the direction `along` names, as
 * far as both pieces still reach. The corner is where the seam starts — that is
 * what a `JoinSide` is — and `along` points away from it down the seam, so
 * anything behind the corner is the body of the piece and not the seam at all.
 * Without that the line would run the length of the whole piece: at the inseam it
 * would carry on up past the fork and straight through the middle of the topside.
 *
 * The far end is the extents of the two outlines projected onto the seam, taken
 * off the anchor points rather than a flattening — so a curve bulging past its
 * anchors is under-reached by a hair, which is right for something drawn as an
 * indicator and keeps this cheap enough to redo every frame.
 */
function stitchLine(
  ontoSide: JoinSide,
  overlap: JoinOverlap,
  ontoWorld: Path,
  moving: { path: Path; transform: Mat },
): { a: Point; b: Point } | null {
  const n = squareAcross(ontoSide.along, sub(overlap.toward, ontoSide.at));
  const base = add(ontoSide.at, scale(n, overlap.ontoAllowance));
  // Normalised, because `along` is whatever vector the draft happened to name
  // the seam's direction with — one draft uses the chord to the next point, the
  // other a tangent — and its length means nothing here.
  const u = normalize(ontoSide.along);

  const ontoSpan = spanAlong(vertices(ontoWorld), base, u);
  const movingSpan = spanAlong(
    vertices(moving.path).map((p) => apply(moving.transform, p)),
    base,
    u,
  );
  if (ontoSpan === null || movingSpan === null) return null;

  // Zero is the join corner: the seam runs forward from it, never back.
  const from = Math.max(0, ontoSpan.from, movingSpan.from);
  const to = Math.min(ontoSpan.to, movingSpan.to);
  if (to <= from) return null; // the pieces reach past the corner together not at all

  return { a: add(base, scale(u, from)), b: add(base, scale(u, to)) };
}

/** How far a set of points reaches along `u`, measured from `base`. */
function spanAlong(points: readonly Point[], base: Point, u: Point): { from: number; to: number } | null {
  let from = Infinity;
  let to = -Infinity;
  for (const p of points) {
    const t = dot(sub(p, base), u);
    if (t < from) from = t;
    if (t > to) to = t;
  }
  return from > to ? null : { from, to };
}
