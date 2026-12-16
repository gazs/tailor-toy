/**
 * The D.B. dinner jacket's two pattern pieces. The **back is the lounge's back**, ring and
 * all — p. 117: *"its back section being produced exactly as that of the single-breasted
 * model"* — and the forepart is the S.B. dinner jacket's with the front swapped: peak to
 * roll foot to corner in one run, the hem carried on to Z.
 */

import { lineRun, reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { lapelFoldedOver, type Lapel } from '../lapel';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import type { SeamTuning } from '../figures';
import { JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { copy, flipOutline, flipRing } from '../pieces';
import { asPath, backOutline } from './loungeJacketPieces';
import type { JacketPoints } from './loungeJacket';
import {
  backHem,
  backNeck,
  backScye,
  backShoulder,
  backSideSeam,
  centreBackSeam,
  forepartShoulder,
  forepartSideSeam,
  frontScye,
} from './loungeJacketSeams';
import { DINNER_EXAMPLE_MEASURES } from './dinnerJacket';
import { draftDbDinner, type DbDinnerPoints } from './dbDinnerJacket';
import { draftDbDinnerAnnotations } from './dbDinnerJacketAnnotations';
import { frontEdge, gorge, hem, lapelTop } from './dbDinnerJacketSeams';

const A = JACKET_SEAM_ALLOWANCE;

export interface DraftedDbDinnerPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: DbDinnerPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  readonly lapel: Lapel;
}

export function draftDbDinnerPieces(m: JacketMeasures = DINNER_EXAMPLE_MEASURES, t?: SeamTuning): DraftedDbDinnerPieces {
  const points = draftDbDinner(m, t).points;
  const p = points as unknown as JacketPoints;

  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p), p['0']),
    'back shoulder': asPath(backShoulder(p, t), p['8']),
    'back scye': asPath(backScye(p), p['16']),
    'back step': { start: copy(p['17']), segments: lineRun([p['17'], p['18']]) },
    'back side seam': asPath(backSideSeam(p), p['18']),
    'back hem': asPath(backHem(p), p['C']),
    'centre back seam': asPath(centreBackSeam(p), p['6']),
    'forepart shoulder': asPath(forepartShoulder(p, t), p['24']),
    'front scye': asPath(frontScye(p, t), p['26']),
    'forepart step': { start: copy(p['SE']), segments: lineRun([p['SE'], p['SS']]) },
    'forepart side seam': forepartSideSeam(p),
    'forepart hem': asPath(hem(points), points['F']),
    'front edge': asPath(frontEdge(points), points['LP']),
    gorge: asPath(gorge(points, t), points['24']),
    'lapel top': asPath(lapelTop(points), points['L']),
  };

  const back = backOutline(p, edges);
  const forepart = forepartOutline(edges, points);
  const lapel: Lapel = {
    crease: [points['41'], points['N']],
    point: points['LP'],
    notch: points['L'],
    edges: [edges['front edge']!, edges['lapel top']!, edges['gorge']!],
  };

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftDbDinnerAnnotations(points), ...lapelFoldedOver(lapel)],
    points,
    edges,
    lapel,
  };
}

/** Shoulder, scye, step, side seam, hem out to Z, front edge up to the peak, lapel top back to L, gorge home. */
function forepartOutline(edges: Record<string, Path>, p: DbDinnerPoints): AllowedRing {
  return {
    start: copy(p['24']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      { segments: edges['forepart step']!.segments, by: 0 },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: edges['forepart hem']!.segments, by: A },
      { segments: reverseRun(edges['front edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel top']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['gorge']!).segments, by: A },
    ],
  };
}
