/**
 * Diagram 14's two pattern pieces — the **back** and the **forepart** — and what is
 * marked on them.
 *
 * A lounge with no side body: the forepart runs round under the arm to a side seam
 * against the back, and the waist is taken in at the centre back (1in at 5), at the side
 * seam (two-thirds of 31→15) and at two cuts marked on the forepart, the under-arm cut
 * from the base of the scye (the last third) and the front cut (¼in). Both cuts stop
 * above the pocket and neither reaches an edge, so they are marked as folds, not cut into
 * the ring.
 *
 * Both side seams start at 30, each piece's scye stepping ¼in into it — "30 equals ½in.
 * for two seams at top of sideseam", the house's step on both pieces — cross between the waist
 * and the seat, and finish with the forepart's ¾in BEHIND the back's at the seat line, the
 * seat's room: "This allows for an allowance of 2¾ins. over the half seat measure."
 */

import { reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import { lapelFoldedOver, type Lapel } from '../lapel';
import type { SeamTuning } from '../figures';
import { JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { copy, flipOutline, flipRing } from '../pieces';
import { SB_JACKET_EXAMPLE_MEASURES, draftSbJacket, type SbJacketPoints } from './sbJacket';
import {
  backHem,
  backNeck,
  backScye,
  backShoulder,
  backSideSeam,
  backStep,
  centreBackSeam,
  forepartHem,
  forepartShoulder,
  forepartStep,
  forepartSideSeam,
  frontEdge,
  frontScye,
  gorge,
  lapelEdge,
  lapelTop,
} from './sbJacketSeams';
import { draftSbJacketAnnotations } from './sbJacketAnnotations';

/**
 * Every seam carries ¼in but the centre back, as the house's other lounges do; the page
 * says nothing about turnings for this coat. The centre back is net — the tailor: "the
 * center back is always drafted without a seam allowance."
 *
 * The finished edges — the front edge and the lapel above it, and the hem where the
 * book takes the full length bare — are net: `allowances.ts#FINISHED_EDGE`.
 */
const A = JACKET_SEAM_ALLOWANCE;

export interface DraftedSbJacketPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: SbJacketPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  readonly lapel: Lapel;
}

export function draftSbJacketPieces(
  m: JacketMeasures = SB_JACKET_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedSbJacketPieces {
  const p = draftSbJacket(m, t).points;
  return piecesFromPoints(p, t);
}

export function piecesFromPoints(p: SbJacketPoints, t?: SeamTuning): DraftedSbJacketPieces {

  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p, t), p['O']),
    'back shoulder': asPath(backShoulder(p, t), p['10']),
    'back scye': asPath(backScye(p), p['26']),
    'back step': backStep(p),
    'back side seam': backSideSeam(p),
    'back hem': asPath(backHem(p), p['BB']),
    'centre back seam': centreBackSeam(p),
    'forepart shoulder': asPath(forepartShoulder(p), p['20']),
    'front scye': frontScye(p, t),
    'forepart step': forepartStep(p),
    'forepart side seam': forepartSideSeam(p, t),
    'forepart hem': asPath(forepartHem(p), p['36']),
    'front edge': frontEdge(p),
    'lapel edge': asPath(lapelEdge(p), p['LP']),
    'lapel top': asPath(lapelTop(p), p['41']),
    gorge: gorge(p, t),
  };

  const back = backOutline(p, edges);
  const forepart = forepartOutline(p, edges);
  const lapel = sbJacketLapel(p, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftSbJacketAnnotations(p, edges), ...lapelFoldedOver(lapel)],
    points: p,
    edges,
    lapel,
  };
}

/**
 * The lapel: turned on the crease from 43 up to 44 — "44 from 20 equals 1in., which
 * allows for 1¼ collar stand finished" — its point at LP, its notch at 41 where the
 * gorge line meets the top edge.
 */
export function sbJacketLapel(p: SbJacketPoints, edges: Record<string, Path>): Lapel {
  return {
    crease: [p['43'], p['44']],
    point: p['LP'],
    notch: p['41'],
    edges: [edges['lapel edge']!, edges['lapel top']!, reverseRun(edges['gorge']!)],
  };
}

/** The back, walked: neck, shoulder, scye down to its step, the step to 30, side seam, hem, back seam home. */
function backOutline(p: SbJacketPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['O']),
    stretches: [
      { segments: edges['back neck']!.segments, by: A },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      // Net: the house's step, the turning the side seam's allowance stands proud of the
      // armhole's end.
      { segments: edges['back step']!.segments, by: 0 },
      { segments: edges['back side seam']!.segments, by: A },
      { segments: edges['back hem']!.segments, by: A },
      // Net: the tailor, "the center back is always drafted without a seam allowance".
      { segments: edges['centre back seam']!.segments, by: 0 },
    ],
  };
}

/**
 * The forepart, walked: shoulder from 20 to 28, scye round to its step, the step back to
 * 30, side seam to 36, hem to where the front round meets it, the front edge up to the
 * break at 43, the lapel edge up to the point, the top edge back to 41, the gorge home.
 */
function forepartOutline(p: SbJacketPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['20']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      // Net, as the house's steps are: the turning the side seam's allowance stands proud
      // of the armhole's end, not a seam of its own.
      { segments: edges['forepart step']!.segments, by: 0 },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: edges['forepart hem']!.segments, by: A },
      { segments: reverseRun(edges['front edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel top']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['gorge']!).segments, by: A },
    ],
  };
}

function asPath(run: { segments: Path['segments'] }, start: Path['start']): Path {
  return { start: copy(start), segments: run.segments };
}
