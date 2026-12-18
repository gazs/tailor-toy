/**
 * The LAB lounge jacket's three pattern pieces — the **back**, the **sidebody** and the
 * **forepart** — and what is marked on them.
 *
 * **An English lounge with three body pieces a side.** MTOC's Diagram 15 and
 * First Course's pp. 69–72 both do the sidebody's work with an under-arm dart; this one
 * cuts the piece, and the notes name it: *"draw line from 31 → 9. **sidebody!**"*.
 *
 * Four things to know before reading a coordinate:
 *
 * - **The pieces overlap on the paper.** They are drafted on one set of construction
 *   lines, so the back's side seam runs *forward* of the sidebody's back edge below the
 *   waist and the forepart's side seam lands a quarter of an inch *behind* the sidebody's
 *   front corner at the hem. Nothing is wrong: a seam takes cloth out, and the width it
 *   takes is the gap between the two edges as drafted.
 * - **S is the seam line, and both pieces step off it.** The back's armhole ends at S and
 *   the sidebody's underarm curve begins there; the back's cut edge is a quarter inch
 *   forward at 15 and the sidebody's a quarter inch back at 14, which is what the halving
 *   of 14 → 15 is for. Both steps are net — they are the width an allowance laps past the
 *   seam by, not edges that are themselves turned under. The tailor: *"there is some
 *   overlap of the seams happening here that might be slightly different than other
 *   English systems."*
 * - **The front dart floats.** It runs from A down to the pocket mouth and touches no
 *   edge, so it is **marked** on the piece rather than routed into its ring — a dart on a
 *   pattern is something you sew, not a hole you cut.
 * - **The under-arm "dart" is not a dart at all.** 42 and 43 are ¼in either side of 41X on
 *   two different pieces; the lens between them is the seam's own suppression, and each
 *   piece carries one side of it as part of its outline.
 */

import { reverseRun } from '../../geom/path';
import { edgeLength } from '../../geom/arclen';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import type { SeamTuning } from '../figures';
import { lastAnswer } from '../engine';
import { lapelFoldedOver, type Lapel } from '../lapel';
import { copy, flipOutline, flipRing } from '../pieces';
import { LAB_JACKET_EXAMPLE_MEASURES, LAB_SEAM_ALLOWANCE, type LabJacketMeasures } from './labMeasures';
import { draftLabJacket, type LabJacketPoints } from './loungeJacket';
import { labJacketEdges } from './loungeJacketSeams';
import { draftLabJacketAnnotations } from './loungeJacketAnnotations';

/**
 * *"includes 1/4" seams in the usual places."* — the first line of the sheet, and the
 * whole allowance rule for this draft.
 *
 * The cutter confirmed the back and front neck curves are net. The shoulders
 * and vertical joining seams carry the quarter inch. The waist check at
 * the foot of the notes says the same thing from the other end: it sums drafted spans and
 * then takes off *"4 seams: 1""*, which only makes sense if the drafted spans include them.
 *
 * **The centre back is excepted, because it is not a seam.** Tailor's reading, and the same
 * as MTOC's lounge: the back is cut whole, and the ½in in at the waist with the ¼ out again
 * at the seat and the hem is shaping that presses open. *"The usual places"* is a phrase
 * about seams, and there is no seam there to be one of them.
 */
const A = LAB_SEAM_ALLOWANCE;

/** ...which is what that exception comes to. */
const CENTRE_BACK_NET = 0;

export interface DraftedLabJacketPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: LabJacketPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  /** The shaped edges, for the table, the joins and the tests. */
  readonly edges: Readonly<Record<string, Path>>;
  /** What this draft's lapel is, in the terms every draft with one answers in — `lapel.ts`. */
  readonly lapel: Lapel;
}

export const draftLabJacketPieces: (m?: LabJacketMeasures, t?: SeamTuning) => DraftedLabJacketPieces = lastAnswer(
  draftLabJacketPiecesEach,
);

function draftLabJacketPiecesEach(
  m: LabJacketMeasures = LAB_JACKET_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedLabJacketPieces {
  const p = draftLabJacket(m, t).points;
  const edges = labJacketEdges(p, t);

  const back = backOutline(p, edges);
  const sidebody = sidebodyOutline(p, edges);
  const forepart = forepartOutline(p, edges);
  const lapel = labLoungeLapel(p, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(sidebody)), { label: 'sidebody' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), sidebody: flipRing(sidebody), forepart: flipRing(forepart) },
    annotations: [...draftLabJacketAnnotations(p), ...lapelFoldedOver(lapel)],
    points: p,
    edges,
    lapel,
  };
}

/**
 * This draft's lapel: the crease from the top button at 34X up to the collar stand at P,
 * the point at 38, the notch the tailor's rule puts on the gorge, and the two edges it is
 * drawn on.
 *
 * **Two edges, not three**, as First Course's is: these notes draw no notch — the gorge
 * line runs straight out past 37 to 38 and the lapel's edge comes back down from there —
 * so there is no separate top edge to name. `lapelMeasures` reports where the notch falls
 * on the gorge all the same, which is what lets seven lapels drafted five different ways
 * be compared on one table.
 */
export function labLoungeLapel(p: LabJacketPoints, edges: Readonly<Record<string, Path>>): Lapel {
  return {
    crease: [p['34X'], p['P']],
    point: p['38'],
    notch: p['NP'],
    edges: [edges['lapel edge']!, edges['gorge']!],
  };
}

// -- the back -------------------------------------------------------------------

/**
 * The back, walked: neck out to 8, shoulder to 13, scye down to S, the **flat** out to 15,
 * the side seam to BB, the hem back to 4X, and the centre back seam home to 0.
 *
 * No dart. All of this back's suppression is in two places — the ½in the centre back seam
 * takes at the waist, and the ½in the side seam takes between 15 and 17.
 */
function backOutline(p: LabJacketPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['0']),
    stretches: [
      // Both neck curves are net. The shoulder still carries its seam.
      { segments: edges['back neck']!.segments, by: FINISHED_EDGE },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      // NET. Not a seam: it is the quarter inch by which the side seam's allowance stands
      // proud of the armhole's, and a turning inside a turning is not a thing.
      { segments: edges['back step']!.segments, by: 0 },
      { segments: edges['back side seam']!.segments, by: A },
      { segments: edges['back hem']!.segments, by: FINISHED_EDGE },
      // The centre back is cut whole.
      { segments: edges['centre back seam']!.segments, by: CENTRE_BACK_NET },
    ],
  };
}

// -- the sidebody ---------------------------------------------------------------

/**
 * The sidebody, walked: the ¼in step from its top corner at 14 out to the seam line at S,
 * the **underarm curve** from S round to 39, its front edge down through 43 and 44 to 40,
 * the hem back to 32, and its back edge — one ruled line — up through 18 and 31 and on
 * past 9 to 14.
 *
 * Five edges and no corner that is not a drafted point, and it is what MTOC's and First
 * Course's lounges fold into a dart.
 */
function sidebodyOutline(p: LabJacketPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['14']),
    stretches: [
      // NET, exactly as the back's is: the quarter inch by which this piece's allowance
      // laps past the seam line at S, not a seam of its own.
      { segments: edges['sidebody step']!.segments, by: 0 },
      { segments: edges['sidebody scye']!.segments, by: A },
      { segments: edges['sidebody front']!.segments, by: A },
      { segments: edges['sidebody hem']!.segments, by: FINISHED_EDGE },
      { segments: edges['sidebody back']!.segments, by: A },
    ],
  };
}

// -- the forepart ---------------------------------------------------------------

/**
 * The forepart, walked: the shoulder from 28 to 30, the scye round to 39, the side seam
 * down through 42, 44 and the ½in step at 45 to the hem, the hem out to RH, the front edge
 * up the wrap to 34X, the lapel's edge to 38, and the gorge home to 28.
 */
function forepartOutline(p: LabJacketPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['28']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: edges['forepart hem']!.segments, by: FINISHED_EDGE },
      { segments: edges['front edge']!.segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel edge']!).segments, by: FINISHED_EDGE },
      { segments: edges['gorge']!.segments, by: FINISHED_EDGE },
    ],
  };
}

// -- what the finished garment measures -------------------------------------------

/**
 * The chest and waist the coat finishes at, and **the source's own check**, run as it is
 * written.
 *
 * > Next: check measurements.
 * > waist: ½ W + **2½"** ease & make-up. Write this on the front chest line.
 * > 2X → 17 + 31 → underarm dart at axis 2 (41A) + 41B → BX + BZ → 24X
 * > no seam at waist dart. 4 seams: 1". mark necessary addition / reduction on front.
 * > distribute difference
 *
 * Four spans along the waist line, one per piece plus the wrap, less an inch for the four
 * seams — and the notes expect it not to close: *"distribute difference"* is an
 * instruction, not an apology. The notes' own author says the arithmetic is approximate,
 * so the residual is printed rather than treated as a fault.
 *
 * The **chest** is measured 1X → 23, which is what the source itself measures — from the
 * centre back *seam*, not from the construction line — less the two turnings at each
 * vertical seam and none at the centre back, which is the tailor's convention.
 */
export interface LabJacketEase {
  readonly chestFinished: number;
  readonly chestEase: number;
  /** The four spans of the source's own check, in its order. */
  readonly waistSpans: readonly { readonly label: string; readonly at: number }[];
  /** Their sum, less the inch for four seams. */
  readonly waistChecked: number;
  /** What the tape was set at: ½ waist + 2½in. */
  readonly waistIntended: number;
  /** What is left to *"distribute"*. */
  readonly waistDifference: number;
}

export function labJacketEase(m: LabJacketMeasures = LAB_JACKET_EXAMPLE_MEASURES): LabJacketEase {
  const p = draftLabJacket(m).points;
  const spans = [
    { label: '2X → 17   the back', at: p['17'].x - p['2X'].x },
    { label: '31 → 41A  the sidebody', at: p['41A'].x - p['31'].x },
    { label: '41B → BX  the forepart, behind the dart', at: p['BX'].x - p['41B'].x },
    { label: 'BZ → 24X  the forepart, in front of it', at: p['24X'].x - p['BZ'].x },
  ];
  const sum = spans.reduce((n, s) => n + s.at, 0);
  const checked = sum - 4 * A;
  const intended = m.waist / 2 + 2.5;
  // The chest, on the same convention: 1X to 23, less the turnings at the two vertical
  // seams that cross it (the back-to-sidebody one and the sidebody-to-forepart one).
  const chestHalf = p['23'].x - p['1X'].x - CENTRE_BACK_NET - 4 * A;
  return {
    chestFinished: chestHalf * 2,
    chestEase: chestHalf * 2 - m.chest,
    waistSpans: spans,
    waistChecked: checked,
    waistIntended: intended,
    waistDifference: checked - intended,
  };
}

/**
 * The **armhole**, as its three drafted stretches add up — what a sleeve would have to fit.
 *
 * Three, not two, because the sidebody owns the underarm: the curve S → 39. It comes out
 * at 18.7in on a 36in chest.
 */
export function labScyeLength(m: LabJacketMeasures = LAB_JACKET_EXAMPLE_MEASURES): {
  back: number;
  sidebody: number;
  front: number;
  total: number;
} {
  const { edges } = draftLabJacketPieces(m);
  const back = edgeLength(edges['back scye']!);
  const sidebody = edgeLength(edges['sidebody scye']!);
  const front = edgeLength(edges['front scye']!);
  return { back, sidebody, front, total: back + sidebody + front };
}

/**
 * The three pairs of edges that get **sewn to each other**, and how far apart their lengths
 * come out.
 *
 * Printed rather than asserted. All three close with S read as the seam line: the side
 * seam's two edges come out 22.62in and 22.60in, the shoulder pair is the ¼in the notes
 * ask for, and the under-arm pair is within four tenths.
 */
export function labSeamPairs(m: LabJacketMeasures = LAB_JACKET_EXAMPLE_MEASURES): readonly {
  readonly label: string;
  readonly a: number;
  readonly b: number;
}[] {
  const { edges } = draftLabJacketPieces(m);
  const L = (name: string): number => edgeLength(edges[name]!);
  return [
    { label: 'shoulder: back 8→13 against forepart 28→30', a: L('back shoulder'), b: L('forepart shoulder') },
    { label: 'side seam: back 15→BB against sidebody 9→32', a: L('back side seam'), b: L('sidebody back') },
    {
      label: 'under-arm: sidebody 39→40 against forepart 39→FB',
      a: L('sidebody front'),
      b: L('forepart side seam'),
    },
  ];
}
