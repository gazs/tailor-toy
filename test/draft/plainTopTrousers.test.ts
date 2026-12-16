/**
 * The Plain-Top draft's own checks — what the generic suites do not cover.
 *
 * `inseams.test.ts` and `waistline.test.ts` are `describe.each` over every draft and
 * this one passes them saying nothing new, which is the point of them. What is here
 * is the one feature this draft has that no shared suite knows about: the **fish
 * dart**, and the fact that a fish is a hole in the piece rather than a notch in its
 * edge. Built as Diagram 3's single-ended dart, open at the waist, it is the wrong
 * shape — the tailor: *"dart is a fish the same as the other."*
 */

import { describe, expect, it } from 'vitest';
import {
  PLAIN_TOP_EXAMPLE_MEASURES,
  DART_WIDTH,
  draftPlainTopTrousers,
} from '../../src/draft/mtoc/plainTopTrousers';
import { draftPlainTopTrouserPieces } from '../../src/draft/mtoc/plainTopTrouserPieces';
import { edges, signedArea } from '../../src/geom/path';
import { dist } from '../../src/geom/vec';
import type { Point } from '../../src/geom/types';

const M = PLAIN_TOP_EXAMPLE_MEASURES;
const { points: P } = draftPlainTopTrousers(M);
const { pieces } = draftPlainTopTrouserPieces(M);

const underside = pieces.find((p) => p.label === 'underside')!;

/** A drafted point in the world space the finished pieces are handed back in. */
const world = (id: keyof typeof P): Point => ({ x: P[id].x, y: -P[id].y });

describe('the underside’s fish dart', () => {
  it('produces exactly two pieces, and no waistband — a plain top has none', () => {
    expect(pieces.map((p) => p.label)).toEqual(['topside', 'underside']);
  });

  it('runs the waist edge through G unbroken, with the dart hanging off it', () => {
    // The distinction between a fish and a notch, stated as geometry. A notch would
    // leave the edge with a gap in it — two cut corners half an inch apart that become
    // one stitch when the dart is closed. A fish closes to *nothing* at G, so the edge
    // passes through the single point G and sewing the dart up moves it not at all.
    //
    // Both ends of the lens are therefore on the edge in the degenerate sense of being
    // the same point: the ring visits G, goes round the lens, and returns to G.
    const ring = edges(underside.path);
    const visits = ring.filter((e) => dist(e.a, world('G')) < 1e-9).length;
    expect(visits).toBe(2);
  });

  it('takes the lens out of the piece rather than adding it', () => {
    // Traversed opposite to the outline, so its area subtracts. Rebuild the same ring
    // with the dart's four segments dropped and check the piece got smaller by the
    // lens's own area — a lens the ring ran the *same* way round would make the piece
    // bigger by that much, and would look identical on paper.
    const ring = edges(underside.path);
    const tip = world('G');
    const start = ring.findIndex((e) => dist(e.a, tip) < 1e-9);
    // The dart is the four straight segments between the ring's two visits to G.
    const dart = ring.slice(start, start + 4);
    expect(dart).toHaveLength(4);
    expect(dist(dart[3]!.b, tip)).toBeLessThan(1e-9);

    const lens = Math.abs(
      dart.reduce((sum, e) => sum + (e.a.x * e.b.y - e.b.x * e.a.y), 0) / 2,
    );
    // Two triangles on a common base of DART_WIDTH, together spanning G to H: the
    // area is half the width times the length however the widest point is placed
    // along it, which is why the 0.4289 inference moves the *shape* and not the size.
    expect(lens).toBeCloseTo((DART_WIDTH * dist(P['G'], P['H'])) / 2, 6);

    const withoutDart = [...ring.slice(0, start), ...ring.slice(start + 4)];
    const areaOf = (es: typeof ring): number =>
      Math.abs(es.reduce((sum, e) => sum + (e.a.x * e.b.y - e.b.x * e.a.y), 0) / 2);
    expect(areaOf(withoutDart) - Math.abs(signedArea(underside.path))).toBeCloseTo(lens, 6);
  });

  it('is widest between its two ends, not at either of them', () => {
    // What makes it a fish rather than a dart open at the edge. The widest station sits
    // 0.4289 of the way from G to H — CPG Diagram 1's own fraction, since MTOC names no
    // point there. Above centre, which is what "at the upper part of this line mark out
    // a ½in dart" asks for.
    const ring = edges(underside.path);
    const start = ring.findIndex((e) => dist(e.a, world('G')) < 1e-9);
    const widest = [ring[start]!.b, ring[start + 2]!.b];
    expect(dist(widest[0]!, widest[1]!)).toBeCloseTo(DART_WIDTH, 9);

    const along = (q: Point): number =>
      dist({ x: q.x, y: -q.y }, P['G']) / dist(P['G'], P['H']);
    for (const w of widest) expect(along(w)).toBeGreaterThan(0.35);
    for (const w of widest) expect(along(w)).toBeLessThan(0.5);
  });
});
