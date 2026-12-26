import { cornerOf, type DraftJoin } from '../../src/draft/joins';
import { joinToWorld } from '../../src/draft/pieces';
import { asPath, pathView } from '../../src/draft/seams';
import { circleCrossingToward } from '../../src/draft/bookGeometry';
import { unitDirection } from '../../src/geom/vec';
import { expect, it } from 'vitest';
import { invalidMeasureKeys } from '../../src/draft/measures';
import { validateBreeches } from '../../src/draft/breechesMeasures';

it('checks required keys even if absent and leaves the field order to the draft', () => {
  const m = { a: 0, b: NaN, c: Infinity, d: -1, e: 1 };
  expect(invalidMeasureKeys(m, ['missing', 'e', 'd', 'a', 'c', 'b'])).toEqual(['missing', 'd', 'a', 'c', 'b']);
});

it('reports both breeches proportions after basic validation succeeds', () => {
  const m = { waist: 40, seat: 38, leg: 30, sideseam: 30, small: 14 };
  expect(validateBreeches(m)).toEqual([expect.stringContaining('bodyrise'), expect.stringContaining('seat')]);
  expect(validateBreeches({ ...m, small: 0 })).toEqual(['small must be a positive measurement']);
});

it('selects the landmark side of the two sweeps and handles tangency', () => {
  const a = { x: 0, y: 0 }, b = { x: 6, y: 0 };
  expect(circleCrossingToward(a, 5, b, 5, { x: 1, y: -1 })).toEqual({ x: 3, y: -4 });
  expect(circleCrossingToward(a, 3, b, 3, a)).toEqual({ x: 3, y: 0 });
  expect(() => circleCrossingToward(a, 1, b, 1, a)).toThrow();
  expect(() => circleCrossingToward(a, 1, a, 1, b)).toThrow();
});

it('uses the shared zero-vector policy for coincident landmarks', () => {
  const a = { x: 2, y: 1 };
  expect(unitDirection(a, a)).toEqual({ x: 0, y: 0 });
  expect(unitDirection(a, { x: 5, y: 5 })).toEqual({ x: 0.6, y: 0.8 });
});

it('distinguishes a copied path from a view of the run', () => {
  const start = { x: 1, y: 2 };
  const run = { segments: [{ kind: 'line', to: start }] } as const;
  const path = asPath(run, start);
  expect(path.start).not.toBe(start);
  expect(path.segments).not.toBe(run.segments);
  expect(path.segments[0]).toBe(run.segments[0]);
  expect(pathView(run, start).segments).toBe(run.segments);
});

it('flips join landmarks and keeps an omitted break distinct from zero', () => {
  const at = { x: 0, y: 2 }, along = { x: 0, y: 1 }, body = { x: 2, y: 4 };
  const leaving = { start: at, segments: [{ kind: 'line', to: body }] } as const;
  const side = cornerOf({ at, along, body }, leaving, 0, 0);
  expect(side).toEqual(cornerOf({ at, along, body }, { x: 2, y: 2 }, 0, 0));
  const join: DraftJoin = {
    sides: { onto: side, moving: side }, crossing: { arriving: leaving, leaving },
    onto: 'back', moving: 'front', crossingEdge: 'scye', toward: body,
    lap: { by: 0, ontoAllowance: 0 },
  };
  const world = joinToWorld(join, 'omit');
  expect(world).not.toHaveProperty('breakDeg');
  expect(world.onto.side.inset).toEqual({ x: 0, y: -2 });
  expect(world.overlap).toEqual({ by: 0, ontoAllowance: 0, toward: { x: 2, y: -4 } });
  expect(joinToWorld(join).breakDeg).toBeTypeOf('number');
});
