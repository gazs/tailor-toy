/**
 * The D.B. reefer's two pattern pieces — the **back** and the **forepart** — and what is
 * marked on them.
 *
 * Two a side, like MTOC's Diagram 15 and First Course's pp. 69–72 and unlike LAB's
 * lounge, which cuts a sidebody. But it does the side body's work differently from either
 * of the Tailor & Cutter books: **there is no under-arm dart at all.** The forepart's side
 * seam is the back side line, plumb from the waist up to 3.2in below the breast line and
 * then ruled out to its underarm at `SB`, and everything the other two lounges suppress in
 * a dart this coat suppresses in the inch it leaves between the two side seams below the
 * waist. Two waist darts in the forepart, and that is the whole of its shaping.
 *
 * Three things to know before reading a coordinate:
 *
 * - **The two side seams CROSS below the waist**, as a jacket's do: at the waist the
 *   forepart's stands an inch in front of the back's, at 21.4 below the top line they meet,
 *   and at the skirt line and the hem the back's is in front. That crossing is what opens
 *   the skirt, and it means the back's hem corner is the FRONT of the two. See
 *   `reefer.ts#BACK_HEM` for how the two branches were told apart on the plate.
 * - **The armhole ends in a level run on each piece, and the two side seams meet under
 *   it.** The back's armhole leaves the back side line at `UA`, two inches above the breast
 *   line, and runs level half an inch out to `BU`; the forepart's leaves `SB` a quarter
 *   lower on the same vertical and runs level a quarter out to `FA`. Both runs are what the
 *   plate draws, both are outline, and the two side seams start at `BU` and `SB` — so sewn,
 *   the armhole runs on across the stitching with a 3° break in it. The page marks only the
 *   drop, with a lone `¼ ↓`.
 * - **The darts float.** Neither touches an edge, so both are *marked* on the piece rather
 *   than routed into its ring — a dart on a pattern is something you sew, not a hole you
 *   cut.
 */

import { edgeLength } from '../../geom/arclen';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import type { SeamTuning } from '../figures';
import { lastAnswer } from '../engine';
import { lapelFoldedOver, type Lapel } from '../lapel';
import { copy, flipOutline, flipRing } from '../pieces';
import { draftReefer, type ReeferPoints } from './reefer';
import { draftReeferAnnotations } from './reeferAnnotations';
import { REEFER_EXAMPLE_MEASURES, REEFER_SEAM_ALLOWANCE, type ReeferMeasures } from './reeferMeasures';
import { reeferEdges } from './reeferSeams';

/**
 * ¼in, **carried rather than read**: this page states no allowance because it states
 * nothing at all. Its two house books both put every coat draft in the trade's standard
 * quarter — MTOC Ch X p. 94, and First Course in one sentence — and the magazine is their
 * own weekly. On the tailor's list all the same.
 */
const A = REEFER_SEAM_ALLOWANCE;

/**
 * ...except the **centre back, which is not a seam** — tailor's reading, and the same as
 * MTOC's lounge and First Course's. The back is cut whole and the half inch the page marks
 * in at the waist is shaping that presses open, so the drafted line is the line the cloth
 * is cut on and there is no turning to take off it.
 *
 * It is what makes the breast arithmetic below come out right: `reeferEase` measures the
 * centre back to the centre front less the two turnings at the side seam **and none at the
 * centre back**, which is the trade's convention and is only true if there is nothing
 * there. Read that way this page's `½ Breast + 2¾` lands on MTOC's own constant of body
 * + 4½in; with a quarter inch turned under at the centre back it would land on body + 4.
 */
const CENTRE_BACK_NET = 0;

export interface DraftedReeferPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: ReeferPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  readonly lapel: Lapel;
}

export const draftReeferPieces: (m?: ReeferMeasures, t?: SeamTuning) => DraftedReeferPieces = lastAnswer(draftReeferPiecesEach);

function draftReeferPiecesEach(
  m: ReeferMeasures = REEFER_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedReeferPieces {
  const p = draftReefer(m, t).points;
  const edges = reeferEdges(p, t);

  const back = backOutline(p, edges);
  const forepart = forepartOutline(p, edges);
  const lapel = reeferLapel(p, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftReeferAnnotations(p), ...lapelFoldedOver(lapel)],
    points: p,
    edges,
    lapel,
  };
}

/**
 * This draft's lapel: the crease from the break foot at `BF` up past the neck point, the
 * point at `LP`, the notch the plate draws at `GN`, and the two edges it is drawn on.
 *
 * **The longest roll in the repo** — eighteen inches from the point to the break, against
 * about nine on MTOC's lounge — because a "Button One · Show Two" reefer fastens at the
 * lowest of its two rows, below the waist.
 */
export function reeferLapel(p: ReeferPoints, edges: Readonly<Record<string, Path>>): Lapel {
  return {
    crease: [p['BF'], p['NF']],
    point: p['LP'],
    notch: p['GN'],
    edges: [edges['lapel edge']!, edges['gorge']!],
  };
}

/**
 * The back, walked: the neck out to `NP`, the shoulder to `SP`, the scye down to `UA` and
 * level out to `BU`, the side seam past the breast and waist lines to the hem corner, the
 * hem home to `HB`, and the centre back seam up to `O`.
 *
 * No dart. All of this back's suppression is in two places — the half inch the centre back
 * takes at the waist and again at the hem, which is pressed rather than seamed, and the
 * inch it stands behind the forepart's side seam.
 */
function backOutline(p: ReeferPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['O']),
    stretches: [
      { segments: edges['back neck']!.segments, by: 0 },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      { segments: edges['back side seam']!.segments, by: A },
      { segments: edges['back hem']!.segments, by: FINISHED_EDGE },
      // The one net edge on the back: the centre back is not a seam.
      { segments: edges['centre back seam']!.segments, by: CENTRE_BACK_NET },
    ],
  };
}

/**
 * The forepart, walked: the gorge from `NF` out to `GE`, the notch and the lapel's top
 * edge up to the point, the lapel edge and the front edge down to the hem, the hem back to
 * the side seam, the side seam up to the armhole's corner, the armhole round to `FS`, and
 * the shoulder home.
 */
function forepartOutline(p: ReeferPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['NF']),
    stretches: [
      { segments: edges['gorge']!.segments, by: 0 },
      { segments: edges['lapel top']!.segments, by: FINISHED_EDGE },
      { segments: edges['lapel edge']!.segments, by: FINISHED_EDGE },
      { segments: edges['front edge']!.segments, by: FINISHED_EDGE },
      { segments: edges['forepart hem']!.segments, by: FINISHED_EDGE },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      { segments: edges['forepart shoulder']!.segments, by: A },
    ],
  };
}

/**
 * The **armhole**, as its two drafted stretches add up — and the one place this draft can
 * be checked against a number the page itself prints.
 *
 * > Scye Circumference 18½″ For Sleeve
 *
 * written inside the drawn armhole. The back's stretch is `SP → SN → UA → BU`, the
 * forepart's `SB → FA → FP → FS`, and the ¾in of level underarm the plate draws is inside
 * both of them — half on the back, a quarter on the forepart — because the two side seams
 * start where those runs end. This is the only external ruler this draft has, and the
 * module prints it first.
 */
export function reeferScyeLength(m: ReeferMeasures = REEFER_EXAMPLE_MEASURES): {
  back: number;
  front: number;
  total: number;
  printed: number;
} {
  const { edges } = draftReeferPieces(m);
  const back = edgeLength(edges['back scye']!);
  const front = edgeLength(edges['front scye']!);
  return { back, front, total: back + front, printed: 18.5 };
}

/**
 * What the coat finishes at, and **there is no check on the page to run it against**.
 *
 * The waist is the striking one: this draft takes no waist measure at all, so the figure
 * below is entirely what the page's own fixed amounts leave — the half inch at the centre
 * back, the inch between the two side seams, and the ¾ and ½ of the two darts. Every other
 * coat in the repo applies a taken waist and distributes a surplus.
 *
 * **The convention is the trade's, and it is the same one every other coat here quotes**
 * (`mtoc/loungeJacketPieces.ts#jacketEaseOf`, confirmed by the tailor): centre back to the
 * centre front, **less the two turnings at the side seam and none at the centre back**.
 * That is what makes the breast figure comparable across the coats — and this page's
 * `½ Breast + 2¾` at `CF` is MTOC's own 22 to the letter, so the reefer lands on that
 * chapter's constant of body + 4½in, at every size.
 */
export interface ReeferEase {
  readonly breastFinished: number;
  readonly breastEase: number;
  /** The spans across the half waist, in the order the tape crosses them. */
  readonly waistSpans: readonly { readonly label: string; readonly at: number }[];
  /** Their sum, less the four turnings that cross the waist. */
  readonly waistFinished: number;
}

export function reeferEase(m: ReeferMeasures = REEFER_EXAMPLE_MEASURES): ReeferEase {
  const p = draftReefer(m).points;
  const spans = [
    { label: 'WB → WK   the back', at: p['WK'].x - p['WB'].x },
    { label: 'FW → CF   the forepart, to the centre front', at: p['CF'].x - p['FW'].x },
    { label: 'D1A → D1B the back dart, taken out', at: -(p['D1B'].x - p['D1A'].x) },
    { label: 'D2A → D2B the front dart, taken out', at: -(p['D2B'].x - p['D2A'].x) },
  ];
  const half = spans.reduce((n, s) => n + s.at, 0) - CENTRE_BACK_NET - 2 * A;
  // The breast, on the same convention: centre back to the centre front, less the two
  // turnings at the side seam and none at the centre back.
  const breastHalf = p['CF'].x - p['BC'].x - CENTRE_BACK_NET - 2 * A;
  return {
    breastFinished: breastHalf * 2,
    breastEase: breastHalf * 2 - m.breast,
    waistSpans: spans,
    waistFinished: half * 2,
  };
}

/** The two pairs of edges that get sewn to each other, and how far apart they come out. */
export function reeferSeamPairs(m: ReeferMeasures = REEFER_EXAMPLE_MEASURES): readonly {
  readonly label: string;
  readonly a: number;
  readonly b: number;
}[] {
  const { edges } = draftReeferPieces(m);
  const L = (name: string): number => edgeLength(edges[name]!);
  return [
    { label: 'shoulder: back NP→SP against forepart FS→NF', a: L('back shoulder'), b: L('forepart shoulder') },
    { label: 'side seam: back BU→HK against forepart FH→SB', a: L('back side seam'), b: L('forepart side seam') },
  ];
}
