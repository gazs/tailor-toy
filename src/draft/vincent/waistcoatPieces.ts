/**
 * The Vincent vest's two pieces, the back and the forepart.
 *
 * No darts: the brief's suppression is all at the side seam (the forepart's inch at B′, the
 * back's 1¾in at F) and the centre back.
 *
 * Allowances. p. 6: *"The usual allowance for a seam is ¼in."*, and the ¾in on each quarter
 * breast and waist is *"for seams and breathing room"* (p. 15), so the shoulder and side
 * seams carry ¼in inside the draft. The neck, front edge and centre back are net: the
 * brief's is *"a ribbon-bound vest"* (p. 21), the centre back is drafted on the nape, and
 * finished edges are net throughout the repo. The armhole carries ¼in, as on every other
 * waistcoat here. The hems carry ¼in: the inch on the full length is for *"the
 * shoulder-seam and bottom seams"* (p. 16).
 */

import { reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing } from '../allowances';
import type { SeamTuning } from '../figures';
import { copy, flipOutline, flipRing } from '../pieces';
import { WAISTCOAT_SEAM_ALLOWANCE } from '../waistcoatMeasures';
import {
  VINCENT_WAISTCOAT_EXAMPLE_MEASURES,
  draftVincentWaistcoat,
  type VincentWaistcoatMeasures,
  type VincentWaistcoatPoints,
} from './singleBreastedWaistcoat';
import { draftVincentWaistcoatAnnotations } from './waistcoatAnnotations';
import {
  asPath,
  backHem,
  backNeck,
  backScye,
  backShoulder,
  backSideSeam,
  centreBackSeam,
  centreLine,
  forepartHem,
  forepartShoulder,
  forepartSideSeam,
  frontEdge,
  frontScye,
} from './waistcoatSeams';

const A = WAISTCOAT_SEAM_ALLOWANCE;
const NET = 0;

export interface DraftedVincentWaistcoatPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: VincentWaistcoatPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
}

export function draftVincentWaistcoatPieces(
  m: VincentWaistcoatMeasures = VINCENT_WAISTCOAT_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedVincentWaistcoatPieces {
  const { points: p } = draftVincentWaistcoat(m, t);

  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p), p['O']),
    'back shoulder': asPath(backShoulder(p, t), p['B']),
    'back scye': backScye(p, t),
    'back side seam': asPath(backSideSeam(p), p['H']),
    'back hem': asPath(backHem(p), p['M']),
    'centre back seam': asPath(centreBackSeam(p), p['N']),
    'forepart shoulder': asPath(forepartShoulder(p), p['H′']),
    'front scye': frontScye(p, t),
    'forepart side seam': asPath(forepartSideSeam(p), p['O′']),
    'forepart hem': asPath(forepartHem(p), p['N′']),
    'front edge': frontEdge(p, t),
    'centre line': centreLine(p),
  };

  const e = (name: string): Path => edges[name]!;

  // O → B → J → H → M → N → O.
  const back: AllowedRing = {
    start: copy(p['O']),
    stretches: [
      { segments: e('back neck').segments, by: NET },
      { segments: e('back shoulder').segments, by: A },
      { segments: e('back scye').segments, by: A },
      { segments: e('back side seam').segments, by: A },
      { segments: e('back hem').segments, by: A },
      { segments: e('centre back seam').segments, by: NET },
    ],
  };

  // H′ → I′ → O′ → N′ → M′, and the front edge back up to H′.
  const forepart: AllowedRing = {
    start: copy(p['H′']),
    stretches: [
      { segments: e('forepart shoulder').segments, by: A },
      { segments: e('front scye').segments, by: A },
      { segments: e('forepart side seam').segments, by: A },
      { segments: e('forepart hem').segments, by: A },
      { segments: reverseRun(e('front edge')).segments, by: NET },
    ],
  };

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: draftVincentWaistcoatAnnotations(p),
    points: p,
    edges,
  };
}

/**
 * The finished chest and waist, net of the side seams' turnings; the centre back and the
 * front edge are net. Chest: centre back to centre line along the scye line (G's x plus G→H,
 * then O′→D′). Waist: D→F is taken out at the centre back; F→L plus B′→P′.
 */
export function vincentWaistcoatEase(m: VincentWaistcoatMeasures = VINCENT_WAISTCOAT_EXAMPLE_MEASURES): {
  chestFinished: number;
  waistFinished: number;
} {
  const { points: p } = draftVincentWaistcoat(m);
  const chestHalf = p['H'].x - p['C'].x + (p['D′'].x - p['O′'].x) - 2 * A;
  const waistHalf = p['L'].x - p['F'].x + (p['P′'].x - p['B′'].x) - 2 * A;
  return { chestFinished: 2 * chestHalf, waistFinished: 2 * waistHalf };
}
