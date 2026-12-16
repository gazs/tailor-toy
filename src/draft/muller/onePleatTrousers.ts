/**
 * The Basic Block: Trousers with 1 Pleat — Müller (Fundamentals Menswear),
 * pp. 13–18 — as a reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * Same shape as `cpg/normalTrousers.ts` and `mtoc/plainTopTrousers.ts`; those
 * headers explain the three fields. Two things are different here:
 *
 * - **The book is metric and the draft is net.** Every figure below is in
 *   centimeters, drafting space is cm, and no seam allowance is drawn in —
 *   see `mullerMeasures.ts`.
 * - **Müller names lines, not points.** CPG and MTOC number every point;
 *   Müller's instructions are narrative ("Taper the sideseam 1 cm at the
 *   kneeline"), so the ids here are descriptive names rather than the book's
 *   own numerals. The `book:` field still carries the instruction verbatim.
 *   Where a point plays the same structural role as one in the English drafts,
 *   the reading says which — that correspondence is what makes a reading
 *   checkable across systems.
 *
 * `npm run draft:table:one-pleat` prints it.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here, in **cm**.
 *
 * The origin is the book's starting point **A**, at the foot of the vertical
 * construction line — the hem end of the side-seam side, so the whole draft
 * lies at positive x (the fork extends right) and positive y. This matches the
 * book's own frame: A bottom-left, everything measured up and to the right.
 *
 * Heights, for orientation (size 50):
 *
 *     waistline . . . Sl            103.0
 *     hipline . . . . Is + 8.1       89.1   (see block.ts HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG)
 *     crotch line . . Is             81.0
 *     knee line . . . Kh             46.6
 *     hemline . . . . A               0.0
 *
 * ---------------------------------------------------------------------------
 * THE DRAWING IS EVIDENCE HERE
 * ---------------------------------------------------------------------------
 * Unlike the English engravings, this book's figures are drawn at an exact
 * stated 1:6 (book p. 12), and they measure true — body rise, knee height, Ftw
 * and the creaseline all land dead-on. So where the text gives a range, the
 * drawn value is a legitimate reading of "as shown", and where text and drawing
 * conflict, the conflict is recorded and flagged rather than resolved quietly.
 * `docs/sources/muller/one-pleat-trousers/README.md` § "What the 1:6 drawings
 * say" has every measurement referenced below.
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

export type OnePleatTrouserPointId =
  // front (Müller: "front pattern"; this repo's topside)
  | 'A' | 'knee' | 'crotch' | 'waist' | 'hip' | 'hipMid'
  | 'ftw' | 'ftwCrotch' | 'cfWaist' | 'fcw' | 'fork'
  | 'creaseWaist' | 'creaseHem'
  | 'hemSide' | 'hemInseam' | 'hemSideGuide' | 'hemInseamGuide'
  | 'cuffSide' | 'cuffInseam'
  | 'kneeSideGuide' | 'kneeSide' | 'kneeInseam'
  | 'fcwHalf' | 'cfHip' | 'cfCrotch'
  | 'pleat' | 'waistSide' | 'waistSideRaised'
  // back (Müller: "back pattern"; this repo's underside)
  | 'bCreaseHip' | 'bKneeSide' | 'bKneeInseam' | 'bHemSide' | 'bHemInseam'
  | 'bCuffSide' | 'bCuffInseam'
  | 'bCbRaised' | 'bTbtwSide' | 'bTbtwCrotch' | 'bBcw'
  | 'Pp' | 'bWaistSide' | 'bFork' | 'bCbTop' | 'bWaistMark'
  | 'dartSmallCentre' | 'dartSmallTip' | 'dartBigCentre' | 'dartBigTip';

/**
 * The auxiliary measures this draft derives, chart p. 15 — Müller's counterpart
 * to the English drafts' `Derived` ("each pattern has its own measurement
 * calculations", p. 7). The nine quantities are the block's
 * (`MullerBlockDerived`); this chapter's chart fills them as Br 22, Kh 46.6,
 * Ftw 26.5, Cw 21.5, Fcw 6.1, Bcw 15.4, Btw 29.0, Tbtw 44.4, hip rise 8.1.
 */
export type OnePleatDerived = MullerBlockDerived;

export type DraftCtx = GenericDraftCtx<OnePleatTrouserPointId, MullerMeasures, OnePleatDerived>;
export type PointDef = GenericPointDef<OnePleatTrouserPointId, MullerMeasures, OnePleatDerived>;

/** The book's own worked example: the size-50 measurement chart, p. 15. */
export const ONE_PLEAT_EXAMPLE_MEASURES: MullerMeasures = {
  waistband: 88,
  hip: 102,
  hem: 44,
  sideLength: 103,
  inseam: 81,
};

// ---------------------------------------------------------------------------
// JUDGEMENT CALLS — every range the book leaves open, and how it was closed.
// Each is READ (from the size-50 chart or the 1:6 drawing) or GUESSED, and says
// which. The ranges themselves are fit adjustments the book explains; a made-to-
// measure use of this draft would move them, so they are constants, not
// arithmetic buried in a resolve.
// ---------------------------------------------------------------------------

/**
 * Ftw = ¼ Hg **+ 0 cm to 1 cm**. READ: the chart's 26.5 = ¼·102 + 1, the top of
 * the range. The measurement chapter (p. 11) says the addition "is usually based
 * on the pleat depth", and this is the one-pleat draft.
 */
export const FTW_EASE = 1.0;

/**
 * Cw = ¼ Hg **− 4 cm to 5 cm**. READ: the chart's 21.5 = ¼·102 − 4. The book's
 * own fit note (p. 11): reduce the deduction for a full seat, increase it for
 * wide hips with a flat seat.
 */
export const CW_DEDUCTION = 4.0;

/**
 * Btw = ¼ Hg **+ 3 cm to 4 cm**. READ: the chart's 29.0 = ¼·102 + 3.5, the
 * middle of the range.
 */
export const BTW_EASE = 3.5;

/** The pleat depth at the front waist, fig. 3. Stated flat, no range: 3.5 cm. */
export const PLEAT_DEPTH = 3.5;

/**
 * How much of the front waist is given up to the back by relocating the
 * sideseam. **The text says 1.5; the drawing was made with 0. OPEN QUESTION.**
 *
 * Fig. 4: *"Measure 1/4 waistband girth Wbg plus 3.5 cm pleat depth minus
 * 1.5 cm for relocating the sideseam from the centre front to the left. The
 * resulting intake should be no larger than 1-1.5 cm for a shallow hip curve."*
 *
 * Applied literally, the −1.5 puts the front sideseam 2.5 cm inside the
 * construction vertical — violating the sentence's own 1–1.5 cm cap. The 1:6
 * drawing has the tick at exactly **1.0 cm**, i.e. ¼ Wbg + 3.5 with no
 * subtraction, and the back figure confirms it: its "transfer from front
 * pattern without pleat intake" span measures 22.0 = ¼ Wbg exactly. Read as:
 * the −1.5 is an optional relocation (front loses 1.5, back gains it — the
 * seam sits further forward) that the worked example does not take. Default 0,
 * as drawn.
 */
export const SIDESEAM_RELOCATION = 0;

/** The waistline raise at the sideseam, fig. 5. Stated flat: 0.7 cm. */
export const SIDE_WAIST_RAISE = 0.7;

/**
 * The inset from the hem-width points to the guideline feet, fig. 3. Stated
 * flat: 0.5 cm. It is what gives the leg its flare below the cuff stand — the
 * seam ends at the full hem width but the guideline to the knee starts 0.5 in.
 */
export const HEM_GUIDE_INSET = 0.5;

/**
 * How far the hem-end perpendiculars run up before the seam bends away toward
 * the knee, fig. 4: *"Lengthen the short perpendicular lines at the hemline to
 * approximately 4 cm. The sideseam and the inseam should be perpendicular to
 * the hem for a cuffed hem."* "Approximately" is the book's own word — taken
 * at exactly 4, CONFIRMED by the tailor (on the no-dart draft's identical
 * sentence: "4cm is fine").
 */
export const CUFF_STAND = 4.0;

/** The sideseam taper at the knee, fig. 4. Stated flat: 1 cm. */
export const KNEE_TAPER = 1.0;

/**
 * The back creaseline's relocation right of the front creaseline, back fig. 1:
 * range **1–1.5 cm**, "more for a straight back pattern or less for a more
 * slanted centre back … a greater increase for larger sizes". READ from the
 * drawing: fig. 2's centre tick measures +1.01 from the front creaseline (the
 * cleanest of the tick readings; fig. 1's cruder two-stroke read gave 1.1),
 * and the Pattern Adaptation vector figure concurs at 1.0.
 */
export const BACK_CREASE_SHIFT = 1.0;

/**
 * The raised point up the (traced front) sideseam that slants the centre back,
 * back fig. 1: range **2–3 cm** above the crotch line, "a larger amount for a
 * straight back pattern and a smaller amount for a more slanted centre back".
 *
 * READ as 2.5 from the Pattern Adaptation chapter's vector figure — the one
 * exactly-drawn value on the text-true hipline. The block raster's tick reads
 * 2.0, but that artwork carries the stale 7.2 hipline, and under the true
 * geometry a 2.0 raise leaves the book's own sideseam-remainder diagnostic at
 * 0.4 against "should be around 1 cm to 1.5 cm". At 2.5 the remainder comes
 * out 0.78 by chord arithmetic — and the chords understate the transferred
 * seam lengths by about 0.2, so the as-drawn construction lands at the bottom
 * of the stated range, with the waist meeting the centre back at 89.6°. A
 * genuine fit knob; flagged for the tailor together with the hipline, since
 * the two travel together.
 */
export const CB_SLANT_RAISE = 2.5;

/** The parallel width added below the knee on both back edges, back fig. 1. Stated flat: 2 cm. */
export const BACK_LEG_ADD = 2.0;

/** The back inseam drafts this much shorter than the front's, back fig. 4. Stated flat: 0.7 cm. */
export const BACK_INSEAM_SHORTEN = 0.7;

/**
 * The addition when transferring the knee-to-sideseam distance up to the centre
 * back, back fig. 4: range **plus 0 cm to 1 cm** — "the additional length
 * affects also the (seat) length of the trousers". READ from the drawing:
 * measures +0.94, i.e. the top of the range; taken as 1.0.
 */
export const CB_HEIGHT_ADD = 1.0;

/**
 * The two back waist darts, back figs. 5–6. READ, stated exactly: *"the waist
 * measurement is calculated with 4.5 cm for two darts with 2 cm and 2.5 cm
 * intake"*; the diagram gives the lengths, 7.5 for the smaller (nearer the
 * sideseam, on ¼ of the waistline) and 9.5 for the larger (on ½).
 */
export const DART_SMALL = { intake: 2.0, length: 7.5 } as const;
export const DART_LARGE = { intake: 2.5, length: 9.5 } as const;
export const BACK_DART_TOTAL = DART_SMALL.intake + DART_LARGE.intake;

/**
 * Derive the chart's auxiliary measures from the body measures — the block's
 * shared derivation over this chapter's three eases. The transfer lengths the
 * back resolves measure with (`frontSideSeamLength` and friends, chord-sum,
 * GUESSED and flagged — the drawn Pp→sideseam-top measures 61.40 against
 * 61.72 computed, within 0.3 cm erring long) are the block's too, in
 * `block.ts`.
 */
export function deriveOnePleat(m: MullerMeasures): OnePleatDerived {
  return deriveMullerBlock(m, { ftwEase: FTW_EASE, cwDeduction: CW_DEDUCTION, btwEase: BTW_EASE });
}

// -- the draft ----------------------------------------------------------------

export const ONE_PLEAT_TROUSER_POINTS: readonly PointDef[] = [
  // -- Front pattern, figs. 1–5 (Müller's "front" = this repo's topside) ------

  {
    id: 'A',
    part: 'topside',
    book: 'Draw a vertical and a horizontal line and mark the starting point A at the intersection as shown in the illustration.',
    reading:
      'The origin, bottom-left: the hem end of the vertical construction line, which is the **side-seam side** — so the whole draft lies up and to the right of it. The same frame as MTOC (main line at the side seam, origin at the bottom), against CPG which hangs its draft at the fly.',
    resolve: () => at(0, 0),
  },
  {
    id: 'knee',
    part: 'topside',
    book: 'From point A, measure the following along the vertical line: Knee height Kh …',
    reading:
      'Up the vertical from A by the knee height, Kh = ½ Is + 1/10 Is − 2 = 46.6: the **knee line**. Where the English drafts place the knee down from the fork ("half leg less 2in"), Müller computes a height up from the floor — same landmark, opposite reference.',
    resolve: (c) => up(c.p('A'), c.d.kneeHeight),
  },
  {
    id: 'crotch',
    part: 'topside',
    book: '… Inseam length Is …',
    reading:
      'Up the vertical from A by the inseam, 81: the **crotch line** — CPG/MTOC\'s fork line, reached the same way (leg length up from the bottom).',
    resolve: (c) => up(c.p('A'), c.m.inseam),
  },
  {
    id: 'waist',
    part: 'topside',
    book: '… Side length Sl. Square out to the right from all points, resulting in the waistline, the crotch line and the kneeline. The bottom line is the hemline.',
    reading:
      'Up the vertical from A by the side length, 103: the **waistline**. Sl − Is is the body rise, 22 — the same subtraction MTOC states for its own draft. Note there is no making-up addition here (CPG adds ½in to the side seam; Müller drafts net).',
    resolve: (c) => up(c.p('A'), c.m.sideLength),
  },
  {
    id: 'hip',
    part: 'topside',
    book: 'Measure 1/10 of ½ hip girth plus 3 cm from the crotch line upwards and square out to the right for the hipline.',
    reading:
      'Up the vertical from the crotch line to the **hipline**, 8.1 at size 50. The block chapter\'s raster figures draw this gap at 7.2, but the Pattern Adaptation chapter\'s vector figures draw exactly 8.11 with an unimpeachable frame — text and vector agree, so the text formula stands (see HIPLINE_ABOVE_CROTCH_OVER_TENTH_HG; the raster anomaly is still flagged for the tailor).',
    resolve: (c) => up(c.p('crotch'), c.d.hipRise),
  },
  {
    id: 'hipMid',
    part: 'topside',
    book: 'Mark the halfway point between the hipline and the crotch line.',
    reading:
      'On the vertical, midway between hipline and crotch line (y = 85.05 at size 50). The foot of the **hip curve** (fig. 5 draws it from here to the raised waistline) and the top the sideseam guideline aims at. Structurally CPG\'s seat line region — the widest of the side.',
    resolve: (c) => halfway(c.p('hip'), c.p('crotch')),
  },
  {
    id: 'ftw',
    part: 'topside',
    book: 'On the hipline, measure the front trouser width Ftw to the right and square up to the waistline and down to the crotch line.',
    reading:
      'Right along the hipline by Ftw = ¼ Hg + 1 = 26.5 (chart figure; the +1 is the top of the stated +0..1 range). The perpendicular through here is the **front width line** — the CF region\'s construction vertical. Confirmed at exactly 26.5 on the 1:6 drawing.',
    resolve: (c) => right(c.p('hip'), c.d.frontTrouserWidth),
  },
  {
    id: 'ftwCrotch',
    part: 'topside',
    book: '… and square up to the waistline and down to the crotch line.',
    reading: 'The front width line\'s foot on the crotch line — the corner the crotch-curve construction hangs off (fig. 4 halves Fcw and transfers it up this perpendicular).',
    resolve: (c) => at(c.p('ftw').x, c.p('crotch').y),
  },
  {
    id: 'cfWaist',
    part: 'topside',
    book: '… and square up to the waistline … Add 0.5 cm to the front trouser width on the hipline and draw the centre front to the waistline as shown in the illustration.',
    reading:
      'The front width line\'s top, on the waistline — and, per the drawing, also the **top of the centre front**: fig. 3\'s C.F. runs from the widened hipline point up to this corner (the drawn waistline ends exactly at the perpendicular, measured to ±0.04 cm). So the CF leans 0.5 cm over 13.9 cm of rise. The waist curve is later drawn perpendicular to it — Müller stating outright the mirror-join rule this repo derived for the fly seam.',
    resolve: (c) => at(c.p('ftw').x, c.p('waist').y),
  },
  {
    id: 'fcw',
    part: 'topside',
    book: 'Measure the front crotch width Fcw from the perpendicular line to the right.',
    reading:
      'Right along the hipline from the front width line by Fcw = 1/10 of ½ Hg + 1 = 6.1. Total front width is Ftw + Fcw = 32.6. Marked on the hipline (the dashed box in fig. 2 carries it down to the crotch line).',
    resolve: (c) => right(c.p('ftw'), c.d.frontCrotchWidth),
  },
  {
    id: 'fork',
    part: 'topside',
    book: '(fig. 2 carries the front crotch width down to the crotch line; fig. 4\'s slanted guideline is drawn "to the front crotch point".)',
    reading:
      'The front crotch width dropped to the crotch line: the **fork** — CPG Diagram 1\'s 9, MTOC\'s 5. The front crotch seam ends here and the inseam sets off down from here.',
    resolve: (c) => at(c.p('fcw').x, c.p('crotch').y),
  },
  {
    id: 'creaseWaist',
    part: 'topside',
    book: 'Divide the total front width in half and square up to the waistline and down to the hemline. This perpendicular line is the front creaseline and the grainline.',
    reading:
      'Half of Ftw + Fcw = 16.3 from the vertical: the **front creaseline**, top end. Confirmed at exactly 16.3 on the 1:6 drawing. The English drafts\' leg centre (CPG\'s 4, MTOC\'s 3), except computed from the full front width including the crotch extension rather than from the fork line span.',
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
      'Left of the creaseline on the hemline by ¼ Hw − 1 = 10: the **sideseam\'s hem corner**. The −1 against the back\'s +2-below-knee is Müller\'s version of the English rule that the underside is cut wider than the topside — front hem 20, back hem 24, total 44 = Hw.',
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
      'Half a centimeter inside the hem corner: the **foot of the sideseam guideline**, which runs to the hip-curve midpoint (the drawing shows it reaching the vertical around the crotch/hip region; the exact top matters only below a millimetre at the knee, and hipMid is where the finished seam is headed). The 0.5 stays at the hem: the seam itself ends on hemSide, stands up the cuff, then follows the guideline — that is the flare.',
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
      'The top of the sideseam\'s hem perpendicular, "approximately" 4 up — taken at exactly 4, tailor-confirmed (see CUFF_STAND). The seam is vertical from hemSide to here, then bends away toward the knee: the cuff stand.',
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
    book: 'Taper the sideseam 1 cm at the kneeline.',
    reading:
      'Where the sideseam guideline (hemSideGuide up to hipMid) crosses the knee line — the point the taper is taken *from*. x = 3.07 at size 50.',
    resolve: (c) => onLineAtY(c.p('hemSideGuide'), c.p('hipMid'), c.p('knee').y),
  },
  {
    id: 'kneeSide',
    part: 'topside',
    book: 'Taper the sideseam 1 cm at the kneeline.',
    reading:
      'One centimeter inside the guideline crossing, toward the creaseline: the **sideseam\'s knee**. The taper is what makes the leg fall straight from knee to cuff instead of continuing the guideline\'s lean.',
    resolve: (c) => right(c.p('kneeSideGuide'), KNEE_TAPER),
  },
  {
    id: 'kneeInseam',
    part: 'topside',
    book: 'Measure the distance from this point to the front creaseline and transfer this amount to the right for the position of the inseam.',
    reading:
      'The tapered knee mirrored about the creaseline: the **inseam\'s knee**, making the knee symmetric about the crease (12.25 each side at size 50, front knee 24.5 against a 35 knee girth). The English drafts do the same by measuring ¼ knee either side of the leg centre.',
    resolve: (c) => at(c.p('fcw').x - c.p('kneeSide').x, c.p('knee').y),
  },
  {
    id: 'fcwHalf',
    part: 'topside',
    book: 'Divide the front crotch width on the hipline in half and transfer this amount upwards on the perpendicular line. Draw a slanted guideline from this point to the front crotch point.',
    reading:
      '½ Fcw = 3.05 up the front width line **from the crotch line** — the drawing\'s transfer arc unambiguously sweeps the half-width from the crotch line up the perpendicular (the ½ ½ ticks sit on the crotch line span). The slanted guideline from here to the fork is the crotch curve\'s mitre: the same 45°-flavoured construction CPG writes as "halve the angle at O" and MTOC as "halve the angle at 4", generalised to an unequal corner.',
    resolve: (c) => up(c.p('ftwCrotch'), c.d.frontCrotchWidth / 2),
  },
  {
    id: 'cfHip',
    part: 'topside',
    book: 'Add 0.5 cm to the front trouser width on the hipline and draw the centre front to the waistline as shown in the illustration.',
    reading:
      'Half a centimeter right of Ftw on the hipline: the **centre front at the hip**. The CF runs from cfWaist down through here — leaning out 0.5 over the waist-to-hip drop — and continues to the slanted guideline. Confirmed at ~27.0 on the drawing.',
    resolve: (c) => right(c.p('ftw'), 0.5),
  },
  {
    id: 'cfCrotch',
    part: 'topside',
    book: 'Extend the centre front line to the slanted line.',
    reading:
      'Where the CF line (cfWaist through cfHip, extended down) meets the slanted guideline (fcwHalf to fork): the **bottom of the straight CF**, where the crotch curve takes over. (27.19, 83.7) at size 50. Below here the front crotch seam is the fig. 5 "shallow curve for sufficient comfort" into the fork.',
    resolve: (c) => {
      const dir = { x: c.p('cfHip').x - c.p('cfWaist').x, y: c.p('cfHip').y - c.p('cfWaist').y };
      return rayMeetsLine(c.p('cfWaist'), dir, c.p('fcwHalf'), c.p('fork'));
    },
  },
  {
    id: 'pleat',
    part: 'topside',
    book: 'Measure 3.5 cm from the front creaseline to the left on the waistline for the pleat depth.',
    reading:
      'The pleat mouth\'s beginning, 3.5 left of the creaseline on the waistline. The pleat lies between here and creaseWaist, and folds on the **halfway line** — the figures draw the mouth as three lines, beginning, end and halfway fold, joined by chevrons (per the tailor, the system\'s pleat notation; `FoldSpec`\'s `pleat` kind reproduces it). Its 3.5 is inside the waist measure (fig. 4 measures ¼ Wbg **plus 3.5 pleat depth**).',
    resolve: (c) => left(c.p('creaseWaist'), PLEAT_DEPTH),
  },
  {
    id: 'waistSide',
    part: 'topside',
    book: 'Waistband measurement: Measure 1/4 waistband girth Wbg plus 3.5 cm pleat depth minus 1.5 cm for relocating the sideseam from the centre front to the left. The resulting intake should be no larger than 1-1.5 cm for a shallow hip curve.',
    reading:
      'Left from the centre front along the waistline by ¼ Wbg + pleat − relocation. **The −1.5 relocation is read as optional and OFF (see SIDESEAM_RELOCATION — open question)**: applied literally it lands 2.5 inside the vertical, breaking the sentence\'s own 1–1.5 cap, while the 1:6 drawing puts the tick at exactly 1.0 = ¼ Wbg + 3.5 with no subtraction, and the back\'s transfer span confirms the front was drawn that way. The gap from the construction vertical to here is the sideseam intake the hip curve absorbs.',
    resolve: (c) => left(c.p('cfWaist'), c.m.waistband / 4 + PLEAT_DEPTH - SIDESEAM_RELOCATION),
  },
  {
    id: 'waistSideRaised',
    part: 'topside',
    book: 'Raise the waistline 0.7 cm at the sideseam.',
    reading:
      'The sideseam\'s waist corner, 0.7 above the waistline. The raise keeps the side length over the hip\'s curve — the same reason CPG "springs" its side corner. The hip curve (from hipMid) and the waist curve (to cfWaist, perpendicular to the CF) meet here.',
    resolve: (c) => up(c.p('waistSide'), SIDE_WAIST_RAISE),
  },

  // -- Back pattern, figs. 1–6 (Müller's "back" = this repo's underside) ------
  //
  // Drafted ON A TRACED COPY of the front — the horizontals extended, widths
  // added parallel below the knee, and the seam lengths transferred from the
  // front's seams. Per the tailor this is the trade's own working method (the
  // English books cut the topside out and draw round it); Müller writes the
  // tracing step down. In this table the "traced copy" is simply the same
  // coordinate frame, so back points resolve off front points directly.

  {
    id: 'bCreaseHip',
    part: 'underside',
    book: 'On the hipline, relocate the centre of the back trouser pattern 1 – 1.5 cm to the right for the back creaseline. The position of the back creaseline determines the location of the upper part of the back trouser pattern. Relocate the centre of the back trousers more for a straight back pattern or less for a more slanted centre back.',
    reading:
      'The **back creaseline** on the hipline: the front creaseline\'s x plus the relocation, READ off the drawing as 1.0 (see BACK_CREASE_SHIFT). Everything wide in the back — the ½ Tbtw span — is measured from this centre.',
    resolve: (c) => at(c.p('fcw').x / 2 + BACK_CREASE_SHIFT, c.p('hip').y),
  },
  {
    id: 'bKneeSide',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and outseam from the knee line to the hem.',
    reading:
      'The back sideseam\'s knee, 2 outside the front\'s — the plain parallel offset, and the drawing confirms it once the back figures\' frame is read right: their full-height vertical is the **front** creaseline (fig. 2\'s ½ Tbtw ticks centre on a small tick 1.0 right of it, not on the vertical), and the drawn back knee measures ±14.22 about that vertical = front half-width + 2 in place. Mistaking that vertical for the relocated crease re-centres the leg on it, and an overlay anchored the same way agrees with the mistake; fig. 2\'s tick positions tell the two apart. The 2-a-side is Müller\'s statement of the English "underside cut wider" rule.',
    resolve: (c) => left(c.p('kneeSide'), BACK_LEG_ADD),
  },
  {
    id: 'bKneeInseam',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and outseam from the knee line to the hem.',
    reading: 'The back inseam\'s knee, 2 outside the front\'s on the other side — see bKneeSide for how the drawing\'s frame settles this.',
    resolve: (c) => right(c.p('kneeInseam'), BACK_LEG_ADD),
  },
  {
    id: 'bHemSide',
    part: 'underside',
    book: 'Add 2 cm parallel to the inseam and outseam from the knee line to the hem.',
    reading: 'The back sideseam\'s hem corner, 2 outside the front\'s. Back hem total 24 against the front\'s 20; together the hem width, 44 — still net, no seam terms.',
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
    book: 'From the crotchline, measure 2–3 cm upwards along the sideseam for the slant of the centre back seam. Measure a larger amount for a straight back pattern and a smaller amount for a more slanted centre back.',
    reading:
      'Up the traced front sideseam from where it crosses the crotch line, by CB_SLANT_RAISE — 2.5, the middle of the 2–3 range, read off the adaptation chapter\'s vector figure, where the book\'s own remainder and almost-perpendicular diagnostics land (see the constant\'s note). "Along the sideseam" is walked along the knee-to-hipMid guideline (the finished seam\'s hollow is a shade inside it; the difference here is under a millimetre). This is Müller\'s **seat angle control**: the same job as CPG\'s 19–20 line and MTOC\'s 21–L line — the memory rule "the seat angle line is in every trouser draft" holding for the third system in a row.',
    resolve: (c) => resolveCbRaised(c, CB_SLANT_RAISE),
  },
  {
    id: 'bTbtwSide',
    part: 'underside',
    book: 'Measure ½ of the total back trouser width Tbtw from the centre of the back pattern to the left and to the right.',
    reading:
      'Half of Tbtw = 22.2 left of the back creaseline on the hipline: the **sideseam end of the back hip span**, and the top the sideseam guideline (from bKneeSide) aims at.',
    resolve: (c) => left(c.p('bCreaseHip'), c.d.totalBackTrouserWidth / 2),
  },
  {
    id: 'bTbtwCrotch',
    part: 'underside',
    book: 'Measure ½ of the total back trouser width Tbtw from the centre of the back pattern to the left and to the right.',
    reading:
      'Half of Tbtw right of the back creaseline: the **crotch end of the span**, and — per the drawing\'s heavy guideline — the top the *inseam* guideline (from bKneeInseam) aims at, which is the line the fork transfer lands on.',
    resolve: (c) => right(c.p('bCreaseHip'), c.d.totalBackTrouserWidth / 2),
  },
  {
    id: 'bBcw',
    part: 'underside',
    book: 'Measure the back crotch width Bcw back to the left. The remaining width at the hipline is the back trouser width.',
    reading:
      'Bcw = 15.4 back left from the crotch end: the **division between back trouser width and back crotch width**, 6.8 right of the back creaseline — and, per the drawing (measured 6.82), the **foot of the centre back**: fig. 3\'s "draw a guideline … to the back crotch width and square up" runs the guideline from the raised point to *this mark* and squares the CB up from it. (Not the outer ½ Tbtw end — the text is ambiguous, the drawing is not.)',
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
      'The front sideseam\'s above-knee length (see `frontSideSeamLength` — chord-sum, flagged) walked up the back sideseam guideline (bKneeSide toward bTbtwSide, extended past it). The back sideseam\'s working top. Lands at (−7.3, 103.2) at size 50; the drawn figure agrees to 0.3.',
    resolve: (c) => along(c.p('bKneeSide'), c.p('bTbtwSide'), frontSideSeamLength(c)),
  },
  {
    id: 'bFork',
    part: 'underside',
    book: 'Transfer the front inseam length minus 0.7 cm to the back inseam.',
    reading:
      'The front inseam\'s length less 0.7 walked up the back inseam guideline (bKneeInseam toward bTbtwCrotch): the **back fork**, landing just below the crotch line as the diagram shows. The 0.7 is drafted shortness the make sews out by stretching the back inseam — the one place the two inseams are *meant* to measure differently, where the English drafts aim for equality.',
    resolve: (c) => along(c.p('bKneeInseam'), c.p('bTbtwCrotch'), frontInseamLength(c) - BACK_INSEAM_SHORTEN),
  },
  {
    id: 'bCbTop',
    part: 'underside',
    book: 'The perpendicular line is the centre back. … Measure from the centre of the knee line to the new sideseam point on the guideline and transfer this measurement plus 0 cm to 1 cm from the knee point upwards towards the centre back.',
    reading:
      'The **top of the centre back**. The CB line stands on bBcw, perpendicular to the slant guideline (bCbRaised→bBcw); the top is where a tape from Pp of length Pp→bWaistSide plus CB_HEIGHT_ADD (READ as +1, drawn +0.94) crosses it. Adding more raises the seat length; the book notes it also tunes the waist-to-CB angle, which comes out 89.6° at size 50 — the "almost perpendicular" fig. 5 asks to check, and the mirror-join squareness the seat seam wants.',
    resolve: (c) => resolveCbTop(c, CB_HEIGHT_ADD),
  },
  {
    id: 'bWaistMark',
    part: 'underside',
    book: 'Draw the waistline from the sideseam to the centre back and extend it to the right. Check if the angle at the centre back is almost perpendicular. Waist measurement: Measure the waistline on the front pattern minus the front pleat and transfer this measurement along the guideline to the right. From this point measure ½ waistband girth Wbg plus dart intake for 1 to 2 waist darts to the left (depending on the shape of the seat). The remaining amount should be around 1 cm to 1.5 cm for a well shaped sideseam.',
    reading:
      'The **back waist\'s sideseam corner**, on the waistline (the line through bWaistSide and bCbTop): ½ Wbg + 4.5 of dart intake, less the front\'s share (front waist minus pleat), back from the centre back. Comes to 26.5 from bCbTop at size 50, leaving 0.78 to bWaistSide by chords — the chords understate the transferred seam lengths by about 0.2, so the as-drawn construction lands at the bottom of the book\'s "around 1 to 1.5", and the drawn remainder measures ≈1.0. The two-dart, 4.5 cm reading is the text\'s own worked choice.',
    resolve: (c) => resolveBackWaistMark(c, BACK_DART_TOTAL, PLEAT_DEPTH),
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
    book: 'Construct the darts with the specified length and intake.',
    reading:
      'The smaller dart\'s tip, 7.5 down its centre line — "square down" read as perpendicular to the waistline, which is what the diagram draws (the darts lean with the waist, not with the vertical). Intake 2 (see DART_SMALL).',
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
    book: 'Construct the darts with the specified length and intake.',
    reading: 'The larger dart\'s tip, 9.5 down perpendicular to the waistline. Intake 2.5 (see DART_LARGE).',
    resolve: (c) => resolveDartTip(c, 'dartBigCentre', DART_LARGE.length),
  },
];

export type OnePleatTrouserPoints = GenericDraftPoints<OnePleatTrouserPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftOnePleatTrousers(m: MullerMeasures): { points: OnePleatTrouserPoints; d: OnePleatDerived } {
  const d = deriveOnePleat(m);
  const points = resolvePoints(ONE_PLEAT_TROUSER_POINTS, m, d, 'draftOnePleatTrousers');
  return { points, d };
}

export { validateMuller };
