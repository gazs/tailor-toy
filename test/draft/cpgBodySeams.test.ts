import { expect, it } from 'vitest';
import { takeBodySeams } from '../../src/draft/cpg/bodySeams';
import type { AllowedRing } from '../../src/draft/allowances';
import type { GarmentJoins } from '../../src/draft/sewingPlan';
import type { Point } from '../../src/geom/types';

const line = (to: Point) => ({ kind: 'line' as const, to });

it('takes one seam off a sewn side seam and leaves the back seam, neck and hem on the line', () => {
  // Path space is y down, the ring y up.
  const ring = (): AllowedRing => ({ start: { x: 0, y: 0 }, stretches: [
    { x: 4, y: 0 }, { x: 4, y: 9 }, { x: 0, y: 9 }, { x: 0, y: 0 },
  ].map(p => ({ segments: [line(p)], by: 0 })) });
  const run = { start: { x: 4, y: 0 }, segments: [line({ x: 4, y: -9 })] };
  const off = (join: string) => {
    const rings = { back: ring() };
    takeBodySeams(rings, [{ join, onto: { piece: 'back', run }, moving: { piece: 'front', run } }] as unknown as GarmentJoins['seams']);
    return rings.back.stretches.map(s => s.by);
  };
  expect(off('sideSeam')).toEqual([0, 0.25, 0, 0]);
  expect(off('centreBackSeam')).toEqual([0, 0, 0, 0]);
  expect(off('gorge')).toEqual([0, 0, 0, 0]);
});
