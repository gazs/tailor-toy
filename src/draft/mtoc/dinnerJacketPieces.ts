/**
 * The dinner jacket's two pattern pieces — the **back** and the **forepart** — built the
 * lounge's way, with the peaked lapel and the link-button front as the one structural
 * difference.
 *
 * The lounge's own header carries every argument that still holds here: two pieces rather
 * than three, the two side seams crossing, the darts marked on the piece rather than cut
 * out of it, and the ¼in step between armhole and side seam. **The back is the lounge's
 * back**, edge for edge, so it is built by the lounge's own `backOutline`.
 *
 * What changes on the forepart is the walk round the front: the lounge goes hem → traced
 * front edge → lapel edge → lapel top → gorge, and this draft goes hem → **one** front
 * edge (peak to hem) → lapel top → gorge. See `dinnerJacketSeams.ts#frontEdge` for why the
 * three stretches are one run.
 *
 * The type seam is the reefer's and the hacking's: the shared recipes are typed at
 * `JacketPoints`, this draft keeps every id they name, so the cast below is safe and a
 * mistake in it fails loudly in `resolvePoints` long before this file runs.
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
import { asPath, backOutline, jacketEaseOf, lengthBelow, type JacketEase } from './loungeJacketPieces';
import type { JacketPoints } from './loungeJacket';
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
} from './loungeJacketSeams';
import { DINNER_EXAMPLE_MEASURES, draftDinner, type DinnerPoints } from './dinnerJacket';
import { draftDinnerAnnotations } from './dinnerJacketAnnotations';
import { frontEdge, gorge, lapelTop } from './dinnerJacketSeams';

/**
 * Every seam carries ¼in — Ch X, p. 94, for the whole chapter. The finished edges — the
 * front edge, and the hem where the book takes the length bare — are net:
 * `allowances.ts#FINISHED_EDGE`.
 */
const A = JACKET_SEAM_ALLOWANCE;

// ...except the centre back, which is net — *"back seam sewn in the mark"*, this page's
// own wording for it. That allowance lives in the lounge's `backOutline`, which this
// draft's back is built by unchanged.

export interface DraftedDinnerPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: DinnerPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  /** What this draft's lapel is — `lapel.ts`. */
  readonly lapel: Lapel;
}

export function draftDinnerPieces(
  m: JacketMeasures = DINNER_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedDinnerPieces {
  const points = draftDinner(m, t).points;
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
    'forepart hem': asPath(forepartHem(p), p['F']),
    // The peak to the hem in one run: lapel edge, cutaway and round.
    'front edge': asPath(frontEdge(points, t), points['LP']),
    gorge: asPath(gorge(points, t), points['24']),
    'lapel top': asPath(lapelTop(points), points['L']),
  };

  const back = backOutline(p, edges);
  const forepart = forepartOutline(p, edges);
  const lapel = dinnerLapel(points, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftDinnerAnnotations(points), ...lapelFoldedOver(lapel)],
    points,
    edges,
    lapel,
  };
}

/**
 * The dinner jacket's lapel, and the one that shows what the description is for: it is
 * **peaked**, and nothing in `Lapel` changes for that. The peak is the lapel point placed
 * above the notch instead of below it, and the crease runs the whole chest because the
 * front fastens with one link button at the waist.
 */
export function dinnerLapel(points: DinnerPoints, edges: Record<string, Path>): Lapel {
  return {
    crease: [points['41'], points['N']],
    point: points['LP'],
    notch: points['L'],
    edges: [edges['front edge']!, edges['lapel top']!, edges['gorge']!],
  };
}

/**
 * The forepart: shoulder from 24 to 26, scye round to SE, the step back to SS, the side
 * seam to F, the hem out to RD, the **front edge** all the way up to the peak, the lapel's
 * top edge back to L, and the gorge home to 24.
 *
 * Both darts float and are marked on the piece rather than cut out of it — the lounge's
 * ruling, and the tailor's: *"the darts do not go all the way to the bottom hem on this
 * draft."* They die on the pocket mouth. The ring here is the cut line and nothing else.
 */
function forepartOutline(p: JacketPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['24']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      // Net, as the back's is: the step is the ¼in the side seam's allowance stands proud
      // of the armhole, not a turning of its own.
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
 * What the finished coat measures — the lounge's arithmetic over this draft's points, as
 * the reefer's and the hacking's are. Every quantity it touches (22, 5, 33, B, both dart
 * widths) means the same thing here; only 22's own reading differs, and that is the
 * misprint argued in `dinnerJacket.ts`.
 */
export function dinnerEase(m: JacketMeasures = DINNER_EXAMPLE_MEASURES): JacketEase {
  return jacketEaseOf(draftDinner(m).points as unknown as JacketPoints, m);
}

/**
 * The two side seams' lengths below the balance mark, which is where they are sewn to each
 * other — the check `hemPointF` solves F from, run as a check rather than assumed.
 *
 * Above the mark the back is deliberately the longer, by the ¼in this page eases in (the
 * lounge's ⅜). Below it they must agree or the hem steps across the join.
 */
export function sideSeamCheck(m: JacketMeasures = DINNER_EXAMPLE_MEASURES): {
  back: number;
  forepart: number;
  difference: number;
} {
  const { edges, points } = draftDinnerPieces(m);
  const back = lengthBelow(edges['back side seam']!, points['BM']);
  const forepart = lengthBelow(edges['forepart side seam']!, points['BM']);
  return { back, forepart, difference: back - forepart };
}
