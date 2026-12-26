/**
 * Scene model types.
 *
 * A piece is deliberately not "a bag of points". It is an id, a shared
 * immutable `Path` in local coordinates, and its own affine `transform` that
 * places that path in world space — so laying pieces out (the drafted
 * overlay, or Spread's side-by-side) is a transform per piece, never a
 * rewrite of the geometry.
 *
 * This file contains types only. No functions, no classes, no constants.
 */

import type { Path, Mat, Point } from '../geom/types';

/** Opaque piece identifier. Ids are readable strings (e.g. `p1`, `p2`), not UUIDs. */
export type PieceId = string;

export interface Piece {
  readonly id: PieceId;
  readonly path: Path; // local coordinates, may be shared between pieces
  readonly transform: Mat; // local -> world
  readonly label?: string;
}

/**
 * Non-interactive draughting marks: the construction lines and numbered points
 * a draft is built from.
 *
 * These are **world**-space, unlike a `Piece.path`, because a guide routinely
 * spans both pieces (the seat line runs across the topside and the underside
 * alike) and belongs to no single one of them.
 *
 * They are deliberately not `Piece`s. Annotations are inert: never picked,
 * never snapped to.
 */
export type Annotation =
  /**
   * A straight line laid over the draft.
   *
   * `construction` and `sweep` are working lines — the squared horizontals and
   * verticals, and the arcs. `fold` is not: it is a marking the finished piece
   * carries, a pleat's crease, drawn on the cloth and folded along. It lives
   * here rather than in the piece's own path because folding takes nothing out
   * of the outline (unlike a dart, which is cut into it), so there is no edge
   * for it to be part of.
   *
   * `marking` is the rest of what the finished piece carries and is not folded
   * along: a pocket mouth, a welt, a sleeve vent, the tick of a pitch mark. Same
   * reason for living here — none of them takes anything out of the outline.
   *
   * `optional` is a dart the draft marks and leaves unsewn. It is drawn dashed, and named
   * at `b`, its inner end.
   */
  | { kind: 'guide'; a: Point; b: Point; role: 'construction' | 'sweep' | 'fold' | 'marking' | 'optional' }
  /** A numbered point from the draft, drawn as a dot with its label. */
  | { kind: 'mark'; at: Point; label: string }
  /**
   * A button, drawn the way Müller draws one: a circle at button size with a
   * cross through its centre. `diameter` is in the draft's own units, so a
   * button is the size it will be sewn on rather than a screen-sized dot.
   */
  | { kind: 'button'; at: Point; diameter: number };

/**
 * What is on screen: a flat list of pieces (no z-order beyond array order)
 * and any draughting annotations. `annotations` is optional so a scene of
 * bare pieces stays readable to construct.
 */
export interface Scene {
  readonly pieces: readonly Piece[];
  readonly annotations?: readonly Annotation[];
}
