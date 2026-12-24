/**
 * The lounge as a `OneOffBase`: its edges as thunks, its two rings as walks, its lapel
 * and its joins named — what `oneOff/assemble.ts` builds the lounge from, and what a
 * one-off over the lounge patches.
 *
 * `loungeJacketPieces.ts#draftJacketPieces` is `assemble` over this. The shape of each
 * edge lives in `loungeJacketSeams.ts`, and the walks are the same rings `backOutline` and
 * `forepartOutline` in `loungeJacketPieces.ts` describe, as data.
 */

import { lineRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { figureIn, type SeamTuning } from '../figures';
import { deriveJacket, JACKET_SEAM_ALLOWANCE, type JacketDerived, type JacketMeasures } from '../jacketMeasures';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import type { OneOffBase } from '../oneOff/base';
import type { OneOffWalk } from '../oneOff/variation';
import { copy } from '../pieces';
import { FINISHED_EDGE } from '../allowances';
import { JACKET_POINTS, LOUNGE_LAPEL_FIGURES, type JacketPointId, type JacketPoints } from './loungeJacket';
import { draftJacketAnnotations } from './loungeJacketAnnotations';
import { FIGURE_VARIATION_FIGURES, alterNeck, erectAmount, figureMoves } from './figureVariations';
import { frontEdgeFromPlate } from './loungeJacketFromPlate';
import { jacketJoinsOf } from './loungeJacketJoins';
import {
  LOUNGE_JACKET_FIGURES,
  backHem,
  backNeck,
  backScye,
  backShoulder,
  backSideSeam,
  centreBackSeam,
  forepartHem,
  forepartShoulder,
  forepartSideSeam,
  frontEdge,
  frontScye,
  gorge,
  lapelTop,
} from './loungeJacketSeams';

const A = JACKET_SEAM_ALLOWANCE;

/**
 * ...except the **centre back seam**, which is net — and unlike the waistcoat, this draft
 * says so rather than leaving it to be argued.
 *
 * *"12 from 1 is the x-back measure plus one seam **(the centre back seam is sewn in the
 * mark)**."* Sewn in the mark: the drafted line is the line the cloth is stitched on, and
 * the turning is added outside it when cutting. That parenthesis is also *why* 12 takes
 * the extra quarter inch — the across-back is measured on the body, the seam eats a
 * quarter of it, so the pattern has to be one seam wider than the body for the finished
 * back to measure the body.
 *
 * The waistcoat reached the same conclusion for the same garment-half of the same book by
 * arguing from the nape and from the ease (`waistcoatPieces.ts#CENTRE_BACK_NET`). Here it
 * is stated. Two independent routes to one rule, which is the strongest form a reading
 * takes in this repo.
 */
export const CENTRE_BACK_NET = 0;

/** Diagram 15 fitting convention. Sew the collar on the drawn back neck
 * so that its centre meets the back seam at the nape, point 0. */
export const BACK_NECK_NET = 0;


function asPath(run: { segments: readonly Path['segments'][number][] }, start: { x: number; y: number }): Path {
  return { start: copy(start), segments: [...run.segments] };
}

export function loungeEdges(p: JacketPoints, t?: SeamTuning): Readonly<Record<string, () => Path>> {
  return {
    'back neck': () => asPath(backNeck(p), p['0']),
    'back shoulder': () => asPath(backShoulder(p, t), p['8']),
    'back scye': () => asPath(backScye(p), p['16']),
    'back step': () => ({ start: copy(p['17']), segments: lineRun([p['17'], p['18']]) }),
    'back side seam': () => asPath(backSideSeam(p), p['18']),
    'back hem': () => asPath(backHem(p), p['C']),
    'centre back seam': () => asPath(centreBackSeam(p), p['6']),
    'forepart shoulder': () => asPath(forepartShoulder(p, t), p['24']),
    'front scye': () => asPath(frontScye(p, t), p['26']),
    'forepart step': () => ({ start: copy(p['SE']), segments: lineRun([p['SE'], p['SS']]) }),
    'forepart side seam': () => forepartSideSeam(p),
    'forepart hem': () => asPath(forepartHem(p), p['F']),
    'lapel edge': () => asPath(frontEdge(p), p['LP']),
    // The engraving's own line, traced and deformed onto the draft: 41 round to M.
    'front edge': () => ({ start: copy(p['41']), segments: frontEdgeFromPlate((id) => p[id]) }),
    gorge: () => asPath(gorge(p, figureIn(LOUNGE_JACKET_FIGURES, 'gorgeHollow', t)), p['24']),
    'lapel top': () => asPath(lapelTop(p), p['LN']),
  };
}

/**
 * The back, walked: neck out to 8, shoulder to 16, scye down to 17, the **step** out to
 * 18, the side seam to C, the hem back to 6, and the centre back seam home to 0. The step
 * is NET (`loungeJacket.ts#STEP`) and the centre back seam is "sewn in the mark".
 */
export const LOUNGE_BACK_WALK: OneOffWalk = {
  start: '0',
  walk: [['back neck', BACK_NECK_NET], 'back shoulder', 'back scye', ['back step', 0], 'back side seam', ['back hem', FINISHED_EDGE], ['centre back seam', CENTRE_BACK_NET]],
};

/**
 * The forepart, walked: shoulder from 24 to 26, scye round to SE, the step back to SS, the
 * side seam to F, the hem out to RD, the front edge up to the lapel point, the lapel's top
 * edge back to the notch, and the gorge home to 24. The darts are marked, not cut —
 * `loungeJacketPieces.ts` carries the argument.
 */
export const LOUNGE_FOREPART_WALK: OneOffWalk = {
  start: '24',
  walk: ['forepart shoulder', 'front scye', ['forepart step', 0], 'forepart side seam', ['forepart hem', FINISHED_EDGE], ['-front edge', FINISHED_EDGE], ['-lapel edge', FINISHED_EDGE], ['-lapel top', FINISHED_EDGE], ['-gorge', FINISHED_EDGE]],
};

export const LOUNGE_BASE: OneOffBase<JacketPointId, JacketMeasures, JacketDerived> = {
  key: 'mtoc-lounge-jacket',
  family: 'mtoc-lounge',
  allowance: A,
  points: JACKET_POINTS,
  derive: deriveJacket,
  figures: [...LOUNGE_JACKET_FIGURES, ...LOUNGE_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES, ...FIGURE_VARIATION_FIGURES],
  alter: (p, m, t) => {
    const f = figureMoves(m, t);
    return alterNeck(p, f.backNeckRise, f.backNeckIn);
  },
  edges: loungeEdges,
  walks: { back: LOUNGE_BACK_WALK, forepart: LOUNGE_FOREPART_WALK },
  joins: (p, edges) => jacketJoinsOf(p, edges),
  // NP, not LN: the notch is 1⅝in back along the gorge from the lapel point, and LN is
  // the corner where the chest dart stands — `lapel.ts#NOTCH_FROM_LAPEL_EDGE`.
  lapel: { crease: ['41', 'N'], point: 'LP', notch: 'NP', edges: ['lapel edge', 'lapel top', 'gorge'] },
  annotations: (p, t, marks, m) => draftJacketAnnotations(p, marks, { erect: erectAmount(m), t }),
};
