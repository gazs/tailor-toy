import type { PieceRun } from '../draft/sewingPlan';
import { reverseRun } from '../geom/path';
import type { Path, Point } from '../geom/types';
import { dist } from '../geom/vec';

const sameLandmark = (a: Point, b: Point) => dist(a, b) < 1e-6;

/** Walk forward from the first matching vertex to the next occurrence of the end.
 * Reverse only the selected interval, never the search direction. */
export function landmarkEdges(paths: Readonly<Record<string, Path>>, draft: string) {
  return (piece: string, from: Point, to: Point, reverse = false): PieceRun => {
    const path = paths[piece];
    if (!path) throw new Error(`${draft}: missing piece ${piece}`);
    const { start, segments } = path;
    let first = 0;
    if (!sameLandmark(start, from)) {
      const before = segments.findIndex(s => sameLandmark(s.to, from));
      if (before < 0) throw new Error(`${draft}: missing ${piece} start landmark`);
      first = before + 1;
    }
    const last = segments.findIndex((s, i) => i >= first && sameLandmark(s.to, to));
    if (last < 0) throw new Error(`${draft}: missing ${piece} end landmark after start`);
    const run = { start: from, segments: segments.slice(first, last + 1) };
    return { piece, run: reverse ? reverseRun(run) : run };
  };
}

/** Maximum distance from a run endpoint to its sampled outline vertex, in inches. */
export function pieceRunWithin(within: number) {
  return (piece: string, run: Path): PieceRun => ({ piece, run, within });
}
