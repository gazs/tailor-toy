/**
 * The Vincent lounge's two pieces a side, the **back** and the **forepart**, with the
 * waist taken in at the back seam (½in), between the pieces (1in) and by the underarm cut
 * (¾in) — no sidebody, and no front dart.
 *
 * - **The two side seams cross** below the waist: the back's springs forward to BH and the
 *   forepart's runs back to FH, 2.65in apart at the hem the other way round. The pieces
 *   overlap on the paper there, as MTOC's and First Course's do.
 * - **No step.** Both armholes end at SS, the top of both side seams.
 * - **The underarm cut is marked, not cut out**: a fold from the bottom of the scye to UE.
 *
 * Seams: ¼in everywhere a piece is sewn, the **centre back included** — *"On line 5 mark
 * off width of back plus ½in. for two seams"*: the across-back is a body measure, and the
 * back is drafted two seams wider, one at the back seam and one at the armhole. The sleeve
 * says the same, *"allowing for three seams, two on the back and one on the sleevehead"*.
 * Part II, p. 69 and Diagram 138 show the sewing line inside the neck and gorge.
 * The front edge, the lapel edge and the hem are finished edges and net — the full length
 * is taken bare (`allowances.ts#FINISHED_EDGE`).
 */

import { edgeLength, lengthTo, trimRun } from '../../geom/arclen';
import { reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import type { SeamTuning } from '../figures';
import { lapelFoldedOver, type Lapel } from '../lapel';
import { JACKET_SEAM_ALLOWANCE } from '../jacketMeasures';
import { copy, flipOutline, flipRing } from '../pieces';
import { VINCENT_LOUNGE_EXAMPLE_MEASURES, type VincentLoungeMeasures } from './loungeMeasures';
import { draftVincentJacketAnnotations } from './loungeJacketAnnotations';
import { draftVincentJacket, type VincentJacketPoints } from './loungeJacket';
import { vincentJacketEdges } from './loungeJacketSeams';

const A = JACKET_SEAM_ALLOWANCE;

export interface DraftedVincentJacketPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: VincentJacketPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  readonly lapel: Lapel;
}

export function draftVincentJacketPieces(
  m: VincentLoungeMeasures = VINCENT_LOUNGE_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedVincentJacketPieces {
  const p = draftVincentJacket(m, t).points;
  const edges = vincentJacketEdges(p, t);
  const back = backOutline(p, edges);
  const forepart = forepartOutline(p, edges);
  const lapel = vincentLapel(p, edges);
  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftVincentJacketAnnotations(p), ...lapelFoldedOver(lapel)],
    points: p,
    edges,
    lapel,
  };
}

/**
 * The lapel: the crease from BK up to CR (the collar system's A and B), the point at LP,
 * the notch NP on the gorge, and its two edges. No top edge: p. 31 runs the gorge
 * straight on to the point.
 */
export function vincentLapel(p: VincentJacketPoints, edges: Readonly<Record<string, Path>>): Lapel {
  return {
    crease: [p['BK'], p['CR']],
    point: p['LP'],
    notch: p['NP'],
    edges: [edges['lapel edge']!, edges['gorge']!],
  };
}

/** The back: neck, shoulder, scye down to SS, side seam, hem, the vent, and the back seam from its tack home to O. The vent's edges are finished edges, net. */
function backOutline(p: VincentJacketPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['O']),
    stretches: [
      { segments: edges['back neck']!.segments, by: A },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      { segments: edges['back side seam']!.segments, by: A },
      { segments: edges['back hem']!.segments, by: FINISHED_EDGE },
      { segments: edges['back vent']!.segments, by: FINISHED_EDGE },
      { segments: edges['centre back seam']!.segments, by: A },
    ],
  };
}

/** The forepart: shoulder, scye round to SS, side seam, hem, front edge up to the break, lapel edge, gorge home to X. */
function forepartOutline(p: VincentJacketPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  // Only the part from the notch to X takes the collar.
  const gorge = reverseRun(edges['gorge']!);
  const step = lengthTo(gorge, p.NP);
  return {
    start: copy(p['X']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: edges['forepart hem']!.segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['front edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel edge']!).segments, by: FINISHED_EDGE },
      { segments: trimRun(gorge.start, gorge.segments, 0, edgeLength(gorge) - step).segments, by: FINISHED_EDGE },
      { segments: trimRun(gorge.start, gorge.segments, step, 0).segments, by: A },
    ],
  };
}
