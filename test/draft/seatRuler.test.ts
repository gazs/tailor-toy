/**
 * The shaper the seat seams are drawn with, checked against the drawing it came off.
 *
 * `src/draft/seatRuler.ts` reduces Müller p. 19's traced crotch seam to a curvature profile
 * and hands it to `shapeBetween`. Everything the nine English seat seams do at the fork now
 * hangs off that reduction, and it is arithmetic over a noisy trace, so this pins the three
 * things that would silently ruin it.
 */

import { describe, expect, it } from 'vitest';

import { SEAT_RULER_BACK, SEAT_RULER_FLY, TEMPLATE_FIT } from '../../src/draft/seatRuler';
import { ENTRIES, ONE_BODY } from '../../src/draft/trouserCatalog';
import { forkBreakDeg } from '../../src/draft/seatSeam';
import type { JoinEdges } from '../../src/draft/joins';
import { traceShape } from '../../src/geom/shaper';

describe('the p.19 shaper', () => {
  it('follows the drawn seam to a few degrees of turn', () => {
    // The trace's own noise is ±3–5° of heading per 0.5 cm step, so a fit within about 4°
    // of *cumulative* turn over a run that turns 60–80° is following the drawing rather
    // than following the raster.
    expect(TEMPLATE_FIT.back).toBeLessThan(5);
    expect(TEMPLATE_FIT.fly).toBeLessThan(3);
  });

  it('is fullest in the middle and slack at the ends, which is the finding', () => {
    // The whole reason the drawing is worth carrying: it does NOT bend hardest at the fork,
    // which is what a spline pinned to a tangent there does and what every English seam used
    // to do. Read as a multiple of the run's own mean curvature, with no tilt asked for.
    for (const ruler of [SEAT_RULER_BACK, SEAT_RULER_FLY]) {
      const shape = ruler.at(1, 0);
      const along = Array.from({ length: 21 }, (_, i) => shape.kappaHat(i / 20));
      const peak = Math.max(...along);
      const middle = along.slice(6, 15);

      expect(peak).toBeGreaterThan(1.4);
      expect(Math.max(...middle)).toBe(peak);
      // Slack a short way in from each end, where the drawing eases off.
      expect(shape.kappaHat(0.1)).toBeLessThan(0.8);
      expect(shape.kappaHat(0.9)).toBeLessThan(0.8);
    }
  });

  it('never asks for a reverse bend of its own', () => {
    // The profile is a multiplier on the run's turn, so a value below zero anywhere would
    // put an S into every seam drawn with it whatever its tangents said. Fitting the trace
    // in plain powers of σ did exactly that — see the file's own account.
    for (const ruler of [SEAT_RULER_BACK, SEAT_RULER_FLY]) {
      const shape = ruler.at(1, 0);
      for (let i = 0; i <= 100; i++) expect(shape.kappaHat(i / 100)).toBeGreaterThan(0);
    }
  });

  it('turns by exactly what it is asked for, whatever the profile does on the way', () => {
    // `turn` is the family's first parameter and `shapeBetween` relies on it being the total
    // turn exactly — the drawing only decides how that total is spread.
    for (const ruler of [SEAT_RULER_BACK, SEAT_RULER_FLY]) {
      for (const turn of [0.4, 0.8, 1.2]) {
        for (const tilt of [-0.5, 0, 0.5]) {
          expect(traceShape(ruler.at(turn, tilt)).turn).toBeCloseTo(turn, 12);
          expect(ruler.at(turn, tilt).thetaHat(1)).toBeCloseTo(turn, 12);
          expect(ruler.at(turn, tilt).thetaHat(0)).toBeCloseTo(0, 12);
        }
      }
    }
  });

  it('leaves the fork smooth at every setting of the hump, on every draft that uses it', () => {
    // The hump is a slider and a slider gets dragged to its ends. What must survive that is
    // the one thing the whole seat-seam construction exists for: sewn up, the two halves are
    // one curve through the crotch. Nothing about the hump touches either bearing, so this
    // should hold identically at 0 and at 3 — which is worth *seeing* rather than assuming,
    // because it is the property a future change to the family would break silently.
    // The default (1x) case is every entry's row in joinedSeatSeam.test.ts; only the
    // extremes are checked here.
    for (const e of ENTRIES.filter((x) => x.figures.some((f) => f.key === 'backHump'))) {
      for (const hump of [0, 3]) {
        const m = ONE_BODY[e.family];
        const built = e.build(m) as { points: unknown; seams: unknown };
        const seam = e.seatSeam(
          built.points,
          (e.joins as { inseamEdges: (p: unknown, s: unknown) => JoinEdges }).inseamEdges(built.points, built.seams),
          { backHump: hump, flyHump: hump },
        );
        expect(forkBreakDeg(seam), `${e.name} at ${hump}x`).toBeLessThan(0.001);
      }
    }
  });

  it('keeps the clothoid’s meaning for its tilt', () => {
    // `shapeBetween` bounds the tilt to stop an inflection, and that bound is written in the
    // clothoid's terms — k0 = turn − tilt/2. Parametrising any other way makes the bound
    // wrong without making it fail, and the no-inflection search then ranges over shapes
    // that inflect. It happened once.
    for (const ruler of [SEAT_RULER_BACK, SEAT_RULER_FLY]) {
      const shape = ruler.at(1, 0.6);
      const flat = ruler.at(1, 0);
      expect(shape.kappaHat(0) - flat.kappaHat(0)).toBeCloseTo(-0.3, 9);
      expect(shape.kappaHat(1) - flat.kappaHat(1)).toBeCloseTo(0.3, 9);
    }
  });
});
