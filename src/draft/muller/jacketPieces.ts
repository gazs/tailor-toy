/**
 * The Müller suit jacket's three pattern pieces — the **back**, the **side
 * panel** and the **front**.
 *
 * ---------------------------------------------------------------------------
 * NET, LIKE EVERY MÜLLER DRAFT
 * ---------------------------------------------------------------------------
 * *"The ease included varies depending on the construction and the allowances"*:
 * this book draws no seam allowance into the pattern, so every stretch below
 * carries `by: NET` — a zero recorded as a zero rather than an omission.
 *
 * ---------------------------------------------------------------------------
 * BOTH PAPER GAPS COME OUT OF EVERY GIRTH, AND ONLY OUT OF GIRTHS
 * ---------------------------------------------------------------------------
 * The back and the side panel are laid out 8 cm apart and the side panel and the
 * front 2 cm apart (`basicJacket.ts`'s header). So a span measured across the
 * drawing is 10 cm longer than the garment, and `mullerJacketEase` subtracts
 * both, at the height being measured rather than by the nominal figure — the two
 * gaps open and close as the seams take their suppression, and taking them on
 * faith would cost a centimetre at the waist.
 *
 * The book's own final check is step 12: half chest 58.1, half waist 50.5, half
 * hip 55.8. The chest and the hip come out on the nose; **the waist comes to
 * 50.43**, because the pocket mouth is a taper and its outer corner is the seam's
 * lower end (`pocketAndDart`, and `docs/mistakes.md` §39). The waist is the one that does
 * work either way: a straight side seam to the book's own guideline gives 51.0,
 * and the front's waist suppression — `FRONT_WAIST_SUPPRESSION`, the curve the
 * tailor asked for — is what takes most of the half centimetre out. See
 * `jacketSeams.ts#frontSideAbovePocket`.
 */

import { flatten, lineRun } from '../../geom/path';
import { edgeLength } from '../../geom/arclen';
import type { Path, Point } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing } from '../allowances';
import { along, dist, onLineAtY } from '../bookGeometry';
import type { SeamTuning } from '../figures';
import { copy, dartMouth, flipOutline, flipRing } from '../pieces';
import { draftMullerJacketAnnotations } from './jacketAnnotations';
import {
  DART_AT_POCKET,
  DART_AT_WAIST,
  POCKET_MOUTH_BEYOND_PITCH,
  MULLER_JACKET_EXAMPLE_MEASURES,
  draftMullerJacket,
  type MullerJacketDerived,
  type MullerJacketMeasures,
  type MullerJacketPoints,
} from './basicJacket';
import {
  asPath,
  backHem,
  backNeck,
  backScye,
  backShoulderSeam,
  backSideSeam,
  centreBackSeam,
  centreFront,
  frontHem,
  frontNeck,
  frontScye,
  frontShoulderSeam,
  frontSideAbovePocket,
  frontSideBelowPocket,
  sidePanelBackSeam,
  sidePanelFrontSeam,
  sidePanelHem,
  sidePanelScye,
} from './jacketSeams';

/** Every edge, all three pieces. Müller drafts net, so nothing carries a turning. */
const NET = 0;

export interface DraftedMullerJacketPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: MullerJacketPoints;
  readonly d: MullerJacketDerived;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  /** The shaped edges, for the table, the joins and the tests. */
  readonly edges: Readonly<Record<string, Path>>;
  /** The dart's four corners and the pocket mouth's outer end. */
  readonly pocket: PocketAndDart;
}

/**
 * The dart's mouth at the waist and at the pocket entry, and where the pocket
 * opening runs out.
 *
 * Not in the point table because none of the six is placed by an instruction of
 * its own: the mouths are the stated intakes spread across the dart, the entry's
 * outer end is traced off fig. 12 (`basicJacket.ts#POCKET_MOUTH_BEYOND_PITCH`),
 * and the opening's outer end is *"Measure the pocket entry and lengthen the upper
 * line to the right"* — a length transferred, which is a fact about two edges
 * rather than about a point.
 *
 * **The pocket is a cut edge here, not an annotation.** The dart is 1.5 cm wide
 * where it reaches the pocket entry and does not close there, so the piece's own
 * boundary has to run round it: out along the opening, up the back dart leg to
 * the tip, down the front leg, and back along the entry. Fig. 12 draws all of it
 * in the outline weight.
 *
 * ---------------------------------------------------------------------------
 * THE 0.7 IS A TAPER, NOT A PARALLEL RAISE
 * ---------------------------------------------------------------------------
 * *"Measure 0.7 cm from the pocket entry upwards along the front pitch line for
 * the pocket intake. Draw the pocket opening from this point to the right dart
 * leg."* Two sentences and both are places: the 0.7 is a point **on the front
 * pitch line**, and the opening is the straight line from it to the dart. So the
 * mouth is a **wedge** — 0.7 wide where the pitch line crosses it, nothing at
 * all where it reaches the dart, and 0.9 at its outer end where the line has run
 * on past the pitch. **Both dart legs stand on the entry**, 1.5 cm apart along
 * it, and the pocket's own opening takes the dart up from there.
 *
 * Raise the whole opening 0.7 instead and the back dart leg stops that far short
 * of the entry, leaving a tongue of cloth 1.5 by 0.7 under the dart with nothing
 * on the other side of it. **The tailor caught it on the drawn piece** — *"the
 * inner side of the part that hangs off should be touching the pocket line"* — and
 * both figures on pp. 101–102 draw it his way: their back leg
 * lands 0.04 cm off the entry where fig. 12's ink reads 0.7 above it. See
 * `docs/mistakes.md` §39.
 *
 * The wedge closes to a point at the dart, and that point is a **pinch** in the
 * ring: the opening's inner end sits on the entry line, so the entry is walked
 * through it as a vertex rather than past it (`draftMullerJacketPieces`). Walked
 * past it, `test/draft/outlines.test.ts` reads the touch as the front crossing
 * itself, which is what it is there to catch.
 *
 * **Two of the book's own checks miss, and neither is fitted back.** The taper puts
 * the mouth's outer corner 0.2 cm above where a parallel raise would, and that corner
 * is the top end of the front's side seam above the pocket: step 12's half waist comes
 * to 50.43 against the printed 50.5, and the front's back edge is 0.18 cm **shorter**
 * than the side panel's front edge it is sewn to. `FRONT_HEM_DROP` at the book's own
 * dimensioned 0.7 does not give all of the pocket's intake back — it would take about
 * 0.88 to close the pair — and `FRONT_WAIST_SUPPRESSION` would have to come DOWN to
 * 0.835 to restore the half waist, away from the 0.97 to 1.17 fig. 12 draws. **The
 * tailor's answer is that neither moves**, so both figures stay where the book draws
 * them and the two residuals are recorded rather than open.
 *
 * The mouth's 1.5 is spread **along the entry line** rather than square to the
 * dart's own axis. The two readings differ by a millimetre here — the dart runs
 * within 4° of square to the entry.
 */
export interface PocketAndDart {
  readonly waistBack: Point;
  readonly waistFront: Point;
  readonly pocketBack: Point;
  readonly pocketFront: Point;
  /** Where the entry line stops — `POCKET_MOUTH_BEYOND_PITCH` past the 6.5 point. */
  readonly entryOuter: Point;
  readonly openOuter: Point;
}

export function pocketAndDart(p: MullerJacketPoints): PocketAndDart {
  const axis = { from: p.dartPocket, to: p.dartTip };
  // `toward: chestCB` names the back of the draft, so `near` is always the leg
  // nearer the centre back — the book's "right dart leg".
  const [waistBack, waistFront] = dartMouth(axis, p.dartWaist, DART_AT_WAIST, p.chestCB);

  // The mouth at the pocket, spread along the entry line: half either side of where
  // the dart's centre crosses it. BOTH feet are on the entry — see the header.
  const half = DART_AT_POCKET / 2;
  const pocketFront = along(p.dartPocket, p.pocketPitch, -half);
  const pocketBack = along(p.dartPocket, p.pocketPitch, half);

  // The entry does not stop at the front pitch line: the 6.5 point places it, and the
  // line runs on past it by POCKET_MOUTH_BEYOND_PITCH, which is fig. 12's own corner.
  const entryOuter = along(pocketFront, p.pocketPitch, dist(pocketFront, p.pocketPitch) + POCKET_MOUTH_BEYOND_PITCH);

  // "Measure the pocket entry and lengthen the upper line to the right" — the entry
  // is measured and the opening is made THAT LONG. Which is what a mouth needs: its
  // two edges are sewn to the same welt, so they have to match. Read any other way
  // they do not, and the tailor saw it on the drawn piece — "the place where the
  // forepart's pocket is cut open seems shorter at the bottom than at the top".
  const entryLength = dist(pocketFront, entryOuter);
  return {
    waistBack,
    waistFront,
    pocketBack,
    pocketFront,
    entryOuter,
    openOuter: along(pocketBack, p.pocketOpenPitch, entryLength),
  };
}

export function draftMullerJacketPieces(
  m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES,
  tuning?: SeamTuning,
): DraftedMullerJacketPieces {
  const { points: p, d } = draftMullerJacket(m);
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

    'front neck': frontNeck(p, tuning),
    'front shoulder': asPath(frontShoulderSeam(p), p.frontNeck),
    'front scye': asPath(frontScye(p, tuning), p.frontShoulder),
    'front side seam, chest to pocket': frontSideAbovePocket(p, pocket.openOuter, tuning),
    'front side seam, pocket to hem': frontSideBelowPocket(p, pocket.entryOuter),
    'front hem': asPath(frontHem(p), p.frontSideHem),
    'centre front': asPath(centreFront(p), p.cfHem),
    'pocket opening': { start: copy(pocket.openOuter), segments: lineRun([pocket.openOuter, pocket.pocketBack]) },
    // Walked through `pocketBack` — the opening's own inner end sits ON this line, so
    // naming it a vertex here is what makes the mouth's tip a PINCH rather than a
    // crossing. See `pocketAndDart`.
    'pocket entry': {
      start: copy(pocket.pocketFront),
      segments: lineRun([pocket.pocketFront, pocket.pocketBack, pocket.entryOuter]),
    },
  };

  const back = backOutline(p, edges);
  const side = sideOutline(p, edges);
  const front = frontOutline(p, edges, pocket);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(side)), { label: 'side panel' }),
      makePiece(flipOutline(cutLine(front)), { label: 'front' }),
    ],
    rings: { back: flipRing(back), 'side panel': flipRing(side), front: flipRing(front) },
    annotations: draftMullerJacketAnnotations(p),
    points: p,
    d,
    edges,
    pocket,
  };
}

/** The back, walked: neck, shoulder, armhole, side seam, hem, centre back. */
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

/** The side panel, walked: armhole, back edge, hem, front edge. Four edges and no dart. */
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
 * The front, walked: shoulder, armhole, side seam down to the pocket, **round
 * the pocket and the dart**, on down the side seam, the hem, the centre front,
 * and the neckline home.
 *
 * The dart needs no bridge and no lens: its mouth *is* the pocket, so the ring
 * simply walks up one leg and down the other between the two mouth lines.
 */
function frontOutline(p: MullerJacketPoints, edges: Record<string, Path>, pocket: PocketAndDart): AllowedRing {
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
      { segments: edges['centre front']!.segments, by: NET },
      { segments: edges['front neck']!.segments, by: NET },
    ],
  };
}

// -- what the finished garment measures ------------------------------------------

/**
 * The chest, waist and hip the garment finishes at, and how much of that is ease
 * — **the book's own final check**, step 12, worked off the drafted points.
 *
 * *"Check the ease included at the chest line, the waistline and the hip line and
 * compare these measurements with the calculations in the measurement chart."*
 * The book's answers are 58.1 (0.3 more than the chart's 57.8), 50.5 (5.5 ease)
 * and 55.8 (4.8 ease). The chest and the hip come out exactly; the waist comes to
 * **50.43**, seven hundredths under: the pocket mouth is a taper, which puts the
 * mouth's outer corner 0.2 cm above where a parallel raise would, and the corner
 * is the lower end of the seam this measures (`pocketAndDart`, and
 * `docs/mistakes.md` §39). The waist reads the front's side seam on its **drawn**
 * shape rather than on its guideline, which is why `FRONT_WAIST_SUPPRESSION` is a
 * figure the check can move — and why it stays where it is: taking it down to
 * 0.835 would restore the 50.5 and walk away from the 0.97 to 1.17 fig. 12 draws.
 *
 * Three things come off each span and each is arithmetic rather than a
 * measurement: **the 8 cm gap** and **the 2 cm separation**, both paper and both
 * measured at the height in question rather than assumed; **the dart**, 2 cm at
 * the waist; and **nothing at all for turnings**, the draft being net.
 */
export interface MullerJacketEase {
  readonly chestFinished: number;
  readonly chestEase: number;
  readonly waistFinished: number;
  readonly waistEase: number;
  readonly hipFinished: number;
  readonly hipEase: number;
}

export function mullerJacketEase(
  m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES,
  tuning?: SeamTuning,
): MullerJacketEase {
  const { points: p, edges } = draftMullerJacketPieces(m, tuning);

  const chestHalf =
    p.chestCF.x - p.cbChest.x - (p.sidePanelBackChest.x - p.backChestOut.x) - (p.frontSideChest.x - p.sidePanelFrontChest.x);

  const y = p.waistCB.y;
  // The front's own side seam is measured on the DRAWN edge, not on its guideline.
  // The seam is straight, but it runs to the pocket opening's outer corner and the
  // guideline runs to the pocket entry, and those are half a centimetre apart — the
  // whole difference between this draft's half waist and the book's 50.5.
  const frontEdgeAtWaist = xAtY(edges['front side seam, chest to pocket']!, y);
  const sideEdgeAtWaist = onLineAtY(p.sidePanelFrontChest, p.sidePanelFrontPocket, y).x;
  const waistHalf =
    p.waistCF.x - p.cbWaist.x -
    (p.sidePanelBackWaist.x - p.backSideWaist.x) -
    (frontEdgeAtWaist - sideEdgeAtWaist) -
    DART_AT_WAIST;

  // The centre front is squared down from the waist, so at the hip it is where the
  // waist put it. Below the pocket entry the front's side seam is the 2-cm parallel.
  const hipHalf =
    p.waistCF.x - p.cbHipGuide.x - (p.sidePanelBackHip.x - p.backHipSide.x) - (p.frontSideHip.x - p.sidePanelFrontHip.x);

  return {
    chestFinished: chestHalf * 2,
    chestEase: chestHalf * 2 - m.chest,
    waistFinished: waistHalf * 2,
    waistEase: waistHalf * 2 - m.waist,
    hipFinished: hipHalf * 2,
    hipEase: hipHalf * 2 - m.hip,
  };
}

/**
 * The two figures the **sleeve** chapter measures on this coat — p. 91's
 * *"Armhole Measurements"*, which is the whole of what the two-piece sleeve takes
 * from the body:
 *
 *   *"Measure the front armhole height from the shoulder point to the
 *   intersection of the chest line and the front pitch line. Measure the back
 *   armhole height vertical from the shoulder point to the chest line. Add both
 *   measurements together for the calculation. Measure the armhole circumference
 *   with the edge of the tape measure along the front pattern, side pattern and
 *   back pattern armhole."*
 *
 * Both land on the book's own printed figures: **43.9 against a printed Ah of
 * 43.8**, and **54.7 against a printed Ac of 55.0**. Note the asymmetry the
 * sentence itself carries — the front height is measured *along the slant* from
 * the shoulder point to the front pitch line's foot, and the back's is measured
 * **vertical**, not along the seam.
 */
export interface MullerJacketArmhole {
  readonly frontHeight: number;
  readonly backHeight: number;
  /** Ah — the two added, as the chart does. */
  readonly height: number;
  /** Ac — the three armhole edges walked. */
  readonly circumference: number;
}

export function mullerJacketArmhole(m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES): MullerJacketArmhole {
  const { points: p, edges } = draftMullerJacketPieces(m);
  const frontHeight = dist(p.frontShoulder, p.frontPitchChest);
  const backHeight = Math.abs(p.backShoulder.y - p.chestCB.y);
  return {
    frontHeight,
    backHeight,
    height: frontHeight + backHeight,
    circumference:
      edgeLength(edges['back scye']!) + edgeLength(edges['side panel scye']!) + edgeLength(edges['front scye']!),
  };
}

/**
 * Where a shaped edge crosses a level line — the one thing the ease check needs
 * that a point cannot give it, because the front's side seam is a curve and its
 * distance from its own guideline at the waist *is* the figure being counted.
 *
 * Flattened rather than solved: the tolerance is a hundredth of a millimetre and
 * the answer is compared against a book figure printed to a millimetre.
 */
function xAtY(edge: Path, y: number): number {
  const pts = flatten(edge);
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) {
      return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
    }
  }
  throw new Error('xAtY: the edge never reaches that height');
}
