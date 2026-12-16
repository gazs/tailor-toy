/**
 * The Basic Block: Trousers with 2 Pleats — Müller (Fundamentals Menswear),
 * pp. 23–26 — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * Same shape as `onePleatTrousers.ts`, which is the draft this one varies: the
 * same block, redrawn for **two front pleats**. The construction is
 * figure-for-figure the one-pleat's, and every difference hangs off one
 * quantity — **the pleat intake, 3.5 → 6.5 cm** — and its knock-ons: Ftw
 * carries +3.5 instead of +1 ("the ease included in the front trouser width is
 * about equal to half of the pleat intake", the chart's own sidebar), the
 * waistband span adds 6.5 with no relocation term, the back darts deepen to
 * 2 + 2.8, and Btw creeps to 29.2. Where a point plays the same role as a
 * one-pleat point it keeps that point's id, so the two tables diff cleanly;
 * `docs/sources/muller/two-pleat-trousers/README.md` has the full diff.
 *
 * `npm run draft:table:two-pleat` prints it.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, in **cm**, origin at the book's starting point
 * **A** — exactly as the one-pleat; see that file's header. Heights are
 * unchanged (same Sl, Is, Kh, hip rise); the widths grow with Ftw.
 *
 * ---------------------------------------------------------------------------
 * THE DRAWING IS EVIDENCE HERE — but this chapter is all raster
 * ---------------------------------------------------------------------------
 * The 1:6 rule (book p. 12) holds, but every figure on pp. 23–28 is a 200-dpi
 * raster placed at 1:6 — including the 1-pleat→2-pleats adaptation pages,
 * unlike the one-pleat's vector adaptation chapter. So drawn spans here are
 * evidence to ~±0.2 cm, and the exact curve *shapes* still rest on the
 * one-pleat's vector pages, which this draft's rasters agree with in
 * character. One stale label is already on record: back fig. 3's "Verify"
 * range is the one-pleat's (see BTW_EASE).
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

export type TwoPleatTrouserPointId =
  // front (Müller: "front pattern"; this repo's topside)
  | 'A' | 'knee' | 'crotch' | 'waist' | 'hip' | 'hipMid'
  | 'ftw' | 'ftwCrotch' | 'cfWaist' | 'fcw' | 'fork'
  | 'creaseWaist' | 'creaseHem'
  | 'hemSide' | 'hemInseam' | 'hemSideGuide' | 'hemInseamGuide'
  | 'cuffSide' | 'cuffInseam'
  | 'kneeSideGuide' | 'kneeSide' | 'kneeInseam'
  | 'fcwHalf' | 'cfHip' | 'cfCrotch'
  | 'pleat1Cf' | 'pleat1Side' | 'pleat2Cf' | 'pleat2Side'
  | 'waistSide' | 'waistSideRaised'
  // back (Müller: "back pattern"; this repo's underside)
  | 'bCreaseHip' | 'bKneeSide' | 'bKneeInseam' | 'bHemSide' | 'bHemInseam'
  | 'bCuffSide' | 'bCuffInseam'
  | 'bCbRaised' | 'bTbtwSide' | 'bTbtwCrotch' | 'bBcw'
  | 'Pp' | 'bWaistSide' | 'bFork' | 'bCbTop' | 'bWaistMark'
  | 'dartSmallCentre' | 'dartSmallTip' | 'dartBigCentre' | 'dartBigTip';

/**
 * The auxiliary measures this draft derives, chart p. 24 — the same set as the
 * one-pleat's, because it is the same block (`MullerBlockDerived`); only the
 * eases inside them move. This chapter's chart fills them as Br 22, Kh 46.6,
 * Ftw 29.0, Cw 21.5, Fcw 6.1, Bcw 15.4, Btw 29.2, Tbtw 44.6, hip rise 8.1.
 */
export type TwoPleatDerived = MullerBlockDerived;

export type DraftCtx = GenericDraftCtx<TwoPleatTrouserPointId, MullerMeasures, TwoPleatDerived>;
export type PointDef = GenericPointDef<TwoPleatTrouserPointId, MullerMeasures, TwoPleatDerived>;

/** The book's own worked example: the size-50 measurement chart, p. 24 — the same five figures as the one-pleat's. */
export const TWO_PLEAT_EXAMPLE_MEASURES: MullerMeasures = {
  waistband: 88,
  hip: 102,
  hem: 44,
  sideLength: 103,
  inseam: 81,
};

// ---------------------------------------------------------------------------
// JUDGEMENT CALLS — every range the book leaves open, and how it was closed.
// Each is READ (from the size-50 chart or the 1:6 drawing) or GUESSED, and says
// which. Values carried unchanged from the one-pleat draft say so — this book
// redraws the same block, and the shared ranges were settled there.
// ---------------------------------------------------------------------------

/**
 * Ftw = ¼ Hg **+ 2 cm to 5 cm** (the range itself is wider than the one-pleat's
 * +0..1 — the pleat intake is what the addition feeds). READ: the chart's 29.0
 * = ¼·102 + 3.5, and the sidebar says why: "The ease included in the front
 * trouser width is about equal to half of the pleat intake" — 6.5/2 ≈ 3.5.
 */
export const FTW_EASE = 3.5;

/**
 * Cw = ¼ Hg **− 4 cm to 5 cm**. READ: the chart's 21.5 = ¼·102 − 4, unchanged
 * from the one-pleat. Same fit note (p. 11): reduce the deduction for a full
 * seat, increase it for wide hips with a flat seat.
 */
export const CW_DEDUCTION = 4.0;

/**
 * Btw = ¼ Hg **+ 3 cm to 4 cm**. READ: the chart's 29.2 = ¼·102 + 3.7 — "the
 * back trouser width is also slightly increased" (sidebar), from the one-pleat's
 * 29.0. The body text's verification range says + 3 to 4 too; back fig. 3's
 * drawn label still reads the one-pleat's "+ 2.5 cm to 3.5 cm" — stale artwork,
 * the text and chart win.
 */
export const BTW_EASE = 3.7;

/**
 * The first pleat, fig. 2: 4 cm wide, its CF-side edge 0.5 cm right of the
 * front creaseline. Both stated flat ("mark the 4-cm wide pleat"; "measure
 * 0.5 cm from the front creaseline to the right"). Its sideseam-side edge
 * lands 3.5 left of the creaseline — exactly where the one-pleat's single
 * mouth ended.
 */
export const PLEAT_1_INTAKE = 4.0;
export const PLEAT_1_PAST_CREASE = 0.5;

/**
 * The second pleat: 3.5 cm further toward the sideseam (stated flat), with an
 * intake the text never states. READ as PLEAT_INTAKE_TOTAL − 4 = 2.5, three
 * ways: the waistband label's 6.5 total, the drawn "2.5" over its mouth, and
 * the adaptation chapter's "second pleat … with 2.5 cm intake" (p. 28).
 */
export const PLEAT_GAP = 3.5;
export const PLEAT_2_INTAKE = 2.5;

/**
 * The waistband formula's own figure, fig. 2's label: "1/4 waistband girth
 * + 6.5 cm pleat intake" = 4 + 2.5. Unlike the one-pleat there is **no
 * relocation term** — the sentence is just ¼ Wbg + 6.5, and the resulting
 * sideseam intake comes out 0.5, inside the text's "no larger than 1 cm"
 * (tightened from the one-pleat's 1–1.5).
 */
export const PLEAT_INTAKE_TOTAL = PLEAT_1_INTAKE + PLEAT_2_INTAKE;

/** The waistline raise at the sideseam, fig. 2/3. Stated flat: 0.7 cm, as the one-pleat. */
export const SIDE_WAIST_RAISE = 0.7;

/** The inset from the hem-width points to the guideline feet, fig. 2. Stated flat: 0.5 cm, as the one-pleat. */
export const HEM_GUIDE_INSET = 0.5;

/**
 * How far the hem-end perpendiculars run up before the seam bends away toward
 * the knee, fig. 2: "approximately 4 cm" — the book's own word, taken at
 * exactly 4, as the one-pleat; tailor-confirmed there.
 */
export const CUFF_STAND = 4.0;

/** The sideseam taper at the knee, fig. 2. Stated flat: 1 cm, as the one-pleat. */
export const KNEE_TAPER = 1.0;

/**
 * The back creaseline's relocation right of the front creaseline, back fig. 1:
 * range **1 cm to 1.5 cm**, same words as the one-pleat — but READ as **1.2**
 * from this draft's own fig. 1, where the one-pleat drew 1.0. Two independent
 * measurements agree: the centre tick sits 1.18 right of the front creaseline,
 * and the Bcw division tick sits 8.10 right — which is shift + (½ Tbtw − Bcw)
 * = shift + 6.90, so shift = 1.20. The artwork is this draft's own (its Ftw
 * and pleats are the two-pleat's), so its tick outvotes the sibling draft's
 * figure; flagged for the tailor with the slant knob, as a drawn-not-stated
 * pair that travel together.
 */
export const BACK_CREASE_SHIFT = 1.2;

/**
 * The raised point up the (traced front) sideseam that slants the centre back,
 * back fig. 1: range **2 cm to 3 cm**, same words as the one-pleat. READ as
 * 2.5 — the one-pleat's vector-settled value, and this draft's own fig. 1
 * draws its tick at 2.51 above the crotch line, so the two books' pages agree
 * for once. Still a genuine fit knob, flagged.
 */
export const CB_SLANT_RAISE = 2.5;

/** The parallel width added below the knee on both back edges, back fig. 1. Stated flat: 2 cm. */
export const BACK_LEG_ADD = 2.0;

/** The back inseam drafts this much shorter than the front's, back fig. 2. Stated flat: 0.7 cm. */
export const BACK_INSEAM_SHORTEN = 0.7;

/**
 * The addition when transferring the knee-to-sideseam distance up to the centre
 * back, back fig. 2: range **+ 0 cm to 1 cm**, same words as the one-pleat.
 * CARRIED at the one-pleat's read of 1.0 (drawn +0.94 there).
 */
export const CB_HEIGHT_ADD = 1.0;

/**
 * The two back waist darts, back fig. 3. READ, stated exactly: *"We calculated
 * the waist measurement in this example with 4.8 cm for two darts with 2 cm and
 * 2.8 cm intake"*; the diagram gives the lengths, 7.5 for the smaller (nearer
 * the sideseam, on ¼ of the waistline) and 10 for the larger (on ½). Both
 * darts deepen against the one-pleat's 2/7.5 and 2.5/9.5 — the two-pleat
 * front hands the back a wider waist to suppress.
 */
export const DART_SMALL = { intake: 2.0, length: 7.5 } as const;
export const DART_LARGE = { intake: 2.8, length: 10.0 } as const;
export const BACK_DART_TOTAL = DART_SMALL.intake + DART_LARGE.intake;

/**
 * Derive the chart's auxiliary measures from the body measures — the block's
 * shared derivation over this chapter's three eases; the transfer-length
 * chords the back resolves measure with are the block's too (`block.ts`).
 */
export function deriveTwoPleat(m: MullerMeasures): TwoPleatDerived {
  return deriveMullerBlock(m, { ftwEase: FTW_EASE, cwDeduction: CW_DEDUCTION, btwEase: BTW_EASE });
}

// -- the draft ----------------------------------------------------------------

export const TWO_PLEAT_TROUSER_POINTS: readonly PointDef[] = [
  // -- Front pattern, figs. 1–3 (Müller's "front" = this repo's topside) ------

  {
    id: 'A',
    part: 'topside',
    book: 'Draw a vertical and a horizontal line and mark point A at the intersection as shown in the illustration.',
    reading:
      'The origin, bottom-left: the hem end of the vertical construction line, which is the **side-seam side** — the one-pleat\'s A, identically.',
    resolve: () => at(0, 0),
  },
  {
    id: 'knee',
    part: 'topside',
    book: 'From point A, measure the following along the vertical line: knee height Kh …',
    reading:
      'Up the vertical from A by the knee height, Kh = ½ Is + 1/10 Is − 2 = 46.6: the **knee line**. Unchanged from the one-pleat.',
    resolve: (c) => up(c.p('A'), c.d.kneeHeight),
  },
  {
    id: 'crotch',
    part: 'topside',
    book: '… inseam length Is …',
    reading: 'Up the vertical from A by the inseam, 81: the **crotch line**. Unchanged from the one-pleat.',
    resolve: (c) => up(c.p('A'), c.m.inseam),
  },
  {
    id: 'waist',
    part: 'topside',
    book: '… side length Sl. Square out to the right from all points, resulting in the waistline, the crotch line and the knee line. The bottom line is the hemline.',
    reading: 'Up the vertical from A by the side length, 103: the **waistline**. Unchanged from the one-pleat.',
    resolve: (c) => up(c.p('A'), c.m.sideLength),
  },
  {
    id: 'hip',
    part: 'topside',
    book: 'Measure 1/10 of ½ hip girth plus 3 cm from the crotch line upwards and square out to the right for the hipline.',
    reading:
      'Up the vertical from the crotch line to the **hipline**, 8.1 at size 50 — the text formula, settled on the one-pleat (see HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG).',
    resolve: (c) => up(c.p('crotch'), c.d.hipRise),
  },
  {
    id: 'hipMid',
    part: 'topside',
    book: 'Mark the halfway point between the hipline and the crotch line.',
    reading:
      'On the vertical, midway between hipline and crotch line (y = 85.05 at size 50). The foot of the **hip curve** (fig. 3 draws it from here to the raised waistline) and the top the sideseam guideline aims at. The one-pleat\'s hipMid.',
    resolve: (c) => halfway(c.p('hip'), c.p('crotch')),
  },
  {
    id: 'ftw',
    part: 'topside',
    book: 'On the hipline, measure the front trouser width Ftw to the right and square up and down to the waistline and to the crotch line.',
    reading:
      'Right along the hipline by Ftw = ¼ Hg + 3.5 = 29.0 (chart figure; the +3.5 is ≈ half the 6.5 pleat intake, the sidebar\'s own rule). The perpendicular through here is the **front width line** — 2.5 further out than the one-pleat\'s 26.5, which is *the* difference this whole variation hangs off.',
    resolve: (c) => right(c.p('hip'), c.d.frontTrouserWidth),
  },
  {
    id: 'ftwCrotch',
    part: 'topside',
    book: '… and square up and down to the waistline and to the crotch line.',
    reading: 'The front width line\'s foot on the crotch line — the corner the crotch-curve construction hangs off (fig. 3 halves Fcw and transfers it up this perpendicular). The one-pleat\'s ftwCrotch.',
    resolve: (c) => at(c.p('ftw').x, c.p('crotch').y),
  },
  {
    id: 'cfWaist',
    part: 'topside',
    book: '… and square up and down to the waistline … Add 0.5 cm to the front trouser width on the hipline and draw the centre front to the waistline as shown in the illustration.',
    reading:
      'The front width line\'s top, on the waistline — and, per the drawing, the **top of the centre front**, exactly as the one-pleat: the C.F. runs from the widened hipline point up to this corner, leaning 0.5 over 13.9 of rise, and the waist curve is later drawn perpendicular to it.',
    resolve: (c) => at(c.p('ftw').x, c.p('waist').y),
  },
  {
    id: 'fcw',
    part: 'topside',
    book: 'Measure the front crotch width Fcw from the perpendicular line to the right.',
    reading:
      'Right along the hipline from the front width line by Fcw = 1/10 of ½ Hg + 1 = 6.1 (unchanged). Total front width is Ftw + Fcw = 35.1, against the one-pleat\'s 32.6.',
    resolve: (c) => right(c.p('ftw'), c.d.frontCrotchWidth),
  },
  {
    id: 'fork',
    part: 'topside',
    book: '(fig. 1 carries the front crotch width down to the crotch line; fig. 3\'s slanted guideline is drawn "to the front crotch point".)',
    reading: 'The front crotch width dropped to the crotch line: the **fork**. The one-pleat\'s fork, 2.5 further right with Ftw.',
    resolve: (c) => at(c.p('fcw').x, c.p('crotch').y),
  },
  {
    id: 'creaseWaist',
    part: 'topside',
    book: 'Divide the total front width in half and square up and down to the waistline and to the hemline. This perpendicular line is the front creaseline and the grainline.',
    reading:
      'Half of Ftw + Fcw = 17.55 from the vertical: the **front creaseline**, top end — the one-pleat\'s 16.3, moved out with the width. The first pleat sits astride it (see pleat1Cf).',
    resolve: (c) => at(c.p('fcw').x / 2, c.p('waist').y),
  },
  {
    id: 'creaseHem',
    part: 'topside',
    book: '… and square up and down to the waistline and to the hemline.',
    reading: 'The creaseline\'s foot on the hemline. The hem widths are set out either side of it.',
    resolve: (c) => at(c.p('fcw').x / 2, c.p('A').y),
  },
  {
    id: 'hemSide',
    part: 'topside',
    book: 'On the hemline, measure 1/4 of the hem width minus 1 cm from the front creaseline to the left and to the right and draw short perpendicular lines upwards.',
    reading:
      'Left of the creaseline on the hemline by ¼ Hw − 1 = 10: the **sideseam\'s hem corner**. Unchanged arithmetic — the pleat fullness dies out by the hem.',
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
      'Half a centimeter inside the hem corner: the **foot of the sideseam guideline**, which runs to the hip-curve midpoint — the one-pleat\'s reading of the same drawn guideline.',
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
      'The top of the sideseam\'s hem perpendicular, "approximately" 4 up — taken at exactly 4, tailor-confirmed (see CUFF_STAND), as the one-pleat.',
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
      'One centimeter inside the guideline crossing, toward the creaseline: the **sideseam\'s knee**. Same taper as the one-pleat.',
    resolve: (c) => right(c.p('kneeSideGuide'), KNEE_TAPER),
  },
  {
    id: 'kneeInseam',
    part: 'topside',
    book: 'Measure the distance from this point to the front creaseline and transfer this amount to the right for the position of the inseam.',
    reading:
      'The tapered knee mirrored about the creaseline: the **inseam\'s knee**. The knee comes out a shade under 26 at size 50 — wider than the one-pleat\'s 24.5, the pleat fullness carried down the leg.',
    resolve: (c) => at(c.p('fcw').x - c.p('kneeSide').x, c.p('knee').y),
  },
  {
    id: 'fcwHalf',
    part: 'topside',
    book: 'Divide the front crotch width on the hipline in half and transfer this amount upwards on the perpendicular line. Draw a slanted guideline from this point to the front crotch point.',
    reading:
      '½ Fcw = 3.05 up the front width line **from the crotch line** — the same sentence as the one-pleat\'s, and the transfer-arc reading settled there: the drawing sweeps the half-width from the crotch line up the perpendicular (the ½ ½ ticks sit on the crotch line span; this draft\'s fig. 3 draws the same arc). The slanted guideline from here to the fork is the crotch curve\'s mitre.',
    resolve: (c) => up(c.p('ftwCrotch'), c.d.frontCrotchWidth / 2),
  },
  {
    id: 'cfHip',
    part: 'topside',
    book: 'Add 0.5 cm to the front trouser width on the hipline and draw the centre front to the waistline as shown in the illustration.',
    reading:
      'Half a centimeter right of Ftw on the hipline: the **centre front at the hip**, 29.5 out. Same 0.5 lean as the one-pleat.',
    resolve: (c) => right(c.p('ftw'), 0.5),
  },
  {
    id: 'cfCrotch',
    part: 'topside',
    book: 'Extend the centre front line to the slanted line.',
    reading:
      'Where the C.F. line (cfWaist through cfHip, extended down) meets the slanted guideline (fcwHalf to fork): the **bottom of the straight C.F.**, where the crotch curve takes over — the one-pleat\'s cfCrotch.',
    resolve: (c) => {
      const dir = { x: c.p('cfHip').x - c.p('cfWaist').x, y: c.p('cfHip').y - c.p('cfWaist').y };
      return rayMeetsLine(c.p('cfWaist'), dir, c.p('fcwHalf'), c.p('fork'));
    },
  },
  {
    id: 'pleat1Cf',
    part: 'topside',
    book: 'Measure 0.5 cm from the front creaseline to the right and mark the 4-cm wide pleat as shown.',
    reading:
      'The first pleat\'s **CF-side edge**, 0.5 right of the creaseline on the waistline. Where the one-pleat\'s mouth ended *at* the creaseline, this one reaches 0.5 past it, so the fold does not ride exactly on the crease.',
    resolve: (c) => right(c.p('creaseWaist'), PLEAT_1_PAST_CREASE),
  },
  {
    id: 'pleat1Side',
    part: 'topside',
    book: '… and mark the 4-cm wide pleat as shown.',
    reading:
      'The first pleat\'s **sideseam-side edge**, 4 left of pleat1Cf — landing 3.5 left of the creaseline, exactly where the one-pleat\'s single mouth ended. The mouth folds on its halfway line, chevron notation as everywhere (`FoldSpec`\'s `pleat` kind).',
    resolve: (c) => left(c.p('pleat1Cf'), PLEAT_1_INTAKE),
  },
  {
    id: 'pleat2Cf',
    part: 'topside',
    book: 'Place the second pleat 3.5 cm away from the first one.',
    reading: 'The second pleat\'s **CF-side edge**, a 3.5 gap beyond the first mouth (7.0 left of the creaseline).',
    resolve: (c) => left(c.p('pleat1Side'), PLEAT_GAP),
  },
  {
    id: 'pleat2Side',
    part: 'topside',
    book: '(the second pleat\'s intake is not stated in the body text; the drawn mouth is labelled 2.5, and the waistband label\'s "+ 6.5 cm pleat intake" = 4 + 2.5 confirms it, as does the adaptation chapter\'s "second pleat … with 2.5 cm intake".)',
    reading:
      'The second pleat\'s **sideseam-side edge**, 2.5 further left (9.5 left of the creaseline). READ as the 6.5 total less the first pleat\'s 4 — three sources agree (see PLEAT_2_INTAKE).',
    resolve: (c) => left(c.p('pleat2Cf'), PLEAT_2_INTAKE),
  },
  {
    id: 'waistSide',
    part: 'topside',
    book: 'Waistband measurement: Measure 1/4 waist girth plus 6.5 cm pleat depth from the centre front to the left. The resulting intake should be no larger than 1 cm for a shallow hip curve.',
    reading:
      'Left from the centre front along the waistline by ¼ Wbg + 6.5 = 28.5. **No relocation term** — the one-pleat\'s "minus 1.5 cm for relocating the sideseam" (an open question there, read as optional and off) is simply absent from this draft\'s sentence, which corroborates that reading. The remaining 0.5 to the construction vertical is the sideseam intake the hip curve absorbs — inside the stated 1 cm cap. ("1/4 waist girth" in this body text is ¼ *waistband* girth: the fig. 2 label and the chart both say Wbg, and Müller keeps waist girth as a distinct measure this draft never takes.)',
    resolve: (c) => left(c.p('cfWaist'), c.m.waistband / 4 + PLEAT_INTAKE_TOTAL),
  },
  {
    id: 'waistSideRaised',
    part: 'topside',
    book: 'Raise the waistline 0.7 cm at the sideseam.',
    reading:
      'The sideseam\'s waist corner, 0.7 above the waistline — the one-pleat\'s raise, unchanged. The hip curve (from hipMid) and the waist curve (to cfWaist, perpendicular to the C.F.) meet here.',
    resolve: (c) => up(c.p('waistSide'), SIDE_WAIST_RAISE),
  },

  // -- Back pattern, figs. 1–3 (Müller's "back" = this repo's underside) ------
  //
  // Drafted ON A TRACED COPY of the front, exactly as the one-pleat — the same
  // words, three figures instead of six. Same frame reading throughout: the
  // back figures' full-height vertical is the *front* creaseline, the
  // relocated back centre a tick beside it.

  {
    id: 'bCreaseHip',
    part: 'underside',
    book: 'On the hipline, relocate the centre of the back trouser pattern 1 cm to 1.5 cm to the right for the back creaseline. The position of the back creaseline determines the location of the upper part of the back trouser pattern. Relocate the centre of the back trousers more for a straight back pattern or less for a more slanted centre back.',
    reading:
      'The **back creaseline** on the hipline: the front creaseline\'s x plus the relocation — READ as 1.2 off this draft\'s own fig. 1, a shade more than the one-pleat\'s 1.0 (see BACK_CREASE_SHIFT for the two agreeing measurements).',
    resolve: (c) => at(c.p('fcw').x / 2 + BACK_CREASE_SHIFT, c.p('hip').y),
  },
  {
    id: 'bKneeSide',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and the sideseam from the knee line to the hem.',
    reading:
      'The back sideseam\'s knee, 2 outside the front\'s — the plain parallel offset, with the frame reading that settled it on the one-pleat (the back leg stays symmetric about the *front* creaseline; docs/mistakes.md §21).',
    resolve: (c) => left(c.p('kneeSide'), BACK_LEG_ADD),
  },
  {
    id: 'bKneeInseam',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and the sideseam from the knee line to the hem.',
    reading: 'The back inseam\'s knee, 2 outside the front\'s on the other side.',
    resolve: (c) => right(c.p('kneeInseam'), BACK_LEG_ADD),
  },
  {
    id: 'bHemSide',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and the sideseam from the knee line to the hem.',
    reading: 'The back sideseam\'s hem corner, 2 outside the front\'s. Back hem 24 against the front\'s 20; together 44 = Hw, net.',
    resolve: (c) => left(c.p('hemSide'), BACK_LEG_ADD),
  },
  {
    id: 'bHemInseam',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and the sideseam from the knee line to the hem.',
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
      'Up the traced front sideseam from where it crosses the crotch line, by CB_SLANT_RAISE — CARRIED at the one-pleat\'s 2.5, and still the flagged fit knob. Müller\'s **seat angle control**, the third system\'s 19–20 line.',
    resolve: (c) => resolveCbRaised(c, CB_SLANT_RAISE),
  },
  {
    id: 'bTbtwSide',
    part: 'underside',
    book: 'Measure ½ of the total back trouser width Tbtw from the centre of the back pattern to the left and to the right.',
    reading:
      'Half of Tbtw = 22.3 left of the back creaseline on the hipline: the **sideseam end of the back hip span**, and the top the sideseam guideline (from bKneeSide) aims at.',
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
      'Bcw = 15.4 back left from the crotch end: the division between Btw and Bcw, 6.9 right of the back creaseline — and the **foot of the centre back**, per the frame reading settled on the one-pleat (the CB stands on this mark, not the outer ½ Tbtw end).',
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
    book: 'Extend the guideline for the sideseam upwards. Measure the front sideseam and transfer this length to the guideline.',
    reading:
      'The front sideseam\'s above-knee length (chord-sum, see `frontSideSeamLength` — flagged as on the one-pleat) walked up the back sideseam guideline (bKneeSide toward bTbtwSide, extended past it). The back sideseam\'s working top.',
    resolve: (c) => along(c.p('bKneeSide'), c.p('bTbtwSide'), frontSideSeamLength(c)),
  },
  {
    id: 'bFork',
    part: 'underside',
    book: 'Transfer the front inseam length minus 0.7 cm to the back inseam.',
    reading:
      'The front inseam\'s length less 0.7 walked up the back inseam guideline (bKneeInseam toward bTbtwCrotch): the **back fork**. The 0.7 is drafted shortness the make sews out by stretching, as on the one-pleat.',
    resolve: (c) => along(c.p('bKneeInseam'), c.p('bTbtwCrotch'), frontInseamLength(c) - BACK_INSEAM_SHORTEN),
  },
  {
    id: 'bCbTop',
    part: 'underside',
    book: 'Draw a guideline from the 2 cm to 3 cm raised point at the sideseam to the back crotch width and square up. The perpendicular line is the centre back. … Measure from the centre of the knee line to the new sideseam point on the guideline and transfer this measurement + 0 cm to 1 cm from the knee point upwards towards the centre back.',
    reading:
      'The **top of the centre back**: the CB stands on bBcw perpendicular to the slant guideline, and the top is where a tape from Pp of length Pp→bWaistSide plus CB_HEIGHT_ADD (CARRIED at +1) crosses it. "Verify that the angle at the centre back is almost perpendicular" — checked in the joins table.',
    resolve: (c) => resolveCbTop(c, CB_HEIGHT_ADD),
  },
  {
    id: 'bWaistMark',
    part: 'underside',
    book: 'Waist measurement: Measure the waistline on the front pattern minus the front pleats and transfer this measurement along the guideline to the right. From this point measure ½ waistband girth plus dart intake for 1 to 2 waist darts to the left (depending on the shape of the seat). The remaining amount should be 1 cm to 1.5 cm for a well shaped sideseam. We calculated the waist measurement in this example with 4.8 cm for two darts with 2 cm and 2.8 cm intake.',
    reading:
      'The **back waist\'s sideseam corner**, on the waistline (the line through bWaistSide and bCbTop): ½ Wbg + 4.8 of dart intake, less the front\'s share — the front waist minus **both pleats**, 6.5 ("minus the front pleats", plural, where the one-pleat said "minus the front pleat"). The remainder out to bWaistSide is the book\'s 1–1.5 diagnostic, printed in the table.',
    resolve: (c) => resolveBackWaistMark(c, BACK_DART_TOTAL, PLEAT_INTAKE_TOTAL),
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
      'The smaller dart\'s tip, 7.5 down its centre line, perpendicular to the waistline as drawn. Intake 2 (see DART_SMALL) — the one figure of the pair the two-pleat leaves unchanged.',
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
    reading: 'The larger dart\'s tip, 10 down perpendicular to the waistline. Intake 2.8 (see DART_LARGE) — deepened from the one-pleat\'s 2.5/9.5.',
    resolve: (c) => resolveDartTip(c, 'dartBigCentre', DART_LARGE.length),
  },
];

export type TwoPleatTrouserPoints = GenericDraftPoints<TwoPleatTrouserPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftTwoPleatTrousers(m: MullerMeasures): { points: TwoPleatTrouserPoints; d: TwoPleatDerived } {
  const d = deriveTwoPleat(m);
  const points = resolvePoints(TWO_PLEAT_TROUSER_POINTS, m, d, 'draftTwoPleatTrousers');
  return { points, d };
}

export { validateMuller };
