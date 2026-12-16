/**
 * The Tailor & Cutter sleeve's two pattern pieces — the **top sleeve** and the **under
 * sleeve** — and the checks the page can be held to.
 *
 * Drafted one over the other on the same frame, as this trade draws every two-piece
 * sleeve and as Müller's pp. 91–94 draw theirs. What the two halves share is the **hem
 * line** and the **hindarm below the cap**; what separates them is an inch at the forearm
 * and three quarters of an inch at the back corner, both of them figures the page writes.
 *
 * ---------------------------------------------------------------------------
 * TWO PIECES, AND ONLY ONE OF THEM IS DIMENSIONED AT THE BACK
 * ---------------------------------------------------------------------------
 * The plate draws **one** hindarm line and one chord for it. The `¾` at the top is the
 * whole of what it says about the under half's back edge, so the under sleeve's hindarm is
 * drafted as the top sleeve's finishing three quarters of an inch lower — through the same
 * elbow point, on the same chord, to the same cuff corner. That leaves the two hindarms
 * three quarters of an inch apart in length, which `reeferSleeveSeamPairs` prints; the
 * forearms come out level, which is what says the inch between them is the whole front
 * story.
 *
 * ---------------------------------------------------------------------------
 * AND THE UNDER HALF IS STEPPED AT BOTH ENDS OF ITS CAP
 * ---------------------------------------------------------------------------
 * ¼in at `U` and ¼in at `UF`, cut net, with the cap drawn between the two — the tailor's
 * instruction, and the pair MTOC's book asks for in words at its own 16 and 19. Both are cut
 * on the bearing the page's own two V's are drawn at, 39° off the vertical they stand on and
 * kicking out toward the head, rather than square to the seam. The allowance on the rest of
 * the ring is what they step for, so they carry none themselves.
 */

import { edgeLength } from '../../geom/arclen';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing } from '../allowances';
import type { SeamTuning } from '../figures';
import { lastAnswer } from '../engine';
import { breakDeg } from '../joins';
import { copy, flipOutline, flipRing } from '../pieces';
import { endTangent, startTangent } from '../seams';
import { draftReeferSleeve, type ReeferSleevePoints } from './sleeve';
import { draftReeferSleeveAnnotations } from './sleeveAnnotations';
import { REEFER_SEAM_ALLOWANCE } from './reeferMeasures';
import { reeferSleeveEdges } from './sleeveSeams';
import {
  REEFER_SLEEVE_EXAMPLE_MEASURES,
  reeferSleeveDerived,
  type ReeferSleeveMeasures,
} from './sleeveMeasures';

/**
 * ¼in on every edge, the coat's own — **carried, not read**. This page states no
 * allowance because it states nothing at all, and its two house books put every coat draft
 * in the trade's standard quarter. A sleeve hem is usually left with an inlay on top of
 * that; the page draws none and none is invented. On the tailor's list.
 */
const A = REEFER_SEAM_ALLOWANCE;

export interface DraftedReeferSleeve {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: ReeferSleevePoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
}

export const draftReeferSleevePieces: (m?: ReeferSleeveMeasures, t?: SeamTuning) => DraftedReeferSleeve = lastAnswer(draftReeferSleevePiecesEach);

function draftReeferSleevePiecesEach(
  m: ReeferSleeveMeasures = REEFER_SLEEVE_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedReeferSleeve {
  const p = draftReeferSleeve(m, t).points;
  const edges = reeferSleeveEdges(p, t);

  const top: AllowedRing = {
    start: copy(p['T']),
    stretches: [
      { segments: edges['top sleeve cap']!.segments, by: A },
      { segments: edges['top sleeve forearm']!.segments, by: A },
      { segments: edges['top sleeve hem']!.segments, by: A },
      { segments: edges['top sleeve hindarm']!.segments, by: A },
    ],
  };
  const under: AllowedRing = {
    start: copy(p['U']),
    stretches: [
      // The two steps are NET: they are the jog the seam's allowance stands proud by, and a
      // turning inside a turning is not a thing. MTOC's own sleeve is built the same way.
      { segments: edges['under sleeve step at the hindarm']!.segments, by: 0 },
      { segments: edges['under sleeve cap']!.segments, by: A },
      { segments: edges['under sleeve step at the forearm']!.segments, by: 0 },
      { segments: edges['under sleeve forearm']!.segments, by: A },
      { segments: edges['under sleeve hem']!.segments, by: A },
      { segments: edges['under sleeve hindarm']!.segments, by: A },
    ],
  };

  return {
    pieces: [
      makePiece(flipOutline(cutLine(top)), { label: 'topsleeve' }),
      makePiece(flipOutline(cutLine(under)), { label: 'undersleeve' }),
    ],
    rings: { 'topsleeve': flipRing(top), 'undersleeve': flipRing(under) },
    annotations: draftReeferSleeveAnnotations(p),
    points: p,
    edges,
  };
}

/**
 * The **cap against the armhole it goes into** — the one check this page can be held to,
 * and the reason its `SCYE` matters.
 *
 * Both halves' caps together against the coat's own drafted armhole. The page prints no
 * ease figure of its own; Müller's p. 95 asks 7–10 % for a bespoke coat and that is the
 * only ruler in any source here, so it is what this is read against.
 */
export function reeferSleeveCapEase(m: ReeferSleeveMeasures = REEFER_SLEEVE_EXAMPLE_MEASURES): {
  readonly cap: number;
  readonly topCap: number;
  readonly underCap: number;
  readonly armhole: number;
  readonly easePercent: number;
} {
  const { edges } = draftReeferSleevePieces(m);
  const topCap = edgeLength(edges['top sleeve cap']!);
  const underCap = edgeLength(edges['under sleeve cap']!);
  const armhole = reeferSleeveDerived(m).scye;
  return {
    cap: topCap + underCap,
    topCap,
    underCap,
    armhole,
    easePercent: ((topCap + underCap - armhole) / armhole) * 100,
  };
}

/** The two pairs of edges that get sewn to each other, and how far apart they come out. */
export function reeferSleeveSeamPairs(
  m: ReeferSleeveMeasures = REEFER_SLEEVE_EXAMPLE_MEASURES,
): readonly { readonly label: string; readonly a: number; readonly b: number }[] {
  const { edges } = draftReeferSleevePieces(m);
  const L = (name: string): number => edgeLength(edges[name]!);
  return [
    {
      label: 'forearm: top FA→TH against under UF→UH',
      a: L('top sleeve forearm'),
      b: L('under sleeve forearm'),
    },
    {
      label: 'hindarm: top C1→T against under C1→U',
      a: L('top sleeve hindarm'),
      b: L('under sleeve hindarm'),
    },
  ];
}

/**
 * What the outline turns at the four corners the page leaves undesigned, in degrees.
 *
 * The under half's two are taken **across its step**: the direction its cap arrives on
 * against the direction the seam leaves on, the step's own two right angles ignored. That
 * is the number that says whether the cap and the seam are one line once the sleeve is sewn
 * up; the jog between them is the allowance, not a turn in the shape.
 */
export function reeferSleeveChecks(
  m: ReeferSleeveMeasures = REEFER_SLEEVE_EXAMPLE_MEASURES,
): {
  readonly topAtForearm: number;
  readonly topAtHindarm: number;
  readonly underAtForearm: number;
  readonly underAtHindarm: number;
} {
  const { edges } = draftReeferSleevePieces(m);
  const arrive = (name: string) => endTangent(edges[name]!.start, edges[name]!.segments);
  const leave = (name: string) => startTangent(edges[name]!.start, edges[name]!.segments);
  return {
    // Walked round each ring: the cap arrives at the forearm corner and the forearm leaves
    // it; the hindarm arrives at the back corner and the cap leaves it.
    topAtForearm: breakDeg(arrive('top sleeve cap'), leave('top sleeve forearm')),
    topAtHindarm: breakDeg(arrive('top sleeve hindarm'), leave('top sleeve cap')),
    underAtForearm: breakDeg(arrive('under sleeve cap'), leave('under sleeve forearm')),
    underAtHindarm: breakDeg(arrive('under sleeve hindarm'), leave('under sleeve cap')),
  };
}
