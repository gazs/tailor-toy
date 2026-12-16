import { closestOnSegment } from '../../geom/intersect';
import { flatten, segmentStart } from '../../geom/path';
import type { Point } from '../../geom/types';
import { add, dist, lerp, normalize, scale, sub } from '../../geom/vec';
import type { WaistcoatBlock } from './waistcoatAlteration';
import type { AddedDart } from './waistcoatNotch';
import { dartStations } from './waistcoatDart';

export type DartEdge = 0 | 1 | 'shoulder' | 'armhole' | 'side' | 'point' | 'front' | 'neckline';
export const isHem = (edge: DartEdge) => typeof edge === 'number';
export const isSewn = (edge: DartEdge) => edge === 'shoulder' || edge === 'side';

function run(side: DartEdge, points: Point[]) {
  const start = points[0]!, end = points.at(-1)!;
  const stations = [0];
  for (let i = 1; i < points.length; i++) stations.push(stations[i-1]! + dist(points[i-1]!, points[i]!));
  const length = stations.at(-1)!;
  const at = (fraction: number) => {
    const s = fraction * length;
    let i = 1;
    while (i < stations.length - 1 && stations[i]! < s) i++;
    return lerp(points[i-1]!, points[i]!, (s - stations[i-1]!) / (stations[i]! - stations[i-1]!));
  };
  // Project in display space but store distance along the unaltered pattern.
  function closest(p: Point, move: (p: Point) => Point) {
    let distance = Infinity, fraction = 0;
    for (let i = 1; i < points.length; i++) {
      const hit = closestOnSegment(move(points[i-1]!), move(points[i]!), p);
      if (hit.dist >= distance) continue;
      distance = hit.dist;
      fraction = (stations[i-1]! + hit.t * (stations[i]! - stations[i-1]!)) / length;
    }
    return { side, fraction, distance };
  }
  return { side, start, end, length, points, stations, at, closest };
}

export type DartRun = ReturnType<typeof run>;
const cache = new WeakMap<WaistcoatBlock, Record<DartEdge, DartRun>>();
export function dartEdges(block: WaistcoatBlock) {
  const cached = cache.get(block);
  if (cached) return cached;
  const { front } = block;
  const [l, r] = dartStations(block);
  const corner = front.segments.findIndex(s => dist(s.to, l.corner) < 1e-6);
  // Older static cuts have the two shaped side-seam cubics and a straight lower side.
  const underarm = block.underarm ? front.segments.findIndex(s => dist(s.to, block.underarm!) < 1e-6) : corner - 3;
  const point = front.segments.findIndex(s => dist(s.to, r.corner) < 1e-6);
  const neck = front.segments.length - block.opening.segments.findIndex(s => s.kind === 'line');
  function edge(side: DartEdge, first: number, end: number) {
    return run(side, flatten({ start: segmentStart(front, first), segments: front.segments.slice(first, end) }, .002));
  }
  const edges = {
    0: run(0, [l.corner, l.mouth]), 1: run(1, [r.mouth, r.corner]),
    shoulder: edge('shoulder', 0, 1), armhole: edge('armhole', 1, underarm + 1),
    side: edge('side', underarm + 1, corner + 1), point: edge('point', point + 1, point + 2),
    front: edge('front', point + 2, neck), neckline: edge('neckline', neck, front.segments.length),
  };
  cache.set(block, edges);
  return edges;
}

export function mouthAt(run: DartRun, dart: AddedDart, centre = run.at(dart.fraction)) {
  const axis = normalize(sub(centre, dart.tip));
  const half = scale({ x: axis.y, y: -axis.x }, dart.intake / 20);
  return { start: run.start, end: run.end, centre, a: sub(centre, half), b: add(centre, half), tip: dart.tip };
}
