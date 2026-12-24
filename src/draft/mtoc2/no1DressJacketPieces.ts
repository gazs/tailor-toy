/**
 * The No. 1 Dress Jacket's three pattern pieces — the **back**, the **side body** and the
 * **forepart** — and what is marked on them.
 *
 * - **The back is cut on the fold.** *"0–1–2–3–4–5 is the centre back, laid on the crease
 *   edge of the material"*: no seam and no allowance there.
 * - **Joining seams carry ¼in** except at the net neck and hem, Vol. I's rule for the house's coats (Ch X, p. 94),
 *   and the two steps at 17 say the same: a step is the seam's allowance standing proud of
 *   the armhole, and this page makes two. The steps themselves are net.
 * - **The pieces overlap on the paper below the waist**: the side body's 29 stands an inch
 *   in front of the forepart's 30 at the seat. From 4½in above the bottom each carries its
 *   vent extension on top of that, the side body's forward and the forepart's back.
 * - **The forepart drafted is the left.** *"The right forepart edge is advanced 1″ for a
 *   button-stand"* — marked on the piece, not cut as a second piece.
 */

import { edgeLength } from '../../geom/arclen';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import type { SeamTuning } from '../figures';
import { lastAnswer } from '../engine';
import { JACKET_SEAM_ALLOWANCE } from '../jacketMeasures';
import { copy, flipOutline, flipRing } from '../pieces';
import { FRONT_DART_WIDTH, draftNo1DressJacket, underArmDartWidth, type No1DressPoints } from './no1DressJacket';
import { no1DressEdges } from './no1DressJacketSeams';
import { draftNo1DressAnnotations } from './no1DressJacketAnnotations';
import { NO1_DRESS_EXAMPLE_MEASURES, type UniformJacketMeasures } from './uniformMeasures';

const A = JACKET_SEAM_ALLOWANCE;

export interface DraftedNo1DressPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: No1DressPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
}

export const draftNo1DressPieces: (m?: UniformJacketMeasures, t?: SeamTuning) => DraftedNo1DressPieces = lastAnswer(draftEach);

function draftEach(m: UniformJacketMeasures = NO1_DRESS_EXAMPLE_MEASURES, t?: SeamTuning): DraftedNo1DressPieces {
  const p = draftNo1DressJacket(m, t).points;
  const edges = no1DressEdges(p, t);
  const back = ring(p, edges, '0', [['back neck', 0], ['back shoulder', A], ['back scye', A], ['back patrol seam', A], ['back hem', 0], ['centre back fold', 0]]);
  const sidebody = ring(p, edges, 'X', [
    ['sidebody scye', A],
    ['sidebody step', 0],
    ['sidebody side seam', A],
    ['sidebody vent', A],
    ['sidebody hem', 0],
    ['sidebody patrol seam', A],
  ]);
  const forepart = ring(p, edges, '23', [
    ['forepart shoulder', A],
    ['front scye', A],
    ['forepart step', 0],
    ['forepart side seam', A],
    ['forepart vent', A],
    ['forepart hem', 0],
    ['front edge', FINISHED_EDGE],
    ['neck line', 0],
    ['front neck', 0],
  ]);
  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(sidebody)), { label: 'sidebody' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), sidebody: flipRing(sidebody), forepart: flipRing(forepart) },
    annotations: draftNo1DressAnnotations(p, edges, t),
    points: p,
    edges,
  };
}

function ring(
  p: No1DressPoints,
  edges: Readonly<Record<string, Path>>,
  start: keyof No1DressPoints,
  stretches: readonly (readonly [string, number])[],
): AllowedRing {
  return {
    start: copy(p[start]),
    stretches: stretches.map(([name, by]) => {
      const e = edges[name];
      if (e === undefined) throw new Error(`no1DressJacketPieces: no edge called ${name}`);
      return { segments: e.segments, by };
    }),
  };
}

// -- what the finished garment measures -------------------------------------------------

/**
 * The chest and waist the jacket finishes at, net of the seams.
 *
 * The chest is the centre back to the centre line on the chest line, 0 → 21, less the two
 * seams each of the patrol seam and the side seam — the armhole counted as cloth, as the
 * trade quotes it. The waist is the three pieces' widths on the waist line — 3 → 14,
 * 28 → N, 27 → B — less the under-arm dart and the same four seams. The front dart at K
 * is single-seam and given no width, so it takes nothing here.
 */
export interface No1DressEase {
  readonly chestFinished: number;
  readonly waistFinished: number;
  readonly waistSpans: readonly { readonly label: string; readonly at: number }[];
}

export function no1DressEase(m: UniformJacketMeasures = NO1_DRESS_EXAMPLE_MEASURES): No1DressEase {
  const p = draftNo1DressJacket(m).points;
  const seams = 4 * A;
  const spans = [
    { label: '3 → 14   the back', at: p['14'].x - p['3'].x },
    { label: '28 → N   the side body', at: p['N'].x - p['28'].x },
    { label: '27 → B   the forepart, to the centre line', at: p['B'].x - p['27'].x },
    { label: 'the under-arm dart', at: -underArmDartWidth(p) },
    { label: 'the front dart at K', at: -FRONT_DART_WIDTH },
    { label: 'four seams', at: -seams },
  ];
  return {
    chestFinished: 2 * (p['21'].x - p['2'].x - seams),
    waistFinished: 2 * spans.reduce((n, s) => n + s.at, 0),
    waistSpans: spans,
  };
}

/** The pairs of edges sewn to each other, and their lengths. */
export function no1DressSeamPairs(m: UniformJacketMeasures = NO1_DRESS_EXAMPLE_MEASURES): readonly {
  readonly label: string;
  readonly a: number;
  readonly b: number;
}[] {
  const { edges } = draftNo1DressPieces(m);
  const L = (name: string): number => edgeLength(edges[name]!);
  return [
    { label: 'shoulder: back 7→11 against forepart 23→25', a: L('back shoulder'), b: L('forepart shoulder') },
    { label: 'patrol seam: back 12→15 against side body X→15', a: L('back patrol seam'), b: L('sidebody patrol seam') },
    { label: 'side seam: side body 17→V29 against forepart 17→V30, to the vent', a: L('sidebody side seam'), b: L('forepart side seam') },
  ];
}
