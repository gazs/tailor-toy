/**
 * The First Course lounge jacket's two pattern pieces — the **back** and the
 * **forepart** — and what is cut out of them.
 *
 * Two pieces a side, as MTOC's lounge is, with the side body's work done by darts:
 * the waist surplus is split at the side seam, two-thirds of it, and the remaining
 * third — plus ⅙in the book's own arithmetic does not have, see
 * `loungeJacket.ts#SIDE_SEAM_SHARE` — goes into an under-arm dart and a front dart.
 *
 * Three things to know before reading a coordinate:
 *
 * - **The two side seams cross.** The back's goes in to 6X at the waist and out to 15
 *   at the seat; the forepart's goes out to 26 and back past 7X to 27. So the pieces
 *   are drafted with a *gap* between their side-seam edges at the waist and an
 *   *overlap* below it. They are separate rings on shared construction lines.
 * - **Both darts float.** Neither touches an edge: each runs from inside the piece down
 *   to the pocket mouth, which is itself a slit in the middle of the cloth. They are
 *   **marked** on the piece as fold lines rather than routed into its ring — a dart on a
 *   pattern is something you sew, not a hole you cut, and routing it on a zero-width
 *   bridge draws a line from the dart to the hem that is not there
 *   (`mtoc/loungeJacketPieces.ts` carries that argument).
 * - **The step.** The armhole and the side seam do not meet at a point on either piece;
 *   there is a ¼in jog between them on each, and the book draws both.
 */

import { reverseRun } from '../../geom/path';
import { edgeLength } from '../../geom/arclen';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import type { SeamTuning } from '../figures';
import { lapelFoldedOver, type Lapel } from '../lapel';
import { JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { FC_JACKET_EXAMPLE_MEASURES } from '../jacketMeasures';
import { copy, flipOutline, flipRing } from '../pieces';
import { draftFcJacketAnnotations } from './loungeJacketAnnotations';
import {
  FRONT_DART_WIDTH,
  UNDER_ARM_DART_WIDTH,
  draftFcJacket,
  type FcJacketPoints,
} from './loungeJacket';
import { fcJacketEdges } from './loungeJacketSeams';

/**
 * Every seam carries ¼in — except the centre back, and this book says so in one sentence
 * on p. 69: *"The back is now complete. The centre seam is sewn **in the mark**; all other
 * seams are allowed for in the working of the draft."*
 *
 * That is the whole allowance rule for this draft, stated on the page rather than in a
 * chapter preamble, and it settles both halves at once: the centre back is net, everything
 * else carries a turning. MTOC's Diagram 15 reaches the same two conclusions from two
 * different places — Ch X's *"allowance is made for ¼″ seams"* and its own parenthesis at
 * 12 — and 10's *"plus ¼in."* here is that parenthesis with the reason left out.
 *
 * The finished edges — the front edge and the lapel above it, and the hem where the
 * book takes the full length bare — are net: `allowances.ts#FINISHED_EDGE`.
 */
const A = JACKET_SEAM_ALLOWANCE;
const CENTRE_BACK_NET = 0;

export interface DraftedFcJacketPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: FcJacketPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  /** The shaped edges, for the table, the joins and the tests. */
  readonly edges: Readonly<Record<string, Path>>;
  /** What this draft's lapel is, in the terms every draft with one answers in — `lapel.ts`. */
  readonly lapel: Lapel;
}

export function draftFcJacketPieces(
  m: JacketMeasures = FC_JACKET_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedFcJacketPieces {
  const p = draftFcJacket(m, t).points;
  const edges = fcJacketEdges(p, t);

  const back = backOutline(p, edges);
  const forepart = forepartOutline(p, edges);
  const lapel = fcLoungeLapel(p, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftFcJacketAnnotations(p), ...lapelFoldedOver(lapel)],
    points: p,
    edges,
    lapel,
  };
}

/**
 * This draft's lapel, declared: the crease from D up to the collar stand at 33, the point
 * at H, the notch the tailor's rule puts on the gorge, and the two edges it is drawn on.
 *
 * **Two edges, not three.** MTOC's lounge has a gorge, a lapel top and a lapel edge,
 * because its engraving draws a notch; this page draws none — the gorge runs 21 → 32 → H
 * and the lapel's edge comes straight back down from H — so there is no top edge to name.
 * `lapelMeasures` reports the notch's place off the gorge all the same, which is what lets
 * the two lapels be compared on one table.
 */
export function fcLoungeLapel(p: FcJacketPoints, edges: Readonly<Record<string, Path>>): Lapel {
  return {
    crease: [p['D'], p['33']],
    point: p['H'],
    notch: p['NP'],
    edges: [edges['lapel edge']!, edges['gorge']!],
  };
}

// -- the back ------------------------------------------------------------------

/**
 * The back, walked: neck out to 9, shoulder to 12, scye down to 13, the **step** out to
 * SS, the side seam to BB, the hem back to CB, and the centre back seam home to 0.
 *
 * No dart. This draft takes nothing out of the back at all — its suppression is entirely
 * in the centre back seam (½in at the waist and the seat) and in the side seam (in to 6X
 * and out to 15).
 */
function backOutline(p: FcJacketPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['0']),
    stretches: [
      { segments: edges['back neck']!.segments, by: A },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      // The step is NET. It is not a seam: it is the ¼in the side seam's allowance stands
      // proud of the armhole, and a turning inside a turning is not a thing.
      { segments: edges['back step']!.segments, by: 0 },
      { segments: edges['back side seam']!.segments, by: A },
      { segments: edges['back hem']!.segments, by: A },
      // The one net edge on either piece: "the centre seam is sewn in the mark".
      { segments: edges['centre back seam']!.segments, by: CENTRE_BACK_NET },
    ],
  };
}

// -- the forepart ---------------------------------------------------------------

/**
 * The forepart, walked: shoulder from 21 to 25, scye round to SE, the **step** back to SS,
 * the side seam to 28, the hem out to RH, the front edge up to D, the lapel's edge to H,
 * and the gorge home to 21.
 */
function forepartOutline(p: FcJacketPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['21']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      { segments: edges['forepart step']!.segments, by: 0 },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: edges['forepart hem']!.segments, by: A },
      { segments: reverseRun(edges['front edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['gorge']!).segments, by: A },
    ],
  };
}

// -- what the finished garment measures -------------------------------------------

/**
 * The chest and waist the coat finishes at, and how much of each is ease.
 *
 * One implementation, used by the draft table and the tests — `docs/mistakes.md` §17 is
 * about what happens to a number written down twice.
 *
 * The chest is measured 1 → 20, centre back to centre line, less the two turnings at the
 * side seam and none at the centre back, which is the tailor's convention. It comes out at
 * body + 4½in at every size, because 20 is *"half chest measure plus 2¾in."* — **exactly
 * MTOC's figure**, so the two books finish this coat at the same chest.
 *
 * **The waist amounts do not add up, and that is the book's arithmetic rather than this
 * draft's.** The tape is applied at ½ waist + 2½in from 6 to A; the side seam takes two
 * thirds of what is left over; the two darts take the ½in and ¼in the same paragraph
 * states — which is ⅙in more than the third that remains. So the finished half comes out
 * ⅙in under the 18in the tape was set at. See `loungeJacket.ts#SIDE_SEAM_SHARE`, and the
 * module's open list.
 */
export interface FcJacketEase {
  readonly chestFinished: number;
  readonly chestEase: number;
  readonly waistFinished: number;
  readonly waistEase: number;
  /** What the tape asked for, on the half: ½ waist + 2½in less the two turnings. */
  readonly waistIntended: number;
}

export function fcJacketEase(m: JacketMeasures = FC_JACKET_EXAMPLE_MEASURES): FcJacketEase {
  const p = draftFcJacket(m).points;
  const chestHalf = p['20'].x - p['1'].x - CENTRE_BACK_NET - 2 * A;
  const waistHalf =
    p['B'].x -
    p['6'].x -
    (p['26'].x - p['6X'].x) -
    UNDER_ARM_DART_WIDTH -
    FRONT_DART_WIDTH -
    CENTRE_BACK_NET -
    2 * A;
  return {
    chestFinished: chestHalf * 2,
    chestEase: chestHalf * 2 - m.chest,
    waistFinished: waistHalf * 2,
    waistEase: waistHalf * 2 - m.waist,
    waistIntended: (m.waist / 2 + 2.5 - 2 * A) * 2,
  };
}

/** The armhole, as the two drafted halves add up — what a sleeve would have to fit. */
export function fcScyeLength(m: JacketMeasures = FC_JACKET_EXAMPLE_MEASURES): {
  back: number;
  front: number;
  total: number;
} {
  const { edges } = draftFcJacketPieces(m);
  const back = edgeLength(edges['back scye']!);
  const front = edgeLength(edges['front scye']!);
  return { back, front, total: back + front };
}
