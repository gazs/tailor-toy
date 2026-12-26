/** A pressed crease that crosses a dart, ruled as the sewn cloth is folded.
 *
 * A gorge dart is cut across the crease. One straight line over the open dart meets its
 * two legs at different depths, so sewing the dart steps the crease along the seam: nearly
 * 1in on the hunt tail coat. Rule the line with the dart closed instead, then open it out,
 * so that both halves reach the same stitch. The foot and the point at the gorge do not move. */

import { add, cross, dist, dot, rotate, scale, sub } from '../geom/vec';
import type { Point } from '../geom/types';
import type { SewingPlan } from '../draft/sewingPlan';

type Panel = SewingPlan['panels'][number];

/** How far from `tip` along the leg to `mouth` the line p–q crosses it, if it does. */
function crossing(p: Point, q: Point, tip: Point, mouth: Point): number | undefined {
  const line = sub(q, p), leg = sub(mouth, tip), turn = cross(line, leg);
  if (Math.abs(turn) < 1e-9) return undefined;
  const from = sub(tip, p);
  const t = cross(from, leg) / turn, u = cross(from, line) / turn;
  return t > 0 && t < 1 && u > 0 && u < 1 ? u * dist(tip, mouth) : undefined;
}

export function sewnCrease(line: readonly Point[], panel: Panel): readonly Point[] {
  if (line.length !== 2) return line;
  const [foot, roll] = line as readonly [Point, Point];
  for (const { from, apex, to } of panel.darts) {
    if (apex === undefined) continue;
    const tip = panel.points[apex]!;
    const legs = [panel.points[from]!, panel.points[to]!];
    const depths = legs.map((mouth) => crossing(foot, roll, tip, mouth));
    if (depths.some((d) => d === undefined)) continue;
    // The leg on the foot's side is the one the line reaches first.
    const at = legs.map((mouth, i) => add(tip, scale(sub(mouth, tip), depths[i]! / dist(tip, mouth))));
    const [near, far] = dist(foot, at[0]!) < dist(foot, at[1]!) ? legs : [legs[1], legs[0]];
    // Some drafts carry the crease on past the gorge. Hold the point where it leaves the cloth.
    const exits = panel.points.flatMap((p, i) => {
      const next = panel.points[(i + 1) % panel.points.length]!;
      const d = dist(p, next) > 1e-9 ? crossing(foot, roll, p, next) : undefined;
      return d === undefined ? [] : [add(p, scale(sub(next, p), d / dist(p, next)))];
    });
    const past = Math.max(...at.map((q) => dist(foot, q)));
    const neck = exits.find((q) => dist(foot, q) > past + 1e-6) ?? roll;
    const a = sub(far!, tip), b = sub(near!, tip);
    const closed = add(tip, rotate(sub(neck, tip), Math.atan2(cross(a, b), dot(a, b))));
    const depth = crossing(foot, closed, tip, near!);
    if (depth === undefined || depth > dist(tip, far!)) continue;
    return [foot, ...[near!, far!].map((mouth) => add(tip, scale(sub(mouth, tip), depth / dist(tip, mouth)))), neck];
  }
  return line;
}

/** Put a stitch exactly where each forepart crease crosses its dart. Sampled stitches can
 * miss it by over a quarter inch, and the cloth then turns at the nearest one instead. */
export function stitchCrease(plan: SewingPlan, folds: Readonly<Record<string, readonly (readonly Point[])[]>>): SewingPlan {
  const panels = [...plan.panels], seams = [...plan.seams];
  for (const [label, lines] of Object.entries(folds)) for (const line of lines) {
    if (line.length !== 4) continue;
    const pi = panels.findIndex((p) => p.label === label);
    const legs = line.slice(1, 3);
    for (const [si, seam] of seams.entries()) {
      if (pi < 0 || seam.join !== 'dart' || seam.a !== label || seam.b !== label) continue;
      const points = [...panels[pi]!.points];
      // Either side of the pair can be the leg nearer the foot.
      const off = (k: number, [p, q]: readonly Point[]) =>
        Math.max(dist(points[seam.pairs[k]![0]]!, p!), dist(points[seam.pairs[k]![1]]!, q!));
      const best = [legs, [...legs].reverse()].flatMap((ends) =>
        seam.pairs.slice(1, -1).map((_, i) => ({ k: i + 1, ends, off: off(i + 1, ends) })))
        .sort((p, q) => p.off - q.off)[0];
      if (!best || best.off > 0.5) continue;
      const [a, b] = seam.pairs[best.k]!;
      points[a] = best.ends[0]!;
      points[b] = best.ends[1]!;
      panels[pi] = { ...panels[pi]!, points };
      seams[si] = { ...seam, marks: [...new Set([...(seam.marks ?? []), best.k])].sort((p, q) => p - q) };
    }
  }
  return { ...plan, panels, seams };
}
