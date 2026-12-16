/**
 * The First Course waistcoat's two pattern pieces — the **back** and the **forepart**.
 *
 * ---------------------------------------------------------------------------
 * WHAT IS DIFFERENT FROM MTOC'S WAISTCOAT, PIECE BY PIECE
 * ---------------------------------------------------------------------------
 * The two garments assemble the same way — centre back seam, shoulder seam, side seam,
 * a scye that crosses two of the three — so none of that had to be worked out twice.
 * Four things did:
 *
 * - **The two side seams start at different points.** MTOC brings both to 24; here the
 *   back's begins at P and the forepart's at 11, ¾in above it, and the two are sewn to
 *   each other. The ¾in comes back at the hem, where the back's seam runs ¾in past 13
 *   to M — so the seams are the same length and the balance marks, 2in below each top,
 *   are what say so.
 * - **The forepart's dart is the same animal, but this book places it.** MTOC's text
 *   places its fish nowhere at all — Section A says only *"position indicated on the
 *   main draft"* — so its width, axis and both tips came off the engraving or from the
 *   tailor. Here all four are stated: 32 is 4¼in along the bottom line from 26, the axis
 *   points at 16, the width is one third of the waist surplus (½in, which is the figure
 *   the tailor had to supply over there), and the top is at the lower welt seam.
 * - **The back's dart is not cut at all.** *"Some waistcoats at the present time have a
 *   dart taken out at the back"* — offered as a fashion, drawn dashed, and (unlike
 *   MTOC's) not compensated for in the waist tape. Taking it would make the finished
 *   waist ½in tighter than the draft's own arithmetic. See `BACK_DART_TAKEN` and the
 *   source README's question for the tailor.
 * - **There is no seat flare.** 2X and 3X are the same ½in, so the centre back runs
 *   plumb from the waist down.
 */

import { flatten, lineRun, reverseRun } from '../../geom/path';
import { polylineCrossesX } from '../../geom/intersect';
import type { Path } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { draftFcWaistcoatAnnotations } from './waistcoatAnnotations';
import { onLineAtY } from '../bookGeometry';
import { cutLine, type AllowedRing } from '../allowances';
import { WAISTCOAT_SEAM_ALLOWANCE } from '../waistcoatMeasures';
import { copy, dartMouth, flipOutline, flipRing } from '../pieces';
import {
  FC_WAISTCOAT_EXAMPLE_MEASURES,
  FRONT_DART_TOP_ABOVE_32,
  draftFcWaistcoat,
  fcFrontDart,
  type FcWaistcoatDerived,
  type FcWaistcoatMeasures,
  type FcWaistcoatPoints,
} from './singleBreastedWaistcoat';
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

/**
 * Every edge carries ¼in — the repo's figure, and the tailor's.
 *
 * **This book never states a seam allowance for a draft**, as `docs/sources/first-course/README.md`
 * records, with one exception and it is on this very page: *"The dash line running above
 * 0-6 shows the ¼in. which must be allowed when cutting."* That is the same statement
 * MTOC makes about its own back neck, in a different book, about a different edge of the
 * same garment — and both mean the **back neck is drafted net and the turning is added
 * outside it**, which is why the neck stretch below carries zero.
 */
const A = WAISTCOAT_SEAM_ALLOWANCE;

/**
 * ...and the **back neck** and the **centre back seam** carry none.
 *
 * The neck because this book says so outright (above). The centre back because 0 is the
 * nape, on the body's own centre back, and the back neck width is stepped off from that
 * line — the argument the tailor made against MTOC's version of the same seam, which is
 * an argument about where a landmark is and not about a page in a book.
 *
 * The consequence for whoever cuts this: **the pattern is not a cut line all the way
 * round.** Everywhere but those two edges the drafted line is what you cut to; there it
 * is what you sew to.
 */
const NET = 0;

export interface DraftedFcWaistcoatPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: FcWaistcoatPoints;
  readonly d: FcWaistcoatDerived;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  /** The shaped edges, for the table, the joins and the tests. */
  readonly edges: Readonly<Record<string, Path>>;
}

export function draftFcWaistcoatPieces(
  m: FcWaistcoatMeasures = FC_WAISTCOAT_EXAMPLE_MEASURES,
): DraftedFcWaistcoatPieces {
  const { points: p, d } = draftFcWaistcoat(m);

  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p), p['0']),
    'back shoulder': asPath(backShoulder(p), p['6']),
    'back scye': backScye(p),
    'back side seam': asPath(backSideSeam(p), p['P']),
    'back hem': asPath(backHem(p), p['M']),
    'centre back seam': asPath(centreBackSeam(p), p['H']),
    'forepart shoulder': asPath(forepartShoulder(p), p['20']),
    'front scye': frontScye(p),
    'forepart side seam': asPath(forepartSideSeam(p), p['11']),
    'forepart hem': asPath(forepartHem(p), p['26']),
    'front edge': frontEdge(p),
    'centre line': centreLine(p),
  };

  const back = backOutline(p, edges);
  const forepart = forepartOutline(p, d, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: draftFcWaistcoatAnnotations(p),
    points: p,
    d,
    edges,
  };
}

// -- the back ------------------------------------------------------------------

/**
 * The back, walked: neck out to 6, shoulder to 10, scye down to P, side seam to M, the
 * hem back to H, and the centre back seam home.
 *
 * **No dart is cut out of it**, which is the one place this outline is shorter than
 * MTOC's — see the file header, and point C.
 */
function backOutline(p: FcWaistcoatPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['0']),
    stretches: [
      // Net: this book says the ¼in above 0-6 is added when cutting.
      { segments: edges['back neck']!.segments, by: NET },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      { segments: edges['back side seam']!.segments, by: A },
      { segments: edges['back hem']!.segments, by: A },
      // Net: 0 is the nape, and a landmark cannot have a turning inside it.
      { segments: edges['centre back seam']!.segments, by: NET },
    ],
  };
}

// -- the forepart ---------------------------------------------------------------

/**
 * The forepart, walked: shoulder from 20 to 22, scye down to 11, side seam to 26, the
 * hem out to 31 **with the dart cut into it**, and the front edge home to 20.
 */
function forepartOutline(
  p: FcWaistcoatPoints,
  d: FcWaistcoatDerived,
  edges: Record<string, Path>,
): AllowedRing {
  const [hemToDart, fish, dartToEnd] = forepartHemWithDart(p, d, edges['forepart hem']!);
  return {
    start: copy(p['20']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: hemToDart.segments, by: A },
      // The dart is cloth taken out of the middle of the piece, not an edge of it, so
      // it is NET — insetting it would draw a sewing line round a shape that already is
      // one. Same reasoning as every other dart here.
      { segments: fish.segments, by: NET },
      { segments: dartToEnd.segments, by: A },
      { segments: reverseRun(edges['front edge']!).segments, by: A },
    ],
  };
}

/**
 * The forepart's dart, as a lens the ring can walk: the hem as far as the dart's own
 * abscissa, the excursion, and the hem on to 31.
 *
 * **It is a fish, closed at both ends and floating clear of the bottom edge** — the same
 * animal as MTOC's, and with the same trap in it. 32 is drawn on the *bottom line* with
 * the hem already ¾in below it, and a mark runs from the lens down to the edge; taking
 * that mark for the dart puts the lower tip on the hem (`docs/mistakes.md` §13). So the
 * ring bridges up from the edge to 32, round the lens,
 * and back down the bridge — walked twice in opposite directions, so it encloses nothing.
 *
 * Three stated things and nothing measured:
 *
 * - **the lower point**, 4¼in along the bottom line from 26 (point 32);
 * - **the axis**, from 32 toward 16, which puts its widest at 33 on the waist line;
 * - **the width**, one third of the waist surplus — ½in on the book's own figures, which
 *   is the *"standard ½″ if nothing else specified"* the tailor had to give MTOC's,
 *   reached here by arithmetic instead of by asking.
 *
 * The top is the one figure that hangs off a style feature: *"the top of the dart is
 * seamed out to nothing at the welt seam"*, and the welt is the lower one, *"3¼in. up
 * from the edge"*. The plate closes the drawn lens 3.32in above 32.
 */
function forepartHemWithDart(
  p: FcWaistcoatPoints,
  d: FcWaistcoatDerived,
  hem: Path,
): [Path, Path, Path] {
  const dart = fcFrontDart(p, d);
  const tipDown = p['32'];
  const tipUp = onLineAtY(tipDown, p['16'], tipDown.y + FRONT_DART_TOP_ABOVE_32);
  const [near, far] = dartMouth({ from: tipDown, to: tipUp }, dart.belly, dart.width, p['27']);

  // Where the bridge meets the edge: straight down from 32, which is the mark the
  // engraving draws there.
  const pts = flatten(hem);
  const onEdge = polylineCrossesX(pts, tipDown.x);
  if (onEdge === null) {
    throw new Error('forepartHemWithDart: the bottom edge never reaches 32 — the dart is not over the edge it is cut into');
  }

  const before = pts.filter((q) => q.x < onEdge.x);
  const after = pts.filter((q) => q.x > onEdge.x);
  return [
    { start: copy(pts[0]!), segments: lineRun([...before, onEdge]) },
    // Up the bridge, round the lens, back down the bridge.
    { start: copy(onEdge), segments: lineRun([onEdge, tipDown, near, tipUp, far, tipDown, onEdge]) },
    { start: copy(onEdge), segments: lineRun([onEdge, ...after]) },
  ];
}

// -- what the finished garment measures ------------------------------------------

/**
 * The chest and waist the garment finishes at, and how much of that is ease.
 *
 * **One implementation, quoted by the draft table and the tests and nowhere else** —
 * the same discipline MTOC's `waistcoatEase` keeps, and for the same reason: the figures
 * depend on 17's position, the dart, the side-seam suppression and every allowance at
 * once, so almost any misreading moves one of them.
 *
 * Both come out as constants of the construction rather than as numbers that happen to
 * fall out at the book's own size, which is what makes them worth pinning:
 *
 *     chest finished = chest + 2½in        waist finished = waist + 1½in
 *
 * against MTOC's 2in and 1in on the same figure. This book cuts the fuller garment by
 * half an inch in both places — and it does it with two separate figures, ¼in more at 17
 * than MTOC allows at its 15, and a waist tape that is ¼in shorter than MTOC's from a
 * point ¾in nearer the centre back.
 *
 * The chest is measured **1 to 17**, centre back to centre front, on the chest line. The
 * waist is **2X to 27**, and everything taken out between them comes off: the side-seam
 * suppression, the front dart, and the two turnings at the side seam. Neither the back
 * dart at C (not cut) nor the centre back (net) takes anything.
 */
export interface FcWaistcoatEase {
  readonly chestFinished: number;
  readonly chestEase: number;
  readonly waistFinished: number;
  readonly waistEase: number;
}

export function fcWaistcoatEase(m: FcWaistcoatMeasures = FC_WAISTCOAT_EXAMPLE_MEASURES): FcWaistcoatEase {
  const { points: p, d } = draftFcWaistcoat(m);

  // Two turnings at the side seam — one on each piece — and none at the centre back.
  const chestHalf = p['17'].x - p['1'].x - NET - 2 * A;
  const atSideSeam = p['25'].x - p['12'].x;
  const atDart = fcFrontDart(p, d).width;
  const waistHalf = p['27'].x - p['2X'].x - atSideSeam - atDart - NET - 2 * A;

  return {
    chestFinished: chestHalf * 2,
    chestEase: chestHalf * 2 - m.chest,
    waistFinished: waistHalf * 2,
    waistEase: waistHalf * 2 - m.waist,
  };
}

