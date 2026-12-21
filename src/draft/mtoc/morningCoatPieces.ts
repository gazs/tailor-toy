/**
 * The morning coat's four pattern pieces — **back**, **sidebody**, **forepart** and
 * **skirt** — and what is marked on them.
 *
 * ---------------------------------------------------------------------------
 * FOUR PIECES, WHICH IS NEW HERE
 * ---------------------------------------------------------------------------
 * Diagram 15's lounge is two a side and does the sidebody's work with a dart; Müller's
 * coat is three. This one is four, and the fourth is the one that makes it a body-coat: the **skirt**, seamed on at the waist.
 *
 * Read the layout before reading a coordinate:
 *
 * - **The back runs the whole length.** Its centre back seam is 0–1–5–6 and 6 is on the
 *   bottom line, so the back is *not* cut at the waist — only the sidebody and the
 *   forepart are. What hangs below the waist at the back is the back itself, and the
 *   skirt's back edge is sewn to its side edge. p. 133's *"pockets in the pleats"* are in
 *   that seam.
 * - **The sidebody stops at the waist.** Its bottom is 32 → SG, ¼in below the fashion
 *   waist line at the back of it and ½in above at the front.
 * - **The skirt is drafted ½in low at both ends of its waist edge** — 36 below 6's level
 *   and 38 below 37 — *"for the two seams taken when the skirt section is sewn at the
 *   waist."* So it is longer than the body's own edge on paper and the same length once
 *   sewn.
 * - **The pieces overlap on the paper.** They are drafted on one set of construction
 *   lines: the sidebody's rear edge crosses the back's blade seam at M, and its front
 *   edge and the forepart's back edge share 17. Nothing breaks on that — they are
 *   separate rings on shared lines, as every draft here since the trousers has been.
 *
 * ---------------------------------------------------------------------------
 * TWO DARTS, AND THEY ARE DRAWN DIFFERENTLY
 * ---------------------------------------------------------------------------
 * **The chest dart** is a narrow V cut into the gorge, between LC and GE with its point at
 * CD, and it is part of the forepart's **outline**: its mouth is half an inch of an edge,
 * so the ring walks down one leg and back up the other. Diagram 15 draws the same dart in
 * the same place and leaves it shut — *"it is not opened—seamed only"* — and Diagram 27
 * opens it.
 *
 * **The dart at R** is a fish in the middle of the piece: *"The one marked at R is
 * suppressed about ½″"*, and p. 136 adds *"The dart at R should be seamed in the marks."*
 * The plate runs it from 3½in above the waist line down to the waist seam and no further —
 * its two legs have met before the seam reaches them — so it belongs wholly to the
 * forepart and nothing of it runs into the skirt. It is **marked** rather than cut out,
 * for the reason `loungeJacketPieces.ts` gives: a dart on a pattern is a set of lines you
 * sew to, and routing one that touches no edge into the ring draws a line that is not
 * there.
 */

import { lineRun, reverseRun, startTangent } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing, FINISHED_EDGE } from '../allowances';
import { lapelFoldedOver, type Lapel } from '../lapel';
import type { SeamTuning } from '../figures';
import { JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { copy, flipOutline, flipRing } from '../pieces';
import { draftMorningCoatAnnotations } from './morningCoatAnnotations';
import {
  MORNING_COAT_EXAMPLE_MEASURES,
  R_DART_WIDTH,
  draftMorningCoat,
  type MorningPoints,
} from './morningCoat';
import {
  asPath,
  backBelowWaist,
  backHem,
  backNeck,
  backScye,
  backShoulder,
  bladeSeam,
  centreBackSeam,
  chestDartEdge,
  cutaway,
  forepartBack,
  forepartBottom,
  forepartShoulder,
  frontScye,
  gorge,
  lapelEdge,
  lapelTop,
  sidebodyBottom,
  sidebodyFront,
  sidebodyRear,
  sidebodyScye,
  skirtBack,
  skirtFront,
  skirtWaist,
} from './morningCoatSeams';

/**
 * Every seam carries ¼in. Ch X, p. 94: *"In all the drafts shown throughout this section
 * allowance is made for ¼″ seams, except where otherwise stated."*
 *
 * The finished edges — the front edge and the lapel above it, and the hem where the
 * book takes the full length bare — are net: `allowances.ts#FINISHED_EDGE`.
 */
const A = JACKET_SEAM_ALLOWANCE;

/**
 * ...except the **upper part of the centre back**, which is net, and this draft is
 * sharper about it than the lounge is: *"(The upper part of centre back is sewn in the
 * mark.)"* — *the upper part*, where Diagram 15 says only *"the centre back seam is sewn
 * in the mark"*.
 *
 * That word is doing work and it is worth taking at face value. The morning coat's centre
 * back runs all the way to the hem, and the part of it below the waist is an ordinary
 * seam in an ordinary place; the part above it is sewn in the mark so that 11 can take
 * the across-back plus one seam and finish at the across-back. The ring below is drafted
 * net for the whole seam because it is drawn as one edge, and **whether the lower half
 * should carry ¼in is on the open list.**
 */
const CENTRE_BACK_NET = 0;

export interface DraftedMorningPieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: MorningPoints;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  /** The shaped edges, for the table, the joins and the tests. */
  readonly edges: Readonly<Record<string, Path>>;
  /** What this draft's lapel is, in the terms every draft with one answers in — `lapel.ts`. */
  readonly lapel: Lapel;
}

export function draftMorningCoatPieces(
  m: JacketMeasures = MORNING_COAT_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedMorningPieces {
  const p = draftMorningCoat(m, t).points;
  return bodyCoatPieces(p, draftMorningCoatAnnotations(p), t);
}

/** Diagrams 27 and 28 share all but the front and skirt construction. */
export function bodyCoatPieces<P extends MorningPoints>(
  p: P, marks: Annotation[], t?: SeamTuning,
  evening?: { bottom: Path; free: Path; skirtFront: Path; skirtWaist: Path },
): DraftedMorningPieces & { readonly points: P } {
  const edges: Record<string, Path> = {
    'back neck': asPath(backNeck(p), p['0']),
    'back shoulder': asPath(backShoulder(p, t), p['8']),
    'back scye': asPath(backScye(p, t), p['15']),
    'blade seam': asPath(bladeSeam(p, t), p['N']),
    'back below waist': asPath(backBelowWaist(p), p['5X']),
    'back hem': asPath(backHem(p), p['BT']),
    'centre back seam': asPath(centreBackSeam(p), p['6']),

    'sidebody scye': asPath(sidebodyScye(p, t), p['NX']),
    'sidebody step': { start: copy(p['SB']), segments: lineRun([p['SB'], p['17']]) },
    'sidebody front': asPath(sidebodyFront(p), p['17']),
    'sidebody bottom': asPath(sidebodyBottom(p, t), p['32']),
    'sidebody rear': asPath(sidebodyRear(p, t), p['NX']),

    'forepart shoulder': asPath(forepartShoulder(p, t), p['23']),
    'front scye': asPath(frontScye(p, t), p['25']),
    'forepart step': { start: copy(p['SF']), segments: lineRun([p['SF'], p['17']]) },
    'forepart back': asPath(forepartBack(p), p['17']),
    ...(evening && { 'free front': evening.free }),
    'forepart bottom': evening?.bottom ?? asPath(forepartBottom(p, t), p['FG']),
    cutaway: asPath(cutaway(p), p['37']),
    'lapel edge': asPath(lapelEdge(p), p['LP']),
    'lapel top': asPath(lapelTop(p), p['LP']),
    'chest dart': asPath(chestDartEdge(p), p['LC']),
    gorge: asPath(gorge(p, t), p['GE']),

    'skirt waist': evening?.skirtWaist ?? asPath(skirtWaist(p, t), p['32']),
    'skirt front': evening?.skirtFront ?? asPath(skirtFront(p), p['38']),
    'skirt back': asPath(skirtBack(p, t), p['36']),
  };

  const back = backOutline(p, edges);
  const sidebody = sidebodyOutline(p, edges);
  const forepart = forepartOutline(p, edges);
  const skirt = skirtOutline(p, edges);
  const lapel = morningLapel(p, edges);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(back)), { label: 'back' }),
      makePiece(flipOutline(cutLine(sidebody)), { label: 'sidebody' }),
      makePiece(flipOutline(cutLine(forepart)), { label: 'forepart' }),
      makePiece(flipOutline(cutLine(skirt)), { label: 'skirt' }),
    ],
    rings: {
      back: flipRing(back),
      sidebody: flipRing(sidebody),
      forepart: flipRing(forepart),
      skirt: flipRing(skirt),
    },
    annotations: [...marks, ...lapelFoldedOver(lapel)],
    points: p,
    edges,
    lapel,
  };
}

/**
 * This coat's lapel, declared: the crease from the break at 42 up to the collar stand at
 * C, the peak and the gorge's end, and the three edges it is drawn on.
 *
 * *"the crease line, C–42"* is the book's own name for it: the page names its crease line
 * and states a lapel width against it.
 */
export function morningLapel(p: MorningPoints, edges: Record<string, Path>): Lapel {
  return {
    // Foot first: where the front edge leaves the crease, then its head at the neck.
    crease: [p['42'], p['C']],
    point: p['LP'],
    // A PEAKED lapel has no notch in the lounge's sense — the collar's seam ends at the
    // corner the peak is cut back from, which is LC, the chest dart's front leg. Same
    // reading as the dinner jacket's.
    notch: edges['free front'] ? p.D : p.LC,
    edges: [edges['lapel edge']!, edges['lapel top']!, edges['gorge']!],
  };
}

// -- the back ------------------------------------------------------------------

/**
 * The back, walked: neck out to 8, shoulder to 15, scye down to N, the blade seam through
 * M to 5X, the side edge on down to 6 — where the tail comes to a point and there is no
 * hem stretch at all — and the centre back seam home to 0.
 *
 * No dart and no waist seam. All of this back's suppression is in two edges — ½in in the
 * centre back seam between 1 and 5, and the blade seam's own hollow — which is what a
 * body-coat's back wants: the close fit at the waist comes from the sidebody seams in
 * front of it.
 */
export function backOutline(p: MorningPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['0']),
    stretches: [
      { segments: edges['back neck']!.segments, by: A },
      { segments: edges['back shoulder']!.segments, by: A },
      { segments: edges['back scye']!.segments, by: A },
      { segments: edges['blade seam']!.segments, by: A },
      { segments: edges['back below waist']!.segments, by: A },
      { segments: edges['back hem']!.segments, by: A },
      { segments: edges['centre back seam']!.segments, by: CENTRE_BACK_NET },
    ],
  };
}

// -- the sidebody -----------------------------------------------------------------

/**
 * The sidebody, walked: the scye from NX down to the step, the **step** out to 17, the
 * front seam down to SG, the bottom back to 32, and the rear seam up through 31 and M to
 * NX.
 *
 * It is a narrow strip under the arm — about 5in across at the chest and 4½in at the
 * waist — and both its long edges are suppression seams. The step is net for the lounge's
 * reason: it is not a seam, it is the ¼in the side seam's allowance stands proud of the
 * armhole, and a turning inside a turning is not a thing.
 */
export function sidebodyOutline(p: MorningPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['NX']),
    stretches: [
      { segments: edges['sidebody scye']!.segments, by: A },
      { segments: edges['sidebody step']!.segments, by: 0 },
      { segments: edges['sidebody front']!.segments, by: A },
      { segments: reverseRun(edges['sidebody bottom']!).segments, by: A },
      { segments: reverseRun(edges['sidebody rear']!).segments, by: A },
    ],
  };
}

// -- the forepart -------------------------------------------------------------------

/**
 * The forepart, walked: the shoulder from 23 to 25, the scye round through 26 and 19 to
 * the step, the **step** back to 17, the back seam down to FG, the bottom out to 37, the
 * cut-away up to the break at 42, the lapel's edge up to the peak, its top edge back
 * through D to LC, **down one leg of the chest dart and up the other** to GE, and the
 * gorge home to 23.
 *
 * The dart at R is **marked, not cut** — see this file's header.
 */
export function forepartOutline(p: MorningPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['23']),
    stretches: [
      { segments: edges['forepart shoulder']!.segments, by: A },
      { segments: edges['front scye']!.segments, by: A },
      { segments: edges['forepart step']!.segments, by: 0 },
      { segments: edges['forepart back']!.segments, by: A },
      { segments: edges['forepart bottom']!.segments, by: A },
      ...(edges['free front'] ? [{ segments: edges['free front'].segments, by: FINISHED_EDGE }] : []),
      { segments: edges['cutaway']!.segments, by: FINISHED_EDGE },
      { segments: reverseRun(edges['lapel edge']!).segments, by: FINISHED_EDGE },
      // Diagram 28 continues the collar seam past the open V to D.
      // Only the peak beyond D is finished. Sew the V in the marks.
      ...(edges['free front'] ? [
        { by: FINISHED_EDGE, segments: lineRun([p.LP, p.D]) },
        { by: A, segments: lineRun([p.D, p.LC]) },
        { by: 0, dart: 'wedge' as const, segments: edges['chest dart']!.segments },
      ] : [
        { segments: edges['lapel top']!.segments, by: FINISHED_EDGE },
        { segments: edges['chest dart']!.segments, by: A },
      ]),
      { segments: edges['gorge']!.segments, by: A },
    ],
  };
}

// -- the skirt ------------------------------------------------------------------------

/**
 * The skirt, walked: the waist edge from 32 out to 38, the front contour sweeping down
 * through 40 to 36, and the back edge up through 35 to 32.
 *
 * Three edges and no straight line among them but the guides. It is the piece p. 132
 * describes when it separates a morning coat from a frock coat — *"the former has the
 * skirt sloping away from the waist seam"* — and the piece p. 135 says is style:
 * *"The instructions given for the drafting of the skirt are based upon the style lines
 * adopted by high-class tailoring houses."*
 */
export function skirtOutline(p: MorningPoints, edges: Record<string, Path>): AllowedRing {
  return {
    start: copy(p['32']),
    stretches: [
      { segments: edges['skirt waist']!.segments, by: A },
      { segments: edges['skirt front']!.segments, by: FINISHED_EDGE },
      { segments: edges['skirt back']!.segments, by: A },
    ],
  };
}

// -- what the finished garment measures ---------------------------------------------

/**
 * The chest and waist the coat finishes at, and how much of each is ease.
 *
 * **One implementation**, used by the draft table and the tests — `docs/mistakes.md` §17
 * is what happens to a number written down twice.
 *
 * The chest is measured 1 → 21, centre back to centre line, less the two turnings at the
 * seam the chest line crosses — the sidebody/forepart seam at 18. The blade seam is
 * crossed too, but M sits *on* the chest line and the blade seam's own suppression at
 * that height is nothing, so only the turnings come off. 21 is *"½ chest measure plus
 * 2¾″"*, the same clause Diagram 15 uses, so this coat finishes at **body + 4½in** at
 * every size, exactly as the lounge, the reefer, the hacking jacket and the dinner jacket
 * do.
 *
 * The waist is the interesting one, and it does **not** close on the book's own tape.
 * Laid out, the four pieces span 5 → 27 at the natural waist line; sewn, three things
 * come out of that span — the suppression at 5X→31, the suppression at 30→29, and the ½in
 * dart at R — plus four turnings. That is 2.18in of suppression against a surplus
 * (27 → 28) of 1.75in, so the coat finishes 0.43in tighter in the half-waist than
 * 28 marks it. The plate draws all three amounts, so this is the book's draft and not a
 * misreading of it; it is on the open list.
 */
export interface MorningEase {
  readonly chestFinished: number;
  readonly chestEase: number;
  readonly waistFinished: number;
  readonly waistEase: number;
  /** What 28 marks the half-waist at, less the turnings — the book's own intention. */
  readonly waistIntended: number;
  /** How much is suppressed, against how much surplus there is to suppress. */
  readonly suppression: number;
  readonly surplus: number;
}

export function morningEase(m: JacketMeasures = MORNING_COAT_EXAMPLE_MEASURES): MorningEase {
  return morningEaseOf(draftMorningCoat(m).points, m);
}

export function morningEaseOf(p: MorningPoints, m: JacketMeasures): MorningEase {
  const chestHalf = p['21'].x - p['1'].x - 2 * A;
  const surplus = p['27'].x - p['28'].x;
  const suppression = p['31'].x - p['5X'].x + (p['29'].x - p['30'].x) + R_DART_WIDTH;
  // Laid out: 5 to 27 across four pieces. Sewn: less the suppression and the four
  // turnings at the two vertical seams the waist line crosses.
  const waistHalf = p['27'].x - p['5'].x - suppression - 4 * A;
  return {
    chestFinished: 2 * chestHalf,
    chestEase: 2 * chestHalf - m.chest,
    waistFinished: 2 * waistHalf,
    waistEase: 2 * waistHalf - m.waist,
    waistIntended: p['28'].x - p['5'].x - 4 * A,
    suppression,
    surplus,
  };
}

/**
 * The **opening at the top of the sidebody's rear seam**, which the book prints and this
 * draft does not take as an input: it is measured, as a check.
 *
 * > Shape the rear part of sidebody from the point outside N, making a ¼″ opening there,
 * > as indicated
 *
 * *There* is the point outside N, so the opening is what stands between NX and the back's
 * blade seam where that seam leaves N — square to the seam, which is how a gap between
 * two edges is measured. Both runs take the same scoop and leave nearly level, so the ⅝in
 * between N and NX opens them by about a quarter of an inch on its own. The engraving
 * draws 0.21in there.
 */
export function sidebodyOpening(p: MorningPoints, edges: Readonly<Record<string, Path>>): number {
  const blade = edges['blade seam']!;
  const t = startTangent(blade.start, blade.segments);
  const len = Math.hypot(t.x, t.y);
  const v = { x: p['NX'].x - blade.start.x, y: p['NX'].y - blade.start.y };
  return Math.abs(t.x * v.y - t.y * v.x) / len;
}

/**
 * The waist seam's two sides, measured — p. 136's own check on the draft.
 *
 * > The contour of the waist seam of the skirt should be slightly longer than that of the
 * > forepart and side-body combined—after the side-body seam and the darts have been sewn.
 *
 * "After the seam and the darts have been sewn" is the qualification that makes it
 * checkable: the body's own edge loses the sidebody/forepart suppression, and what is
 * left has to be a little under the skirt's.
 *
 * **The dart at R takes nothing out of this seam**, which is a consequence of where it
 * ends rather than a simplification: its point is on the seam, so it is shut by the time
 * the seam reaches it. What is left over is the half inch drafted in at 38 and at 36 —
 * *"the two seams taken when the skirt section is sewn at the waist"* — and p. 136's own
 * remedy for the rest: *"Some of this extra length will be taken away by the small dart
 * below 29–30; if the dart is not used, a little more of the skirt can be eased in here."*
 */
export function waistSeamLengths(edges: Readonly<Record<string, Path>>): {
  readonly skirt: number;
  readonly bodyFlat: number;
  readonly bodySewn: number;
} {
  const len = (path: Path): number => {
    let total = 0;
    let at: Point = path.start;
    for (const seg of path.segments) {
      // Straight-line approximation between segment ends is enough here: the waist seam
      // is nearly straight and what is being compared is a difference of tenths.
      total += Math.hypot(seg.to.x - at.x, seg.to.y - at.y);
      at = seg.to;
    }
    return total;
  };
  // The two stretches end to end. The suppression between 30 and 29 is a GAP between
  // them on the paper and not part of either, so it is not in this sum and must not be
  // taken out of it again — sewing the seam simply puts SG on FG.
  const bodyFlat = len(edges['sidebody bottom']!) + len(edges['forepart bottom']!);
  return {
    skirt: len(edges['skirt waist']!),
    bodyFlat,
    // The dart at R ends ON this seam, so it is closed before the seam reaches it and
    // takes nothing out of it. Sewn and flat are the same length.
    bodySewn: bodyFlat,
  };
}
