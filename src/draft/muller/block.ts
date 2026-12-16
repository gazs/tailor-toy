/**
 * The Müller basic block — the half of the trouser construction that all four
 * drafts (one-pleat, two-pleat, dart, no-dart) share.
 *
 * The book redraws **one block** four times, varying only the front waist
 * suppression (a pleat, two pleats, a sewn dart, nothing) and the eases inside
 * the chart's auxiliary formulas. The construction — the frame, the hem and
 * guideline geometry, the traced-copy back, the transfers, the centre back —
 * is the same words chapter after chapter. This file draws it once, under
 * the standing rule (`trouserPieces.ts`): *if correcting a misreading of one
 * book page would change it, it belongs in that draft's file; if getting it
 * wrong would spoil every draft, it belongs in the shared half.*
 *
 * What stays per-draft, deliberately:
 *
 * - **The point tables.** Every point's `book:` is that chapter's sentence
 *   verbatim and its `reading:` is that chapter's evidence — per-chapter
 *   documents, never shared, even where the words happen to match. Their
 *   `resolve:`s call the geometry here where the construction is the block's.
 * - **The constants.** Every ease, taper, dart figure and drawn-value reading
 *   is a per-chapter judgement call and lives with its chapter's table.
 * - **The front top edge, when the diagram cuts into it** — the dart draft's
 *   mouth is its own; everyone else's unbroken sweep is the block's.
 *
 * `blockPieces.ts` is the assembly-and-module half of the same split.
 */

import type { Point } from '../../geom/types';
import type { MullerMeasures } from '../mullerMeasures';
import { along, dist, normalTo, onLineAtY, tapeMeetsLine } from '../bookGeometry';

/**
 * The auxiliary measures every Müller trouser chart derives — the same nine
 * quantities in all four chapters, with only the eases inside them moving
 * (`MullerBlockEases`). Each draft re-exports this under its own name so its
 * table reads as the chapter's.
 */
export interface MullerBlockDerived {
  /** Br = Sl − Is. */
  readonly bodyRise: number;
  /** Kh = ½ Is + 1/10 Is − 2 cm. */
  readonly kneeHeight: number;
  /** Ftw = ¼ Hg + the chapter's ease (negative on the no-dart chart). */
  readonly frontTrouserWidth: number;
  /** Cw = ¼ Hg − the chapter's deduction. */
  readonly crotchWidth: number;
  /** Fcw = 1/10 of ½ Hg + 1 cm — the one formula no chapter varies. */
  readonly frontCrotchWidth: number;
  /** Bcw = Cw − Fcw. */
  readonly backCrotchWidth: number;
  /** Btw = ¼ Hg + the chapter's ease. */
  readonly backTrouserWidth: number;
  /** Tbtw = Btw + Bcw. */
  readonly totalBackTrouserWidth: number;
  /** Where the hipline stands above the crotch line. See HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG. */
  readonly hipRise: number;
}

/** The three eases a chapter's chart moves — everything else in the derivation is fixed. */
export interface MullerBlockEases {
  /** Ftw = ¼ Hg + this. */
  readonly ftwEase: number;
  /** Cw = ¼ Hg − this. */
  readonly cwDeduction: number;
  /** Btw = ¼ Hg + this. */
  readonly btwEase: number;
}

/**
 * Where the hipline stands above the crotch line: 1/10 of ½ Hg + 3 = 8.1 at
 * size 50 — the text formula, the same words in all four chapters, settled on
 * the one-pleat draft (text and its vector adaptation figures agree on 8.1;
 * every block-chapter figure since draws a stale ~7.1 and loses).
 */
export const HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG = 3.0; // hipRise = Hg/20 + this — the text formula.

/** Derive a chapter's auxiliary measures from the body measures and its three eases. */
export function deriveMullerBlock(m: MullerMeasures, eases: MullerBlockEases): MullerBlockDerived {
  const crotchWidth = m.hip / 4 - eases.cwDeduction;
  const frontCrotchWidth = (m.hip / 2) / 10 + 1;
  const backTrouserWidth = m.hip / 4 + eases.btwEase;
  return {
    bodyRise: m.sideLength - m.inseam,
    kneeHeight: m.inseam / 2 + m.inseam / 10 - 2,
    frontTrouserWidth: m.hip / 4 + eases.ftwEase,
    crotchWidth,
    frontCrotchWidth,
    backCrotchWidth: crotchWidth - frontCrotchWidth,
    backTrouserWidth,
    totalBackTrouserWidth: backTrouserWidth + (crotchWidth - frontCrotchWidth),
    hipRise: m.hip / 20 + HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG,
  };
}

/**
 * The point ids every draft's table shares — the block's own landmarks, which
 * is every id except the front-suppression extras (`pleat`, `pleat1Cf`…,
 * `dartFrontTip`) and the taper corners only some chapters name (`ftwWaist`,
 * `waistSide`). The shared geometry below and the whole of `blockPieces.ts`
 * are typed over this subset; a draft's fuller record passes structurally —
 * the `twoPleatSeatSeam` pattern, drawn out to the whole block.
 */
export type MullerBlockPointId =
  // front
  | 'A' | 'knee' | 'crotch' | 'waist' | 'hip' | 'hipMid'
  | 'ftw' | 'ftwCrotch' | 'fcw' | 'fork'
  | 'creaseWaist' | 'creaseHem'
  | 'hemSide' | 'hemInseam' | 'hemSideGuide' | 'hemInseamGuide'
  | 'cuffSide' | 'cuffInseam'
  | 'kneeSideGuide' | 'kneeSide' | 'kneeInseam'
  | 'fcwHalf' | 'cfHip' | 'cfCrotch' | 'cfWaist' | 'waistSideRaised'
  // back
  | 'bCreaseHip' | 'bKneeSide' | 'bKneeInseam' | 'bHemSide' | 'bHemInseam'
  | 'bCuffSide' | 'bCuffInseam'
  | 'bCbRaised' | 'bTbtwSide' | 'bTbtwCrotch' | 'bBcw'
  | 'Pp' | 'bWaistSide' | 'bFork' | 'bCbTop' | 'bWaistMark'
  | 'dartSmallCentre' | 'dartSmallTip' | 'dartBigCentre' | 'dartBigTip';

/** A resolved-points record with at least the block's ids. */
export type MullerBlockPoints = Record<MullerBlockPointId, Point>;

/**
 * The resolve context the shared geometry needs — structurally satisfied by
 * every draft's `DraftCtx`, whose `p` accepts a wider id union and whose
 * derived type aliases `MullerBlockDerived`.
 */
export interface MullerBlockCtx {
  readonly p: (id: MullerBlockPointId) => Point;
  readonly m: MullerMeasures;
  readonly d: MullerBlockDerived;
}

// ---------------------------------------------------------------------------
// The transfer lengths — how the back's tape measures the front's seams.
// ---------------------------------------------------------------------------

/**
 * The front sideseam's length above the knee, **as the transfers measure it**
 * — chord-sum. The hollow and the curve are both slight, the book draws the
 * transfer with a tape along the seam, and the chords are what the resolved
 * points can know before any seam is drawn. GUESSED as chord-sum on the
 * one-pleat (the drawn transfer agreed to 0.3, erring long) and flagged on
 * every draft since.
 */
export function frontSideSeamLength(c: MullerBlockCtx): number {
  return dist(c.p('kneeSide'), c.p('hipMid')) + dist(c.p('hipMid'), c.p('waistSideRaised'));
}

/** The front inseam's length, same chord reasoning as `frontSideSeamLength`. */
export function frontInseamLength(c: MullerBlockCtx): number {
  return dist(c.p('kneeInseam'), c.p('fork'));
}

/**
 * The front waistline's length, waistSideRaised → cfWaist, as the back's
 * waist transfer measures it ("Measure the waistline on the front pattern").
 * Chord, same reasoning as `frontSideSeamLength`. What each chapter deducts
 * from it — the pleat intake, the dart intake, nothing — is that chapter's
 * sentence, and stays in its `bWaistMark` resolve.
 */
export function frontWaistLength(c: MullerBlockCtx): number {
  return dist(c.p('waistSideRaised'), c.p('cfWaist'));
}

// ---------------------------------------------------------------------------
// The constructions every chapter words identically — one resolve each, the
// chapter's own figure passed in.
// ---------------------------------------------------------------------------

/**
 * The centre-back slant's raised point: up the traced front sideseam from
 * where it crosses the crotch line, by the chapter's read of the 2–3 range.
 * "Along the sideseam" is walked along the knee-to-hipMid guideline (the
 * finished seam's hollow is a shade inside it; the difference is under a
 * millimetre). Müller's **seat angle control** — the third system's 19–20
 * line.
 */
export function resolveCbRaised(c: MullerBlockCtx, raise: number): Point {
  const atCrotch = onLineAtY(c.p('kneeSide'), c.p('hipMid'), c.p('crotch').y);
  return along(atCrotch, c.p('hipMid'), raise);
}

/**
 * The top of the centre back: the CB stands on bBcw perpendicular to the
 * slant guideline (bCbRaised→bBcw), and the top is where a tape from Pp of
 * length Pp→bWaistSide plus the chapter's read of the +0–1 range crosses it.
 */
export function resolveCbTop(c: MullerBlockCtx, heightAdd: number): Point {
  const n = normalTo(c.p('bCbRaised'), c.p('bBcw'), c.p('bBcw'), c.p('waist'));
  const alongCb = { x: c.p('bBcw').x + n.x, y: c.p('bBcw').y + n.y };
  const radius = dist(c.p('Pp'), c.p('bWaistSide')) + heightAdd;
  return tapeMeetsLine(c.p('Pp'), radius, c.p('bBcw'), alongCb, c.p('waist'));
}

/**
 * The back waist's sideseam corner, on the waistline through bWaistSide and
 * bCbTop: ½ Wbg plus the chapter's total dart intake, less the front's share
 * — the front waist minus whatever that chapter's front suppression takes
 * (the pleat depth, both pleats, the dart intake, or nothing at all).
 */
export function resolveBackWaistMark(c: MullerBlockCtx, dartTotal: number, frontDeduction: number): Point {
  const backShare = c.m.waistband / 2 + dartTotal - (frontWaistLength(c) - frontDeduction);
  return along(c.p('bCbTop'), c.p('bWaistSide'), backShare);
}

/**
 * A back dart's tip: the chapter's length down the centre line, perpendicular
 * to the waistline as drawn ("square down" squares off the slanted waist, not
 * off the vertical — the darts lean with the waist).
 */
export function resolveDartTip(c: MullerBlockCtx, centre: 'dartSmallCentre' | 'dartBigCentre', length: number): Point {
  const n = normalTo(c.p('bWaistMark'), c.p('bCbTop'), c.p(centre), c.p('Pp'));
  return { x: c.p(centre).x + n.x * length, y: c.p(centre).y + n.y * length };
}
