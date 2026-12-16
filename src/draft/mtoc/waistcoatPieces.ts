/**
 * The waistcoat's two pattern pieces — the **back** and the **forepart** — and the
 * joins that assemble them.
 *
 * ---------------------------------------------------------------------------
 * WHAT DIFFERS HERE FROM THE TROUSER DRAFTS
 * ---------------------------------------------------------------------------
 * Three things, and none of them fitted the shared machinery unchanged:
 *
 * - **The scye crosses two joins.** It runs from the shoulder point down and round
 *   to 24, passing out of the back and into the forepart, so it has to be continuous
 *   at the shoulder seam *and* at the side seam. Every trouser edge crosses at most
 *   one join.
 * - **The side seam is a partial join.** Tailor-confirmed: *"the back IS longer. the
 *   pieces are only joined until the balance mark above"* — the seam is sewn from 24
 *   down to the slit about 1½in up from the hem, and below that the two edges hang
 *   free.
 * - **The two darts are different animals.** The forepart's is a **fish** — a lens
 *   routed into the ring, closing at both ends, like CPG Diagram 1's. The back's is a
 *   **notch**, open at the hem: *"Shape the bottom edge of back from 26 to 4,
 *   breaking at the dart"*, and the engraving draws the hem stopping either side of
 *   it. `dartMouth` in `trouserPieces.ts` serves both, but the ring routing differs.
 *
 * The centre back seam is a **mirror** join, which is familiar — it is the fly and
 * seat seams' kind — and it is what fixes the back neck's tangent at 0. See
 * `waistcoatSeams.ts#backNeck`.
 */

import { flatten, lineRun, reverseRun } from '../../geom/path';
import { polylineCrossesX, rayMeetsPolyline } from '../../geom/intersect';
import type { Path, Point, Segment } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { draftWaistcoatAnnotations } from './waistcoatAnnotations';
import { at } from '../bookGeometry';
import { cutLine, type AllowedRing } from '../allowances';
import { WAISTCOAT_SEAM_ALLOWANCE, type WaistcoatMeasures, WAISTCOAT_EXAMPLE_MEASURES } from '../waistcoatMeasures';
import { copy, dartMouth, flipOutline, flipRing } from '../pieces';
import {
  FRONT_DART_WIDTH,
  draftWaistcoat,
  frontDart,
  type WaistcoatPoints,
} from './singleBreastedWaistcoat';
import {
  BACK_DART_ABOVE_WAIST,
  BACK_DART_AT_HEM,
  backHem,
  backNeck,
  backScye,
  backShoulder,
  backSideSeam,
  centreBackSeam,
  centreFrontLine,
  forepartHem,
  forepartSideSeam,
  frontEdge,
  frontScye,
} from './waistcoatSeams';

/**
 * Every edge carries ¼in.
 *
 * The trouser table (`allowances.ts#TROUSER_ALLOWANCES`) is a default-plus-exceptions
 * because the trade's rule of thumb is one: long seams always, the rise sometimes, the
 * hem net. **This section of MTOC states its rule outright and admits no exception it
 * does not name** (p. 77): *"In all the drafts shown throughout this section allowance
 * is made for ¼″ seams, except where otherwise stated."* Diagram 10 states otherwise
 * nowhere, so there is nothing to except — including the bottom edge, which on a
 * waistcoat is faced or lined rather than turned up, and is a seam like the rest.
 */
const A = WAISTCOAT_SEAM_ALLOWANCE;

/**
 * ...except the **centre back seam**, which is net: the drafted line is the line the
 * cloth is *sewn* on, and the turning is added outside it when cutting.
 *
 * The one exception to p. 77's blanket rule. Two things say it has to be:
 *
 * **The neck.** 0 is the nape, on the body's own centre back, and the back neck width is
 * stepped off from that line — *"5 from 0 is ⅙ working scale plus ½″"*. If the drafted
 * line were the cut line and the seam ran ¼in inside it, the finished back neck would
 * come out ½in narrow across the two backs. Every edge of this draft sits between two
 * pieces except this one, which sits on a **body landmark**, and a landmark cannot have a
 * turning inside it.
 *
 * **The ease.** Net, the garment finishes 2in over the chest and 1in over the waist. With
 * a turning it is 1½in and ½in — half an inch of waist ease on a garment worn over a
 * shirt. The tailor confirmed the first pair. `test/draft/waistcoat.test.ts` pins both
 * figures, which is the strongest check on this draft: they depend on 15's position, both
 * darts, the side-seam suppression and every allowance at once.
 *
 * The consequence for whoever cuts this: **the pattern is not a cut line all the way
 * round.** Everywhere but the centre back the drafted edge is what you cut to; at the
 * centre back it is what you sew to, and a turning goes outside it. That is the same
 * division the tailor draws for inlays — *"only added when cutting the pattern out of the
 * cloth"* — and `AllowedRing` records it honestly by carrying zero there rather than
 * pretending the two lines coincide.
 */
const CENTRE_BACK_NET = 0;

/** *"about 1½″ up from the bottom edge"* (p. 81) — where the side seam's slit begins. */
export const SIDE_SEAM_SLIT = 1.5;

/** *"If a dart is adopted, ¾″ is taken out at the suppression points marked on the waist line."* */
const BACK_DART_TAKEN = 0.75;

export interface DraftedWaistcoatPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: WaistcoatPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  /** The shaped edges, for the table and the tests. Not `SeamRun`s throughout: the scye and the front edge are fitted paths. */
  readonly edges: Readonly<Record<string, Path>>;
}

export function draftWaistcoatPieces(m: WaistcoatMeasures = WAISTCOAT_EXAMPLE_MEASURES): DraftedWaistcoatPieces {
  const p = draftWaistcoat(m).points;

  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p), p['0']),
    'back shoulder': asPath(backShoulder(p), p['6']),
    'back scye': backScye(p),
    'back side seam': asPath(backSideSeam(p), p['24']),
    'back hem': asPath(backHem(p), p['26']),
    'centre back seam': asPath(centreBackSeam(p), p['4']),
    'forepart shoulder': { start: copy(p['C']), segments: lineRun([p['C'], p['18']]) },
    'front scye': frontScye(p),
    'forepart side seam': asPath(forepartSideSeam(p), p['24']),
    'forepart hem': asPath(forepartHem(p), p['28']),
    'front edge': frontEdge(p),
    'centre front line': centreFrontLine(p),
  };

  const back = backOutline(p, edges);
  const forepart = forepartOutline(p, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
    ],
    rings: { back: flipRing(back), forepart: flipRing(forepart) },
    annotations: draftWaistcoatAnnotations(p),
    points: p,
    edges,
  };
}

// -- the back ------------------------------------------------------------------

/**
 * The back, walked: neck out to 6, shoulder to 11, scye down to 24, side seam to 26,
 * the hem back to 4 **with the dart cut out of it**, and the centre back seam home.
 *
 * The dart is a **notch in the hem**, not a lens: the ring leaves the hem at one mouth
 * corner, runs up to the point, and comes back down to the other corner, so the hem
 * genuinely stops either side of it. That is what *"breaking at the dart"* describes,
 * and it is the opposite of how the forepart's fish is routed — a fish is a hole the
 * ring visits and returns from at a single pinch, leaving its edge unbroken.
 */
function backOutline(p: WaistcoatPoints, edges: Record<string, Path>): AllowedRing {
  const [hemToDart, notch, dartToFour] = backHemWithDart(p, edges['back hem']!);
  return {
    start: copy(p['0']),
    stretches: [
      { segments: edges['back neck']!.segments, by: A },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      { segments: edges['back side seam']!.segments, by: A },
      { segments: hemToDart.segments, by: A },
      // The dart is not an edge of the piece — it is cloth taken out of the middle of
      // it — so it is NET. Insetting it would draw a sewing line around a shape that
      // already is one. Same reasoning as the trouser fish dart.
      { segments: notch.segments, by: 0 },
      { segments: dartToFour.segments, by: A },
      // 4 -> 3 -> 1 -> 0: the spine. An S, not the three straight segments this was
      // built with first — see `waistcoatSeams.ts#centreBackSeam`.
      //
      // **NET, and it is the one edge on either piece that is.** See `CENTRE_BACK_NET`.
      { segments: edges['centre back seam']!.segments, by: CENTRE_BACK_NET },
    ],
  };
}

/**
 * The back dart's axis: **squared down from M**, which is what places it —
 * *"Square down from M to the waist line, thus locating the dart."*
 */
function backDartAxis(p: WaistcoatPoints): { from: Point; to: Point } {
  return { from: at(p['M'].x, p['2'].y), to: at(p['M'].x, p['2'].y + BACK_DART_ABOVE_WAIST) };
}

/**
 * Cut the dart out of the hem: the run from 26 as far as the dart's near corner, the
 * notch itself, and the run on to 4.
 *
 * The hem is flattened to find where it meets the dart's two sides. A flattened hem is
 * exact to well under a thousandth of an inch here — it bows 0.18in over 9.4in — and
 * flattening is what makes "where does this curve reach x" answerable at all;
 * `geom/split.ts` cuts at a **height**, and this notch is vertical in a near-horizontal
 * edge, which is the one case that helper does not serve.
 */
function backHemWithDart(p: WaistcoatPoints, hem: Path): [Path, Path, Path] {
  const axis = backDartAxis(p);

  // **The ¾in the book takes out at the waist.** Through `dartMouth`, which spreads a
  // width SQUARE TO THE DART'S OWN AXIS — the tailor's rule, and a general one: *"the
  // dart opening points should be on a line perpendicular to the dart itself, always"*.
  // For this dart the axis is vertical (squared down from M), so square to it is
  // horizontal and the two corners do land on the waist line; that is a consequence of
  // the axis, not an assumption about the edge.
  //
  // Running the hem mouth straight to the tip instead draws a dart that takes out
  // **0.12in** at the waist where the book says ¾in, and the waist arithmetic goes on
  // being right, so the piece and the sum disagree with nobody noticing
  // (`docs/mistakes.md` §7).
  const waistCentre = at(axis.from.x, p['2'].y);
  const [waistNear, waistFar] = dartMouth(axis, waistCentre, BACK_DART_TAKEN, p['26']);

  // ...and where it reaches the hem, still open, at its own narrower figure. Two widths
  // at two heights, so the sides converge below the waist as well as above it.
  const half = BACK_DART_AT_HEM / 2;
  const pts = flatten(hem);
  const nearX = axis.from.x + half;
  const farX = axis.from.x - half;
  const near = polylineCrossesX(pts, nearX);
  const far = polylineCrossesX(pts, farX);
  if (near === null || far === null) {
    throw new Error('backHemWithDart: the hem never reaches the dart — the dart is not over the edge it is cut into');
  }

  const before = pts.filter((q) => q.x > nearX);
  const after = pts.filter((q) => q.x < farX);
  return [
    { start: copy(pts[0]!), segments: lineRun([...before, near]) },
    // Out to the waist, up to the point, and back down the other side to the hem.
    { start: copy(near), segments: lineRun([near, waistNear, axis.to, waistFar, far]) },
    { start: copy(far), segments: lineRun([far, ...after]) },
  ];
}

// -- the forepart ---------------------------------------------------------------

/**
 * The forepart, walked: shoulder from C to 18, scye down to 24, side seam to 28, the
 * hem out to 32, and the front edge home to C — **with the fish dart routed into the
 * middle of it**.
 *
 * The fish is a lens, closed at both ends, so the ring runs in at one tip, down one
 * side to the other tip, and back up the other side. The ring then touches itself at
 * that tip, which is a pinch rather than a gap, and both the shoelace area and
 * even-odd containment still behave — `docs/reading-tailoring-drafts.md` §4.
 */
function forepartOutline(p: WaistcoatPoints, edges: Record<string, Path>): AllowedRing {
  const [hemToDart, fish, dartToEnd] = forepartHemWithDart(p, edges['forepart hem']!);
  return {
    start: copy(p['C']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      { segments: edges['forepart side seam']!.segments, by: A },
      { segments: hemToDart.segments, by: A },
      // The fish, reached by a zero-width bridge up from the hem and left the same
      // way. A lens in the MIDDLE of a piece cannot be routed like the trouser fish,
      // whose tip sits on the waist edge and can simply be visited: this one touches
      // no edge, so the ring has to travel to it and back. The bridge is walked twice
      // in opposite directions, so it encloses nothing and the lens's area is all that
      // the excursion contributes.
      { segments: fish.segments, by: 0 },
      { segments: dartToEnd.segments, by: A },
      { segments: reverseRun(edges['front edge']!).segments, by: A },
    ],
  };
}

/**
 * The forepart's fish dart, as a lens the ring can walk.
 *
 * The construction is the tailor's, not the book's — *"it is widest at halfway between
 * 23 and 27, and points in the direction of the center of chest (14)"* — and the width
 * is *"standard ½″ if nothing else specified"*. Its two tips are the one part still
 * measured off the engraving: about 4¼in above the waist line and 3in below it.
 */
function forepartHemWithDart(p: WaistcoatPoints, hem: Path): [Path, Path, Path] {
  const dart = frontDart(p);
  const tipUp = { x: dart.belly.x + dart.axis.x * FRONT_DART_UP, y: dart.belly.y + dart.axis.y * FRONT_DART_UP };

  // Where the dart's own axis, carried on down, meets the bottom edge — and the point,
  // a clearance above it. See `FRONT_DART_CLEARANCE`.
  const pts = flatten(hem);
  const foot = rayMeetsPolyline(dart.belly, { x: -dart.axis.x, y: -dart.axis.y }, pts);
  if (foot === null) {
    throw new Error("forepartHemWithDart: the dart's axis never reaches the edge it is measured from");
  }
  const tipDown = {
    x: foot.x + dart.axis.x * FRONT_DART_CLEARANCE,
    y: foot.y + dart.axis.y * FRONT_DART_CLEARANCE,
  };
  const [near, far] = dartMouth({ from: tipDown, to: tipUp }, dart.belly, FRONT_DART_WIDTH, p['22']);

  const before = pts.filter((q) => q.x < foot.x);
  const after = pts.filter((q) => q.x > foot.x);

  return [
    { start: copy(pts[0]!), segments: lineRun([...before, foot]) },
    // Up the bridge, round the lens, back down the bridge. The bridge is walked twice in
    // opposite directions, so it encloses nothing and only the lens's area counts.
    { start: copy(foot), segments: lineRun([foot, tipDown, near, tipUp, far, tipDown, foot]) },
    { start: copy(foot), segments: lineRun([foot, ...after]) },
  ];
}

/**
 * How far the front fish reaches **above** the waist line. Measured off the engraving:
 * its upper tip sits at 12.27in below the top line against a waist at 16.5in.
 *
 * The book places this dart nowhere at all — Section A says only *"position indicated on
 * the main draft"* — so unlike the width and the axis, which are the tailor's
 * construction, this is the plate's and carries the plate's ⅜in.
 */
const FRONT_DART_UP = 4.25;

/**
 * How far **above the bottom edge** the fish closes.
 *
 * The lower point is not a figure from the waist. The tailor: it goes *"down to the hem,
 * whatever that is"*, and it *"closes above it — a true fish"*. So it is placed by the
 * edge and moves with it, which is why this is a clearance rather than a length.
 *
 * **The plate cannot settle this and the tailor did.** At 600 dpi bilevel a closing lens
 * and a closed lens with a line under it look identical: the drawn lens is 0.45in wide
 * just above the waist, still 0.25in 1.2in below it, and its two sides then converge into
 * a blob of ink running on to the bottom edge — so the mark below the tip reads as the tip
 * and puts it 3in below the waist. The finer scan (`sources/mtoc-vol1-338pp.pdf`) draws it
 * more crisply and is ambiguous the same way, so it is the engraving and not the scanning.
 * `docs/mistakes.md` §13, *measuring the wrong span of a feature*.
 */
const FRONT_DART_CLEARANCE = 0.4;

// -- helpers --------------------------------------------------------------------

function asPath(run: { segments: Segment[] }, start: Point): Path {
  return { start: copy(start), segments: [...run.segments] };
}

/**
 * What the finished garment measures at the chest and at the waist, and how much of that
 * is ease.
 *
 * **One implementation, used by the draft table, the tests and nothing else** — the
 * figures are quoted in three places and `docs/mistakes.md` §17 is about what happens
 * when a number is written down twice. It is also the strongest single check on this
 * draft: the two figures depend on 15's position, both darts, the side-seam suppression
 * and every allowance at once, so almost any misreading moves one of them.
 *
 * The chest is measured **1 to 15**, centre back to centre front. Note the chest line
 * crosses the *armhole* rather than the side seam — 24 sits ½in below it — so there is no
 * suppression to take out here, only the two turnings where the pieces are sewn. Measured
 * at 24's own level instead it comes to the same 19½in, because 24 falls at x = 10
 * between the two pieces.
 *
 * The waist is measured **3 to 22**, and everything taken out of it between those points
 * comes off: the back dart, the side-seam suppression, the front fish, and the turnings.
 */
export interface WaistcoatEase {
  readonly chestFinished: number;
  readonly chestEase: number;
  readonly waistFinished: number;
  readonly waistEase: number;
}

export function waistcoatEase(m: WaistcoatMeasures = WAISTCOAT_EXAMPLE_MEASURES): WaistcoatEase {
  const p = draftWaistcoat(m).points;

  // Two turnings at the side seam - one on each piece - and none at the centre back.
  const chestHalf = p['15'].x - p['1'].x - CENTRE_BACK_NET - 2 * A;
  const suppression = p['22'].x - p['23'].x;
  const waistHalf =
    p['22'].x - p['3'].x - BACK_DART_TAKEN - suppression - FRONT_DART_WIDTH - CENTRE_BACK_NET - 2 * A;

  return {
    chestFinished: chestHalf * 2,
    chestEase: chestHalf * 2 - m.chest,
    waistFinished: waistHalf * 2,
    waistEase: waistHalf * 2 - m.waist,
  };
}

