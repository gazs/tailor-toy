import { expect, it } from 'vitest';
import { carrySeams, englishSeams } from '../../src/draft/englishSeams';
import { getDraftModule, DRAFT_MODULES } from '../../src/draft/modules';
import type { AllowedRing } from '../../src/draft/allowances';
import type { Path, Point } from '../../src/geom/types';

const line = (to: Point) => ({ kind: 'line' as const, to });
const by = (ring: AllowedRing) => ring.stretches.map(s => s.by);
// Neck, side, hem and back, in drawing order.
const back: Path = { start: { x: 0, y: 0 }, segments: [{ x: 4, y: 0 }, { x: 4, y: 9 }, { x: 0, y: 9 }, { x: 0, y: 0 }].map(line) };

it('puts one seam on a side seam and none on the neck, hem and back seam', () => {
  expect(by(englishSeams(back, 'neck side hem back'))).toEqual([0, 0.25, 0, 0]);
  expect(by(englishSeams(back, 'neck side hem back', 0.375))).toEqual([0, 0.375, 0, 0]);
  expect(by(englishSeams(back, 'neck seam:2 back'))).toEqual([0, 0.25, 0.25, 0]);
  expect(by(englishSeams(back, 'neck side*'))).toEqual([0, 0.25, 0.25, 0.25]);
});

it('refuses an edge it does not know and a count that does not fit', () => {
  expect(() => englishSeams(back, 'neck selvedge hem back')).toThrow('selvedge');
  expect(() => englishSeams(back, 'neck side hem')).toThrow('4');
  expect(() => englishSeams(back, 'neck side:3 hem back')).toThrow('4');
});

it('carries the drafted seams onto an edge split for sewing', () => {
  const drafted = englishSeams(back, 'neck side hem back');
  const split = { start: back.start, stretches: [
    { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 4, y: 9 }, { x: 4, y: 11 }, { x: 0, y: 9 }, { x: 0, y: 0 },
  ].map(p => ({ by: 0, segments: [line(p)] })) };
  expect(by(carrySeams(split, drafted))).toEqual([0, 0.25, 0.25, 0, 0, 0]);
});

it.each(DRAFT_MODULES.map(m => m.key))('%s draws a sewing line on every piece', key => {
  const mod = getDraftModule(key);
  const { pieces, sewingLines } = mod.draft(mod.exampleMeasures);
  expect(pieces.map(p => p.label).filter(label => !sewingLines?.[label!])).toEqual([]);
});
