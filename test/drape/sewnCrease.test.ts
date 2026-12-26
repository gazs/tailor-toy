import { expect, test } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { cross, dist, dot, sub } from '../../src/geom/vec';

// The gorge darts here run from a slight wedge on a notch lapel to nearly 10° on the hunt coat.
test.each(['cpg-hunt-tail-coat', 'cpg-raf-greatcoat', 'cpg-naval-reefer-jacket', 'mtoc-reefer-jacket', 'cpg-sb-jacket'])(
  '%s folds its lapel on one straight line once the gorge dart is sewn',
  (key) => {
    const garment = drapeGarment(key);
    for (const label of ['forepart', 'forepart mirrored']) {
      const [foot, near, far, roll] = garment.folds[label]![0]!;
      const panel = garment.plan.panels.find((p) => p.label === label)!;
      const on = (q: typeof foot, a: typeof foot, b: typeof foot) => Math.abs(dist(a!, q!) + dist(q!, b!) - dist(a!, b!)) < 1e-6;
      const dart = panel.darts.find((d) => {
        if (d.apex === undefined) return false;
        const [tip, a, b] = [d.apex, d.from, d.to].map((i) => panel.points[i]!);
        return (on(near, tip, a) && on(far, tip, b)) || (on(near, tip, b) && on(far, tip, a));
      })!;
      const tip = panel.points[dart.apex!]!;
      // Both halves reach the same stitch, and leave it on the same bearing.
      expect(dist(near!, tip)).toBeCloseTo(dist(far!, tip), 6);
      const bearing = (leg: typeof foot, along: typeof foot) => Math.atan2(cross(sub(leg!, tip), along!), dot(sub(leg!, tip), along!));
      expect(bearing(near, sub(near!, foot!))).toBeCloseTo(bearing(far, sub(roll!, far!)), 6);
    }
  },
);

test.each(['cpg-hunt-tail-coat', 'cpg-raf-greatcoat', 'mtoc-reefer-jacket'])('%s has a stitch where the crease crosses its dart', (key) => {
  const { plan, folds } = drapeGarment(key);
  for (const label of ['forepart', 'forepart mirrored']) {
    const legs = folds[label]![0]!.slice(1, 3);
    const points = plan.panels.find((p) => p.label === label)!.points;
    const kept = plan.seams.filter((s) => s.join === 'dart' && s.a === label)
      .flatMap((s) => (s.marks ?? []).map((k) => s.pairs[k]!));
    expect(kept.some(([a, b]) => [legs, [...legs].reverse()].some(([p, q]) =>
      dist(points[a]!, p!) < 1e-6 && dist(points[b]!, q!) < 1e-6))).toBe(true);
  }
});
