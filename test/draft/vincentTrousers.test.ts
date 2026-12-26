import { expect, it } from 'vitest';
import { draftVincentPieces } from '../../src/draft/vincent/flyFrontTrouserPieces';
import { VINCENT_EXAMPLE_MEASURES } from '../../src/draft/vincent/flyFrontTrousers';
import { runPointAtLength } from '../../src/geom/arclen';
import { dist } from '../../src/geom/vec';

it.each([
  VINCENT_EXAMPLE_MEASURES,
  { waist: 33, seat: 38.5, sideseam: 45, leg: 31, knee: 18, bottom: 17 },
])('keeps Vincent’s waist hollow at L and 6 for a $seat inch seat', m => {
  const { points: p, seams } = draftVincentPieces(m);
  expect(dist(p.J, p.L) + dist(p['5'], p['6'])).toBeCloseTo(m.waist / 2 + 1, 9);
  expect(dist(p['7'], p['2']) + dist(p['3'], p['4'])).toBeCloseTo(m.seat / 2 + 2, 9);
  expect(dist(p.O, p.sideTop)).toBeCloseTo(dist(p.O, p.M), 9);
  expect(p.sideTop.x).toBeCloseTo(p['6'].x, 9);
  for (const [waist, run] of [[p.L, seams['topside side seam']!], [p['6'], seams['underside side seam']!]] as const) {
    const hip = run.stretches.slice(1).flatMap(s => s.segments);
    for (const inches of [0.5, 1, 2, 3, 4]) {
      expect(runPointAtLength(waist, hip, inches).x).toBeGreaterThanOrEqual(waist.x);
    }
  }
});
