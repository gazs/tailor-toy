import { expect, it } from 'vitest';
import { cross, dist, sub } from '../../src/geom/vec';
import { drapeGarment } from '../../src/drape/garments';

it.each([0, 0.5, 1])('fits Diagram 58A over the closed gorge with a %s″ shoulder transfer', cpgShoulderForward => {
  const g = drapeGarment('cpg-sb-jacket', { cpgShoulderForward });
  for (const hand of ['', ' mirrored']) {
    const collar = 'collar' + hand, front = 'forepart' + hand;
    const panel = g.plan.panels.find(p => p.label === collar)!;
    const fore = g.plan.panels.find(p => p.label === front)!;
    const runs = g.plan.seams.filter(s => s.join === 'collar' && s.a === collar);
    expect(runs.map(s => s.b)).toEqual(['back' + hand, front, front]);
    for (const s of runs) expect(s.lengthA).toBeCloseTo(s.lengthB!, 4);
    const [back, inner, outer] = runs;
    expect(back!.pairs.at(-1)![0]).toBe(inner!.pairs[0]![0]);
    const [left, a] = inner!.pairs.at(-1)!, [right, b] = outer!.pairs[0]!;
    expect(left).toBe(right);
    expect(dist(fore.points[a]!, fore.points[b]!)).toBeCloseTo(0.25);
    expect(fore.darts.some(d => d.from === b && d.to === a)).toBe(true);
    const notchOnFront = fore.points[outer!.pairs.at(-1)![1]]!;
    const exposed = dist({ x: hand ? -notchOnFront.x : notchOnFront.x, y: -notchOnFront.y }, g.facing!.point);
    expect(exposed).toBeCloseTo(1.375, 5);
    const roll = g.folds![collar]![0]!;
    expect(dist(roll[0]!, panel.points[0]!)).toBeCloseTo(1.25);
    expect(dist(roll.at(-1)!, g.folds![front]![0]!.at(-1)!)).toBeLessThan(1e-6);
    const notch = outer!.pairs.at(-1)![0];
    const start = panel.points[notch]!;
    const direction = sub(panel.points[notch + 1]!, start);
    const turn = panel.points.findIndex((p, i) =>
      i > notch && Math.abs(cross(direction, sub(p, start))) > 1e-6);
    expect(dist(start, panel.points[turn - 1]!)).toBeCloseTo(1.25, 5);
    const centre = g.plan.seams.find(s => s.a === 'collar' && s.join === 'centreBackSeam')!;
    const six = centre.pairs.at(-1)![hand ? 1 : 0];
    expect(dist(roll[0]!, panel.points[six]!)).toBeCloseTo(Math.hypot(2, 0.25), 5);
  }
});
