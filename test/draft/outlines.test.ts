/**
 * Every registered draft's pieces are sound rings — closed, positive, clockwise,
 * and never crossing themselves.
 *
 * Generic over `DRAFT_MODULES`, so a new draft gets it for nothing the moment it
 * registers. The per-draft suites carry stronger versions of some of these (the
 * corpulent one names the exact pinch point its dart is allowed to touch at);
 * this sweep exists because the first draft predates that convention and had
 * *no* such check at all — and a self-intersecting outline is a recorded real
 * failure (`docs/mistakes.md` §16: an outline that slashed across the piece and
 * cut back over its own waist edge).
 *
 * What "never crossing itself" allows: the boundary may **touch** itself at a
 * vertex. A dart lens is routed into the ring and back out at one tip, and the
 * waistcoat's front fish rides a zero-width bridge walked twice — both leave the
 * ring meeting itself at isolated points, which is a pinch, not a fold. A hit
 * that is *interior* to either segment is a genuine crossing and fails.
 */

import { describe, expect, it } from 'vitest';
import { DRAFT_MODULES } from '../../src/draft/modules';
import { edges, signedArea } from '../../src/geom/path';
import { segmentIntersect } from '../../src/geom/intersect';
import { dist } from '../../src/geom/vec';
import type { Point } from '../../src/geom/types';

const CASES = DRAFT_MODULES.map((m) => ({
  name: m.name,
  pieces: m.draft(m.exampleMeasures as never).pieces,
}));

/** True when `p` sits on one of the segment's two endpoints, to a hair. */
function atAnEnd(p: Point, a: Point, b: Point): boolean {
  return dist(p, a) < 1e-9 || dist(p, b) < 1e-9;
}

describe.each(CASES)('$name outlines', ({ pieces }) => {
  it('closes every piece without crossing itself, pinches aside', () => {
    for (const piece of pieces) {
      const ring = edges(piece.path);
      const n = ring.length;
      const folds: Point[] = [];
      for (let i = 0; i < n; i++) {
        // Neighbours legitimately share an endpoint — including the first and
        // last, which meet where the ring closes.
        for (let j = i + 2; j < (i === 0 ? n - 1 : n); j++) {
          const hit = segmentIntersect(ring[i]!.a, ring[i]!.b, ring[j]!.a, ring[j]!.b);
          if (hit === null) continue;
          if (atAnEnd(hit, ring[i]!.a, ring[i]!.b) && atAnEnd(hit, ring[j]!.a, ring[j]!.b)) continue;
          folds.push(hit);
        }
      }
      expect(folds, `${piece.label ?? piece.id} crosses itself`).toEqual([]);
    }
  });

  it('gives every piece positive area, which is clockwise winding in this y-down frame', () => {
    for (const piece of pieces) {
      expect(signedArea(piece.path), `${piece.label ?? piece.id} has non-positive area`).toBeGreaterThan(0);
    }
  });
});
