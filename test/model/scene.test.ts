import { beforeEach, describe, expect, it } from 'vitest';
import { bbox, fromPoints } from '../../src/geom/path';
import { IDENTITY, fromTranslate } from '../../src/geom/mat';
import {
  alignToGrain,
  annotationsOf,
  makePiece,
  nextPieceId,
  resetPieceIds,
  sceneOf,
  spreadAnnotations,
  spreadApart,
  worldPath,
} from '../../src/model/scene';

const square = () =>
  fromPoints([
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 },
  ]);

beforeEach(() => {
  resetPieceIds();
});

describe('ids', () => {
  it('are monotonic and readable, not UUIDs', () => {
    expect([nextPieceId(), nextPieceId(), nextPieceId()]).toEqual(['p1', 'p2', 'p3']);
  });

  it('are never reused, even across scenes', () => {
    const a = makePiece(square());
    const b = makePiece(square());
    expect(a.id).not.toBe(b.id);
  });
});

describe('construction', () => {
  it('sceneOf copies the input array so later mutation of it cannot leak in', () => {
    const input = [makePiece(square())];
    const scene = sceneOf(input);
    input.push(makePiece(square()));
    expect(scene.pieces).toHaveLength(1);
  });

  it('makePiece defaults to the identity transform and no label', () => {
    const p = makePiece(square());
    expect(p.transform).toEqual(IDENTITY);
    expect(p.label).toBeUndefined();
  });

  it('makePiece keeps the caller path object by reference', () => {
    const path = square();
    expect(makePiece(path).path).toBe(path);
  });
});

describe('annotations', () => {
  const guide = { kind: 'guide' as const, a: { x: 0, y: 0 }, b: { x: 10, y: 0 }, role: 'construction' as const };
  const mark = { kind: 'mark' as const, at: { x: 5, y: 5 }, label: '3' };

  it('sceneOf carries them and annotationsOf normalises the optional field', () => {
    const s = sceneOf([], [guide, mark]);
    expect(annotationsOf(s)).toEqual([guide, mark]);
    // A scene built without them answers with an empty list, never undefined.
    expect(annotationsOf({ pieces: [] })).toEqual([]);
  });
});

describe('spreadApart', () => {
  it('lays overlapping pieces side by side without touching their shapes', () => {
    const a = makePiece(square());
    const b = makePiece(square());
    const c = makePiece(square());
    const [sa, sb, sc] = spreadApart([a, b, c]);

    // The first stays put; every path is untouched (a pure translation).
    expect(sa).toBe(a);
    expect(sb!.path).toBe(b.path);
    expect(sc!.path).toBe(c.path);

    // Left to right in array order, with clear paper between.
    const boxes = [sa!, sb!, sc!].map((p) => bbox(worldPath(p)));
    expect(boxes[1]!.min.x).toBeGreaterThan(boxes[0]!.max.x);
    expect(boxes[2]!.min.x).toBeGreaterThan(boxes[1]!.max.x);

    // Only x moves — the pieces stay on their drafted heights.
    for (const box of boxes) {
      expect(box.min.y).toBe(0);
      expect(box.max.y).toBe(100);
    }
  });

  it('leaves pieces that already stand clear where they are', () => {
    const a = makePiece(square());
    const [sa] = spreadApart([a]);
    expect(sa).toBe(a);
  });
});

describe('spreadAnnotations', () => {
  // Two squares that overlap as drafted: a spans x 0-100, b x 50-150. Spread
  // slides b right by 51 (clear of a, plus the 1 of paper).
  const a = () => makePiece(square());
  const b = () => makePiece(square(), { transform: fromTranslate(50, 0) });

  it('moves a mark with the piece it lies on', () => {
    const inA = { kind: 'mark' as const, at: { x: 20, y: 50 }, label: 'A' };
    const inB = { kind: 'mark' as const, at: { x: 140, y: 50 }, label: 'B' };
    const [movedA, movedB] = spreadAnnotations([a(), b()], [inA, inB]);
    expect(movedA).toBe(inA);
    expect(movedB).toEqual({ ...inB, at: { x: 191, y: 50 } });
  });

  it('leaves a guide that spans two pieces where it was drafted', () => {
    const across = {
      kind: 'guide' as const,
      a: { x: 20, y: 50 },
      b: { x: 140, y: 50 },
      role: 'construction' as const,
    };
    expect(spreadAnnotations([a(), b()], [across])[0]).toBe(across);
  });
});

describe('alignToGrain', () => {
  // A square whose "grainline" leans 30 degrees off plumb, and one with none.
  const leaning: readonly [{ x: number; y: number }, { x: number; y: number }] = [
    { x: 50, y: 100 },
    { x: 100, y: 100 - 50 * Math.sqrt(3) },
  ];

  it('turns each piece about its own grainline until that line runs plumb', () => {
    const a = makePiece(square(), { label: 'back' });
    const b = makePiece(square(), { label: 'side panel' });
    const laid = alignToGrain([a, b], { back: leaning, 'side panel': leaning });

    for (const [foot, head] of laid.grainlines) {
      expect(head.x).toBeCloseTo(foot.x, 10);
      // World y is down, so the head of a plumb grainline is ABOVE its foot.
      expect(head.y).toBeLessThan(foot.y);
      // Turned, not stretched: the line keeps its length.
      expect(Math.hypot(head.x - foot.x, head.y - foot.y)).toBeCloseTo(100, 10);
    }

    // ...and laid apart afterwards, like Spread.
    const boxes = laid.pieces.map((p) => bbox(worldPath(p)));
    expect(boxes[1]!.min.x).toBeGreaterThan(boxes[0]!.max.x);
  });

  it('leaves a piece with no grainline alone but still lays it clear', () => {
    const a = makePiece(square(), { label: 'back' });
    const collar = makePiece(square(), { label: 'collar' });
    const laid = alignToGrain([a, collar], { back: leaning });

    expect(laid.grainlines).toHaveLength(1);
    // Unturned: still an axis-aligned 100 square.
    const box = bbox(worldPath(laid.pieces[1]!));
    expect(box.max.x - box.min.x).toBeCloseTo(100, 10);
    expect(box.min.y).toBe(0);
  });
});
