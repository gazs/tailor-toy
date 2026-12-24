/**
 * The shawl-collar dinner jacket's two pattern pieces: the lounge's back, and the D.B.
 * dinner jacket's forepart with **one edge fewer** — no lapel top. The walk up the front
 * is hem → front edge (Z to 41 to L, one run) → gorge (L to 24).
 *
 * The lapel it describes has its point AND its notch at L: a shawl has no top edge, so the
 * place where the gorge stops is the place where the front edge begins. `lapelMeasures`
 * reports a zero top edge for it, which is the fact.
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
import { draftShawl, type ShawlPoints } from './shawlDinnerJacket';
import { draftShawlAnnotations } from './shawlDinnerJacketAnnotations';
import { frontEdge, gorge, hem } from './shawlDinnerJacketSeams';

const A = JACKET_SEAM_ALLOWANCE;

export interface DraftedShawlPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: ShawlPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  readonly lapel: Lapel;
}

export function draftShawlPieces(m: JacketMeasures = DINNER_EXAMPLE_MEASURES, t?: SeamTuning): DraftedShawlPieces {
  const points = draftShawl(m, t).points;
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
    'front edge': asPath(frontEdge(points), points['L']),
    gorge: asPath(gorge(points, t), points['24']),
  };

  const back = backOutline(p, edges);
  const forepart: AllowedRing = {
    start: copy(points['24']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      { segments: edges['forepart step']!.segments, by: 0 },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: edges['forepart hem']!.segments, by: 0 },
      { segments: reverseRun(edges['front edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['gorge']!).segments, by: 0 },
    ],
  };
  const lapel: Lapel = {
    crease: [points['41'], points['N']],
    point: points['L'],
    notch: points['L'],
    edges: [edges['front edge']!, edges['gorge']!],
  };

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftShawlAnnotations(points, edges.gorge!), ...lapelFoldedOver(lapel)],
    points,
    edges,
    lapel,
  };
}
