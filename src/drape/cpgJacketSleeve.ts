import { panelOf } from '../draft/sewingPlan';
import { sleeveForScye } from '../draft/cpg/jackets/components';
import { JACKET_SEAM_ALLOWANCE as allowance } from '../draft/jacketMeasures';
import { sewingStretches, type AllowedRing } from '../draft/allowances';
import { flipRing } from '../draft/pieces';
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

// Keep the original stretches for corner and dart references. Walk the
// continuous armhole as one offset curve, excluding the side-seam steps.
export function sewnScye(rings: Record<string, AllowedRing>, piece: string, first: number, end: number, reverse = false) {
  const ring = rings[piece]!;
  rings[piece] = { ...ring, stretches: ring.stretches.map((s, i) =>
    i >= first && i < end ? { ...s, by: allowance } : s) };
  const segments = ring.stretches.slice(first, end).flatMap(s => s.segments);
  const stretches = [...ring.stretches.slice(0, first), { segments, by: allowance }, ...ring.stretches.slice(end)];
  const run = sewingStretches(flipRing({ start: ring.start, stretches }))[first]!;
  return on(piece, reverse ? reverseRun(run) : run);
}

interface Armhole {
  front: PieceRun;
  back: PieceRun;
  side?: PieceRun;
  pitchAboveSide?: boolean;
  pitch: Point;
  rear: Point;
  depth: number;
  rise: number;
  // Diagram 15 transfers these two distances from the paper shoulder points.
  frontTo29: number;
  backTo22: number;
}

export function fitCpgSleeve(h: Helpers, arm: Armhole, pivot?: Record<string, Path>) {
  const { front, back, side, pitch, rear, depth, rise, frontTo29, backTo22 } = arm;
  const total = edgeLength(front.run) + edgeLength(back.run) + (side ? edgeLength(side.run) : 0);
  const toPitch = lengthTo(front.run, pitch);
  const toRear = side && !arm.pitchAboveSide ? edgeLength(back.run) : lengthTo(back.run, rear);
  const under = total - toPitch - toRear;
  const paths = pivot ?? sleeveForScye({ forearm: 18, cuff: 12, elbow: 16 },
    total, depth, rise, frontTo29, backTo22, under).paths;
  const rings: Record<string, AllowedRing> = {};
  const seams: GarmentJoins['seams'][number][] = [];
  function half(piece: string) {
    const path = h.mapPath(paths[piece]!, q => ({ x: 35 - q.y, y: q.x }));
    const end = path.segments.length - 5;
    // The little diagonals at 14 and 21 are turnings, not extra sleeve head.
    // Diagram 26 instead has a continuous pivot underarm and a gathered wrist.
    const clips = piece === 'undersleeve' && !pivot;
    const by = (i: number) => clips && (i === 0 || i === end - 1) ? 0 : allowance;
    const ring = { start: path.start, stretches: path.segments.map((seg, i) => ({ segments: [seg], by: by(i) })) };
    rings[piece] = flipRing(ring);
    const runs = sewingStretches(ring);
    const span = (from: number, to: number): Path => ({
      start: path.segments[from - 1]!.to, segments: path.segments.slice(from, to),
    });
    const head = runs.slice(clips ? 1 : 0, clips ? end - 1 : end);
    let cap: Path = { start: head[0]!.start, segments: head.flatMap(r => r.segments) };
    if (clips && arm.pitchAboveSide) {
      // The turning at 21 extends past the sewn hindarm. Start the short
      // BP-to-blade walk at the true corner after the allowances intersect.
      const panel = panelOf(piece, ring);
      const corner = panel.points[panel.drafted![end]!.index]!;
      cap = h.head(cap, lengthTo(cap, corner));
    }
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
      seams.push({ join: 'armhole',
        // BP and the blade join are closer than the usual corner snap.
        onto: arm.pitchAboveSide && onto.piece === 'back' ? { ...onto, within: 0.12 } : on(onto.piece, onto.run),
        moving: arm.pitchAboveSide && moving.piece === 'undersleeve' ? { ...moving, within: 0.12 } : on(moving.piece, moving.run) });
  }
  walk([on(front.piece, reverseRun(h.head(front.run, toPitch))), on(back.piece, h.head(back.run, toRear))],
    on('topsleeve', top.cap));
  walk([...(side && !arm.pitchAboveSide ? [] : [on(back.piece, h.tail(back.run, toRear))]),
    ...(side ? [side] : []), on(front.piece, reverseRun(h.tail(front.run, toPitch)))],
    on('undersleeve', reverseRun(bottom.cap)));
  return { rings, seams, match: top.cap.start, top, bottom };
}
