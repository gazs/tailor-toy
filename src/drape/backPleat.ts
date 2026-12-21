import type { BackPleat } from '../draft/sewingPlan';

// Cross-section in the flat half pattern, measured down from the nape.
// On 56 the upper extension ends on the diagonal cut. Below it the
// return runs to the vent facing instead of a sewn centre seam.
export function backSection(box: BackPleat, y: number) {
  const { vent, start, top, hem, length, waist } = box;
  if (!vent) return { centre: 0, width: top + (hem - top) * (y - start) / (length - start) };
  const centre = vent.suppression * Math.max(0, Math.min(
    (y - vent.chest) / (waist - vent.chest), (length - y) / (length - waist),
  ));
  return { centre, width: y < waist ? top : 2 * (centre - vent.returnX) };
}
