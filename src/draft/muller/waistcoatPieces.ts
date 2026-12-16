/**
 * The Müller waistcoat's two pattern pieces — the **back** and the **front**.
 *
 * ---------------------------------------------------------------------------
 * NET, LIKE EVERY MÜLLER DRAFT, AND HERE IT MATTERS MORE THAN USUAL
 * ---------------------------------------------------------------------------
 * *"The ease included varies depending on the construction and the allowances"*:
 * this book draws no seam allowance into the pattern, so every stretch below
 * carries `by: NET` — a zero recorded as a zero rather than an omission, which is
 * the same discipline `blockPieces.ts` keeps for the trousers.
 *
 * It matters more here because the chapter ends by asking you to check the ease:
 * *"Measure and verify the amount of ease included at the chest and at the waist
 * and compare these measurements with the calculation in the measurement
 * chart."* On a net draft that check is pure arithmetic on the drafted lines,
 * with nothing to add back — which is why `mullerWaistcoatEase` below comes out
 * at exactly the chart's 4.5 and the figure's printed 3.5 rather than near them.
 *
 * ---------------------------------------------------------------------------
 * AND THE PIECES HERE ARE THE FINISHED ONES, NOT THE BLOCK
 * ---------------------------------------------------------------------------
 * Step 9 — cut to the dart end points, overlap the armholes, let the darts open —
 * is applied, so `pieces` and `edges` are fig. 9's and not fig. 8's.
 * `waistcoatShaping.ts` is the whole of it and says why the swing has to be rigid.
 * The block is still fully in view: the *points* are step 8's, the ease check runs
 * off them, and `shaping` reports both armholes before and after.
 *
 * ---------------------------------------------------------------------------
 * THE 4 CM SEPARATION COMES OUT OF EVERY GIRTH, AND ONLY OUT OF GIRTHS
 * ---------------------------------------------------------------------------
 * The front is laid out 4 cm further from the centre back than it is cut (see
 * `basicWaistcoat.ts`'s header). So a span measured across both pieces on the
 * paper is 4 cm longer than the garment, and `mullerWaistcoatEase` subtracts it
 * once, explicitly, with the subtraction visible in the draft table. Nothing else
 * in this file touches it: the pieces are drafted where the book draws them and
 * the side-seam join is what brings them together.
 */

import { lineRun, reverseRun } from '../../geom/path';
import { apply, applyToPath } from '../../geom/mat';
import type { Path, Point } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing } from '../allowances';
import { copy, dartMouth, flipOutline, flipRing } from '../pieces';
import { draftMullerWaistcoatAnnotations } from './waistcoatAnnotations';
import {
  BACK_DART_INTAKE,
  FRONT_DART_INTAKE,
  MULLER_WAISTCOAT_EXAMPLE_MEASURES,
  draftMullerWaistcoat,
  type MullerWaistcoatDerived,
  type MullerWaistcoatMeasures,
  type MullerWaistcoatPoints,
} from './basicWaistcoat';
import {
  armholeSlash,
  arrivalAfter,
  shapingReport,
  type ShapingReport,
  type Slash,
} from './waistcoatShaping';
import {
  asPath,
  backHem,
  backNeck,
  backScye,
  backShoulder,
  backSideSeam,
  centreBackSeam,
  centreFrontLine,
  frontEdge,
  frontHem,
  frontScye,
  frontShoulder,
  frontSideSeam,
} from './waistcoatSeams';

/** Every edge, both pieces. Müller drafts net, so nothing carries a turning. */
const NET = 0;

export interface DraftedMullerWaistcoatPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: MullerWaistcoatPoints;
  readonly d: MullerWaistcoatDerived;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  /** The shaped edges **after step 9**, for the table, the joins and the tests. */
  readonly edges: Readonly<Record<string, Path>>;
  /** What step 9 did to each piece, and the cut it did it about. */
  readonly shaping: {
    readonly front: Slash;
    readonly back: Slash;
    readonly frontReport: ShapingReport;
    readonly backReport: ShapingReport;
  };
}

export function draftMullerWaistcoatPieces(
  m: MullerWaistcoatMeasures = MULLER_WAISTCOAT_EXAMPLE_MEASURES,
): DraftedMullerWaistcoatPieces {
  const { points: p, d } = draftMullerWaistcoat(m);

  // ---- the block, through step 8 -------------------------------------------
  const blockBackScye = backScye(p);
  const blockFrontScye = frontScye(p);
  const backSide = asPath(backSideSeam(p), p.backUnderarm);
  const frontSide = asPath(frontSideSeam(p), p.frontUnderarm);

  // ---- step 9: cut to the dart end points and overlap the armholes ----------
  const back9 = armholeSlash(p.backDartTip, blockBackScye);
  const front9 = armholeSlash(p.frontDartTip, blockFrontScye);
  const swing = (s: Slash, path: Path): Path => applyToPath(s.swing, path);

  const finishedBackScye = backScye(p, {
    at: apply(back9.swing, p.backUnderarm),
    arriving: arrivalAfter(blockBackScye, back9),
  });
  const finishedFrontScye = frontScye(p, {
    at: apply(front9.swing, p.frontUnderarm),
    arriving: arrivalAfter(blockFrontScye, front9),
  });

  const backHem2 = backHemHalves(p);
  const frontHem2 = frontHemWithDart(p);

  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p), p.nape),
    'back shoulder': asPath(backShoulder(p), p.backNeckPoint),
    'back scye': finishedBackScye,
    'back side seam': swing(back9, backSide),
    // The hems come in two pieces now, because step 9 swings the side-seam half of
    // each about the dart's end point and leaves the other where it was. Named as
    // two so that nothing downstream can read a whole hem that no longer exists.
    'back hem, dart to side seam': swing(back9, backHem2.toDart),
    'back hem, dart to centre back': backHem2.toCentreBack,
    'centre back seam': asPath(centreBackSeam(p), p.cbHem),
    'front shoulder': asPath(frontShoulder(p), p.frontNeckRaised),
    'front scye': finishedFrontScye,
    'front side seam': swing(front9, frontSide),
    'front hem, dart to side seam': swing(front9, frontHem2.toDart),
    'front hem, dart to point': frontHem2.fromDart,
    'front edge': asPath(frontEdge(p), p.frontNeckRaised),
    // Drawn, and not an edge of anything — the buttons sit on it and the stand is
    // offset from it. Kept in `edges` because the draft table and the annotations
    // both want it, and because the chest and waist girths are measured to it.
    'centre front line': asPath(centreFrontLine(p), p.cfNeck),
  };

  const back = backOutline(p, edges, back9);
  const front = frontOutline(p, edges, front9);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(front)), { label: 'front' }),
    ],
    rings: { back: flipRing(back), front: flipRing(front) },
    annotations: draftMullerWaistcoatAnnotations(p),
    points: p,
    d,
    edges,
    shaping: {
      front: front9,
      back: back9,
      frontReport: shapingReport(front9, blockFrontScye, finishedFrontScye, frontDartLegs(p).nearHem),
      backReport: shapingReport(back9, blockBackScye, finishedBackScye, p.backDartHem),
    },
  };
}

// -- the back ------------------------------------------------------------------

/**
 * The back, walked: neck out to the shoulder seam, down the armhole and the side
 * seam, along the hem **with the dart cut into it**, and the centre back seam
 * home.
 *
 * **The dart needs no bridge**, unlike the First Course waistcoat's fish. That
 * one floats clear of the hem and has to be reached across; this one's lower
 * point sits *on* the hemline — *"Finish the back hemline … at right angles to
 * the centre back and the waist dart"* only makes sense if the hem meets the
 * dart — so the ring walks up one leg and down the other where it gets there,
 * and the drawn legs merge into one stroke below 53 cm exactly as a lens closing
 * on the edge should.
 */
function backOutline(p: MullerWaistcoatPoints, edges: Record<string, Path>, slash: Slash): AllowedRing {
  const [nearLeg, farLeg] = backDartHalves(p);
  return {
    start: copy(p.nape),
    stretches: [
      { segments: edges['back neck']!.segments, by: NET },
      { segments: edges['back shoulder']!.segments, by: NET },
      { segments: edges['back scye']!.segments, by: NET },
      // --- everything from here to the dart's end point is on the swung arc ---
      { segments: edges['back side seam']!.segments, by: NET },
      { segments: edges['back hem, dart to side seam']!.segments, by: NET },
      { segments: applyToPath(slash.swing, nearLeg).segments, by: NET },
      // --- and back on the arc that stayed put ---
      { segments: farLeg.segments, by: NET },
      { segments: edges['back hem, dart to centre back']!.segments, by: NET },
      { segments: edges['centre back seam']!.segments, by: NET },
    ],
  };
}

/** The back hem in the two pieces step 9 needs it in: side seam → dart, and dart → centre back. */
function backHemHalves(p: MullerWaistcoatPoints): { toDart: Path; toCentreBack: Path } {
  const [toDart, toCentreBack] = backHem(p).stretches;
  return {
    toDart: { start: copy(p.backSideHem), segments: toDart!.segments },
    toCentreBack: { start: copy(p.backDartHem), segments: toCentreBack!.segments },
  };
}

/**
 * The back dart as a lens the hem can walk: up the leg nearer the side seam, to
 * the tip, and back down to the same point on the hem.
 *
 * *"Draw the back waist dart with 1.5 cm intake. Mark the dart end point 5 cm
 * below the chest line."* One intake and one tip, so the widest is at the waist
 * and it closes at both ends — which is what fig. 7 draws, and what makes this a
 * fish rather than the front's slit.
 */
export function backDartHalves(p: MullerWaistcoatPoints): [nearLeg: Path, farLeg: Path] {
  const [near, far] = dartMouth(
    { from: p.backDartHem, to: p.backDartTip },
    p.backDartWaist,
    BACK_DART_INTAKE,
    p.backSideHem,
  );
  return [
    { start: copy(p.backDartHem), segments: lineRun([p.backDartHem, near, p.backDartTip]) },
    { start: copy(p.backDartTip), segments: lineRun([p.backDartTip, far, p.backDartHem]) },
  ];
}

// -- the front ------------------------------------------------------------------

/**
 * The front, walked: shoulder seam, armhole, side seam, the hem **with the dart
 * slit cut into it**, and the front edge all the way back up to the neck point.
 *
 * **Four edges, not five.** The front has no neckline of its own below the
 * shoulder: the opening runs from the raised neck point straight to the button
 * stand, and the fig. 7 neckline and the upper centre front are construction the
 * opening cuts across. See `waistcoatSeams.ts#frontEdge`.
 */
function frontOutline(p: MullerWaistcoatPoints, edges: Record<string, Path>, slash: Slash): AllowedRing {
  const { nearLeg, farLeg } = frontHemWithDart(p);
  return {
    start: copy(p.frontNeckRaised),
    stretches: [
      { segments: edges['front shoulder']!.segments, by: NET },
      { segments: edges['front scye']!.segments, by: NET },
      // --- everything from here to the dart's end point is on the swung arc ---
      { segments: edges['front side seam']!.segments, by: NET },
      { segments: edges['front hem, dart to side seam']!.segments, by: NET },
      { segments: applyToPath(slash.swing, nearLeg).segments, by: NET },
      // --- and back on the arc that stayed put ---
      { segments: farLeg.segments, by: NET },
      { segments: edges['front hem, dart to point']!.segments, by: NET },
      { segments: reverseRun(edges['front edge']!).segments, by: NET },
    ],
  };
}

/**
 * The front dart, as three pieces of hem: up to the near leg, round the dart, and
 * on to the point.
 *
 * **It is a slit, not a fish**, and that is the one place the two darts in this
 * draft differ: *"1.5 cm dart intake at the waist **and at the hem**"*. Widest at
 * the waist and still 1.5 at the bottom means the legs run parallel below the
 * waistline — fig. 7 measures them 1.51 apart at every station from 48 to 63 cm
 * down — so the dart cuts a wedge out of the hem instead of closing on it.
 *
 * The legs are plumb below the waist (*"Square up and down from the waistline
 * from the dart centre line"*) and the hem is sloped, so they reach it at
 * different heights; both crossings are computed rather than assumed level.
 */
export function frontDartLegs(p: MullerWaistcoatPoints): {
  nearHem: Point;
  farHem: Point;
  nearWaist: Point;
  farWaist: Point;
} {
  const half = FRONT_DART_INTAKE / 2;
  const nearX = p.frontDartWaist.x - half;
  const farX = p.frontDartWaist.x + half;
  const onHem = (x: number): Point => onSegmentAtX(p.frontSideHem, p.frontPoint, x);
  return {
    nearHem: onHem(nearX),
    farHem: onHem(farX),
    nearWaist: { x: nearX, y: p.frontDartWaist.y },
    farWaist: { x: farX, y: p.frontDartWaist.y },
  };
}

function frontHemWithDart(
  p: MullerWaistcoatPoints,
): { toDart: Path; nearLeg: Path; farLeg: Path; fromDart: Path } {
  // The split below cuts the hem at two abscissae, which is only right while the hem
  // is one straight run. `frontHem` says why it is; this makes the dependence loud
  // rather than leaving it to be discovered when someone gives the hem a curve.
  const hem = frontHem(p).segments;
  if (hem.length !== 1 || hem[0]!.kind !== 'line') {
    throw new Error('frontHemWithDart: the front hem is no longer one straight run, so it cannot be split by abscissa');
  }

  const { nearHem, farHem, nearWaist, farWaist } = frontDartLegs(p);
  return {
    toDart: { start: copy(p.frontSideHem), segments: lineRun([p.frontSideHem, nearHem]) },
    nearLeg: { start: copy(nearHem), segments: lineRun([nearHem, nearWaist, p.frontDartTip]) },
    farLeg: { start: copy(p.frontDartTip), segments: lineRun([p.frontDartTip, farWaist, farHem]) },
    fromDart: { start: copy(farHem), segments: lineRun([farHem, p.frontPoint]) },
  };
}

/** Where the straight line `a`→`b` is at abscissa `x`. The front hem is one straight run, so this is all it takes. */
function onSegmentAtX(a: Point, b: Point, x: number): Point {
  const run = b.x - a.x;
  if (Math.abs(run) < 1e-9) throw new Error('onSegmentAtX: the hem is vertical, so it never reaches that abscissa');
  const t = (x - a.x) / run;
  return { x, y: a.y + (b.y - a.y) * t };
}

// -- what the finished garment measures ------------------------------------------

/**
 * The chest and waist the garment finishes at, and how much of that is ease —
 * **the book's own final check**, worked off the drafted points.
 *
 * **It is the BLOCK's ease**, which is the right thing for it to be: the book asks
 * for this verification at step 7, before step 9 cuts anything. Step 9 is a dart
 * rotation and moves fullness about rather than adding or removing it, but it does
 * take half a centimetre out of each armhole, so the finished pattern is a little
 * closer to the body across the chest than these numbers say. `waistcoatShaping.ts`
 * and the draft table report what it did.
 *
 * *"Measure and verify the amount of ease included at the chest and at the waist
 * and compare these measurements with the calculation in the measurement
 * chart."* The chart says the chest carries 4.5 (`Total width 54.5 minus 50.0 =
 * ease at 1/2 chest`) and fig. 7 prints `4.5 cm ease` and `3.5 cm ease` on the
 * two lines. Both come out exactly — and **the two behave differently away from
 * size 50, which is worth stating rather than glossing**:
 *
 *     chest finished = chest + 2·(Bw + Sw + Cw − ½ chest)     waist finished = waist + 7
 *
 * The **waist ease is a genuine constant**, 3.5 per half at every figure, because
 * the tape is ½ Wg + 6.5 and 3 of that is dart. The **chest ease is not**: Bw, Sw
 * and Cw are each a fraction of the chest, so the chart's own total-width row
 * comes to 0.075·Cg − 3 — 4.5 at the 100 cm chest the book works, 5.1 at 108.
 * That is the chart's arithmetic and not a slip here; a test asserting "4.5 at
 * every size" is wrong.
 *
 * Three things come off each span and each is a line of arithmetic rather than a
 * measurement: **the 4 cm separation**, which is paper and not garment; **the
 * darts**, 1.5 each at the waist; and **nothing at all for turnings**, because
 * the draft is net. The chest is measured on the chest line from the centre back
 * seam to the centre front; the waist on the waistline from the centre back seam
 * to the centre front.
 */
export interface MullerWaistcoatEase {
  readonly chestFinished: number;
  readonly chestEase: number;
  readonly waistFinished: number;
  readonly waistEase: number;
}

export function mullerWaistcoatEase(
  m: MullerWaistcoatMeasures = MULLER_WAISTCOAT_EXAMPLE_MEASURES,
): MullerWaistcoatEase {
  const { points: p } = draftMullerWaistcoat(m);

  // The gap between the two side seams, at the height being measured. It is the
  // book's 4 cm on the chest line by construction; at the waist the two seams are
  // suppressed by different amounts and the gap opens to the *intake*, so it has to
  // be measured rather than assumed — which is the one place taking SEPARATION on
  // faith would have quietly cost half a centimetre of waist.
  const gapAt = (front: Point, back: Point): number => front.x - back.x;

  const chestHalf = p.chestCF.x - p.cbChest.x - gapAt(p.frontSideChest, p.backSideChest);
  const waistHalf =
    p.waistCF.x - p.cbWaist.x - gapAt(p.frontSideWaist, p.backSideWaist) - FRONT_DART_INTAKE - BACK_DART_INTAKE;

  return {
    chestFinished: chestHalf * 2,
    chestEase: chestHalf * 2 - m.chest,
    waistFinished: waistHalf * 2,
    waistEase: waistHalf * 2 - m.waist,
  };
}

