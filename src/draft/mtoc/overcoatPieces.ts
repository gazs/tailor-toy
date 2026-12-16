/**
 * The overcoat's two pattern pieces — the **back** and the **forepart** — and what is
 * marked on them.
 *
 * ---------------------------------------------------------------------------
 * TWO PIECES, AND A SKIRT THAT OVERLAPS ITSELF
 * ---------------------------------------------------------------------------
 * The same two pieces the lounge has, with the side body's work done by an under-arm dart
 * — but read the layout before reading a coordinate, because the bottom half is not the
 * lounge's:
 *
 * - **The two side seams cross twice.** The back's goes in to B at the waist and out to 19
 *   at the seat and on to D; the forepart's goes out to 33 and back past C to 34 and on to
 *   E. At the hem the back is 8in wide from 5 and the forepart starts 4in *behind* that, so
 *   **the two pieces overlap four inches at the bottom edge**. That is the skirt, and p. 144
 *   says it is the cutter's to move: *"The location of D and E and the consequent amount of
 *   overlap between these two points may be decided by the cutter."*
 * - **The forepart hangs an inch longer than the back.** The back's hem is on the bottom
 *   line the whole way; the forepart's falls `HEM_DROP` to the centre line and runs level
 *   from there to the front edge.
 * - **The vent** is 17½in of the centre back seam, marked and not cut. See
 *   `overcoatAnnotations.ts` and the module's open list.
 * - **The steps.** The armhole and the side seam do not meet at a point on either piece;
 *   there is a ¼in jog between them on each, and the forepart's sits ¼in lower than the
 *   back's. `overcoat.ts#STEP`.
 *
 * ---------------------------------------------------------------------------
 * THREE DARTS, ALL MARKED AND NONE CUT
 * ---------------------------------------------------------------------------
 * The under-arm dart and the front dart both float — neither touches an edge, since each
 * runs from inside the piece down to the pocket mouth, which is itself a slit in the middle
 * of the cloth — and the page says of the front one that it *"is sewn* in *the marks"*.
 * The **gorge dart** does touch an edge, and it is still marked rather than cut: the page
 * says the crease line is broken *"to allow for seaming out the ⅜″ gorge dart"*, so the ⅜in
 * is sewn out of the gorge, and whether the gorge edge should be drafted with the wedge
 * already taken from it is on the module's open list.
 *
 * `loungeJacketPieces.ts` carries the argument for marking rather than routing: a dart on a
 * pattern is a set of lines you sew to, and a floating dart routed into the outline ring
 * draws a line from the dart down to the hem that is not there.
 */

import { lineRun, reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import { lapelFoldedOver, type Lapel } from '../lapel';
import type { SeamTuning } from '../figures';
import { JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { copy, flipOutline, flipRing } from '../pieces';
import { draftOvercoatAnnotations } from './overcoatAnnotations';
import {
  draftOvercoat,
  type OvercoatPoints,
} from './overcoat';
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
  frontEdgeBelowBreak,
  frontScye,
  gorge,
  lapelEdge,
  lapelTop,
} from './overcoatSeams';

/**
 * Every seam carries ¼in. Ch XI states its own rule on its own first page (p. 140) in the
 * same words Ch X uses: *"In all the drafts shown throughout this section allowance is made
 * for ¼″ seams, except where otherwise stated."*
 *
 * The paragraph after it — *"it may be better to allow for the taking of ⅜″ or ½″ seams.
 * This can be done when drafting on the cloth"* — is a **making-up instruction and not
 * drafting evidence**; the tell is the tense, and `docs/mistakes.md` §12b is the entry.
 *
 * The finished edges — the front edge and the lapel above it, and the hem where the
 * book takes the full length bare — are net: `allowances.ts#FINISHED_EDGE`.
 */
const A = JACKET_SEAM_ALLOWANCE;

/**
 * ...except the **centre back seam**, which is net, and this draft says so as plainly as
 * the lounge does: *"(The back seam is seamed in the mark.)"* — which is also why 11 takes
 * the across-back plus one seam.
 */
export const CENTRE_BACK_NET = 0;

/** The overcoat's own worked example: the same body p. 141 prints, and the same eight the lounge takes. */
export const OVERCOAT_EXAMPLE_MEASURES: JacketMeasures = {
  naturalWaist: 16.5,
  fullLength: 45.5,
  xBack: 7.75,
  toElbow: 21,
  toCuff: 32,
  chest: 36,
  waist: 32,
  seat: 38.5,
};

export interface DraftedOvercoatPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: OvercoatPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  /** The shaped edges, for the table, the joins and the tests. */
  readonly edges: Readonly<Record<string, Path>>;
  /** What this draft's lapel is, in the terms every draft with one answers in — `lapel.ts`. */
  readonly lapel: Lapel;
}

function asPath(run: { segments: readonly Path['segments'][number][] }, start: Point): Path {
  return { start: copy(start), segments: [...run.segments] };
}

export function draftOvercoatPieces(
  m: JacketMeasures = OVERCOAT_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedOvercoatPieces {
  const p = draftOvercoat(m, t).points;

  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p), p['0']),
    'back shoulder': asPath(backShoulder(p, t), p['8']),
    'back scye': asPath(backScye(p, t), p['15']),
    'back step': { start: copy(p['BS']), segments: lineRun([p['BS'], p['18']]) },
    'back side seam': asPath(backSideSeam(p), p['18']),
    'back hem': asPath(backHem(p), p['D']),
    'centre back seam': asPath(centreBackSeam(p), p['5']),

    'forepart shoulder': asPath(forepartShoulder(p, t), p['24']),
    'front scye': asPath(frontScye(p, t), p['25']),
    'forepart step': { start: copy(p['SE']), segments: lineRun([p['SE'], p['SS']]) },
    'forepart side seam': asPath(forepartSideSeam(p), p['SS']),
    'forepart hem': asPath(forepartHem(p), p['E']),
    'front edge': asPath(frontEdgeBelowBreak(p), p['FH']),
    'lapel edge': asPath(lapelEdge(p), p['LP']),
    'lapel top': asPath(lapelTop(p), p['41']),
    gorge: asPath(gorge(p, t), p['24']),
  };

  const back = backOutline(p, edges);
  const forepart = forepartOutline(p, edges);
  const lapel = overcoatLapel(p, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftOvercoatAnnotations(p), ...lapelFoldedOver(lapel)],
    points: p,
    edges,
    lapel,
  };
}

/**
 * This coat's lapel, declared: the crease from the break at 39 up to the collar stand at N,
 * the point, and **41 as the notch** — which is the one thing about this lapel that is not
 * style. The page letters the gorge's end where the lounge does not, so nothing has to be
 * minted for it and the single-breasted 1⅝in rule does not come into it.
 *
 * A **peaked** lapel: the point stands 2.58in above the notch and the top edge runs up to
 * it, which is what a double-breasted overcoat is drawn with.
 */
export function overcoatLapel(p: OvercoatPoints, edges: Record<string, Path>): Lapel {
  return {
    // Foot first — where the front edge leaves the crease — then its head at the neck.
    crease: [p['39'], p['N']],
    point: p['LP'],
    notch: p['41'],
    edges: [edges['lapel edge']!, edges['lapel top']!, edges['gorge']!],
  };
}

// -- the back ------------------------------------------------------------------

/**
 * The back, walked: neck out to 8, shoulder to 15, scye down to BS, the **step** out to 18,
 * the side seam through B and 19 to D, the hem back to 5, and the centre back seam home to
 * 0.
 *
 * No dart. All of this back's suppression is in the centre back seam (½in at the waist) and
 * the side seam (in to B, out to 19), exactly as the lounge's is — and the vent is marked on
 * it rather than cut into it.
 */
export function backOutline(p: OvercoatPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['0']),
    stretches: [
      { segments: edges['back neck']!.segments, by: A },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      // The step is NET: it is not a seam, it is the ¼in the side seam's allowance stands
      // proud of the armhole, and a turning inside a turning is not a thing.
      { segments: edges['back step']!.segments, by: 0 },
      { segments: edges['back side seam']!.segments, by: A },
      { segments: edges['back hem']!.segments, by: A },
      { segments: edges['centre back seam']!.segments, by: CENTRE_BACK_NET },
    ],
  };
}

// -- the forepart ----------------------------------------------------------------

/**
 * The forepart, walked: shoulder from 24 to 25, scye round to SE, the **step** back to SS,
 * the side seam through 33 and 34 to E, the bottom edge round through 31 to the front
 * corner, the front edge up to the break at 39, the lapel's outer edge up to the point, its
 * top edge back to the notch at 41, and the gorge home to 24.
 */
export function forepartOutline(p: OvercoatPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['24']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      { segments: edges['forepart step']!.segments, by: 0 },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: edges['forepart hem']!.segments, by: A },
      { segments: edges['front edge']!.segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel top']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['gorge']!).segments, by: A },
    ],
  };
}

