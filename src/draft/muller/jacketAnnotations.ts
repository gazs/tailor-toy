/**
 * Müller pp. 80–89's construction lines and points, as scene annotations.
 *
 * The skeleton — points and guides, no outlines — is the fastest way to compare
 * a reading against the figures, and it is where a misread instruction shows up
 * as a dot in the wrong place.
 *
 * Three things to know before laying it over the plates:
 *
 * - **The draft builds downward** from N at the top of the vertical baseline, so
 *   every y below the shoulder line is negative — except the front's neck point
 *   and the back's, which stand above it.
 * - **x runs toward the front**, where the book drafts *"from the right to the
 *   left"*, so the skeleton is the mirror of the printed figure.
 * - **There are two paper gaps in it**, 8 cm between the back and the side panel
 *   and 2 cm between the side panel and the front. They are drawn here because
 *   they are drawn there.
 */

import { buildAnnotations, grainlineRuns } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import { halfway, normalTo, rayMeetsLine } from '../bookGeometry';
import type { MullerJacketPointId, MullerJacketPoints } from './basicJacket';

/** Every point the draft names. Müller letters almost nothing, so these are this repo's. */
export const MULLER_JACKET_LABELLED: readonly MullerJacketPointId[] = [
  'N', 'halfSd', 'chestCB', 'waistCB', 'hipCB', 'lengthCB', 'neckShoulder',
  'cbHipGuide', 'cbWaist', 'cbChest', 'cbHem',
  'bwTop', 'bwChest', 'shoulderSlope', 'backNeckPoint', 'backShoulder',
  'quarterSdBack', 'backChestOut', 'backHipSide', 'backSideWaistGuide',
  'backSideWaist', 'backSideUpperWaist', 'backUnderarm', 'backHemSide',
  'sidePanelBackChest', 'frontPitchChest', 'frontPitchHip', 'frontPitchTop',
  'chestCF', 'waistCF',
  'frontNotch', 'quarterSdFront', 'midChest', 'midWaist', 'slantShoulder',
  'frontNeck', 'upperPitchTop', 'cfNeckDown', 'cfNeck', 'hipCw',
  'sidePanelBackHipMark', 'sidePanelBackHip', 'sidePanelBackWaistGuide',
  'sidePanelBackWaist', 'sidePanelBackUpperWaist', 'sidePanelUnderarm',
  'frontShoulderSlant', 'frontShoulderGuide', 'frontShoulder',
  'frontSideChest', 'frontSidePocket', 'frontSideHip',
  'sidePanelFrontChest', 'sidePanelFrontPocket', 'sidePanelFrontHip',
  'sidePanelBackHem', 'cfHemline', 'sidePanelFrontHem', 'cfHem', 'frontSideHem',
  'dartWaist', 'dartTip', 'dartPocket', 'pocketPitch', 'pocketOpenPitch',
];

/** The lines the book squares: the baseline and the four horizontals it squares off it. */
export const MULLER_JACKET_GUIDES: readonly (readonly [MullerJacketPointId, MullerJacketPointId])[] = [
  ['N', 'lengthCB'], // the vertical baseline, carrying halfSd, the chest, waist and hip lines
  ['N', 'slantShoulder'], // the shoulder line, right across — slantShoulder crosses N's own level
  ['chestCB', 'chestCF'], // the chest line
  ['waistCB', 'waistCF'], // the waistline
  ['hipCB', 'hipCw'], // the hip line
  ['bwTop', 'bwChest'], // the back width line
  ['frontPitchTop', 'frontPitchHip'], // the front pitch line
  ['quarterSdBack', 'quarterSdFront'], // the ¼-scye-depth line, which both side seams end on
  ['midChest', 'midWaist'], // the middle line of the chest and abdomen widths
];

/**
 * Working lines: the centre back's guideline, the two shoulder guides, both side
 * seams' pair of ruled guidelines, the rotated middle line, the front's two
 * upper pitch lines, the dart's centre line and the pocket.
 *
 * Drawn as sweeps rather than as construction because none of them is an edge.
 * Two are worth naming out loud, because `docs/mistakes.md` §3 is a point on a
 * guide mistaken for a point on the edge: `backSideUpperWaist` and
 * `sidePanelBackUpperWaist` are **not on either seam** — they are the points the
 * seams above the waist are *ruled to*, and both seams pass half a centimetre
 * outside them.
 */
export const MULLER_JACKET_SWEEPS: readonly (readonly [MullerJacketPointId, MullerJacketPointId])[] = [
  ['halfSd', 'cbHipGuide'], // the centre back guideline, which cbChest sits on
  ['neckShoulder', 'shoulderSlope'], // the back shoulder guideline
  ['shoulderSlope', 'backShoulder'], // ...and its 2 cm extension, which the seam ends on
  ['bwChest', 'backHipSide'], // the back side seam's chest-to-hip guideline
  ['backChestOut', 'backSideUpperWaist'], // the guideline the back's seam is ruled on above the waist
  ['backSideWaist', 'backHipSide'], // ...and below it
  ['sidePanelBackChest', 'sidePanelBackHip'], // the side panel's chest-to-hip guideline
  ['sidePanelBackChest', 'sidePanelBackUpperWaist'], // ruled above the waist
  ['midChest', 'slantShoulder'], // the rotated middle line — the front's own vertical
  ['frontPitchTop', 'frontNeck'], // the front length line
  ['frontPitchChest', 'upperPitchTop'], // the upper pitch line, square to it
  ['frontNeck', 'cfNeckDown'], // the neck width stepped down the middle line
  ['cfNeckDown', 'cfNeck'], // ...and squared out Nw + 2 to the centre front
  ['frontNeck', 'frontShoulderSlant'], // the front shoulder guideline, which the seam runs past
  ['dartTip', 'dartPocket'], // the dart's centre line
  ['dartPocket', 'pocketPitch'], // the pocket entry
  ['pocketOpenPitch', 'pocketPitch'], // the 0.7 pocket intake
  ['hipCw', 'sidePanelBackHipMark'], // the hip check's own span, before the intake comes off
  ['cfHemline', 'sidePanelBackHem'], // step 10's ONE hemline, which the front's hem hangs 0.7 below
];

/**
 * The front pitch mark, on the armhole — the one matching notch this book states.
 *
 * *"On the front pitch line, measure ¼ scye width minus 1 cm (= front armhole
 * notch)"*, which is `frontNotch`. The armhole comes down the front pitch line
 * plumb where it passes the notch (`jacketSeams.ts#frontScye`), so the tick is
 * square to the edge there: horizontal, into the piece, toward the centre front.
 *
 * **There is no back pitch mark, because the book gives no rule for one.** The
 * jacket chapter names the front notch and nothing behind it, and the sleeve
 * chapter matches its own front notch to this one. Left out rather than invented.
 */
export const MULLER_JACKET_NOTCHES: readonly (readonly [MullerJacketPointId, MullerJacketPointId])[] = [
  ['frontNotch', 'chestCF'],
];

/**
 * The grainlines, step 12: *"Mark the grainline along the lower part of the centre
 * back and perpendicular to the hem on the side panel pattern."*
 *
 * Two of the three pieces, because that is what this page marks. **The front's own
 * grainline is on the front-variation pages** — *"Mark the grainline along the dart
 * middle line on the front pattern"*, pp. 101–103, whose figures label the line
 * `dart middle line = grainline` — so it is drawn on those drafts and not on the
 * block (`dartMiddleLineAtHem` below is what they run it to).
 *
 * The book gives each grainline a direction and nothing else, so **where each one
 * starts and stops is this repo's**, taken to fig. 12's own drawn lines:
 *
 * - the back's **is** the centre back seam's straight lower part, waist to hem; the
 *   figure adds nothing but an arrowhead on it, which its ink puts at (3.74, −59.6)
 *   where this draft's seam passes (3.74, −59.6);
 * - the side panel's is square to its hem at the **middle of that hem** — fig. 12
 *   draws it at 36.84 against a hem midpoint of 37.10 — and stops on the waistline,
 *   where the drawn line runs on about 2 cm past it.
 *
 * **Each carries the drawn arrowhead** (`annotations.ts#grainlineRun`), and the back's
 * is the reason: its line lies *on* the centre back seam, so without the head the piece
 * carries no mark of its own at all.
 *
 * Keyed by **piece label**, because the grain is a fact about a piece and not about the
 * layout: it is what `DraftModule.grainlines` hands the viewer to lay the pieces on the
 * cloth with, as well as what is drawn on them here.
 */
export function mullerJacketGrainlinesByPiece(
  p: MullerJacketPoints,
): Readonly<Record<string, readonly [Point, Point]>> {
  const hemMid = halfway(p.sidePanelBackHem, p.sidePanelFrontHem);
  const up = normalTo(p.sidePanelBackHem, p.sidePanelFrontHem, hemMid, p.sidePanelUnderarm);
  return {
    back: [p.cbHem, p.cbWaist],
    'side panel': [hemMid, rayMeetsLine(hemMid, up, p.waistCB, p.waistCF)],
  };
}

/** Those two, drawn: each line with its head. */
export function mullerJacketGrainlines(p: MullerJacketPoints): readonly (readonly [Point, Point])[] {
  return grainlineRuns(mullerJacketGrainlinesByPiece(p));
}

/**
 * The grainlines of a **front variation** over this block: the block's two, and the
 * front's own along the dart middle line.
 *
 * *"Mark the grainline along the dart middle line on the front pattern"* is printed on
 * pp. 101–102 and again on p. 103, and both figures label the line `dart middle line =
 * grainline`. So it is one sentence read once, as the recipes those two drafts share
 * are: the block's dart middle line, run its whole drawn length — from the front
 * hemline, where the block squares the line off, up to the chest pocket's centre, which
 * is as far as either page extends it.
 *
 * Both drafts name that point `chestPocketMid`, which is the only thing this asks of
 * them beyond the block's own table.
 */
export function mullerFrontGrainlinesByPiece(
  p: MullerJacketPoints & { readonly chestPocketMid: Point },
): Readonly<Record<string, readonly [Point, Point]>> {
  return { ...mullerJacketGrainlinesByPiece(p), front: [dartMiddleLineAtHem(p), p.chestPocketMid] };
}

/**
 * Where the dart's middle line meets the front hemline — the foot of the front's
 * grainline on pp. 101–103.
 *
 * The line is the block's: *"Draw the dart middle line from the 1/10-abdomen-width
 * point perpendicular to the front hemline and extend it upwards"*, so it is square
 * to `cfHem`–`frontSideHem` and the foot is simply where it lands.
 */
export function dartMiddleLineAtHem(p: MullerJacketPoints): Point {
  return rayMeetsLine(
    p.dartTip,
    { x: p.dartWaist.x - p.dartTip.x, y: p.dartWaist.y - p.dartTip.y },
    p.cfHem,
    p.frontSideHem,
  );
}

export function draftMullerJacketAnnotations(points: MullerJacketPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: MULLER_JACKET_LABELLED,
    guides: MULLER_JACKET_GUIDES,
    sweeps: MULLER_JACKET_SWEEPS,
    markings: mullerJacketGrainlines(points),
    notches: MULLER_JACKET_NOTCHES,
  });
}
