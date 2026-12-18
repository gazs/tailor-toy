/**
 * The Plus Fours draft — MTOC Vol. I, Diagram 8, pp. 71–73 — as a reviewable
 * table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * Same shape as its two siblings in this directory — see `plainTopTrousers.ts`'s
 * header for the three fields. What is different here is the **garment**: this is
 * the breeches half of Ch VIII, not a trouser. So every `reading` says which point
 * of MTOC's own **Diagram 2** (the plain-top, the book's stated "basis for all
 * trousers construction") plays the same structural role, and where the plus-four
 * departs from it. A point whose plain-top counterpart cannot be named is a point
 * that has not been understood.
 *
 * `npm run draft:table:plus-fours` prints it, and
 * `docs/sources/mtoc/plus-fours/README.md` has the transcription and the plate fit.
 *
 * ---------------------------------------------------------------------------
 * WHAT MAKES IT A PLUS-FOUR RATHER THAN A TROUSER
 * ---------------------------------------------------------------------------
 * Three things, and all three are anatomy before they are style — MTOC's own
 * Ch IV, *Anatomy for Tailors*, states each of them:
 *
 * - **The leg is cut open.** The hip is a ball-and-socket joint, so *"the thigh-bone
 *   keeps its length as it revolves … leg garments for riding or extended movement
 *   should be cut open"* (p. 25). That is what `19 from 0 is 2″` and `18 from 17 is
 *   2″` buy: two inches of width outside the main construction line, at the fork
 *   line and again at the small, which no straight-legged draft here has.
 * - **The band sits at the small, and the small is a place on the leg.** Ch IV's
 *   guide to the proportionate figure (p. 27): *"Knee from fork 2″ less than half
 *   length of leg; small, 2″ to 2½″ below knee and calf about 3″ to 3½″ below
 *   small."* Diagram 2 puts its knee line at ½ leg **less 2″** below the fork.
 *   This draft's 8 is at ½ leg — exactly 2in lower, which is the guide's *small*,
 *   the narrowing under the kneecap and the one place below the knee where a band
 *   will stay put. So `8 from 1 is ½ leg measure` is not an arbitrary fraction: it
 *   is where the garter goes, which is why the leg's width there is taken from the
 *   **small measure** and why the book calls that measure "small, or garter".
 *   Ch VII, p. 42 confirms it from the measuring side — the cutter is expected to
 *   take *"a measure from fork to small on the inside leg"*, which is this span.
 * - **The fall-over is length for a hinge.** The knee is a hinge, *"hence baggy
 *   knees in trousers, the necessity of extra length over the knees in breeches"*
 *   (p. 26). 9 hangs 8–11in below the small so the surplus falls back over the
 *   band; the hem is not where the leg ends, it is where the drape ends. Ch VII
 *   again: *"a certain amount, decided by the taste of cutter or customer, is
 *   allowed beyond the small when cutting."*
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here.
 *
 * The origin is the book's own **0**, on the fork line at the **side-seam** end —
 * so the draft runs out to the left of it and **x is negative almost everywhere**.
 * Left to right on the fork line the order is `3x · 3 · 15 · 2 · 1 · 0 · 19`, the
 * reverse of the order the instructions name them in. That is the plain-top's
 * frame; only the numbering has changed, and 19 is the one thing that stands to
 * the *right* of the origin.
 *
 * Heights, for orientation:
 *
 *     23  . . . . . the top of the seat seam   ⅙ scale up the seat line from 22
 *     4–5 . . . . . the waist line             rise less the waistband, above the fork
 *     6 . . . . . . a front-edge station       ⅓ scale above the fork line
 *     0–1–2–3 . . . the fork line              y = 0, the main construction line
 *     8 . . . . . . the small, the band line   ½ leg below the fork
 *     10  . . . . . the fall-over's midpoint
 *     9 . . . . . . the bottom line            8–11in below the small
 */

import type { Point } from '../../geom/types';
import type { Derived } from '../measures';
import { derive } from '../measures';
import { validateBreeches, type BreechesMeasures } from '../breechesMeasures';
import {
  along,
  alongBisector,
  at,
  dist,
  down,
  halfway,
  left,
  normalTo,
  onLineAtY,
  rayMeetsLine,
  right,
  sweep,
  up,
} from '../bookGeometry';
import { resolvePoints } from '../engine';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';
import { BAND_DEPTH, BAND_FINISHED_WIDTH, bandEndGeometry } from './pleatedTopTrousers';

/**
 * The five measures a plus-four is drafted from — and it is **five, not six**.
 *
 * The book: *"MEASURES (as for trousers): 42½″ side; 30½″ leg; 32″ waist; 38″
 * seat; 12½″ small, or garter."* Neither the knee nor the bottom is taken, and
 * the **small** replaces them both.
 *
 * The type moved out to `breechesMeasures.ts` when A First Course's plus-fours
 * turned up taking the identical five; that file has the reasoning, and the
 * alias is kept here so this draft's own name for its measures still reads.
 */
export type PlusFoursMeasures = BreechesMeasures;

export type PlusFoursPointId =
  // the topside
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19'
  // the two pleats' mouths, which the book gives depths for and no positions
  | 'F1' | 'F2' | 'S1' | 'S2'
  // the underside
  | '3x' | '20' | '21' | '22' | '23' | '23s' | '24' | '25' | '26' | '27' | '28'
  // Section A, the waistband
  | 'wb0' | 'wb1' | 'wb2' | 'wb3' | 'wb4' | 'wb5'
  | 'G' | 'H'
  // Section B, the garter
  | 'g1' | 'g2' | 'g3' | 'g4' | 'g5' | 'g6' | 'g7' | 'g8' | 'g9';

export type DraftCtx = GenericDraftCtx<PlusFoursPointId, PlusFoursMeasures, Derived>;
export type PointDef = GenericPointDef<PlusFoursPointId, PlusFoursMeasures, Derived>;

/** The book's own worked example, p. 71. */
export const PLUS_FOURS_EXAMPLE_MEASURES: PlusFoursMeasures = {
  sideseam: 42.5,
  leg: 30.5,
  waist: 32,
  seat: 38,
  small: 12.5,
};

/**
 * The two pleats, p. 71: *"5 from 4 is ¼ waist measure plus allowance for two
 * pleats. (The front pleat may be 1¾″ deep and the side one 1¼″.)"*
 *
 * **Read**, and read twice: MTOC's Diagram 3 states the same pair for its own
 * pleated top — *"1¾″ for the front pleat and 1¼″ for the rear one"* — so the two
 * drafts agree on the figures without either being the other's source. What
 * Diagram 8 does *not* say is where along the waist they fall; see `F1` and `S1`.
 */
export const FRONT_PLEAT = 1.75;
export const SIDE_PLEAT = 1.25;

/**
 * How far down the piece the pleats' fold lines are marked.
 *
 * **Notation, not geometry** — nothing measured hangs off it. Off the engraving,
 * where the two hatched wedges die out about four inches below the waist line.
 * Diagram 3 draws its front pleat's fold running all the way down to the fork
 * line instead, and that difference is the plate's rather than the text's.
 */
export const PLEAT_FOLD_DEPTH = 4;

/**
 * How far the hem hangs below the small — the **fall-over**.
 *
 * > "9 from 8 may be made 8″ to 11″, according to style desired."
 *
 * **A choice from a stated range**, and the one figure in this draft that is
 * purely style: it is what makes a plus-*four* rather than a plus-six, and the
 * book says as much twice. The draft's own opening: *"The amount of 'fall-over'
 * must be made in accordance with the customer's desires. In the present draft a
 * moderate amount is shown."* And Ch VII's plus-fours section, p. 42, from the
 * measuring side: *"A certain amount, decided by the taste of cutter or customer,
 * is allowed beyond the small when cutting."* Both make it taste rather than fit,
 * and both confirm that 8 is the small and 9 is 8 plus the allowance.
 *
 * Closed at **10in** by the plate, which is entitled to close it because the
 * question is which of five drawn possibilities the engraver used, not what a
 * distance is. Fitting the whole draft against the engraving with 8, 9, 10, 10½
 * and 11 gives rms residuals of 0.57, 0.36, **0.28**, 0.33 and 0.42in — a clean
 * minimum, and the drawn 8→9 measures 10.3in directly.
 *
 * Listed for the tailor: this arguably belongs in `PlusFoursMeasures` rather than
 * here, since the book hangs it on the customer. See the source README.
 */
export const FALL_OVER_DROP = 10;

/**
 * How much wider the underside is drafted at the small — *"25 from 16 is ¾″ to
 * 1″"*, and again *"27 from 18 is ¾″ to 1″"*.
 *
 * **A choice from a stated range**, taken as the top of it, on three counts.
 * The engraving draws 1.03in and 1.07in. Diagram 2 states the same construction
 * flat — *"24 from 18 is 1″"* — and the tailor has settled what that inch is:
 * **width**, not allowance, *"that's where all the 4 seams are added into the
 * draft … you make the piece a whole 1in wider at that point"*. And an inch is
 * four ¼in turnings exactly, which is the number of cut edges the leg has at that
 * height.
 *
 * **What does not follow from it**: at the hem the underside is only ½in wider a
 * side (*"26 from 11 is ½″"*), so the two lower legs are **not translates of each
 * other** the way every other draft here has them, and they do not come out the
 * same length. That is this draft's own doing rather than a misreading — the leg
 * narrows into the garter and the surplus is gathered — and it is why the
 * plus-fours has rows of its own in `test/draft/inseams.test.ts`.
 */
export const UNDERSIDE_WIDENING = 1;

/**
 * How far the underside's two hem corners sit below the topside's.
 *
 * > "26 from 11 is ½″, **and is dropped a little below the topside**." … "28 from
 * > 13 is ½″, and is dropped a little below the topside."
 *
 * **A guess.** "A little" is the whole of the book's figure, twice. A quarter inch
 * is taken because it is this system's own unit — the seam — and because the
 * engraving draws about 0.18in at 26. Listed for the tailor.
 */
export const HEM_CORNER_DROP = 0.25;

/**
 * How much the waist total runs over half the waist measure.
 *
 * > "place this amount at 22 and continue to 24 — **½ waist plus 2″**."
 *
 * A **shared total** and not a span, the same grammar as Diagram 2's own waist and
 * `docs/reading-tailoring-drafts.md` §2: the topside's net 4→5 and the underside's
 * 22→24 together come to half the waist plus 2in. On the book's figures that
 * leaves the underside 10in exactly.
 */
export const WAIST_TOTAL_OVER_HALF = 2;

/** Half an inch taken out of the underside's top edge — *"Take out ½″ dart as shown."* **Read**. */
export const DART_WIDTH = 0.5;

/**
 * How long that dart is. **Not stated**, and borrowed per the tailor's own rule:
 * *"if the length of the dart is not stated, check how long the other similar
 * trouser had it."* The similar draft is MTOC's own pleated top — same book, same
 * chapter, same separate waistband, and therefore the same **open V dart** rather
 * than the plain-top's fish — which carries 4½in.
 */
export const DART_LENGTH = 4.5;

/**
 * The garter's tapered end, Section B — the figures its shape takes.
 *
 * The book gives none of them: *"Continue the same width to the line at 1 and **taper
 * off, as indicated**."* "As indicated" points at the engraving, which makes the
 * drawing the instruction here rather than merely evidence about one — the one place
 * in this draft where that is so. So these are **read**, and read as proportions of
 * the garter's own dimensions. Section B is drawn 86.8 px/in along its length and
 * 68 px/in across it (the engraver squeezed it into a narrow column), so the two
 * directions are measured against their own scales.
 *
 * It is a **tongue**, not a taper: the edge swoops in from the full width, comes to
 * its narrowest well short of the end, flares a shade, and finishes in a gable.
 * Measured from the tip inward, and confirmed by the tailor:
 *
 * | | drawn | taken as |
 * | --- | --- | --- |
 * | the gable, straight-sided, to a point on the centre line | 0.48in | **½in** |
 * | the width at the gable's shoulders | 1.32in | **1¼ + ¹⁄₁₆in** |
 * | where the tongue is **narrowest** | ~1.6in from the tip | **1¾in** from the tip |
 * | the width there | 1.26in | **1¼in** — half the garter |
 * | the whole end, beyond the line at 1 | 4.01in | **4in** |
 *
 * The tailor on the last two: *"the tongue should be narrowest about 1 3/4 away from
 * the end point, and it's ok if the curve slightly narrows the piece to be narrower
 * than at the end."* So the waist is genuinely a waist — ¹⁄₁₆in inside the width the
 * piece has at the gable — which is what stops the end reading as a wedge.
 *
 * **And the swoop is a J**, the tailor's own word: *"the illustration shows it
 * forming a J shaped curve into the end triangle bit"*, with *"its ok if the line
 * only straightens out to a right angle about 1/2\" away from the end of the line."*
 * So the edge is asked to be running along the strip only by the time it reaches the
 * gable's shoulder, and everything before that is one long curve.
 * `plusFoursTrouserPieces.ts#garter` builds it and records the readings discarded on
 * the way.
 */
export const GARTER_TAPER = 4;
export const GARTER_GABLE = 0.5;
export const GARTER_TAB_WAIST = 1.75;
export const GARTER_TAB_WIDTH = 1.25;
export const GARTER_END_WIDTH = 1.25 + 1 / 16;

/**
 * The garter's width, *"3 from 2 is 2½″"*. **Read**, and the book's own "as desired".
 *
 * Its *length* — `small + ½″`, two seams and no ease — is right because of how the
 * measure is taken rather than in spite of it. Ch VII, p. 42: *"The garter measurement
 * is taken round the small, but the tape is not held so tightly as it is when taking
 * the same dimension for breeches"*, where the breeches' small is one of four
 * *"always taken close, with the tape passing over the bare leg"* (p. 41). The ease is
 * in the measure, so the band adds none.
 */
export const GARTER_WIDTH = 2.5;

/**
 * The unit direction the **seat seam** is squared onto at 20 — *"place the square
 * at 20 and draw the seat line to 22 and 23"* — pointing up the piece, toward 4.
 */
function squaredAt20(c: DraftCtx): Point {
  return normalTo(c.p('20'), c.p('21'), c.p('20'), c.p('4'));
}

// -- the draft ----------------------------------------------------------------

export const PLUS_FOURS_POINTS: readonly PointDef[] = [
  // -- the topside ------------------------------------------------------------

  {
    id: '0',
    part: 'topside',
    book: 'O is the starting-point.',
    reading:
      'The origin, on the **fork line** at the side-seam end, so every point of the leg lies at negative x and only 19 stands to the right of it. Diagram 2\'s **1** — the foot of the fly, where its own main construction line crosses the fork — reached from the other side: that draft hangs its numbering on a vertical and works across, this one lays the fork line down first and works out from it.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'topside',
    book: '1 from 0 is ⅓ scale.',
    reading:
      'Left from 0 along the fork line. **1 is the leg centre**, not a point on any seam: the vertical down from it carries the small at 8, the fall-over\'s midpoint at 10 and the bottom at 9, and 11/12 are set out either side. Diagram 2\'s **3**, "3 from 1 is ⅓ scale" — the same span, the same fraction, the same job.',
    resolve: (c) => left(c.p('0'), c.d.scale / 3),
  },
  {
    id: '2',
    part: 'topside',
    book: '2 from 1 is ⅙ scale.',
    reading:
      'Left from 1 along the fork line. The foot of the topside\'s **front vertical**: 4, 6 and 20 all stand on it. Diagram 2\'s **4**, "4 from 3 is ⅙ scale" — a fraction easily misread as an eighth (`docs/mistakes.md` §12c), so it is worth saying that the two drafts agree on it independently.',
    resolve: (c) => left(c.p('1'), c.d.scale / 6),
  },
  {
    id: '3',
    part: 'topside',
    book: '3 from 2 is ⅙ scale plus ¼″.',
    reading:
      'Left from 2 along the fork line: the **topside\'s fork**. Diagram 2\'s **5**, "5 from 4 is ⅙ scale plus ¼″", word for word. So the topside spans 12⅞in on the fork line on both drafts, and everything that makes this a plus-four begins outside that — at 19.',
    resolve: (c) => left(c.p('2'), c.d.scale / 6 + 0.25),
  },
  {
    id: '4',
    part: 'topside',
    book: 'Square up from 2 and make 4 from 2 the amount of the rise (12″ in this case) less the width of the waistband, which is usually 1¾″.',
    reading:
      'Up the front vertical by the bodyrise less the band: the **waist line**, where the trouser body stops and Section A takes over. The rise falls out as side-seam less leg — 42½ − 30½ = 12in, which is the book\'s own parenthesis — so the "12″" is arithmetic and not a sixth measure. The 1¾in is corroborated by Section A twice over: "4 from 0 is 2¼″ (width of band plus two seams)" closes as 1¾ + 2 × ¼, and 5 is "1¾″ from 2". Diagram 2\'s **6** stands at the top of its own fly vertical, but *added* ½in there for making-up where this one subtracts a band.',
    resolve: (c) => at(c.p('2').x, c.d.bodyrise - BAND_FINISHED_WIDTH),
  },
  {
    id: '5',
    part: 'topside',
    book: 'Square out from 4; 5 from 4 is ¼ waist measure plus allowance for two pleats. (The front pleat may be 1¾″ deep and the side one 1¼″.)',
    reading:
      'Right from 4 along the waist line: the top of the **side seam**. A quarter of the waist is the topside\'s net share — Diagram 2\'s **10** takes the same quarter — and the 3in of pleat is folded away, which is why the underside\'s waist is measured against 4→5 *"not including the pleat allowance"*. 5 lands 1½in to the right of the main construction line, which no plain-top point does.',
    resolve: (c) => right(c.p('4'), c.m.waist / 4 + FRONT_PLEAT + SIDE_PLEAT),
  },
  {
    id: '6',
    part: 'topside',
    book: '6 from 2 is ⅓ scale.',
    reading:
      'Up the front vertical by ⅓ scale — 6⅓in above the fork line, a little over three-fifths of the way to the waist. Where the front edge **leaves the vertical**: above 6 it runs dead straight up to 4, below it the fork is shaped. Diagram 2\'s **12** does that job there, at ⅓ scale above its own fork line, reached as two ⅙s. Same height, same duty, one instruction instead of two.',
    resolve: (c) => up(c.p('2'), c.d.scale / 3),
  },
  {
    id: '7',
    part: 'topside',
    book: 'Halve the fork angle at 2 and make 7 about half the distance from 2 to 3 plus ¼″.',
    reading:
      'On the **bisector of the angle at 2** — between the arm up toward 4 and the arm out along the fork line to 3 — at half of 2→3 plus ¼in. The angle is a right one so the bisector runs at 45°, but it is written as a bisector because that is what the book says. Diagram 2\'s **13**, the same construction on its own fork corner and the same "plus ¼″". Measured off the engraving at 1.81in against 1.96in stated.',
    resolve: (c) => alongBisector(c.p('2'), c.p('4'), c.p('3'), dist(c.p('2'), c.p('3')) / 2 + 0.25),
  },
  {
    id: '8',
    part: 'topside',
    book: 'Square down from 1 to locate 8 and 9. 8 from 1 is ½ leg measure.',
    reading:
      'Down the leg centre by half the leg: **the small — the line the garter buttons on**, and the reason the fraction is a half. Ch IV\'s guide to the proportionate figure puts the knee "2″ less than half length of leg" from the fork and the small "2″ to 2½″ below knee", so ½ leg lands on the small, and the leg\'s width here is taken from the **small measure** rather than from a knee. Diagram 2\'s **17** is the knee line, two inches higher; this draft has no knee line at all, because it needs none. **And this fraction stands in for a measure the book expects the cutter to take**: Ch VII\'s plus-fours section (p. 42) says the usual way is to proceed as for trousers *"with the addition of a measure from fork to small on the inside leg"*, and the sibling Riding Breeches draft offers both routes in the same breath — *"12 from 11 is ½ leg less 2″ (or length taken to knee)"*. Diagram 8 gives only the proportional one, so that is what is implemented; whether it should take the measured span instead is listed for the tailor.',
    resolve: (c) => down(c.p('1'), c.m.forkToSmall ?? c.m.leg / 2),
  },
  {
    id: '9',
    part: 'topside',
    book: '9 from 8 may be made 8″ to 11″, according to style desired.',
    reading:
      'Further down the leg centre by the **fall-over** — the surplus length that hangs below the band and folds back over it, which is what a plus-*four* is named for. Ch VII, p. 42 names it from the measuring side: *"a certain amount, decided by the taste of cutter or customer, is allowed beyond the small when cutting"* — so 9 is 8 plus a taste figure, which is exactly what "8″ to 11″, according to style desired" is. Closed at `FALL_OVER_DROP`. Diagram 2 has no counterpart: its bottom line is the floor.',
    resolve: (c) => down(c.p('8'), c.m.overlap ?? FALL_OVER_DROP),
  },
  {
    id: '10',
    part: 'topside',
    book: '(If the actual amount of "fall-over" has been added to the leg length when measuring, it will be applied from 1 to 10; the distance from 9 to 10 will then be made the same as from 8 to 10.)',
    reading:
      'Midway between 8 and 9 on the leg centre. The parenthetical is an **alternative route to the same three points**: measure the leg with the fall-over already in it, mark that length at 10, and then set 9 as far below 10 as 8 is above — which makes 10 the midpoint either way round. Drawn as a short dashed cross, and on the engraving it sits within 0.35in of the midpoint. Not on any edge; it is here because the book names it and the Inspect tool should be able to explain it.',
    resolve: (c) => halfway(c.p('8'), c.p('9')),
  },
  {
    id: '11',
    part: 'topside',
    book: 'Square out from 9 to 11 and 12; both these distances are made ¼ small, or garter, plus 1″.',
    reading:
      'Left from 9 along the bottom line — the **inseam** side. A quarter of the small each way makes the topside half the small wide, and the 1in each side is the fullness the cuts and the gathering take up when the hem is set into the garter. Diagram 2\'s **15**, ¼ bottom measure from its own 14, by the identical construction against a different measure.',
    resolve: (c) => left(c.p('9'), c.m.small / 4 + 1),
  },
  {
    id: '12',
    part: 'topside',
    book: 'Square out from 9 to 11 and 12; both these distances are made ¼ small, or garter, plus 1″.',
    reading:
      'Right from 9 — the **side-seam** side, and a construction point rather than a corner: the corner itself is 13, half an inch below. Diagram 2\'s **16**.',
    resolve: (c) => right(c.p('9'), c.m.small / 4 + 1),
  },
  {
    id: '13',
    part: 'topside',
    book: 'Drop ½″ from 12 to 13.',
    reading:
      'Straight down from 12: the topside\'s **bottom outer corner**, where the side seam lands. The half inch tips the hem so it hangs level once the leg is worn round the calf — the same reason Diagram 2 hollows its own bottom, in the opposite direction because a plain bottom falls on the instep and this one is gathered into a band.',
    resolve: (c) => down(c.p('12'), 0.5),
  },
  {
    id: '14',
    part: 'topside',
    book: '… join the latter point to 11, adding about ⅜″ round, as at 14.',
    reading:
      'The **round on the bottom edge**: ⅜in outside the straight line 11–13, taken at the leg centre, which is where the engraving draws its dot. So the hem bows *away* from the piece and 14 is its deepest point — the counterpart of the hollow the underside gets from 26 to 28, the two together making the hem hang round the leg. Diagram 2\'s **22** is the same idea inverted (it hollows ½in *up*), for a plain bottom rather than a gathered one. "About" is the book\'s own hedge; the engraving draws 0.30in.',
    resolve: (c) => {
      const onChord = rayMeetsLine(c.p('9'), { x: 0, y: -1 }, c.p('11'), c.p('13'));
      const n = normalTo(c.p('11'), c.p('13'), onChord, c.p('9'), true);
      return { x: onChord.x + n.x * 0.375, y: onChord.y + n.y * 0.375 };
    },
  },
  {
    id: '15',
    part: 'topside',
    book: '15 from 3 is ¾″ and marks the position of the "dress"; this is illustrated by the dash lines.',
    reading:
      'Right from the fork along the fork line. The **dress** — the room left on one side for how the customer dresses, cut on the right topside only, which MTOC p. 38 insists is noted in the order book because *"each leg of the trousers is cut in a particular way"*. Diagram 2\'s **21**, also ¾in and also horizontal. **15 is load-bearing whether or not the dress is cut**: the vertical down from it locates 16, and 16 is the pivot the underside\'s fork is swept about.',
    resolve: (c) => right(c.p('3'), 0.75),
  },
  {
    id: '16',
    part: 'topside',
    book: 'Square down from 15 to 16 and shape the leg-seam to 11, running its upper part into point 3.',
    reading:
      'Straight down from 15 to the small: 15\'s x at 8\'s y. A point **on the inseam** — the seam passes through it on its way from 3 down to 11 — and the **pivot the underside\'s fork is swept about**. Diagram 2\'s **18**, its own knee on the inseam side, which is its sweep pivot too.',
    resolve: (c) => at(c.p('15').x, c.p('8').y),
  },
  {
    id: '17',
    part: 'topside',
    book: 'Square down from 0 to 17.',
    reading:
      'Straight down the main construction line to the small: 0\'s x at 8\'s y. A construction point only — the side seam passes two inches outside it. Diagram 2 has no counterpart, because nothing there stands off the construction line.',
    resolve: (c) => at(c.p('0').x, c.p('8').y),
  },
  {
    id: '18',
    part: 'topside',
    book: '18 from 17 is 2″.',
    reading:
      'Right from 17: the **side seam at the small**, two inches outside the construction line. With 19 this is the whole of the extra width the style carries above the band, and it is the anatomy of Ch IV in two figures — *"leg garments for riding or extended movement should be cut open"*. Diagram 2\'s **19** sits at its own knee, but on the construction side of the line rather than outside it.',
    resolve: (c) => right(c.p('17'), 2),
  },
  {
    id: '19',
    part: 'topside',
    book: '19 from 0 is 2″.',
    reading:
      'Right from 0 along the fork line: the **side seam at the fork line**. The same two inches as at 18, so the leg is cut open by a constant amount between the two lines rather than flaring. Diagram 2\'s side seam has no fork-line point at all — "draw the side-seam from 10 through 8 to 19 (ignoring point 1)" says so outright — which is exactly the difference between a trouser and a plus-four at this height.',
    resolve: (c) => right(c.p('0'), 2),
  },

  // -- the two pleats ---------------------------------------------------------
  //
  // The book gives their depths and nothing else. Both placements are borrowed
  // from MTOC's own Diagram 3, which states the same two figures and does place
  // them; see the source README's question list.

  {
    id: 'F1',
    part: 'topside',
    book: '(The front pleat may be 1¾″ deep and the side one 1¼″.)',
    reading:
      'The front pleat\'s **forward edge**, on the leg centre carried up to the waist line — 1\'s x at 4\'s y. **The position is borrowed, not read**: Diagram 3 marks its pleats "by continuing the line from 3 to C", 3 being its own leg centre, which is the tailor\'s usual rule for a forward pleat. The engraving agrees to 0.15in.',
    resolve: (c) => at(c.p('1').x, c.p('4').y),
  },
  {
    id: 'F2',
    part: 'topside',
    book: '(The front pleat may be 1¾″ deep and the side one 1¼″.)',
    reading: 'The front pleat\'s **back edge**, 1¾in along the waist line. F1→F2 is the mouth the pleat folds away.',
    resolve: (c) => right(c.p('F1'), FRONT_PLEAT),
  },
  {
    id: 'S1',
    part: 'topside',
    book: '(The front pleat may be 1¾″ deep and the side one 1¼″.)',
    reading:
      'The side pleat\'s **forward edge**. Its centre is put halfway from F2 to the top of the side seam at 5, which is Diagram 3\'s rule — "measuring from D to E a distance of about half that of D to 17 and dividing the amount of the rear pleat (1¼″) at point E" — so the 1¼in is divided about that centre, ⅝in each side. **The loosest agreement in the draft**: the engraved mouth sits 0.45in forward of this, inside the plate\'s slop but only just. Listed for the tailor.',
    resolve: (c) => left(halfway(c.p('F2'), c.p('5')), SIDE_PLEAT / 2),
  },
  {
    id: 'S2',
    part: 'topside',
    book: '(The front pleat may be 1¾″ deep and the side one 1¼″.)',
    reading: 'The side pleat\'s **back edge**, 1¼in from S1. F1→F2 and S1→S2 together are the 3in of pleat allowance in 4→5.',
    resolve: (c) => right(c.p('S1'), SIDE_PLEAT),
  },

  // -- the underside ----------------------------------------------------------
  //
  // Drafted over the cut-out topside rather than beside it — Diagram 8 draws the
  // two on top of each other in one figure — so every point below is measured off
  // a topside point or swept about one, exactly as Diagram 2's Section B is.

  {
    id: '3x',
    part: 'underside',
    book: 'With 16 as a pivot, sweep out from 3 to 3x. 3x from 3 is ¹⁄₁₂ scale plus ½″.',
    reading:
      'Arc centred on the topside\'s 16 through the topside\'s fork at 3; 3x is ¹⁄₁₂ scale plus ½in along it, swinging **out** — away from the piece, so it lands left of 3 and a little below. Diagram 2\'s **23**, "with point 18 as a pivot, sweep out from 5 to 23 … ¹⁄₁₂ scale plus ½″", word for word, and it inherits that instruction\'s open question: equal radii from the pivot do not by themselves make the two inseams equal, because the underside walks from 25 and not from 16. See `test/draft/inseams.test.ts`. The engraving draws this span 0.33in short, which is left as the plate\'s.',
    resolve: (c) => sweep(c.p('16'), c.p('3'), c.d.scale / 12 + 0.5, 1),
  },
  {
    id: '20',
    part: 'underside',
    book: '20 from 2 is ⅙ scale.',
    reading:
      'Up the front vertical from 2 by ⅙ scale — half the height of 6, on the same line. The **lower anchor of the seat angle line**, and the elbow the seat seam turns on: below it the seam runs out to the fork, above it it is ruled square off the 20–21 line. Diagram 2 anchors the same line on 21 and L instead, both hung off the cut-out topside; this draft takes one end off the front vertical and the other off the main construction line, which is simpler and does the same work. See `docs/reading-tailoring-drafts.md`, "The seat angle line".',
    resolve: (c) => up(c.p('2'), c.d.scale / 6),
  },
  {
    id: '21',
    part: 'underside',
    book: '21 from 0 is ½″.',
    reading:
      'Half an inch **above 0**, on the main construction line. The upper anchor of the seat angle line — so the line 20–21 falls as it runs outward, and squaring off it at 20 slants the underside back over the seat by just that much. Ch IV, p. 26 is what the slant is for: *"seat angle … describes the increased length given over the seat when the angle of the body is acute"*, and a plus-four is cut for a figure that bends.',
    resolve: (c) => up(c.p('0'), 0.5),
  },
  {
    id: '22',
    part: 'underside',
    book: 'Connect 20–21, place the square at 20 and draw the seat line to 22 and 23.',
    reading:
      'Where the line **squared off 20–21 at 20** crosses the waist line. Not a corner and not on the finished edge: it is where the seat seam passes the topside\'s waist level, and it is the point the underside\'s own waist is measured from. Diagram 2\'s **A**, the crossing of its seat angle line with its top line, reached by the mirror-image construction. The predicted crossing lands 3px from the engraved dot at 600dpi, which is the check that the perpendicular is read right.',
    resolve: (c) => onLineAtY(c.p('20'), { x: c.p('20').x + squaredAt20(c).x, y: c.p('20').y + squaredAt20(c).y }, c.p('4').y),
  },
  {
    id: '23',
    part: 'underside',
    book: 'The latter point is ⅙ scale above 22.',
    reading:
      'A further ⅙ scale up the squared line: the **back rise**, the height the underside stands above the topside\'s waist at the seat seam. Diagram 2\'s **B**, which stands 3in above its own A; here it is 3⅙in, and expressed as a fraction of the scale rather than as a flat figure. "Above" is taken along the line, because the line is what 22 was located on.',
    resolve: (c) => {
      const n = squaredAt20(c);
      return { x: c.p('22').x + n.x * (c.d.scale / 6), y: c.p('22').y + n.y * (c.d.scale / 6) };
    },
  },
  {
    id: '23s',
    part: 'underside',
    book: '"Spring" out ½″ at 23 …',
    reading:
      'Half an inch square off the seat line **away from the piece** — the true top corner of the seat seam, where 23 itself is the end of the construction line. Diagram 2\'s **C**, "spring out ¾″ from B to C", the same move for the same reason. **This is the point that closes the draft**: the top edge runs from here to 24, and 23 falls on that line to 0.023in, though the spring is measured square off one line and 24 along another. Stated before it was checked; see the source README.',
    resolve: (c) => normalToward(c, '23'),
  },
  {
    id: '24',
    part: 'underside',
    book: 'Measure the topside from 4 to 5 (not including the pleat allowance), place this amount at 22 and continue to 24 — ½ waist plus 2″.',
    reading:
      'Along the **waist line** from 22, by the underside\'s share of the waist: the total less the topside\'s net 4→5, which is a quarter of the waist once the 3in of pleat is taken off. The **sharing rule** (§2), and Diagram 2\'s own — "place this amount at D and continue to 27 … making the total amount ½ waist plus 2″". On the book\'s figures the share is 10in exactly. The top of the underside\'s side seam, and Diagram 2\'s **27**; it lands 1in outside the topside\'s 5, which the engraving draws at 0.91in.',
    resolve: (c) => right(c.p('22'), c.m.waist / 2 + WAIST_TOTAL_OVER_HALF - topsideWaist(c)),
  },
  {
    id: '25',
    part: 'underside',
    book: '25 from 16 is ¾″ to 1″.',
    reading:
      'Left from 16 at the small: the underside\'s inseam corner, outside the topside\'s. Diagram 2\'s **24**, "24 from 18 is 1″", which the tailor has settled as **width** — the four ¼in turnings drafted onto the underside because the side seam does not fall at the true half. A stated range here; see `UNDERSIDE_WIDENING`.',
    resolve: (c) => left(c.p('16'), UNDERSIDE_WIDENING),
  },
  {
    id: '26',
    part: 'underside',
    book: '26 from 11 is ½″, and is dropped a little below the topside.',
    reading:
      'Half an inch outside the topside\'s bottom inner corner, and a little below it. **Only half an inch, against the inch at 25** — so the underside narrows onto the topside as it comes down to the band, and the two lower legs are not translates of each other the way Diagram 2\'s are. The drop is `HEM_CORNER_DROP`, a guess: "a little" is the book\'s whole figure.',
    resolve: (c) => down(left(c.p('11'), 0.5), HEM_CORNER_DROP),
  },
  {
    id: '27',
    part: 'underside',
    book: '27 from 18 is ¾″ to 1″.',
    reading: 'Right from 18 at the small: the underside\'s side seam, outside the topside\'s by the same `UNDERSIDE_WIDENING` as 25. Diagram 2 has no counterpart — its side seams share the same run below the seat line.',
    resolve: (c) => right(c.p('18'), UNDERSIDE_WIDENING),
  },
  {
    id: '28',
    part: 'underside',
    book: '28 from 13 is ½″, and is dropped a little below the topside.',
    reading: 'Half an inch outside the topside\'s bottom outer corner and `HEM_CORNER_DROP` below it — 26\'s counterpart at the other end of the hem, and the bottom of the underside\'s side seam.',
    resolve: (c) => down(right(c.p('13'), 0.5), HEM_CORNER_DROP),
  },
  {
    id: 'G',
    part: 'underside',
    book: 'Take out ½″ dart as shown.',
    reading:
      'The dart\'s mouth on the top edge, at its corner nearer 24 — **3½in back from 24 along that edge**. The book gives the width and nothing else; the position is Diagram 2\'s and Diagram 3\'s alike ("G from 28 is about 3½″", "about 3½″ from 22"), and here the engraving agrees closely: the drawn wedge meets the top edge 0.64 of the way from 23s to 24, against 0.655 predicted. The letter is this file\'s — Diagram 8 numbers nothing here.',
    resolve: (c) => along(c.p('24'), c.p('23s'), 3.5),
  },
  {
    id: 'H',
    part: 'underside',
    book: 'Take out ½″ dart as shown.',
    reading:
      'The dart\'s **terminating point**, `DART_LENGTH` from the mouth\'s centre toward 1 — the leg centre on the fork line, which is the direction both sibling drafts point their darts (each says "draw a line … to 3", 3 being their own leg centre). An **open V dart**, not a fish: the tailor\'s rule is that a fish belongs to a piece that runs on past the waist, and this one stops at a separate band, so the mouth sits on the waist and the dart closes downward. The drawn wedge runs about 3.0in; 4½in is Diagram 3\'s figure, borrowed per the tailor\'s rule for an unstated dart length, and the difference is listed for him.',
    resolve: (c) => {
      const [far, near] = plusFoursDartMouth(c.p('G'), c.p('23s'));
      const centre = halfway(far, near);
      const len = dist(centre, c.p('1'));
      return {
        x: centre.x + ((c.p('1').x - centre.x) / len) * DART_LENGTH,
        y: centre.y + ((c.p('1').y - centre.y) / len) * DART_LENGTH,
      };
    },
  },

  // -- Section A, the waistband -----------------------------------------------
  //
  // The book's own fresh 0–5, drafted here in a small frame below the bottom line
  // (wb0 sits 3in under 9) so the two numbering systems cannot collide. It is the
  // **same band as Diagram 3's**, instruction for instruction, so its shape
  // constants and end geometry are imported from that draft rather than restated:
  // if the tailor corrects one, the other follows.

  {
    id: 'wb0',
    part: 'waistband',
    book: 'Draw the line 0–1.',
    reading: 'The band\'s own origin, placed 3in below the trouser\'s bottom line by this file (the book draws the band beside the leg, which is presentation, not geometry). The length line runs leftward, like everything else here.',
    resolve: (c) => down(c.p('9'), 3),
  },
  {
    id: 'wb1',
    part: 'waistband',
    book: '1 from 0 is half waist plus two seams.',
    reading: 'Along the length line by half the waist plus ½in: the band\'s working length to the closure. Diagram 3 states the same span as "½ waist measure plus ½″" — the same number, and this wording says outright what that ½in is.',
    resolve: (c) => left(c.p('wb0'), c.m.waist / 2 + 0.5),
  },
  {
    id: 'wb2',
    part: 'waistband',
    book: '2 from 1 is ½″; run gradually into 3, which is 4½″ from 1.',
    reading: 'The sprung corner: ½in square off the 0–1 line at 1. Diagram 3 prints the same ½in and this draft\'s "5 is sprung out ½″ from the line 2–1" confirms the direction — the spring stands out of the line, not along it.',
    resolve: (c) => up(c.p('wb1'), 0.5),
  },
  {
    id: 'wb3',
    part: 'waistband',
    book: '2 from 1 is ½″; run gradually into 3, which is 4½″ from 1.',
    reading: 'Four and a half inches back from 1 toward 0, on the line: **the near edge\'s turn**. "Run gradually into 3" is the same instruction Diagram 3 gives as "Connect 2–3–0", which the tailor corrected to two straights with a gentle turn here — *"the side at 3 turns gently but keeps going straight after that."*',
    resolve: (c) => along(c.p('wb1'), c.p('wb0'), 4.5),
  },
  {
    id: 'wb4',
    part: 'waistband',
    book: '4 from 0 is 2¼″ (width of band plus two seams).',
    reading: 'Square off the length line at 0 by the band\'s drafted depth. The parenthesis is the second independent statement of the 1¾in finished width that point 4 of the trouser subtracts, and the amounts add up exactly: 1¾ + 2 × ¼.',
    resolve: (c) => down(c.p('wb0'), BAND_DEPTH),
  },
  {
    id: 'wb5',
    part: 'waistband',
    book: '5 is sprung out ½″ from the line 2–1 and is 1¾″ from 2.',
    reading: 'The far corner of the sprung end, 1¾in from 2 down the end edge. **This is the clearer of the book\'s two statements of the same corner** — Diagram 3 says "5 from 2 is 1¾″ and is sprung out ½″ beyond the level of 1", which had to be argued about; here the ½in is explicitly out of the *line* 2–1. The far edge sweeps up from 4 and arrives square on the end at 5, which is the tailor\'s right angle. **The lean of the end is the pleated top\'s guessed `BAND_END_TILT_DEG`, 20°**, so 5 stands 1¾ × sin 20° = **0.60in** off the line 2–1 where the page prints ½in. The page\'s own ½ and 1¾ together fix the lean at about 16.6°. On the open list.',
    resolve: (c) => {
      const { toward5 } = bandEndGeometry(c.p('wb0'), c.p('wb1'));
      return { x: c.p('wb2').x + toward5.x * BAND_FINISHED_WIDTH, y: c.p('wb2').y + toward5.y * BAND_FINISHED_WIDTH };
    },
  },

  // -- Section B, the garter --------------------------------------------------
  //
  // The band that buttons at the small, and the reason that measure is taken.
  // Drafted in its own frame below the waistband, running leftward like the rest.

  {
    id: 'g1',
    part: 'garter',
    book: 'Draw the line 1–2.',
    reading: 'The garter\'s origin — the point on its long edge where the straight body stops and the tapered end begins. Placed 3in below the waistband by this file.',
    resolve: (c) => down(c.p('wb4'), 3),
  },
  {
    id: 'g2',
    part: 'garter',
    book: '2 from 1 is the small measure plus ½″.',
    reading: 'Along the length line by the small plus two ¼in seams: the garter\'s working length. It is the **only place the small measure is used at its own size** — the leg\'s bottom width takes a quarter of it — and it is why the book calls the measure "small, or garter".',
    resolve: (c) => left(c.p('g1'), c.m.small + 0.5),
  },
  {
    id: 'g3',
    part: 'garter',
    book: '3 from 2 is 2½″ (a wider or narrowed garter may be made, as desired).',
    reading: 'Square off the length line at 2 by the garter\'s width. The book\'s own parenthesis makes this a style figure, like the fall-over.',
    resolve: (c) => down(c.p('g2'), GARTER_WIDTH),
  },
  {
    id: 'g4',
    part: 'garter',
    book: 'Continue the same width to the line at 1 …',
    reading: 'The far edge carried back to 1\'s level: g1\'s x at g3\'s y. So the body of the garter is a plain strip, `small + ½` by 2½.',
    resolve: (c) => at(c.p('g1').x, c.p('g3').y),
  },
  {
    id: 'g5',
    part: 'garter',
    book: '… and taper off, as indicated.',
    reading:
      'The **tip**, `GARTER_TAPER` beyond 1 — away from 2, on the strip\'s own centre line. The gable runs to it straight from g7 and g8, which is how the engraving draws it: a shallow point, not a rounded end. Resolved before g6 and g7, which are both measured back from it.',
    resolve: (c) => right(halfway(c.p('g1'), c.p('g4')), GARTER_TAPER),
  },
  {
    id: 'g6',
    part: 'garter',
    book: '… and taper off, as indicated.',
    reading:
      'The **waist of the tongue** on the near long edge — where it is narrowest, `GARTER_TAB_WAIST` back from the tip, at half the garter\'s width. "As indicated" makes the engraving the instruction here; the tailor reads the same shape off it: *"the tongue should be narrowest about 1 3/4 away from the end point."* See `GARTER_TAPER`.',
    resolve: (c) => at(c.p('g5').x - GARTER_TAB_WAIST, c.p('g1').y - (GARTER_WIDTH - GARTER_TAB_WIDTH) / 2),
  },
  {
    id: 'g7',
    part: 'garter',
    book: '… and taper off, as indicated.',
    reading:
      'The **gable\'s shoulder** on the near edge, `GARTER_GABLE` short of the tip. The piece is a shade *wider* here than at the waist — `GARTER_END_WIDTH` against `GARTER_TAB_WIDTH` — which is the tailor\'s *"it\'s ok if the curve slightly narrows the piece to be narrower than at the end"*, and what makes it a tongue rather than a wedge. The edge is asked to be running along the strip by the time it arrives.',
    resolve: (c) => at(c.p('g5').x - GARTER_GABLE, c.p('g1').y - (GARTER_WIDTH - GARTER_END_WIDTH) / 2),
  },
  {
    id: 'g8',
    part: 'garter',
    book: '… and taper off, as indicated.',
    reading:
      'g7\'s mirror on the **far long edge**. The whole end is symmetrical about the strip\'s centre line — the tailor: *"this piece should be horizontally symmetrical"* — and the pieces file mirrors the drawn edge outright rather than building a second curve that could differ from the first.',
    resolve: (c) => at(c.p('g7').x, c.p('g4').y + (GARTER_WIDTH - GARTER_END_WIDTH) / 2),
  },
  {
    id: 'g9',
    part: 'garter',
    book: '… and taper off, as indicated.',
    reading: 'g6\'s mirror on the far long edge — the waist of the tongue on that side.',
    resolve: (c) => at(c.p('g6').x, c.p('g4').y + (GARTER_WIDTH - GARTER_TAB_WIDTH) / 2),
  },
];

/**
 * The dart's ½in mouth on the underside's top edge: `G` and its partner ½in
 * further along toward 23s.
 *
 * Returned **far corner first** — the corner nearer 23s — which is the order the
 * waist edge meets them travelling from the seat seam toward the side seam.
 * Exported because the point table needs the mouth's centre to place H and the
 * pieces file needs both corners to cut the notch, and a second copy of the
 * arithmetic in either place is how the two would come to disagree.
 */
export function plusFoursDartMouth(g: Point, toward: Point): [far: Point, near: Point] {
  const len = dist(g, toward);
  const u = { x: (toward.x - g.x) / len, y: (toward.y - g.y) / len };
  return [{ x: g.x + u.x * DART_WIDTH, y: g.y + u.y * DART_WIDTH }, { x: g.x, y: g.y }];
}

/** The topside's **net** waist — 4 to 5 with the two pleats taken back off. */
function topsideWaist(c: DraftCtx): number {
  return dist(c.p('4'), c.p('5')) - FRONT_PLEAT - SIDE_PLEAT;
}

/**
 * `23s`: half an inch square off the seat line at 23, on the side away from the
 * side seam. Written out because the direction is named by the landmark 19 —
 * right across the piece — rather than by a sign, which is the rule everywhere here.
 */
function normalToward(c: DraftCtx, from: '23'): Point {
  const n = normalTo(c.p('22'), c.p('23'), c.p(from), c.p('19'), true);
  return { x: c.p(from).x + n.x * 0.5, y: c.p(from).y + n.y * 0.5 };
}

export type PlusFoursPoints = GenericDraftPoints<PlusFoursPointId>;

/**
 * The measures check.
 *
 * `validateCommon` cannot serve: it takes a `Measures`, whose knee and bottom this
 * draft does not have. What would actually break the geometry is the
 * bodyrise — a side-seam at or under the leg folds the pattern over itself — and
 * the seat against the waist, which the book's own norm (Ch XII, *"6″ is the normal
 * discrepancy between the waist and seat measures"*) makes the proportional case.
 */
export const validatePlusFours = validateBreeches;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftPlusFours(m: PlusFoursMeasures): { points: PlusFoursPoints; d: Derived } {
  const d = derive(m);
  const points = resolvePoints(PLUS_FOURS_POINTS, m, d, 'draftPlusFours');
  return { points, d };
}
