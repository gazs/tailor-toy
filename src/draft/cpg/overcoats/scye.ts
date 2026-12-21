import type { Point } from '../../../geom/types';
import { dist, lerp } from '../../../geom/vec';
import { curve, shift } from './drawing';

// Diagram 34A in drafting coordinates (y up). The plate supplies the
// tangents, each coat supplies its own shoulder, depth and side seam.
export function overcoatFront(tip: Point, turn: Point, low: Point, end: Point, pitch?: Point) {
  const dx = turn.x - tip.x, drop = tip.y - turn.y;
  // Bow the midpoint half an inch normal to the chord (T on Diagram 56).
  // With the second handle plumb, solve the first from the cubic midpoint.
  const offset = 4 / (3 * dist(tip, turn));
  const upper = curve(
    shift(tip, drop * offset, dx * offset - drop * 0.39),
    shift(turn, 0, drop * 0.39),
    turn,
  );
  // Turn vertically below 30 and settle horizontally at the dart head.
  let down = (turn.y - low.y) * 0.55, across = (turn.x - low.x) * 0.55;
  if (pitch) {
    // The worked Chesterfield fixes P on the breast line, approximately
    // four ninths of the way around this cubic in the engraving.
    const t = 4 / 9, u = 1 - t;
    const base = lerp(turn, low, t * t * (3 - 2 * t));
    down = (base.y - pitch.y) / (3 * u * u * t);
    across = (pitch.x - base.x) / (3 * u * t * t);
  }
  const width = low.x - end.x, rise = end.y - low.y;
  return [
    upper,
    curve(shift(turn, 0, -down), shift(low, across, 0), low),
    curve(shift(low, -width * 0.44, 0), shift(end, width * 0.25, -rise * 0.5), end),
  ];
}
