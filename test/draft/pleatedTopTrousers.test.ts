/**
 * What only the Pleated-Top draft has to answer for — its siblings' shared
 * behaviour is covered by the generic suites (`inseams`, `waistline`,
 * `outlines`), and this file pins the readings the tailor ruled on directly.
 */

import { describe, expect, it } from 'vitest';
import {
  PLEATED_TOP_EXAMPLE_MEASURES,
  bandEndGeometry,
  BAND_FINISHED_WIDTH,
  BAND_DEPTH,
  draftPleatedTopTrousers,
} from '../../src/draft/mtoc/pleatedTopTrousers';
import { draftPleatedTopTrouserPieces, waistCrossingEdges } from '../../src/draft/mtoc/pleatedTopTrouserPieces';
import { dist } from '../../src/geom/vec';
import type { Point, Segment } from '../../src/geom/types';

const { points, seams } = draftPleatedTopTrouserPieces(PLEATED_TOP_EXAMPLE_MEASURES);

/** Signed-curvature sign flips along a cubic, sampled densely. */
function inflections(from: Point, seg: Extract<Segment, { kind: 'cubic' }>): number {
  let prev = 0;
  let flips = 0;
  for (let i = 0; i <= 128; i++) {
    const t = i / 128;
    const u = 1 - t;
    const d1 = {
      x: 3 * u * u * (seg.c1.x - from.x) + 6 * u * t * (seg.c2.x - seg.c1.x) + 3 * t * t * (seg.to.x - seg.c2.x),
      y: 3 * u * u * (seg.c1.y - from.y) + 6 * u * t * (seg.c2.y - seg.c1.y) + 3 * t * t * (seg.to.y - seg.c2.y),
    };
    const d2 = {
      x: 6 * u * (seg.c2.x - 2 * seg.c1.x + from.x) + 6 * t * (seg.to.x - 2 * seg.c2.x + seg.c1.x),
      y: 6 * u * (seg.c2.y - 2 * seg.c1.y + from.y) + 6 * t * (seg.to.y - 2 * seg.c2.y + seg.c1.y),
    };
    const cross = d1.x * d2.y - d1.y * d2.x;
    const sign = Math.abs(cross) < 1e-9 ? 0 : Math.sign(cross);
    if (sign !== 0 && prev !== 0 && sign !== prev) flips++;
    if (sign !== 0) prev = sign;
  }
  return flips;
}

describe('the braces top', () => {
  it('hollows H-to-22 in one bow, with no inflection — "just don\'t make it wavy"', () => {
    // The tailor's instruction, verbatim, after seeing the first attempt S. The
    // hollow can bow once to carry the waistline smoothly across the side seam;
    // it may not wave. The single bend is bought by the dart's truing (the flat
    // edge departs H rotated by the dart's own apex angle) and held by the
    // half-span handles — see `undersideWaistEdge`.
    const leaving = waistCrossingEdges(points, seams).leaving;
    let from = leaving.start;
    let cubics = 0;
    for (const seg of leaving.segments) {
      if (seg.kind === 'cubic') {
        expect(inflections(from, seg), 'the hollow inflects').toBe(0);
        cubics++;
      }
      from = seg.to;
    }
    expect(cubics).toBeGreaterThan(0);
  });
});

describe('the waistband', () => {
  const wb = draftPleatedTopTrousers(PLEATED_TOP_EXAMPLE_MEASURES).points;

  it('holds the right angle at 5, between the far edge\'s arrival and the end', () => {
    // "when it reaches 5 it is a right angle to the 5-2 line" — exact by
    // construction, both directions coming from `bandEndGeometry`.
    const { toward5, arrivalAt5 } = bandEndGeometry(wb['wb0'], wb['wb1']);
    expect(toward5.x * arrivalAt5.x + toward5.y * arrivalAt5.y).toBeCloseTo(0, 9);
  });

  it('makes the sprung end smaller than the 0-end, as the tailor expected', () => {
    // "i expect 2-5 is a bit smaller than O-4" — 1¾in against 2¼in.
    expect(dist(wb['wb2'], wb['wb5'])).toBeCloseTo(BAND_FINISHED_WIDTH, 9);
    expect(dist(wb['wb0'], wb['wb4'])).toBeCloseTo(BAND_DEPTH, 9);
    expect(dist(wb['wb2'], wb['wb5'])).toBeLessThan(dist(wb['wb0'], wb['wb4']));
  });

  it('stands 2 square off 1, half an inch out of the 0–1 line', () => {
    // The two printed ½s resolving together: "2 from 1 is ½″" the distance,
    // "sprung out ½″ beyond the level of 1" the offset.
    expect(dist(wb['wb1'], wb['wb2'])).toBeCloseTo(0.5, 9);
    expect(wb['wb2'].x).toBeCloseTo(wb['wb1'].x, 9);
  });
});
