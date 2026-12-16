import type { SewingPlan } from '../draft/sewingPlan';

/** Sytner p. 70, diagram 45. Close a wedge at centre back, pivoting
 * about the shoulder end. The lounge centre seam is already straight
 * above the blades. True the rotated neckline back to that line.
 * The cut is in inches with positive y down. Keep the hem fixed. */
export function backWedge(plan: SewingPlan, take: number): SewingPlan {
  if (!take) return plan;
  const panels = plan.panels.map(panel => {
    if (panel.label !== 'back' && panel.label !== 'back mirrored') return panel;
    const shoulder = plan.seams.find(s => s.join === 'shoulderSeam' && s.a === panel.label)!;
    const neck = plan.seams.find(s => s.join === 'collar' && s.b === panel.label)!;
    const tip = shoulder.pairs[0]![0];
    const join = shoulder.pairs.at(-1)![0];
    const origin = panel.points[0]!, pivot = panel.points[tip]!;
    if (neck.pairs[0]![1] !== 0 || neck.pairs.at(-1)![1] !== join || join >= tip)
      throw Error('Expected lounge back outline from nape to shoulder end');
    const dx = origin.x - pivot.x, dy = origin.y - pivot.y;
    const angle = Math.sign(dx) * (Math.asin((dy + take) / Math.hypot(dx, dy)) - Math.asin(dy / Math.hypot(dx, dy)));
    const c = Math.cos(angle), s = Math.sin(angle);
    const offset = dx * (c - 1) - dy * s;
    const points = panel.points.map((p, i) => {
      // Redistribute the straight centre seam samples so the first
      // stitch is not shortened by the entire wedge.
      if (i >= tip) {
        const depth = p.y - origin.y;
        return p.x === origin.x && depth >= 0 && depth < 6
          ? { x: p.x, y: p.y + take * (1 - depth / 6) } : p;
      }
      if (!i) return { x: origin.x, y: origin.y + take };
      const x = p.x - pivot.x, y = p.y - pivot.y;
      const t = Math.min(i / join, 1);
      const blend = (1 - t) ** 2 * (1 + 2 * t);
      // Square the neck at centre back, easing out at the shoulder.
      const square = s * (p.x - origin.x) * (1 - t) ** 2;
      return { x: pivot.x + x * c - y * s - offset * blend, y: pivot.y + x * s + y * c - square };
    });
    return { ...panel, points };
  });
  return { ...plan, panels };
}
