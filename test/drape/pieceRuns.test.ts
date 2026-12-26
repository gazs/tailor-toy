import { expect, it } from 'vitest';
import { directedSlice, forwardSlice, landmarkEdges, pieceRunWithin, runVertex } from '../../src/drape/pieceRuns';
import type { Path } from '../../src/geom/types';

const a = { x: 0, y: 0 }, b = { x: 1, y: 0 }, c = { x: 1, y: 2 };
const path: Path = { start: a, segments: [b, c, b, a].map(to => ({ kind: 'line', to })) };
const edge = landmarkEdges({ back: path }, 'sample');

it('distinguishes the first vertex from an absent start or end', () => {
  expect(edge('back', a, b).run.segments).toEqual(path.segments.slice(0, 1));
  const missing = { x: 0, y: 1 };
  expect(() => edge('back', missing, b)).toThrow('sample: missing back start');
  expect(() => edge('back', a, missing)).toThrow('sample: missing back end');
  expect(() => edge('front', a, b)).toThrow('missing piece front');
});

it('uses the first matching end after the start, even on a closed outline', () => {
  expect(edge('back', c, b).run.segments).toEqual(path.segments.slice(2, 3));
  expect(edge('back', a, a).run).toEqual(path);
  expect(edge('back', c, a, true).run).toEqual({
    start: a, segments: [{ kind: 'line', to: b }, { kind: 'line', to: c }],
  });
});

it('keeps the snap distance local to each sewing plan', () => {
  const exact = pieceRunWithin(0);
  const eased = pieceRunWithin(0.35);
  expect(eased('back', path)).toEqual({ piece: 'back', run: path, within: 0.35 });
  expect(exact('back', path).within).toBe(0);
});

it('keeps forward slices empty for a descending range and counts from the end', () => {
  expect(forwardSlice(path, -2)).toEqual({ start: c, segments: path.segments.slice(2) });
  expect(forwardSlice(path, 2, 1)).toEqual({ start: c, segments: [] });
  expect(directedSlice(path, 1, -1)).toEqual(forwardSlice(path, 1, 3));
  expect(runVertex(path, 0)).toBe(a);
});

it('reverses cubic controls when walking backwards without closing the run', () => {
  const c1 = { x: 2, y: 0 }, c2 = { x: 2, y: 1 };
  const run: Path = { start: a, segments: [{ kind: 'line', to: b }, { kind: 'cubic', c1, c2, to: c }] };
  expect(directedSlice(run, 2, -1)).toEqual({
    start: c, segments: [{ kind: 'cubic', c1: c2, c2: c1, to: b }],
  });
  expect(directedSlice(run, 2, 2)).toEqual({ start: c, segments: [] });
});

it('rejects nonexistent corners instead of wrapping twice or clipping the seam', () => {
  expect(runVertex(path, -4)).toBe(a);
  expect(() => directedSlice(path, -5, 1)).toThrow(RangeError);
  expect(() => forwardSlice(path, 0, 5)).toThrow(RangeError);
});
