/**
 * The SRJM two-piece sleeve's own checks: that it is measured on the coat it belongs to,
 * that the cuff and crown come out as the handout's arithmetic says, and the cap ease —
 * a figure the handout says to "double check" and never states.
 */

import { describe, expect, it } from 'vitest';

import { dist } from '../../src/draft/bookGeometry';
import { runPointAtLength } from '../../src/geom/arclen';
import { breakDeg, carriedAcross } from '../../src/draft/joins';
import { endTangent, flatten, reverseRun, startTangent } from '../../src/geom/path';
import { draftSrjmJacket } from '../../src/draft/srjm/jacket';
import { srjmScyeLength } from '../../src/draft/srjm/jacketPieces';
import { sewingLine } from '../../src/draft/allowances';
import { SRJM_SLEEVE_EXAMPLE_MEASURES } from '../../src/draft/srjm/sleeveMeasures';
import { draftSrjmSleevePieces, sewnUnderSleeve, srjmSleeveCapEase, srjmSleeveJoins, srjmSleeveWalk } from '../../src/draft/srjm/sleevePieces';

const M = SRJM_SLEEVE_EXAMPLE_MEASURES;
const { points: P, derived: D } = draftSrjmSleevePieces(M);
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

  it('keeps both steps net with no stray extensions', () => {
    const { annotations, edges, rings } = draftSrjmSleevePieces(M);
    expect(rings.undersleeve!.stretches.map(s => s.by)).toEqual([0, 0.375, 0, 0.375, 0, 0.375]);
    const pitch = sewingLine(rings.topsleeve!).start;
    expect(sewnUnderSleeve(rings.undersleeve!).head.start.y).toBeCloseTo(pitch.y, 3);
    expect(P['18S'].y).toBeGreaterThan(P['18'].y);
    expect(P['18S'].x).toBeGreaterThan(P['18'].x);
    expect(edges['under hindarm notch']!.segments[0]!.to).toEqual(P['18S']);
    expect(annotations).not.toContainEqual(expect.objectContaining({
      role: 'marking', a: { x: P['18S'].x, y: -P['18S'].y },
    }));
  });

  it('separates FA (6) from UF (0) and carries the upper cap into SUF', () => {
    const { edges } = draftSrjmSleevePieces(M);
    expect(edges['top sleeve forearm']!.start).toEqual(P['6']);
    expect(dist(edges['top sleeve head']!.segments.at(-1)!.to, P['6'])).toBeLessThan(1e-9);
    expect(edges['under sleeve forearm']!.start).toEqual(P['0']);
    expect(edges['under forearm step']!.start).toEqual(P.SUF);
    expect(edges['under forearm step']!.segments[0]!.to).toEqual(P['0']);
    expect(dist(P.SUF, P['0'])).toBeCloseTo(0.375, 9);
    expect(P.SUF.x).toBeLessThan(P['0'].x);
    expect(P.SUF.y).toBeGreaterThan(P['0'].y);
    expect(dist(P.E, P.EU)).toBeCloseTo(0.5, 9);
    expect(dist(P['14'], P.UH)).toBeCloseTo(0.5, 9);
    expect(srjmSleeveJoins(M).forearmSeam!.breakDeg).toBeCloseTo(0, 7);
  });

  it('runs from 5 through both offsets and carries the crown across the hindarm', () => {
    const { edges } = draftSrjmSleevePieces(M);
    const head = edges['top sleeve head']!, under = edges['under sleeve head']!;
    expect(head.start).toEqual(P['5']);
    expect(dist(runPointAtLength(head.start, head.segments, 0.375), P['9'])).toBeLessThan(1e-8);
    for (const mark of ['7', '4', '8'] as const) {
      expect(head.segments.some(s => dist(s.to, P[mark]) < 1e-8)).toBe(true);
    }
    const topBack = edges['top sleeve hindarm']!, underBack = edges['under sleeve hindarm']!;
    expect(dist(topBack.segments.at(-1)!.to, head.start)).toBeLessThan(1e-9);
    const reverse = (v: { x: number; y: number }) => ({ x: -v.x, y: -v.y });
    const carried = carriedAcross(
      reverse(startTangent(head.start, head.segments)),
      reverse(endTangent(topBack.start, topBack.segments)),
      reverse(endTangent(underBack.start, underBack.segments)),
    );
    expect(breakDeg(carried, startTangent(under.start, under.segments))).toBeCloseTo(0, 7);
  });

  it('keeps the true-size sidebody sweep up to the turn into SUF', () => {
    const head = draftSrjmSleevePieces(M).edges['under sleeve head']!;
    const guide = reverseRun({ start: D.underarm.start, segments: [...D.underarm.segments] });
    const actual = reverseRun({ start: head.start, segments: head.segments.slice(0, -1) });
    for (const length of [0.5, 1, 2]) {
      const q = runPointAtLength(guide.start, guide.segments, length + 0.75);
      const r = runPointAtLength(actual.start, actual.segments, length);
      expect(r.x - P['0'].x).toBeCloseTo(q.x - guide.start.x, 5);
      expect(r.y - P['0'].y).toBeCloseTo(q.y - guide.start.y, 5);
    }
    const pts = flatten(head, 0.01);
    const last = pts[pts.length - 1]!;
    expect(pts[0]).toEqual(P['18S']);
    expect(last).toEqual(P.SUF);
    const before = pts[pts.length - 2]!;
    expect(last.y).toBeGreaterThan(before.y);
  });
});

describe('the cuff and the elbow', () => {
  it('squares the cuff to 4 → 10 and places 14 on the dotted line from 6', () => {
    const a = P['4'], b = P['10'], c = P['14'];
    expect(b.x).toBeGreaterThan(a.x);
    expect(P['6'].x - P['0'].x).toBeCloseTo(0.5, 10);
    expect(P['6'].y).toBe(P['0'].y);
    expect(c.x).toBeCloseTo(P['6'].x, 10);
    expect(dist(a, b)).toBeCloseTo(M.sleeveLength - 0.375, 10);
    expect((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y)).toBeCloseTo(0, 10);
    expect(dist(b, c)).toBeCloseTo(0.375, 10);
    expect(dist(P['13'], b)).toBeCloseTo(M.cuff / 2, 10);
    expect(dist(P['13'], c)).toBeCloseTo(M.cuff / 2 + 0.375, 10);
    expect(P['11'].y).toBeCloseTo((P['1'].y + b.y) / 2, 10);
    expect(P['11'].x - P.E.x).toBeCloseTo(0.5, 10);
    expect(P.E.x).toBeCloseTo(P['0'].x, 10);
  });

  it('insets the under sleeve hindarm 1, 1½ and 2in inside the top', () => {
    expect(dist(P['12'], P['13'])).toBeCloseTo(1, 10);
    expect(dist(P['12'], P['14'])).toBeCloseTo(6, 10);
    expect(P['17'].x - P['16'].x).toBeCloseTo(1.5, 10);
    expect(P['18'].x - P['5'].x).toBeCloseTo(2, 10);
    expect(P['16'].x - P['15'].x).toBeCloseTo(-1, 10);
  });
});

describe('the cap', () => {
  it('builds two pieces, and checks both cut edges', () => {
    expect(draftSrjmSleevePieces(M).pieces.map((p) => p.label)).toEqual(['topsleeve', 'undersleeve']);
    // The handout's own construction against its own armhole, cut line to cut line; the
    // open list says there is nothing on the page to check it against.
    const ease = srjmSleeveCapEase(M);
    expect(ease.easePercent).toBeCloseTo(14.104, 2);
  });

  it('walks both seams and splits sewn ease at the shoulder and pitches', () => {
    const w = srjmSleeveWalk(M);
    // From the net cuff to the intersection of the two ⅜in sewing lines.
    expect(w.hindarm.top).toBeCloseTo(23.186, 2);
    expect(w.hindarm.under).toBeCloseTo(w.hindarm.top, 3);
    expect(w.forearm.top).toBeCloseTo(16.738, 2);
    expect(w.forearm.under).toBeCloseTo(w.forearm.top, 3);
    expect(w.cap).toBeCloseTo(21.643, 2);
    expect(w.armhole).toBeCloseTo(20.381, 2);
    expect(w.frontEase).toBeCloseTo(0.254, 2);
    expect(w.backEase).toBeCloseTo(1.010, 2);
    expect(w.underEase).toBeCloseTo(-0.002, 2);
    expect(w.frontEase + w.backEase + w.underEase).toBeCloseTo(w.cap - w.armhole, 8);
  });
});
