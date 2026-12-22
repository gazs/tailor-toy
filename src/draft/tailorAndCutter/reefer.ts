/**
 * The **Tailor & Cutter's D.B. Reefer**, 15 April 1938, p. 404 — the point table.
 *
 * > Reduced Model — **D.B. Reefer** — Button One · Show Two — as illustration on cover
 * > *Diagram indicates system of construction* — Breast Size 36 — Scale 18
 *
 * ---------------------------------------------------------------------------
 * THE `book:` FIELDS ARE LABELS OFF A DRAWING, NOT SENTENCES
 * ---------------------------------------------------------------------------
 * Every other draft in this repo quotes prose. **This page has none.** What is quoted
 * below is what is written on the diagram itself — `⅙ SC + ⅜ →`, `½ SC − ¼ ↑`,
 * `Back Shoulder − ¼` — arrow and all, because the arrow is half the instruction: it is
 * the only thing on the page that says which way a figure is applied and which dot it
 * ends on. Where a `book:` field is empty the drawing states no figure there and the
 * coordinate is measured off the plate through `plate-frame.json`; every one of those
 * says so in its `reading:`, and they are listed on the module's `open`.
 *
 * **Where the page writes no figure, `book:` records what it does put there** — a drawn
 * dot, a drawn corner — in square brackets. On this page the mark IS the instruction, and
 * a bracketed `book:` is the signal that the `reading:` below it is a measurement off the
 * plate rather than a transcription of anything.
 *
 * The plate earns that: fitted from seven of its own construction lines it is right to
 * **0.02in**, 38.72 px/in across against 38.82 down. So on this page a drawn span is
 * evidence — the class of thing Müller's vector figures are, and the class CPG's and
 * MTOC's engravings are explicitly not. See `docs/sources/tailor-and-cutter/README.md`.
 *
 * ---------------------------------------------------------------------------
 * THREE RULERS
 * ---------------------------------------------------------------------------
 * `Breast` = 36, `SC` = 18, `SCYE` = 18½ — see `reeferMeasures.ts`. Below, `B` is the
 * breast and `s` the scale, and no formula mixes them by accident: each `book:` field
 * carries the page's own word.
 *
 * ---------------------------------------------------------------------------
 * THE DRAFT BUILDS DOWNWARD
 * ---------------------------------------------------------------------------
 * `O` is the top of the back construction line, so every depth below it is negative and
 * the back neck point at `NP` is the one point above the top line.
 */

import { BREAST_WELT_HEIGHT } from '../pockets';
import type { Point } from '../../geom/types';
import { resolvePoints, type PointDef as GenericPointDef } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { lapelEdgeBelly } from '../lapel';
import {
  REEFER_EXAMPLE_MEASURES,
  reeferDerived,
  type ReeferDerived,
  type ReeferMeasures,
} from './reeferMeasures';

export type ReeferPointId =
  // the frame, down the centre back
  | 'O' | 'BC' | 'WC' | 'KC' | 'HC'
  // the back
  | 'NW' | 'NP' | 'SL' | 'SU' | 'SP' | 'SN' | 'UA' | 'BU' | 'BX'
  | 'WB' | 'WK' | 'KB' | 'HB' | 'HK'
  // the forepart
  | 'FZ' | 'FU' | 'FP' | 'SB' | 'FA' | 'SZ' | 'NV' | 'NF' | 'FS'
  | 'CF' | 'GE' | 'GN' | 'LP' | 'LB' | 'FE' | 'EW' | 'BF' | 'EH'
  | 'FB' | 'FW' | 'FK' | 'FH'
  // the two waist darts, marked and not cut
  | 'D1T' | 'D1A' | 'D1B' | 'D1P'
  | 'D2T' | 'D2A' | 'D2B' | 'D2P'
  // the lapel dart, on the gorge
  | 'LD1' | 'LD2' | 'LDP'
  // the two pockets
  | 'PK1' | 'PK2'
  | 'CP1' | 'CP2' | 'CP3' | 'CP4'
  // "Button One · Show Two" — two buttons, one buttonhole
  | 'B1' | 'B2' | 'H1' | 'H2';

type PointDef = GenericPointDef<ReeferPointId, ReeferMeasures, ReeferDerived>;
export type ReeferPoints = Record<ReeferPointId, Point>;

const at = (x: number, y: number): Point => ({ x, y });

// ---------------------------------------------------------------------------
// WHAT THE DRAWING SETTLES AND THE LABELS DO NOT
// ---------------------------------------------------------------------------
// Each of these is a span read off the committed frame, to the hundredth of an inch, at a
// place where the page writes no figure. They are not guesses in the sense CLAUDE.md
// means — the plate measures true — but they are not the page's words either, so they are
// named here rather than buried in a resolve, and they are on the module's `open` list.

/** The back's shoulder point stands ¾in in front of the back side line. Drawn 0.72. */
const BACK_SHOULDER_STEP = 0.75;

/** And ½in above the shoulder line — the page's own `½″`, drawn 0.52. */
const BACK_SHOULDER_RISE = 0.5;

/**
 * The underarm, and **the two horizontals the plate draws there are OUTLINE**.
 *
 * Traced row by row through the committed frame the drawing is unambiguous. At 6.96 below
 * the top line a level run goes from the `2″` dot on the back side line at 8.03 out to
 * **8.52**; a quarter of an inch lower, at 7.11, a second level run goes from **8.49** out
 * to 8.75, and the scye bottom springs from its far end. Between them the page's lone
 * `¼ ↓`, drawn 0.15.
 *
 * Both runs are the **armhole's own underarm**, one on each piece — the back's ½in and the
 * forepart's ¼in — and the two SIDE SEAMS both start where they end, at 8.5. That is what
 * makes the hole continuous across the stitching: the back's armhole arrives at `BU`
 * running level and the forepart's leaves `SB` running level, so there is no break in the
 * armhole at the seam at all. It is also the ¾in the page's own *"Scye Circumference
 * 18½″"* needs.
 *
 * The ¼in between the two is the wedge that drops the forepart's underarm below the
 * back's; it is not a gap in the hole.
 *
 * `UA` stays the page's construction point — the `2″` up the back side line — and the ½in
 * is squared out from it. `UA` and `SB` are where each piece's armhole meets its side
 * seam, and each carries the balance notch `reeferAnnotations.ts` marks.
 */
const UNDERARM_STEP = 0.5;
const UNDERARM_DROP = 0.25;
const UNDERARM_RUN = 0.25;

/**
 * Where the forepart's side seam runs back onto the back side line: **3.2in below the
 * breast line**, not at it.
 *
 * Followed off the plate the forepart's seam leaves `SB` at 8.49 and comes in gently —
 * 8.30 at the breast line, 8.18 at 10.06, 8.07 at 11.30, 8.03 at 11.81 — reaching 8.00 at
 * about 12.2 below the top line and staying there to the waist. A straight from `SB` to
 * that meeting sits within 0.03in of the drawn line the whole way.
 *
 * Cornered at the breast line instead, the whole ½in is spent in 1¾in of depth: the seam
 * arrives at `SB` 16° off plumb, the armhole breaks 57.6° crossing the stitching and the
 * piece grows an acute spike. Read this way it arrives at 5.5°.
 */
const FOREPART_SIDE_MEETS = 3.2;

/**
 * The armhole's lowest point, off the plate at 11.45 across and 9.05 down: a twentieth below
 * the breast line, and 0.635 of the way from `FA` to `FZ` (8.75 and 13.00 at the page's 36).
 * Kept as that ratio and that drop, so it moves with the size.
 */
const SCYE_LOWEST_ACROSS = 0.635;
const SCYE_LOWEST_BELOW = 0.05;

/**
 * The two hem corners, and **which seam ends at which**.
 *
 * Below the waist the two side seams **cross**, as a jacket's do: the back's swings out
 * over the seat and the forepart's swings back, and the skirt opens between them. Traced
 * row by row off the frame the two branches are unmistakable once they are followed by
 * their slopes rather than by their positions — above the crossing one runs 7.01 → 7.07
 * at +0.02 an inch and the other 7.94 → 7.23 at −0.23, and below it one runs 7.12 → 7.31
 * at +0.06 and the other 6.97 → 6.41 at −0.18. Gentle continues into gentle and steep into
 * steep, so **`WK` runs on to the skirt at 7.27 and the hem at 7.38, and `FW` to 6.32 and
 * 6.07.** They touch at 21.4 below the top line.
 *
 * So the back's hem corner is the FRONT one and the forepart's the back one, and both sit
 * on the one drawn hem line: level from the centre back out to about 6.5 and then falling
 * away toward the front edge.
 */
const BACK_HEM = 7.38;
const BACK_HEM_DROP = 0.16;
const FRONT_HEM = 6.09;

/** The front hem corner falls 1in below the full-length line the back's hem sits on. Drawn 1.00. */
const FRONT_EDGE_DROP = 1.0;

/** Where the lapel's break meets the front edge. Drawn 18.80 below the top line. */
const BREAK_DEPTH = 18.8;

/** The lapel point, off the plate: 23.68 across, 0.63 below the top line. */
const LAPEL_POINT = at(23.7, -0.65);

/**
 * The notch — the corner the gorge turns at, out and down from the gorge end.
 *
 * **The corner the plate draws, not the tailor's 1⅝in rule**: that rule is for a
 * single-breasted lapel, and `lapel.ts#NOTCH_FROM_LAPEL_EDGE` says so. Drawn 0.62 out and
 * 0.19 down.
 */
const NOTCH_OUT = 0.6;
const NOTCH_DOWN = 0.2;

/**
 * The two waist darts: where each stands, how far it runs up, and how far down.
 *
 * Traced leg by leg off the committed frame, the back dart's two legs are still apart at
 * 13.9 below the top line and its ink runs out at **10.25**; the front dart's at
 * **11.65**. The plate draws both points on the hip pocket's mouth, at 19.21. Drafted,
 * both stop at 19.1, short of the drafted mouth, which is 19.24 at the back dart and 19.44
 * at the front one — on the open list.
 */
const DART_ONE_AT = 11.26;
const DART_TWO_AT = 16.14;
const DART_TOP = 10.25;
const DART_TWO_TOP = 11.65;
const DART_POINT = 19.1;

/**
 * **"Button One · Show Two"** — and the page means it exactly.
 *
 * Two buttons are drawn and **one** buttonhole: both buttons stand behind the front
 * construction line on the one drafted forepart, and the single bar is on the front edge
 * at the lower button's height. So the coat shows two and fastens at one, which is what
 * the title says. Mirroring the row to make a second pair would draw a *button two*.
 */
const BUTTON_ONE = { depth: 19.26, from: 3.04 };
const BUTTON_TWO = { depth: 14.78, from: 3.52 };

/** That one buttonhole, off the plate: a bar 0.92in long, its ends measured from `CF`. */
const BUTTONHOLE = { depth: 19.31, from: 2.79, to: 3.71 };

/**
 * The **lapel dart**, off the plate: a long thin V hanging from the gorge near its end.
 *
 * Its mouth stands on the gorge 19.98 to 20.26, and **its point is where the drawn line
 * stops, at (19.24, 6.92)** — four inches down, not the two the legs' own convergence
 * suggests. That is the tailor's reading, and the plate carries it: the back leg is drawn
 * the whole way, 20.00 at 3.05 through 19.63 at 5.01 to a blunt end at 19.24, and a
 * straight from the mouth to that end IS that leg, slope for slope.
 *
 * What the drawing does not do is close the front leg on it. Traced row by row the gap
 * between the two legs shuts at about 5.7 — 0.26in at 3.16, 0.145 at 3.98, 0.07 at 5.01 —
 * and past there only one line goes on. So the front leg is drawn a shade steep at the top
 * and runs into the back leg early; drafted to the same point it sits 0.06in inside its own
 * ink at 5.2, which is a hand's width of pencil. On the module's `open` list.
 *
 * MTOC's Diagram 15 describes the same dart in the same place — *"a small dart is taken
 * out, as shown; it is not opened — seamed only"* — and this page says nothing at all, so
 * it is MARKED here and not cut out of the gorge.
 */
const LAPEL_DART_BACK = at(19.98, -2.98);
const LAPEL_DART_FRONT = at(20.26, -3.09);
const LAPEL_DART_POINT = at(19.24, -6.92);

/**
 * The **hip pocket**, and what `FU` is for.
 *
 * The page squares a line down from `FU` — the circle ½in in front of the front of scye —
 * and the mouth's drawn centre sits on it to a hundredth: ends at 10.31 and 16.78, centre
 * **13.55**, against `FU` at 13.53. So the mouth is 6½in — the trade's own length, and
 * 6.47 drawn — centred on that vertical, sloping a quarter of an inch down toward the
 * front. Both waist darts run into it.
 *
 * No flap and no jets: the page draws the mouth and a serif at each end, and states no
 * depth. Nothing is invented here.
 */
const HIP_POCKET_MOUTH = 6.5;
const HIP_POCKET_BACK_DEPTH = 19.2;
const HIP_POCKET_FRONT_DEPTH = 19.47;

/**
 * The **chest pocket** — a welt, drawn as the finished rectangle and not as a mouth.
 *
 * Off the plate: back edge plumb from (14.15, 8.65) to (14.15, 9.32), front edge plumb
 * from (18.61, 9.18) to (18.61, 9.90). A 4½in mouth (4.46 drawn) sloping 0.53 down toward
 * the front, and the welt 0.70 deep. Its drawn centre, 16.38, is a tenth off the neck
 * vertical at `NV`; the page writes `⅙ + ½` inside it, which is that vertical's own figure.
 */
const CHEST_WELT_BACK = at(14.15, -8.65);
const CHEST_WELT_FRONT = at(18.61, -9.18);
const CHEST_WELT_DEPTH = BREAST_WELT_HEIGHT;

/**
 * The buttons the plate draws, as circles: 0.75in, 30 ligne. This page draws no diameter;
 * MTOC's lounge takes 32 ligne, 0.80in. On the open list.
 */
export const BUTTON_DIAMETER = 0.75;

/**
 * The lapel edge's round, and the only figure the **point table** itself needs.
 *
 * The roll runs eighteen inches from the point at `LP` to the break at `BF`, and the
 * plate draws it standing 0.78in off that chord at its fullest — measured at two heights,
 * 0.79 at 11.0 below the top line and 0.77 at 14.0. Where the fullness sits along the run
 * is `lapel.ts#LAPEL_EDGE_FIGURES`, which is the house rule shared by every coat here.
 */
export const REEFER_LAPEL_FIGURES: readonly SeamFigure[] = [
  {
    key: 'lapelEdgeRound',
    label: 'Lapel edge round',
    value: 0.78,
    min: 0.4,
    max: 1.1,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate at two heights, 0.79 and 0.77 off the chord from the lapel point to the break. This page states no figure for it, and it is the longest lapel roll in the repo',
  },
];

export const REEFER_POINTS: readonly PointDef[] = [
  // -- the frame ----------------------------------------------------------------
  {
    id: 'O',
    part: 'frame',
    book: '[the drawn target at the head of the back construction line]',
    reading:
      'The origin: the top of the back construction line, where the page draws its filled target. Every depth below it is negative.',
    resolve: () => at(0, 0),
  },
  {
    id: 'BC',
    part: 'frame',
    book: '½ SC ↓',
    reading:
      'The **breast line** — the depth of scye — half the scale below the top line. Drawn 8.94 against 9.00.',
    resolve: (c) => at(0, -c.d.scale / 2),
  },
  {
    id: 'WC',
    part: 'frame',
    book: 'Waist Length ↓',
    reading: 'The **waist line**. A measure, not a figure: the page draws a leader and no number. Drawn 16.45.',
    resolve: (c) => at(0, -c.m.waistLength),
  },
  {
    id: 'KC',
    part: 'frame',
    book: '9″ ↓',
    reading:
      'The **skirt line**, nine inches below the waist — the one horizontal on this page placed off another horizontal rather than off the top line. Drawn 8.99 below the waist.',
    resolve: (c) => at(0, c.p('WC').y - 9),
  },
  {
    id: 'HC',
    part: 'frame',
    book: 'Full Length ↓',
    reading: 'The **hem line**. The page\'s second leader-with-no-number. Drawn 28.50.',
    resolve: (c) => at(0, -c.m.fullLength),
  },

  // -- the back -----------------------------------------------------------------
  {
    id: 'NW',
    part: 'back',
    book: '⅙ SC + ⅜ →',
    reading:
      'The back neck, out along the top line. The drawn dot centroids at **3.37** against the figure\'s 3.375, and the page squares `NP` up from it.',
    resolve: (c) => at(c.d.scale / 6 + 0.375, 0),
  },
  {
    id: 'NP',
    part: 'back',
    book: '1″ ↑',
    reading: 'The back **neck point**, an inch above the top line. The one point on this draft above it. Drawn 0.84.',
    resolve: (c) => at(c.p('NW').x, 1),
  },
  {
    id: 'SL',
    part: 'back',
    book: '⅙ Breast + 2″ →',
    reading:
      'The **back side line**, where it crosses the shoulder line. The whole breast, not the scale: ⅙ of 36 plus 2 is 8, and the plate draws 8.00 exactly.',
    resolve: (c) => at(c.m.breast / 6 + 2, -c.d.scale / 8),
  },
  {
    id: 'SU',
    part: 'back',
    book: '½″',
    reading: 'Up the back side line from the shoulder line. Drawn 0.52.',
    resolve: (c) => at(c.p('SL').x, c.p('SL').y + BACK_SHOULDER_RISE),
  },
  {
    id: 'SP',
    part: 'back',
    book: '¾″',
    reading:
      'Out from there to the back **shoulder point**. Which of the pair is the rise and which the step out is read off the drawing rather than stated; the page writes the two figures side by side. Drawn 8.72 across, 1.62 down.',
    resolve: (c) => at(c.p('SU').x + BACK_SHOULDER_STEP, c.p('SU').y),
  },
  {
    id: 'SN',
    part: 'back',
    book: '¼ SC − ½ ↑',
    reading:
      'Up the back side line from the breast line — the point the back\'s scye is drawn through, where the plate puts a notch in the outline. Drawn 3.98 above the breast line against 4.00.',
    resolve: (c) => at(c.p('SL').x, c.p('BC').y + c.d.scale / 4 - 0.5),
  },
  {
    id: 'UA',
    part: 'back',
    book: '2″ ↑',
    reading:
      'Up the same line — where the back\'s armhole leaves the back side line and the level underarm run begins. Drawn 2.07 above the breast line, and the plate\'s level run starts on this dot at 8.03.',
    resolve: (c) => at(c.p('SL').x, c.p('BC').y + 2),
  },
  {
    id: 'BU',
    part: 'back',
    book: '[the far end of the level run the plate draws from the 2″ dot]',
    reading:
      'Half an inch forward of `UA`, level — the **back\'s underarm**, where its armhole ends and its side seam begins. The plate draws the run 8.03 to 8.52 at 6.96 below the top line, and the back\'s side seam leaves its far end for the waist.',
    resolve: (c) => at(c.p('UA').x + UNDERARM_STEP, c.p('UA').y),
  },
  {
    id: 'BX',
    part: 'back',
    book: '[a drawn dot where the back side line crosses the breast line]',
    reading:
      'The back side line at the breast line — the dot the page\'s `⅙ Breast + 2 ⇒` arrow ends on, drawn 7.98. Construction: neither side seam passes through it, the back\'s crossing the breast line at 8.18 and the forepart\'s at 8.30.',
    resolve: (c) => at(c.p('SL').x, c.p('BC').y),
  },
  {
    id: 'WB',
    part: 'back',
    book: '½″',
    reading:
      'The centre back seam at the waist, hollowed half an inch — the page hatches the amount rather than writing a rule for it. Drawn 0.51.',
    resolve: (c) => at(0.5, c.p('WC').y),
  },
  {
    id: 'HB',
    part: 'back',
    book: '½″',
    reading: 'And the same at the hem, so the seam runs plumb from the waist down. Drawn 0.61.',
    resolve: (c) => at(0.5, c.p('HC').y),
  },
  {
    id: 'FW',
    part: 'forepart',
    book: '[the back side line, produced]',
    reading:
      'The **forepart\'s side seam at the waist**, on the back side line produced straight down. The page states no figure for it; the plate draws it dead on 8.00, which is what makes the `1″` below a complete instruction.',
    resolve: (c) => at(c.p('SL').x, c.p('WC').y),
  },
  {
    id: 'WK',
    part: 'back',
    book: '1″',
    reading:
      'The back\'s side seam at the waist, an inch behind the forepart\'s. The page marks the gap, not the position, and the inch between them is the whole of this coat\'s side-seam suppression. Drawn 0.99, at 7.02.',
    resolve: (c) => at(c.p('FW').x - 1, c.p('WC').y),
  },
  {
    id: 'KB',
    part: 'back',
    book: '¾″',
    reading:
      'The **back\'s** side seam at the skirt line — and by now it is in FRONT of the forepart\'s, the two having crossed at 21.4. Three quarters of an inch behind the back side line, which is what the page\'s `¾″` measures there: 7.25 against **7.27** drawn.',
    resolve: (c) => at(c.p('SL').x - 0.75, c.p('KC').y),
  },
  {
    id: 'FK',
    part: 'forepart',
    book: '1″',
    reading:
      'And the **forepart\'s**, an inch behind it — the page repeats its `1″` at the skirt line, the other way round from the waist. 6.25 against **6.32** drawn.',
    resolve: (c) => at(c.p('KB').x - 1, c.p('KC').y),
  },
  {
    id: 'HK',
    part: 'back',
    book: '[the drawn hem corner]',
    reading:
      'The **back\'s** hem corner, on the drawn hem where its own side seam meets it. Off the plate — 7.38 across, 0.16 below the full-length line.',
    resolve: (c) => at(BACK_HEM, c.p('HC').y - BACK_HEM_DROP),
  },

  // -- the forepart --------------------------------------------------------------
  {
    id: 'FZ',
    part: 'forepart',
    book: '[a drawn circle on the breast line]',
    reading:
      'The **front of scye**, on the breast line. The page writes no figure here — 13.01 is drawn, which is ¼ SC + ½ forward of the back side line to within a hundredth, and ⅓ Breast + 1 from the centre back. Neither is printed; the first is drafted because the whole scye is stepped off the back side line.',
    resolve: (c) => at(c.p('SL').x + c.d.scale / 4 + 0.5, c.p('BC').y),
  },
  {
    id: 'FU',
    part: 'forepart',
    book: '½″',
    reading:
      'Forward of it on the breast line — the forepart\'s underarm station, the second of the two small circles the page draws there. Drawn 0.57.',
    resolve: (c) => at(c.p('FZ').x + 0.5, c.p('BC').y),
  },
  {
    id: 'FP',
    part: 'forepart',
    book: '1″',
    reading:
      'An inch above the front of scye — the **front pitch**, where the armhole\'s front run is drawn through. The page marks it with a cross. Drawn 1.05.',
    resolve: (c) => at(c.p('FZ').x, c.p('FZ').y + 1),
  },
  {
    id: 'SB',
    part: 'forepart',
    book: '¼ ↓',
    reading:
      'The **forepart\'s underarm**: a quarter below `BU`, on the same vertical — where its side seam ends and its own level run into the armhole begins. The page writes only the drop; the plate draws the seam top at 8.49 and 7.11 down, a quarter below the back\'s run at 6.96.',
    resolve: (c) => at(c.p('BU').x, c.p('BU').y - UNDERARM_DROP),
  },
  {
    id: 'FA',
    part: 'forepart',
    book: '[the far end of the level run the plate draws out of the forepart\'s underarm]',
    reading:
      'A quarter of an inch forward of `SB`, level — where the forepart\'s level underarm run ends and the scye bottom springs from it. The plate draws the run 8.49 to 8.75 at 7.11 below the top line, and the scye\'s ink leaves its far end diving at about 60°, so the corner here is the drawing\'s own.',
    resolve: (c) => at(c.p('SB').x + UNDERARM_RUN, c.p('SB').y),
  },
  {
    id: 'SZ',
    part: 'forepart',
    book: '[the drawn bottom of the armhole]',
    reading:
      'The **lowest point of the armhole**, off the plate — 11.45 across, 9.05 down, which is a twentieth of an inch below the breast line and 0.635 of the way from `FA` to `FZ`; drafted as that drop and that ratio, so it moves with the size. A curve at its own extremum runs level, and that tangent is what shapes both halves of the scye bottom without a figure between them.',
    resolve: (c) => at(c.p('FA').x + SCYE_LOWEST_ACROSS * (c.p('FZ').x - c.p('FA').x), c.p('BC').y - SCYE_LOWEST_BELOW),
  },
  {
    id: 'NV',
    part: 'forepart',
    book: '⅙ + ½ →',
    reading:
      'Forward of the front of scye, on the breast line — the vertical the forepart\'s neck point is squared up from. The page abbreviates the ruler away; read as ⅙ **SC** + ½, which lands at 16.51 against 16.59 drawn, where ⅙ Breast + ½ lands nowhere.',
    resolve: (c) => at(c.p('FZ').x + c.d.scale / 6 + 0.5, c.p('BC').y),
  },
  {
    id: 'NF',
    part: 'forepart',
    book: '½ SC − ¼ ↑',
    reading:
      'The forepart\'s **neck point**, up that vertical from the breast line. The tailor\'s own reading of this page. Drawn 8.81 up.',
    resolve: (c) => at(c.p('NV').x, c.p('BC').y + c.d.scale / 2 - 0.25),
  },
  {
    id: 'FS',
    part: 'forepart',
    book: 'Back Shoulder − ¼',
    reading:
      'The forepart\'s **shoulder end**, swung from the neck point onto the shoulder line — the back\'s shoulder seam less a quarter. Comes out at 11.07 where the plate draws 11.26.',
    resolve: (c) => {
      const back = Math.hypot(c.p('SP').x - c.p('NP').x, c.p('SP').y - c.p('NP').y);
      const y = c.p('SL').y;
      const drop = c.p('NF').y - y;
      const reach = back - 0.25;
      return at(c.p('NF').x - Math.sqrt(Math.max(reach * reach - drop * drop, 0)), y);
    },
  },
  {
    id: 'CF',
    part: 'forepart',
    book: '½ Breast + 2¾ ⇗',
    reading:
      'The **front construction line**, at the breast line. The whole breast again, and the plate draws 20.77 against 20.75 — one of the two spans that pin `Breast` to 36.',
    resolve: (c) => at(c.m.breast / 2 + 2.75, c.p('BC').y),
  },
  {
    id: 'GE',
    part: 'forepart',
    book: '⅓ SC + ¼ ↓',
    reading:
      'The **gorge end** on the front construction line, where the gorge stops and the lapel starts. The label reads ⅓ SC + ¼ — 6¼in — and the plate draws **3.17**, which is ⅙ SC + ¼ to within 0.08. Drafted at ⅙ SC + ¼ on the tailor\'s ruling: *"draw whatever is proportional to the diagram"*. The transcription stays open.',
    resolve: (c) => at(c.p('CF').x, -(c.d.scale / 6 + 0.25)),
  },
  {
    id: 'GN',
    part: 'forepart',
    book: '[the drawn corner]',
    reading:
      'The **notch** — the corner the drawn outline turns at, out and down from the gorge end. Off the plate. Not the 1⅝in rule, which is for a single-breasted lapel.',
    resolve: (c) => at(c.p('GE').x + NOTCH_OUT, c.p('GE').y - NOTCH_DOWN),
  },
  {
    id: 'LP',
    part: 'forepart',
    book: '[the drawn lapel point]',
    reading: 'The **lapel point**. Off the plate — 23.68 across, 0.63 below the top line. The page gives it no figure at all.',
    resolve: () => at(LAPEL_POINT.x, LAPEL_POINT.y),
  },
  {
    id: 'FE',
    part: 'forepart',
    book: '⅔ Breast + ¾ ⇒',
    reading:
      'The **front edge**, at the breast line. The second span that pins `Breast` to 36: ⅔ of 36 plus ¾ is 24.75, which is also the front construction line plus the drawn `4″`, and the plate draws both.',
    resolve: (c) => at((c.m.breast * 2) / 3 + 0.75, c.p('BC').y),
  },
  {
    id: 'EW',
    part: 'forepart',
    book: '4″ →',
    reading:
      'The same line at the waist, and the page dimensions it here rather than at the breast: four inches of wrap in front of the centre. Drawn 4.04.',
    resolve: (c) => at(c.p('FE').x, c.p('WC').y),
  },
  {
    id: 'BF',
    part: 'forepart',
    book: '[where the drawn break meets the front edge]',
    reading:
      'Where the **break** meets the front edge — the foot of the lapel\'s crease, just above the fastening button. Off the plate, 18.80 below the top line.',
    resolve: (c) => at(c.p('FE').x, -BREAK_DEPTH),
  },
  {
    id: 'EH',
    part: 'forepart',
    book: '[the drawn front hem corner]',
    reading:
      'The front edge at the hem. Off the plate: **an inch below the full-length line** the back\'s hem sits on, which is the largest thing on this page that no figure accounts for.',
    resolve: (c) => at(c.p('FE').x, c.p('HC').y - FRONT_EDGE_DROP),
  },
  {
    id: 'LB',
    part: 'forepart',
    book: '[the drawn round of the lapel edge]',
    reading:
      'The **belly of the lapel edge** — where the roll is fullest, `lapelBellyAt` of the way from the point to the break. Its depth off the chord is this draft\'s `lapelEdgeRound`, measured off the plate at 0.78.',
    resolve: (c) =>
      lapelEdgeBelly(c.p('LP'), c.p('BF'), c.p('CF'), figureIn(REEFER_LAPEL_FIGURES, 'lapelEdgeRound', c.t), c.t),
  },
  {
    id: 'FB',
    part: 'forepart',
    book: '[where the drawn seam runs back onto the back side line]',
    reading:
      'The forepart\'s side seam where it reaches the back side line and goes plumb — 3.2in BELOW the breast line, not at it. Followed off the plate the seam leaves `SB` at 8.49 and comes in gently, 8.30 at the breast line and 8.03 by 11.81, holding 8.00 from about 12.2 down to the waist.',
    resolve: (c) => at(c.p('SL').x, c.p('BC').y - FOREPART_SIDE_MEETS),
  },
  {
    id: 'FH',
    part: 'forepart',
    book: '[the drawn hem corner]',
    reading:
      'The **forepart\'s** hem corner — the back one of the pair, its side seam having swung in behind the back\'s. Off the plate: 6.09, on the full-length line, where the drawn hem is still level.',
    resolve: (c) => at(FRONT_HEM, c.p('HC').y),
  },

  // -- the two waist darts -------------------------------------------------------
  {
    id: 'D1T',
    part: 'darts',
    book: '[the drawn dart]',
    reading: 'The back dart\'s top. Off the plate — its ink runs out 10.25 below the top line.',
    resolve: () => at(DART_ONE_AT, -DART_TOP),
  },
  {
    id: 'D1A',
    part: 'darts',
    book: '¾″',
    reading: 'Its back leg on the waist line. The page states ¾; the plate draws 0.56, and the stated figure is drafted.',
    resolve: (c) => at(DART_ONE_AT - 0.375, c.p('WC').y),
  },
  {
    id: 'D1B',
    part: 'darts',
    book: '¾″',
    reading: 'Its front leg — the mouth is drafted symmetric about the dart\'s own line, which the plate draws it as.',
    resolve: (c) => at(DART_ONE_AT + 0.375, c.p('WC').y),
  },
  {
    id: 'D1P',
    part: 'darts',
    book: '[the drawn dart]',
    reading: 'And its point, below the waist. Off the plate — 19.1.',
    resolve: () => at(DART_ONE_AT, -DART_POINT),
  },
  {
    id: 'D2T',
    part: 'darts',
    book: '[the drawn dart]',
    reading: 'The front dart\'s top. Off the plate — its ink runs out 11.65 below the top line.',
    resolve: () => at(DART_TWO_AT, -DART_TWO_TOP),
  },
  {
    id: 'D2A',
    part: 'darts',
    book: '½″',
    reading: 'Its back leg on the waist line. Drawn 0.50 — this one the plate and the page agree about.',
    resolve: (c) => at(DART_TWO_AT - 0.25, c.p('WC').y),
  },
  {
    id: 'D2B',
    part: 'darts',
    book: '½″',
    reading: 'Its front leg, symmetric about the dart\'s line in the same way.',
    resolve: (c) => at(DART_TWO_AT + 0.25, c.p('WC').y),
  },
  {
    id: 'D2P',
    part: 'darts',
    book: '[the drawn dart]',
    reading: 'And its point, at the back dart\'s own depth — the plate draws the two within a twentieth of each other.',
    resolve: () => at(DART_TWO_AT, -DART_POINT),
  },

  // -- "Button One · Show Two" ---------------------------------------------------
  {
    id: 'B1',
    part: 'front',
    book: 'Button One · Show Two',
    reading:
      'The **fastening** button, and the lower of the two the page draws. Off the plate: 3.04 behind the front construction line, 19.26 below the top line — which is where the break the plate draws runs out.',
    resolve: (c) => at(c.p('CF').x - BUTTON_ONE.from, -BUTTON_ONE.depth),
  },
  {
    id: 'B2',
    part: 'front',
    book: 'Button One · Show Two',
    reading: 'The upper one, which shows and does not fasten. Off the plate — 3.52 behind the centre, 14.78 down.',
    resolve: (c) => at(c.p('CF').x - BUTTON_TWO.from, -BUTTON_TWO.depth),
  },
  {
    id: 'H1',
    part: 'front',
    book: '[the drawn bar on the front edge]',
    reading:
      'The **one buttonhole**, at its inner end — the bar the plate draws on the front edge at the fastening button\'s own height, and the only one on the page. *Button One.* Off the plate, 2.79 in front of the centre.',
    resolve: (c) => at(c.p('CF').x + BUTTONHOLE.from, -BUTTONHOLE.depth),
  },
  {
    id: 'H2',
    part: 'front',
    book: '[the drawn bar on the front edge]',
    reading: 'And its outer end, three tenths of an inch inside the front edge. Drawn 0.92in of bar.',
    resolve: (c) => at(c.p('CF').x + BUTTONHOLE.to, -BUTTONHOLE.depth),
  },

  // -- the lapel dart ------------------------------------------------------------
  {
    id: 'LD1',
    part: 'darts',
    book: '[the drawn dart]',
    reading:
      'The **lapel dart\'s** back leg, where it stands on the gorge. Off the plate. MTOC\'s Diagram 15 takes the same dart in the same place and says it is *"not opened — seamed only"*; this page says nothing, so it is marked and not cut.',
    resolve: () => at(LAPEL_DART_BACK.x, LAPEL_DART_BACK.y),
  },
  {
    id: 'LD2',
    part: 'darts',
    book: '[the drawn dart]',
    reading: 'Its front leg, a quarter of an inch along the gorge toward the gorge end. Off the plate.',
    resolve: () => at(LAPEL_DART_FRONT.x, LAPEL_DART_FRONT.y),
  },
  {
    id: 'LDP',
    part: 'darts',
    book: '[the drawn dart]',
    reading:
      'And its point, where the drawn line stops — 19.24 across, 6.92 down, four inches below the mouth. The back leg is drawn the whole way to it; the front leg runs into the back leg early, at about 5.7, and the drawing carries on with one line.',
    resolve: () => at(LAPEL_DART_POINT.x, LAPEL_DART_POINT.y),
  },

  // -- the two pockets -----------------------------------------------------------
  {
    id: 'PK1',
    part: 'pockets',
    book: '[the drawn mouth, with a serif at each end]',
    reading:
      'The **hip pocket\'s** back end. The mouth is the trade\'s 6½in, centred on the vertical the page squares down from `FU`: drawn 10.31 and 16.78, whose centre is 13.55 against `FU`\'s 13.53. Both waist darts run into it. The page draws no flap, no jets and no depth.',
    resolve: (c) => at(c.p('FU').x - HIP_POCKET_MOUTH / 2, -HIP_POCKET_BACK_DEPTH),
  },
  {
    id: 'PK2',
    part: 'pockets',
    book: '[the drawn mouth, with a serif at each end]',
    reading: 'And its front end, a quarter of an inch lower — the mouth slopes down toward the front. Drawn 16.78.',
    resolve: (c) => at(c.p('FU').x + HIP_POCKET_MOUTH / 2, -HIP_POCKET_FRONT_DEPTH),
  },
  {
    id: 'CP1',
    part: 'pockets',
    book: '[the drawn welt]',
    reading:
      'The **chest pocket\'s** back top corner. This one the page draws as a finished welt rather than as a mouth — a sloping rectangle 4½in long and 0.70 deep on the plate. Use the standard 1″ height.',
    resolve: () => at(CHEST_WELT_BACK.x, CHEST_WELT_BACK.y),
  },
  {
    id: 'CP2',
    part: 'pockets',
    book: '[the drawn welt]',
    reading: 'Its front top corner, half an inch lower than the back one. Off the plate.',
    resolve: () => at(CHEST_WELT_FRONT.x, CHEST_WELT_FRONT.y),
  },
  {
    id: 'CP3',
    part: 'pockets',
    book: '[the drawn welt]',
    reading: 'Its front bottom corner, the welt\'s depth below. Off the plate — drawn 0.72 there and 0.67 at the back.',
    resolve: () => at(CHEST_WELT_FRONT.x, CHEST_WELT_FRONT.y - CHEST_WELT_DEPTH),
  },
  {
    id: 'CP4',
    part: 'pockets',
    book: '[the drawn welt]',
    reading: 'And its back bottom corner. Off the plate.',
    resolve: () => at(CHEST_WELT_BACK.x, CHEST_WELT_BACK.y - CHEST_WELT_DEPTH),
  },
];

export interface DraftedReefer {
  readonly points: ReeferPoints;
}

export function draftReefer(
  m: ReeferMeasures = REEFER_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedReefer {
  return { points: resolvePoints(REEFER_POINTS, m, reeferDerived(m), 'draftReefer', t) };
}

/**
 * The **two** buttons the front carries — *Show Two* — upper first, as the plate draws them.
 *
 * Both are on the one drafted forepart. A double-breasted front's second row is the
 * mirror of this one and is not drawn, because drawing it would show four.
 */
export function frontButtons(p: ReeferPoints): readonly Point[] {
  return [p['B2'], p['B1']];
}

/** And the one buttonhole — *Button One* — as its two ends. */
export function frontButtonhole(p: ReeferPoints): readonly [Point, Point] {
  return [p['H1'], p['H2']];
}
