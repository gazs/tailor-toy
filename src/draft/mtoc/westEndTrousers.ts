/**
 * The West End Models Trousers — MTOC Vol. I, Diagram 69, pp. 263–264 — as a
 * reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * The second draft from the book's back half (the West End Models, pp. 263–313),
 * after the S.B. lounge — and unlike the lounge it is **not** a re-cut of a
 * Chapter draft: its own lettering, its own construction, drafted **from the hem
 * upward**. A stands at the bottom of the construction line; 1 is the fork line,
 * a leg length plus ¼in above it; the whole waist block hangs off the tilted
 * line struck from A through 4, which is how "part of the pleats allowance is
 * inserted". Five measures — **no knee**: the leg-seam is ruled 6–10 and the
 * side-seam 8–3–11, and the knee falls out of those rules rather than being
 * measured, which is why this draft has its own measures type rather than
 * `Measures`. The side-seam's knee is the 3–11 rule's crossing; the leg-seam's
 * stands the `WEST_END_LEG_FIGURES` hollow — the tailor's ¾in — inside the
 * 6–10 rule's, because the plate draws the finished seam hollowed inside that
 * rule.
 *
 * `npm run draft:table -- mtoc-west-end-trousers` prints it. The transcription
 * and the plate work are in `docs/sources/mtoc/west-end-trousers/README.md`.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here. The origin is the book's own
 * **A**, at the foot of the construction line A–B; the fork extends into
 * negative x and the side seam into positive, exactly as the plate lies.
 *
 * Two directions organise the top of the draft, both hung off the dotted line
 * A–4 (1in of lean over a leg length):
 *
 *   - the fork line 4–5–6 is squared from that dotted line, so it falls very
 *     slightly as it runs out to the fork;
 *   - 7 is squared up from 5 along it, the top edge 7–8 is squared across it
 *     again, and the front pleat stands where the dotted line meets that edge —
 *     which, by the construction itself, is exactly ⅙ scale from 7.
 *
 * So the draft is built on **two squares, not one**, and that is not a defect to
 * be straightened out: the side-seam half is squared from A–B and the fork half
 * from the dotted line, 1.9° apart. The page says so itself at the knee — *"for
 * the knee, square from 2 to the side-seam, and from the dotted line at 2 for the
 * leg-seam"* — two knee lines off one point. It is the swing that inserts the
 * pleats allowance, made visible. Hence 3 sits level with 1 while 5, 6 and 13
 * fall away from it, and the finished waistline 7–8 rises 1.9° across the piece;
 * 6 finishes 0.198in below 3. The fork line and 3 are not one horizontal axis,
 * and the plate does not draw them as one: its dash-dot line is level from 4 to
 * 3 within a pixel and falls away from 4 to 6, bending exactly on 4, by the
 * amount the engraving's own short 1→4 asks for. The trace is in the plate
 * README under "The fork line bends at 4".
 *
 * K10, K11, K13, B13 and S3 are this file's names, not the book's: the knee and
 * bottom stations the shared leg machinery needs on a page that names no knee,
 * and the ½in clearance point the underside side-seam is drawn through.
 */

import type { Point } from '../../geom/types';
import { normalize, sub } from '../../geom/vec';
import { at, left, onLineAtY, rayMeetsLine, right } from '../bookGeometry';
import { resolvePoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type {
  DraftCtx as GenericDraftCtx,
  DraftPoints as GenericDraftPoints,
  PointDef as GenericPointDef,
} from '../engine';
import { SEAM_ALLOWANCE, derive, positiveMeasureProblems, type Derived, type Measures } from '../measures';

/**
 * The five measures p. 263 states — `Measures` less the knee. "The widths of
 * thigh, knee, and bottom are not excessive" is the whole of what the page says
 * about the knee: both leg seams are ruled straight to the bottom and the knee
 * falls out of them.
 */
export type WestEndTrouserMeasures = Omit<Measures, 'knee'>;

export type WestEndTrouserPointId =
  | 'A' | '1' | '2' | 'B'
  | '3' | '4' | '5' | '6' | '7' | 'C' | '8' | '9' | '10' | '11'
  | 'K10' | 'K11'
  | '12' | '13' | '14' | '15'
  | 'K13' | 'B13' | 'S3'
  | 'P1' | 'P2' | 'R1' | 'R2';

export type DraftCtx = GenericDraftCtx<WestEndTrouserPointId, WestEndTrouserMeasures, Derived>;
export type PointDef = GenericPointDef<WestEndTrouserPointId, WestEndTrouserMeasures, Derived>;
export type WestEndTrouserPoints = GenericDraftPoints<WestEndTrouserPointId>;

/** The page's own worked example: "42″ side-seam; 30″ leg; 30″ waist; 36″ seat; 20″ bottom." */
export const WEST_END_EXAMPLE_MEASURES: WestEndTrouserMeasures = {
  sideseam: 42,
  leg: 30,
  waist: 30,
  seat: 36,
  bottom: 20,
};

/**
 * The two pleats, p. 263: *"the front one is 1¾″ deep and the other is 1¼″
 * deep."* **Read** — and their sum is the "pleats allowance" of the 8-from-7
 * instruction, exactly as Diagram 3 itemises the same pair: *"the amount
 * required in the two pleats; in this case it is 3″—1¾″ for the front pleat and
 * 1¼″ for the rear one."*
 */
export const FRONT_PLEAT = 1.75;
export const REAR_PLEAT = 1.25;
export const PLEATS_ALLOWANCE = FRONT_PLEAT + REAR_PLEAT;

/** "…and two seams", at the draft's standing ¼in. */
export const TWO_SEAMS = 2 * SEAM_ALLOWANCE;

/**
 * "The rise, less width of waistband required" — no width on the page.
 * **Guessed** at the 1¾in this book states as its usual finished band (p. 53,
 * *"the latter will be 1¾″ wide when finished"*); the plate draws 5→7 at 10.1in
 * of a 12in rise, a band of about 1.9. On the tailor's list.
 */
export const WAISTBAND_WIDTH = 1.75;

/**
 * Where 14 sits on the produced seat seam — *"place one arm of square on the
 * seat-seam, and let its angle fall on 14"* comes with no distance. **Guessed**
 * at the sibling pleated-top's stated back rise (*"19 is 2¾″ above the line
 * 6–2"*); the plate draws 12→14 at 2.8in. On the tailor's list.
 */
export const BACK_RISE = 2.75;

/**
 * The slant of the seat seam's straight top, off the vertical. Nothing on the
 * page fixes it — the seam is anchored at 12 and 13 and "curving exactly into
 * the topside run" pins only its fork end — and unlike the Chapter drafts there
 * is no seat angle line to take it from. **Guessed** off the plate, where the
 * drawn 12→14 stands 15° from the A–B line. On the tailor's list.
 */
export const SEAT_SLANT_DEG = 15;

/**
 * *"Make a slight 'spring' at 14."* No figure — "slight" is all there is.
 * **Guessed** at ⅛in, half the plain-top's stated ¼in side-seam spring. Applied
 * as the Chapter drafts apply theirs: the point stands off the ruled line by
 * this much, and the seam swings in off it. On the tailor's list.
 */
export const SPRING_AT_14 = 0.125;

/**
 * The vee in the underside waist — *"with due allowances made for seams and a
 * vee"*, no figures anywhere. All three **guessed**: the width at the sibling
 * drafts' ½in dart, the length and place off the plate, which draws the wedge
 * about 2.3in long with its mouth about 4.7in from 14. On the tailor's list.
 */
export const VEE_WIDTH = 0.5;
export const VEE_LENGTH = 2.25;
export const VEE_FROM_14 = 4.75;

/**
 * Where the rear pleat stands on the top edge. "Mark the pleats as shown" is
 * the whole instruction; the front pleat's place the construction itself gives
 * (the dotted A–4 line meets the top edge), the rear one only the engraving
 * does — its hatching centres about 3in from 8. **Guessed**. On the tailor's
 * list.
 */
export const REAR_PLEAT_FROM_8 = 3;

/**
 * How far inside the ruled 6–10 the finished leg-seam crosses the knee line.
 *
 * "Draw the leg-seam, 6–10" is the rule; "complete the leg-seam as indicated" is
 * the plate — and the plate draws the finished seam **hollowed inside that rule**:
 * straight from 10 up through a knee station about 0.4in inside the ruled
 * crossing, on up the thigh, curving out to 6 only over the top few inches. The
 * underside is drawn the same way, keeping its printed 1in outside the topside
 * at the knee. The direction — hollowed, not on the rule — is the engraving's to
 * give; the amount is the tailor's, set at the slider to ¾in, where the plate
 * draws about 0.4 — a drawn distance an English engraving is not evidence for.
 */
export const WEST_END_LEG_FIGURES: readonly SeamFigure[] = [
  {
    key: 'legHollowAtKnee',
    label: 'leg-seam: inside the 6–10 rule at the knee',
    value: 0.75,
    min: 0,
    max: 1.25,
    step: 0.0625,
    unit: 'in',
    basis: 'read',
    why: 'The tailor\'s own figure, set at the slider: ¾in. The page gives none; the plate draws about 0.4 at the knee, and a drawn distance is not evidence.',
  },
];

/**
 * The underside leg-seam stands 1in outside the topside's at the knee line and
 * at the bottom. Not in the text — the plate **prints** `1″` at both places,
 * and a printed numeral on the drawing is evidence where a drawn span is not.
 * **Read.**
 */
export const UNDERSIDE_LEG_EXTRA = 1;

/** The seat seam's slant as a unit vector, leaning toward the side seam going up. */
export function seatSlantDir(): Point {
  const rad = (SEAT_SLANT_DEG * Math.PI) / 180;
  return { x: Math.sin(rad), y: Math.cos(rad) };
}

/** Square to the slant, toward the side seam — the direction 15 is measured on. */
export function seatSquareDir(): Point {
  const rad = (SEAT_SLANT_DEG * Math.PI) / 180;
  return { x: Math.cos(rad), y: -Math.sin(rad) };
}

/** Square to the slant, away from the piece — the direction the spring stands off in. */
export function seatOutDir(): Point {
  const rad = (SEAT_SLANT_DEG * Math.PI) / 180;
  return { x: -Math.cos(rad), y: Math.sin(rad) };
}

/** 14 as the square's angle actually falls, before the spring — on the ruled line. */
export function ruledFourteen(p: WestEndTrouserPoints): Point {
  const out = seatOutDir();
  return { x: p['14'].x - out.x * SPRING_AT_14, y: p['14'].y - out.y * SPRING_AT_14 };
}

/** The dotted line's direction, A up through 4 — 1in of lean over a leg length. */
function dottedUp(c: DraftCtx): Point {
  return normalize(sub(c.p('4'), c.p('A')));
}

/** Squared from the dotted line, out toward the fork — the fork line's direction. */
function forkOut(c: DraftCtx): Point {
  const u = dottedUp(c);
  return { x: -u.y, y: u.x };
}

// -- the draft ----------------------------------------------------------------

export const WEST_END_TROUSER_POINTS: readonly PointDef[] = [
  // -- the frame ---------------------------------------------------------------

  {
    id: 'A',
    part: 'frame',
    book: 'Draw construction line A–B and mark off A to 1, the leg length plus ¼″, and A to 2 half this amount plus 2″.',
    reading: 'The origin, at the bottom of the construction line. The draft is built from the hem upward.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'frame',
    book: 'Draw construction line A–B and mark off A to 1, the leg length plus ¼″, and A to 2 half this amount plus 2″.',
    reading: 'The fork line: the leg length plus ¼in straight up the construction line.',
    resolve: (c) => at(0, c.m.leg + 0.25),
  },
  {
    id: '2',
    part: 'frame',
    book: 'Draw construction line A–B and mark off A to 1, the leg length plus ¼″, and A to 2 half this amount plus 2″.',
    reading: 'The knee line: half of A-to-1 — half the leg length plus ¼in — plus 2in, up from A.',
    resolve: (c) => at(0, (c.m.leg + 0.25) / 2 + 2),
  },
  {
    id: 'B',
    part: 'frame',
    book: 'Draw construction line A–B…',
    reading:
      'The construction line\'s far end. The book fixes nothing about B itself; drawn here the stated side-seam plus the same ¼in that A to 1 adds to the leg, so B stands the bodyrise (side-seam less leg) above the fork line at 1 and reaches past everything hung off the line.',
    resolve: (c) => at(0, c.m.sideseam + 0.25),
  },

  // -- the topside -------------------------------------------------------------

  {
    id: '3',
    part: 'topside',
    book: '3 from 1 is ⅓ scale; square out.',
    reading: '⅓ scale out from 1 on the side-seam side, squared from the construction line — level.',
    resolve: (c) => right(c.p('1'), c.d.scale / 3),
  },
  {
    id: '4',
    part: 'topside',
    book: '4 from 1 is 1″. Part of the pleats allowance is inserted on this point—indicated by the dotted line struck from A through 4.',
    reading:
      '1in from 1 toward the fork, on the fork line\'s level. The dotted A–4 line it fixes is what the fork line and the whole waist block are squared from.',
    resolve: (c) => left(c.p('1'), 1),
  },
  {
    id: '5',
    part: 'topside',
    book: '5 from 4 and 6 from 5 are each ⅙ scale, and are squared from 4 by the dotted line.',
    reading: '⅙ scale from 4 along the line squared from the dotted A–4 line — toward the fork, falling very slightly.',
    resolve: (c) => {
      const v = forkOut(c);
      return { x: c.p('4').x + v.x * (c.d.scale / 6), y: c.p('4').y + v.y * (c.d.scale / 6) };
    },
  },
  {
    id: '6',
    part: 'topside',
    book: '5 from 4 and 6 from 5 are each ⅙ scale, and are squared from 4 by the dotted line.',
    reading: 'The topside fork: another ⅙ scale along the same squared line.',
    resolve: (c) => {
      const v = forkOut(c);
      return { x: c.p('5').x + v.x * (c.d.scale / 6), y: c.p('5').y + v.y * (c.d.scale / 6) };
    },
  },
  {
    id: '7',
    part: 'topside',
    book: 'Square up from 5 to 7—the rise, less width of waistband required.',
    reading:
      'The fly\'s waist corner: up from 5 along the dotted line\'s direction (square to the fork line), the bodyrise (side-seam less leg) less the band. The band width is nowhere stated — WAISTBAND_WIDTH, guessed at 1¾in.',
    resolve: (c) => {
      const u = dottedUp(c);
      const rise = c.d.bodyrise - WAISTBAND_WIDTH;
      return { x: c.p('5').x + u.x * rise, y: c.p('5').y + u.y * rise };
    },
  },
  {
    id: 'C',
    part: 'topside',
    book: 'C from A is the same as 5 from 4; draw a line to connect 5 and C.',
    reading: '⅙ scale from A along the bottom line, on the fork side. C–5 is the topside crease, drawn as a guide.',
    resolve: (c) => left(c.p('A'), c.d.scale / 6),
  },
  {
    id: '8',
    part: 'topside',
    book: '8 from 7 is ¼ waist plus pleats allowance and two seams.',
    reading:
      'The side-seam waist corner: ¼ waist + 3in of pleats + ½in of seams from 7, along the top edge squared from the 5–7 line. The squaring is what makes the waistline cross the fly mirror-join square.',
    resolve: (c) => {
      const v = forkOut(c);
      const span = c.m.waist / 4 + PLEATS_ALLOWANCE + TWO_SEAMS;
      return { x: c.p('7').x - v.x * span, y: c.p('7').y - v.y * span };
    },
  },
  {
    id: '9',
    part: 'topside',
    book: '9 from 5 is 5½″; curve the fall from this point to 6, as indicated.',
    reading: '5½in up the 5–7 line from 5. The fall — the fork curve — runs from here to 6; above it the fly edge is the straight 9–7.',
    resolve: (c) => {
      const u = dottedUp(c);
      return { x: c.p('5').x + u.x * 5.5, y: c.p('5').y + u.y * 5.5 };
    },
  },
  {
    id: '10',
    part: 'topside',
    book: '10 and 11 are each ¼ of bottom from A.',
    reading: 'The leg-seam\'s bottom corner, ¼ bottom toward the fork.',
    resolve: (c) => left(c.p('A'), c.m.bottom / 4),
  },
  {
    id: '11',
    part: 'topside',
    book: '10 and 11 are each ¼ of bottom from A.',
    reading: 'The side-seam\'s bottom corner, ¼ bottom toward the side.',
    resolve: (c) => right(c.p('A'), c.m.bottom / 4),
  },
  {
    id: 'K10',
    part: 'topside',
    book: 'Draw the leg-seam, 6–10 … complete the leg-seam as indicated.',
    reading:
      'Not the book\'s point: the finished leg-seam\'s knee station, named for the shared leg machinery. The knee line the leg-seam is cut by is the one squared from the DOTTED line at 2, not from the construction line — the page squares the two sides of the knee differently, which is the swing for the pleats made visible. The page takes no knee measure; the plate draws the finished seam hollowed inside the ruled 6–10, so this stands the WEST_END_LEG_FIGURES hollow — the tailor\'s ¾in, set at the slider — inside the rule\'s crossing, along that knee line toward the side seam.',
    resolve: (c) => {
      const v = forkOut(c);
      const on = rayMeetsLine(c.p('2'), v, c.p('6'), c.p('10'));
      const by = figureIn(WEST_END_LEG_FIGURES, 'legHollowAtKnee', c.t);
      return { x: on.x - v.x * by, y: on.y - v.y * by };
    },
  },
  {
    id: 'K11',
    part: 'topside',
    book: 'Draw the leg-seam, 6–10, and the side-seam, 8–3–11. The latter runs straight from 8 to bottom.',
    reading:
      'Not the book\'s point: where the ruled 3–11 stretch of the side-seam crosses the knee line — and where the underside\'s side-seam has run back into the topside\'s. The three stations 8, 3, 11 are not collinear (the ruled 8–11 would pass about ¼in outside 3), so the seam is drafted as two rules breaking 1.7° at 3; "straight from 8 to bottom" is read against the Chapter drafts\' hollowed and bowed side seams, not as a claim the three points align.',
    resolve: (c) => onLineAtY(c.p('3'), c.p('11'), c.p('2').y),
  },

  // -- the underside -----------------------------------------------------------

  {
    id: '12',
    part: 'underside',
    book: '12 from 7 is ⅙ scale less ½″; 13 from 6 is ⅙ scale less ½″.',
    reading: 'The seat seam\'s station on the top line: 2½in from 7 toward 8, along the squared top edge.',
    resolve: (c) => {
      const v = forkOut(c);
      const span = c.d.scale / 6 - 0.5;
      return { x: c.p('7').x - v.x * span, y: c.p('7').y - v.y * span };
    },
  },
  {
    id: '13',
    part: 'underside',
    book: '12 from 7 is ⅙ scale less ½″; 13 from 6 is ⅙ scale less ½″. The point 13 is dropped ¼″ below the line.',
    reading:
      'The underside fork: 2½in past 6 continuing the fork line ("for the fork, continue the line 4–5–6"), then ¼in straight down off it.',
    resolve: (c) => {
      const v = forkOut(c);
      const span = c.d.scale / 6 - 0.5;
      return { x: c.p('6').x + v.x * span, y: c.p('6').y + v.y * span - 0.25 };
    },
  },
  {
    id: '14',
    part: 'underside',
    book: 'Place one arm of square on the seat-seam, and let its angle fall on 14, the other arm locating 15. … Make a slight "spring" at 14.',
    reading:
      'The seat seam\'s waist corner: BACK_RISE (2¾in, guessed — the page states no distance) up the seam\'s straight top from 12, the top\'s slant being SEAT_SLANT_DEG (15°, guessed off the plate) — then sprung SPRING_AT_14 (⅛in, "slight") off the ruled line, away from the piece. The square\'s construction is what makes the waist edge cross the seat mirror-join square.',
    resolve: (c) => {
      const s = seatSlantDir();
      const out = seatOutDir();
      return {
        x: c.p('12').x + s.x * BACK_RISE + out.x * SPRING_AT_14,
        y: c.p('12').y + s.y * BACK_RISE + out.y * SPRING_AT_14,
      };
    },
  },
  {
    id: '15',
    part: 'underside',
    book: 'The latter point is fixed after the waist has been measured up in the usual way, with due allowances made for seams and a vee.',
    reading:
      'The underside\'s side-seam waist corner: ¼ waist + ½in of seams + the vee (VEE_WIDTH, ½in guessed) from 14, along the square\'s other arm — square to the seat seam.',
    resolve: (c) => {
      const sq = seatSquareDir();
      const span = c.m.waist / 4 + TWO_SEAMS + VEE_WIDTH;
      return { x: c.p('14').x + sq.x * span, y: c.p('14').y + sq.y * span };
    },
  },
  {
    id: 'K13',
    part: 'underside',
    book: 'For the knee, square from 2 to the side-seam, and from the dotted line at 2 for the leg-seam. … complete the leg-seam as indicated.',
    reading:
      'Not the book\'s point: the underside leg-seam\'s knee station, the plate\'s printed 1″ outside the topside\'s — taken flat, as the 1″ at the bottom is, so that below the knee the two leg seams are translates of each other.',
    resolve: (c) => left(c.p('K10'), UNDERSIDE_LEG_EXTRA),
  },
  {
    id: 'B13',
    part: 'underside',
    book: '… complete the leg-seam as indicated.',
    reading: 'Not the book\'s point: the underside leg-seam\'s bottom corner, the plate\'s printed 1″ outside 10.',
    resolve: (c) => left(c.p('10'), UNDERSIDE_LEG_EXTRA),
  },
  {
    id: 'S3',
    part: 'underside',
    book: 'Draw the side-seam from 15, ½″ clear of 3, running into the topside, as shown.',
    reading: 'The clearance station the underside side-seam is drawn through: ½in outside 3 on the fork line.',
    resolve: (c) => right(c.p('3'), 0.5),
  },

  // -- the pleats --------------------------------------------------------------

  {
    id: 'P1',
    part: 'topside',
    book: 'Mark the pleats as shown—the front one is 1¾″ deep and the other is 1¼″ deep.',
    reading:
      'The front pleat\'s mouth begins where the dotted A–4 line meets the top edge — the point the pleats allowance was inserted on — which the construction itself puts exactly ⅙ scale from 7.',
    resolve: (c) => rayMeetsLine(c.p('A'), dottedUp(c), c.p('7'), c.p('8')),
  },
  {
    id: 'P2',
    part: 'topside',
    book: 'Mark the pleats as shown—the front one is 1¾″ deep and the other is 1¼″ deep.',
    reading: 'The front pleat\'s mouth ends 1¾in toward the side seam.',
    resolve: (c) => {
      const e = normalize(sub(c.p('8'), c.p('7')));
      return { x: c.p('P1').x + e.x * FRONT_PLEAT, y: c.p('P1').y + e.y * FRONT_PLEAT };
    },
  },
  {
    id: 'R1',
    part: 'topside',
    book: 'Mark the pleats as shown—the front one is 1¾″ deep and the other is 1¼″ deep.',
    reading:
      'The rear pleat\'s mouth: nothing but "as shown" — centred REAR_PLEAT_FROM_8 (3in, guessed off the plate\'s hatching) from 8, 1¼in wide.',
    resolve: (c) => {
      const e = normalize(sub(c.p('7'), c.p('8')));
      const d = REAR_PLEAT_FROM_8 + REAR_PLEAT / 2;
      return { x: c.p('8').x + e.x * d, y: c.p('8').y + e.y * d };
    },
  },
  {
    id: 'R2',
    part: 'topside',
    book: 'Mark the pleats as shown—the front one is 1¾″ deep and the other is 1¼″ deep.',
    reading: 'The rear pleat\'s mouth ends 1¼in from R1 toward the side seam.',
    resolve: (c) => {
      const e = normalize(sub(c.p('8'), c.p('7')));
      return { x: c.p('R1').x + e.x * REAR_PLEAT, y: c.p('R1').y + e.y * REAR_PLEAT };
    },
  },
];

/** Every measure positive, and the side-seam longer than the leg — no knee to check. */
export function validateWestEnd(m: WestEndTrouserMeasures): string[] {
  const problems = positiveMeasureProblems(m);
  if (problems.length > 0) return problems;
  if (m.sideseam <= m.leg) {
    problems.push(`sideseam (${m.sideseam}") must exceed the leg (${m.leg}") — their difference is the bodyrise`);
  }
  return problems;
}

/** Resolve the whole table. */
export function draftWestEndTrousers(
  m: WestEndTrouserMeasures = WEST_END_EXAMPLE_MEASURES,
  t?: SeamTuning,
): {
  points: WestEndTrouserPoints;
  derived: Derived;
} {
  const d = derive(m);
  return { points: resolvePoints(WEST_END_TROUSER_POINTS, m, d, 'draftWestEndTrousers', t), derived: d };
}
