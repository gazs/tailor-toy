/**
 * The Tailor & Cutter's D.B. Reefer — 15 April 1938, p. 404.
 *
 * The page prints no waist measure and no chest ease, so the only arithmetic that can be
 * checked against something outside this draft is the girth convention: centre back to
 * the centre front, less the two turnings at the side seam and none at the centre back.
 * That is the tailor's own, and it is what `mtoc/loungeJacketPieces.ts#jacketEaseOf`
 * quotes for every other coat here — so the reefer's `½ Breast + 2¾` at `CF`, which is
 * MTOC's 22 to the letter, has to land on MTOC's chapter constant of body + 4½in.
 *
 * Nothing else in this file needs saying twice: the generic suites cover the rest.
 */

import { describe, expect, it } from 'vitest';

import { REEFER_EXAMPLE_MEASURES, REEFER_SEAM_ALLOWANCE } from '../../src/draft/tailorAndCutter/reeferMeasures';
import { draftReeferPieces, reeferEase } from '../../src/draft/tailorAndCutter/reeferPieces';
import { draftReeferSleevePieces } from '../../src/draft/tailorAndCutter/sleevePieces';
import { endTangent, startTangent } from '../../src/geom/path';
import { reeferBreaks } from '../../src/draft/tailorAndCutter/reeferJoins';
import { closestOnPath } from '../../src/geom/intersect';
import { cross, dir, dot, normalize } from '../../src/geom/vec';
import { edgeLength, runPointAtLength } from '../../src/geom/arclen';

const m = REEFER_EXAMPLE_MEASURES;

it.each([36, 38])('fairs the %i reefer through FH, FK and FW without hooking at the hem', breast => {
  const { points: p, edges } = draftReeferPieces({ ...m, breast });
  const side = edges['forepart side seam']!;
  expect(side.start).toEqual(p.FH);
  let x = p.FH.x;
  const length = edgeLength(side);
  for (let i = 1; i <= 100; i++) {
    const q = runPointAtLength(side.start, side.segments, length * i / 100);
    expect(q.x).toBeGreaterThanOrEqual(x - 1e-9);
    x = q.x;
  }
  for (const at of [p.FK, p.FW, p.FB]) {
    const i = side.segments.findIndex(s => s.to.x === at.x && s.to.y === at.y);
    expect(i).toBeGreaterThanOrEqual(0);
    const before = endTangent(side.start, side.segments.slice(0, i + 1));
    const after = startTangent(at, side.segments.slice(i + 1));
    expect(dot(normalize(before), normalize(after))).toBeCloseTo(1, 8);
  }
});

describe.each([36, 38])('1938 reefer, %i breast', breast => {
  const measures = { ...m, breast };
  const { points: p, edges, annotations } = draftReeferPieces(measures);

  it('marks both sides of the blade at the same level', () => {
    expect(p.BM.y).toBe(p.FB.y);
    expect(closestOnPath(edges['back side seam']!, p.BM).dist).toBeLessThan(1e-5);
    for (const at of [p.BM, p.FB]) {
      expect(annotations).toContainEqual(expect.objectContaining({
        kind: 'guide', role: 'marking', a: { x: at.x, y: -at.y },
      }));
    }
  });

  it('leans the waist darts towards one another and ends both on the pocket', () => {
    expect(p.D1T.x).toBeLessThan(p.D1P.x);
    expect(p.D2T.x).toBeGreaterThan(p.D2P.x);
    expect(p.D1A.y).toBeCloseTo(p.WC.y + 0.5);
    expect(p.D2A.y).toBe(p.WC.y);
    for (const tip of [p.D1P, p.D2P]) {
      expect(tip.x).toBeGreaterThan(p.PK1.x);
      expect(tip.x).toBeLessThan(p.PK2.x);
      expect(cross(dir(p.PK1, p.PK2), dir(p.PK1, tip))).toBeCloseTo(0, 8);
    }
  });

  it('carries the armhole across both seams', () => {
    const breaks = reeferBreaks(measures);
    expect(breaks.shoulderSeam).toBeCloseTo(0, 6);
    expect(breaks.sideSeam).toBeCloseTo(0, 6);
  });
});

describe('what the D.B. reefer finishes at', () => {
  it('gives the chapter constant of body + 4½in on the breast, because CF is ½ breast + 2¾', () => {
    const e = reeferEase(m);
    expect(e.breastFinished).toBeCloseTo(40.5, 10);
    expect(e.breastEase).toBeCloseTo(4.5, 10);
  });

  it('leaves a 35in waist — the half inch at the centre back, the inch between the side seams and the two darts, and nothing else', () => {
    const e = reeferEase(m);
    expect(e.waistSpans.map((s) => s.at)).toEqual([6.5, 12.75, -0.75, -0.5]);
    expect(e.waistFinished).toBeCloseTo(35, 10);
  });
});

/**
 * The two **steps** at the ends of the under sleeve's cap — MTOC's arrangement, asked for
 * by the tailor, on a page that draws no step at all. What they have to be is the seam they
 * stand for: a quarter of an inch, square to it, and the cap starting and finishing there.
 */
describe('the under sleeve\'s steps', () => {
  const { points: p, edges } = draftReeferSleevePieces();
  const A = REEFER_SEAM_ALLOWANCE;

  it('cuts ¼in at each end of the cap, on the bearing the page draws its V at', () => {
    expect(edgeLength(edges['under sleeve step at the hindarm']!)).toBeCloseTo(A, 10);
    expect(edgeLength(edges['under sleeve step at the forearm']!)).toBeCloseTo(A, 10);

    // Both kick out toward the head — the way the plate's own two V's point — and both lean
    // the same amount off the vertical they stand on.
    const bearing = (corner: 'U' | 'UF', step: 'SU' | 'SUF'): number => {
      const dx = p[step].x - p[corner].x;
      const dy = Math.abs(p[step].y - p[corner].y);
      return (Math.atan2(dx, dy) * 180) / Math.PI;
    };
    expect(bearing('U', 'SU')).toBeCloseTo(39, 6);
    expect(bearing('UF', 'SUF')).toBeCloseTo(39, 6);
  });

  it('runs the cap between them, so it is a quarter inch short of each corner', () => {
    const cap = edges['under sleeve cap']!;
    expect(cap.start).toEqual(p['SU']);
    expect(Math.hypot(p['U'].x - p['SU'].x, p['U'].y - p['SU'].y)).toBeCloseTo(A, 10);
    expect(Math.hypot(p['UF'].x - p['SUF'].x, p['UF'].y - p['SUF'].y)).toBeCloseTo(A, 10);
  });
});
