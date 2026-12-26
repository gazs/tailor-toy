import { add, rotate, sub, dist } from '../geom/vec';
import { cpgPeakEnd, peakReach, FREE_TIP, TIP_CLEARANCE } from '../draft/peakMouth';
import { edgeLength, runPointAtLength } from '../geom/arclen';
import type { Path, Point } from '../geom/types';

// In the CPG drafting axes the fall lies above the stand. Walk the last
// half inch of each seam before transferring the rising edge to the collar.
export function peakCollarTip(gorge: Path, peak: Point, stand: Path, departure = peak, sewnLength?: number, wide = false) {
  const direction = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);
  const arrival = (path: Path) => direction(
    runPointAtLength(path.start, path.segments, Math.max(0, edgeLength(path) - 0.5)),
    path.segments.at(-1)!.to,
  );
  const notch = gorge.segments.at(-1)!.to;
  const end = stand.segments.at(-1)!.to;
  // On sewn revers the clearance starts at the last stitch.
  const sewn = sewnLength !== undefined;
  const angle = arrival(stand) + direction(notch, departure) - arrival(gorge) + (sewn ? 0 : TIP_CLEARANCE);
  const top = dist(notch, peak);
  const length = sewn ? sewnLength + FREE_TIP : wide ? peakReach(top) : cpgPeakEnd(top);
  return { x: end.x + length * Math.cos(angle), y: end.y + length * Math.sin(angle) };
}

// Rotate just the short straight extension beyond the last revers stitch.
export function openPeakTip(tip: Path): Path {
  const start = tip.start;
  const to = add(start, rotate(sub(tip.segments.at(-1)!.to, start), TIP_CLEARANCE));
  return { start, segments: [{ kind: 'line', to }] };
}
