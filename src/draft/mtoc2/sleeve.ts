/**
 * **The ladies' sleeve — MTOC Vol. II, Diagram 39, p. 133 — as a reviewable table of
 * points.**
 *
 * The lower half of the panel jacket's own page, and *"applicable to all the drafts in
 * this chapter"*. Transcription and the plate's frame:
 * `docs/sources/mtoc2/sb-panel-jacket/README.md`. Print the readings with
 * `npm run draft:table -- mtoc2-panel-jacket-sleeve`.
 *
 * ---------------------------------------------------------------------------
 * IT IS DRAFTED OFF THE COAT, AS VOL. I'S IS
 * ---------------------------------------------------------------------------
 * Two body lengths reach it and nothing else: *"2 from 1 is the same as 8 to D on the
 * back"*, *"5 from 1 is the amount of the combined distances (measured straight) of D to
 * back shoulder-point and 21 to front pitch"*, *"9 from 8 is the same as 8–9 on the back,
 * less ¼″"*, *"10 from 1 is the same as from D to 25 on the back"*, *"Measure round the
 * under-scye of the coat and apply this amount, plus about ¾″, to the under-half"*. Five
 * figures off the jacket's draft (`sleeveMeasures.ts#sleeveOnTheCoat`), so the sleeve
 * follows the coat when the coat changes.
 *
 * ---------------------------------------------------------------------------
 * THE FRAME, WHICH LIES DOWN WITH THE HEAD TO THE RIGHT
 * ---------------------------------------------------------------------------
 * The page draws the sleeve lying down: **cuff at the left, head at the right**, the line
 * 1–2–3–4 along the top and the line 5–6–7 squared from it along the bottom. Stood up, the
 * top line is the **hindarm** side and the bottom line the **forearm**: 4 and 7 are the two
 * ends of the cuff, 11 (3½ below 4) and 7x (1½ above 7) its two corners, 3 and 12 the
 * elbow, 10 the top of the hindarm and 5 the top of the forearm, and 9 — 5¾ out from 8 —
 * the crown.
 *
 * So here **x runs toward the head** (page right) and **y up the page**, with 1 at the
 * origin. Everything toward the cuff is at negative x; everything across the sleeve from
 * the hindarm line is at negative y. "Above" in the text — *"7x is 1½″ above 7"* — is
 * toward the head, +x.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE PAGE DRAWS AND DOES NOT DESCRIBE
 * ---------------------------------------------------------------------------
 * *"Shape the hindarm and cuff, as shown."* *"…to the under-half of sleeve at this part, as
 * shown."* *"Complete the draft, as indicated."* The two curves that matter — the top
 * sleeve's head and the under-half's scye — are traced off the engraving
 * (`scripts/mtoc2-sleeve-trace.py`) and deformed onto the drafted points
 * (`sleeveSeams.ts`), which is how this repo reads "as shown". Two points hang off those
 * traces and so are placed here through them: **10**, on the drawn head's tail — and
 * **UT**, the top of the under hindarm, on the short line squared in from 10; the under scye
 * between them is a fair curve with its ends carried across the two seams and one read
 * figure, its bulge.
 *
 * ---------------------------------------------------------------------------
 * THE TWO NOTCHES, WHICH THE PLATE DRAWS AND THE PAGE DOES NOT MENTION
 * ---------------------------------------------------------------------------
 * At UT the engraving draws a small **V**: the under hindarm arrives at UT, one leg runs
 * ¼in from UT toward the head and into the sleeve, and the scye leaves that leg's end;
 * the other leg runs ¼in from the same point back up to the hindarm's line produced, and
 * is a mark. Read at ×10 the legs are 0.25 and 0.28in, the base 0.36in along the hindarm
 * produced, the apex 0.155in inside it — the same V the Tailor & Cutter's reduced model
 * draws at both corners of its under sleeve (legs 0.247, base 0.386, apex 0.155). Vol. I's
 * *"small steps at 16 and 19, as shown, for the seams"*, with the step's bearing drawn.
 * At 5U five lines leave one dot and the V cannot be separated from them, so the forearm
 * corner takes the hindarm's bearing — as the Tailor & Cutter's draft takes its fainter
 * back V at its forearm's.
 *
 * ---------------------------------------------------------------------------
 * A ¼IN SEAM IS BUILT IN, WHATEVER P. 130 SAYS
 * ---------------------------------------------------------------------------
 * p. 130's note reads *"All the following drafts are constructed net — seams must be
 * allowed for when cutting."* The tailor's rule reads the plate instead: *"you should be
 * able to look at a draft and say 'it has the notches in the usual places, which means
 * there is a seam allowance built into the construction.'"* The notch IS the allowance
 * made visible — Vol. I's step at 19 stands the head's start on the hindarm's sewing line,
 * a seam inside its cut edge — so a plate that draws one is a plate whose lines carry the
 * seam. This sleeve draws one at UT; it carries ¼in on every edge (`SLEEVE_SEAM_ALLOWANCE`),
 * the two steps carry none, and the note goes on the tailor's list as the contradiction
 * it is. The panel jacket is left as read until the tailor says the same of it.
 */

import type { Point } from '../../geom/types';
import type { PointDef as GenericPointDef } from '../engine';
import { resolvePoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { along, at, dist, down, halfway, left, right, up } from '../bookGeometry';
import { headTail, underForearmDeparture, underHindarmArrival } from './sleeveSeams';
import {
  LADIES_SLEEVE_EXAMPLE_MEASURES,
  ladiesSleeveDerived,
  type LadiesSleeveDerived,
  type LadiesSleeveMeasures,
} from './sleeveMeasures';

export type LadiesSleevePointId =
  // the frame
  | '1' | '2' | '3' | '4' | '5' | '6' | '7'
  // the head
  | '8' | '9' | '10'
  // the top sleeve's edges
  | '7X' | '11' | '12'
  // the under-half
  | '3X' | '5U' | '12U' | '7XU' | '11U' | 'UT'
  // the under scye's bulge and its two notches — this repo's ids: at each corner the
  // step's end, where the scye starts (UTS, 5US), and the tick's end on the seam produced
  // (UTN, 5UN)
  | 'BG' | 'UTS' | 'UTN' | '5US' | '5UN';

type PointDef = GenericPointDef<LadiesSleevePointId, LadiesSleeveMeasures, LadiesSleeveDerived>;
export type LadiesSleevePoints = Record<LadiesSleevePointId, Point>;

// -- the page's figures ------------------------------------------------------------

/** *"9 from 8 is the same as 8–9 on the back, less ¼″."* */
const CROWN_LESS = 0.25;

/** *"8 is midway between 2 and 5, but is ¼″ nearer 5."* */
const EIGHT_NEARER_FIVE = 0.25;

/** *"7x is 1½″ above 7."* */
const CUFF_FOREARM_UP = 1.5;

/** *"11 from 4 = 3½″"* — the cuff's hindarm corner, down the cuff line. */
const CUFF_AT_HINDARM = 3.5;

/** *"12 from 3 = ⅓ scale plus 1″"* — the width at the elbow, less what is stated as 1in. */
const ELBOW_PLUS = 1;

/** *"3x from 3 = 1″"* — the under-half's hindarm, inside the top's at the elbow. */
const UNDER_HINDARM_IN = 1;

/** *"measure back ½″ from 5"*, *"continue to ½″ inside 11"* — the ½in the under-half stands inside at three places. */
export const UNDER_HALF_IN = 0.5;

/** *"apply this amount, plus about ¾″"* — what the under scye carries over the coat's. */
export const UNDER_SCYE_PLUS = 0.75;

/**
 * The seam every edge of both halves carries, ¼in — the usual English seam, and the one
 * the notch at UT is drawn for (see the header). The two steps carry none: a turning inside
 * a turning is not a thing.
 */
export const SLEEVE_SEAM_ALLOWANCE = 0.25;

/**
 * The two **notches** at the corners of the under scye, ¼in — *"the usual notches on both
 * sides"*, the tailor's instruction; Vol. I's *"small steps at 16 and 19, as shown, for the
 * seams"*; and what this plate draws at UT (see the header). Each is a V with two legs of
 * this length: the STEP, from the seam's corner to where the scye starts, which is in the
 * outline; and the TICK, from that point back to the seam's line produced, which is a mark.
 */
export const NOTCH = 0.25;

/**
 * How far the under scye bulges back past the line squared from 2, below 8: **0.4in**,
 * read off the plate's own under scye (`sleeve-under-scye-trace.json`), fullest midway
 * between 8 and 5U. The one shape figure the under scye has; its ends are the top head's,
 * carried across the two seams.
 */
export const UNDER_SCYE_FIGURES: readonly SeamFigure[] = [
  {
    key: 'notchBearing',
    label: 'Notch step, bearing off the seam produced',
    value: 39,
    min: 0,
    max: 90,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'Read off the plate\'s V at UT at ×10: the step leaves UT 0.19in toward the head and 0.155in into the sleeve, 39° below the hindarm\'s line produced — the bearing the Tailor & Cutter\'s reduced model draws its V\'s at too. 90° would be Vol. I\'s step, square to the seam; 0° would run the scye straight out of the seam\'s end',
  },
  {
    key: 'underScyeBulge',
    label: 'Under scye, bulge back past the line squared from 2',
    value: 0.4,
    min: 0,
    max: 0.8,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: '"apply this amount … as shown": the plate\'s under scye passes through 8 and stands 0.4in behind 2\'s square line at its fullest, midway between 8 and 5U, before returning to the forearm\'s top',
  },
];

const unit = (d: Point): Point => {
  const n = Math.hypot(d.x, d.y);
  return { x: d.x / n, y: d.y / n };
};

/**
 * The notch's V at a corner, from the seam's direction produced past it (`along`, unit) and
 * the way into the sleeve there (`inward`, unit): the **apex**, `NOTCH` from the corner at
 * `notchBearing` off `along` toward `inward`, where the scye starts; and the **tick's end**,
 * on the seam produced, where the second leg — also `NOTCH` long — comes back to it.
 */
function notchV(corner: Point, along: Point, inward: Point, bearingDeg: number): { apex: Point; tick: Point } {
  const rad = (bearingDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    apex: { x: corner.x + NOTCH * (c * along.x + s * inward.x), y: corner.y + NOTCH * (c * along.y + s * inward.y) },
    tick: { x: corner.x + 2 * NOTCH * c * along.x, y: corner.y + 2 * NOTCH * c * along.y },
  };
}

/** The V at UT: the hindarm arrives toward the head; the sleeve lies below it, toward the forearm. */
function notchAtUT(c: { p: (id: LadiesSleevePointId) => Point; t?: SeamTuning | undefined }): { apex: Point; tick: Point } {
  const along = unit(underHindarmArrival((id) => c.p(id), c.t));
  return notchV(c.p('UT'), along, { x: along.y, y: -along.x }, figureIn(UNDER_SCYE_FIGURES, 'notchBearing', c.t));
}

/** The V at 5U: the forearm produced toward the head; the sleeve lies above it, toward the hindarm. */
function notchAt5U(c: { p: (id: LadiesSleevePointId) => Point; t?: SeamTuning | undefined }): { apex: Point; tick: Point } {
  const d = unit(underForearmDeparture((id) => c.p(id)));
  const along = { x: -d.x, y: -d.y };
  return notchV(c.p('5U'), along, { x: -along.y, y: along.x }, figureIn(UNDER_SCYE_FIGURES, 'notchBearing', c.t));
}

// -- the draft ----------------------------------------------------------------------

export const LADIES_SLEEVE_POINTS: readonly PointDef[] = [
  // -- the frame ---------------------------------------------------------------------
  {
    id: '1',
    part: 'frame',
    book: 'Draw the line 1–2–3–4.',
    reading:
      'The origin, at the head end of the hindarm construction line. The line runs toward the cuff — to the left on the page, −x here — and everything across the sleeve is squared from it.',
    resolve: () => at(0, 0),
  },
  {
    id: '2',
    part: 'frame',
    book: '2 from 1 is the same as 8 to D on the back.',
    reading:
      '3¾in back along the line — the coat\'s 8 up its vertical to the back pitch D, the first of the figures that come off the armhole rather than the body. Its square line carries 8 and 5.',
    resolve: (c) => left(c.p('1'), c.d.coat.eightToD),
  },
  {
    id: '3',
    part: 'frame',
    book: '3 and 4 from 1 are the elbow and cuff lengths, respectively, with the usual calculations for the across-back measure.',
    reading:
      'The **elbow** on the hindarm line: the elbow length less the half back. Neither length is printed for the page\'s figure; the example takes 18¾ so that 1 → 3 comes out at the 12in the plate draws. Whether "the usual calculations" take a seam off as well is on the list.',
    resolve: (c) => left(c.p('1'), c.d.toElbowFromOne),
  },
  {
    id: '4',
    part: 'frame',
    book: '3 and 4 from 1 are the elbow and cuff lengths, respectively, with the usual calculations for the across-back measure.',
    reading: 'The **cuff** on the hindarm line: the cuff length less the half back — 22¼in with the example\'s 29.',
    resolve: (c) => left(c.p('1'), c.d.toCuffFromOne),
  },
  {
    id: '5',
    part: 'frame',
    book: '5 from 1 is the amount of the combined distances (measured straight) of D to back shoulder-point and 21 to front pitch. Square down from 5 and square 3–6 and 4–7.',
    reading:
      'The **top of the forearm**, on the line squared from 2 — the plate draws it plumb below 2 — at the stated distance from 1: the two chords of the coat\'s upper scye added, D up to the back shoulder point and 21 down to the front pitch, 9.9in on the jacket as drafted. So it is a sweep from 1 onto 2\'s square line, and "square down from 5" is the forearm line 5–6–7 squared from it toward the cuff. The plate draws 1 → 5 at 9.0: on the list.',
    resolve: (c) => {
      const r = c.d.coat.dToShoulderPoint + c.d.coat.twentyOneToFrontPitch;
      const dx = c.p('1').x - c.p('2').x;
      if (r <= dx) throw new Error('sleeve: the upper scye chords do not reach the line squared from 2');
      return down(c.p('2'), Math.sqrt(r * r - dx * dx));
    },
  },
  {
    id: '6',
    part: 'frame',
    book: 'Square down from 5 and square 3–6 and 4–7.',
    reading: 'The elbow line\'s foot on the forearm line, squared from 3.',
    resolve: (c) => at(c.p('3').x, c.p('5').y),
  },
  {
    id: '7',
    part: 'frame',
    book: 'Square down from 5 and square 3–6 and 4–7.',
    reading: 'The cuff line\'s foot on the forearm line, squared from 4. A construction corner: the forearm ends at 7x, 1½in above it.',
    resolve: (c) => at(c.p('4').x, c.p('5').y),
  },

  // -- the head ------------------------------------------------------------------------
  {
    id: '8',
    part: 'head',
    book: '8 is midway between 2 and 5, but is ¼″ nearer 5.',
    reading:
      'On the line 2–5, a quarter inch below its middle. The crown is squared out from it, and the plate draws the under-half\'s scye through it.',
    resolve: (c) => down(halfway(c.p('2'), c.p('5')), EIGHT_NEARER_FIVE),
  },
  {
    id: '9',
    part: 'head',
    book: '9 from 8 is the same as 8–9 on the back, less ¼″.',
    reading:
      'The **crown** of the sleeve head: 5¾in from 8 squared toward the head — the coat\'s 8 up to line 1, 6in, less a quarter. The furthest point of the head from the cuff.',
    resolve: (c) => right(c.p('8'), c.d.coat.eightToNine - CROWN_LESS),
  },
  {
    id: '10',
    part: 'head',
    book: '10 from 1 is the same as from D to 25 on the back.',
    reading:
      'The **top of the hindarm**, where the drawn head runs out: 1½in from 1 — the drop from the standard back pitch to the lowered one, as Vol. I carries its 7 past 3 by the same drop. **On the drawn head\'s continuation past 1**, at the direction the plate draws it, 45° up and back from 1; the plate draws the span at 1.2. Not a point on the line 1–2, which the engraving is plain about.',
    resolve: (c) => headTail(c.p('1'), c.d.coat.dToTwentyFive),
  },

  // -- the top sleeve's edges ----------------------------------------------------------
  {
    id: '11',
    part: 'top sleeve',
    book: '11 from 4 = 3½″; 12 from 3 = ⅓ scale plus 1″. (The width of sleeve may be varied to taste.)',
    reading: 'The cuff\'s **hindarm corner**, 3½in down the cuff line from 4. The hindarm ends here and the cuff is ruled from it to 7x.',
    resolve: (c) => down(c.p('4'), CUFF_AT_HINDARM),
  },
  {
    id: '12',
    part: 'top sleeve',
    book: '11 from 4 = 3½″; 12 from 3 = ⅓ scale plus 1″. (The width of sleeve may be varied to taste.)',
    reading:
      'The **forearm at the elbow**, 7in down the elbow line from 3 — and 2.17in inside the forearm line 5–6–7 as drafted, which is the forearm\'s hollow at the elbow. The plate draws it 1.3in inside: it draws 3 → 12 at the same 7in and the forearm line higher, 5 standing 8.3 below 2 where the sweep from 1 drafts it at 9.17 (open list). The width of the sleeve there, 3 to 12.',
    resolve: (c) => down(c.p('3'), c.d.scale / 3 + ELBOW_PLUS),
  },
  {
    id: '7X',
    part: 'top sleeve',
    book: '7x is 1½″ above 7. Shape the hindarm and cuff, as shown.',
    reading:
      'The cuff\'s **forearm corner**: 1½in above 7 — toward the head, along the forearm line. The forearm runs from 5 through 12 to it, and the cuff from 11 to it, so the cuff is raked: its forearm end stands 1½in nearer the head than its hindarm end.',
    resolve: (c) => right(c.p('7'), CUFF_FOREARM_UP),
  },

  // -- the under-half --------------------------------------------------------------------
  {
    id: '5U',
    part: 'under-half',
    book: 'For the under-half, measure back ½″ from 5, and continue right down forearm to the cuff.',
    reading:
      'The **under-half\'s forearm top**, ½in back from 5 toward 2 — into the sleeve — with its forearm carried down parallel to the top\'s, ½in inside it. Vol. I\'s 16, at ¾. Not lettered on the page.',
    resolve: (c) => up(c.p('5'), UNDER_HALF_IN),
  },
  {
    id: '12U',
    part: 'under-half',
    book: '…and continue right down forearm to the cuff.',
    reading: 'The under-half\'s forearm at the elbow, ½in inside 12 up the elbow line. Not lettered on the page.',
    resolve: (c) => up(c.p('12'), UNDER_HALF_IN),
  },
  {
    id: '7XU',
    part: 'under-half',
    book: '…and continue right down forearm to the cuff.',
    reading:
      'The under-half\'s forearm at the cuff, ½in inside 7x along the cuff line — where the plate\'s second forearm line meets the cuff. Not lettered on the page.',
    resolve: (c) => along(c.p('7X'), c.p('11'), UNDER_HALF_IN),
  },
  {
    id: '3X',
    part: 'under-half',
    book: '3x from 3 = 1″; continue to ½″ inside 11.',
    reading: 'The **under-half\'s hindarm at the elbow**, 1in inside 3 down the elbow line. Its hindarm is ruled from here both ways: to UT at the head and to ½in inside 11 at the cuff.',
    resolve: (c) => down(c.p('3'), UNDER_HINDARM_IN),
  },
  {
    id: '11U',
    part: 'under-half',
    book: '3x from 3 = 1″; continue to ½″ inside 11.',
    reading: 'The under-half\'s hindarm at the cuff, ½in inside 11 along the cuff line. Not lettered on the page.',
    resolve: (c) => along(c.p('11'), c.p('7X'), UNDER_HALF_IN),
  },
  {
    id: 'UT',
    part: 'under-half',
    book: 'Square in from 10. Measure round the under-scye of the coat and apply this amount, plus about ¾″, to the under-half of sleeve at this part, as shown. The top of the hindarm will be located on the short line squared in from 10.',
    reading:
      'The **top of the under-half\'s hindarm**: on the line squared in from 10 — through 10, square to the line 1–2, into the sleeve — where the under hindarm from 3x reaches it. 3x is the inch inside 3, and the plate runs the under hindarm from 3x level with the line 1–2–3–4 to that short line, 1¼in below it at 10; here it is carried level, so UT is 1in below the line. The under scye is then drawn from 5U round through 8 to it "as shown", and the coat\'s under scye plus ¾ is the length that run should measure — printed against it in the drawn table, not solved for. Not lettered on the page.',
    resolve: (c) => at(c.p('10').x, c.p('3X').y),
  },
  {
    id: 'BG',
    part: 'under-half',
    book: '…apply this amount, plus about ¾″, to the under-half of sleeve at this part, as shown.',
    reading:
      '**This repo\'s id, not the page\'s:** the under scye\'s **bulge**, `underScyeBulge` behind the line squared from 2, midway between 8 and 5U — where the plate draws the run at its fullest. The fair curve from UTS through 8 to 5US is drawn through it.',
    resolve: (c) => at(c.p('2').x - figureIn(UNDER_SCYE_FIGURES, 'underScyeBulge', c.t), (c.p('8').y + c.p('5U').y) / 2),
  },
  {
    id: 'UTS',
    part: 'under-half',
    book: '(the page writes nothing; the plate draws a V here — see the header)',
    reading:
      '**This repo\'s id, not the page\'s:** where the **under scye starts** — the apex of the notch at UT: ¼in from UT at `notchBearing` below the hindarm\'s line produced, toward the head and into the sleeve, which is where the plate draws it. The STEP from UT to here is in the outline, Vol. I\'s 19 → S19; the top sleeve\'s 10 lands on UT when the hindarm seam is closed.',
    resolve: (c) => notchAtUT(c).apex,
  },
  {
    id: 'UTN',
    part: 'under-half',
    book: '(the page writes nothing; the plate draws a V here — see the header)',
    reading:
      '**This repo\'s id, not the page\'s:** the end of the notch\'s **tick** at UT — on the hindarm\'s line produced, where the V\'s second leg, ¼in from UTS, comes back to it. A mark, not an edge.',
    resolve: (c) => notchAtUT(c).tick,
  },
  {
    id: '5US',
    part: 'under-half',
    book: '(the page writes nothing; the plate\'s V at 5U cannot be read — five lines leave the dot at 5)',
    reading:
      '**This repo\'s id, not the page\'s:** where the **under scye ends** — the apex of the notch at 5U: ¼in from 5U at `notchBearing` off the forearm\'s line produced, toward the head and into the sleeve, the same V as at UT. The step from here to 5U is in the outline, Vol. I\'s S16 → 16; the top sleeve\'s 5 lands on 5U when the forearm seam is closed.',
    resolve: (c) => notchAt5U(c).apex,
  },
  {
    id: '5UN',
    part: 'under-half',
    book: '(the page writes nothing; the plate\'s V at 5U cannot be read — five lines leave the dot at 5)',
    reading: '**This repo\'s id, not the page\'s:** the end of the notch\'s **tick** at 5U, on the forearm\'s line produced. A mark, not an edge.',
    resolve: (c) => notchAt5U(c).tick,
  },
];

export interface DraftedLadiesSleeve {
  readonly points: LadiesSleevePoints;
  readonly d: LadiesSleeveDerived;
}

export function draftLadiesSleeve(
  m: LadiesSleeveMeasures = LADIES_SLEEVE_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedLadiesSleeve {
  const d = ladiesSleeveDerived(m);
  return { points: resolvePoints(LADIES_SLEEVE_POINTS, m, d, 'draftLadiesSleeve', t), d };
}

/** The distance 1 → 5 as drafted, for the drawn table. */
export function oneToFive(p: LadiesSleevePoints): number {
  return dist(p['1'], p['5']);
}
