/**
 * The three-button jacket's **four** pattern pieces — the block's back, side panel and
 * front, and the page's own **collar**.
 *
 * The back and the side panel are the block's edge for edge, so they are walked by the
 * block's own recipes and their two paper gaps (8 cm and 2 cm) are still in the layout:
 * see `basicJacket.ts`'s header before reading a coordinate. The front's walk is the
 * same ring pp. 101–102's front is — hem (shortened) → the cut-away and the lapel → the
 * gorge → what is left of the neckline — so the whole walk is that draft's
 * (`twoButtonJacketPieces.ts#frontVariationPieces`) and what this file passes it is the
 * two edges this page draws differently: its own traced cut-away and its own collar
 * round. Everything else it prints, pp. 101–102 print in the same words.
 *
 * The **collar overlaps the front** in the layout, because the lapel's corner is drawn
 * onto the front pattern and the collar is then built off the front's own break. That is
 * the drawing, not a paper gap to be closed.
 */

import { flatten } from '../../geom/path';
import type { Path } from '../../geom/types';
import type { Annotation, Piece } from '../../model/types';
import type { AllowedRing } from '../allowances';
import type { SeamTuning } from '../figures';
import type { MullerJacketDerived, MullerJacketMeasures } from './basicJacket';
import type { PocketAndDart } from './jacketPieces';
import type { MullerTwoButtonPoints } from './twoButtonJacket';
import { collarCheckOf, frontVariationPieces, lapelWidthOf, type MullerCollarCheck } from './twoButtonJacketPieces';
import {
  MULLER_THREE_BUTTON_EXAMPLE_MEASURES,
  draftMullerThreeButton,
  type MullerThreeButtonPoints,
} from './threeButtonJacket';
import { draftMullerThreeButtonAnnotations } from './threeButtonJacketAnnotations';
import { collarOuterEdge, frontEdge } from './threeButtonJacketSeams';
import type { Lapel } from '../lapel';

export interface DraftedMullerThreeButtonPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: MullerThreeButtonPoints;
  readonly d: MullerJacketDerived;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  /** What this front's lapel is — the same declaration pp. 101-102 make, over its own points. */
  readonly lapel: Lapel;
  readonly pocket: PocketAndDart;
}

export function draftMullerThreeButtonPieces(
  m: MullerJacketMeasures = MULLER_THREE_BUTTON_EXAMPLE_MEASURES,
  tuning?: SeamTuning,
): DraftedMullerThreeButtonPieces {
  const { points, d } = draftMullerThreeButton(m);
  // The shared walk is typed at pp. 101-102's ids, whose table this one is a superset
  // of. A recipe reaching for an id this draft does not carry would have thrown in
  // `resolvePoints` long before this file ran.
  const q = points as unknown as MullerTwoButtonPoints;
  const built = frontVariationPieces(
    q,
    // The two edges this page draws for itself: its own traced cut-away, and its own
    // collar round (0.59 against pp. 101-102's 0.46).
    { frontEdge: frontEdge(points), collarOuter: collarOuterEdge(points, tuning) },
    draftMullerThreeButtonAnnotations(points),
    tuning,
  );
  return { ...built, points, d };
}

/**
 * p. 103's final check, in one figure: *"Verify the seam length of the collar. The
 * collar line should be about 1 cm shorter than the neckline since the collar will be
 * stretched during the seam shaping process."*
 *
 * The **neckline** the collar is sewn to is the back's whole neck edge plus what is left
 * of the front's after the lapel has cut it away — the two meeting at the shoulder seam.
 * The **collar line** is the collar's own neck seam from the stand point down to the same
 * end.
 *
 * Reported rather than driven: the collar line's length is decided by the 1.5 cm collar
 * roll and by the block's own back neckline, and this is the page's own instrument for
 * judging them.
 */
export function mullerThreeButtonCollarCheck(
  m: MullerJacketMeasures = MULLER_THREE_BUTTON_EXAMPLE_MEASURES,
  tuning?: SeamTuning,
): MullerCollarCheck {
  return collarCheckOf(draftMullerThreeButtonPieces(m, tuning).edges);
}

/**
 * The **lapel's width**, measured square to the lapel break at the 10 cm point — the one
 * figure this front is drafted from that can also be read off the finished piece, and the
 * check that the mirror came out.
 *
 * The page measures 8 cm from the break to the lapel point *before* mirroring; after
 * mirroring the same 8 stands on the other side, so the finished lapel is 8 wide square to
 * its own break and 16 across from edge to edge through it.
 */
export function mullerThreeButtonLapelWidth(
  m: MullerJacketMeasures = MULLER_THREE_BUTTON_EXAMPLE_MEASURES,
): { drawnOn: number; asCut: number } {
  return lapelWidthOf(draftMullerThreeButton(m).points as unknown as MullerTwoButtonPoints);
}

/**
 * How far the finished **cut-away stands behind the centre front at the hip line** —
 * fig. 1's other dimension of its own drawn edge, labelled `approx. 1` and drawn at 1.15.
 *
 * Nothing hangs off it: it is a check on the traced run between two of its anchors, which
 * is the one stretch of that run nothing else pins.
 */
export function mullerThreeButtonCutawayAtHip(
  m: MullerJacketMeasures = MULLER_THREE_BUTTON_EXAMPLE_MEASURES,
): number {
  const { points: p, edges } = draftMullerThreeButtonPieces(m);
  const run = flatten(edges['front edge']!);
  const y = p.hipCB.y;
  for (let i = 1; i < run.length; i += 1) {
    const a = run[i - 1]!;
    const b = run[i]!;
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) {
      const t = (y - a.y) / (b.y - a.y);
      return p.cfHem.x - (a.x + (b.x - a.x) * t);
    }
  }
  throw new Error('mullerThreeButtonCutawayAtHip: the front edge never reaches the hip line');
}

/**
 * The **overlap at the upper buttonhole**, off the finished front edge — p. 103's own
 * limit: *"The overlap should not exceed 1.6 – 1.8 cm at the upper buttonhole."*
 *
 * Measured on the drawn edge rather than on `upperOverlap`, which is where the draft puts
 * it: the two are the same point by construction, and this reads it back off the run that
 * was traced so the check is against what is cut.
 */
export function mullerThreeButtonUpperOverlap(
  m: MullerJacketMeasures = MULLER_THREE_BUTTON_EXAMPLE_MEASURES,
): number {
  const { points: p } = draftMullerThreeButton(m);
  const t = (p.upperOverlap.y - p.waistCF.y) / (p.chestCF.y - p.waistCF.y);
  return p.upperOverlap.x - (p.waistCF.x + t * (p.chestCF.x - p.waistCF.x));
}
