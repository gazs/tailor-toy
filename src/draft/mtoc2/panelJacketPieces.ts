/**
 * The S.B. panel jacket's four pattern pieces — the **back**, the **side-body**, the
 * **side panel** and the **front panel** — and what is marked on them.
 *
 * **Four body pieces a side.** The page names three — *"a centre
 * back-seam, side-body, and front panel"* — and draws four: the front is divided again by
 * the panel seam from 18/22 over the bust point 19 to the hem. Three things to know
 * before reading a coordinate:
 *
 * - **Everything is net.** p. 130: *"All the following drafts are constructed net — seams
 *   must be allowed for when cutting."* So every ring carries no allowance, the cut line
 *   IS the sewing line, and the ¼in step at 8x is drawn geometry rather than a turning.
 * - **The pieces overlap on the paper below the waist** — the side panel's 31 stands an
 *   inch behind the side-body's 29 at the hip — and part above it. A seam takes cloth out
 *   where its two edges part and gives cloth where they overlap; the flare of the skirt is
 *   the overlap.
 * - **The panel seam is one line from the shoulder to A**, and its two pieces share it:
 *   18 → 19 → A on the front panel is the same run as 22 → 19 → A on the side panel below
 *   19. Above 19 they part by the dart, below A by the ½in at X.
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
import { LADIES_JACKET_EXAMPLE_MEASURES, LADIES_SEAM_ALLOWANCE, type LadiesJacketMeasures } from './ladiesMeasures';
import { draftPanelJacket, type PanelJacketPoints } from './panelJacket';
import { panelJacketEdges } from './panelJacketSeams';
import { draftPanelJacketAnnotations } from './panelJacketAnnotations';

/** Net: `LADIES_SEAM_ALLOWANCE` is zero, and every stretch carries it. */
const A = LADIES_SEAM_ALLOWANCE;

export interface DraftedPanelJacketPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: PanelJacketPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  readonly lapel: Lapel;
}

export const draftPanelJacketPieces: (m?: LadiesJacketMeasures, t?: SeamTuning) => DraftedPanelJacketPieces = lastAnswer(draftPanelJacketPiecesEach);

function draftPanelJacketPiecesEach(
  m: LadiesJacketMeasures = LADIES_JACKET_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedPanelJacketPieces {
  const p = draftPanelJacket(m, t).points;
  const edges = panelJacketEdges(p, t);

  const back = backOutline(p, edges);
  const sidebody = sidebodyOutline(p, edges);
  const sidePanel = sidePanelOutline(p, edges);
  const frontPanel = frontPanelOutline(p, edges);
  const lapel = panelJacketLapel(p, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(sidebody)), { label: 'sidebody' }),
      makePiece(flipOutline(cutLine(sidePanel)), { label: 'side panel' }),
      makePiece(flipOutline(cutLine(frontPanel)), { label: 'front panel' }),
    ],
    rings: {
      back: flipRing(back),
      sidebody: flipRing(sidebody),
      'side panel': flipRing(sidePanel),
      'front panel': flipRing(frontPanel),
    },
    annotations: [...draftPanelJacketAnnotations(p), ...lapelFoldedOver(lapel)],
    points: p,
    edges,
    lapel,
  };
}

/**
 * This draft's lapel: the crease from the break BK up to the neck point 17 — the plate
 * draws it from 17 itself, with no collar stand above it — the point at LP, the notch at
 * N, and the three edges it is drawn on: the front edge from the hem up, the lapel's top
 * edge and the gorge.
 */
export function panelJacketLapel(p: PanelJacketPoints, edges: Readonly<Record<string, Path>>): Lapel {
  return {
    crease: [p['BK'], p['17']],
    point: p['LP'],
    notch: p['N'],
    edges: [edges['front edge']!, edges['lapel edge']!, edges['lapel top edge']!, edges['gorge']!],
  };
}

const stretch = (edges: Readonly<Record<string, Path>>, name: string): { segments: Path['segments']; by: number } => {
  const e = edges[name];
  if (e === undefined) throw new Error(`panelJacketPieces: no edge called ${name}`);
  return { segments: e.segments, by: A };
};

/** The back, walked: neck to 7, shoulder to SP, scye to BS, side seam to BH, hem to 5X, and the centre back seam home to 0. */
function backOutline(p: PanelJacketPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['0']),
    stretches: [
      { ...stretch(edges, 'back neck'), by: FINISHED_EDGE },
      stretch(edges, 'back shoulder'),
      stretch(edges, 'back scye'),
      stretch(edges, 'back side seam'),
      { ...stretch(edges, 'back hem'), by: FINISHED_EDGE },
      stretch(edges, 'centre back seam'),
    ],
  };
}

/** The side-body, walked: the step from 8XS to 8x, the underarm to 24, its front edge to 29H, the hem to 27H, and its back edge up to 8XS. */
function sidebodyOutline(p: PanelJacketPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['8XS']),
    stretches: [
      stretch(edges, 'sidebody step'),
      stretch(edges, 'sidebody scye'),
      stretch(edges, 'sidebody front'),
      { ...stretch(edges, 'sidebody hem'), by: FINISHED_EDGE },
      stretch(edges, 'sidebody back'),
    ],
  };
}

/** The side panel, walked: shoulder from 22 to 21, scye to 24, back edge to 31H, hem to FH, and the panel seam up through X, A and 19 to 22. */
function sidePanelOutline(p: PanelJacketPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['22']),
    stretches: [
      stretch(edges, 'side panel shoulder'),
      stretch(edges, 'front scye'),
      stretch(edges, 'side panel back'),
      { ...stretch(edges, 'side panel hem'), by: FINISHED_EDGE },
      stretch(edges, 'side panel front'),
    ],
  };
}

/**
 * The front panel, walked: shoulder from 17 to 18, the panel seam down to FH, the hem to
 * FEH, the front edge up to the break, the revers' edge up to LP, its top edge to the
 * notch, the gorge to 32 and the neck home to 17.
 */
function frontPanelOutline(p: PanelJacketPoints, edges: Readonly<Record<string, Path>>): AllowedRing {
  return {
    start: copy(p['17']),
    stretches: [
      stretch(edges, 'front panel shoulder'),
      stretch(edges, 'front panel back'),
      { ...stretch(edges, 'front panel hem'), by: FINISHED_EDGE },
      { ...stretch(edges, 'front edge'), by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel edge']!).segments, by: FINISHED_EDGE },
      { ...stretch(edges, 'lapel top edge'), by: FINISHED_EDGE },
      { ...stretch(edges, 'gorge'), by: FINISHED_EDGE },
      { ...stretch(edges, 'front neck'), by: FINISHED_EDGE },
    ],
  };
}

// -- what the finished garment measures -------------------------------------------------

/**
 * The bust and the waist as drafted, both **net** — the page's whole point.
 *
 * The bust is 2X → CF on the bust line, ½ bust plus the ¼in the centre front line leans
 * forward by there, and the pieces neither part nor overlap on that line. The waist is
 * the four pieces' widths on the waist line — 3X→12, 26→28, 30→X, 20→C — which is what
 * the page's nine stated inches add up to; nothing on the page checks it against a
 * measure, because no waist is taken.
 */
export interface PanelJacketEase {
  readonly bustFinished: number;
  readonly bustEase: number;
  readonly waistSpans: readonly { readonly label: string; readonly at: number }[];
  readonly waistFinished: number;
}

export function panelJacketEase(m: LadiesJacketMeasures = LADIES_JACKET_EXAMPLE_MEASURES): PanelJacketEase {
  const p = draftPanelJacket(m).points;
  const spans = [
    { label: '3X → 12  the back', at: p['12'].x - p['3X'].x },
    { label: '26 → 28  the side-body', at: p['28'].x - p['26'].x },
    { label: '30 → X   the side panel', at: p['X'].x - p['30'].x },
    { label: '20 → C   the front panel, to the centre front', at: p['C'].x - p['20'].x },
  ];
  const half = spans.reduce((n, s) => n + s.at, 0);
  const bustHalf = p['CF'].x - p['2X'].x;
  return {
    bustFinished: bustHalf * 2,
    bustEase: bustHalf * 2 - m.bust,
    waistSpans: spans,
    waistFinished: half * 2,
  };
}

/** The pairs of edges sewn to each other, and their lengths. Printed rather than asserted. */
export function panelJacketSeamPairs(m: LadiesJacketMeasures = LADIES_JACKET_EXAMPLE_MEASURES): readonly {
  readonly label: string;
  readonly a: number;
  readonly b: number;
}[] {
  const { edges } = draftPanelJacketPieces(m);
  const L = (name: string): number => edgeLength(edges[name]!);
  return [
    {
      label: 'shoulder: back 7→SP against the two fronts, 17→18 and 22→21',
      a: L('back shoulder'),
      b: L('front panel shoulder') + L('side panel shoulder'),
    },
    { label: 'side seam: back BS→BH against side-body 8XS→27H', a: L('back side seam'), b: L('sidebody back') },
    { label: 'side panel seam: side-body 24→29H against side panel 24→31H', a: L('sidebody front'), b: L('side panel back') },
    { label: 'panel seam: side panel 22→FH against front panel 18→FH', a: L('side panel front'), b: L('front panel back') },
  ];
}
