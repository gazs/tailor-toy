import type { SewingPlan } from '../draft/sewingPlan';

/** Diagram 22's back runs from the nape around the shoulder to the
 * centre hem, then straight up the fold. Unfold before triangulation
 * so the solver is free to place triangles across the centre line. */
export function wholeBack(plan: SewingPlan): SewingPlan {
  const fold = plan.seams.find(s => s.join === 'centreFold' && s.a === 'back' && s.b === 'back mirrored')!;
  const half = plan.panels.find(p => p.label === fold.a)!;
  const [hem] = fold.pairs[0]!;
  const foot = half.points[hem]!;
  const length = Math.hypot(foot.x, foot.y);
  // The nape is the origin. Turn the sloping fold onto the grain (x = 0).
  const right = half.points.slice(0, hem + 1).map(({ x, y }) => ({
    x: (foot.y * x - foot.x * y) / length,
    y: (foot.x * x + foot.y * y) / length,
  }));
  const points = [...right, ...right.slice(1, -1).reverse().map(({ x, y }) => ({ x: -x, y }))];
  // Both sampled halves start at the nape. Walk the second in reverse,
  // sharing the nape and hem, and carry all existing seam matches with it.
  const index = (label: string, i: number) => label === fold.b && i ? points.length - i : i;
  const name = (label: string) => label === fold.b ? fold.a : label;
  return {
    ...plan,
    panels: plan.panels.filter(p => p.label !== fold.b).map(p =>
      p === half ? { label: p.label, points, darts: [] } : p),
    seams: plan.seams.filter(s => s !== fold).map(s => ({
      ...s, a: name(s.a), b: name(s.b),
      pairs: s.pairs.map(([a, b]) => [index(s.a, a), index(s.b, b)] as const),
    })),
  };
}
