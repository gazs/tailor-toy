import { describe, expect, it } from 'vitest';

import { REEFER_SCYE_KEPT, REEFER_SCYE_KNOTS, REEFER_SCYE_STICK } from '../../src/draft/tailorAndCutter/reeferScyeStick';
import { stickPointAt } from '../../src/draft/curveStick';
import { closestOnPolyline } from '../../src/geom/intersect';
import { curvatureCombRuns, worstCurvatureJump } from '../../src/geom/comb';
import type { Path } from '../../src/geom/types';
import trace from '../../docs/sources/tailor-and-cutter/db-reefer-1938/front-scye-trace.json';

/**
 * The 1938 reefer's drawn front scye as a stick: it goes through the knots it is faired
 * through and stays on the trace's raw ink between them, it is as long as the trace says,
 * and the comb finds no kink and no bump in it — the drawing is one fair sweep, and a
 * spline through every half-inch knot put four curvature bumps into it that the ink has
 * not got.
 */
describe('the reefer front scye stick', () => {
  it('passes through every knot it is faired through, and every knot it is not stays within a pixel', () => {
    const n = 2000;
    const pts = Array.from({ length: n + 1 }, (_, i) => stickPointAt(REEFER_SCYE_STICK, ((REEFER_SCYE_STICK.length - 1e-6) * i) / n));
    for (const k of REEFER_SCYE_KEPT) expect(closestOnPolyline(pts, k).dist).toBeLessThan(1e-3);
    for (const k of REEFER_SCYE_KNOTS) expect(closestOnPolyline(pts, k).dist).toBeLessThan(0.035);
  });

  it('has one curvature maximum and no bump: the comb rises to the front pitch and falls to FA', () => {
    const path: Path = {
      start: REEFER_SCYE_STICK.cubics[0]!.p0,
      segments: REEFER_SCYE_STICK.cubics.map((c) => ({ kind: 'cubic' as const, c1: c.c1, c2: c.c2, to: c.p3 })),
    };
    const runs = curvatureCombRuns(path, { spacing: 0.05 });
    expect(worstCurvatureJump(runs)).toBeLessThan(0.02);
    // Extrema of the curvature profile, ignoring wiggles under 0.03/in.
    const ks = runs.flat().map((q) => -q.curvature);
    let extrema = 0;
    let trend = 0;
    let last = ks[0]!;
    for (let i = 1; i < ks.length; i++) {
      const t = Math.sign(ks[i]! - ks[i - 1]!);
      if (t === 0) continue;
      if (trend !== 0 && t !== trend && Math.abs(ks[i - 1]! - last) > 0.03) {
        extrema++;
        last = ks[i - 1]!;
      }
      if (trend === 0) last = ks[i - 1]!;
      trend = t;
    }
    expect(extrema).toBe(1);
  });

  it('is the length the trace measured, within the spline', () => {
    expect(Math.abs(REEFER_SCYE_STICK.length - trace.lengthIn)).toBeLessThan(0.05);
  });

  it('turns no harder than 2.5° in a thirtieth of an inch anywhere', () => {
    const n = 400;
    const pts = Array.from({ length: n + 1 }, (_, i) => stickPointAt(REEFER_SCYE_STICK, ((REEFER_SCYE_STICK.length - 1e-6) * i) / n));
    for (let i = 1; i < n; i++) {
      const a = pts[i - 1]!;
      const b = pts[i]!;
      const c = pts[i + 1]!;
      let d = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      expect(Math.abs((d * 180) / Math.PI)).toBeLessThan(2.5);
    }
  });
});
