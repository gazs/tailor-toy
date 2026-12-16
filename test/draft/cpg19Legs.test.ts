import { describe, expect, it } from 'vitest';
import { flatten } from '../../src/geom/path';
import type { Point } from '../../src/geom/types';
import type { SeamRun } from '../../src/draft/seams';
import { CPG19_NORMAL_EXAMPLE_MEASURES } from '../../src/draft/cpg19/normalTrousers';
import { draftCpg19NormalTrouserPieces } from '../../src/draft/cpg19/normalTrouserPieces';
import { CPG19_PLEATED_EXAMPLE_MEASURES } from '../../src/draft/cpg19/pleatedTrousers';
import { draftCpg19PleatedPieces } from '../../src/draft/cpg19/pleatedTrouserPieces';
import { CPG19_CORPULENT_EXAMPLE_MEASURES } from '../../src/draft/cpg19/corpulentTrousers';
import { draftCpg19CorpulentPieces } from '../../src/draft/cpg19/corpulentTrouserPieces';
import { inseamEdges } from '../../src/draft/cpg19/normalTrouserPieces';
import { buildCpg19NormalSeatSeam, FALL_AT_SEAT_LINE_DRAWN, SEAT_DIAGONAL_DRAWN } from '../../src/draft/cpg19/normalSeatSeam';

/**
 * The tailor's rule on the stick-drawn stretches, held for the 19th edition's
 * three drafts the same way each 17th-edition draft holds it in its own file:
 * the seam leaves the knee along the continued below-knee rule — never bowing
 * inward at it — and the hollow develops only above. At one inch above the knee
 * the run stands no more than a small allowance inside the rule.
 */
const DRAFTS: readonly {
  name: string;
  legs: readonly { run: SeamRun<string>; knee: Point; hem: Point }[];
}[] = [
  (() => {
    const { seams, points } = draftCpg19NormalTrouserPieces(CPG19_NORMAL_EXAMPLE_MEASURES);
    return {
      name: 'cpg19 normal',
      legs: [
        { run: seams['topside inseam']!, knee: points['14'], hem: points['12'] },
        { run: seams['underside inseam']!, knee: points['17'], hem: points['18'] },
      ],
    };
  })(),
  (() => {
    const { seams, points } = draftCpg19PleatedPieces(CPG19_PLEATED_EXAMPLE_MEASURES);
    return {
      name: 'cpg19 pleated',
      legs: [
        { run: seams['topside inseam']!, knee: points['11'], hem: points['9'] },
        { run: seams['underside inseam']!, knee: points['27'], hem: points['28'] },
      ],
    };
  })(),
  (() => {
    const { seams, points } = draftCpg19CorpulentPieces(CPG19_CORPULENT_EXAMPLE_MEASURES);
    return {
      name: 'cpg19 corpulent',
      legs: [
        { run: seams['topside inseam']!, knee: points['18'], hem: points['16'] },
        { run: seams['underside inseam']!, knee: points['32'], hem: points['33'] },
      ],
    };
  })(),
];

describe.each(DRAFTS)('$name leg seams', ({ legs }) => {
  it('never bows inward at the knee', () => {
    for (const { run, knee, hem } of legs) {
      const rule = { x: knee.x - hem.x, y: knee.y - hem.y };
      const n = Math.hypot(rule.x, rule.y);
      const dir = { x: rule.x / n, y: rule.y / n };
      const pts = flatten({ start: knee, segments: run.stretches[1]!.segments });
      let acc = 0;
      let q = pts[0]!;
      for (let i = 1; i < pts.length && acc < 1; i++) {
        acc += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
        q = pts[i]!;
      }
      // Signed offset off the continued rule; positive is toward the crease
      // (crease side is +x, the rule runs upward) — the inward side.
      const rel = { x: q.x - knee.x, y: q.y - knee.y };
      const inward = -(dir.x * rel.y - dir.y * rel.x);
      expect(inward).toBeLessThan(0.06);
    }
  });
});

describe('cpg19 normal seat seam, at the fly', () => {
  const built = draftCpg19NormalTrouserPieces(CPG19_NORMAL_EXAMPLE_MEASURES);
  const P = built.points as Record<string, Point>;
  const seam = buildCpg19NormalSeatSeam(built.points, inseamEdges(built.points, built.seams));

  const cubicCurv = (c: { p0: Point; c1: Point; c2: Point; p3: Point }, t: number): number => {
    const mt = 1 - t;
    const d1 = {
      x: 3 * ((c.c1.x - c.p0.x) * mt * mt + 2 * (c.c2.x - c.c1.x) * mt * t + (c.p3.x - c.c2.x) * t * t),
      y: 3 * ((c.c1.y - c.p0.y) * mt * mt + 2 * (c.c2.y - c.c1.y) * mt * t + (c.p3.y - c.c2.y) * t * t),
    };
    const d2 = {
      x: 6 * ((c.c2.x - 2 * c.c1.x + c.p0.x) * mt + (c.p3.x - 2 * c.c2.x + c.c1.x) * t),
      y: 6 * ((c.c2.y - 2 * c.c1.y + c.p0.y) * mt + (c.p3.y - 2 * c.c2.y + c.c1.y) * t),
    };
    return (d1.x * d2.y - d1.y * d2.x) / Math.hypot(d1.x, d1.y) ** 3;
  };

  it('runs one sweep from the fork to A and dies to nothing at the tangent point', () => {
    // A is a stated tangent point on the straight front edge, so the fall must
    // arrive with its bend spent — `dieIntoTheLine` makes the end curvature zero
    // by construction — and must not reverse its bend on the way (the wobble the
    // tailor sent this seam back for: the one-span build crossed to −0.03 and
    // back over its last inch).
    let p0 = seam.topside.start;
    const signs = new Set<number>();
    let kAtA = Infinity;
    for (const seg of seam.topside.segments) {
      if (seg.kind !== 'cubic') break;
      const c = { p0, c1: seg.c1, c2: seg.c2, p3: seg.to };
      for (let t = 0; t <= 1.0001; t += 0.02) {
        const k = cubicCurv(c, Math.min(1, t));
        if (Math.abs(k) > 0.004) signs.add(Math.sign(k));
        kAtA = k;
      }
      p0 = seg.to;
    }
    expect(signs.size).toBe(1);
    expect(Math.abs(kAtA)).toBeLessThan(1e-9);
  });

  it('stands off the fly line at the seat line by the drawn span, without a knot there', () => {
    // The engraving\'s dashed fall stands 0.42in off the front edge where it
    // crosses the seat line. Like the 17th edition\'s miss at 3, the figure
    // EMERGES from the bearings, the diagonal waypoint and the die-off — checked
    // loosely as a drawn span rather than forced through a knot.
    const pts = flatten(seam.topside);
    let atSeatLine = pts[0]!;
    for (const q of pts) if (Math.abs(q.y - P['3']!.y) < Math.abs(atSeatLine.y - P['3']!.y)) atSeatLine = q;
    expect(Math.abs(-atSeatLine.x - FALL_AT_SEAT_LINE_DRAWN)).toBeLessThan(0.16);
  });
});

describe('cpg19 normal seat seam, from 16', () => {
  it('sweeps monotonously upward from the fork to where it meets the seat-angle line', () => {
    // The tailor's rule, given twice: from 16 the curve turns one way the whole
    // way — no stumble, no flat spot. The run is ONE fair sweep of the shaper
    // (no waypoint: forced through the drawn diagonal depth the stretch went
    // flat at the knot), so the bearing must never regress on the way up.
    const built = draftCpg19NormalTrouserPieces(CPG19_NORMAL_EXAMPLE_MEASURES);
    const seam = buildCpg19NormalSeatSeam(built.points, inseamEdges(built.points, built.seams));
    const pts = flatten(seam.underside, 1e-4).reverse(); // walk up from 16
    let s = 0;
    let last: number | null = null;
    for (let i = 1; i < pts.length && s < 6.1; i++) {
      const a = pts[i - 1]!, q = pts[i]!;
      const seg = Math.hypot(q.x - a.x, q.y - a.y);
      s += seg;
      if (seg < 1e-6) continue;
      const bearing = (Math.atan2(q.y - a.y, q.x - a.x) * 180) / Math.PI;
      if (last !== null) expect(bearing).toBeGreaterThanOrEqual(last - 0.05);
      last = bearing;
    }
  });

  it('crosses the crotch-corner diagonal where the plate allows', () => {
    // The fly's crossing is a waypoint, so it is exact. It is 1¾ and not the
    // chapter's printed 1½ nor this plate's drawn 1.84: the tailor's rule is that
    // the crossing may sit further out than the printed figure so long as the run
    // is roughly symmetrical either side of it, and below 1¾ it is not — it bends
    // both ways. The seat's crossing is NOT a waypoint: one fair sweep, crossing
    // the inseam 4° off square (the tailor's
    // loosening — `CPG19_FORK_SKEW`), reaches 2.47 of the ink's
    // 2.56-wide-centre — within the plate's own honesty (0.19in-wide ink,
    // 0.16in frame residuals) — and the fairness rule outranks the rest.
    // Pinned so a change to the sweep moves this test and says so.
    const built = draftCpg19NormalTrouserPieces(CPG19_NORMAL_EXAMPLE_MEASURES);
    const seam = buildCpg19NormalSeatSeam(built.points, inseamEdges(built.points, built.seams));
    const d = { x: -Math.SQRT1_2, y: Math.SQRT1_2 };
    const off = (q: Point): number => q.x * d.y - q.y * d.x;
    const depthOf = (pts: readonly Point[]): number => {
      let depth = NaN;
      for (let i = 1; i < pts.length; i++) {
        if (Math.sign(off(pts[i - 1]!)) !== Math.sign(off(pts[i]!))) {
          const t = Math.abs(off(pts[i - 1]!)) / (Math.abs(off(pts[i - 1]!)) + Math.abs(off(pts[i]!)));
          const q = { x: pts[i - 1]!.x + (pts[i]!.x - pts[i - 1]!.x) * t, y: pts[i - 1]!.y + (pts[i]!.y - pts[i - 1]!.y) * t };
          const along = q.x * d.x + q.y * d.y;
          if (along > 0) depth = along;
        }
      }
      return depth;
    };
    expect(depthOf(flatten(seam.topside))).toBeCloseTo(1.75, 2);
    expect(depthOf(flatten(seam.underside))).toBeCloseTo(2.47, 1);
    expect(Math.abs(depthOf(flatten(seam.underside)) - SEAT_DIAGONAL_DRAWN)).toBeLessThan(0.15);
  });
});
