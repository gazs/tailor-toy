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

/** Maximum distance from a run endpoint to its sampled outline vertex, in the draft's units. */
export function pieceRunWithin(within: number) {
  return (piece: string, run: Path): PieceRun => ({ piece, run, within });
}

// These are corners before winding or sampling. A missing corner must not wrap
// around twice or silently shorten a stitched interval.
function vertexIndex(path: Path, index: number): number {
  const count = path.segments.length;
  if (!Number.isInteger(index) || Math.abs(index) > count) {
    throw new RangeError(`Vertex ${index} outside a run of ${count} segments`);
  }
  return index < 0 ? count + index : index;
}

/** Vertices of an open run, with negative indices counted from the final vertex. */
export function runVertex(path: Path, index: number): Point {
  const i = vertexIndex(path, index);
  return i === 0 ? path.start : path.segments[i - 1]!.to;
}

/** Slice in drawing order. Like Array.slice, descending ranges are empty. */
export function forwardSlice(path: Path, first: number, last = path.segments.length): Path {
  return { start: runVertex(path, first), segments: path.segments.slice(first, vertexIndex(path, last)) };
}

/** Walk between vertices in either direction, reversing the curves as needed. */
export function directedSlice(path: Path, first: number, last = path.segments.length): Path {
  const start = vertexIndex(path, first);
  const end = vertexIndex(path, last);
  return start > end ? reverseRun(forwardSlice(path, end, start)) : forwardSlice(path, start, end);
}
