/**
 * The two-button jacket's **four** pattern pieces — the block's back, side panel
 * and front, and the chapter's own **collar**.
 *
 * The back and the side panel are the block's edge for edge, so they are walked
 * by the block's own recipes and their two paper gaps (8 cm and 2 cm) are still
 * in the layout: see `basicJacket.ts`'s header before reading a coordinate.
 *
 * ---------------------------------------------------------------------------
 * WHAT CHANGES ON THE FRONT
 * ---------------------------------------------------------------------------
 * Everything behind the front pitch line is untouched — shoulder, armhole, both
 * stretches of the side seam, the pocket mouth and the dart are the block's runs,
 * imported. What changes is the walk round the front: the block goes hem → centre
 * front → neckline, and this draft goes **hem (shortened) → the cut-away front
 * edge and the lapel → the gorge → what is left of the neckline**. The centre
 * front, `cfNeck` and `cfHem` are all still drafted and are all cut away.
 *
 * The whole walk is exported, as `frontVariationPieces`, because p. 103's three-button
 * front is the same ring edge for edge — a different cut-away and a different lapel, in
 * the same order round the piece. Only those two edges differ, and each draft builds
 * its own and passes them in.
 *
 * ---------------------------------------------------------------------------
 * THE COLLAR OVERLAPS THE FRONT, ON PURPOSE
 * ---------------------------------------------------------------------------
 * Step 3 draws the collar's corner *onto the front pattern* and step 4 builds the
 * collar off the front's own lapel break, so the collar piece is laid out lying
 * across the front and shares the gorge line with it. That is the drawing, and it
 * is the same kind of deliberate layout as the block's paper gaps: the two pieces
 * are not 4 cm apart here, they are on top of each other. Nothing is wrong with
 * the outline that produces — `test/draft/outlines.test.ts` checks each ring for
 * self-crossing, not the pieces against each other.
 */

import { lineRun, reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing } from '../allowances';
import { lapelFoldedOver, type Lapel } from '../lapel';
import type { SeamTuning } from '../figures';
import { copy, flipOutline, flipRing } from '../pieces';
import type { MullerJacketDerived, MullerJacketMeasures, MullerJacketPoints } from './basicJacket';
import { pocketAndDart, type PocketAndDart } from './jacketPieces';
import {
  asPath,
  backHem,
  backNeck,
  backScye,
  backShoulderSeam,
  backSideSeam,
  centreBackSeam,
  frontScye,
  frontShoulderSeam,
  frontSideAbovePocket,
  frontSideBelowPocket,
  sidePanelBackSeam,
  sidePanelFrontSeam,
  sidePanelHem,
  sidePanelScye,
} from './jacketSeams';
import {
  MULLER_TWO_BUTTON_EXAMPLE_MEASURES,
  draftMullerTwoButton,
  type MullerTwoButtonPoints,
} from './twoButtonJacket';
import { draftMullerTwoButtonAnnotations } from './twoButtonJacketAnnotations';
import {
  collarCentreBack,
  collarEdge,
  collarGorge,
  collarLine,
  collarOuterEdge,
  frontEdge,
  frontHem,
  frontNeckStub,
  gorge,
} from './twoButtonJacketSeams';
import { edgeLength } from '../../geom/arclen';

/** Every edge, all four pieces. Müller drafts net, so nothing carries a turning. */
const NET = 0;

export interface DraftedMullerTwoButtonPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: MullerTwoButtonPoints;
  readonly d: MullerJacketDerived;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
  /** What this front's lapel is — `lapel.ts`. */
  readonly lapel: Lapel;
  readonly pocket: PocketAndDart;
}

export function draftMullerTwoButtonPieces(
  m: MullerJacketMeasures = MULLER_TWO_BUTTON_EXAMPLE_MEASURES,
  tuning?: SeamTuning,
): DraftedMullerTwoButtonPieces {
  const { points, d } = draftMullerTwoButton(m);
  const built = frontVariationPieces(
    points,
    { frontEdge: frontEdge(points), collarOuter: collarOuterEdge(points, tuning) },
    draftMullerTwoButtonAnnotations(points),
    tuning,
  );
  return { ...built, points, d };
}

/**
 * The **two edges a front variation over this block draws for itself**: the cut-away,
 * which each page traces off its own figure, and the collar's outer round, whose depth
 * each page declares separately (0.46 cm on pp. 101–102, 0.59 on p. 103).
 *
 * Everything else on all four pieces is either the block's or built from a sentence the
 * two pages print identically — see `twoButtonJacketSeams.ts`'s header, which is the
 * same statement about the recipes.
 */
export interface FrontVariationEdges {
  readonly frontEdge: Path;
  readonly collarOuter: Path;
}

/**
 * The four pieces of a front variation over this block, from that draft's own two edges.
 *
 * pp. 101–102 and p. 103 walk the **same ring, edge for edge**, in the same order round
 * each piece, over the same block behind the front pitch line: the back and the side
 * panel are the block's, and the front goes hem (shortened) → the cut-away and the lapel
 * → the gorge → what is left of the neckline. So the walk is written once here and each
 * draft passes what its own page draws differently.
 *
 * It is **not** one page's reading governing the other's: a figure either page gives its
 * own number for is in that draft's own files, and the two that shape an edge come in
 * through `own`.
 */
export function frontVariationPieces(
  points: MullerTwoButtonPoints,
  own: FrontVariationEdges,
  annotations: Annotation[],
  tuning?: SeamTuning,
): Omit<DraftedMullerTwoButtonPieces, 'points' | 'd'> {
  // Every block recipe is typed at the block's ids, and a front variation keeps all of
  // them. A recipe reaching for an id the draft does not carry would have thrown in
  // `resolvePoints` long before this ran.
  const p = points as unknown as MullerJacketPoints;
  const pocket = pocketAndDart(p);

  const edges: Record<string, Path> = {
    'back neck': backNeck(p, tuning),
    'back shoulder': asPath(backShoulderSeam(p), p.backNeckPoint),
    'back scye': asPath(backScye(p, tuning), p.backShoulder),
    'back side seam': asPath(backSideSeam(p), p.backUnderarm),
    'back hem': asPath(backHem(p), p.backHemSide),
    'centre back seam': asPath(centreBackSeam(p), p.cbHem),

    'side panel scye': sidePanelScye(p, tuning),
    'side panel back seam': asPath(sidePanelBackSeam(p, tuning), p.sidePanelUnderarm),
    'side panel hem': asPath(sidePanelHem(p), p.sidePanelBackHem),
    'side panel front seam': asPath(sidePanelFrontSeam(p), p.sidePanelFrontHem),

    'front shoulder': asPath(frontShoulderSeam(p), p.frontNeck),
    'front scye': asPath(frontScye(p, tuning), p.frontShoulder),
    'front side seam, chest to pocket': frontSideAbovePocket(p, pocket.openOuter, tuning),
    'front side seam, pocket to hem': frontSideBelowPocket(p, pocket.entryOuter),
    'pocket opening': { start: copy(pocket.openOuter), segments: lineRun([pocket.openOuter, pocket.pocketBack]) },
    // Walked through `pocketBack` — the opening's own inner end sits ON this line, so
    // naming it a vertex here is what makes the mouth's tip a PINCH rather than a
    // crossing. See `pocketAndDart`.
    'pocket entry': {
      start: copy(pocket.pocketFront),
      segments: lineRun([pocket.pocketFront, pocket.pocketBack, pocket.entryOuter]),
    },

    // ...and the front variation's own.
    'front hem': asPath(frontHem(points), points.frontSideHem),
    'front edge': own.frontEdge,
    gorge: asPath(gorge(points), points.lapelPointOut),
    // Named as the block names it, so `mullerJacketNeckBreak` still finds the run that
    // carries on from the back neckline across the shoulder seam.
    'front neck': frontNeckStub(points, tuning),

    'collar line': collarLine(points),
    'collar centre back': asPath(collarCentreBack(points), points.collarStand),
    'collar outer': own.collarOuter,
    'collar edge': asPath(collarEdge(points), points.collarTipOut),
    'collar gorge': asPath(collarGorge(points), points.lapelNotchOut),
  };

  const lapel = mullerLapel(points, edges);
  const back = backOutline(p, edges);
  const side = sideOutline(p, edges);
  const front = frontOutline(points, edges, pocket);
  const collar = collarOutline(points, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(side)), { label: 'side panel' }),
      makePiece(flipOutline(cutLine(front)), { label: 'front' }),
      makePiece(flipOutline(cutLine(collar)), { label: 'collar' }),
    ],
    rings: {
      back: flipRing(back),
      'side panel': flipRing(side),
      front: flipRing(front),
      collar: flipRing(collar),
    },
    annotations: [...annotations, ...lapelFoldedOver(lapel)],
    edges,
    lapel,
    pocket,
  };
}

/**
 * Both German fronts' lapel, declared: the break, the point and the corner **as cut** —
 * the outboard image, since that is the one the cloth carries.
 *
 * The book draws the other one itself. Step 3 measures the lapel onto the front —
 * `lapelPoint`, `lapelNotch`, `collarTip` — and then *"mirror the seamlines over the
 * lapel break to the outside"*, so `lapelFoldedOver` gives those lines straight back and
 * adds the one edge the page leaves to the cut image alone: the lapel's outer edge, from
 * the break's foot up to the point.
 *
 * The collar tip is answered because this book cuts a collar and the English drafts do
 * not — see `Lapel.collarTip`.
 */
export function mullerLapel(points: MullerTwoButtonPoints, edges: Record<string, Path>): Lapel {
  return {
    crease: [points.lapelBreakFoot, points.lapelBreakTop],
    point: points.lapelPointOut,
    notch: points.lapelNotchOut,
    collarTip: points.collarTipOut,
    edges: [edges['front edge']!, edges['gorge']!],
  };
}

/** The back, walked: neck, shoulder, armhole, side seam, hem, centre back. The block's. */
function backOutline(p: MullerJacketPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p.N),
    stretches: [
      { segments: edges['back neck']!.segments, by: NET },
      { segments: edges['back shoulder']!.segments, by: NET },
      { segments: edges['back scye']!.segments, by: NET },
      { segments: edges['back side seam']!.segments, by: NET },
      { segments: edges['back hem']!.segments, by: NET },
      { segments: edges['centre back seam']!.segments, by: NET },
    ],
  };
}

/** The side panel, walked: armhole, back edge, hem, front edge. The block's. */
function sideOutline(p: MullerJacketPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p.sidePanelFrontChest),
    stretches: [
      { segments: edges['side panel scye']!.segments, by: NET },
      { segments: edges['side panel back seam']!.segments, by: NET },
      { segments: edges['side panel hem']!.segments, by: NET },
      { segments: edges['side panel front seam']!.segments, by: NET },
    ],
  };
}

/**
 * The front, walked: shoulder, armhole, side seam down to the pocket, round the
 * pocket and the dart, on down the side seam, the shortened hem, the cut-away and
 * the lapel, the gorge, and what is left of the neckline home.
 */
function frontOutline(
  p: MullerTwoButtonPoints,
  edges: Record<string, Path>,
  pocket: PocketAndDart,
): AllowedRing {
  return {
    start: copy(p.frontNeck),
    stretches: [
      { segments: edges['front shoulder']!.segments, by: NET },
      { segments: edges['front scye']!.segments, by: NET },
      { segments: edges['front side seam, chest to pocket']!.segments, by: NET },
      { segments: edges['pocket opening']!.segments, by: NET },
      { segments: lineRun([pocket.pocketBack, pocket.waistBack, p.dartTip]), by: NET },
      { segments: lineRun([p.dartTip, pocket.waistFront, pocket.pocketFront]), by: NET },
      { segments: edges['pocket entry']!.segments, by: NET },
      { segments: edges['front side seam, pocket to hem']!.segments, by: NET },
      { segments: edges['front hem']!.segments, by: NET },
      { segments: edges['front edge']!.segments, by: NET },
      { segments: edges['gorge']!.segments, by: NET },
      { segments: edges['front neck']!.segments, by: NET },
    ],
  };
}

/**
 * The collar, walked from where the gorge meets the neckline: out along the gorge
 * to the notch, the collar edge to the tip, the outer edge up to the centre back,
 * the centre back down to the stand, and the collar line home.
 */
function collarOutline(p: MullerTwoButtonPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p.gorgeNeck),
    stretches: [
      { segments: reverseRun(edges['collar gorge']!).segments, by: NET },
      { segments: reverseRun(edges['collar edge']!).segments, by: NET },
      { segments: reverseRun(edges['collar outer']!).segments, by: NET },
      { segments: reverseRun(edges['collar centre back']!).segments, by: NET },
      { segments: edges['collar line']!.segments, by: NET },
    ],
  };
}

/**
 * p. 102's final check, in one figure: *"Verify the seam length of the collar.
 * The collar line should be about 1 cm shorter than the neckline since the collar
 * will be stretched during the seam shaping process."*
 *
 * The **neckline** the collar is sewn to is the back's whole neck edge plus what
 * is left of the front's after the lapel has cut it away — the two meeting at the
 * shoulder seam. The **collar line** is the collar's own neck seam from the stand
 * point down to the same end.
 *
 * Reported rather than driven: the collar line's length is decided by
 * `collarLineRound` and by the 1.2 cm collar roll, both of which the tailor can
 * move, and this is the book's own instrument for judging them.
 */
export interface MullerCollarCheck {
  readonly backNeck: number;
  readonly frontNeck: number;
  readonly neckline: number;
  readonly collarLine: number;
  /** Neckline less collar line. The book asks for about 1 cm. */
  readonly shorterBy: number;
}

/** That check over any front variation's finished edges — p. 103 prints the same sentence. */
export function collarCheckOf(edges: Readonly<Record<string, Path>>): MullerCollarCheck {
  const back = edgeLength(edges['back neck']!);
  const front = edgeLength(edges['front neck']!);
  const collar = edgeLength(edges['collar line']!);
  return {
    backNeck: back,
    frontNeck: front,
    neckline: back + front,
    collarLine: collar,
    shorterBy: back + front - collar,
  };
}

export function mullerTwoButtonCollarCheck(
  m: MullerJacketMeasures = MULLER_TWO_BUTTON_EXAMPLE_MEASURES,
  tuning?: SeamTuning,
): MullerCollarCheck {
  return collarCheckOf(draftMullerTwoButtonPieces(m, tuning).edges);
}

/**
 * The **lapel's width**, measured square to the lapel break at the 10 cm point —
 * the one figure this front is drafted from that can also be read off the finished
 * piece, and the check that the mirror came out.
 *
 * The book measures 8.5 cm from the break to the lapel point *before* mirroring;
 * after mirroring the same 8.5 stands on the other side, so the finished lapel is
 * 8.5 wide square to its own break and 17 across from edge to edge through it.
 * p. 103 measures 8 the same way, which is why the arithmetic is `lapelWidthOf`.
 */
export function mullerTwoButtonLapelWidth(
  m: MullerJacketMeasures = MULLER_TWO_BUTTON_EXAMPLE_MEASURES,
): { drawnOn: number; asCut: number } {
  return lapelWidthOf(draftMullerTwoButton(m).points);
}

/**
 * How far the lapel point stands off the break, square to it — before mirroring
 * (`drawnOn`) and after (`asCut`). The two must agree, which is the check.
 */
export function lapelWidthOf(p: MullerTwoButtonPoints): { drawnOn: number; asCut: number } {
  const foot = p.lapelBreakFoot;
  const top = p.lapelBreakTop;
  const len = Math.hypot(top.x - foot.x, top.y - foot.y);
  const u = { x: (top.x - foot.x) / len, y: (top.y - foot.y) / len };
  const off = (q: Point): number => {
    const v = { x: q.x - foot.x, y: q.y - foot.y };
    return Math.abs(u.x * v.y - u.y * v.x);
  };
  return { drawnOn: off(p.lapelPoint), asCut: off(p.lapelPointOut) };
}
