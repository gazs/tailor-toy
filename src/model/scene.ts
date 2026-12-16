/**
 * Immutable scene construction, and the local <-> world coordinate boundary.
 *
 * Nothing in this file mutates a `Scene`, `Piece`, `Path` or array.
 *
 * Coordinate spaces (worth stating once, because every other module depends on
 * getting this right):
 *  - a `Piece.path` is in **local** space;
 *  - `Piece.transform` maps local -> world;
 *  - world space is inches, y **down**.
 *
 * No DOM, no imports from `view` or `tools` — this module runs headless.
 */

import type { Mat, Path, Point } from '../geom/types';
import type { Annotation, Piece, PieceId, Scene } from './types';
import { IDENTITY, apply as applyMat, applyToPath, fromRotateAbout, fromTranslate, multiply } from '../geom/mat';
import { bbox, pointInPath } from '../geom/path';
import { closestOnPath } from '../geom/intersect';

/**
 * Monotonic id counter. Ids are readable (`p1`, `p2`, …) rather than UUIDs so
 * they are legible in the DOM (`data-piece-id`) and in test failures.
 *
 * The counter is module-global and never decremented, so an id is never
 * reused within a session — two different pieces can never share a
 * `data-piece-id` in the DOM.
 */
let idCounter = 0;

export function nextPieceId(): PieceId {
  idCounter += 1;
  return `p${idCounter}`;
}

/**
 * **Test hook only.** Resets the id counter so a test can assert on literal
 * ids. Never call this from application code: it reintroduces exactly the id
 * reuse that `nextPieceId` exists to prevent.
 */
export function resetPieceIds(): void {
  idCounter = 0;
}

/** A scene holding exactly `pieces`. */
export function sceneOf(pieces: readonly Piece[], annotations: readonly Annotation[] = []): Scene {
  return { pieces: [...pieces], annotations: [...annotations] };
}

/** The scene's annotations, normalised — the field is optional, the answer never is. */
export function annotationsOf(scene: Scene): readonly Annotation[] {
  return scene.annotations ?? [];
}

/**
 * Build a piece with a fresh id. `transform` defaults to the identity (local
 * space is world space).
 */
export function makePiece(path: Path, opts?: { transform?: Mat; label?: string }): Piece {
  const label = opts?.label;
  return {
    id: nextPieceId(),
    path,
    transform: opts?.transform ?? IDENTITY,
    // Spread rather than `label: opts?.label`: `exactOptionalPropertyTypes` is
    // on, so an explicit `undefined` is not assignable to `label?: string`.
    ...(label !== undefined ? { label } : {}),
  };
}

/** The piece's path in world space. */
export function worldPath(piece: Piece): Path {
  return applyToPath(piece.transform, piece.path);
}

/** Clear paper between pieces laid side by side, in inches. */
const SPREAD_GAP_IN = 1;

/**
 * The pieces laid out side by side instead of drafted over one another: the
 * first stays put, each next one slides right until it clears everything
 * before it. Pure translation, so every piece keeps its own shape exactly.
 *
 * `spreadAnnotations` moves the marks that belong to a piece by the same
 * amounts, so a dart, a pocket or a button travels with the piece it is drawn
 * on.
 */
export function spreadApart(pieces: readonly Piece[]): Piece[] {
  const offsets = spreadOffsets(pieces);
  return pieces.map((piece, i) =>
    offsets[i] === 0 ? piece : { ...piece, transform: multiply(fromTranslate(offsets[i]!, 0), piece.transform) },
  );
}

/**
 * The annotations, moved with the pieces `spreadApart` moves.
 *
 * Annotations are world-space and name no piece (`model/types.ts`), so
 * ownership is read off the geometry: a mark belongs to the piece it lies on or
 * in — nearest outline wins, a point inside one being at no distance from it.
 * A guide whose two ends land on two different pieces belongs to neither and
 * stays where it was drafted, which is what the squared construction frame is:
 * it spans the whole draft and no spread lay can keep it true.
 */
export function spreadAnnotations(
  pieces: readonly Piece[],
  annotations: readonly Annotation[],
): Annotation[] {
  if (pieces.length === 0) return [...annotations];
  const offsets = spreadOffsets(pieces);
  const paths = pieces.map(worldPath);

  const owner = (p: Point): number => {
    let best = Infinity;
    let at = -1;
    paths.forEach((path, i) => {
      const d = pointInPath(path, p) ? 0 : closestOnPath(path, p).dist;
      if (d < best) {
        best = d;
        at = i;
      }
    });
    return at;
  };

  return annotations.map((ann) => {
    const owners = (ann.kind === 'guide' ? [ann.a, ann.b] : [ann.at]).map(owner);
    const first = owners[0]!;
    if (first < 0 || owners.some((o) => o !== first)) return ann;
    const dx = offsets[first]!;
    if (dx === 0) return ann;
    const slide = (p: Point): Point => ({ x: p.x + dx, y: p.y });
    return ann.kind === 'guide' ? { ...ann, a: slide(ann.a), b: slide(ann.b) } : { ...ann, at: slide(ann.at) };
  });
}

/** How far right each piece slides to clear everything before it. */
function spreadOffsets(pieces: readonly Piece[]): number[] {
  let edge = -Infinity;
  return pieces.map((piece) => {
    const box = bbox(worldPath(piece));
    const dx = edge === -Infinity ? 0 : edge + SPREAD_GAP_IN - box.min.x;
    edge = box.max.x + dx;
    return dx;
  });
}

/** A piece's grainline, in world space: the foot, and the end the arrow points away from. */
export type Grainline = readonly [Point, Point];

export interface GrainLayout {
  readonly pieces: Piece[];
  /** Each aligned piece's grainline where it now lies — plumb, and in world space. */
  readonly grainlines: Grainline[];
}

/**
 * The pieces laid out as they go on the cloth: **each turned about its own grainline
 * until that line runs plumb**, then laid side by side.
 *
 * The grain is the one thing a drafted layout says nothing about — the books draft the
 * pieces where the construction puts them, and the grainline is then marked at whatever
 * angle it falls at. Laying them this way is what a cutter does before anything is cut,
 * and it is the only view here in which two pieces' grain can be compared by eye.
 *
 * `grainlines` are world-space, by piece **label**; a piece with none is left where it
 * is (its outline still moves aside, which is the point of laying them out at all). The
 * returned lines are the same lines after the turn, for drawing on the laid-out pieces —
 * a piece's own annotations do not follow it, exactly as they do not follow Spread.
 */
export function alignToGrain(
  pieces: readonly Piece[],
  grainlines: Readonly<Record<string, Grainline>>,
): GrainLayout {
  const turned = pieces.map((piece) => {
    const line = piece.label === undefined ? undefined : grainlines[piece.label];
    if (line === undefined) return { piece, line: null, delta: IDENTITY };
    const [foot, head] = line;
    // World y is DOWN, so plumb-and-upward is -π/2. The turn is what takes the
    // grainline's own bearing onto that.
    const delta = fromRotateAbout(foot, -Math.PI / 2 - Math.atan2(head.y - foot.y, head.x - foot.x));
    return { piece: { ...piece, transform: multiply(delta, piece.transform) }, line, delta };
  });

  const offsets = spreadOffsets(turned.map((t) => t.piece));
  const out: Piece[] = [];
  const laidGrainlines: Grainline[] = [];
  turned.forEach((t, i) => {
    const slide = fromTranslate(offsets[i]!, 0);
    out.push(offsets[i] === 0 ? t.piece : { ...t.piece, transform: multiply(slide, t.piece.transform) });
    if (t.line === null) return;
    const move = multiply(slide, t.delta);
    laidGrainlines.push([applyMat(move, t.line[0]), applyMat(move, t.line[1])]);
  });
  return { pieces: out, grainlines: laidGrainlines };
}
