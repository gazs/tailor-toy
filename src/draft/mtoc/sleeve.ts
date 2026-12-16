/**
 * **The sleeve — MTOC Vol. I, Diagram 24, Section B, pp. 122–124.**
 *
 * The lounge jacket's sleeve, and the chapter's sleeve for every coat in it. Transcription
 * and the open readings: `docs/sources/mtoc/sleeve/README.md`.
 *
 * ---------------------------------------------------------------------------
 * IT IS DRAFTED OFF THE COAT, NOT OFF THE BODY
 * ---------------------------------------------------------------------------
 * Only three body measures reach it — the length to the cuff, the across-back that is
 * deducted from it, and the chest through the working scale. **Everything else is measured
 * on the jacket's own armhole**: `sleeveScye.ts` is Section A, and it hands over five
 * figures, two of which are run-lengths round the drafted scye itself. That is the system's
 * whole claim, stated on its first page — *"Relationship of sleeve to scye is a fundamental
 * thing"* — and it is what makes the sleeve follow the coat when the coat changes.
 *
 * ---------------------------------------------------------------------------
 * THE FRAME, WHICH IS THE BOOK'S AND IS ON ITS SIDE
 * ---------------------------------------------------------------------------
 * MTOC drafts the sleeve **lying down**: the head at the left, the cuff at the right, and
 * the sleeve's own length running along x. So "down the page" here is *across* the sleeve,
 * from the forearm edge to the hindarm edge, and the depth of the sleevehead is a horizontal
 * distance. The draft is kept in the book's orientation, as every draft here is.
 *
 * 0 is the origin, at the forearm end of the top line. x runs toward the cuff, y up.
 */

import type { Point } from '../../geom/types';
import { deriveJacket, type JacketDerived, type JacketMeasures } from '../jacketMeasures';
import { at, down, halfway, right } from '../bookGeometry';
import { headTop, hindarmEnd, notchAt16, notchAt19, topForearm, underForearm } from './sleeveHead';
import { runLength, runPointAtLength } from '../../geom/arclen';
import { resolvePoints } from '../engine';
import { sleeveScye, type SleeveCoat, type SleeveScye } from './sleeveScye';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

export type SleevePointId =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20' | '21'
  // The two "small steps" the book names and does not draw a direction for. The tailor gave
  // both: S16 is square to 16–17, S19 is flat.
  | 'S16' | 'S19'
  // The forearm's two balance marks, drawn on the plate and not numbered: each on both halves.
  | 'BM1' | 'BM1u' | 'BM2' | 'BM2u';

export interface SleeveDerived extends JacketDerived {
  readonly scye: SleeveScye;
  /** *"Deduct the across-back width from the measure taken to cuff…"* */
  readonly sleeveLength: number;
  /** ⅓ working scale plus ¼in, *"fixed according to taste"*. */
  readonly cuffWidth: number;
  /** ⅓ working scale plus 2¼in. */
  readonly elbowWidth: number;
}

export type DraftCtx = GenericDraftCtx<SleevePointId, JacketMeasures, SleeveDerived>;
export type PointDef = GenericPointDef<SleevePointId, JacketMeasures, SleeveDerived>;
export type SleevePoints = GenericDraftPoints<SleevePointId>;

// -- figures ------------------------------------------------------------------

/**
 * The ¾in that comes off three of the scye figures — C→B, B→D and the whole upper run —
 * before they are used on the sleeve.
 *
 * The book states it three times and explains it once, obliquely: the sleevehead is longer
 * than the armhole it goes into (that is what the fullness between S and P is for), so these
 * are not ease. They are the seam. A ¼in turning on the sleeve and a ¼in turning on the
 * coat, plus the round of the head over the seam, is the trade's ¾in.
 */
const OFF_THE_SCYE = 0.75;

/**
 * *"…making allowance for the two seams taken when the sleeve is sewn in"* — **½in**, and
 * the amount is **not stated**.
 *
 * ¼in each is the section's blanket allowance (p. 94, *"allowance is made for ¼″ seams"*),
 * and two seams are named, so ½in. It is a reading and it is listed for the tailor.
 */
const SLEEVE_SEAMS = 0.5;

/**
 * How far the under-half is set inside the top-half at the forearm: **¾in**, *"make 16 from
 * 2 about ¾″ and continue down through 17 to 18 the same distance in from the top-half."*
 *
 * "About" is the book's own word, so the figure is soft; what it is *for* is not. The same
 * sentence says why: it puts the hindarm seam on the fold of the cloth at the elbow and
 * throws the forearm seam far enough under that it cannot be seen from the front.
 */
const UNDER_HALF_IN = 0.75;

/**
 * Where the forearm's two balance marks stand on the top-half, as fractions of the chord 2–10:
 * *"Insert balance marks at the forearm seam, as shown."* READ off Section B, a ratio along one
 * construction line: 2 and 10 are 1055 px apart in the plate's crop, the double tick 183 px
 * from 2 and the single 820 px. 14 stands at 0.52 on the same reading.
 */
const FOREARM_MARKS = [0.17, 0.78] as const;

/**
 * A forearm balance mark. On the top-half, where the line across the sleeve at `t` of the way
 * along the chord 2–10 meets the forearm, square to the top line as both ticks are drawn. On
 * the under-half, **as far from its own end** as the top-half's is from its: the mark above the
 * elbow from the head, 16 as 2, and the one below it from the cuff, 18 as 10. So the two
 * halves sew level from each end to its mark, and the under-half's extra length (18 lies on the
 * cuff line, below 10) falls between the marks, at the elbow, where the plate draws its forearm
 * wavy either side of 17 and p. 125 says *"the under-half is represented as being eased in
 * slightly between the marks."* GUESSED in part: the plate draws each mark as one stroke
 * across both halves, nearly square, where this sets the lower one 13/64in apart.
 */
function forearmMark(c: DraftCtx, t: number, half: 'top' | 'under'): Point {
  const x = c.p('2').x + (c.p('10').x - c.p('2').x) * t;
  const top = topForearm((id) => c.p(id));
  const L = runLength(top.start, top.segments);
  // The top-half runs 10 → 14 → 2, cuff first: the first length along it whose point is past x.
  let [lo, hi] = [0, L];
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    if (runPointAtLength(top.start, top.segments, mid).x > x) lo = mid;
    else hi = mid;
  }
  if (half === 'top') return runPointAtLength(top.start, top.segments, lo);
  const under = underForearm((id) => c.p(id));
  const U = runLength(under.start, under.segments);
  return runPointAtLength(under.start, under.segments, t < 0.5 ? U - (L - lo) : lo);
}

/** *"14 from 13 is 1″"* — how much the forearm seam is hollowed at the elbow. */
const FOREARM_HOLLOW = 1;

/** *"21 … is sunk ¾″ below the line 2–8."* */
const UNDER_HEAD_SUNK = 0.75;


/**
 * The two **notches**, ¼in — *"Make small 'steps' at 16 and 19, as shown, for the seams."*
 *
 * They live in `sleeveHead.ts` with the head they bound: the under-half's scye runs between
 * them, not between 16 and 19.
 */

// -- the drafting ------------------------------------------------------------

/** A unit vector. */
function unit(v: Point): Point {
  const n = Math.hypot(v.x, v.y);
  return { x: v.x / n, y: v.y / n };
}

/** Turned a quarter turn, so that "square from" a line is one call. */
function square(v: Point): Point {
  return { x: -v.y, y: v.x };
}

/**
 * Walk from `from` along `dir` until you are `radius` from `pivot` — the compass sweep the
 * book keeps asking for: *"apply the remaining amount by a sweep from 3 forward to 10."*
 */
function sweepOnto(from: Point, dir: Point, pivot: Point, radius: number, take: 'far' | 'near' = 'far'): Point {
  const u = unit(dir);
  const fx = from.x - pivot.x;
  const fy = from.y - pivot.y;
  const b = fx * u.x + fy * u.y;
  const c = fx * fx + fy * fy - radius * radius;
  const disc = b * b - c;
  if (disc < 0) throw new Error('sleeve: the sweep never reaches the line — check the sleeve length');
  const t = take === 'far' ? -b + Math.sqrt(disc) : -b - Math.sqrt(disc);
  return { x: from.x + u.x * t, y: from.y + u.y * t };
}

/** Where two circles meet, taking the solution on the side `toward` points. */
function circlesMeet(a: Point, ra: number, b: Point, rb: number, toward: 'up' | 'down'): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const x = (d * d + ra * ra - rb * rb) / (2 * d);
  const h2 = ra * ra - x * x;
  if (h2 < 0) throw new Error('sleeve: the cuff and the sleeve length do not meet');
  const h = Math.sqrt(h2);
  const mx = a.x + (dx * x) / d;
  const my = a.y + (dy * x) / d;
  const ox = (-dy * h) / d;
  const oy = (dx * h) / d;
  const one = { x: mx + ox, y: my + oy };
  const two = { x: mx - ox, y: my - oy };
  return (toward === 'up' ? one.y > two.y : one.y < two.y) ? one : two;
}

export const SLEEVE_POINTS: readonly PointDef[] = [
  {
    id: '0',
    part: 'top-half',
    book: 'Square lines from 0.',
    reading:
      'The origin, at the forearm end of the top line. The book drafts the sleeve **lying down** — head at the left, cuff at the right — so the line squared from 0 runs *across* the sleeve and the line along it runs toward the cuff.',
    resolve: () => at(0, 0),
  },
  {
    id: '1',
    part: 'top-half',
    book: '1 from 0 is the same as from C to B on Section A, less ¾".',
    reading:
      'Along the top line. C→B is where the **back pitch** sits on the coat, so this is the first of the figures that come off the armhole rather than the body. The book\'s rule puts B half of C→D less 1in below C — 2⅜in at the 36in chest, which would put 1 1⅝in from 0. The draft takes B as the lounge\'s point 13, ⅛in above that (see `sleeveScye.ts`), so C→B is 2¼in and 1 lands 1½in from 0.',
    resolve: (c) => right(c.p('0'), c.d.scye.cToB - OFF_THE_SCYE),
  },
  {
    id: '2',
    part: 'top-half',
    book: '2 from 1 is the same as from B to D on Section A, less ¾".',
    reading:
      'Further along the top line, and the top of the sleevehead: the forearm seam starts here and runs the length of the sleeve to 10. B→D is from the back pitch down to the chest line on the coat: 4½in with B at 13 as drafted, so 2 lands 3¾in from 1 (4⅜in and 3⅝in by the book\'s rule for B).',
    resolve: (c) => right(c.p('1'), c.d.scye.bToD - OFF_THE_SCYE),
  },
  {
    id: '3',
    part: 'top-half',
    book: 'Measure round the upper part of the scye from B to F on the back; place this amount at G on the forepart and continue down to A, the front pitch mark. Apply the total amount thus registered, less ¾", from 2 to 3—in a direct line, as shown. Point 3 is located on the line squared from 1.',
    reading:
      'The hindarm end of the sleevehead. **The one point in this draft that the coat\'s armhole sets directly**: the straight line 2→3 is the whole upper scye run less ¾in, and 3 is where that length reaches the line squared down from 1. So a wider armhole opens the sleeve here and nothing else has to be re-read.',
    resolve: (c) =>
      sweepOnto(
        at(c.p('1').x, c.p('2').y),
        { x: 0, y: -1 },
        c.p('2'),
        c.d.scye.upperScye - OFF_THE_SCYE,
      ),
  },
  {
    id: '4',
    part: 'top-half',
    book: '4 from 1 is half the distance from 1 to 3.',
    reading: 'Halfway down the squared line. A station: 5 is measured against it and 6 is squared out from it.',
    resolve: (c) => halfway(c.p('1'), c.p('3')),
  },
  {
    id: '5',
    part: 'top-half',
    book: '5 is midway between 1 and 4.',
    reading: 'A quarter of the way down the squared line, and the first of the three points the sleevehead is shaped through.',
    resolve: (c) => halfway(c.p('1'), c.p('4')),
  },
  {
    id: '6',
    part: 'top-half',
    book: 'Square up from 4 to 6.',
    reading:
      'Squared out from 4 as far as **0\'s own line** — the tailor\'s reading: *"6 is on the same line as O."* So the book gives a direction and needs no amount: the line squared from 0 is already there, and 6 is where the one meets the other. Diagram 24 draws 6 and 0 on exactly the same vertical, and it makes the head\'s round follow the back pitch rather than a style figure, since 0→1 is what sets the two lines apart.',
    resolve: (c) => at(c.p('0').x, c.p('4').y),
  },
  {
    id: '7',
    part: 'top-half',
    book: 'Shape the sleevehead, as shown, from 2 through 5 and 6 to 3; continue the contour to 7, which is from 3 the same distance as E, the dropped pitch mark on Section A, is below B.',
    reading:
      'Where the sleevehead runs out into the hindarm seam, ¾in past 3 — the same ¾in that the **dropped back pitch** stands below the standard one on the coat. The sleeve is carried past 3 by exactly the amount the coat\'s pitch was lowered, which is how the two stay in step when a house drops its pitch to 1in or 1¼in.\n\n**It is a point on the drawn head, not a direction laid off from 3**, which is the tailor\'s correction: *"7 is slightly in the wrong place btw, it is a point along the topsleeve curve, continuing along 3."* So the traced contour is registered on 3 rather than on 7, carried on past it, and 7 is where that continuation stands ¾in from 3 — 61.8° below the horizontal here; a 45° chord laid off 3 would put 7 0.22in away from this. See `sleeveHead.ts#headTop`.',
    resolve: (c) => headTop((id) => c.p(id), c.d.scye.eBelowB),
  },
  {
    id: '8',
    part: 'top-half',
    book: 'Square down from 3 and in from 2 to fix point 8.',
    reading: 'The corner of the head\'s box: on 2\'s own line across the sleeve, level with 3. A station — 9 is stepped off it and the under-half\'s 20 is measured down the line 2–8.',
    resolve: (c) => at(c.p('2').x, c.p('3').y),
  },
  {
    id: '9',
    part: 'top-half',
    book: '9 from 8 is ½"; draw a line from 9 to 2.',
    reading:
      'Half an inch further along from 8, toward the cuff. 9 exists only to give the line 2–9, which is what the sleeve\'s **length** is squared from: the ½in is the pitch of the whole sleeve, and it is what makes a sleeve hang forward rather than straight down.',
    resolve: (c) => right(c.p('8'), 0.5),
  },
  {
    id: '10',
    part: 'top-half',
    book: 'On the line 2–9, square from 2 down to 10. Deduct the across-back width from the measure taken to cuff, making allowance for the two seams taken when the sleeve is sewn in, and apply the remaining amount by a sweep from 3 forward to 10.',
    reading:
      'The forearm at the cuff. Two instructions at once: the **direction** is square to 2–9, and the **distance** is a sweep about 3 with the sleeve length. So the length is measured from the hindarm end of the head, not from the top of it, which is what the tape does on the body.',
    resolve: (c) =>
      sweepOnto(c.p('2'), square(unit({ x: c.p('9').x - c.p('2').x, y: c.p('9').y - c.p('2').y })), c.p('3'), c.d.sleeveLength),
  },
  {
    id: '12',
    part: 'top-half',
    book: 'sweep back from 10 to 12 for the hind-arm length, using 3 as a pivot. 12 from 10 is the cuff width, fixed according to taste (in this case it is ⅓ working scale (18", as in the Lounge Draft) plus ¼").',
    reading:
      'The hindarm at the cuff: the cuff width from 10, and the **same distance from 3** as 10 is. Both conditions at once, so it is where two arcs cross — which is what "sweep back … using 3 as a pivot" says. 6¼in of cuff at this size.',
    resolve: (c) => circlesMeet(c.p('3'), c.d.sleeveLength, c.p('10'), c.d.cuffWidth, 'down'),
  },
  {
    id: '13',
    part: 'top-half',
    book: '13 is midway between 2 and 10.',
    reading: 'Halfway along the forearm seam\'s chord. A station for 14 and nothing else.',
    resolve: (c) => halfway(c.p('2'), c.p('10')),
  },
  {
    id: '14',
    part: 'top-half',
    book: '14 from 13 is 1"; shape the forearm from 10 through 14 to 2, as indicated.',
    reading:
      'An inch off the chord 2–10, **into** the sleeve: the forearm seam is hollowed, which is the elbow. It is also where the elbow width is measured from.',
    resolve: (c) => {
      const u = square(unit({ x: c.p('10').x - c.p('2').x, y: c.p('10').y - c.p('2').y }));
      return { x: c.p('13').x - u.x * FOREARM_HOLLOW, y: c.p('13').y - u.y * FOREARM_HOLLOW };
    },
  },
  {
    id: '15',
    part: 'top-half',
    book: '15 from 14 is ⅓ working scale plus 2¼". (This point may be located by applying the elbow measure—in a manner similar to that described for the full length of sleeve.)',
    reading:
      'The hindarm at the elbow, squared across from 14 — the sleeve\'s **width at the elbow**, 8¼in here, between the 9¾in at the head and the 6¼in at the cuff. The parenthesis offers the elbow measure instead; this draft takes the scale, since the jacket\'s measures carry a "to elbow" length rather than an elbow girth.',
    resolve: (c) => {
      const u = square(unit({ x: c.p('10').x - c.p('2').x, y: c.p('10').y - c.p('2').y }));
      return { x: c.p('14').x - u.x * c.d.elbowWidth, y: c.p('14').y - u.y * c.d.elbowWidth };
    },
  },
  {
    id: '16',
    part: 'under-half',
    book: 'For the under-half, make 16 from 2 about ¾" and continue down through 17 to 18 the same distance in from the top-half.',
    reading:
      'The under-half\'s forearm at the head, ¾in inside the top-half\'s. The under-half is not a separate shape at the front: it is the top-half\'s forearm moved bodily ¾in into the sleeve, which is what puts the seam under the arm where it cannot be seen.',
    resolve: (c) => down(c.p('2'), UNDER_HALF_IN),
  },
  {
    id: '17',
    part: 'under-half',
    book: '…and continue down through 17 to 18 the same distance in from the top-half.',
    reading: 'The same ¾in inside the top-half\'s forearm at the elbow — 14\'s counterpart on the under-half.',
    resolve: (c) => {
      const u = square(unit({ x: c.p('10').x - c.p('2').x, y: c.p('10').y - c.p('2').y }));
      return { x: c.p('14').x - u.x * UNDER_HALF_IN, y: c.p('14').y - u.y * UNDER_HALF_IN };
    },
  },
  {
    id: '18',
    part: 'under-half',
    book: '…and continue down through 17 to 18 the same distance in from the top-half.',
    reading: 'And at the cuff: 10\'s counterpart, ¾in along the cuff line toward 12. So the under-half is ¾in narrower than the top-half at every one of the three.',
    resolve: (c) => {
      const u = unit({ x: c.p('12').x - c.p('10').x, y: c.p('12').y - c.p('10').y });
      return { x: c.p('10').x + u.x * UNDER_HALF_IN, y: c.p('10').y + u.y * UNDER_HALF_IN };
    },
  },
  {
    id: 'S16',
    part: 'under-half',
    book: 'Make small "steps" at 16 and 19, as shown, for the seams.',
    reading:
      '**This repo\'s id, not the book\'s:** the inner end of the **notch** at 16 — ¼in from it, **square to the line 16–17**, per the tailor. The outline still runs through 16 itself; this is where the mark is cut to, and it is what the maker matches the two halves on when the forearm seam is closed.',
    resolve: (c) => notchAt16((id) => c.p(id)),
  },
  ...(['BM1', 'BM2'] as const).flatMap((id, k) =>
    (['top', 'under'] as const).map((half) => ({
      id: half === 'top' ? id : (`${id}u` as const),
      part: half === 'top' ? ('top-half' as const) : ('under-half' as const),
      book: 'Insert balance marks at the forearm seam, as shown.',
      reading: `**This repo\'s id, not the book\'s:** the ${k === 0 ? 'double' : 'single'} balance mark on the forearm, ${k === 0 ? 'above' : 'below'} the elbow, on the ${half}-half: ${FOREARM_MARKS[k]} of the way along the chord 2–10 on the top-half (\`FOREARM_MARKS\`, read off the plate), and on the under-half as far from its own ${k === 0 ? 'head (16)' : 'cuff (18)'} as the top-half\'s is from ${k === 0 ? '2' : '10'}. The under-half is eased in between the two marks.`,
      resolve: (c: DraftCtx) => forearmMark(c, FOREARM_MARKS[k]!, half),
    })),
  ),
  {
    id: '20',
    part: 'under-half',
    book: '20 from 2, on the line 2–8, is ⅙ scale plus ¾".',
    reading:
      'Down the line 2–8, 3¾in at this size — the deepest point of the under-half\'s scye. Two things about this line needed the 400 dpi render: the fraction is a **sixth** and not a third (the same misreading the lounge draft\'s point 7 made, and the same fix), and *"scale"* is bare where every other scale in the draft is named "working scale". Taken as the working scale, which is what the plate draws.',
    resolve: (c) => down(c.p('2'), c.d.workingScale / 6 + 0.75),
  },
  {
    id: '21',
    part: 'under-half',
    book: '21 is midway between 16 and 20, and is sunk ¾" below the line 2–8.',
    reading:
      'The one shaping point on the under-half\'s scye. "Below the line 2–8" is **toward the cuff** in this draft\'s orientation, so the under-half\'s head is a shallow hollow rather than a bulge — which is what makes it sit under the arm.',
    resolve: (c) => right(halfway(c.p('16'), c.p('20')), UNDER_HEAD_SUNK),
  },
  {
    id: '19',
    part: 'under-half',
    book: 'Draw a line from 7 to 2. Measure round the under part of the scye from E to A, but just clearing the "step" at top of side-seam (Section A), and apply this amount direct from 16 to 19, locating the last point on the line 3–2, on the level of 7.',
    reading:
      'The hindarm end of the **under-half\'s** scye, and the second of the two run-lengths the coat hands over. The book gives it three ways at once and they only agree if *"direct"* means **in a straight line**: *"apply this amount direct from 16 to 19"*, *"locating the last point on the line 3–2"*, and *"on the level of 7"* — level being **across** the sleeve, since the draft lies down, so it means the same station along its length. Applied straight onto the line 3–2, 19 comes out level with 7 to **0.07in**, and Diagram 24 draws its own 19 0.08in off that line and 0.05in from level with its own 7. Three clauses and the engraving, inside a sixteenth of an inch.\n\n**What it costs is fullness under the arm, and the book pays it too.** A chord is shorter than the curve drawn over it, so the under-half\'s head measures 0.64in more than the E-to-A run it was set from — 9.2% — where the tailor\'s ruling puts the ease all in the top half (*"the ease in the topsleeve will be put in between roughly evenly from P to B"*). Splined through Diagram 24\'s own 16, 21, 20 and 19, the book\'s under head is 9.6% longer than its own chord. So the excess is the engraving\'s, not this draft\'s spline being too round, and it is a question about MTOC rather than about the code. See `sleeveHead.ts#hindarmEnd`.',
    resolve: (c) => hindarmEnd((id) => c.p(id), c.d.scye.underScye),
  },
  {
    id: 'S19',
    part: 'under-half',
    book: 'Make small "steps" at 16 and 19, as shown, for the seams.',
    reading:
      '**This repo\'s id, not the book\'s:** the inner end of the **notch** at 19, ¼in from it and **square across the sleeve** — up the page in this draft\'s lying-down frame, which is across the sleeve\'s own width. So it is nearly perpendicular to the hindarm seam it marks, where 16\'s is perpendicular to the forearm seam it marks; the two are cut on different axes and that is the whole content of the instruction. *"The notch at 19 is completely flat"* — flat **on the sleeve**, which is this way round once the draft is stood up.',
    resolve: (c) => notchAt19(c.p('19')),
  },
];

export interface DraftedSleeve {
  readonly points: SleevePoints;
  readonly d: SleeveDerived;
}

export function deriveSleeve(m: JacketMeasures, coat?: SleeveCoat): SleeveDerived {
  const jacket = deriveJacket(m);
  const scye = sleeveScye(m, coat);
  return {
    ...jacket,
    scye,
    sleeveLength: m.toCuff - m.xBack - SLEEVE_SEAMS,
    cuffWidth: jacket.workingScale / 3 + 0.25,
    elbowWidth: jacket.workingScale / 3 + 2.25,
  };
}

/** The sleeve drafted off `coat`'s armhole, the lounge's when none is given. */
export function draftSleeve(m: JacketMeasures, coat?: SleeveCoat): DraftedSleeve {
  const d = deriveSleeve(m, coat);
  return { points: resolvePoints(SLEEVE_POINTS, m, d, 'draftSleeve'), d };
}
