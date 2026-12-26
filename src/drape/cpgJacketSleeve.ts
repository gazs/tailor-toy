import { panelOf } from '../draft/sewingPlan';
import { sleeveForScye } from '../draft/cpg/jackets/components';
import { sewingStretches, type AllowedRing } from '../draft/allowances';
import { flipPoint, flipRing } from '../draft/pieces';
import type { GarmentJoins, PieceRun } from '../draft/sewingPlan';
import { edgeLength, lengthTo } from '../geom/arclen';
import { reverseRun } from '../geom/path';
import type { Path, Point } from '../geom/types';
import type { SewingHelpers } from './garments';

type Helpers = Pick<SewingHelpers, 'head' | 'tail' | 'mapPath' | 'sewRound'>;
const on = (piece: string, run: Path): PieceRun => ({ piece, run, within: 0.35 });

// On the back the armhole and side seam can both be plumb. Fold the
// intervening flat into the last armhole stitch even when they never cross.
export function closeBackStep(ring: AllowedRing, step: number): AllowedRing {
  return { ...ring, stretches: ring.stretches.map((s, i) => i === step ? { ...s, foldStep: true } : s) };
}

// Walk the armhole's stitching line between its true corners, where it
// meets the stitching lines of the neighbouring seams.
export function sewnScye(rings: Record<string, AllowedRing>, piece: string, first: number, end: number, reverse = false) {
  const { points, drafted } = panelOf(piece, rings[piece]!);
  const last = drafted![end]!.index;
  let i = drafted![first]!.index;
  const start = flipPoint(points[i]!);
  const segments: Path['segments'][number][] = [];
  while (i !== last) {
    i = (i + 1) % points.length;
    segments.push({ kind: 'line', to: flipPoint(points[i]!) });
  }
  const run: Path = { start, segments };
  return on(piece, reverse ? reverseRun(run) : run);
}

interface Armhole {
  front: PieceRun;
  back: PieceRun;
  side?: PieceRun;
  pitch: Point;
  rear: Point;
  depth: number;
  rise: number;
  // Diagram 15 transfers these two distances from the paper shoulder points.
  frontTo29: number;
  backTo22: number;
}

export function fitCpgSleeve(h: Helpers, arm: Armhole, pivot?: { paths: Record<string, Path>; rings: Record<string, AllowedRing> }) {
  const { front, back, side, pitch, rear, depth, rise, frontTo29, backTo22 } = arm;
  const total = edgeLength(front.run) + edgeLength(back.run) + (side ? edgeLength(side.run) : 0);
  const toPitch = lengthTo(front.run, pitch);
  const toRear = side ? edgeLength(back.run) : lengthTo(back.run, rear);
  const under = total - toPitch - toRear;
  const { paths, rings: drafted }: NonNullable<typeof pivot> = pivot ?? sleeveForScye({ forearm: 18, cuff: 12, elbow: 16 },
    total, depth, rise, frontTo29, backTo22, under);
  const rings: Record<string, AllowedRing> = {};
  const seams: GarmentJoins['seams'][number][] = [];
  function half(piece: string) {
    const path = h.mapPath(paths[piece]!, q => ({ x: 35 - q.y, y: q.x }));
    const end = path.segments.length - 5;
    const edges = drafted[piece]!.stretches;
    const ring = { start: path.start, stretches: path.segments.map((seg, i) => ({ segments: [seg], by: edges[i]!.by })) };
    rings[piece] = flipRing(ring);
    const runs = sewingStretches(ring);
    const span = (from: number, to: number): Path => ({
      start: path.segments[from - 1]!.to, segments: path.segments.slice(from, to),
    });
    // The little diagonals at 14 and 21 cross the ends of the long seams.
    // They are net, and not sleeve head.
    const head = runs.slice(0, end).filter((_, i) => edges[i]!.by);
    const cap: Path = { start: head[0]!.start, segments: head.flatMap(r => r.segments) };
    return {
      cap,
      hind: on(piece, span(end, end + 2)),
      fore: on(piece, reverseRun(span(end + 3, end + 5))),
      wrist: span(end + 2, end + 3),
    };
  }
  const top = half('topsleeve'), bottom = half('undersleeve');
  for (const [join, edge] of [['forearmSeam', 'fore'], ['hindarmSeam', 'hind']] as const)
    seams.push({ join, onto: top[edge], moving: bottom[edge], construction: { kind: 'pressedOpen' } });
  function walk(body: PieceRun[], sleeve: PieceRun) {
    for (const { onto, moving } of h.sewRound(body, [sleeve]))
      seams.push({ join: 'armhole', onto: on(onto.piece, onto.run), moving: on(moving.piece, moving.run) });
  }
  walk([on(front.piece, reverseRun(h.head(front.run, toPitch))), on(back.piece, h.head(back.run, toRear))],
    on('topsleeve', top.cap));
  walk([...(side ? [] : [on(back.piece, h.tail(back.run, toRear))]),
    ...(side ? [side] : []), on(front.piece, reverseRun(h.tail(front.run, toPitch)))],
    on('undersleeve', reverseRun(bottom.cap)));
  return { rings, seams, match: top.cap.start, top, bottom };
}
