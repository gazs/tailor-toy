/**
 * The blazer's two pattern pieces.
 *
 * The **forepart is the lounge's forepart with its own front**: shoulder, scye, step,
 * side seam and hem are the lounge's recipes over the blazer's points, and the walk up
 * the front is the lounge's too — hem, front edge, lapel edge, lapel top, gorge — because
 * this is a single-breasted coat with a cut-away front, drafted the same way.
 *
 * The **back is not quite the lounge's**, and it is the one place where a piece rather
 * than a figure changes. p. 110: *"When the blazer is being cut from a material with a
 * very prominent design (as the one shown here), it is better to mark the centre
 * back-seam straight down in the construction line, as shown from 0 to 4. If the material
 * is plain, or if the figure requires it, the contour of the lounge back-seam may be
 * followed, as indicated by the dash lines 1–5–6."* Diagram 20 draws a boldly striped
 * cloth and draws the straight seam solid with the lounge's contour dashed behind it, so
 * **the straight back is the model** and it is what this draft cuts: the centre back runs
 * 0 → 4 and the hem reaches it at 4 rather than at 6.
 *
 * 5 and 6 stay in the table. 5 is where the waist tape starts whichever back is cut, and
 * the pair are the dashed alternative the page offers; what changes is only which line
 * the piece is cut on.
 *
 * The cast from `BlazerPoints` to `JacketPoints` where a shared recipe is called is the
 * price of the shared table, as it is on the reefer: the recipes are typed at the lounge's
 * full id union, this draft keeps every id they touch, and a recipe reaching for a dropped
 * id would throw in `resolvePoints` long before this file ran.
 */

import { lineRun, reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { lapelFoldedOver, type Lapel } from '../lapel';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import { figureIn, type SeamTuning } from '../figures';
import { JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { copy, flipOutline, flipRing } from '../pieces';
import { buildRun } from '../seams';
import { draftBlazerAnnotations } from './blazerAnnotations';
import { BLAZER_JACKET_FIGURES, backShoulder, frontEdgeBelowBreak } from './blazerSeams';
import {
  BLAZER_EXAMPLE_MEASURES,
  draftBlazer,
  underArmDart,
  type BlazerPoints,
} from './singleBreastedBlazer';
import type { JacketPoints } from './loungeJacket';
import { asPath, type JacketEase } from './loungeJacketPieces';
import {
  backNeck,
  backScye,
  backSideSeam,
  forepartHem,
  forepartShoulder,
  forepartSideSeam,
  frontEdge,
  frontScye,
  gorge,
  lapelTop,
} from './loungeJacketSeams';

const A = JACKET_SEAM_ALLOWANCE;

/** *"the centre back seam is sewn in the mark"* — the lounge's one net edge, and this draft's too. */
const CENTRE_BACK_NET = 0;

export interface DraftedBlazerPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: BlazerPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  /** What this draft's lapel is — `lapel.ts`. */
  readonly lapel: Lapel;
}

export function draftBlazerPieces(
  m: JacketMeasures = BLAZER_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedBlazerPieces {
  const points = draftBlazer(m, t).points;
  const p = points as unknown as JacketPoints;

  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p), p['0']),
    // This draft's own: the guide is the 8–16 connect line, not the lounge's midway point.
    'back shoulder': asPath(backShoulder(points, t), points['8']),
    'back scye': asPath(backScye(p), p['16']),
    'back step': { start: copy(p['17']), segments: lineRun([p['17'], p['18']]) },
    'back side seam': asPath(backSideSeam(p), p['18']),
    // The striped-cloth back: the hem runs to 4 and the seam straight up from it.
    'back hem': asPath(backHem(points), points['C']),
    'centre back seam': asPath(centreBackSeam(points), points['4']),
    'forepart shoulder': asPath(forepartShoulder(p, t), p['24']),
    'front scye': asPath(frontScye(p, t), p['26']),
    'forepart step': { start: copy(p['SE']), segments: lineRun([p['SE'], p['SS']]) },
    'forepart side seam': forepartSideSeam(p),
    'forepart hem': asPath(forepartHem(p), p['F']),
    'lapel edge': asPath(frontEdge(p), p['LP']),
    // 41 straight to the waist and then a sweep into the hem — `blazerSeams.ts` says why
    // this one is constructed where the lounge's is traced.
    'front edge': asPath(frontEdgeBelowBreak(points, t), points['41']),
    gorge: asPath(gorge(p, figureIn(BLAZER_JACKET_FIGURES, 'gorgeHollow', t)), p['24']),
    'lapel top': asPath(lapelTop(p), p['LN']),
  };

  const back = backOutline(points, edges);
  const forepart = forepartOutline(points, edges);
  const lapel = blazerLapel(points, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftBlazerAnnotations(points, t), ...lapelFoldedOver(lapel)],
    points,
    edges,
    lapel,
  };
}

/**
 * The **centre back seam, straight from 4 to 0** — the striped-cloth back the page calls
 * for and the plate draws solid.
 *
 * The lounge's runs 6 → 5 → 1 → 0, hollowed ½in at the waist and the hem; this one is the
 * construction line itself. It arrives at 0 vertically either way, which is what the back
 * neck's tangent there depends on, and it stays **net** — *"the back seam is, as in the
 * previous drafts, sewn in the mark."*
 */
function centreBackSeam(p: BlazerPoints) {
  return buildRun(p, '4', [{ kind: 'line', to: '0' }]);
}

/**
 * The bottom of the back, C → **4**, along the bottom line.
 *
 * Level, and square to a centre back seam that is now dead vertical for its whole length —
 * which the mirror join at the centre back needs, and which this back gives more plainly
 * than the lounge's does (there the seam is vertical only below 5).
 */
function backHem(p: BlazerPoints) {
  return buildRun(p, 'C', [{ kind: 'line', to: '4' }]);
}

/**
 * The blazer's lapel: the lounge's three edges over this front's own points, rolled to a
 * top button 2¼in below the chest line.
 */
export function blazerLapel(p: BlazerPoints, edges: Record<string, Path>): Lapel {
  return {
    crease: [p['41'], p['N']],
    point: p['LP'],
    notch: p['NP'],
    edges: [edges['lapel edge']!, edges['lapel top']!, edges['gorge']!],
  };
}

/**
 * The back, walked: neck out to 8, shoulder to 16, scye down to 17, the step out to 18,
 * the side seam to C, the hem back to 4, and the centre back seam home to 0.
 *
 * The lounge's walk with its last two stretches ending on 4 instead of 6 — see the header.
 * No dart, as on every back in this chapter.
 */
function backOutline(p: BlazerPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['0']),
    stretches: [
      { segments: edges['back neck']!.segments, by: A },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      // Net: the step is the allowance made visible, not a seam.
      { segments: edges['back step']!.segments, by: 0 },
      { segments: edges['back side seam']!.segments, by: A },
      { segments: edges['back hem']!.segments, by: A },
      { segments: edges['centre back seam']!.segments, by: CENTRE_BACK_NET },
    ],
  };
}

/**
 * The forepart, walked: shoulder from 24 to 26, scye round to SE, the step back to SS, the
 * side seam to F, the hem out to RD, the front edge up to the lapel point, the lapel's top
 * edge back to the notch, and the gorge home to 24.
 *
 * The lounge's walk exactly. **One dart instead of two**, and it is marked on the piece
 * rather than cut out of it for the lounge's reasons — `loungeJacketPieces.ts` carries
 * that argument.
 */
function forepartOutline(p: BlazerPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['24']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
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

/**
 * What the finished blazer measures — and it is **not** the lounge's arithmetic, in two
 * places, both of them this page's own.
 *
 * - **The waist is measured from the back line, not from 5.** *"With regard to the waist,
 *   if the whole back is adopted, the ½″ existing between 2 and 5 need not be calculated
 *   when measuring up the ½ waist. The little extra ease will be an advantage in this type
 *   of garment."* The straight back seam is what this draft cuts, so that half inch stays
 *   in the coat.
 * - **There is one dart, not two**, and it takes a flat ½in rather than E→30.
 *
 * The chest is the chapter's, unchanged: 22 is *"½ chest measure plus 2¾″"* in every draft
 * here, so the coat finishes at body + 4½in at every size.
 */
export function blazerEase(m: JacketMeasures = BLAZER_EXAMPLE_MEASURES): JacketEase {
  const p = draftBlazer(m).points;
  const chestHalf = p['22'].x - p['1'].x - CENTRE_BACK_NET - 2 * A;
  const waistHalf =
    p['30'].x - p['2'].x - (p['33'].x - p['B'].x) - underArmDart(p).width - CENTRE_BACK_NET - 2 * A;
  return {
    chestFinished: chestHalf * 2,
    chestEase: chestHalf * 2 - m.chest,
    waistFinished: waistHalf * 2,
    waistEase: waistHalf * 2 - m.waist,
  };
}

