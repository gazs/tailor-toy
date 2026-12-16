/**
 * The Double-Breasted Reefer Jacket — MTOC Vol. I, Diagram 16, pp. 98–100 — as a
 * table of points **derived from the lounge jacket's**.
 *
 * ---------------------------------------------------------------------------
 * THE BOOK SAYS IT IS A VARIATION, SO THE CODE IS ONE
 * ---------------------------------------------------------------------------
 * p. 98: *"Construction is exactly the same as that of the lounge jacket draft, with
 * the exception of the fronts. Similar measures may be used and the two scales
 * applied."* And the instructions open: *"Proceed in the same way as for the lounge,
 * as far as the centre line, 22–30–31."*
 *
 * So this table is `JACKET_POINTS` with the fronts swapped — `variantDefs` in
 * `engine.ts` is that sentence as code. Everything the lounge and the reefer share has **one**
 * record, in `loungeJacket.ts`; correcting a misreading of pp. 95–97 corrects both
 * drafts. What this file holds is the exception: the overlap (P), the reefer's own
 * 35, the steeper gorge (H at ¾in), the bold lapel, and the double-breasted front
 * edge. `npm run draft:table:reefer` prints the merged table.
 *
 * What p. 98 also carries, none of it geometry the pattern cuts:
 *
 * - *"A little additional length may be an improvement—say, ¾″ to 1″."* Style, and it
 *   lives in the measures: pass `fullLength` ¾–1in longer. Nothing here hardcodes it.
 * - *"The cuffs carry one, three or four buttons"* — the sleeve's affair.
 * - *"An outside breast pocket (welted) is usual in this type of jacket."* Diagram 16
 *   does not draw it, and neither does this draft.
 * - p. 100's NOTE ON WAIST SUPPRESSION: the suppression at B and 33 *"may be taken as
 *   the maximum amount for present-day style"* — a reading note on the shared
 *   machinery, recorded in the source README.
 *
 * ---------------------------------------------------------------------------
 * READING THE PLATE — DIAGRAM 16 MEASURES TRUE, LIKE ITS CHAPTER-MATE
 * ---------------------------------------------------------------------------
 * Same chapter, same engraver's habits as Diagram 15. Against a frame from the chest
 * line's own construction (21→22 is 8in on the shared construction, drawn 924 px at
 * 600 dpi → 115.6 px/in): 23 from 21 reads 3.56in against 3½ stated, 22→P reads
 * 3.70in against the 3¾ read here, and the waist line sits 7.76in below the chest
 * line against 7¾ constructed. The one span that reads short is 20→21 (2.03in
 * against 2¼) — the same mid-chest compression Diagram 15 shows at the same place.
 * So, as on the lounge: a drawn distance on this plate is evidence, anything inside
 * ~0.2in is agreement, and the style figures below were measured rather than styled.
 * The full span table is in `docs/sources/mtoc/reefer-jacket/README.md`.
 *
 * Those figures are on that one-span frame, 115.6 px/in on both axes. The committed frame,
 * `diagram-16-frame.json`, is an 18-landmark fit at **112.36 px/in across** and 115.56
 * down, and across it reads every span 2.9% longer: off the landmarks' own dots 21→22 is
 * 8.20in, 23 from 21 3.64, 22→P 3.81 and 20→21 2.10. The overlay uses the committed frame.
 *
 * ---------------------------------------------------------------------------
 * THE STACKED FRACTIONS ON p. 98 ARE BLOBS, AND HOW EACH WAS SETTLED
 * ---------------------------------------------------------------------------
 * p. 98 is set solid in both scans — every stacked fraction is an ink blob at any
 * magnification, the plus-fours' p. 73 problem again. Each figure below was settled
 * by glyph-shape comparison against p. 95's *legible* fractions (same typeface: a
 * "3" numerator is wide and round, a "1" is a thin stem; a "4" denominator keeps its
 * triangle, a "2" its flat foot), and then checked against the plate or the lounge's
 * own text where either had a vote. The readings, each flagged in its record:
 *
 * | figure | glyph says | corroborated by |
 * | --- | --- | --- |
 * | P from 22, **3¾″** | wide numerator, 4-denominator | plate draws 3.70in |
 * | buttons **5¼″** to 6″ apart | thin numerator, 4-denominator | plate: rows 2.54–2.63in off the centre line |
 * | 40 to H **¾″** instead of **½″** | wide, then thin | the lounge's own "H from 40 is ½″" |
 * | additional length **¾″** to 1″ | wide numerator | — (style, not drafted) |
 * | gorge dart opened about **¼″** | thin numerator, 4-denominator | plate draws the mouth 0.32in |
 */

import { deriveJacket, type JacketDerived, type JacketMeasures } from '../jacketMeasures';
import { at, down, left, rayMeetsLine, right } from '../bookGeometry';
import { resolvePoints, variantDefs } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { lapelEdgeBelly } from '../lapel';
import { mouthOnEdge } from '../pieces';
import { REEFER_JACKET_FIGURES } from './reeferJacketSeams';
import type { Point, Segment } from '../../geom/types';
import { BUTTON_DIAMETER, JACKET_POINTS, type JacketPointId } from './loungeJacket';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

/**
 * The lounge's ids, less the three that exist only for its single-breasted front —
 * 41 (the top button and crease-line foot), FW (the front edge at the waist) and FR
 * (where the cutaway starts rounding) — plus the reefer's two: P, the overlap, and
 * RF, where the crease line meets the front edge.
 *
 * 35, RD, LN, LP, H and M keep their ids and get reefer readings: same role, different
 * figure or construction, and keeping the id is what lets every shared seam recipe in
 * `loungeJacketSeams.ts` draw this draft unchanged.
 */
export type ReeferPointId = Exclude<JacketPointId, '41' | 'FW' | 'FR' | 'NP'> | 'P' | 'RF';

export type DraftCtx = GenericDraftCtx<ReeferPointId, JacketMeasures, JacketDerived>;
export type PointDef = GenericPointDef<ReeferPointId, JacketMeasures, JacketDerived>;
export type ReeferPoints = GenericDraftPoints<ReeferPointId>;

// -- figures the book states -------------------------------------------------

/**
 * *"P from 22 is 3¾″"* — the overlap of the double-breasted fronts, and the whole of
 * the front edge's position.
 *
 * **The fraction is a blob in both scans**; two things settle it as ¾. The numerator
 * glyph is wide and round where p. 98's other numerators split thin-vs-wide exactly
 * as p. 95's legible ¾s and ¼s do, and the plate draws 22→P at **3.70in** in a frame
 * where its worst span is 0.2in out — 3¼ and 3½ are 0.45in and 0.20in away, on the
 * wrong side of every other reading on the page. Flagged for the tailor all the same.
 *
 * The book's own caveat on the figure: *"(More or less can be allowed from centre
 * line to front edge, as desired.)"*
 */
export const OVERLAP = 3.75;

/**
 * *"…will locate the buttons at 5¼″ to 6″ apart, laterally."* The lower end of the
 * book's own range, half of it either side of the centre line. Blob glyph again —
 * thin numerator, 4-shaped denominator — and the plate draws its button row 2.54in
 * (waist) and 2.63in (below) off the centre line, which is 5¼'s half within the
 * plate's scatter and an inch short of 5½'s telling the other way.
 */
export const BUTTONS_APART = 5.25;

/** *"the centre button being placed just below the natural waist line"* — the ¼in is
 * this repo's reading of "just below", the same reading the lounge's darts take for
 * "a little above". */
export const CENTRE_BUTTON_BELOW_WAIST = 0.25;

/**
 * The row's vertical pitch: the drawn lower button sits **4.52in** below the centre
 * one, taken as 4½. Not in the text at all — plate only, flagged.
 */
export const BUTTON_PITCH = 4.5;

/**
 * The **show pair** — button-two-show-three: the top pair is above the roll and
 * decorative, and the plate flares it: drawn **3.89in** off the centre line (against
 * the rows' 2.6) and **3.07in below the chest line**, which is the lounge's own
 * top-button height. Encoded as drawn, 3⅞ out and 3 down; style, plate-only, flagged.
 */
export const SHOW_BUTTON_OUT = 3.875;
export const SHOW_BUTTON_BELOW_CHEST = 3;

/**
 * *"the gorge dart is opened about ¼″ in the reefer. This is the maximum amount of
 * opening"* — where the lounge's same dart is *"not opened—seamed only"*. The plate
 * draws the mouth 0.32in. See `reeferGorgeDart` in the annotations for how it is
 * marked.
 */
export const GORGE_DART_OPEN = 0.25;

// -- figures the plate settles, because the text does not ---------------------

/**
 * The front hang: how far below 35 the front edge runs on, so that the hem still
 * slopes down toward the front as the lounge's does.
 *
 * The reefer text stops at *"square down to 35"* and never restates the lounge's
 * *"35 from 31 is 1″"* — its 35 is a different point, on the bottom line at the
 * front edge. But the plate draws the hem sloping past M to end **1.13in below the
 * bottom line at the front edge**, which is the lounge's inch of front hang carried
 * out to the new front. Taken as the same 1in, from the most similar draft — its own
 * base — and flagged as carried, not read.
 */
export const FRONT_HANG = 1;

/**
 * The **jets**, both together, on the pocket p. 98 says this jacket carries: *"the
 * pockets are jetted only—no flaps being attached in this case."*
 *
 * The tailor's figure: *"for a welt, they are normally 1/4 thick each"* — so half an
 * inch of jets together. The page states no fraction, and Diagram 16 agrees with the
 * tailor: where the lounge's plate draws a flap, this one draws a long narrow rectangle
 * with the mouth down the middle of it, and measured through at five stations it runs
 * 0.41in deep at the back of the mouth and 0.47in at the front, the mouth halving it
 * each time.
 *
 * The mouth's length and direction are the lounge's — `POCKET_MOUTH`, parallel to the
 * hem — and the plate agrees, drawing 6.59in of it.
 */
export const JETS = 0.5;

/**
 * The four figures the reefer's **lapel** hangs off — the lounge's four in the same
 * places, at this page's own numbers. Style, measured off the plate, and sliders in the
 * viewer; see `loungeJacket.ts#LOUNGE_LAPEL_FIGURES`.
 *
 * The model description is the only thing the page says about them: the lapel is
 * *"fairly bold in design"*, which is these numbers against the lounge's (3.3, 2.65) for
 * the notch and no lounge counterpart at all for the peak — a notched lapel puts its
 * point below the notch, and this one puts it above.
 */
export const REEFER_LAPEL_FIGURES: readonly SeamFigure[] = [
  {
    key: 'notchRun',
    label: 'the notch, in front of 24',
    value: 5.93,
    min: 2,
    max: 8,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate. Much further out than the lounge\'s 3.3 — the "fairly bold" lapel of the model description, in one number',
  },
  {
    key: 'notchDrop',
    label: 'the notch, below 24',
    value: 3.91,
    // 2.2 and not lower: the reefer's gorge is hollowed to the tailor's depth off the
    // 24-LN chord, and above about 2.13in of drop that hollow cannot be built without the
    // run inflecting. The range is what the construction allows, not what looks tidy.
    min: 2.2,
    max: 6,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate, against the lounge\'s 2.65. The gorge still arrives along the book\'s own square at H; only where it stops has moved',
  },
  {
    key: 'peakRun',
    label: 'the peak, in front of 24',
    value: 7.85,
    min: 4,
    max: 10,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate at 7.86in. The peak stands 0.40in behind the P vertical — the line RF and P share, the front edge below the roll — so it comes within half an inch of the front edge\'s own line',
  },
  {
    key: 'peakDrop',
    label: 'the peak, below 24',
    value: 1.8,
    min: 0,
    max: 4,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate. Above the notch, which is what makes this lapel peaked rather than notched',
  },
];


/**
 * The **lapel peak**, as an offset from 24 — the point of the reefer's bold lapel,
 * and the top of the front edge. Style, measured off the plate: drawn 7.86in forward
 * of 24 and 1.80in below it. The peak stands 0.40in behind the P vertical, the line the
 * front edge hangs on below the roll.
 */


/**
 * The **notch** — the step between collar and lapel, where the gorge ends. Style,
 * measured off the plate: 5.93in forward of 24, 3.91in below it. Much further down
 * and out than the lounge's (3.3, 2.65), which is the *"fairly bold in design"* of
 * the model description made into two numbers. The gorge's arrival there is still
 * the book's own square at H — that construction is shared, only H's offset moved.
 */


// -- the table ---------------------------------------------------------------

export const REEFER_POINTS: readonly PointDef[] = variantDefs<
  ReeferPointId,
  JacketPointId,
  JacketMeasures,
  JacketDerived
>(
  JACKET_POINTS,
  {
    // The single-breasted front's own points. 41 is the lounge's top button and
    // crease foot — the reefer's buttons are the rows below and its crease foot is RF.
    // FW pinned the front edge 1½in out at the waist — the reefer's is 3¾in out at P.
    // FR knotted the cutaway — the reefer has no cutaway; its corner is square at RD.
    // RD is dropped here and reborn by insertion after 35: the reefer's M needs the
    // hem line F→RD, so RD must resolve before M, where the lounge resolved it last.
    // ...and NP, the single-breasted notch: the tailor's 1⅝in rule is for an SB front.
    // A reefer's notch is the bold corner its own plate draws, which is LN.
    drop: ['41', 'FW', 'FR', 'RD', 'NP'],

    insertAfter: {
      // The centre line's record ends the shared construction; the reefer's own first
      // point follows it, as it does on the page.
      '31': [
        {
          id: 'P',
          part: 'forepart',
          book: 'P from 22 is 3¾"; square down to 35. This will give a moderate overlap to the fronts and will locate the buttons at 5¼" to 6" apart, laterally. (More or less can be allowed from centre line to front edge, as desired.)',
          reading:
            'The **overlap**, on the chest line 3¾in in front of the centre line — the whole of the double-breasted front in one figure, and the front edge is its vertical. The fraction is a blob in both scans, read as ¾ by glyph shape and by the plate, which draws 3.70in; see `OVERLAP`. The plate\'s drawn edge leaves this vertical above the waist — the lapel\'s making-up round — and returns to it at RF.',
          resolve: (c) => right(c.p('22'), OVERLAP),
        },
      ],
      '35': [
        {
          id: 'RD',
          part: 'forepart',
          book: 'P from 22 is 3¾"; square down to 35.',
          reading:
            'The **front bottom corner**, where the front edge meets the hem — `FRONT_HANG` below 35, on the P vertical. The text never restates the lounge\'s inch of front hang; the plate draws 1.13in of it at the front edge, so the lounge\'s 1in is **carried**, from the most similar draft — this draft\'s own base — and flagged as carried rather than read. The hem is the straight line F → here, and unlike the lounge nothing rounds away above it: the reefer\'s front corner is square.',
          resolve: (c) => down(c.p('35'), FRONT_HANG),
        },
      ],
      N: [
        {
          id: 'RF',
          part: 'forepart',
          book: 'The model illustrated here has the button-two-show-three fronts, the centre button being placed just below the natural waist line.',
          reading:
            '**This repo\'s id, not the book\'s: the roll foot** — where the crease line meets the front edge, on the P vertical at the waist line. The crease line runs from N to here: a double-breasted lapel rolls to its centre button\'s height, and the plate draws exactly that — its front edge returns to the P vertical at the waist and its crease line, produced, meets the edge there. Below RF the front edge is plumb to the corner at RD.',
          resolve: (c) => at(c.p('P').x, c.p('2').y),
        },
      ],
    },

    replace: [
      {
        id: 'LB',
        part: 'forepart',
        book: 'The slight round made on the outer edge of the lapel is allowed there for making-up purposes.',
        reading:
          '**This repo\'s id, not the book\'s: the lapel edge\'s BELLY**, the fullest point of the round — the lounge\'s point on this draft\'s own chord, LP→RF rather than LP→41, and with this draft\'s own round (`lapelEdgeRound`, the tailor\'s 0.98in) rather than the lounge\'s. How far down the roll it sits is the one figure every English lapel here shares: `lapel.ts#LAPEL_EDGE_FIGURES`.',
        resolve: (c) =>
          lapelEdgeBelly(c.p('LP'), c.p('RF'), c.p('30'), figureIn(REEFER_JACKET_FIGURES, 'lapelEdgeRound', c.t), c.t),
      },
      {
        id: '35',
        part: 'forepart',
        book: 'P from 22 is 3¾"; square down to 35.',
        reading:
          'The bottom of the **P vertical**, on the bottom line — the reefer\'s own 35, a different point from the lounge\'s (which is 1in below 31 on the centre line). Like the lounge\'s it is a construction corner, not a point on the finished edge: the hem passes `FRONT_HANG` below it at RD.',
        resolve: (c) => at(c.p('P').x, c.p('4').y),
      },
      {
        id: 'M',
        part: 'forepart',
        book: '36 from 21 is ½"; square down to 37 and to M on the bottom edge.',
        reading:
          'The lounge\'s M, on the reefer\'s hem: where 36\'s vertical meets the **bottom edge**, which is the sloping line F → RD — the front hangs `FRONT_HANG` lower at the edge, so reading "bottom edge" as the level bottom line would put the pocket high, exactly as on the lounge.',
        resolve: (c) => rayMeetsLine(at(c.p('36').x, c.p('4').y), { x: 0, y: -1 }, c.p('F'), c.p('RD')),
      },
      {
        id: 'H',
        part: 'forepart',
        book: 'The amount of slope at the gorge from point 40 to the step of lapel is slightly greater than in the lounge; this is accomplished by making the distance from 40 to H ¾" instead of ½". It will be understood that this is a style feature which may be varied as taste suggests.',
        reading:
          'Three-quarters of an inch **toward the back** of 40, level with it — the lounge\'s H moved out a quarter inch, steepening the gorge. Both fractions are blobs; the ½ is corroborated by the lounge\'s own text ("H from 40 is ½″") and the ¾ by its wide numerator glyph and by "slightly greater". The square at H guiding the gorge is the lounge\'s construction, unchanged.',
        resolve: (c) => left(c.p('40'), 0.75),
      },
      {
        id: 'LN',
        part: 'forepart',
        book: 'NOTE: The lapels of reefers should not be too heavy-looking. It is not a good plan to make the gorge slope acute… too great a length of collar above the lapel peak is a bad style feature.',
        reading:
          '**This repo\'s id, not the book\'s: the notch** — the step between collar and lapel, where the gorge ends. Style, measured off the plate: 5.93in forward of 24 and 3.91in below it, against the lounge\'s 3.3 and 2.65 — the *"fairly bold"* lapel. The gorge still arrives along the book\'s square at H.',
        resolve: (c) => at(c.p('24').x + figureIn(REEFER_LAPEL_FIGURES, 'notchRun', c.t), c.p('24').y - figureIn(REEFER_LAPEL_FIGURES, 'notchDrop', c.t)),
      },
      {
        id: 'LP',
        part: 'forepart',
        book: 'The lapel is fairly bold in design…',
        reading:
          '**This repo\'s id, not the book\'s: the lapel peak**, the top of the front edge. Style, measured off the plate: 7.86in forward of 24, 1.80in below it — which stands it 0.40in behind the P vertical, the line RF and P share below the roll.',
        resolve: (c) => at(c.p('24').x + figureIn(REEFER_LAPEL_FIGURES, 'peakRun', c.t), c.p('24').y - figureIn(REEFER_LAPEL_FIGURES, 'peakDrop', c.t)),
      },
    ],
  },
  'REEFER_POINTS',
);

export interface DraftedReefer {
  readonly points: ReeferPoints;
  readonly d: JacketDerived;
}

export function draftReefer(m: JacketMeasures, t?: SeamTuning): DraftedReefer {
  const d = deriveJacket(m);
  return { points: resolvePoints(REEFER_POINTS, m, d, 'draftReefer', t), d };
}

// -- constructions the pieces and annotations share ---------------------------

/**
 * The **gorge dart, opened** — the reefer's one manipulation the lounge does not make.
 *
 * The lounge takes the same dart out *"not opened—seamed only"* and draws it as a
 * single line; the reefer opens it, and caps itself: *"opened about ¼″ … This is the
 * maximum amount of opening; if there is more, there is a tendency for the dart to
 * cause a rounded contour on the lapel crease edge."*
 *
 * Drawn as a lens on the gorge: the mouth sits on the 24→LN chord — the plate puts
 * its centre 0.61 of the way along, taken as 0.6 — opened `GORGE_DART_OPEN` along the
 * chord, with the tip 0.75in back of the mouth's centre and 3in below it (drawn 0.77
 * and 3.03). Style figures, plate-measured, flagged.
 */
export function reeferGorgeDart(
  p: ReeferPoints,
  gorgeRun: { start: Point; segments: readonly Segment[] },
): { mouthA: Point; mouthB: Point; tip: Point } {
  void p;
  // On the GORGE, not on the 24→LN chord: this gorge is hollowed more than an inch away
  // from that chord, so a mouth laid on the chord floats clear off the cloth. See
  // `pieces.ts#mouthOnEdge`, and `dinnerJacket.ts#gorgeDart` for where it was caught.
  const [mouthA, mouthB] = mouthOnEdge(gorgeRun, 0.6, GORGE_DART_OPEN);
  const centre = at((mouthA.x + mouthB.x) / 2, (mouthA.y + mouthB.y) / 2);
  return { mouthA, mouthB, tip: at(centre.x - 0.75, centre.y - 3) };
}

/**
 * The six buttons of the button-two-show-three front, on the drafted (button) side —
 * the mirror row is the buttonholes, `BUTTONS_APART` across the centre line, and the
 * plate does not draw it. Centre button just below the waist (the book), the lower
 * button a `BUTTON_PITCH` below it (the plate), the show button flared out above the
 * roll (the plate). All on the half-draft: three marks.
 */
export function reeferButtons(p: ReeferPoints): Point[] {
  const column = p['22'].x - BUTTONS_APART / 2;
  const centre = at(column, p['2'].y - CENTRE_BUTTON_BELOW_WAIST);
  return [
    at(p['22'].x - SHOW_BUTTON_OUT, p['1'].y - SHOW_BUTTON_BELOW_CHEST),
    centre,
    at(column, centre.y - BUTTON_PITCH),
  ];
}

/**
 * How much longer a buttonhole is cut than the button it takes: **⅛in**, the trade's
 * rule (the button's diameter plus its thickness). No book here states it — MTOC Vol. I
 * has no trimmings chapter, and Diagram 16 draws no buttonhole at all.
 */
export const BUTTONHOLE_ALLOWANCE = 1 / 8;

/**
 * The **buttonholes**: the same three marks mirrored across the centre line at 22, which
 * is where the mirrored forepart's buttons come when the fronts are lapped.
 *
 * Nothing on the plate: Diagram 16 draws the button row alone, and the holes are drawn
 * here so the double-breasted lap can be seen on one piece rather than imagined. The
 * mirror is exact — `BUTTONS_APART` is measured half either side of the centre line, so
 * a hole is the button's own reflection.
 *
 * Each is a horizontal slit with its **eye at the mark and the slit running back toward
 * the centre line**, `BUTTON_DIAMETER + BUTTONHOLE_ALLOWANCE` long: a fastened button
 * pulls to the end nearest the front edge, so that end carries the eye and the cut runs
 * inward from it. Drawn the other way the show pair's slit would run off the lapel,
 * which is its own check on the direction.
 */
export function reeferButtonholes(p: ReeferPoints): (readonly [Point, Point])[] {
  const length = BUTTON_DIAMETER + BUTTONHOLE_ALLOWANCE;
  return reeferButtons(p).map((b) => {
    const eye = at(2 * p['22'].x - b.x, b.y);
    return [eye, at(eye.x - length, eye.y)] as const;
  });
}
