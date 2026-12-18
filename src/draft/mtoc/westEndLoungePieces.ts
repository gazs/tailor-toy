/**
 * Diagram 71's two pattern pieces — the **back** and the **forepart** — and what is
 * marked on them.
 *
 * Diagram 15's two pieces, cut fuller: a back and a forepart, an under-arm dart doing the
 * side body's work, a front dart, a notched lapel and a flapped pocket. What is new is
 * where the two side seams start.
 *
 * ---------------------------------------------------------------------------
 * THE INCH AT THE UNDERARM IS THE POINT OF THIS DRAFT
 * ---------------------------------------------------------------------------
 * The forepart's side seam starts at 13; the back's starts an inch in front of it, at
 * the step beyond A. The page says why in one sentence — *"The top of the forepart
 * side-seam will overlap that of the back to the extent of nearly 1″, thus providing the
 * back 'drape' allowance."* — and it is worth knowing before reading a coordinate here,
 * because the two pieces are drafted **superimposed on one set of construction lines**
 * and they OVERLAP: at the underarm the forepart's edge stands an inch behind the
 * back's, so the strip between them is on both pieces at once.
 *
 * That inch is not an error and it is not ease in the ordinary sense: it is cloth
 * doubled over the blade so that the finished coat drapes across the back. Below the
 * waist the relation reverses — 22 stands 1⅛in in front of 14, a gap, which is the waist
 * suppression between the seams — and the two seams CROSS mid-thigh on the way.
 *
 * ---------------------------------------------------------------------------
 * BOTH PIECES CARRY A STEP, AS DIAGRAM 15'S DO
 * ---------------------------------------------------------------------------
 * The back walks: neck, shoulder, scye down to A, the ¼in **step** out to its side-seam
 * top, side seam, hem, centre back seam. The forepart walks: shoulder, scye round to SE,
 * its own ¼in **step** back to 13, side seam plumb through 10 and on to 23, hem, front
 * edge, lapel top, gorge. Both close; the step is Diagram 15's own device on both
 * pieces, each scye ending a step beyond its own side-seam top.
 *
 * ---------------------------------------------------------------------------
 * THE DARTS ARE MARKED, NOT CUT
 * ---------------------------------------------------------------------------
 * Both float: neither touches an edge, since each dies on the pocket mouth, which is
 * itself a slit in the middle of the cloth. Routing them into the ring on a zero-width
 * bridge draws a line from each dart down to the hem, and the tailor read Diagram 15's
 * piece exactly as that was drawn (`loungeJacketPieces.ts#forepartOutline`). So the ring
 * here is the cut line and nothing else, and the darts are marked as fold lines — which
 * is how a dart appears on a pattern.
 */

import { reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import { lapelFoldedOver, type Lapel } from '../lapel';
import type { SeamTuning } from '../figures';
import { JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { WEST_END_EXAMPLE_MEASURES } from './westEndLounge';
import { copy, flipOutline, flipRing } from '../pieces';
import { draftWestEndAnnotations } from './westEndLoungeAnnotations';
import { DART_SUPPRESSION, draftWestEnd, type WestEndPoints } from './westEndLounge';
import {
  backHem,
  backNeck,
  backScye,
  backShoulder,
  backSideSeam,
  backStep,
  centreBackSeam,
  forepartHem,
  forepartShoulder,
  forepartSideSeam,
  forepartStep,
  frontScye,
  gorge,
  lapelEdge,
  lapelTop,
} from './westEndLoungeSeams';
import { frontEdgeFromPlate } from './westEndLoungeFromPlate';

/**
 * Every seam carries ¼in — Ch X's blanket rule, p. 94, which governs these pages too: they
 * carry no allowance sentence of their own, and this is the same book.
 *
 * The finished edges — the front edge and the lapel above it, and the hem where the
 * book takes the full length bare — are net: `allowances.ts#FINISHED_EDGE`.
 */
const A = JACKET_SEAM_ALLOWANCE;

/**
 * ...except the **centre back seam**, which this page declares net in four words:
 * *"it is seamed in the mark."* The drafted line is the line the cloth is stitched on.
 *
 * Diagram 15 says the same thing about its own back seam and then leans on it, adding a
 * whole seam to the across-back because of it. This page adds ⅛in to the same measure and
 * says nothing about why — half a seam, on a seam it has just called net. Whether the two
 * facts are the same fact is not stated, and it is on the tailor's list.
 */
const CENTRE_BACK_NET = 0;

export interface DraftedWestEndPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: WestEndPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  /** The shaped edges, for the table, the joins and the tests. */
  readonly edges: Readonly<Record<string, Path>>;
  /** What this draft's lapel is, in the terms every draft with one answers in — `lapel.ts`. */
  readonly lapel: Lapel;
}

export function draftWestEndPieces(
  m: JacketMeasures = WEST_END_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedWestEndPieces {
  const p = draftWestEnd(m, t).points;

  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p, t), p['0']),
    'back shoulder': asPath(backShoulder(p), p['7']),
    'back scye': asPath(backScye(p, t), p['12']),
    'back step': backStep(p),
    'back side seam': asPath(backSideSeam(p, t), p['SS']),
    'back hem': asPath(backHem(p), p['15']),
    'centre back seam': asPath(centreBackSeam(p), p['BSB']),
    'forepart shoulder': asPath(forepartShoulder(p), p['NP']),
    'front scye': asPath(frontScye(p, t), p['20']),
    'forepart step': forepartStep(p),
    'forepart side seam': asPath(forepartSideSeam(p, t), p['13']),
    'forepart hem': asPath(forepartHem(p), p['23']),
    'lapel edge': asPath(lapelEdge(p), p['LS']),
    // The engraving's own line, traced and deformed onto the draft: FE round to FH.
    'front edge': { start: copy(p['FE']), segments: frontEdgeFromPlate((id) => p[id]) },
    'lapel top': asPath(lapelTop(p), p['LN']),
    gorge: asPath(gorge(p, t), p['NP']),
  };

  const back = backOutline(p, edges);
  const forepart = forepartOutline(p, edges);
  const lapel = westEndLapel(p, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: [...draftWestEndAnnotations(p), ...lapelFoldedOver(lapel)],
    points: p,
    edges,
    lapel,
  };
}

/**
 * The lapel: the crease foot first, the point and the notch, and the three edges it is
 * drawn on.
 *
 * **The page never mentions a crease line and the plate draws one.** It is the cleanest
 * line on the engraving — fitted to eleven of its own rows it is straight to 0.009in over
 * twelve — and it runs from the gorge down to the front edge, meeting it within 0.07in of
 * the waist line. So the foot is **FE**, the one station p. 267 gives the front edge
 * (1¼in in front of 24), and the head is **CH**, a collar-stand in front of the neck point
 * and level with it, which is Diagram 15's own rule in this same book.
 *
 * Getting this wrong is not cosmetic: `lapel.ts#lapelMeasures` reads six numbers in the
 * crease's own frame, so a crease put somewhere else reports a lapel this coat does not
 * have, and `lapelFoldedOver` reflects the edges in it to draw the shape a cutter judges.
 */
export function westEndLapel(p: WestEndPoints, edges: Record<string, Path>): Lapel {
  return {
    crease: [p['FE'], p['CH']],
    point: p['LS'],
    notch: p['NT'],
    edges: [edges['lapel edge']!, edges['lapel top']!, edges['gorge']!],
  };
}

// -- the back ------------------------------------------------------------------

/**
 * The back, walked: neck out to 7, shoulder to 12, scye down to A, the ¼in **step** out
 * to its own side-seam top, the side seam to 15, the hem back to the seam, and the
 * centre back seam home to 0.
 *
 * No dart. All the back's suppression is in the ¾in at 2x and in the side seam's own
 * curve, which is what a drape back wants — the page calls the waist *"moderately
 * defined"*.
 */
export function backOutline(p: WestEndPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['0']),
    stretches: [
      { segments: edges['back neck']!.segments, by: A },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      // The step is NET, as Diagram 15's is: it is not a seam, it is the ¼in the side
      // seam's allowance stands proud of the armhole, and a turning inside a turning is
      // not a thing. See `westEndLounge.ts#STEP`.
      { segments: edges['back step']!.segments, by: 0 },
      { segments: edges['back side seam']!.segments, by: A },
      { segments: edges['back hem']!.segments, by: FINISHED_EDGE },
      // The one net seam on either piece: "it is seamed in the mark."
      { segments: edges['centre back seam']!.segments, by: CENTRE_BACK_NET },
    ],
  };
}

// -- the forepart ---------------------------------------------------------------

/**
 * The forepart, walked: shoulder from the neck point to 20, scye round to SE, the ¼in
 * **step** back to 13, the side seam plumb through 10 and on to 23, the hem out to FH —
 * where the front edge's round has cut the corner at 26 away — the front edge up to the
 * lapel's step, the lapel's top edge back to the gorge corner, and the gorge home to the neck
 * point.
 */
function forepartOutline(p: WestEndPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['NP']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      // Net, as the back's step is: not a seam, the ¼in the side seam's allowance
      // stands proud of the armhole's end.
      { segments: edges['forepart step']!.segments, by: 0 },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: edges['forepart hem']!.segments, by: FINISHED_EDGE },
      // Reversed: both runs are built DOWNWARD — the traced round from FE to the hem at
      // FH, the lapel edge from the step to the break — and the ring arrives at FH from
      // the hem and walks them back up.
      { segments: reverseRun(edges['front edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel edge']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel top']!).segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['gorge']!).segments, by: A },
    ],
  };
}

// -- what the finished garment measures ------------------------------------------

export interface WestEndEase {
  /**
   * Chest, centre back to centre line, doubled — less the turnings the side seam eats.
   *
   * The chapter's convention (`loungeJacketPieces.ts#jacketEase`), and on THIS draft it
   * quotes a construction and not the cloth. Diagram 15's step is exactly the two
   * turnings, so there its two pieces' sewing lines at chest height sum to the same
   * figure; here the forepart's side seam starts an inch BEHIND the back's, so the two
   * pieces overlap and the cloth is an inch a side over this — 2in on the girth. That
   * inch is the drape and it is meant to be there.
   */
  readonly chest: number;
  readonly chestEase: number;
  /** The same at the waist, less both darts. */
  readonly waist: number;
  readonly waistEase: number;
  /** What the page's own check comes to: 2x→14 plus 22→24, against ½ waist + 3in. */
  readonly waistCheck: number;
  readonly waistCheckTarget: number;
}

/**
 * The chest and waist the coat finishes at — **one implementation**, read by the draft
 * table and by the tests (`docs/mistakes.md` §17 is what happens to a number written
 * down twice).
 *
 * The waist check is the interesting one and it is the page's own:
 *
 * > The waist may be checked by measuring from 2x to 14 on the back, placing this amount
 * > on 24 and measuring to 22—½ waist plus 3″.
 *
 * On the book's figures that is 6⅓ + 12.961 = **19.29in** against 19in, a third of an inch
 * over. **It does not settle the ⅙ at 14**, though it looks as if it would: 22 is drafted
 * 1⅛in in front of 14, so the 14s cancel and the total is `24 − 2x − 1⅛` whatever 14 is.
 * What it does corroborate is 2x, 24 and that 1⅛. Note what it does **not** subtract: the darts. So the 3in over the half waist is
 * the two darts (¾in of suppression between them, as printed) plus 2¼in of plain ease,
 * which is a lot even for a drape coat, and is the fifth item on the tailor's list.
 */
export function westEndEase(m: JacketMeasures = WEST_END_EXAMPLE_MEASURES, t?: SeamTuning): WestEndEase {
  const p = draftWestEnd(m, t).points;
  // Both halves are worked out on ONE side and then doubled, exactly as
  // `loungeJacketPieces.ts#jacketEaseOf` does it — a turning is eaten on each side, so
  // subtracting it from the doubled figure counts only half of it.
  const chestHalf = p['18'].x - p['BS1'].x - CENTRE_BACK_NET - 2 * A;
  const waistCheck = (p['14'].x - p['2x'].x) + (p['24'].x - p['22'].x);
  // The page's own two spans and nothing between them: 22 stands 1⅛in in front of 14, and
  // that inch and an eighth is the gap between the two side seams, which is not cloth.
  // Diagram 15 takes its own gap out the same way (`33` to `B`).
  const waistHalf = waistCheck - DART_SUPPRESSION - DART_SUPPRESSION - CENTRE_BACK_NET - 2 * A;
  const chest = chestHalf * 2;
  const waist = waistHalf * 2;
  return {
    chest,
    chestEase: chest - m.chest,
    waist,
    waistEase: waist - m.waist,
    waistCheck,
    waistCheckTarget: m.waist / 2 + 3,
  };
}

function asPath(run: { segments: Path['segments'] }, start: Path['start']): Path {
  return { start: copy(start), segments: run.segments };
}
