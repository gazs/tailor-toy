/**
 * The reefer's two pattern pieces.
 *
 * The **back is the lounge's back**, ring and all — p. 98's *"Construction is exactly
 * the same…"* — and the forepart differs only in its front: the shoulder, scye, step,
 * side seam and hem are the lounge's recipes over the reefer's points, and the walk up
 * the front is one edge shorter, because a double-breasted front has no separate lapel
 * edge below the peak — LP → RF → RD is a single run (`reeferJacketSeams.ts`).
 *
 * The cast from `ReeferPoints` to `JacketPoints` where a shared recipe is called is
 * the price of the shared table: the recipes are typed at the lounge's full id union,
 * the reefer keeps every id they touch (that is what `ReeferPointId` keeping 35, RD,
 * LN, LP, H and M is for), and a recipe that reached for a dropped id would throw in
 * `resolvePoints` long before this file ran.
 */

import { lineRun, reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { lapelFoldedOver, type Lapel } from '../lapel';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import type { SeamTuning } from '../figures';
import { JACKET_SEAM_ALLOWANCE, JACKET_EXAMPLE_MEASURES, type JacketMeasures } from '../jacketMeasures';
import { copy, flipOutline, flipRing } from '../pieces';
import { draftReeferAnnotations } from './reeferJacketAnnotations';
import { draftReefer, type ReeferPoints } from './reeferJacket';
import { reeferFrontEdge, reeferGorge } from './reeferJacketSeams';
import type { JacketPoints } from './loungeJacket';
import { asPath, backOutline, jacketEaseOf, type JacketEase } from './loungeJacketPieces';
import {
  backHem,
  backNeck,
  backScye,
  backShoulder,
  backSideSeam,
  centreBackSeam,
  forepartHem,
  forepartShoulder,
  forepartSideSeam,
  frontScye,
  lapelTop,
} from './loungeJacketSeams';
import { edgeLength } from '../../geom/arclen';

const A = JACKET_SEAM_ALLOWANCE;

export interface DraftedReeferPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: ReeferPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  /** What this draft's lapel is — `lapel.ts`. */
  readonly lapel: Lapel;
}

export function draftReeferPieces(
  m: JacketMeasures = JACKET_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedReeferPieces {
  const points = draftReefer(m, t).points;
  const p = points as unknown as JacketPoints;

  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p), p['0']),
    'back shoulder': asPath(backShoulder(p), p['8']),
    'back scye': asPath(backScye(p), p['16']),
    'back step': { start: copy(p['17']), segments: lineRun([p['17'], p['18']]) },
    'back side seam': asPath(backSideSeam(p), p['18']),
    'back hem': asPath(backHem(p), p['C']),
    'centre back seam': asPath(centreBackSeam(p), p['6']),
    'forepart shoulder': asPath(forepartShoulder(p), p['24']),
    'front scye': asPath(frontScye(p), p['26']),
    'forepart step': { start: copy(p['SE']), segments: lineRun([p['SE'], p['SS']]) },
    'forepart side seam': forepartSideSeam(p),
    'forepart hem': asPath(forepartHem(p), p['F']),
    // The reefer's own edge: the P vertical with the lapel's making-up round above the roll.
    'front edge': asPath(reeferFrontEdge(points), points['LP']),
    // The reefer's own too: the lounge's guide at H, hollowed to the tailor's depth.
    gorge: asPath(reeferGorge(points, t), points['24']),
    'lapel top': asPath(lapelTop(p), p['LN']),
  };

  const back = backOutline(p, edges);
  const forepart = forepartOutline(p, edges);
  const lapel = reeferLapel(points, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftReeferAnnotations(points), ...lapelFoldedOver(lapel)],
    points,
    edges,
    lapel,
  };
}

/**
 * The reefer's lapel: the lounge's, rolled to the centre button.
 *
 * *"the roll of the lapel"* runs to RF rather than to a top button on the centre line —
 * a double-breasted front laps over, so the crease is longer and the lapel wider. The
 * front edge is passed whole and clipped at the break, as everywhere.
 */
export function reeferLapel(points: ReeferPoints, edges: Record<string, Path>): Lapel {
  return {
    crease: [points['RF'], points['N']],
    point: points['LP'],
    notch: points['LN'],
    edges: [edges['front edge']!, edges['lapel top']!, edges['gorge']!],
  };
}

/**
 * The forepart, walked: shoulder from 24 to 26, scye round to SE, the step back to SS,
 * the side seam to F, the hem out to the corner at RD, the front edge up over the roll
 * to the peak at LP, the lapel top back to the notch, and the gorge home to 24.
 *
 * One stretch fewer than the lounge's walk: its front was hem → front edge → lapel
 * edge → lapel top, the round and the lapel being separate runs split at 41. The
 * reefer's front edge is one run RD → RF → LP, corner at RD included, so the ring has
 * nothing between the hem and the lapel top but it. The darts stay marked on the
 * piece, not cut out of it, for the lounge's reasons (`loungeJacketPieces.ts`).
 */
function forepartOutline(p: JacketPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['24']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      // Net, as on the lounge: the step is the allowance made visible, not a seam.
      { segments: edges['forepart step']!.segments, by: 0 },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: edges['forepart hem']!.segments, by: A },
      { segments: reverseRun(edges['front edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel top']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['gorge']!).segments, by: A },
    ],
  };
}

/**
 * What the finished reefer measures — the lounge's arithmetic over the reefer's
 * points, which is the point: the chest and waist machinery is shared, so the two
 * drafts finish at the same girths and differ only in what happens forward of the
 * centre line.
 */
export function reeferEase(m: JacketMeasures = JACKET_EXAMPLE_MEASURES): JacketEase {
  const points = draftReefer(m).points;
  return jacketEaseOf(points as unknown as JacketPoints, m);
}

/** The armhole, as the two drafted halves add up. */
export function reeferScyeLength(m: JacketMeasures = JACKET_EXAMPLE_MEASURES): { back: number; front: number; total: number } {
  const { edges } = draftReeferPieces(m);
  const back = edgeLength(edges['back scye']!);
  const front = edgeLength(edges['front scye']!);
  return { back, front, total: back + front };
}
