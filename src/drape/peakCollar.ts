import { edgeLength, runPointAtLength } from '../geom/arclen';
import type { Path, Point } from '../geom/types';

// In the CPG drafting axes the fall lies above the stand. Walk the last
// half inch of each seam before transferring the rising edge to the collar.
export function peakCollarTip(gorge: Path, peak: Point, stand: Path, limit: number, departure = peak) {
  const direction = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);
  const arrival = (path: Path) => direction(
    runPointAtLength(path.start, path.segments, Math.max(0, edgeLength(path) - 0.5)),
    path.segments.at(-1)!.to,
  );
  const notch = gorge.segments.at(-1)!.to;
  const end = stand.segments.at(-1)!.to;
  // Fitting estimates. Leave a small opening and expose the outer third.
  const angle = arrival(stand) + direction(notch, departure) - arrival(gorge) + 4 * Math.PI / 180;
  const length = Math.min(limit, 2 * Math.hypot(peak.x - notch.x, peak.y - notch.y) / 3);
  return { x: end.x + length * Math.cos(angle), y: end.y + length * Math.sin(angle) };
}
