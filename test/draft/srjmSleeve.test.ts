/**
 * The SRJM two-piece sleeve's own checks: that it is measured on the coat it belongs to,
 * that the cuff and crown come out as the handout's arithmetic says, and the cap ease —
 * a figure the handout says to "double check" and never states.
 */

import { describe, expect, it } from 'vitest';

import { flatten } from '../../src/geom/path';
import { draftSrjmJacket } from '../../src/draft/srjm/jacket';
import { srjmScyeLength } from '../../src/draft/srjm/jacketPieces';
import { draftSrjmSleeve } from '../../src/draft/srjm/sleeve';
import { SRJM_SLEEVE_EXAMPLE_MEASURES } from '../../src/draft/srjm/sleeveMeasures';
import { draftSrjmSleevePieces, srjmSleeveCapEase } from '../../src/draft/srjm/sleevePieces';

const M = SRJM_SLEEVE_EXAMPLE_MEASURES;
const { points: P, derived: D } = draftSrjmSleeve(M);
const C = draftSrjmJacket(M).points;

describe('the sleeve is measured on its own coat', () => {
  it('takes 0 → 2 from the coat\'s 12 → 13 and 0 → 3 from a third of its armhole plus a seam', () => {
    expect(P['2'].y).toBeCloseTo(C['13'].y - C['1'].y, 10);
    expect(P['3'].y).toBeCloseTo(srjmScyeLength(M).total / 3 + 0.375, 10);
  });

  it('swings the front armhole from 1 to 4 and the back armhole plus ¾ and a seam from 4 to 5', () => {
    expect(Math.hypot(P['4'].x - P['1'].x, P['4'].y - P['1'].y)).toBeCloseTo(D.frontArmhole, 10);
    expect(Math.hypot(P['5'].x - P['4'].x, P['5'].y - P['4'].y)).toBeCloseTo(D.backArmhole + 0.75 + 0.375, 10);
    expect(P['4'].x).toBeLessThan(0);
    expect(P['5'].x).toBeLessThan(P['4'].x);
  });

  it('shapes the under sleeve\'s head with the coat\'s underarm curve, scaled between 18 and 6', () => {
    const head = draftSrjmSleevePieces(M).edges['under sleeve head']!;
    const pts = flatten(head, 0.01);
    const last = pts[pts.length - 1]!;
    expect(pts[0]).toEqual(P['18']);
    expect(last.x).toBeCloseTo(P['6'].x, 6);
    expect(last.y).toBeCloseTo(P['6'].y, 6);
    // One scoop: never above the chord 18 → 6, and level into 6 as the coat's is into 37.
    for (const q of pts) {
      const t = (q.x - P['18'].x) / (P['6'].x - P['18'].x);
      expect(q.y).toBeLessThanOrEqual(P['18'].y + t * (P['6'].y - P['18'].y) + 1e-9);
    }
    const before = pts[pts.length - 2]!;
    expect(Math.abs(last.y - before.y) / Math.abs(last.x - before.x)).toBeLessThan(0.15);
  });
});

describe('the cuff and the elbow', () => {
  it('makes 13 → 14 half the cuff plus ⅜, with 10 between them', () => {
    expect(P['14'].x - P['13'].x).toBeCloseTo(M.cuff / 2 + 0.375, 10);
    expect(P['10'].x).toBeGreaterThan(P['13'].x);
    expect(P['10'].x).toBeLessThan(P['14'].x);
    expect(P['10'].y).toBeCloseTo(P['4'].y - (M.sleeveLength - 0.375), 10);
  });

  it('insets the under sleeve\'s hindarm 1, 1½ and 2in inside the top\'s', () => {
    expect(P['12'].x - P['13'].x).toBeCloseTo(1, 10);
    expect(P['17'].x - P['16'].x).toBeCloseTo(1.5, 10);
    expect(P['18'].x - P['5'].x).toBeCloseTo(2, 10);
    expect(P['16'].x - P['15'].x).toBeCloseTo(-1, 10);
  });
});

describe('the cap', () => {
  it('builds two pieces, and the two heads together stand 18–19% over the coat\'s drafted armhole', () => {
    expect(draftSrjmSleevePieces(M).pieces.map((p) => p.label)).toEqual(['topsleeve', 'undersleeve']);
    // The handout's own construction against its own armhole, cut line to cut line; the
    // open list says there is nothing on the page to check it against.
    const ease = srjmSleeveCapEase(M);
    expect(ease.easePercent).toBeGreaterThan(17);
    expect(ease.easePercent).toBeLessThan(20);
  });
});
