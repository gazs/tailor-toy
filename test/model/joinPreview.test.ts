import { describe, expect, it } from 'vitest';
import { ghostFor } from '../../src/model/joinPreview';
import type { JoinDef } from '../../src/draft/joins';
import { apply, fromRotateAbout, fromTranslate, multiply, reflectAcross } from '../../src/geom/mat';
import { bbox, fromPoints, reverse } from '../../src/geom/path';
import { makePiece, sceneOf, worldPath } from '../../src/model/scene';
import { dist } from '../../src/geom/vec';
import type { Mat, Point } from '../../src/geom/types';
import type { PieceId, Scene } from '../../src/model/types';

/**
 * Placement harnesses, not editor ops: a ghost must stay attached under *any*
 * rigid (or mirrored) placement of the pieces, so the tests put pieces there
 * by composing onto their transforms directly.
 */
function withTransform(scene: Scene, id: PieceId, outer: Mat): Scene {
  return {
    ...scene,
    pieces: scene.pieces.map((p) => (p.id === id ? { ...p, transform: multiply(outer, p.transform) } : p)),
  };
}

const translate = (scene: Scene, id: PieceId, dx: number, dy: number): Scene =>
  withTransform(scene, id, fromTranslate(dx, dy));

const rotateAbout = (scene: Scene, id: PieceId, anchor: Point, rad: number): Scene =>
  withTransform(scene, id, fromRotateAbout(anchor, rad));

/** Reflect in place about the piece's own world-bbox centreline, winding re-normalised. */
function mirror(scene: Scene, id: PieceId): Scene {
  const p = scene.pieces.find((q) => q.id === id)!;
  const box = bbox(worldPath(p));
  const cx = (box.min.x + box.max.x) / 2;
  const next = {
    ...p,
    path: reverse(p.path),
    transform: multiply(reflectAcross({ x: cx, y: 0 }, { x: cx, y: 1 }), p.transform),
  };
  return { ...scene, pieces: scene.pieces.map((q) => (q.id === id ? next : q)) };
}

const near = (a: number, b: number, digits = 9): void => expect(a).toBeCloseTo(b, digits);

/** A distinctive quadrilateral, so a mis-transformed ghost is easy to catch. */
const shape = () =>
  fromPoints([
    { x: 0, y: 0 },
    { x: 6, y: 0 },
    { x: 6, y: 4 },
    { x: 0, y: 2 },
  ]);

function baseScene() {
  const topside = makePiece(shape(), { label: 'topside' });
  const underside = makePiece(shape(), { label: 'underside' });
  return sceneOf([topside, underside]);
}

/**
 * A join at each piece's own local (6, 0) corner, the seam running down from it
 * — `along` points away from the corner, down the seam, as `JoinSide` requires.
 */
const DEF: JoinDef = {
  onto: { pieceLabel: 'topside', side: { at: { x: 6, y: 0 }, along: { x: 0, y: 1 } } },
  moving: { pieceLabel: 'underside', side: { at: { x: 6, y: 0 }, along: { x: 0, y: 1 } } },
  crossingEdge: 'test edge',
};

/**
 * The same join, lapped: ½in of allowance between the pieces, ¼in of it the
 * topside's — so the stitching runs ¼in inside the topside's own edge.
 *
 * The landmark is the far corner of the topside's body, which is what names the
 * direction the underside slides in. `shape()` spans x = 0..6 with the seam at
 * x = 6, so the body is to the seam's left.
 */
const LAPPED: JoinDef = {
  ...DEF,
  overlap: { by: 0.5, ontoAllowance: 0.25, toward: { x: 0, y: 0 } },
};

describe('ghostFor', () => {
  it('returns null when either named piece is missing from the scene', () => {
    const scene = sceneOf([makePiece(shape(), { label: 'topside' })]);
    expect(ghostFor(scene, 'inseam', DEF)).toBeNull();
  });

  it('carries the join name through as the ghost key', () => {
    const ghost = ghostFor(baseScene(), 'sideSeam', DEF);
    expect(ghost?.key).toBe('sideSeam');
  });

  it('stays correctly attached after the onto piece is moved', () => {
    // The point this feature exists for: a ghost is a *view*, recomputed fresh
    // from wherever the pieces currently are, not from where they were drafted.
    let scene = baseScene();
    scene = translate(scene, scene.pieces[0]!.id, 40, -15);
    scene = rotateAbout(scene, scene.pieces[0]!.id, { x: 46, y: -15 }, Math.PI / 6);

    const ghost = ghostFor(scene, 'inseam', DEF)!;
    const onto = scene.pieces.find((p) => p.label === 'topside')!;
    const ontoWorldAt = apply(onto.transform, DEF.onto.side.at);
    const movedAt = apply(ghost.transform, DEF.moving.side.at);
    near(movedAt.x, ontoWorldAt.x);
    near(movedAt.y, ontoWorldAt.y);
  });

  it('stays correctly attached after the moving piece is moved or mirrored', () => {
    let scene = baseScene();
    const underside = scene.pieces.find((p) => p.label === 'underside')!;
    scene = translate(scene, underside.id, -20, 30);
    scene = mirror(scene, scene.pieces.find((p) => p.label === 'underside')!.id);

    const ghost = ghostFor(scene, 'inseam', DEF)!;
    const onto = scene.pieces.find((p) => p.label === 'topside')!;
    const ontoWorldAt = apply(onto.transform, DEF.onto.side.at);
    const movedAt = apply(ghost.transform, DEF.moving.side.at);
    near(movedAt.x, ontoWorldAt.x);
    near(movedAt.y, ontoWorldAt.y);
  });

  it('butts the drafted edges, and says nothing about stitching, when the join names no lap', () => {
    const ghost = ghostFor(baseScene(), 'inseam', DEF)!;
    const moved = apply(ghost.transform, DEF.moving.side.at);
    near(moved.x, DEF.onto.side.at.x);
    near(moved.y, DEF.onto.side.at.y);
    expect(ghost.stitch).toBeNull();
  });

  it('laps the way the onto piece currently faces, not the way it was drafted', () => {
    // The direction comes from a landmark carried through the onto piece's own
    // transform, so it turns with the piece. A remembered sign would survive a
    // translation and fail here, which is the whole reason for the landmark.
    let scene = baseScene();
    const topside = scene.pieces[0]!.id;
    scene = translate(scene, topside, 40, -15);
    scene = rotateAbout(scene, topside, { x: 46, y: -15 }, Math.PI / 2);

    const onto = scene.pieces.find((p) => p.label === 'topside')!;
    const butted = apply(ghostFor(scene, 'sideSeam', DEF)!.transform, { x: 6, y: -3 });
    const lapped = apply(ghostFor(scene, 'sideSeam', LAPPED)!.transform, { x: 6, y: -3 });

    // Still exactly the lap, and still toward the landmark in the topside's body.
    near(dist(butted, lapped), 0.5);
    const towardBody = apply(onto.transform, { x: 0, y: 0 });
    const seamAt = apply(onto.transform, DEF.onto.side.at);
    const slide = { x: lapped.x - butted.x, y: lapped.y - butted.y };
    const into = { x: towardBody.x - seamAt.x, y: towardBody.y - seamAt.y };
    expect(slide.x * into.x + slide.y * into.y).toBeGreaterThan(0);
  });

  it('puts the stitching on the seam, the onto piece\'s own allowance in from its edge', () => {
    const ghost = ghostFor(baseScene(), 'sideSeam', LAPPED)!;
    const stitch = ghost.stitch!;
    // Both ends ¼in inside the topside's drafted edge at x = 6, and running
    // parallel to it — the seam is the y axis here, so that is a constant x.
    near(stitch.a.x, 5.75);
    near(stitch.b.x, 5.75);
    expect(Math.abs(stitch.a.y - stitch.b.y)).toBeGreaterThan(0);
  });

  it('lands the stitching on the onto piece\'s drafted edge when that piece is net', () => {
    // The inseam's ¼in is the underside's alone, so the topside's edge *is* the
    // sewing line and the underside's drafted edge ends up across it.
    const net: JoinDef = { ...DEF, overlap: { by: 0.25, ontoAllowance: 0, toward: { x: 0, y: 0 } } };
    const stitch = ghostFor(baseScene(), 'inseam', net)!.stitch!;
    near(stitch.a.x, 6);
    near(stitch.b.x, 6);
  });

  it('runs the stitching only as far as both pieces reach along the seam', () => {
    // A seam exists where both pieces do. The topside reaches y = 4 down the
    // seam; give the underside one that stops at 2, and the stitching must stop
    // there too rather than running on past the end of the shorter piece.
    const short = fromPoints([
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 2 },
      { x: 0, y: 1 },
    ]);
    const scene = sceneOf([makePiece(shape(), { label: 'topside' }), makePiece(short, { label: 'underside' })]);
    const stitch = ghostFor(scene, 'sideSeam', LAPPED)!.stitch!;
    near(Math.min(stitch.a.y, stitch.b.y), 0);
    near(Math.max(stitch.a.y, stitch.b.y), 2);
  });

  it('starts the stitching at the join corner, never behind it', () => {
    // The corner is where the seam begins; a piece reaching back past it is body,
    // not seam. At the inseam that is the whole topside above the fork, and a
    // stitching line drawn up through it would be a line drawn through nothing.
    const overshoots = fromPoints([
      { x: 0, y: -3 },
      { x: 6, y: -3 },
      { x: 6, y: 4 },
      { x: 0, y: 2 },
    ]);
    const scene = sceneOf([makePiece(overshoots, { label: 'topside' }), makePiece(overshoots, { label: 'underside' })]);
    const stitch = ghostFor(scene, 'sideSeam', LAPPED)!.stitch!;
    near(Math.min(stitch.a.y, stitch.b.y), 0);
    near(Math.max(stitch.a.y, stitch.b.y), 4);
  });

  it('has no sewing line of its own unless it is given one', () => {
    expect(ghostFor(baseScene(), 'sideSeam', LAPPED)!.net).toBeNull();
  });

  it('lands its sewing line on the other piece\'s, which is what the lap is for', () => {
    // Both pieces net-in by their own share of the lap, so once lapped the two
    // sewing lines are the same line along the join. Here: the topside's edge is
    // at x = 6 and carries ¼in, so its sewing line is at 5.75; the ghost slides
    // ½in and its own ¼in inset lands on 5.75 too.
    const inset = fromPoints([
      { x: 0.25, y: 0.25 },
      { x: 5.75, y: 0.25 },
      { x: 5.75, y: 3.75 },
      { x: 0.25, y: 1.75 },
    ]);
    const ghost = ghostFor(baseScene(), 'sideSeam', LAPPED, inset)!;
    // (5.75, 1) on the ghost's own sewing line, carried through the ghost's
    // transform, must come back to the topside's sewing line at x = 5.75.
    near(apply(ghost.transform, { x: 5.75, y: 1 }).x, 5.75);
    expect(ghost.net).toBe(inset);
  });
});
