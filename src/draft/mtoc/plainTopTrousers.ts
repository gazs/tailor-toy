/**
 * The Plain-Top Trousers draft — MTOC Vol. I, Diagram 2, pp. 50–52 — as a
 * reviewable table of points.
 *
 * ---------------------------------------------------------------------------
 * HOW TO READ AND CORRECT THIS FILE
 * ---------------------------------------------------------------------------
 * Same shape as `cpg/normalTrousers.ts`, and that file's header explains the
 * three fields. What is different here is the book: this draft is from **The
 * Modern Tailor Outfitter and Clothier** rather than from the Cutter's Practical
 * Guide, so every `reading` also says **which point of CPG Diagram 1 plays the same
 * structural role**. That correspondence is the thing that makes a reading
 * checkable — the two books draft the same garment by different routes, and a
 * point whose counterpart cannot be named is a point that has not been understood.
 *
 * `npm run draft:table:plain-top` prints it.
 *
 * ---------------------------------------------------------------------------
 * COORDINATES
 * ---------------------------------------------------------------------------
 * Drafting space is **y-up**, as everywhere here.
 *
 * The origin is the book's own point **0**, at the foot of the main construction
 * line. That line — 0–1–2 — is the **side-seam side** of the topside, so the
 * fork extends away from it and **x is negative over the whole draft**. Left to
 * right on the fork line the order is 5, 4, 3, 1: the reverse of the order the
 * instructions name them in.
 *
 * This is worth stating because it is the one structural difference from CPG
 * that reaches into every coordinate. CPG hangs its draft on a vertical at the
 * *fly*, with O on the fork line; MTOC hangs it on a vertical at the *side seam*,
 * with 0 at the bottom. Same garment, mirrored frame of reference. Rather than
 * flip the draft to make the numbers look like CPG's, the frame is kept as the
 * book draws it so a coordinate can be checked against the engraving directly.
 *
 * Heights, for orientation:
 *
 *     2 . . . . . the top line          leg + bodyrise + ½in above 0
 *     9–10  . . . the waist line        2in below the top line
 *     7–8 . . . . the seat line         ⅙ scale above the fork line
 *     1 . . . . . the fork line         leg + ¼in above 0
 *     17  . . . . the knee line         ½ leg less 2in below the fork line
 *     0 . . . . . the bottom line       the origin
 */

import type { Point } from '../../geom/types';
import { derive, type Derived, type Measures } from '../measures';
import {
  alongBisector,
  along,
  at,
  dist,
  down,
  left,
  normalTo,
  onHorizontal,
  onLineAtY,
  right,
  sweep,
  sweptWith,
  tapeMeetsArc,
  up,
} from '../bookGeometry';
import { resolvePoints } from '../engine';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type PlainTopTrouserPointId =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20'
  | '21' | '22'
  | '23' | '24' | '25' | 'L' | 'S' | 'A' | 'B' | 'C' | 'D'
  | '26' | '27' | '28' | 'E' | 'F' | 'G' | 'H' | '29';

export type DraftCtx = GenericDraftCtx<PlainTopTrouserPointId, Measures, Derived>;
export type PointDef = GenericPointDef<PlainTopTrouserPointId, Measures, Derived>;

/** The book's own worked example, p. 50. Not CPG's — a different figure entirely. */
export const PLAIN_TOP_EXAMPLE_MEASURES: Measures = {
  sideseam: 42,
  leg: 30,
  waist: 32,
  seat: 38,
  knee: 23,
  bottom: 20,
};

/**
 * How much the waist total runs over half the waist measure.
 *
 * > "Measure from 9 to 10 on the topside (waist line), place this amount at D and
 * > continue to 27 … making the total amount **½ waist plus 2″**."
 *
 * A **shared total**, not a span: the topside's 9→10 and the underside's D→27 together
 * come to ½ the waist plus 2in. That is CPG's sharing rule, which
 * `docs/reading-tailoring-drafts.md` §2 already has, and the seat instruction four
 * lines later is the same grammar — *"the total amount ½ seat measure plus 2½″"*, which
 * the engraving confirms exactly (topside 7→8 is 9½in, the drawn tape 12.0in,
 * 9½ + 12.0 = 21½).
 *
 * Both totals are **half-garment quantities**: ½ waist is 16in, ½ seat is 19in, and each
 * is the span across both pieces at that height. That parallel is the whole reason to
 * read them alike.
 *
 * **It is ½, not ¼**, which the page is easily misread as (`docs/mistakes.md` §12d).
 * Under the sharing grammar a quarter of the waist is not a half-garment quantity, and it
 * leaves the underside 1¾in wide.
 *
 * The waist then leaves ½in over:
 *
 * | | |
 * | --- | --- |
 * | topside 9→10 + underside D→27 | 18in |
 * | half waist | 16in |
 * | the waist dart | ½in |
 * | four ¼in seams | 1in |
 * | left over | ½in |
 *
 * — and that ½in is **wearing ease, not slack**. The tailor: *"it is also possible that
 * there is some wearing ease at waist: plain tops, 'normal trousers' from the other
 * draft, are meant to be worn with braces."* A plain top hangs from the shoulders and
 * does not need to grip the waist the way a side-adjusted trouser does. CPG Diagram 1
 * leaves the same ½in; Diagram 3, which is drafted with its own waistband, adds up
 * exactly. Three drafts, three figures, and the reason is how the garment is held up
 * rather than three different tolerances.
 */
const WAIST_TOTAL_OVER_HALF = 2;

/** And the seat's, which the transcription and the engraving agree on. */
const SEAT_TOTAL_OVER_HALF = 2.5;

/**
 * The unit direction **up the seat angle line** — the line from 21 through L,
 * extended.
 *
 * MTOC's counterpart to CPG's 19–20 line, and it does the same job: it controls
 * how far the underside slants back over the seat, and everything at the top of
 * the underside is set off it (S, A, B, C, D). See
 * `docs/reading-tailoring-drafts.md`, "The seat angle line".
 *
 * The two books place it differently and that is the interesting part. CPG takes
 * it through a *midpoint on the fork line* (19) and a point up the fly vertical
 * (20). MTOC takes it through the **dress point 21** — a point on the topside's
 * finished fork — and through L, which is measured off the top of the topside's
 * fly line. So MTOC's seat angle is hung off the cut-out topside at both ends,
 * which is exactly the construction technique the underside instructions describe.
 */
function seatAngleUp(c: DraftCtx): Point {
  const a = c.p('21');
  const b = c.p('L');
  const len = dist(a, b);
  return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
}

/** `d` further up the seat angle line than the point already on it at `from`. */
function upSeatAngle(c: DraftCtx, from: Point, d: number): Point {
  const u = seatAngleUp(c);
  return { x: from.x + u.x * d, y: from.y + u.y * d };
}

// -- the draft ----------------------------------------------------------------

export const PLAIN_TOP_TROUSER_POINTS: readonly PointDef[] = [
  // -- Section A, the topside ------------------------------------------------

  {
    id: '0',
    part: 'topside',
    book: 'Draw the main construction line, 0–1–2.',
    reading:
      'The origin, at the foot of the main construction line — which is the **side-seam** side, so every other point lies at negative x. CPG Diagram 1 has no counterpart: it hangs its draft on a vertical at the fly with O on the fork line, and squares its bottom line down from 4. Here the vertical itself is the side seam and 0 is its foot.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'topside',
    book: '1 from 0 is the leg length plus ¼″.',
    reading:
      'Up from 0 by the inside leg plus ¼in, giving the **fork line**. CPG Diagram 1 reaches the same line from the other end — "10 from 4 equals leg length plus a seam" measures the identical span downward — so the ¼in is the same ¼in, drafted below the finished length and turned up at the hem.',
    resolve: (c) => up(c.p('0'), c.m.leg + 0.25),
  },
  {
    id: '2',
    part: 'topside',
    book: '2 from 0 is the side-seam length plus ½″. (The addition of ½″ is made to counteract the certain amount of loss which takes place during making-up.)',
    reading:
      'Up from 0 by the side-seam plus ½in: the **top line**, CPG Diagram 1\'s point 1. Note the two additions differ — ¼in on the leg at 1, ½in here — while the parenthetical explains only the ½in. Left as printed. The bodyrise falls out as the gap 1→2 less the ¼in, i.e. side-seam less leg, exactly as MTOC p. 38 defines it.',
    resolve: (c) => up(c.p('0'), c.m.sideseam + 0.5),
  },
  {
    id: '3',
    part: 'topside',
    book: '3 from 1 is ⅓ scale.',
    reading:
      'Left from 1 along the fork line. **3 is the leg centre**, not a point on any seam: the vertical down from it carries the knee at 17 and the bottom at 14, and 15/16 and 18/19 are set out either side. CPG Diagram 1\'s point 4, "one-sixth scale" from its own O — the same landmark measured from the opposite side of the piece.',
    resolve: (c) => left(c.p('1'), c.d.scale / 3),
  },
  {
    id: '4',
    part: 'topside',
    book: '4 from 3 is ⅙ scale.',
    reading:
      'Left from 3 along the fork line. The foot of the topside\'s **fly vertical**: 4, 7, 12, 9 and 6 all stand on it. CPG Diagram 1\'s O — its fly vertical carries 3 and 1 the same way. (⅙, not the ⅛ the page is easily misread as: the engraving\'s own ratios, the taper of the piece, and CPG\'s three sixth-scale points around the fork all say so. See the source README, "How the ⅙ was caught".)',
    resolve: (c) => left(c.p('3'), c.d.scale / 6),
  },
  {
    id: '5',
    part: 'topside',
    book: '5 from 4 is ⅙ scale plus ¼″.',
    reading:
      'Left from 4 along the fork line: the **topside\'s fork**. CPG Diagram 1\'s point 9, also ⅙ scale out from its O — and the ¼in extra here is MTOC\'s own. The topside spans 12⅞in on the fork line against 11½in at the knee and 10in at the bottom, so it tapers all the way down, which is the check that these three fractions are read right.',
    resolve: (c) => left(c.p('4'), c.d.scale / 6 + 0.25),
  },
  {
    id: '6',
    part: 'topside',
    book: 'Square up from 4 to 6, on the line squared from 2.',
    reading:
      'Straight up the fly vertical from 4 to the top line: 4\'s x, 2\'s y. The topside\'s **front waist corner**, and CPG Diagram 1\'s point 1.',
    resolve: (c) => at(c.p('4').x, c.p('2').y),
  },
  {
    id: '7',
    part: 'topside',
    book: '7 from 4 is ⅙ scale; square out to 8.',
    reading:
      'Up the fly vertical from 4 by ⅙ scale, giving the **seat line**. CPG Diagram 1\'s point 3 — "3 from O equals one-sixth scale" — for the identical construction, which is the strongest single piece of evidence that this fraction is a sixth and not an eighth.',
    resolve: (c) => up(c.p('4'), c.d.scale / 6),
  },
  {
    id: '8',
    part: 'topside',
    book: '7 from 4 is ⅙ scale; square out to 8.',
    reading:
      'Square out from 7 to the main construction line: 1\'s x, 7\'s y. So 7→8 is the topside\'s width across the seat, and CPG Diagram 1\'s 3→6 is the same span. On the book\'s own figures it comes to ¼ seat exactly.',
    resolve: (c) => at(c.p('1').x, c.p('7').y),
  },
  {
    id: '9',
    part: 'topside',
    book: '9 from 6 is 2″; square out.',
    reading:
      'Down 2in from 6, on the fly vertical: the **waist construction line**, where the waist is measured. CPG Diagram 1\'s point 2, also 2in below its top line. The line squared out from here is drawn, and the underside uses it — it is what locates S.',
    resolve: (c) => down(c.p('6'), 2),
  },
  {
    id: '10',
    part: 'topside',
    book: '10 from 9 is ¼ waist measure plus ¼″.',
    reading:
      'Right from 9 along the waist line. 9→10 is the **topside\'s share of the waist**, and CPG Diagram 1\'s 2→7 ("one-fourth waist plus ½in.") is the same share — a quarter waist in both books, differing only in the addition.',
    resolve: (c) => right(c.p('9'), c.m.waist / 4 + 0.25),
  },
  {
    id: '11',
    part: 'topside',
    book: 'Mark up from 10 to 11, "springing" out ¼″, as shown.',
    reading:
      'Up from 10 to the top line and ¼in further out: the topside\'s **side-seam corner**. CPG Diagram 1\'s point 8, which springs out the same ¼in over the same 2in of rise. The finished top edge is 6→11 and it is dead level, both ends being on the 2 line.',
    resolve: (c) => at(c.p('10').x + 0.25, c.p('2').y),
  },
  {
    id: '12',
    part: 'topside',
    book: '12 from 7 is the same as from 4 to 7.',
    reading:
      'Up the fly vertical again by ⅙ scale, so 12 stands ⅓ scale above the fork line. Where the fly line **leaves the vertical**: above 12 the topside\'s front edge is straight up through 9 to 6, below it the fly is shaped. CPG Diagram 1\'s point 3 does that job there — its back seam is straight from 1 down to 3 and shaped below.',
    resolve: (c) => up(c.p('7'), dist(c.p('4'), c.p('7'))),
  },
  {
    id: '13',
    part: 'topside',
    book: 'Halve the angle at 4 and draw a short line to 13. 13 from 4 is half the distance between 4 and 5 plus ¼″.',
    reading:
      'On the **bisector of the angle at 4** — between the arm up to 6 and the arm out to 5 — at half of 4→5 plus ¼in. The angle is a right one, so the bisector runs at 45°, but it is written as the bisector because that is what the book says. CPG Diagram 1 has no counterpart: it fairs its fork curve through no intermediate point at all, so this is the one place MTOC gives shape where CPG gives only ends. Confirmed against the engraving to within 7px at 600dpi.',
    resolve: (c) => alongBisector(c.p('4'), c.p('6'), c.p('5'), dist(c.p('4'), c.p('5')) / 2 + 0.25),
  },
  {
    id: '14',
    part: 'topside',
    book: 'Square down from 3 to 14, located at the bottom.',
    reading:
      'Straight down the leg centre to the bottom line: 3\'s x, 0\'s y. CPG Diagram 1\'s point 10.',
    resolve: (c) => at(c.p('3').x, c.p('0').y),
  },
  {
    id: '15',
    part: 'topside',
    book: '15 from 14 is ¼ bottom measure; 16 from 14 is the same.',
    reading:
      'Left from 14 — the **inseam** side, per the engraving, which is where the leg-seam is drawn to. CPG Diagram 1\'s point 12.',
    resolve: (c) => left(c.p('14'), c.m.bottom / 4),
  },
  {
    id: '16',
    part: 'topside',
    book: '15 from 14 is ¼ bottom measure; 16 from 14 is the same.',
    reading:
      'Right from 14 — the **side-seam** side, and the point the side seam is drawn to. CPG Diagram 1\'s point 13. The two together span half the bottom measure exactly, which settles the ¼ by arithmetic rather than from the scan.',
    resolve: (c) => right(c.p('14'), c.m.bottom / 4),
  },
  {
    id: '17',
    part: 'topside',
    book: '17 from 3 (for knee line) is ½ leg less 2″. Square out both sides of 17.',
    reading:
      'Down the leg centre from 3 by half the leg less 2in: the **knee line**. CPG Diagram 1\'s point 11, "half 4 to 10 less 2ins." — the same rule stated against a different span, and it lands the knee 13in below the fork here.',
    resolve: (c) => down(c.p('3'), c.m.leg / 2 - 2),
  },
  {
    id: '18',
    part: 'topside',
    book: '18 from 17 is ¼ knee measure; 19 from 17 is the same.',
    reading: 'Left from 17, on the inseam side. CPG Diagram 1\'s point 14.',
    resolve: (c) => left(c.p('17'), c.m.knee / 4),
  },
  {
    id: '19',
    part: 'topside',
    book: '18 from 17 is ¼ knee measure; 19 from 17 is the same.',
    reading:
      'Right from 17, on the side-seam side. CPG Diagram 1\'s point 15. Doing double duty on this draft: it is also the **pivot the underside\'s waist is swept about**, which is what stops it being a point that gets computed and never used.',
    resolve: (c) => right(c.p('17'), c.m.knee / 4),
  },
  {
    id: '20',
    part: 'topside',
    book: 'The "dress" is taken from the right topside as shown by the dash lines. 20 from 13 is ½″.',
    reading:
      '½in from 13 **back along the bisector toward 4** — which is also square to the fly line there, 13 being the extreme of that curve away from 4, so the two readings coincide. The dress narrows the topside at the fork to leave room; it is taken from the right leg only. CPG Diagram 1\'s D is the same feature with one point instead of two.',
    resolve: (c) => along(c.p('13'), c.p('4'), 0.5),
  },
  {
    id: '21',
    part: 'topside',
    book: '21 from 5 is ¾″.',
    reading:
      'Right from 5 along the fork line — horizontal only, as CPG Diagram 1\'s D is. Note the two dress amounts differ (½in at 13, ¾in here), which is easy to read past. **21 is load-bearing whether or not the dress is cut**: the underside\'s seat angle line is drawn from it, so it is not merely an option. Measured off the engraving at 0.81in against the stated ¾in.',
    resolve: (c) => right(c.p('5'), 0.75),
  },
  {
    id: '22',
    part: 'topside',
    book: '22 from 14 is about ½″; this represents the slight hollowing of the topside, a feature in plain-bottom trousers.',
    reading:
      'Up ½in from 14 on the leg centre: the topside\'s bottom is hollowed, so the hem rises to the middle. CPG Diagram 1\'s A, which rises 1in for the same reason — this is the **military hem**, and 29 on the underside is the other half of it. "About" is the book\'s own word, and the book adds that it should not be done at all on a very wide bottom.',
    resolve: (c) => up(c.p('14'), 0.5),
  },

  // -- Section B, the underside ----------------------------------------------
  //
  // Drafted around the cut-out topside laid on the cloth, which is a different
  // technique from CPG's — there the two pieces share one set of construction
  // lines. Every point below is therefore measured off a topside point or swept
  // about one, and none of them off a fresh construction line of its own.

  {
    id: '23',
    part: 'underside',
    book: 'With point 18 as a pivot, sweep out from 5 to 23. 23 from 5 is ¹⁄₁₂ scale plus ½″.',
    reading:
      'Arc centred on the topside\'s knee at 18, through the topside\'s fork at 5; 23 is ¹⁄₁₂ scale plus ½in along it, swinging **out** — away from the piece, so it lands left of 5 and a little below. Word for word CPG Diagram 1\'s "Pivoting from 14, sweep from 9 to 16, 2½ins.", and it inherits that instruction\'s open question: the equal radii from 18 do not by themselves make the two inseams the same length, because the underside\'s inseam walks from 24 and not from 18. See `test/draft/inseams.test.ts`.',
    resolve: (c) => sweep(c.p('18'), c.p('5'), c.d.scale / 12 + 0.5, 1),
  },
  {
    id: '24',
    part: 'underside',
    book: '24 from 18 is 1″.',
    reading:
      'Left from 18: the underside\'s knee on the inseam side, an inch outside the topside\'s. CPG Diagram 1\'s point 17, "1in. for seams" — tailor-confirmed as **width** rather than allowance, the whole inch being drafted onto the underside because the side seam does not fall at the true half. The arithmetic adds up here as it does on the CPG drafts: 11½in + 12½in = the knee measure plus four ¼in turnings.',
    resolve: (c) => left(c.p('18'), 1),
  },
  {
    id: '25',
    part: 'underside',
    book: '25 from 15 is the same.',
    reading: 'Left from 15 by the same inch, carried to the bottom line. CPG Diagram 1\'s point 18.',
    resolve: (c) => left(c.p('15'), 1),
  },
  {
    id: 'L',
    part: 'underside',
    book: 'L from 12 is 1¼″.',
    reading:
      'Straight up the fly vertical from 12. The lower anchor of the **seat angle line**, and the point the underside\'s seat width is measured from. No CPG counterpart by name: CPG anchors its seat angle line on 19 and 20, both of which are construction points of its own, where MTOC hangs L off the top of the topside\'s fly line. Measured off the engraving at 1.28in against the stated 1¼in, directly above 12 to within a pixel.',
    resolve: (c) => up(c.p('12'), 1.25),
  },
  {
    id: 'S',
    part: 'underside',
    book: 'From 21 (the "dress" point) draw a line through L up to B, thus locating S and A.',
    reading:
      'Where the seat angle line crosses **the line squared out from 9** — the waist construction line, 2in below the top. The text says the line "locates" S and A without saying what against; the engraving draws a short tick there, running from the topside\'s 9 across to meet the seam, and this reading lands within 0.1in of the drawn point. S is where the seat seam settles onto the straight line: above it the seam curves out to C, below it it runs dead straight through L. The overlay backs it — the drawn seam passes through the engraved S and D dots — and the tailor **confirms** it: "c, b, e, f, d, a, s is correct."',
    resolve: (c) => onLineAtY(c.p('21'), c.p('L'), c.p('9').y),
  },
  {
    id: 'A',
    part: 'underside',
    book: 'From 21 (the "dress" point) draw a line through L up to B, thus locating S and A.',
    reading:
      'Where the same line crosses the **top line** — the level of 2, 6 and 11, which is the topside\'s own top edge and therefore a crossing with the cut-out piece rather than with a construction line. This is exactly CPG Diagram 1\'s construction for 23, "the 19–20 line extended crosses the 1–8 line extended". An inference as to which horizontal, on the same footing as S, and **tailor-confirmed** with it.',
    resolve: (c) => onLineAtY(c.p('21'), c.p('L'), c.p('2').y),
  },
  {
    id: 'B',
    part: 'underside',
    book: 'B is fixed at a position 3″ above A.',
    reading:
      'Three inches further up the seat angle line. The **back rise**: the underside stands 3in above the topside\'s top edge at the seat seam, where CPG Diagram 1\'s 22 stands 2½in above its own. "Above" is taken along the line rather than vertically, because the line is what A was located on and what B is measured to.',
    resolve: (c) => upSeatAngle(c, c.p('A'), 3),
  },
  {
    id: 'C',
    part: 'underside',
    book: '"Spring" out ¾″ from B to C.',
    reading:
      'Square off the seat angle line from B, **away from the body of the piece**. The top of the seat seam, and the underside\'s back waist corner. CPG Diagram 1 springs its own ¼in out at 25 for the same reason at the other end of the waist. Which side is "out" is named by a landmark (19, well across the piece) rather than by a sign.',
    resolve: (c) => {
      const n = normalTo(c.p('21'), c.p('L'), c.p('B'), c.p('19'), true);
      return { x: c.p('B').x + n.x * 0.75, y: c.p('B').y + n.y * 0.75 };
    },
  },
  {
    id: 'D',
    part: 'underside',
    book: 'D from A is 1¼″.',
    reading:
      '1¼in above A up the seat angle line, i.e. 1¼in above the topside\'s top edge. **Where the waist measure is applied from**, and so CPG Diagram 1\'s 23 — which sits on its own top line rather than above it, this draft carrying a little back rise at the waist where that one carries none. Not a point on any finished edge: the top edge runs 28–F–C and passes well above it.',
    resolve: (c) => upSeatAngle(c, c.p('A'), 1.25),
  },
  {
    id: '26',
    part: 'underside',
    book: 'Extend the line squared from 7 out to 26. Measure across the topside from 7 to 8, place this amount at L and continue to 26, making the total amount ½ seat measure plus 2½″.',
    reading:
      'The **sharing rule** (§2): the topside\'s seat width 7→8 and the underside\'s L→26 together make half the seat plus 2½in, so L→26 is that total less 7→8. The tape is held at L and swung down until it meets the seat line extended past 8, which is a circle meeting a line and not a horizontal offset. Word for word CPG Diagram 1\'s "Measure from 6 to 3 and apply from 20 and 21, half seat measure plus 2½ins." — same total, same rule, same ½in. The engraving measures this tape at 12.04in against 12.00in computed.',
    resolve: (c) => {
      const total = c.m.seat / 2 + SEAT_TOTAL_OVER_HALF;
      const topsideShare = dist(c.p('7'), c.p('8'));
      return onHorizontal(c.p('L'), c.p('7').y, total - topsideShare);
    },
  },
  {
    id: '27',
    part: 'underside',
    book: 'With 19 as a pivot, sweep from 10 and 11 to 27 and 28. … place this amount at D and continue to 27, making the total amount ½ waist plus 2″.',
    reading:
      'Two instructions at once, and 27 is where they meet: it lies on the **arc centred on 19 through 10** — the sweep that keeps the underside\'s side seam the same length as the topside\'s — and at the underside\'s share of the waist from D. The share is the same sharing rule as 26, so it is half the waist plus 2in less the topside\'s 9→10. CPG Diagram 1\'s 24, which swings its tape onto a straight line instead of onto an arc; that is the substantive difference between the two books here, and `tapeMeetsArc` is what it needed. The total is the book\'s own ½ waist plus 2in — see `WAIST_TOTAL_OVER_HALF`.',
    resolve: (c) => {
      const total = c.m.waist / 2 + WAIST_TOTAL_OVER_HALF;
      const topsideShare = dist(c.p('9'), c.p('10'));
      return tapeMeetsArc(c.p('D'), total - topsideShare, c.p('19'), c.p('10'), c.p('8'));
    },
  },
  {
    id: '28',
    part: 'underside',
    book: 'With 19 as a pivot, sweep from 10 and 11 to 27 and 28. Make the contour of the "spring" from 27 to 28 correspond with that on the topside from 10 to 11.',
    reading:
      'The **same swing** about 19 that carried 10 to 27, applied to 11. One movement of the tape carrying two points, not two sweeps: reading it that way makes the book\'s next sentence come out for nothing, because a rotation carries the 10→11 vector onto 27→28 exactly — same length, same shape, turned by the sweep\'s own angle. 28 is the underside\'s side-seam corner, CPG Diagram 1\'s 25.',
    resolve: (c) => sweptWith(c.p('19'), c.p('10'), c.p('27'), c.p('11')),
  },
  {
    id: 'E',
    part: 'underside',
    book: 'E from B is ¾″.',
    reading:
      'Square off the seat angle line from B, **into** the piece — the opposite side from C, so B is the middle of a 1½in span across the top of the seat seam. A construction point: it exists to place F. **Tailor-confirmed** with the other lettered points. It measures 0.95in on the plate against ¾in stated — the plate is not to scale (§1), so the direction is the evidence and the distance is not. CPG Diagram 1\'s 26, which steps 1½in along its waist line for the same purpose.',
    resolve: (c) => {
      const n = normalTo(c.p('21'), c.p('L'), c.p('B'), c.p('19'));
      return { x: c.p('B').x + n.x * 0.75, y: c.p('B').y + n.y * 0.75 };
    },
  },
  {
    id: 'F',
    part: 'underside',
    book: 'F from E is 1¼″. Shape the top, 28–F–C, as shown.',
    reading:
      '1¼in up from E **parallel to the seat angle line**. The peak of the **fishtail**: the top edge runs from the side-seam corner at 28 up to F and then falls back to the corner at C, so C–F is the tail\'s straight back and F–28 the waist sweep. CPG Diagram 1\'s 27, reached by the same two moves — across, then up — differing only in which of the two is square to the seat line. **Tailor-confirmed.** It measures 1.40in on the plate against 1¼in stated, which puts F about ½in below the engraved F; that is not a question, because the plate is not to scale.',
    resolve: (c) => upSeatAngle(c, c.p('E'), 1.25),
  },
  {
    id: 'G',
    part: 'underside',
    book: 'G from 28 is about 3½″; draw a line from G to 3.',
    reading:
      'About 3½in from 28 toward F: the dart\'s **upper tip**, on the top edge. CPG Diagram 1\'s 28 — the tip of a **fish**, not the mouth of a notch (tailor-confirmed: "dart is a fish the same as the other"). So the top edge runs through here unbroken and the dart hangs off it as a lens; it is Diagram 1\'s dart and not Diagram 3\'s. Placing it toward F puts F, G and 28 on one line, which is also what makes "3½in" unambiguous: the edge between them is straight, so the chord *is* the measurement along it. "About" is the book\'s own hedge.',
    resolve: (c) => along(c.p('28'), c.p('F'), 3.5),
  },
  {
    id: 'H',
    part: 'underside',
    book: 'H from G is 6″, for the terminating point of the dart.',
    reading:
      'Six inches from G **along the line drawn from G to 3** — the leg centre on the fork line, which is what gives the dart its lean. The dart is a fish, closing to nothing at G as well as here, so 6in is the whole of it **tip to tip** and not the part below its widest point. Getting that span wrong is `docs/reading-tailoring-drafts.md` §8\'s resolved entry, and it made Diagram 1\'s dart half as long again as intended. CPG Diagram 1\'s 30. Where along G→H the fish is at its widest the book does not say; it is drafted where the dart crosses the underside\'s waistline D→27 — see `fishWidest` in `plainTopTrouserPieces.ts`.',
    resolve: (c) => along(c.p('G'), c.p('3'), 6),
  },
  {
    id: '29',
    part: 'underside',
    book: 'Mark down to 29 about ¼″ of "round" below the line 16–25 and complete the draft.',
    reading:
      '¼in below the bottom line at the leg centre. 16 and 25 are both on the bottom line, so "below the line 16–25" is straight down, and 29 is put on the leg centre because that is where its counterpart 22 sits on the topside. Together they are the **military hem** — topside hollowed ½in up, underside rounded ¼in down — and CPG Diagram 1\'s B is the same point, dropping ½in against 1in. The centring is **an inference**: the book gives the amount and the line but not where along it.',
    resolve: (c) => down(c.p('14'), 0.25),
  },
];

/**
 * Half an inch taken out of the underside by the dart, **at its widest**.
 *
 * At its widest and not at its mouth, because it is a fish and a fish has no mouth.
 * See `dartWidest` and `fishWidest` in `plainTopTrouserPieces.ts`.
 */
export const DART_WIDTH = 0.5;

export type PlainTopTrouserPoints = GenericDraftPoints<PlainTopTrouserPointId>;

/** Resolve every point, in book order. See `engine.ts#resolvePoints`. */
export function draftPlainTopTrousers(m: Measures): { points: PlainTopTrouserPoints; d: Derived } {
  const d = derive(m);
  const points = resolvePoints(PLAIN_TOP_TROUSER_POINTS, m, d, 'draftPlainTopTrousers');
  return { points, d };
}
