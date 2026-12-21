import { describe, expect, it } from 'vitest';
import { skirtExample, skirtPoints, validateSkirt } from '../../src/draft/mtoc2/basicSkirt';
import { BASIC_SKIRT_MODULE as skirt } from '../../src/draft/mtoc2/basicSkirtModule';
import { dist, dot, sub } from '../../src/geom/vec';
import { vertices } from '../../src/geom/path';
import { flipPoint } from '../../src/draft/pieces';

describe('Dellafera, Diagram 24', () => {
  it.each([[28, 40], [24, 35], [36, 46]])('closes the %i waist over %i hips', (waist, hip) => {
    const m = { ...skirtExample, waist, hip };
    expect(validateSkirt(m)).toEqual([]);
    const p = skirtPoints(m);
    expect(dist(p[3], p[4])).toBeCloseTo(hip / 2 + 1);
    expect(dist(p[2], p[4])).toBeCloseTo(8);
    expect(dist(p[9], p.H)).toBeCloseTo(dist(p[10], p.H));
    expect(dist(p[1], p[9])).toBeCloseTo(waist / 4 + 0.25);
    const back = skirt.draft(m).pieces.find(piece => piece.label === 'back')!;
    const ring = vertices(back.path);
    let sewn = dist(p[2], p[10]) - 0.25;
    for (const id of ['11a', '12a'] as const) {
      const centre = id === '11a' ? p[11] : p[12];
      expect(dist(centre, p[id])).toBeCloseTo(6);
      expect(dot(sub(p[id], centre), sub(p[2], p[10]))).toBeCloseTo(0);
      const tip = ring.findIndex(q => dist(q, flipPoint(p[id])) < 1e-8);
      expect(tip).toBeGreaterThan(0);
      sewn -= dist(ring[tip - 1]!, ring[tip + 1]!);
    }
    expect(sewn).toBeCloseTo(waist / 4);
  });

  it('measures each length on its own fold', () => {
    const p = skirtPoints({ ...skirtExample, frontLength: 30, backLength: 31 });
    expect(dist(p[1], p[5])).toBeCloseTo(30);
    expect(dist(p[2], p[6])).toBeCloseTo(31);
  });

  it('rejects hems above the hip and figures without room for suppression', () => {
    for (const change of [{ frontLength: 8 }, { waist: 39 }, { hip: NaN }])
      expect(validateSkirt({ ...skirtExample, ...change })).not.toEqual([]);
  });
});
