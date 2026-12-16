/**
 * The Basic Block: Trousers Without Dart — Müller (Fundamentals Menswear),
 * pp. 34–37 — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * Same shape as `dartTrousers.ts`, which this draft varies one step further:
 * the block with **no front suppression at all** — no pleat, no dart — and a
 * chart slimmed to match ("These trousers are calculated slightly narrower
 * than those with a front dart… The side length is shortened to complete the
 * contemporary look"). Every difference hangs off that one move — the front
 * waist surplus goes to zero, so the fit is cut away at the edges instead of
 * sewn or folded out: the C.F. taper triples to 1.5, the knee taper deepens
 * to 1.5, Ftw dips *below* the quarter hip, and the whole 2 cm shortening of
 * the side length comes out of the body rise (Br 20 against the siblings'
 * 22, with Is unchanged — and the drawings confirm it). Where a point plays
 * the same role as a sibling point it keeps that point's id, so the tables
 * diff cleanly; `docs/sources/muller/no-dart-trousers/README.md` has the
 * full diff.
 *
 * `npm run draft:table:no-dart` prints it.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, in **cm**, origin at the book's starting point
 * **A** — exactly as the siblings; see the one-pleat's header. The waistline
 * sits 2 lower than theirs (Sl 101); everything else about the frame is the
 * same construction.
 *
 * ---------------------------------------------------------------------------
 * THE DRAWING IS EVIDENCE HERE — but every figure is placed oversize
 * ---------------------------------------------------------------------------
 * This chapter mixes cohorts: pp. 34/36/38-39 figures are 200-dpi rasters,
 * front fig. 3 and back fig. 3 are true vector — and **all six figures break
 * the book's 1:6 promise**, placed +4.2 % to +13.6 % oversize varying per
 * figure (front fig. 2 is anisotropic on top of it). Internally each is
 * exact, so every drawn value below was measured inside that figure's own
 * proven frame (`scripts/muller-figure.py`). The stale 7.1 hipline artwork
 * infects all six, vector included; the text's 8.1 stands.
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

export type NoDartTrouserPointId =
  // front (Müller: "front pattern"; this repo's topside)
  | 'A' | 'knee' | 'crotch' | 'waist' | 'hip' | 'hipMid'
  | 'ftw' | 'ftwWaist' | 'ftwCrotch' | 'fcw' | 'fork'
  | 'creaseWaist' | 'creaseHem'
  | 'hemSide' | 'hemInseam' | 'hemSideGuide' | 'hemInseamGuide'
  | 'cuffSide' | 'cuffInseam'
  | 'kneeSideGuide' | 'kneeSide' | 'kneeInseam'
  | 'fcwHalf' | 'cfHip' | 'cfWaist' | 'cfCrotch'
  | 'waistSide' | 'waistSideRaised'
  // back (Müller: "back pattern"; this repo's underside)
  | 'bCreaseHip' | 'bKneeSide' | 'bKneeInseam' | 'bHemSide' | 'bHemInseam'
  | 'bCuffSide' | 'bCuffInseam'
  | 'bCbRaised' | 'bTbtwSide' | 'bTbtwCrotch' | 'bBcw'
  | 'Pp' | 'bWaistSide' | 'bFork' | 'bCbTop' | 'bWaistMark'
  | 'dartSmallCentre' | 'dartSmallTip' | 'dartBigCentre' | 'dartBigTip';

/**
 * The auxiliary measures this draft derives, chart p. 35 — the same set as
 * all three siblings', because it is the same block (`MullerBlockDerived`);
 * only the eases inside them move, further downward than the dart draft took
 * them. This chapter's chart fills them as Br 20 (the shortened side length,
 * all out of the rise), Kh 46.6, Ftw 25.0, Cw 20.5, Fcw 6.1, Bcw 14.4,
 * Btw 28.4, Tbtw 42.8, hip rise 8.1.
 */
export type NoDartDerived = MullerBlockDerived;

export type DraftCtx = GenericDraftCtx<NoDartTrouserPointId, MullerMeasures, NoDartDerived>;
export type PointDef = GenericPointDef<NoDartTrouserPointId, MullerMeasures, NoDartDerived>;

/**
 * The book's own worked example: the size-50 measurement chart, p. 35 — the
 * hem narrows again (40 against the dart draft's 42) and the side length
 * shortens to 101, "to complete the contemporary look".
 */
export const NO_DART_EXAMPLE_MEASURES: MullerMeasures = {
  waistband: 88,
  hip: 102,
  hem: 40,
  sideLength: 101,
  inseam: 81,
};

// ---------------------------------------------------------------------------
// JUDGEMENT CALLS — every range the book leaves open, and how it was closed.
// Each is READ (from the size-50 chart or the drawings, per-figure calibrated)
// or GUESSED, and says which. Values carried unchanged from the siblings say
// so; every carried drawn-value was re-measured on this chapter's own figures
// except where marked CARRIED.
// ---------------------------------------------------------------------------

/**
 * Ftw = ¼ Hg **− 0.5 cm** — stated flat, no range, and *negative*: the first
 * Müller front to cut below the quarter hip ("the front width and the back
 * width include only a little ease" — the little ease lives in the back).
 * READ: the chart's 25.0 = ¼·102 − 0.5 exactly.
 */
export const FTW_EASE = -0.5;

/**
 * Cw = ¼ Hg **− 4 cm to 5 cm**. READ: the chart's 20.5 = ¼·102 − 5 — the
 * bottom of the range, where the dart draft sat at −4.5 and the pleated
 * siblings at −4. Each slimmer block cuts the crotch deeper. Same fit note
 * (p. 11): reduce the deduction for a full seat, increase it for wide hips
 * with a flat seat.
 */
export const CW_DEDUCTION = 5.0;

/**
 * Btw = ¼ Hg **+ 2.5 cm to 3.5 cm**. READ: the chart's 28.4 = ¼·102 + 2.9.
 * The verification line asks less — "approximately 1/4 hip girth plus 2 cm
 * to 3 cm", text and fig. 3 label agreeing (nothing stale) — and 28.4
 * satisfies both ranges.
 */
export const BTW_EASE = 2.9;

/**
 * The centre front's taper at the waistline, fig. 2. Stated flat: 1.5 cm —
 * triple the dart draft's 0.5, because the C.F. does with cut what the
 * dart does with sewing. Drawn 1.52 in fig. 3 (vector, own frame). Unlike the
 * dart draft's, the amounts do not add up: 25 − 1.5 − 1 = 22.5 sits half a
 * centimeter over ¼ Wbg, and the back's waistband formula absorbs it.
 */
export const CF_WAIST_TAPER = 1.5;

/**
 * The centre front at the hipline, fig. 2: **"no extra width"** — the drawn
 * label where the dart draft's fig. 2 put its `→0.5` hip addition. The C.F.
 * passes through the Ftw perpendicular exactly at the hipline: fig. 2's bold
 * C.F. crosses its drawn perpendicular at the drawn hipline to half a pixel.
 * (Fig. 3 draws the crossing ~1 cm lower — artwork noise of the same class
 * as its stale hipline; fig. 2 is the figure the label sits on.)
 */
export const CF_HIP_ADD = 0.0;

/**
 * The sideseam's taper at the waistline, fig. 2. Stated flat: 1 cm, as the
 * dart draft — and like it, no front waistband formula anywhere: the intake
 * *is* the instruction.
 */
export const SIDE_WAIST_TAPER = 1.0;

/** The waistline raise at the sideseam, fig. 2. Stated flat: 0.7 cm, as all three siblings. */
export const SIDE_WAIST_RAISE = 0.7;

/** The inset from the hem-width points to the guideline feet, fig. 2. Stated flat: 0.5 cm, as all three siblings. */
export const HEM_GUIDE_INSET = 0.5;

/**
 * How far the hem-end perpendiculars run up before the seam bends away toward
 * the knee, fig. 2: "approximately 4 cm" — the book's own word, taken at
 * exactly 4. CONFIRMED by the tailor ("4cm is fine"), settling
 * the same reading in all four Müller drafts.
 */
export const CUFF_STAND = 4.0;

/**
 * The sideseam taper at the knee, fig. 2. Stated flat: **1.5 cm** — deepened
 * from the siblings' 1, the slim leg pulled in above the narrower hem too.
 */
export const KNEE_TAPER = 1.5;

/**
 * The back creaseline's relocation right of the front creaseline, back
 * fig. 1: range **1 cm to 1.5 cm**, same words as all three siblings — READ
 * as **1.0** from this draft's own fig. 1, twice over: the centre tick sits
 * 0.98 right of the front creaseline, and the Bcw division tick sits 7.99
 * right = shift + (½ Tbtw − Bcw) = shift + 7.0, so shift = 0.99. All four
 * Müller drafts now agree. Flagged with the slant knob, as a
 * drawn-not-stated pair that travel together.
 */
export const BACK_CREASE_SHIFT = 1.0;

/**
 * The raised point up the (traced front) sideseam that slants the centre
 * back, back fig. 1: range **2 cm to 3 cm**, same words as all three
 * siblings — but READ as **2.0** here, where they all drew 2.5: this
 * chapter's own fig. 1 ticks 1.98 above the crotch line and fig. 2 ticks
 * 2.04, and the text says which way that leans — "a smaller amount for a
 * more slanted centre back". The slim block slants the seat seam more.
 * Still the flagged fit knob: Müller's **seat angle control**, the third
 * system's 19–20 line.
 */
export const CB_SLANT_RAISE = 2.0;

/** The parallel width added below the knee on both back edges, back fig. 1. Stated flat: 2 cm. */
export const BACK_LEG_ADD = 2.0;

/** The back inseam drafts this much shorter than the front's, back fig. 2. Stated flat: 0.7 cm. */
export const BACK_INSEAM_SHORTEN = 0.7;

/**
 * The addition when transferring the knee-to-sideseam distance up to the
 * centre back, back fig. 2: range **+ 0 cm to 1 cm**, same words as all
 * three siblings. CARRIED-unverified at the one-pleat's read of 1.0 (drawn
 * +0.94 there; tape distances, not measurable on these figures).
 */
export const CB_HEIGHT_ADD = 1.0;

/**
 * The two back waist darts, back fig. 3. READ, stated exactly: *"We
 * calculated the waist measurement in this example with 4.3 cm for two darts
 * with 1.8 cm and 2.5 cm intake"*; the diagram gives the lengths, **7** for
 * the smaller (nearer the sideseam, on ¼ of the waistline) and 9.5 for the
 * larger (on ½). Both smaller-dart figures come in from the siblings'
 * 2 / 7.5 — with no front dart the front quarter hands the back *more* waist
 * to place, yet the slimmer widths leave less surplus overall, and the
 * smaller dart shrinks with it.
 */
export const DART_SMALL = { intake: 1.8, length: 7.0 } as const;
export const DART_LARGE = { intake: 2.5, length: 9.5 } as const;
export const BACK_DART_TOTAL = DART_SMALL.intake + DART_LARGE.intake;

/**
 * Derive the chart's auxiliary measures from the body measures — the block's
 * shared derivation over this chapter's three eases; the transfer-length
 * chords the back resolves measure with are the block's too (`block.ts` —
 * and with no front dart the waist transfer deducts nothing: the sentence
 * loses its "minus the front dart intake" clause, and the transfer label
 * reads plain `transfer from front pattern`).
 */
export function deriveNoDart(m: MullerMeasures): NoDartDerived {
  return deriveMullerBlock(m, { ftwEase: FTW_EASE, cwDeduction: CW_DEDUCTION, btwEase: BTW_EASE });
}

// -- the draft ----------------------------------------------------------------

export const NO_DART_TROUSER_POINTS: readonly PointDef[] = [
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
    reading:
      'Up the vertical from A by the side length, 101 — two less than every sibling, and with Is unchanged the whole shortening comes out of the **body rise** (Br 20): "the side length is shortened to complete the contemporary look". The drawings confirm it: both finished figures set the waistline 20.0 above the crotch line.',
    resolve: (c) => up(c.p('A'), c.m.sideLength),
  },
  {
    id: 'hip',
    part: 'topside',
    book: 'Measure 1/10 of ½ hip girth plus 3 cm from the crotch line upwards and square out to the right for the hipline.',
    reading:
      'Up the vertical from the crotch line to the **hipline**, 8.1 at size 50 — the text formula, settled on the one-pleat; all six of this chapter\'s figures draw the same stale 7.1 (see HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG).',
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
      'Right along the hipline by Ftw = ¼ Hg − 0.5 = 25.0 (chart figure, stated flat) — the first Müller front cut **below** the quarter hip; with no suppression to cut away later, the width itself carries the slimming. The perpendicular through here is the **front width line**.',
    resolve: (c) => right(c.p('hip'), c.d.frontTrouserWidth),
  },
  {
    id: 'ftwWaist',
    part: 'topside',
    book: '… and square up to the waistline …',
    reading:
      'The front width line\'s top, on the waistline — construction only: the C.F. ends 1.5 inside it (see cfWaist).',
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
      'Right along the hipline from the front width line by Fcw = 1/10 of ½ Hg + 1 = 6.1 (unchanged). Total front width is Ftw + Fcw = 31.1, against the dart draft\'s 31.6.',
    resolve: (c) => right(c.p('ftw'), c.d.frontCrotchWidth),
  },
  {
    id: 'fork',
    part: 'topside',
    book: '(fig. 1 carries the front crotch width down to the crotch line; fig. 3\'s slanted guideline is drawn "to the front crotch point".)',
    reading: 'The front crotch width dropped to the crotch line: the **fork**. The siblings\' fork, 0.5 further in with Ftw.',
    resolve: (c) => at(c.p('fcw').x, c.p('crotch').y),
  },
  {
    id: 'creaseWaist',
    part: 'topside',
    book: 'Divide the total front width in half and square up to the waistline and down to the hemline. This perpendicular line is the front creaseline and the grainline.',
    reading:
      'Half of Ftw + Fcw = 15.55 from the vertical: the **front creaseline**, top end. Nothing hangs on it at the waist — no pleat mouth, no dart — the first Müller front whose creaseline is only a creaseline.',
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
    book: 'On the hemline, measure 1/4 of the hem width minus 1 cm from the front creaseline to the left and to the right and draw short perpendicular lines upwards.',
    reading:
      'Left of the creaseline on the hemline by ¼ Hw − 1 = 9.0: the **sideseam\'s hem corner**. Same arithmetic as the siblings over the narrowest Hw yet — "the hem width is reduced and matches the slim silhouette".',
    resolve: (c) => left(c.p('creaseHem'), c.m.hem / 4 - 1),
  },
  {
    id: 'hemInseam',
    part: 'topside',
    book: 'On the hemline, measure 1/4 of the hem width minus 1 cm from the front creaseline to the left and to the right …',
    reading: 'The same ¼ Hw − 1 to the right: the **inseam\'s hem corner**.',
    resolve: (c) => right(c.p('creaseHem'), c.m.hem / 4 - 1),
  },
  {
    id: 'hemSideGuide',
    part: 'topside',
    book: 'From these points measure 0.5 cm inwards at each side and draw the guidelines for the sideseam and the inseam as shown in the illustration.',
    reading:
      'Half a centimeter inside the hem corner: the **foot of the sideseam guideline**, which runs to the hip-curve midpoint — the siblings\' reading of the same drawn guideline.',
    resolve: (c) => right(c.p('hemSide'), HEM_GUIDE_INSET),
  },
  {
    id: 'hemInseamGuide',
    part: 'topside',
    book: 'From these points measure 0.5 cm inwards at each side and draw the guidelines for the sideseam and the inseam as shown in the illustration.',
    reading: 'Half a centimeter inside the inseam hem corner: the **foot of the inseam guideline**, which runs to the fork.',
    resolve: (c) => left(c.p('hemInseam'), HEM_GUIDE_INSET),
  },
  {
    id: 'cuffSide',
    part: 'topside',
    book: 'Lengthen the short perpendicular lines at the hemline to approximately 4 cm. The sideseam and the inseam should be perpendicular to the hem for a cuffed hem.',
    reading:
      'The top of the sideseam\'s hem perpendicular, "approximately" 4 up — taken at exactly 4, tailor-confirmed (see CUFF_STAND).',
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
    book: 'Taper the sideseam 1.5 cm at the knee line.',
    reading:
      'Where the sideseam guideline (hemSideGuide up to hipMid) crosses the knee line — the point the taper is taken *from*.',
    resolve: (c) => onLineAtY(c.p('hemSideGuide'), c.p('hipMid'), c.p('knee').y),
  },
  {
    id: 'kneeSide',
    part: 'topside',
    book: 'Taper the sideseam 1.5 cm at the knee line.',
    reading:
      'One and a half centimeters inside the guideline crossing, toward the creaseline: the **sideseam\'s knee** — half a centimeter deeper than every sibling\'s 1 cm taper, the slim leg pulled in above the hem too.',
    resolve: (c) => right(c.p('kneeSideGuide'), KNEE_TAPER),
  },
  {
    id: 'kneeInseam',
    part: 'topside',
    book: 'Measure the distance from this point to the front creaseline and transfer this amount to the right for the position of the inseam.',
    reading:
      'The tapered knee mirrored about the creaseline: the **inseam\'s knee**. The knee comes out around 22 at size 50 — the narrowest of the four Müller drafts.',
    resolve: (c) => at(c.p('fcw').x - c.p('kneeSide').x, c.p('knee').y),
  },
  {
    id: 'fcwHalf',
    part: 'topside',
    book: 'Divide the front crotch width on the hipline in half and transfer this amount upwards on the perpendicular line. Draw a slanted guideline from this point to the front crotch point.',
    reading:
      '½ Fcw = 3.05 up the front width line **from the crotch line** — the same sentence as the siblings\', and the transfer-arc reading settled on the one-pleat: the drawing sweeps the half-width from the crotch line up the perpendicular (this draft\'s fig. 3 draws the same ½ ½ ticks and arc). The slanted guideline from here to the fork is the crotch curve\'s mitre. (The body text says "on the hipline"; the ticks and the arc sit on the crotch line span, as in all three siblings — the diagram wins on which points a run passes through.)',
    resolve: (c) => up(c.p('ftwCrotch'), c.d.frontCrotchWidth / 2),
  },
  {
    id: 'cfHip',
    part: 'topside',
    book: '(fig. 2\'s label at the hipline crossing: "no extra width")',
    reading:
      'The **centre front at the hip**: exactly on the front width line, 25.0 out — the dart draft added 0.5 here, and this chart\'s fig. 2 labels the addition away ("no extra width"), its bold C.F. crossing the drawn perpendicular dead on the hipline. The fork does not widen; see CF_HIP_ADD.',
    resolve: (c) => right(c.p('ftw'), CF_HIP_ADD),
  },
  {
    id: 'cfWaist',
    part: 'topside',
    book: 'Taper the centre front 1.5 cm at the waistline and draw the centre front as shown in the illustration.',
    reading:
      'One and a half centimeters **left** of the front width line on the waistline: the **top of the centre front**, 23.5 out — triple the dart draft\'s 0.5 taper, the whole front suppression moved into the cut edges (fig. 3 draws the top 1.52 left, in its own frame). The lean over the rise is 1.5, the steepest of the four drafts. The amounts do not add up: 25 − 1.5 − 1 = 22.5, half a centimeter over ¼ Wbg, and the back\'s waistband formula absorbs it. The waist curve is later drawn perpendicular to the C.F. here.',
    resolve: (c) => left(c.p('ftwWaist'), CF_WAIST_TAPER),
  },
  {
    id: 'cfCrotch',
    part: 'topside',
    book: 'Extend the centre front line to the slanted line.',
    reading:
      'Where the C.F. line (cfWaist through cfHip, extended down) meets the slanted guideline (fcwHalf to fork): the **bottom of the straight C.F.**, where the crotch curve takes over — the siblings\' cfCrotch, off the steepest C.F. yet.',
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
      'One centimeter right of the construction vertical on the waistline: the **sideseam\'s waist corner**, before the raise. Stated outright, as the dart draft — no waistband formula on this front (see CF_WAIST_TAPER for where the arithmetic went).',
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
  // Drafted ON A TRACED COPY of the front, exactly as all three siblings — the
  // same words. Same frame reading throughout: the back figures' full-height
  // vertical is the *front* creaseline, the relocated back centre a tick
  // beside it.

  {
    id: 'bCreaseHip',
    part: 'underside',
    book: 'On the hipline, relocate the centre of the back trouser pattern 1 – 1.5 cm to the right for the back creaseline. The position of the back creaseline determines the location of the upper part of the back trouser pattern. Relocate the centre of the back trousers more for a straight back pattern or less for a more slanted centre back.',
    reading:
      'The **back creaseline** on the hipline: the front creaseline\'s x plus the relocation — READ as 1.0 off this draft\'s own fig. 1, twice over (centre tick 0.98, Bcw tick 7.99 = shift + 7.0; see BACK_CREASE_SHIFT). All four Müller drafts agree.',
    resolve: (c) => at(c.p('fcw').x / 2 + BACK_CREASE_SHIFT, c.p('hip').y),
  },
  {
    id: 'bKneeSide',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and outseam from the knee line to the hem.',
    reading:
      'The back sideseam\'s knee, 2 outside the front\'s — the plain parallel offset, with the frame reading that settled it on the one-pleat (the back leg stays symmetric about the *front* creaseline; docs/mistakes.md §21).',
    resolve: (c) => left(c.p('kneeSide'), BACK_LEG_ADD),
  },
  {
    id: 'bKneeInseam',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and outseam from the knee line to the hem.',
    reading: 'The back inseam\'s knee, 2 outside the front\'s on the other side.',
    resolve: (c) => right(c.p('kneeInseam'), BACK_LEG_ADD),
  },
  {
    id: 'bHemSide',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and outseam from the knee line to the hem.',
    reading: 'The back sideseam\'s hem corner, 2 outside the front\'s. Back hem 22 against the front\'s 18; together 40 = Hw, net.',
    resolve: (c) => left(c.p('hemSide'), BACK_LEG_ADD),
  },
  {
    id: 'bHemInseam',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and outseam from the knee line to the hem.',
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
    book: 'From the crotch line, measure 2–3 cm upwards along the sideseam for the slant of the centre back seam. Measure a larger amount for a straight back pattern and a smaller amount for a more slanted centre back.',
    reading:
      'Up the traced front sideseam from where it crosses the crotch line, by CB_SLANT_RAISE — READ as **2.0** off this draft\'s own figures (ticks at 1.98 and 2.04), where all three siblings drew 2.5: the slim block takes the text\'s own lever ("a smaller amount for a more slanted centre back") and slants the seat seam more. The flagged fit knob: Müller\'s **seat angle control**, the third system\'s 19–20 line.',
    resolve: (c) => resolveCbRaised(c, CB_SLANT_RAISE),
  },
  {
    id: 'bTbtwSide',
    part: 'underside',
    book: 'Measure ½ of the total back trouser width (Gbr) from the centre of the back pattern to the left and to the right.',
    reading:
      'Half of Tbtw = 21.4 left of the back creaseline on the hipline: the **sideseam end of the back hip span**, and the top the sideseam guideline (from bKneeSide) aims at. ("(Gbr)" is the German edition\'s abbreviation left untranslated; the labels and the chart say Tbtw.)',
    resolve: (c) => left(c.p('bCreaseHip'), c.d.totalBackTrouserWidth / 2),
  },
  {
    id: 'bTbtwCrotch',
    part: 'underside',
    book: 'Measure ½ of the total back trouser width (Gbr) from the centre of the back pattern to the left and to the right.',
    reading:
      'Half of Tbtw right of the back creaseline: the **crotch end of the span**, and the top the *inseam* guideline (from bKneeInseam) aims at — the line the fork transfer lands on.',
    resolve: (c) => right(c.p('bCreaseHip'), c.d.totalBackTrouserWidth / 2),
  },
  {
    id: 'bBcw',
    part: 'underside',
    book: 'Measure the back crotch width (Hsd) back to the left. The remaining width at the hipline is the back trouser width (Hhbr).',
    reading:
      'Bcw = 14.4 back left from the crotch end: the division between Btw and Bcw, 7.0 right of the back creaseline — and the **foot of the centre back**, per the frame reading settled on the one-pleat (the CB stands on this mark, not the outer ½ Tbtw end).',
    resolve: (c) => left(c.p('bTbtwCrotch'), c.d.backCrotchWidth),
  },
  {
    id: 'Pp',
    part: 'underside',
    book: 'Determine the trouser height at the centre back: Measure from the centre of the knee line to the new sideseam point on the guideline …',
    reading: 'The back creaseline at the knee line — the diagram labels it **Pp**, the pivot the centre-back height is swung from.',
    resolve: (c) => at(c.p('bCreaseHip').x, c.p('knee').y),
  },
  {
    id: 'bWaistSide',
    part: 'underside',
    book: 'Extend the guideline for the sideseam upwards. Measure the front sideseam and transfer this length to the guideline.',
    reading:
      'The front sideseam\'s above-knee length (chord-sum, see `frontSideSeamLength` — flagged as on all three siblings) walked up the back sideseam guideline (bKneeSide toward bTbtwSide, extended past it). The back sideseam\'s working top.',
    resolve: (c) => along(c.p('bKneeSide'), c.p('bTbtwSide'), frontSideSeamLength(c)),
  },
  {
    id: 'bFork',
    part: 'underside',
    book: 'Transfer the front inseam length minus 0.7 cm to the back inseam.',
    reading:
      'The front inseam\'s length less 0.7 walked up the back inseam guideline (bKneeInseam toward bTbtwCrotch): the **back fork**. The 0.7 is drafted shortness the make sews out by stretching, as on all three siblings.',
    resolve: (c) => along(c.p('bKneeInseam'), c.p('bTbtwCrotch'), frontInseamLength(c) - BACK_INSEAM_SHORTEN),
  },
  {
    id: 'bCbTop',
    part: 'underside',
    book: 'Draw a guideline from the 2–3 cm raised point at the sideseam to the back crotch width and square up. The perpendicular line is the centre back. … Measure from the centre of the knee line to the new sideseam point on the guideline and transfer this measurement plus 0 cm to 1 cm from the knee point upwards towards the centre back.',
    reading:
      'The **top of the centre back**: the CB stands on bBcw perpendicular to the slant guideline, and the top is where a tape from Pp of length Pp→bWaistSide plus CB_HEIGHT_ADD (CARRIED at +1) crosses it. "Check if the angle at the centre back is almost perpendicular" — checked in the joins table.',
    resolve: (c) => resolveCbTop(c, CB_HEIGHT_ADD),
  },
  {
    id: 'bWaistMark',
    part: 'underside',
    book: 'Waist measurement: Measure the waistline on the front pattern and transfer this measurement along the guideline to the right. From this point measure ½ waistband girth plus dart intake for 1 – 2 waist darts to the left (depending on the shape of the seat). The remaining amount should be 1 cm to 1.5 cm for a well shaped sideseam. We calculated the waist measurement in this example with 4.3 cm for two darts with 1.8 cm and 2.5 cm intake.',
    reading:
      'The **back waist\'s sideseam corner**, on the waistline (the line through bWaistSide and bCbTop): ½ Wbg + 4.3 of dart intake, less the front\'s share — the front waist **as measured**, nothing deducted: with no front dart the siblings\' "minus the front pleat/dart intake" clause disappears from both the sentence and the transfer label. The front\'s half-centimeter over ¼ Wbg is absorbed right here, by the formula. The remainder out to bWaistSide is the book\'s 1–1.5 diagnostic, printed in the table.',
    resolve: (c) => resolveBackWaistMark(c, BACK_DART_TOTAL, 0),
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
      'The smaller dart\'s tip, 7 down its centre line, perpendicular to the waistline as drawn. Intake 1.8 (see DART_SMALL) — both figures shrunk from the siblings\' 2 / 7.5.',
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
    reading: 'The larger dart\'s tip, 9.5 down perpendicular to the waistline. Intake 2.5 (see DART_LARGE) — the one-pleat\'s and the dart trouser\'s larger dart; the two-pleat deepens it to 2.8/10.',
    resolve: (c) => resolveDartTip(c, 'dartBigCentre', DART_LARGE.length),
  },
];

export type NoDartTrouserPoints = GenericDraftPoints<NoDartTrouserPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftNoDartTrousers(m: MullerMeasures): { points: NoDartTrouserPoints; d: NoDartDerived } {
  const d = deriveNoDart(m);
  const points = resolvePoints(NO_DART_TROUSER_POINTS, m, d, 'draftNoDartTrousers');
  return { points, d };
}

export { validateMuller };
