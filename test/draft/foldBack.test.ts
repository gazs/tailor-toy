/**
 * Cloth folded back on itself.
 *
 * The property under test is physical, not arithmetic: **the folded cloth lies
 * flat against what it covers**. Stated as geometry, the folded edge at depth
 * `d` is the parent edge at height `h(d)` — so the two coincide once folded, and
 * there is nothing to bunch or gape. Everything else here is a way of catching a
 * sign error in that.
 *
 * The drafts these serve work y-up, and so do the fixtures: `at` is the fold
 * point, the parent edge runs up from it, and depth is downward.
 */

import { describe, expect, it } from 'vitest';
import { foldBack, foldBackDepth, unfold } from '../../src/draft/foldBack';
import { closestOnPath } from '../../src/geom/intersect';
import { apply, reflectAcross } from '../../src/geom/mat';
import { crossingY } from '../../src/geom/split';
import { pointAt } from '../../src/geom/path';
import type { Path, Point } from '../../src/geom/types';

/** Diagram 3's breakdown: two folds of 1¾in and a 1in inlay. */
const TURN_UP = [1.75, 1.75, 1];

const AT: Point = { x: 5, y: 0 };

/**
 * A straight parent edge leaning `k` inches out per inch of rise — a leg seam.
 * Long enough that no band runs off the end of it.
 */
const straight = (k: number): Path => ({
  start: { ...AT },
  segments: [{ kind: 'line', to: { x: AT.x + k * 20, y: AT.y + 20 } }],
});

/** A curved parent edge. Nothing in the construction cares, and this proves it. */
const curved: Path = {
  start: { ...AT },
  segments: [{ kind: 'cubic', c1: { x: 5.9, y: 4 }, c2: { x: 4.2, y: 13 }, to: { x: 6, y: 20 } }],
};

/** Where a run sits at a given height. */
function xAtHeight(edge: Path, h: number): number {
  const loc = crossingY(edge, AT.y + h);
  if (loc === null) throw new Error(`the fixture edge does not reach ${h}in`);
  return pointAt(edge, loc).x;
}

/** Where the folded edge sits at a given depth, walking the bands in order. */
function xAtDepth(folded: readonly Path[], d: number): number {
  for (const band of folded) {
    const loc = crossingY(band, AT.y - d);
    if (loc !== null) return pointAt(band, loc).x;
  }
  throw new Error(`the folded edge does not reach ${d}in deep`);
}

describe('folding cloth back on itself', () => {
  describe.each([
    { name: 'a leg seam leaning out', edge: straight(0.045454545454545456) },
    { name: 'a leg seam leaning in', edge: straight(-0.045454545454545456) },
    { name: 'a curved edge', edge: curved },
  ])('$name', ({ edge }) => {
    const folded = foldBack(edge, TURN_UP);

    it('lies flat: at every depth it is the parent edge at the unfolded height', () => {
      // The headline. 200 samples across the whole turn-up, and every one of
      // them is where the cloth it covers actually is. Exact by construction —
      // reflection is exact, and `applyToPath` maps a cubic control net exactly
      // — so the tolerance is 1e-9 rather than a fitted one.
      for (let i = 0; i <= 200; i++) {
        const d = (foldBackDepth(TURN_UP) * i) / 200;
        expect(xAtDepth(folded.bands, d) - xAtHeight(edge, unfold(TURN_UP, d))).toBeCloseTo(0, 9);
      }
    });

    it('puts every band back on the parent edge when reflected back through its folds', () => {
      // The same property from the other side, and deliberately not sharing the
      // implementation's arithmetic: undo the reflections by hand and the cloth
      // should land on the edge it came off.
      folded.bands.forEach((band, i) => {
        let p = pointAt(band, { segIndex: 0, t: 0.5 });
        for (let k = i; k >= 0; k--) {
          const y = AT.y - TURN_UP.slice(0, k).reduce((a, b) => a + b, 0);
          p = apply(reflectAcross({ x: 0, y }, { x: 1, y }), p);
        }
        expect(closestOnPath(edge, p).dist).toBeLessThan(1e-9);
      });
    });

    it('meets itself at every crease', () => {
      folded.bands.forEach((band, i) => {
        if (i === 0) return;
        const prev = folded.bands[i - 1]!;
        const end = prev.segments[prev.segments.length - 1]!.to;
        expect(end.x).toBeCloseTo(band.start.x, 12);
        expect(end.y).toBeCloseTo(band.start.y, 12);
      });
    });

    it('only ever goes deeper, never back up', () => {
      let y = AT.y;
      for (const band of folded.bands) {
        for (const seg of band.segments) {
          expect(seg.to.y).toBeLessThan(y + 1e-12);
          y = seg.to.y;
        }
      }
      expect(y).toBeCloseTo(AT.y - foldBackDepth(TURN_UP), 9);
    });

    it('puts its creases at the fold depths, the first being the fold point itself', () => {
      // Three folds, at 0, 1¾ and 3½. The raw edge at 4½ is a cut edge, not a
      // fold: the finished trouser does not turn there.
      //
      // Close-to rather than exact: on a curved edge the crease height is found
      // by bisection, which lands within about 1e-15 rather than on the nose. On
      // a straight edge it is exact, and asserting so per-fixture would be
      // pinning the solver rather than the geometry.
      const depths = folded.creases.map((c) => AT.y - c.y);
      [0, 1.75, 3.5].forEach((d, i) => expect(depths[i]!).toBeCloseTo(d, 12));
      expect(folded.creases[0]).toEqual(AT);
    });

    it('brings the second crease back to the fold point x, exactly', () => {
      // A reflection of a reflection is a translation, so band 2 is a *copy* of
      // the parent edge rather than a mirror of it, and with 1¾ + 1¾ the cloth
      // has walked up the leg and back down to where it started.
      expect(folded.creases[2]!.x).toBeCloseTo(AT.x, 12);
    });
  });

  it('reports the heights the cloth reaches, turning at each fold', () => {
    expect(foldBack(straight(0.05), TURN_UP).heights).toEqual([0, 1.75, 0, 1]);
  });

  it('handles a breakdown that never returns to the fold point', () => {
    // 1¾ + 1¾ brings the cloth back to 0, which makes every band of Diagram 3's
    // turn-up start at the fold point — a fact about *those figures*, not about
    // folding. 2 + 1 + 1 runs 0 -> 2 -> 1 -> 2, and bands 2 and 3 span stretches
    // of the leg that do not touch the fold point at all. An implementation that
    // took "the edge from the fold point up to this band's depth" passes the
    // turn-up and fails here.
    const bands = [2, 1, 1];
    const edge = straight(0.05);
    const folded = foldBack(edge, bands);
    expect(folded.heights).toEqual([0, 2, 1, 2]);
    for (let i = 0; i <= 100; i++) {
      const d = (4 * i) / 100;
      expect(xAtDepth(folded.bands, d) - xAtHeight(edge, unfold(bands, d))).toBeCloseTo(0, 9);
    }
  });

  it('refuses a fold deeper than the cloth above it', () => {
    // 1 up, then 2 down would put the second band below the fold point, which is
    // cloth that is not there.
    expect(() => foldBack(straight(0.05), [1, 2, 1])).toThrow(/only 1in of cloth lies above it/);
  });

  it('refuses an edge too short to fold onto', () => {
    const stub: Path = { start: { ...AT }, segments: [{ kind: 'line', to: { x: 5.1, y: 1 } }] };
    expect(() => foldBack(stub, TURN_UP)).toThrow(/nothing for band 1 to lie against/);
  });

  it('refuses a breakdown with no folds, or a fold that takes no cloth', () => {
    expect(() => foldBack(straight(0.05), [])).toThrow(/nothing to fold back/);
    expect(() => foldBack(straight(0.05), [1.75, 0, 1])).toThrow(/a fold takes cloth/);
  });

  it('adds up to what the book states', () => {
    expect(foldBackDepth(TURN_UP)).toBe(4.5);
  });
});
