/**
 * The Basic Block: Trousers with Dart — Müller (Fundamentals Menswear),
 * pp. 29–32 — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * Same shape as `onePleatTrousers.ts` and `twoPleatTrousers.ts`, which this
 * draft varies the other way: the block redrawn **slim**, with a sewn 2 cm
 * front dart in place of the folded pleat. The construction is
 * figure-for-figure the one-pleat's, and every difference hangs off one move —
 * **the front waist suppression changes kind, pleat → dart** — with the widths
 * shrinking to match: Ftw carries no ease at all ("there is no ease included
 * in the front trouser width", the chart sidebar), Cw cuts deeper, Btw and the
 * hem come in, and the front waist has **no waistband formula** — the C.F. is
 * tapered 0.5, the sideseam 1, the dart takes 2, and ¼ Hg − 0.5 − 1 − 2 =
 * ¼ Wbg comes out exactly (25.5 − 3.5 = 22.0 at size 50). Where a point plays
 * the same role as a sibling point it keeps that point's id, so the tables
 * diff cleanly; `docs/sources/muller/dart-trousers/README.md` has the full
 * diff.
 *
 * `npm run draft:table:dart` prints it.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, in **cm**, origin at the book's starting point
 * **A** — exactly as the siblings; see the one-pleat's header. Heights are
 * unchanged (same Sl, Is, Kh, hip rise); the widths shrink with Ftw.
 *
 * ---------------------------------------------------------------------------
 * THE DRAWING IS EVIDENCE HERE — raster, but mostly true 1:6
 * ---------------------------------------------------------------------------
 * Every figure on pp. 29–33 is a 200-dpi raster, and per the two-pleat
 * chapter's lesson each was calibrated from its own construction lines before
 * measuring: three of the four measured figures sit at true 1:6, back fig. 1
 * is 2.9 % oversize but internally exact. All drawn values below were read
 * inside their own proven frames. The stale 7.1 hipline artwork repeats here
 * as in both siblings; the text's 8.1 stands.
 */

import { validateMuller, type MullerMeasures } from '../mullerMeasures';
import {
  along,
  at,
  dist,
  halfway,
  left,
  onLineAtY,
  rayMeetsLine,
  right,
  up,
} from '../bookGeometry';
import {
  deriveMullerBlock,
  frontInseamLength,
  frontSideSeamLength,
  resolveBackWaistMark,
  resolveCbRaised,
  resolveCbTop,
  resolveDartTip,
  type MullerBlockDerived,
} from './block';
import { resolvePoints } from '../engine';
import type {
  DraftCtx as GenericDraftCtx,
  DraftPoints as GenericDraftPoints,
  PointDef as GenericPointDef,
} from '../engine';

export type DartTrouserPointId =
  // front (Müller: "front pattern"; this repo's topside)
  | 'A' | 'knee' | 'crotch' | 'waist' | 'hip' | 'hipMid'
  | 'ftw' | 'ftwWaist' | 'ftwCrotch' | 'fcw' | 'fork'
  | 'creaseWaist' | 'creaseHem'
  | 'hemSide' | 'hemInseam' | 'hemSideGuide' | 'hemInseamGuide'
  | 'cuffSide' | 'cuffInseam'
  | 'kneeSideGuide' | 'kneeSide' | 'kneeInseam'
  | 'dartFrontTip'
  | 'fcwHalf' | 'cfHip' | 'cfWaist' | 'cfCrotch'
  | 'waistSide' | 'waistSideRaised'
  // back (Müller: "back pattern"; this repo's underside)
  | 'bCreaseHip' | 'bKneeSide' | 'bKneeInseam' | 'bHemSide' | 'bHemInseam'
  | 'bCuffSide' | 'bCuffInseam'
  | 'bCbRaised' | 'bTbtwSide' | 'bTbtwCrotch' | 'bBcw'
  | 'Pp' | 'bWaistSide' | 'bFork' | 'bCbTop' | 'bWaistMark'
  | 'dartSmallCentre' | 'dartSmallTip' | 'dartBigCentre' | 'dartBigTip';

/**
 * The auxiliary measures this draft derives, chart p. 30 — the same set as
 * both siblings', because it is the same block (`MullerBlockDerived`); only
 * the eases inside them move, all downward. This chapter's chart fills them
 * as Br 22, Kh 46.6, Ftw 25.5, Cw 21.0, Fcw 6.1, Bcw 14.9, Btw 28.9,
 * Tbtw 43.8, hip rise 8.1.
 */
export type DartDerived = MullerBlockDerived;

export type DraftCtx = GenericDraftCtx<DartTrouserPointId, MullerMeasures, DartDerived>;
export type PointDef = GenericPointDef<DartTrouserPointId, MullerMeasures, DartDerived>;

/**
 * The book's own worked example: the size-50 measurement chart, p. 30 — the
 * siblings' five figures with a narrower hem (42 against their 44, "the hem
 * is narrow to match the slim fit").
 */
export const DART_EXAMPLE_MEASURES: MullerMeasures = {
  waistband: 88,
  hip: 102,
  hem: 42,
  sideLength: 103,
  inseam: 81,
};

// ---------------------------------------------------------------------------
// JUDGEMENT CALLS — every range the book leaves open, and how it was closed.
// Each is READ (from the size-50 chart or the drawings, per-figure calibrated)
// or GUESSED, and says which. Values carried unchanged from the siblings say
// so — this book redraws the same block, and the shared ranges were settled
// there; every carried drawn-value was re-measured on this chapter's own
// figures except where marked CARRIED.
// ---------------------------------------------------------------------------

/**
 * Ftw = ¼ Hg **+ 0 cm** — stated flat, no range, unlike both siblings: "there
 * is no ease included in the front trouser width" (chart sidebar). READ: the
 * chart's 25.5 = ¼·102 exactly.
 */
export const FTW_EASE = 0.0;

/**
 * Cw = ¼ Hg **− 4 cm to 5 cm**. READ: the chart's 21.0 = ¼·102 − 4.5 — the
 * middle of the range, where both siblings sat at the top (−4). The slim
 * block cuts the crotch deeper too. Same fit note (p. 11): reduce the
 * deduction for a full seat, increase it for wide hips with a flat seat.
 */
export const CW_DEDUCTION = 4.5;

/**
 * Btw = ¼ Hg **+ 3 cm to 4 cm**. READ: the chart's 28.9 = ¼·102 + 3.4 — "the
 * back trouser width is also slightly less" (sidebar), down from the
 * one-pleat's 29.0. The verification range returns to the one-pleat's
 * ¼ Hg + 2.5 to 3.5, text and fig. 3 label agreeing.
 */
export const BTW_EASE = 3.4;

/**
 * The front waist dart, fig. 2: "centred on the front creaseline 9 cm to
 * 10 cm long with 2 cm intake". The intake is stated flat; the length is a
 * range, READ as **9.5** — fig. 2 draws the tip 9.50 below the waistline and
 * fig. 3 draws 9.41 (legs fitted and intersected, each figure's own frame),
 * both dead on the middle of the range. The mouth's two corners live in the
 * pieces file (`dartMouth`), as the back darts' do.
 */
export const FRONT_DART = { intake: 2.0, length: 9.5 } as const;

/**
 * The centre front's taper at the waistline, fig. 2. Stated flat: 0.5 cm —
 * the sentence both siblings do not have ("taper the centre front 0.5 cm"),
 * and the drawn C.F. confirms the direction: it starts 0.5 left of the Ftw
 * perpendicular at the waist, crosses it mid-rise, and meets the hipline 0.5
 * right. The lean is double the siblings' (1.0 over the rise against 0.5).
 */
export const CF_WAIST_TAPER = 0.5;

/**
 * The sideseam's taper at the waistline, fig. 2. Stated flat: 1 cm in from
 * the construction vertical — where the siblings *derived* their sideseam
 * intake from a waistband formula and capped it ("no larger than 1–1.5 cm"),
 * this draft states the intake outright and has no front waistband formula
 * at all. The amounts add up exactly: Ftw 25.5 − 0.5 C.F. − 1 side −
 * 2 dart = 22.0 = ¼ Wbg.
 */
export const SIDE_WAIST_TAPER = 1.0;

/** The waistline raise at the sideseam, fig. 2. Stated flat: 0.7 cm, as both siblings. */
export const SIDE_WAIST_RAISE = 0.7;

/** The inset from the hem-width points to the guideline feet, fig. 2. Stated flat: 0.5 cm, as both siblings. */
export const HEM_GUIDE_INSET = 0.5;

/**
 * How far the hem-end perpendiculars run up before the seam bends away toward
 * the knee, fig. 2: "approximately 4 cm" — the book's own word, taken at
 * exactly 4, as both siblings; tailor-confirmed on the no-dart draft.
 */
export const CUFF_STAND = 4.0;

/** The sideseam taper at the knee, fig. 2. Stated flat: 1 cm, as both siblings. */
export const KNEE_TAPER = 1.0;

/**
 * The back creaseline's relocation right of the front creaseline, back
 * fig. 1: range **1 cm to 1.5 cm**, same words as both siblings — READ as
 * **1.0** from this draft's own fig. 1, twice over: the centre tick sits 1.02
 * right of the front creaseline, and the Bcw division tick sits 8.01 right =
 * shift + (½ Tbtw − Bcw) = shift + 7.0, so shift = 1.01. The one-pleat's
 * value, where the two-pleat's own artwork drew 1.2. Flagged with the slant
 * knob, as a drawn-not-stated pair that travel together.
 */
export const BACK_CREASE_SHIFT = 1.0;

/**
 * The raised point up the (traced front) sideseam that slants the centre
 * back, back fig. 1: range **2 cm to 3 cm**, same words as both siblings.
 * READ as **2.5** — this draft's own fig. 1 draws its tick 2.50 above the
 * crotch line, agreeing with the one-pleat's vector value and the two-pleat's
 * 2.51. Still a genuine fit knob, flagged.
 */
export const CB_SLANT_RAISE = 2.5;

/** The parallel width added below the knee on both back edges, back fig. 1. Stated flat: 2 cm. */
export const BACK_LEG_ADD = 2.0;

/** The back inseam drafts this much shorter than the front's, back fig. 2. Stated flat: 0.7 cm. */
export const BACK_INSEAM_SHORTEN = 0.7;

/**
 * The addition when transferring the knee-to-sideseam distance up to the
 * centre back, back fig. 2: range **+ 0 cm to 1 cm**, same words as both
 * siblings. CARRIED-unverified at the one-pleat's read of 1.0 (drawn +0.94
 * there; tape distances, not measurable on these rasters).
 */
export const CB_HEIGHT_ADD = 1.0;

/**
 * The two back waist darts, back fig. 3. READ, stated exactly: *"We
 * calculated the waist measurement in this example with 4.5 cm for two darts
 * with 2 cm and 2.5 cm intake"*; the diagram gives the lengths, 7.5 for the
 * smaller (nearer the sideseam, on ¼ of the waistline) and 9.5 for the
 * larger (on ½). **The one-pleat's darts unchanged** — the slim front hands
 * the back the same waist to suppress, where the two-pleat deepened them.
 */
export const DART_SMALL = { intake: 2.0, length: 7.5 } as const;
export const DART_LARGE = { intake: 2.5, length: 9.5 } as const;
export const BACK_DART_TOTAL = DART_SMALL.intake + DART_LARGE.intake;

/**
 * Derive the chart's auxiliary measures from the body measures — the block's
 * shared derivation over this chapter's three eases; the transfer-length
 * chords the back resolves measure with are the block's too (`block.ts` —
 * note the front waist is measured with the open dart mouth included, which
 * is why the back formula then deducts the intake).
 */
export function deriveDart(m: MullerMeasures): DartDerived {
  return deriveMullerBlock(m, { ftwEase: FTW_EASE, cwDeduction: CW_DEDUCTION, btwEase: BTW_EASE });
}

// -- the draft ----------------------------------------------------------------

export const DART_TROUSER_POINTS: readonly PointDef[] = [
  // -- Front pattern, figs. 1–3 (Müller's "front" = this repo's topside) ------

  {
    id: 'A',
    part: 'topside',
    book: 'Draw a vertical and a horizontal line and mark the starting point A at the intersection as shown in the illustration.',
    reading:
      'The origin, bottom-left: the hem end of the vertical construction line, which is the **side-seam side** — the siblings\' A, identically.',
    resolve: () => at(0, 0),
  },
  {
    id: 'knee',
    part: 'topside',
    book: 'From point A, measure along the vertical line: knee height Kh …',
    reading:
      'Up the vertical from A by the knee height, Kh = ½ Is + 1/10 Is − 2 = 46.6: the **knee line**. Unchanged from the siblings.',
    resolve: (c) => up(c.p('A'), c.d.kneeHeight),
  },
  {
    id: 'crotch',
    part: 'topside',
    book: '… inseam length Is …',
    reading: 'Up the vertical from A by the inseam, 81: the **crotch line**. Unchanged from the siblings.',
    resolve: (c) => up(c.p('A'), c.m.inseam),
  },
  {
    id: 'waist',
    part: 'topside',
    book: '… side length Sl. Square out to the right from all points, resulting in the waistline, the crotch line and the kneeline. The bottom line is the hemline.',
    reading: 'Up the vertical from A by the side length, 103: the **waistline**. Unchanged from the siblings.',
    resolve: (c) => up(c.p('A'), c.m.sideLength),
  },
  {
    id: 'hip',
    part: 'topside',
    book: 'Measure 1/10 of ½ hip girth plus 3 cm from the crotch line upwards and square out to the right for the hipline.',
    reading:
      'Up the vertical from the crotch line to the **hipline**, 8.1 at size 50 — the text formula, settled on the one-pleat; this chapter\'s rasters draw the same stale 7.1 (see HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG).',
    resolve: (c) => up(c.p('crotch'), c.d.hipRise),
  },
  {
    id: 'hipMid',
    part: 'topside',
    book: 'Mark the halfway point between the hipline and the crotch line.',
    reading:
      'On the vertical, midway between hipline and crotch line (y = 85.05). The foot of the **hip curve** (fig. 3 draws it from here to the raised waistline) and the top the sideseam guideline aims at. The siblings\' hipMid.',
    resolve: (c) => halfway(c.p('hip'), c.p('crotch')),
  },
  {
    id: 'ftw',
    part: 'topside',
    book: 'On the hipline, measure the front trouser width Ftw to the right and square up to the waistline and down to the crotch line.',
    reading:
      'Right along the hipline by Ftw = ¼ Hg + 0 = 25.5 (chart figure, stated flat — the only Müller trouser front so far with **no ease at all** in its width; the dart suppresses fit instead of a pleat folding fullness). The perpendicular through here is the **front width line** — 1.0 inside the one-pleat\'s 26.5, which is *the* difference this whole variation hangs off.',
    resolve: (c) => right(c.p('hip'), c.d.frontTrouserWidth),
  },
  {
    id: 'ftwWaist',
    part: 'topside',
    book: '… and square up to the waistline …',
    reading:
      'The front width line\'s top, on the waistline — construction only here: unlike the siblings the C.F. does **not** end at this corner but 0.5 inside it (see cfWaist).',
    resolve: (c) => at(c.p('ftw').x, c.p('waist').y),
  },
  {
    id: 'ftwCrotch',
    part: 'topside',
    book: '… and down to the crotch line.',
    reading:
      'The front width line\'s foot on the crotch line — the corner the crotch-curve construction hangs off (fig. 3 halves Fcw and transfers it up this perpendicular). The siblings\' ftwCrotch.',
    resolve: (c) => at(c.p('ftw').x, c.p('crotch').y),
  },
  {
    id: 'fcw',
    part: 'topside',
    book: 'Measure the front crotch width Fcw from the perpendicular line to the right.',
    reading:
      'Right along the hipline from the front width line by Fcw = 1/10 of ½ Hg + 1 = 6.1 (unchanged). Total front width is Ftw + Fcw = 31.6, against the one-pleat\'s 32.6.',
    resolve: (c) => right(c.p('ftw'), c.d.frontCrotchWidth),
  },
  {
    id: 'fork',
    part: 'topside',
    book: '(fig. 1 carries the front crotch width down to the crotch line; fig. 3\'s slanted guideline is drawn "to the front crotch point".)',
    reading: 'The front crotch width dropped to the crotch line: the **fork**. The siblings\' fork, 1.0 further in with Ftw.',
    resolve: (c) => at(c.p('fcw').x, c.p('crotch').y),
  },
  {
    id: 'creaseWaist',
    part: 'topside',
    book: 'Divide the total front width in half and square up to the waistline and down to the hemline. This perpendicular line is the front creaseline and the grainline.',
    reading:
      'Half of Ftw + Fcw = 15.8 from the vertical: the **front creaseline**, top end — and the **centre of the front dart\'s mouth** ("centred on the front creaseline"), where the siblings hung a pleat.',
    resolve: (c) => at(c.p('fcw').x / 2, c.p('waist').y),
  },
  {
    id: 'creaseHem',
    part: 'topside',
    book: '… and square up to the waistline and down to the hemline.',
    reading: 'The creaseline\'s foot on the hemline. The hem widths are set out either side of it.',
    resolve: (c) => at(c.p('fcw').x / 2, c.p('A').y),
  },
  {
    id: 'hemSide',
    part: 'topside',
    book: 'On the hemline, measure 1/4 of the hem width minus 1 cm from the front creaseline to each side and draw short perpendicular lines upwards.',
    reading:
      'Left of the creaseline on the hemline by ¼ Hw − 1 = 9.5: the **sideseam\'s hem corner**. Same arithmetic as the siblings over a narrower Hw — "the hem is narrow to match the slim fit".',
    resolve: (c) => left(c.p('creaseHem'), c.m.hem / 4 - 1),
  },
  {
    id: 'hemInseam',
    part: 'topside',
    book: 'On the hemline, measure 1/4 of the hem width minus 1 cm from the front creaseline to each side …',
    reading: 'The same ¼ Hw − 1 to the right: the **inseam\'s hem corner**.',
    resolve: (c) => right(c.p('creaseHem'), c.m.hem / 4 - 1),
  },
  {
    id: 'hemSideGuide',
    part: 'topside',
    book: 'From these points measure 0.5 cm inwards and draw the guidelines for the sideseam and the inseam as shown in the illustration.',
    reading:
      'Half a centimeter inside the hem corner: the **foot of the sideseam guideline**, which runs to the hip-curve midpoint — the siblings\' reading of the same drawn guideline.',
    resolve: (c) => right(c.p('hemSide'), HEM_GUIDE_INSET),
  },
  {
    id: 'hemInseamGuide',
    part: 'topside',
    book: 'From these points measure 0.5 cm inwards and draw the guidelines for the sideseam and the inseam as shown in the illustration.',
    reading: 'Half a centimeter inside the inseam hem corner: the **foot of the inseam guideline**, which runs to the fork.',
    resolve: (c) => left(c.p('hemInseam'), HEM_GUIDE_INSET),
  },
  {
    id: 'cuffSide',
    part: 'topside',
    book: 'Lengthen the short perpendicular lines at the hemline to approximately 4 cm. The sideseam and the inseam should be perpendicular to the hem for a cuffed hem.',
    reading:
      'The top of the sideseam\'s hem perpendicular, "approximately" 4 up — taken at exactly 4, tailor-confirmed (see CUFF_STAND), as both siblings.',
    resolve: (c) => up(c.p('hemSide'), CUFF_STAND),
  },
  {
    id: 'cuffInseam',
    part: 'topside',
    book: 'Lengthen the short perpendicular lines at the hemline to approximately 4 cm.',
    reading: 'The inseam\'s cuff stand, same construction on the other side.',
    resolve: (c) => up(c.p('hemInseam'), CUFF_STAND),
  },
  {
    id: 'kneeSideGuide',
    part: 'topside',
    book: 'Taper the sideseam 1 cm at the knee line.',
    reading:
      'Where the sideseam guideline (hemSideGuide up to hipMid) crosses the knee line — the point the taper is taken *from*.',
    resolve: (c) => onLineAtY(c.p('hemSideGuide'), c.p('hipMid'), c.p('knee').y),
  },
  {
    id: 'kneeSide',
    part: 'topside',
    book: 'Taper the sideseam 1 cm at the knee line.',
    reading:
      'One centimeter inside the guideline crossing, toward the creaseline: the **sideseam\'s knee**. Same taper as the siblings.',
    resolve: (c) => right(c.p('kneeSideGuide'), KNEE_TAPER),
  },
  {
    id: 'kneeInseam',
    part: 'topside',
    book: 'Measure the distance from this point to the front creaseline and transfer this amount to the right for the position of the inseam.',
    reading:
      'The tapered knee mirrored about the creaseline: the **inseam\'s knee**. The knee comes out a shade over 23 at size 50 — the slim leg carried down; only the no-dart block, at around 22, cuts it narrower.',
    resolve: (c) => at(c.p('fcw').x - c.p('kneeSide').x, c.p('knee').y),
  },
  {
    id: 'dartFrontTip',
    part: 'topside',
    book: 'Draw the front dart centred on the front creaseline 9 cm to 10 cm long with 2 cm intake.',
    reading:
      'The front dart\'s tip, straight down the creaseline from the waistline — the creaseline is the dart\'s centre line, so the dart hangs plumb. Length READ as 9.5 from the drawings, dead centre of the stated range (see FRONT_DART); the 2 cm mouth opens half a centimeter each side of creaseWaist, in the pieces file. This dart is **sewn, not folded**: it is what replaces the siblings\' pleat, and its intake is cut out of the waist edge.',
    resolve: (c) => at(c.p('creaseWaist').x, c.p('waist').y - FRONT_DART.length),
  },
  {
    id: 'fcwHalf',
    part: 'topside',
    book: 'Divide the front crotch width Fcw on the hipline in half and transfer this amount upwards on the perpendicular line. Draw a slanted guideline from this point to the front crotch point.',
    reading:
      '½ Fcw = 3.05 up the front width line **from the crotch line** — the same sentence as the siblings\', and the transfer-arc reading settled on the one-pleat: the drawing sweeps the half-width from the crotch line up the perpendicular (this draft\'s fig. 3 draws the same ½ ½ ticks and arc). The slanted guideline from here to the fork is the crotch curve\'s mitre. (The body text says "on the hipline"; the ticks and the arc sit on the crotch line span, as in both siblings — the diagram wins on which points a run passes through.)',
    resolve: (c) => up(c.p('ftwCrotch'), c.d.frontCrotchWidth / 2),
  },
  {
    id: 'cfHip',
    part: 'topside',
    book: 'Add 0.5 cm to hip at the front.',
    reading:
      'Half a centimeter right of Ftw on the hipline: the **centre front at the hip**, 26.0 out. The same 0.5 hip addition as the siblings, under a terser sentence.',
    resolve: (c) => right(c.p('ftw'), 0.5),
  },
  {
    id: 'cfWaist',
    part: 'topside',
    book: 'Taper the centre front 0.5 cm and draw the centre front.',
    reading:
      'Half a centimeter **left** of the front width line on the waistline: the **top of the centre front**, 25.0 out. The sentence the siblings do not have — their C.F. ended at the perpendicular\'s top; this one is tapered inside it, doubling the lean to 1.0 over the rise (fig. 2 draws the C.F. crossing the perpendicular mid-rise, arrow pointing left at the top). With the sideseam\'s 1 and the dart\'s 2, this is what closes the front waist to ¼ Wbg exactly: 25.5 − 0.5 − 1 − 2 = 22.0. The waist curve is later drawn perpendicular to the C.F. here.',
    resolve: (c) => left(c.p('ftwWaist'), CF_WAIST_TAPER),
  },
  {
    id: 'cfCrotch',
    part: 'topside',
    book: 'Extend the centre front line to the slanted line.',
    reading:
      'Where the C.F. line (cfWaist through cfHip, extended down) meets the slanted guideline (fcwHalf to fork): the **bottom of the straight C.F.**, where the crotch curve takes over — the siblings\' cfCrotch, off a steeper C.F.',
    resolve: (c) => {
      const dir = { x: c.p('cfHip').x - c.p('cfWaist').x, y: c.p('cfHip').y - c.p('cfWaist').y };
      return rayMeetsLine(c.p('cfWaist'), dir, c.p('fcwHalf'), c.p('fork'));
    },
  },
  {
    id: 'waistSide',
    part: 'topside',
    book: 'Taper the sideseam 1 cm at the waist …',
    reading:
      'One centimeter right of the construction vertical on the waistline: the **sideseam\'s waist corner**, before the raise. Stated outright — there is **no waistband formula on this front**: the siblings measured ¼ Wbg + pleat from the C.F. and let the remainder be the intake; here the intake *is* the instruction, and the waist closes to ¼ Wbg by the three stated tapers (see SIDE_WAIST_TAPER).',
    resolve: (c) => right(at(0, c.p('waist').y), SIDE_WAIST_TAPER),
  },
  {
    id: 'waistSideRaised',
    part: 'topside',
    book: '… and raise the waistline 0.7 cm at the side.',
    reading:
      'The sideseam\'s waist corner, 0.7 above the waistline — the siblings\' raise, unchanged. The hip curve (from hipMid) and the waist curve (to cfWaist, perpendicular to the C.F.) meet here.',
    resolve: (c) => up(c.p('waistSide'), SIDE_WAIST_RAISE),
  },

  // -- Back pattern, figs. 1–3 (Müller's "back" = this repo's underside) ------
  //
  // Drafted ON A TRACED COPY of the front, exactly as both siblings — the same
  // words. Same frame reading throughout: the back figures' full-height
  // vertical is the *front* creaseline, the relocated back centre a tick
  // beside it.

  {
    id: 'bCreaseHip',
    part: 'underside',
    book: 'On the hipline, relocate the centre of the back trouser pattern 1 cm to 1.5 cm to the right for the back creaseline. Relocate the centre of the back trousers more for a straight back pattern or less for a more slanted centre back.',
    reading:
      'The **back creaseline** on the hipline: the front creaseline\'s x plus the relocation — READ as 1.0 off this draft\'s own fig. 1, twice over (centre tick 1.02, Bcw tick 8.01 = shift + 7.0; see BACK_CREASE_SHIFT). Back to the one-pleat\'s value from the two-pleat\'s 1.2.',
    resolve: (c) => at(c.p('fcw').x / 2 + BACK_CREASE_SHIFT, c.p('hip').y),
  },
  {
    id: 'bKneeSide',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and sideseam from the knee line to the hem.',
    reading:
      'The back sideseam\'s knee, 2 outside the front\'s — the plain parallel offset, with the frame reading that settled it on the one-pleat (the back leg stays symmetric about the *front* creaseline; docs/mistakes.md §21).',
    resolve: (c) => left(c.p('kneeSide'), BACK_LEG_ADD),
  },
  {
    id: 'bKneeInseam',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and sideseam from the knee line to the hem.',
    reading: 'The back inseam\'s knee, 2 outside the front\'s on the other side.',
    resolve: (c) => right(c.p('kneeInseam'), BACK_LEG_ADD),
  },
  {
    id: 'bHemSide',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and sideseam from the knee line to the hem.',
    reading: 'The back sideseam\'s hem corner, 2 outside the front\'s. Back hem 23 against the front\'s 19; together 42 = Hw, net.',
    resolve: (c) => left(c.p('hemSide'), BACK_LEG_ADD),
  },
  {
    id: 'bHemInseam',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and sideseam from the knee line to the hem.',
    reading: 'The back inseam\'s hem corner, 2 outside the front\'s.',
    resolve: (c) => right(c.p('hemInseam'), BACK_LEG_ADD),
  },
  {
    id: 'bCuffSide',
    part: 'underside',
    book: '(the 2 cm parallel addition carries the front\'s cuff stand with it)',
    reading: 'The back sideseam\'s cuff stand, parallel to the front\'s: vertical above bHemSide by the same ~4.',
    resolve: (c) => up(c.p('bHemSide'), CUFF_STAND),
  },
  {
    id: 'bCuffInseam',
    part: 'underside',
    book: '(the 2 cm parallel addition carries the front\'s cuff stand with it)',
    reading: 'The back inseam\'s cuff stand, parallel to the front\'s.',
    resolve: (c) => up(c.p('bHemInseam'), CUFF_STAND),
  },
  {
    id: 'bCbRaised',
    part: 'underside',
    book: 'From the crotch line, measure 2 cm to 3 cm upwards along the sideseam for the slant of the centre back seam. Measure a larger amount for a straight back pattern and a smaller amount for a more slanted centre back.',
    reading:
      'Up the traced front sideseam from where it crosses the crotch line, by CB_SLANT_RAISE — READ as 2.5 off this draft\'s own fig. 1 (tick at 2.50), where all three Müller drafts now agree. Still the flagged fit knob: Müller\'s **seat angle control**, the third system\'s 19–20 line.',
    resolve: (c) => resolveCbRaised(c, CB_SLANT_RAISE),
  },
  {
    id: 'bTbtwSide',
    part: 'underside',
    book: 'Measure ½ of the total back trouser width Tbtw from the centre of the back pattern to the left and to the right.',
    reading:
      'Half of Tbtw = 21.9 left of the back creaseline on the hipline: the **sideseam end of the back hip span**, and the top the sideseam guideline (from bKneeSide) aims at.',
    resolve: (c) => left(c.p('bCreaseHip'), c.d.totalBackTrouserWidth / 2),
  },
  {
    id: 'bTbtwCrotch',
    part: 'underside',
    book: 'Measure ½ of the total back trouser width Tbtw from the centre of the back pattern to the left and to the right.',
    reading:
      'Half of Tbtw right of the back creaseline: the **crotch end of the span**, and the top the *inseam* guideline (from bKneeInseam) aims at — the line the fork transfer lands on.',
    resolve: (c) => right(c.p('bCreaseHip'), c.d.totalBackTrouserWidth / 2),
  },
  {
    id: 'bBcw',
    part: 'underside',
    book: 'Measure the back crotch width Bcw back to the left. The remaining width at the hipline is the back trouser width Btw.',
    reading:
      'Bcw = 14.9 back left from the crotch end: the division between Btw and Bcw, 7.0 right of the back creaseline — and the **foot of the centre back**, per the frame reading settled on the one-pleat (the CB stands on this mark, not the outer ½ Tbtw end).',
    resolve: (c) => left(c.p('bTbtwCrotch'), c.d.backCrotchWidth),
  },
  {
    id: 'Pp',
    part: 'underside',
    book: 'Determining the trouser height at the centre back: Measure from the centre of the knee line to the new sideseam point on the guideline …',
    reading: 'The back creaseline at the knee line — the diagram labels it **Pp**, the pivot the centre-back height is swung from.',
    resolve: (c) => at(c.p('bCreaseHip').x, c.p('knee').y),
  },
  {
    id: 'bWaistSide',
    part: 'underside',
    book: 'Extend the guideline for the sideseam upwards. Measure the front outseam and transfer this length to the guideline.',
    reading:
      'The front sideseam\'s above-knee length (chord-sum, see `frontSideSeamLength` — flagged as on both siblings) walked up the back sideseam guideline (bKneeSide toward bTbtwSide, extended past it). The back sideseam\'s working top. ("Outseam" here is the one-pleat\'s "sideseam"; same seam.)',
    resolve: (c) => along(c.p('bKneeSide'), c.p('bTbtwSide'), frontSideSeamLength(c)),
  },
  {
    id: 'bFork',
    part: 'underside',
    book: 'Transfer the front inseam length minus 0.7 cm to the back inseam.',
    reading:
      'The front inseam\'s length less 0.7 walked up the back inseam guideline (bKneeInseam toward bTbtwCrotch): the **back fork**. The 0.7 is drafted shortness the make sews out by stretching, as on both siblings.',
    resolve: (c) => along(c.p('bKneeInseam'), c.p('bTbtwCrotch'), frontInseamLength(c) - BACK_INSEAM_SHORTEN),
  },
  {
    id: 'bCbTop',
    part: 'underside',
    book: 'Draw a guideline from the 2–3 cm raised point at the outseam to the back crotch width and square up. The perpendicular line is the centre back. … Measure from the centre of the knee line to the new sideseam point on the guideline and transfer this measurement + 0 cm to 1 cm from the knee point upwards towards the centre back.',
    reading:
      'The **top of the centre back**: the CB stands on bBcw perpendicular to the slant guideline, and the top is where a tape from Pp of length Pp→bWaistSide plus CB_HEIGHT_ADD (CARRIED at +1) crosses it. "Verify that the angle at the centre back is almost perpendicular" — checked in the joins table.',
    resolve: (c) => resolveCbTop(c, CB_HEIGHT_ADD),
  },
  {
    id: 'bWaistMark',
    part: 'underside',
    book: 'Waist measurement: Measure the waistline on the front pattern minus the front dart intake and transfer this measurement along the guideline to the right. From this point measure ½ waistband girth plus dart intake for 1 – 2 waist darts to the left (depending on the shape of the seat). The remaining amount should be 1 cm to 1.5 cm for a well shaped sideseam. We calculated the waist measurement in this example with 4.5 cm for two darts with 2 cm and 2.5 cm intake.',
    reading:
      'The **back waist\'s sideseam corner**, on the waistline (the line through bWaistSide and bCbTop): ½ Wbg + 4.5 of dart intake, less the front\'s share — the front waist minus **the front dart intake** ("minus the front dart intake", where the siblings said "minus the front pleat(s)": the same mechanism, suppression deducted whatever its kind). The remainder out to bWaistSide is the book\'s 1–1.5 diagnostic, printed in the table.',
    resolve: (c) => resolveBackWaistMark(c, BACK_DART_TOTAL, FRONT_DART.intake),
  },
  {
    id: 'dartSmallCentre',
    part: 'underside',
    book: 'Mark the smaller waist dart on ¼ of the waistline from the side seam. Square down for each dart centre line.',
    reading: 'A quarter of the finished back waist (bWaistMark→bCbTop) from the sideseam corner: the smaller dart\'s centre on the waistline.',
    resolve: (c) => along(c.p('bWaistMark'), c.p('bCbTop'), dist(c.p('bWaistMark'), c.p('bCbTop')) / 4),
  },
  {
    id: 'dartSmallTip',
    part: 'underside',
    book: 'Construct the darts with the specified length and intake amounts.',
    reading:
      'The smaller dart\'s tip, 7.5 down its centre line, perpendicular to the waistline as drawn. Intake 2 (see DART_SMALL) — the one-pleat\'s smaller dart unchanged.',
    resolve: (c) => resolveDartTip(c, 'dartSmallCentre', DART_SMALL.length),
  },
  {
    id: 'dartBigCentre',
    part: 'underside',
    book: 'Divide the waistline in half for the position of the larger waist dart.',
    reading: 'Halfway along the finished back waist: the larger dart\'s centre.',
    resolve: (c) => halfway(c.p('bWaistMark'), c.p('bCbTop')),
  },
  {
    id: 'dartBigTip',
    part: 'underside',
    book: 'Construct the darts with the specified length and intake amounts.',
    reading: 'The larger dart\'s tip, 9.5 down perpendicular to the waistline. Intake 2.5 (see DART_LARGE) — the one-pleat\'s larger dart unchanged, where the two-pleat deepened it.',
    resolve: (c) => resolveDartTip(c, 'dartBigCentre', DART_LARGE.length),
  },
];

export type DartTrouserPoints = GenericDraftPoints<DartTrouserPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftDartTrousers(m: MullerMeasures): { points: DartTrouserPoints; d: DartDerived } {
  const d = deriveDart(m);
  const points = resolvePoints(DART_TROUSER_POINTS, m, d, 'draftDartTrousers');
  return { points, d };
}

export { validateMuller };
