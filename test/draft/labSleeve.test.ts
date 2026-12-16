/**
 * The LAB sleeve's under half: the three marks it is read off, and the two things its head
 * was built to do — continue the top's cap across both seams, and come out at the page's
 * own "Back armhole + 1" without being told it.
 */

import { describe, expect, it } from 'vitest';

import { endTangent, flatten, startTangent } from '../../src/geom/path';
import { draftLabSleeve } from '../../src/draft/lab/sleeve';
import { draftLabSleevePieces, labSleeveChecks, labSleeveJoins } from '../../src/draft/lab/sleevePieces';

const { points: P, d: D } = draftLabSleeve();
const h = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(b.x - a.x, b.y - a.y);

describe('the under sleeve\'s marks', () => {
  it('puts 4X 1¼ back from 4 on the chord, so that 1 → 16X is the back armhole exactly', () => {
    expect(h(P['4'], P['4X'])).toBeCloseTo(1.25, 10);
    expect(h(P['1'], P['16X'])).toBeCloseTo(h(P['1'], P['4X']), 10);
    expect(h(P['1'], P['16X'])).toBeCloseTo(D.armhole.back, 10);
  });

  it('lands the corner 16X on the top\'s hindarm pivoted about 10, a shade beyond the back pitch line, with 15 on it', () => {
    expect(h(P['10'], P['16X'])).toBeCloseTo(h(P['10'], P['4']), 10);
    expect(P['16X'].x).toBeGreaterThan(P['2'].x);
    expect(P['15'].x).toBeCloseTo(P['2'].x, 10);
    expect(P['4'].y - P['16X'].y).toBeGreaterThan(1.4);
  });

  it('draws the notch as a V at 16X: a ¼in step to the apex 16, toward the head and into the sleeve, and a ¼in tick back to the hindarm produced', () => {
    expect(h(P['16X'], P['16'])).toBeCloseTo(0.25, 10);
    expect(h(P['16'], P['16N'])).toBeCloseTo(0.25, 10);
    // Toward the head is along the sleeve; into the sleeve is toward the forearm.
    expect(P['16'].x).toBeGreaterThan(P['16X'].x);
    expect(P['16'].y).toBeLessThan(P['16X'].y);
    // The tick's end is on the under hindarm's line produced: 16X, 16N and the hindarm's
    // end tangent are collinear, and 16 stands 0.25·sin39° inside that line.
    const { edges } = draftLabSleevePieces();
    const t = startTangent(edges['under hindarm']!.start, edges['under hindarm']!.segments);
    const cross = (a: Pt, b: Pt): number => a.x * b.y - a.y * b.x;
    const nx = { x: P['16N'].x - P['16X'].x, y: P['16N'].y - P['16X'].y };
    expect(Math.abs(cross(t, nx)) / Math.hypot(t.x, t.y) / Math.hypot(nx.x, nx.y)).toBeLessThan(1e-9);
    const ax = { x: P['16'].x - P['16X'].x, y: P['16'].y - P['16X'].y };
    expect(Math.abs(cross(t, ax)) / Math.hypot(t.x, t.y)).toBeCloseTo(0.25 * Math.sin((39 * Math.PI) / 180), 10);
  });
});

describe('the under sleeve\'s head', () => {
  it('continues the cap across both seams — 0.00° sewn and opened — and lies wholly on the hollow side of its chord', () => {
    const c = labSleeveChecks();
    expect(Math.abs(c.acrossForearmSeam)).toBeLessThan(1e-6);
    expect(Math.abs(c.acrossHindarmSeam)).toBeLessThan(1e-6);
    const head = draftLabSleevePieces().edges['under head']!;
    const a = P['1'];
    const b = P['16'];
    for (const q of flatten(head, 0.01)) {
      expect((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x)).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it('comes out within a quarter inch of "Back armhole + 1", a figure the construction was never given', () => {
    const c = labSleeveChecks();
    expect(c.underHeadWanted).toBeCloseTo(D.armhole.back + 1, 10);
    expect(Math.abs(c.underHead - c.underHeadWanted)).toBeLessThan(0.25);
  });

  it('cuts two pieces sharing the forearm, the hindarms meeting at 10, each cuff square to its own hindarm there and straight into 9', () => {
    const { pieces, edges } = draftLabSleevePieces();
    expect(pieces.map((p) => p.label)).toEqual(['topsleeve', 'undersleeve']);
    const uh = flatten(edges['under hindarm']!, 0.01);
    expect(uh[0]).toEqual(P['16X']);
    const last = uh[uh.length - 1]!;
    expect(last.x).toBeCloseTo(P['10'].x, 6);
    expect(last.y).toBeCloseTo(P['10'].y, 6);
    const cos = (a: Pt, b: Pt): number => Math.abs(a.x * b.x + a.y * b.y) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y));
    for (const [hindarm, hem] of [['hindarm', 'hem'], ['under hindarm', 'under hem']] as const) {
      const t = endTangent(edges[hindarm]!.start, edges[hindarm]!.segments);
      expect(cos(t, startTangent(edges[hem]!.start, edges[hem]!.segments))).toBeLessThan(1e-6);
      // ...and never bows INTO the sleeve: no point of it on the cap's side of the chord 10 -> 9
      // (walked 10 -> 9 the cap lies to the left, where the cross product is positive).
      const a = P['10'];
      const b = P['9'];
      for (const q of flatten(edges[hem]!, 0.01)) {
        expect((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x)).toBeLessThanOrEqual(1e-9);
      }
    }
  });

  it('reports both armscye joins at the head end, and the armhole carries straight across each — 0.00°', () => {
    const joins = labSleeveJoins();
    expect(Math.abs(joins.forearmSeam!.breakDeg!)).toBeLessThan(0.01);
    expect(Math.abs(joins.hindarmSeam!.breakDeg!)).toBeLessThan(0.01);
  });
});

describe('the top sleeve\'s head', () => {
  it('runs the tailor\'s shaper lay from 1 to 7 — a hollow leaving 1 steeply — and changes sign once, at 7', () => {
    const cap = draftLabSleevePieces().edges['cap']!;
    const leaves = startTangent(cap.start, cap.segments);
    const chord = Math.atan2(P['7'].y - P['1'].y, P['7'].x - P['1'].x);
    expect(Math.atan2(leaves.y, leaves.x)).toBeGreaterThan(chord + Math.PI / 6);
    // Curvature sign along the cubics: negative (the hollow) up to 7, positive after it, one change.
    const signs: number[] = [];
    let at = cap.start;
    for (const seg of cap.segments) {
      if (seg.kind !== 'cubic') { at = seg.to; continue; }
      for (let i = 1; i < 20; i++) {
        const t = i / 20;
        const d1 = bez1(at, seg.c1, seg.c2, seg.to, t);
        const d2 = bez2(at, seg.c1, seg.c2, seg.to, t);
        const speed = Math.hypot(d1.x, d1.y);
        const k = (d1.x * d2.y - d1.y * d2.x) / (speed * speed * speed);
        if (Math.abs(k) < 0.02) continue; // straighter than a 50in radius
        const sgn = Math.sign(k);
        if (signs.length === 0 || signs[signs.length - 1] !== sgn) signs.push(sgn);
      }
      at = seg.to;
    }
    expect(signs).toEqual([-1, 1]);
  });
});

type Pt = { x: number; y: number };
function bez1(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
    y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y),
  };
}
function bez2(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: 6 * u * (p2.x - 2 * p1.x + p0.x) + 6 * t * (p3.x - 2 * p2.x + p1.x),
    y: 6 * u * (p2.y - 2 * p1.y + p0.y) + 6 * t * (p3.y - 2 * p2.y + p1.y),
  };
}
