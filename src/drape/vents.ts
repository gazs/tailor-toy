import { unmirrored, type Panel, type SewingPlan } from '../draft/sewingPlan';
import type { Point } from '../geom/types';
import { dist, lerp } from '../geom/vec';
import { CM_PER_IN } from '../units';

export type Vent = 'centre' | 'side' | 'none';

// Diagram 19 steps from a seam allowance to an inlay at the tack.
// The finished folds 19–C and 34–F are straight. Keep the inset seam
// and hem endpoints but remove the allowance step between them.
function straightFold(points: readonly Point[], tack: number, hem: number) {
  const a = points[tack]!, b = points[hem]!;
  return points.map((p, i) => {
    if (i <= Math.min(tack, hem) || i >= Math.max(tack, hem)) return p;
    const t = (i - tack) / (hem - tack);
    return lerp(a, b, t);
  });
}

// The underlap is continuous with the lower panel. Reuse the free outline
// samples between tack and foot so dart mouths and every sewn index stay put.
// Only the top runs diagonally up. The long edge follows the original skirt.
function extend(panel: Panel, tack: number, foot: number, width: number, rise = width * 2 / 3) {
  const { label } = panel;
  const points = [...panel.points];
  const step = Math.sign(foot - tack);
  const count = Math.abs(foot - tack);
  const a = points[tack]!, b = points[foot]!;
  const dx = label === unmirrored(label) ? -width : width;
  const head = Math.max(1, Math.round(count * width / (dist(a, b) + 2 * width)));
  const tail = count - head;
  const top = { x: a.x + dx, y: a.y - rise };
  const bottom = { x: b.x + dx, y: b.y };
  for (let k = 1; k < count; k++) {
    const i = tack + step * k;
    if (k <= head) points[i] = lerp(a, top, k / head);
    else if (k >= tail) points[i] = lerp(bottom, b, (k - tail) / head);
    else {
      const t = (k - head) / (tail - head);
      const along = t * count;
      const j = tack + step * Math.floor(along);
      const q = lerp(panel.points[j]!, panel.points[j + step]!, along % 1);
      points[i] = { x: q.x + dx, y: q.y - rise * (1 - t) };
    }
  }
  return { ...panel, points, underlap: [tack, tack + step * head, tack + step * tail, foot] as const };
}

// Work on the finished outline, where turnings have already been folded
// away. Keep the tack as the last stitch so even a coarse mesh retains it.
export function openVent(plan: SewingPlan, style: Exclude<Vent, 'none'>, inches: number, width: number, shape?: { back: Point; front: Point; coverPiece?: string; rise?: number } | { spring: number } | { hook: number }): SewingPlan {
  const feet = shape && 'back' in shape ? shape : undefined;
  const spring = shape && 'spring' in shape ? shape.spring * (plan.units === 'cm' ? CM_PER_IN : 1) : 0;
  const panels = [...plan.panels];
  const length = inches * (plan.units === 'cm' ? CM_PER_IN : 1);
  const join = style === 'centre' ? 'centreBackSeam' : 'sideSeam';
  const seams = plan.seams.map(s => {
    // Exclude the collar and the front edge of a separate side panel.
    if (s.join !== join || unmirrored(s.a) !== (feet?.coverPiece ?? 'back')) return s;
    const a = plan.panels.find(p => p.label === s.a)!.points;
    const b = plan.panels.find(p => p.label === s.b)!.points;
    let freeA = 0, freeB = 0;
    let tack = s.pairs.length - 1;
    // All coat body seams run downwards. Walk up from the hem to the
    // nearest paired stitch, preserving the ease above it on both sides.
    while (!feet && tack > 1) {
      const [i, j] = s.pairs[tack]!;
      const [u, v] = s.pairs[tack - 1]!;
      const step = dist(a[i]!, a[u]!);
      if (freeA + step / 2 > length) break;
      freeA += step;
      freeB += dist(b[j]!, b[v]!);
      tack--;
    }
    // A drafted vent already ends at its tack. The targets mark the feet
    // of its fold, before the hem turns back towards the front.
    const [cover, start] = s.pairs[tack]!;
    const nearest = (points: readonly Point[], target: Point) => {
      const distance = (p: Point) => dist({ x: Math.abs(p.x), y: -p.y }, target);
      return points.reduce((best, p, i) => distance(p) < distance(points[best]!) ? i : best, 0);
    };
    const [endA, endB] = s.pairs.at(-1)!;
    const hem = feet ? nearest(a, feet.back) : endA;
    const foot = feet ? nearest(b, feet.front) : endB;
    // Widen both free edges towards centre back from zero at the
    // tack. Add the underlap afterwards so its width stays constant.
    const sprung = (points: readonly Point[], from: number, to: number, dx: number) => {
      if (!dx) return points;
      return points.map((p, i) => {
        const t = (i - from) / (to - from);
        return t > 0 && t <= 1 ? { ...p, x: p.x + dx * t } : p;
      });
    };
    const index = panels.findIndex(p => p.label === s.a);
    const side = panels.findIndex(p => p.label === s.b);
    panels[index] = { ...panels[index]!, points: feet ? straightFold(a, cover, hem) : sprung(a, cover, hem, -spring), ventEdge: [cover, hem] };
    if (style === 'centre' && shape && 'hook' in shape && shape.hook > 0) {
      // Project the covering tail across centre with a square head.
      // Keep the original centre seam and the opposite inlay intact.
      const hook = extend(panels[index]!, cover, hem, shape.hook * (plan.units === 'cm' ? CM_PER_IN : 1), 0);
      panels[index] = { ...panels[index]!, points: hook.points, ventHook: [hook.underlap[1], hook.underlap[2]] };
    }
    const under = feet ? { ...panels[side]!, points: straightFold(b, start, foot) } : { ...panels[side]!, points: sprung(b, start, foot, spring) };
    panels[side] = extend(under, start, foot, width * (plan.units === 'cm' ? CM_PER_IN : 1), feet?.rise);
    return {
      ...s, pairs: s.pairs.slice(0, tack + 1),
      lengthA: s.lengthA - freeA, lengthB: s.lengthB - freeB,
      ...(s.marks && { marks: s.marks.filter(m => m < tack) }),
    };
  });
  return { ...plan, panels, seams };
}
