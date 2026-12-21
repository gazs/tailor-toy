import { it, expect } from 'vitest';
import { CPG_JACKETS } from '../../src/draft/cpg/jackets';
import { dist } from '../../src/geom/vec';
import { signedArea } from '../../src/geom/path';

it.each(CPG_JACKETS)('$key has finite points and closed outlines', (mod) => {
  const m = mod.exampleMeasures;
  expect(mod.validate(m)).toEqual([]);
  for (const p of mod.points(m)) expect(Number.isFinite(p.at.x + p.at.y), p.id).toBe(true);
  for (const { path } of mod.draft(m).pieces) {
    expect(dist(path.start, path.segments.at(-1)!.to)).toBeLessThan(1e-8);
    expect(signedArea(path)).toBeGreaterThan(0);
  }
});

function draft(n: number) {
  return CPG_JACKETS.find((mod) => mod.source.at.startsWith('Diagram ' + n + ','))!;
}

it('opens the full-chested front by the amount requested at the hem', () => {
  const mod = draft(27);
  for (const wedge of [1, 1.5, 2]) {
    const pts = Object.fromEntries(mod.points({ ...mod.exampleMeasures, wedge }).map((p) => [p.id, p.at]));
    expect(dist(pts.B!, pts.C!)).toBeCloseTo(wedge, 8);
    expect(dist(pts.A!, pts.B!)).toBeCloseTo(dist(pts.A!, pts.C!), 8);
  }
});

it('measures cuff, elbow and forearm on Diagram 15', () => {
  const mod = draft(15);
  const pts = Object.fromEntries(
    mod.points({ ...mod.exampleMeasures, forearm: 19, elbow: 17, cuff: 13 }).map((p) => [p.id, p.at]),
  );
  expect(dist(pts[17]!, pts[19]!)).toBeCloseTo(7);
  expect(dist(pts[18]!, pts[20]!)).toBeCloseTo(9);
  expect(dist(pts[4]!, pts[9]!)).toBeCloseTo(20.5);
});
it.each(CPG_JACKETS)('$key has unique point labels', (mod) => {
  for (const point of mod.points(mod.exampleMeasures))
    expect(point.reading.length, point.reading).toBeGreaterThan(20);
  const labels = mod.points(mod.exampleMeasures).map((p) => p.id);
  expect(labels.filter((id, i) => labels.indexOf(id) !== i)).toEqual([]);
});
