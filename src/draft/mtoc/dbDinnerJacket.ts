/**
 * The D.B. Dinner Jacket — MTOC Vol. I, Diagram 22, Section A, pp. 116–117 — as a table
 * of points **derived from the S.B. dinner jacket's**, which is itself derived from the
 * lounge's.
 *
 * ---------------------------------------------------------------------------
 * THE BOOK SAYS IT IS A VARIATION OF A VARIATION, SO THE CODE IS ONE
 * ---------------------------------------------------------------------------
 * p. 117: *"This shows the forepart of a typical D.B. Dinner Jacket. It is constructed by
 * the same system as that used for the previous draft, its back section being produced
 * exactly as that of the single-breasted model. Differences in the drafting of the
 * forepart are as follows:"* — and then seven sentences. So this table is `DINNER_POINTS`
 * with those seven swapped in (`engine.ts#variantDefs`), and everything the page does not
 * name has one record, in `dinnerJacket.ts` or behind it in `loungeJacket.ts`. The plate
 * draws the forepart only, with the back torn off at the side seam, which is the drawing
 * agreeing with the sentence. The page is transcribed whole in
 * `docs/sources/mtoc/db-shawl-dinner-jackets/README.md`.
 *
 * The differences from the S.B. dinner jacket, all of them:
 *
 * | | S.B. (Diagram 21) | D.B. (Section A) |
 * | --- | --- | --- |
 * | 40 from 24 | ⅙ working + ½ | **⅙ working + 1** |
 * | L from 40 | ⅙ working + 1 | **⅓ working − 1** |
 * | the overlap | none — 41 is 1″ out from the centre line | **X, 3½″ in front of 30** on the waist line, *"varied according to the extent of overlap required"* |
 * | 41 | 1″ out, ¾″ **above** the waist | **2½″ below X**, on X's vertical — the roll foot and the fastening button's level |
 * | N | the lounge's 1⅛″ | **1″** from 24, stated here |
 * | the buttons | one link button | **button-one-show-two**: a fastening pair 5½″ apart at 41's level, a show pair *"roughly the same amount"* above and ¾–1″ further out |
 * | the front below the roll | a cutaway | **plumb** down X's vertical to Z, 1″ below the bottom line |
 * | the hem | F → 35, the round leaving it | F → 35 → **Z**, with the right forepart's dash line from 35 to ¼″ above Z |
 * | 34 | the lounge's | *"may be located according to the amount of contour wanted at the hips"* — the lounge's is kept |
 *
 * The gorge's shape, the lapel's peak, the under-arm dart with W, P for the extending
 * dart, the pocket, the darts, both scyes, both side seams: the S.B. dinner jacket's,
 * point by point.
 *
 * ---------------------------------------------------------------------------
 * DIAGRAM 22, SECTION A, AND ITS FRAME
 * ---------------------------------------------------------------------------
 * A construction-line frame, not a landmark fit — four verticals the book fixes (20's, the
 * 23–24 line, the centre line, the X–41–Y–Z line) and four levels (24, 40, the chest line,
 * the waist line): **76.49 px/in across and 79.2 down**, worst station 0.19in. The bottom
 * line is left out of it on purpose: it is drawn 12.68in below the waist where the page's
 * 29½″ coat puts it 13.25 — 0.57in high, where Diagram 21 draws its own 0.34in high.
 * A reduced plate at three-quarters of Diagram 21's scale, so **inside ~0.25in is
 * agreement here**.
 */

import type { Point } from '../../geom/types';
import { deriveJacket, type JacketDerived, type JacketMeasures } from '../jacketMeasures';
import { at, down, right } from '../bookGeometry';
import { resolvePoints, variantDefs } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { lapelEdgeBelly } from '../lapel';
import { DB_DINNER_JACKET_FIGURES } from './dbDinnerJacketSeams';
import { DINNER_EXAMPLE_MEASURES, DINNER_POINTS, type DinnerPointId } from './dinnerJacket';
import { BUTTON_DIAMETER } from './loungeJacket';
import { BUTTONHOLE_ALLOWANCE } from './reeferJacket';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

/**
 * The S.B. dinner jacket's ids, less its cutaway's two knots — FR and RD, which a
 * double-breasted front has no use for: below the roll it is a plumb line — plus the
 * page's own three: X, the overlap; Y, where X's vertical meets the bottom line; Z, the
 * front bottom corner an inch below it.
 */
export type DbDinnerPointId = Exclude<DinnerPointId, 'FR' | 'RD'> | 'X' | 'Y' | 'Z';

export type DraftCtx = GenericDraftCtx<DbDinnerPointId, JacketMeasures, JacketDerived>;
export type PointDef = GenericPointDef<DbDinnerPointId, JacketMeasures, JacketDerived>;
export type DbDinnerPoints = GenericDraftPoints<DbDinnerPointId>;

// -- figures the book states -------------------------------------------------

/** *"X from 30 is 3½″. (This amount may be varied according to the extent of overlap required.)"* Drawn 3.45in. */
export const OVERLAP = 3.5;

/** *"41 from X is 2½″."* Down X's vertical; drawn 2.45in. */
export const ROLL_FOOT_BELOW_X = 2.5;

/** *"Mark N at 1″ from 24, for the collar-stand"* — where the lounge and the S.B. dinner jacket take 1⅛. Drawn 0.98in. */
export const COLLAR_STAND = 1;

/** *"The buttons are spaced about 5½″ laterally"* — half of it either side of the centre line. The fastening pair is drawn 5.44in apart. */
export const BUTTONS_APART = 5.5;

/**
 * *"…and roughly the same amount vertically"* — the show pair above the fastening pair.
 * Text wins: 5½. The plate draws the show button 5.0in above the fastening one.
 */
export const SHOW_BUTTON_UP = 5.5;

/**
 * *"but the non-fastening buttons are set out ¾″ to 1″ from the vertical, as indicated."*
 * The top of the book's range; the plate draws 1.24in. Flagged.
 */
export const SHOW_BUTTON_OUT = 1;

/** *"The dash line from 35 runs to a point ¼″ above Z and marks the contour of the right forepart"* */
export const RIGHT_FOREPART_ABOVE_Z = 0.25;

/** *"35 from 31 is 1″; Z from Y is the same."* */
export const FRONT_HANG = 1;

// -- figures the plate settles, because the text does not ---------------------

/**
 * The **lapel peak**, as an offset from 24 — style, measured off Section A: the peak stands
 * 6.9in in front of the drawn 24 and 1.28in below it; against the frame's own 23–24
 * station (drawn 0.19in back of the fit) it is 6.7 in front. Taken at 6¾ and 1.3.
 *
 * Between the S.B. dinner jacket's (5.79, 0.90) and the reefer's (7.85, 1.8): a peaked
 * lapel on a double-breasted roll, the top edge running UP from L to it. Style — the page
 * says nothing of the lapel but *"as indicated"*.
 */
export const DB_LAPEL_FIGURES: readonly SeamFigure[] = [
  {
    key: 'peakRun',
    label: 'the peak, in front of 24',
    value: 6.75,
    min: 4,
    max: 9,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off Section A: 6.9in in front of the drawn 24, 6.7 against the frame\'s 23-24 station. Between the S.B. dinner jacket\'s 5.79 and the reefer\'s 7.85',
  },
  {
    key: 'peakDrop',
    label: 'the peak, below 24',
    value: 1.3,
    min: 0,
    max: 4,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off Section A at 1.28in. Above L, which is what makes it peaked; the S.B. dinner jacket\'s is 0.9, the reefer\'s 1.8',
  },
];

// -- the table ---------------------------------------------------------------

/**
 * The four front points Section A states, typed at only the ids they touch so that the
 * shawl-collar front — *"X and 41 are located in the same way as in Section A"* — can
 * take the same records rather than re-quote the page.
 */
type SectionAFrontId = 'X' | '41' | 'N' | 'Y' | 'Z' | '30' | '24' | '4';
type SectionAFrontDef = GenericPointDef<SectionAFrontId, JacketMeasures, JacketDerived>;

export const SECTION_A_X: SectionAFrontDef = {
  id: 'X',
  part: 'forepart',
  book: 'X from 30 is 3½". (This amount may be varied according to the extent of overlap required.)',
  reading:
    'The **overlap** — on the waist line, 3½in in front of 30, the centre line. The whole of the double-breasted front in one figure, as the reefer\'s P is: the front edge below the roll is X\'s vertical. Drawn 3.45in in front of 30 on Section A and 3.45 on Section B. A quarter less than the reefer\'s 3¾.',
  resolve: (c) => right(c.p('30'), OVERLAP),
};

export const SECTION_A_41: SectionAFrontDef = {
  id: '41',
  part: 'forepart',
  book: '41 from X is 2½". Mark N at 1" from 24, for the collar-stand, and draw the crease line from N to 41. This arrangement will place the lower buttons about 1" above the pocket level.',
  reading:
    'The **roll foot** — 2½in below X, down X\'s vertical, so 2½in below the waist line and 3½in in front of the centre line. The crease line runs from N to here and the front edge is plumb below it; the fastening buttons sit at its level. Drawn 2.45in below X. Where the S.B. dinner jacket\'s 41 is ¾in ABOVE the waist and an inch out, this one is below it: a double-breasted roll ends at its fastening button, and the button is at the level the page puts *"about 1″ above the pocket level"* (drawn 0.7in above the drawn pocket, 1.7in above the lounge\'s construction of it).',
  resolve: (c) => down(c.p('X'), ROLL_FOOT_BELOW_X),
};

export const SECTION_A_N: SectionAFrontDef = {
  id: 'N',
  part: 'forepart',
  book: 'Mark N at 1" from 24, for the collar-stand, and draw the crease line from N to 41.',
  reading:
    'The head of the **crease line**, one inch in front of 24 and level with it — the lounge\'s direction, this page\'s figure. The lounge and the S.B. dinner jacket take 1⅛; Section A draws its N 0.98in from 24, which is the closest any plate in the chapter comes to its own collar-stand figure (Diagram 15 draws 1.22 dot to dot for 1⅛). Section B draws 1.41.',
  resolve: (c) => right(c.p('24'), COLLAR_STAND),
};

export const SECTION_A_Y: SectionAFrontDef = {
  id: 'Y',
  part: 'forepart',
  book: '35 from 31 is 1"; Z from Y is the same. Draw the bottom edge as shown.',
  reading:
    'Where X\'s vertical meets the **bottom line** — the front edge\'s construction corner, as 31 is the centre line\'s. Named by the page only as the point Z hangs from. Drawn on Section A at the drawn bottom line, which sits 0.57in high (see the module).',
  resolve: (c) => at(c.p('X').x, c.p('4').y),
};

export const SECTION_A_Z: SectionAFrontDef = {
  id: 'Z',
  part: 'forepart',
  book: '35 from 31 is 1"; Z from Y is the same. Draw the bottom edge as shown. The dash line from 35 runs to a point ¼" above Z and marks the contour of the right forepart, which is cut this way in order that it may be concealed by the left forepart when the garment is in wear.',
  reading:
    'The **front bottom corner** — 1in below Y on X\'s vertical, level with 35, so the hem runs F → 35 sloping (the lounge\'s line) and 35 → Z level. Drawn 1.21in below Y. The dash line from 35 to ¼in above Z is the RIGHT forepart\'s hem, cut a quarter shorter so that it hides under the left; it is marked on the piece and not cut. The reefer\'s corresponding corner was carried from the lounge\'s inch; this page states it.',
  resolve: (c) => down(c.p('Y'), FRONT_HANG),
};

export const DB_DINNER_POINTS: readonly PointDef[] = variantDefs<
  DbDinnerPointId,
  DinnerPointId,
  JacketMeasures,
  JacketDerived
>(
  DINNER_POINTS,
  {
    // The S.B. cutaway's two knots. Below the roll a double-breasted front is a line.
    drop: ['FR', 'RD'],

    insertAfter: {
      '30': [SECTION_A_X],
      '35': [SECTION_A_Y, SECTION_A_Z],
    },

    replace: [
      {
        id: '40',
        part: 'forepart',
        book: '40 from 24 is ⅙ working scale plus 1".',
        reading:
          'Down 23\'s vertical from 24 — 4in on the book\'s figures, half an inch lower than the S.B. dinner jacket\'s ⅙ working + ½. **Working** scale. Drawn 3.80in below 24. It carries L, level.',
        resolve: (c) => down(c.p('24'), c.d.workingScale / 6 + 1),
      },
      {
        id: 'L',
        part: 'forepart',
        book: 'L from 40 is ⅓ working scale less 1".',
        reading:
          'The **end of the gorge** and the foot of the lapel\'s top edge — 5in in front of 40, level with it: an inch further forward than the S.B. dinner jacket\'s L and half an inch lower, so the gorge is longer and the collar deeper. **Working** scale, a third of it where the S.B. takes a sixth. Drawn 5.13in in front of 40. On the book\'s 36in chest it stands an inch in front of the centre line.',
        resolve: (c) => right(c.p('40'), c.d.workingScale / 3 - 1),
      },
      SECTION_A_41,
      SECTION_A_N,
      {
        id: 'LB',
        part: 'forepart',
        book: 'Draw the crease line from N to 41.',
        reading:
          '**This repo\'s id, not the book\'s: the lapel edge\'s BELLY**, the fullest point of the making-up round, on this draft\'s own LP→41 chord with this draft\'s own round (`lapelEdgeRound`, read off Section A at 1.28in). Where along the roll it sits is the figure the English coats share: `lapel.ts#LAPEL_EDGE_FIGURES`.',
        resolve: (c) =>
          lapelEdgeBelly(c.p('LP'), c.p('41'), c.p('30'), figureIn(DB_DINNER_JACKET_FIGURES, 'lapelEdgeRound', c.t), c.t),
      },
      {
        id: 'LP',
        part: 'forepart',
        book: 'The buttons are spaced about 5½" laterally and roughly the same amount vertically; but the non-fastening buttons are set out ¾" to 1" from the vertical, as indicated.',
        reading:
          '**This repo\'s id, not the book\'s: the lapel PEAK**, where the lapel\'s top edge from L meets the front edge. Style, off the plate: 6¾in in front of 24 and 1.3in below it (`DB_LAPEL_FIGURES`). The page says nothing about the lapel\'s shape at all — the sentence quoted is the nearest it comes, and it is about the buttons.',
        resolve: (c) => at(c.p('24').x + figureIn(DB_LAPEL_FIGURES, 'peakRun', c.t), c.p('24').y - figureIn(DB_LAPEL_FIGURES, 'peakDrop', c.t)),
      },
    ],
  },
  'DB_DINNER_POINTS',
);

export interface DraftedDbDinner {
  readonly points: DbDinnerPoints;
  readonly d: JacketDerived;
}

export function draftDbDinner(m: JacketMeasures = DINNER_EXAMPLE_MEASURES, t?: SeamTuning): DraftedDbDinner {
  const d = deriveJacket(m);
  return { points: resolvePoints(DB_DINNER_POINTS, m, d, 'draftDbDinner', t), d };
}

// -- constructions the pieces and annotations share ---------------------------

/**
 * The **button-one-show-two** front, on the drafted (button) side: the fastening button at
 * 41's level, `BUTTONS_APART` across the centre line — half of it this side — and the
 * show button `SHOW_BUTTON_UP` above it and `SHOW_BUTTON_OUT` further out. The mirror row
 * is the buttonholes. Two marks on the half-draft, which is what Section A draws: two rings.
 *
 * p. 117's NOTE: *"The button-one-show-two style depicted in Section A … is the most
 * generally favoured style of front for double-breasted dinner jackets."*
 */
export function dbButtons(p: { '22': Point; '41': Point }): Point[] {
  const column = p['22'].x - BUTTONS_APART / 2;
  return [at(column - SHOW_BUTTON_OUT, p['41'].y + SHOW_BUTTON_UP), at(column, p['41'].y)];
}

/** The buttonholes: the two marks mirrored across the centre line, slit running back toward it — the reefer's construction. */
export function dbButtonholes(p: { '22': Point; '41': Point }): (readonly [Point, Point])[] {
  const length = BUTTON_DIAMETER + BUTTONHOLE_ALLOWANCE;
  return dbButtons(p).map((b) => {
    const eye = at(2 * p['22'].x - b.x, b.y);
    return [eye, at(eye.x - length, eye.y)] as const;
  });
}

/** The right forepart's hem, marked: 35 to ¼in above Z. */
export function rightForepartHem(p: { '35': Point; Z: Point }): readonly [Point, Point] {
  return [p['35'], at(p['Z'].x, p['Z'].y + RIGHT_FOREPART_ABOVE_Z)];
}
