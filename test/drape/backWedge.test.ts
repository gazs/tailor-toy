import { expect, it } from 'vitest';
import { backWedge } from '../../src/drape/backWedge';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';

it.each([.25, .5])('closes a %s inch back wedge on both halves without changing the original', take => {
  const g = drapeGarment('mtoc-lounge-jacket');
  expect(backWedge(g.plan, 0)).toBe(g.plan);
  const plan = backWedge(g.plan, take);
  const shoulders = plan.seams.filter(s => s.join === 'shoulderSeam');
  expect(shoulders).toHaveLength(2);
  for (const seam of shoulders) {
    const a = g.plan.panels.find(p => p.label === seam.a)!.points;
    const b = plan.panels.find(p => p.label === seam.a)!.points;
    expect(a[0]!.y).toBeCloseTo(0);
    expect(b[0]!.y).toBeCloseTo(take);
    expect(b[0]!.x).toBe(a[0]!.x);
    const tip = seam.pairs[0]![0];
    expect(b[tip]).toBe(a[tip]);
    const length = (points: typeof a) => {
      const p = points[tip]!, q = points[seam.pairs.at(-1)![0]]!;
      return Math.hypot(q.x - p.x, q.y - p.y);
    };
    expect(length(b)).toBeCloseTo(length(a), 8);
  }
  plan.panels.forEach((panel, i) => {
    if (!panel.label.startsWith('back')) expect(panel).toBe(g.plan.panels[i]);
  });
  const mesh = buildMesh(plan, g.creases, .5, g.folds, g.pleatFolds, g.fine);
  expect(mesh.rest.every(Number.isFinite)).toBe(true);
  expect(mesh.rest[1]).toBeCloseTo(-take);
}, 15000);
