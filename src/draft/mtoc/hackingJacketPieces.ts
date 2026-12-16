/**
 * The hacking jacket's two pattern pieces — the **back** and the **forepart** — built
 * the lounge's way, with the slit and its inlay as the one structural difference.
 *
 * The lounge's own header carries the arguments that still hold here: two pieces rather
 * than three, the two side seams crossing, the darts marked on the piece rather than cut
 * out of it, and the ¼in step between armhole and side seam.
 *
 * What is new is that **each side seam becomes three edges at the tack**: the seam down
 * to it, a net step out to the inlay's outer edge, and the inlay itself, which carries
 * `INLAY` — an edge that takes more than its ¼in seam. The piece is cut outside the book's slit line and folded back onto it; see
 * `hackingJacketSeams.ts#backVent` for why that is outside rather than inside.
 *
 * The type seam is the reefer's: the shared recipes are typed at `JacketPoints`, and
 * this draft keeps every id they touch (it drops only FW, FR and RD, which the shared
 * recipes never name),
 * so the cast below is safe and a mistake in it fails loudly in `resolvePoints` long
 * before this file runs.
 */

import { lineRun, reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { lapelFoldedOver, type Lapel } from '../lapel';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import { figureIn, type SeamTuning } from '../figures';
import { JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { copy, flipOutline, flipRing } from '../pieces';
import { asPath, jacketEaseOf, lengthBelow, type JacketEase } from './loungeJacketPieces';
import type { JacketPoints } from './loungeJacket';
import {
  backNeck,
  backScye,
  backShoulder,
  centreBackSeam,
  forepartShoulder,
  frontScye,
  gorge,
  lapelTop,
} from './loungeJacketSeams';
import {
  HACKING_EXAMPLE_MEASURES,
  INLAY,
  draftHacking,
  type HackingPointId,
  type HackingPoints,
} from './hackingJacket';
import { draftHackingAnnotations } from './hackingJacketAnnotations';
import { hemAndFrontEdgeFromPlate } from './hackingJacketFromPlate';
import {
  HACKING_JACKET_FIGURES,
  backHem,
  backSideSeam,
  backVent,
  forepartHemUnderInlay,
  forepartSideSeam,
  forepartVent,
  lapelEdge,
} from './hackingJacketSeams';

/** A straight edge from a list of points — the slit's three lines are all straight. */
function line(points: readonly Point[]): Path {
  return { start: copy(points[0]!), segments: lineRun([...points]) };
}

/**
 * Every seam carries ¼in — Ch X, p. 94, for the whole chapter. The finished edges — the
 * front edge, and the hem where the book takes the length bare — are net:
 * `allowances.ts#FINISHED_EDGE`.
 */
const A = JACKET_SEAM_ALLOWANCE;

/** ...except the centre back, which is net: *"the centre back seam is sewn in the mark"*. */
const CENTRE_BACK_NET = 0;

export interface DraftedHackingPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: HackingPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  /** What this draft's lapel is — `lapel.ts`. */
  readonly lapel: Lapel;
}

export function draftHackingPieces(
  m: JacketMeasures = HACKING_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedHackingPieces {
  const points = draftHacking(m, t).points;
  const p = points as unknown as JacketPoints;

  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p), p['0']),
    'back shoulder': asPath(backShoulder(p), p['8']),
    'back scye': asPath(backScye(p), p['16']),
    'back step': { start: copy(p['17']), segments: lineRun([p['17'], p['18']]) },
    'back side seam': asPath(backSideSeam(points), p['18']),
    // The slit: a step out from the tack to the inlay's outer edge, then that edge down
    // to the hem. The inlay is OUTSIDE the book's line — see `hackingJacketSeams.ts#backVent`.
    'back vent step': line(backVent(points).step),
    'back vent': line(backVent(points).inlayEdge),
    'back hem': line(backHem(points)),
    'centre back seam': asPath(centreBackSeam(p), p['6']),
    'forepart shoulder': asPath(forepartShoulder(p), p['24']),
    'front scye': asPath(frontScye(p), p['26']),
    'forepart step': { start: copy(p['SE']), segments: lineRun([p['SE'], p['SS']]) },
    'forepart side seam': asPath(forepartSideSeam(points), p['SS']),
    'forepart vent step': line(forepartVent(points).step),
    'forepart vent': line(forepartVent(points).inlayEdge),
    'forepart hem under the inlay': line(forepartHemUnderInlay(points)),
    'lapel edge': asPath(lapelEdge(points), p['LP']),
    // The engraving's own line, traced and deformed onto the draft: F along the hem,
    // through M and round to 41. One run, not a hem plus a front edge — see
    // `hackingJacketFromPlate.ts`.
    'hem and front edge': { start: copy(p['F']), segments: hemAndFrontEdgeFromPlate((id: HackingPointId) => points[id]) },
    gorge: asPath(gorge(p, figureIn(HACKING_JACKET_FIGURES, 'gorgeHollow', t)), p['24']),
    'lapel top': asPath(lapelTop(p), p['LN']),
  };

  const back = backOutline(p, edges);
  const forepart = forepartOutline(p, edges);
  const lapel = hackingLapel(points, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftHackingAnnotations(points), ...lapelFoldedOver(lapel)],
    points,
    edges,
    lapel,
  };
}

/**
 * The hacking jacket's lapel: the lounge's again, on a button-two front, so the crease
 * runs from a button at the waist and the lapel is longer for it.
 */
export function hackingLapel(points: HackingPoints, edges: Record<string, Path>): Lapel {
  return {
    crease: [points['41'], points['N']],
    point: points['LP'],
    // NP, as on the lounge: the notch, 1⅝in back along the gorge from the lapel point.
    notch: points['NP'],
    edges: [edges['lapel edge']!, edges['lapel top']!, edges['gorge']!],
  };
}

/**
 * The back: neck out to 8, shoulder to 16, scye down to 17, the step out to 18, the side
 * seam to the tack at 19, the **slit edge** to C, the hem back to 6, and the centre back
 * seam home to 0.
 */
function backOutline(p: JacketPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['0']),
    stretches: [
      { segments: edges['back neck']!.segments, by: A },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      // Net: the step is the ¼in the side seam's allowance stands proud of the armhole.
      { segments: edges['back step']!.segments, by: 0 },
      { segments: edges['back side seam']!.segments, by: A },
      // Net: the step from the seam's own edge out to the inlay's is not a turning, it is
      // the jog between two different allowances — the same argument as the "step" at 18.
      { segments: edges['back vent step']!.segments, by: 0 },
      // Below the tack the seam is not sewn. The cloth is cut out here and folded back on
      // the book's own 19 -> C, so this edge carries the whole inlay.
      { segments: edges['back vent']!.segments, by: INLAY },
      { segments: edges['back hem']!.segments, by: A },
      { segments: edges['centre back seam']!.segments, by: CENTRE_BACK_NET },
    ],
  };
}

/**
 * The forepart: shoulder from 24 to 26, scye round to SE, the step back to SS, the side
 * seam to the tack at 34, the **slit edge** to F, the traced bottom-and-front edge round
 * to 41, the lapel's edge up to the point, its top edge back to the notch, and the gorge
 * home.
 */
function forepartOutline(p: JacketPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['24']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      { segments: edges['forepart step']!.segments, by: 0 },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: edges['forepart vent step']!.segments, by: 0 },
      { segments: edges['forepart vent']!.segments, by: INLAY },
      // ...and back along the bottom to F, where the traced edge picks the hem up.
      { segments: edges['forepart hem under the inlay']!.segments, by: A },
      { segments: edges['hem and front edge']!.segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel top']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['gorge']!).segments, by: A },
    ],
  };
}

/**
 * What the finished coat measures — the lounge's own arithmetic over this draft's points,
 * as the reefer's is. Every quantity it touches (22, 5, 33, B, the two dart widths) means
 * the same thing here; only the figures differ.
 */
export function hackingEase(m: JacketMeasures = HACKING_EXAMPLE_MEASURES): JacketEase {
  return jacketEaseOf(draftHacking(m).points as unknown as JacketPoints, m);
}

/**
 * The book's own check on the hem: *"The respective lengths of back and forepart
 * side-seams must agree; they should be checked before cutting."*
 *
 * Measured from the balance mark down, which is where the two edges are sewn to each
 * other — above it the back is deliberately the longer by the ⅜in that is eased in. The
 * slit edges are included: they are the same seam, tacked at the top and open below.
 */
export function sideSeamCheck(m: JacketMeasures = HACKING_EXAMPLE_MEASURES): {
  back: number;
  forepart: number;
  difference: number;
  slit: number;
} {
  const { edges, points } = draftHackingPieces(m);
  // The slit's own edges are the FOLD lines — the book's 19 -> C and 34 -> F — not the
  // inlay's outer edges, which are those offset an inch and are the same length anyway.
  const slit = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);
  const back = lengthBelow(edges['back side seam']!, points['BM']) + slit(points['19'], points['C']);
  const forepart = lengthBelow(edges['forepart side seam']!, points['BM']) + slit(points['34'], points['F']);
  return { back, forepart, difference: back - forepart, slit: slit(points['19'], points['C']) };
}
