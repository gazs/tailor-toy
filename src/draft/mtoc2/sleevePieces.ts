/**
 * The ladies' sleeve's two pattern pieces — the **top sleeve** and the **under-half** —
 * and the checks the page can be held to.
 *
 * Drafted one over the other on the same frame, as every two-piece sleeve in this trade
 * is. What the two halves share is the cuff line and, below the elbow, nearly the same
 * forearm; what separates them is the ½in the under-half stands inside at the forearm's
 * top and at both cuff corners, and the 1in at the elbow on the hindarm side — all four
 * figures the page prints.
 *
 * **A ¼in seam on every edge**, against p. 130's "constructed net": the plate draws a notch
 * at UT, and a notch is the allowance made visible — `sleeve.ts`'s header has the tailor's
 * rule. So every drafted line is a cut line with the seam in it and the stitching runs ¼in
 * inside; the ½in the under-half stands inside is geometry, not a turning. The under scye
 * carries **the usual notches at both ends** —
 * the tailor's instruction, Vol. I's steps at 16 and 19, and the V the plate draws at UT:
 * the outline STEPS ¼in from where the seam ends to where the scye starts, and a ¼in tick
 * from that point back to the seam produced is marked (`sleeveAnnotations.ts`).
 */

import { edgeLength } from '../../geom/arclen';
import { reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing } from '../allowances';
import type { SeamTuning } from '../figures';
import { lastAnswer } from '../engine';
import { breakDeg } from '../joins';
import { copy, flipOutline, flipRing } from '../pieces';
import { endTangent, startTangent } from '../seams';
import { SLEEVE_SEAM_ALLOWANCE, draftLadiesSleeve, type LadiesSleevePoints } from './sleeve';
import { draftLadiesSleeveAnnotations } from './sleeveAnnotations';
import { LADIES_SLEEVE_EXAMPLE_MEASURES, sleeveOnTheCoat, type LadiesSleeveMeasures } from './sleeveMeasures';
import { ladiesSleeveEdges } from './sleeveSeams';

/** ¼in, on every edge; the steps carry none. */
const A = SLEEVE_SEAM_ALLOWANCE;

export interface DraftedLadiesSleevePieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: LadiesSleevePoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
}

export const draftLadiesSleevePieces: (m?: LadiesSleeveMeasures, t?: SeamTuning) => DraftedLadiesSleevePieces = lastAnswer(draftLadiesSleevePiecesEach);

function draftLadiesSleevePiecesEach(
  m: LadiesSleeveMeasures = LADIES_SLEEVE_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedLadiesSleevePieces {
  const p = draftLadiesSleeve(m, t).points;
  const edges = ladiesSleeveEdges(p, t);
  const stretch = (name: string, reversed = false): { segments: Path['segments']; by: number } => {
    const e = edges[name];
    if (e === undefined) throw new Error(`ladiesSleevePieces: no edge called ${name}`);
    return { segments: (reversed ? reverseRun(e) : e).segments, by: A };
  };

  // Walked from the head's hindarm corner: down the head to the forearm's top, the forearm
  // to the cuff, the cuff to its hindarm corner, and the hindarm back up to the head.
  const top: AllowedRing = {
    start: copy(p['10']),
    stretches: [
      stretch('top sleeve head', true),
      stretch('top sleeve forearm'),
      stretch('top sleeve cuff'),
      stretch('top sleeve hindarm'),
    ],
  };
  const under: AllowedRing = {
    start: copy(p['UT']),
    stretches: [
      // The two steps are the notches' first legs and carry no allowance: the cut edge jogs
      // from where the hindarm ends to where the scye starts, and back at the forearm.
      stretch('under sleeve step at the hindarm'),
      stretch('under sleeve scye'),
      stretch('under sleeve step at the forearm'),
      stretch('under sleeve forearm'),
      stretch('under sleeve cuff'),
      stretch('under sleeve hindarm'),
    ],
  };

  return {
    pieces: [
      makePiece(flipOutline(cutLine(top)), { label: 'topsleeve' }),
      makePiece(flipOutline(cutLine(under)), { label: 'undersleeve' }),
    ],
    rings: { 'topsleeve': flipRing(top), 'undersleeve': flipRing(under) },
    annotations: draftLadiesSleeveAnnotations(p),
    points: p,
    edges,
  };
}

/**
 * The **head against the armhole it goes into** — both halves together against the coat's
 * own drafted armhole. The page prints no ease figure; Müller's 7–10 % for a bespoke coat
 * is the only ruler in any source here.
 */
export function ladiesSleeveHeadEase(m: LadiesSleeveMeasures = LADIES_SLEEVE_EXAMPLE_MEASURES): {
  readonly head: number;
  readonly topHead: number;
  readonly underScye: number;
  readonly armhole: number;
  readonly easePercent: number;
} {
  const { edges } = draftLadiesSleevePieces(m);
  const topHead = edgeLength(edges['top sleeve head']!);
  const underScye = edgeLength(edges['under sleeve scye']!);
  const armhole = sleeveOnTheCoat(m).scye;
  return {
    head: topHead + underScye,
    topHead,
    underScye,
    armhole,
    easePercent: ((topHead + underScye - armhole) / armhole) * 100,
  };
}

/** The two pairs of edges sewn to each other, and how far apart they come out. */
export function ladiesSleeveSeamPairs(
  m: LadiesSleeveMeasures = LADIES_SLEEVE_EXAMPLE_MEASURES,
): readonly { readonly label: string; readonly a: number; readonly b: number }[] {
  const { edges } = draftLadiesSleevePieces(m);
  const L = (name: string): number => edgeLength(edges[name]!);
  return [
    { label: 'forearm: top 5→7x against under 5U→7xU', a: L('top sleeve forearm'), b: L('under sleeve forearm') },
    { label: 'hindarm: top 11→10 against under 11U→UT', a: L('top sleeve hindarm'), b: L('under sleeve hindarm') },
  ];
}

/** What the outline turns at the four head corners, in degrees. */
export function ladiesSleeveChecks(m: LadiesSleeveMeasures = LADIES_SLEEVE_EXAMPLE_MEASURES): {
  readonly topAtForearm: number;
  readonly topAtHindarm: number;
  readonly underAtForearm: number;
  readonly underAtHindarm: number;
} {
  const { edges } = draftLadiesSleevePieces(m);
  const arrive = (name: string) => endTangent(edges[name]!.start, edges[name]!.segments);
  const leave = (name: string) => startTangent(edges[name]!.start, edges[name]!.segments);
  const rev = (name: string): Path => reverseRun(edges[name]!);
  return {
    // The head walked 10 → 5 arrives at the forearm's top, and the forearm leaves it.
    topAtForearm: breakDeg(endTangent(rev('top sleeve head').start, rev('top sleeve head').segments), leave('top sleeve forearm')),
    // The hindarm arrives at 10 and the head (walked 10 → 5) leaves it.
    topAtHindarm: breakDeg(arrive('top sleeve hindarm'), startTangent(rev('top sleeve head').start, rev('top sleeve head').segments)),
    underAtForearm: breakDeg(arrive('under sleeve scye'), leave('under sleeve forearm')),
    underAtHindarm: breakDeg(arrive('under sleeve hindarm'), leave('under sleeve scye')),
  };
}
