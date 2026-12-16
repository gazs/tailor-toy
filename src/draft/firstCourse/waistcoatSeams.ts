/**
 * The First Course waistcoat's shaped edges.
 *
 * ---------------------------------------------------------------------------
 * THIS BOOK STATES MORE OF ITS SHAPES THAN MTOC DOES, AND CONSTRUCTS MORE STILL
 * ---------------------------------------------------------------------------
 * MTOC's waistcoat says *"shape"*, *"curve"* and *"hollowing a little"* a dozen
 * times and gives a figure three times, so most of that draft's shapes are measured
 * off the engraving. Three of them come out of the construction here instead:
 *
 * - **the back shoulder seam is straight**, because 10 is placed *on* the line 9→6;
 * - **the forepart shoulder seam is straight to within a sixteenth**, because 20, 19
 *   and 21 are all on the line 8→19 and only the ⅜in drop to 22 leaves it;
 * - **the back's hem corner is on a squared line**, because the book squares a fourth
 *   horizontal across from 3.
 *
 * What is left to measure is three bows and one hollow height, and each says so and
 * gives the figure read off `docs/sources/first-course/waistcoat/`. This plate is the
 * better than CPG's and MTOC's — greyscale, no rotation — and it calibrates at
 * about 148 px/in horizontally and 139 vertically with roughly ⅓in of scatter, which
 * is what the figures below are worth.
 */

import { fitThrough } from '../../geom/fit';
import { applyToVector, invert } from '../../geom/mat';
import { endTangent, reverseRun, startTangent } from '../../geom/path';
import { joinSide, sewnFlat, squareAcross, type JoinSide } from '../joins';
import { sub } from '../../geom/vec';
import type { Path, Point, Segment } from '../../geom/types';
import { buildRun, type SeamRun } from '../seams';
import { shapeBetween } from '../../geom/shaper';
import { at } from '../bookGeometry';
import type { FcWaistcoatPointId, FcWaistcoatPoints } from './singleBreastedWaistcoat';

// -- shapes measured off this book's own engraving ----------------------------

/**
 * How far the back neck sags below its own chord. **Measured: 0.22in**, over a
 * 3.53in chord, by tracing the drawn curve at three stations and taking the deepest.
 *
 * MTOC's is 0.243in over a 3.48in chord — a different book, a different engraver and
 * a neck a quarter of an inch narrower, agreeing to a fortieth of an inch. That is
 * corroboration and not the source: the figure here is this plate's.
 */
const BACK_NECK_SAG = 0.22;

/**
 * How far the back scye is hollowed behind the 7–8 line: **1¼in**, and this is one of
 * the three shapes the book states outright — *"hollowing … about 1¼in. behind the
 * line 7-8, as indicated"*.
 *
 * Drawn at 1.11in, which is inside what this plate is worth, and "about".
 *
 * **It is not comparable with MTOC's ¾in by the number alone**, and the difference is
 * the reason `docs/reading-tailoring-drafts.md` prefers a shape's deviation from its
 * own chord to a distance from a construction line. Both books hollow off their
 * across-back vertical, but this book's shoulder point 10 stands ⅔in *behind* that
 * vertical where MTOC's 11 stands straight above it. Measured as the armhole's bow off
 * the chord from the shoulder point to the underarm, the two come out at 1.96in here
 * and 1.88in there — a twelfth of an inch apart on a nine-inch run, which is two houses
 * drawing the same armhole. `test/draft/fcWaistcoat.test.ts` computes it, so the
 * comparison is an output rather than a sentence.
 */
const BACK_SCYE_HOLLOW = 1.25;

/**
 * Where along the 7–8 line that hollow is deepest: **2½in below 8**. Measured — the
 * book gives the depth and not the height.
 *
 * The plate puts the scye's leftmost ink 4.76in below the top line; 8 sits at ¼ of
 * 0→1, so 2½in below it is 4.75in. MTOC places its W by exactly that construction —
 * *"W from 10 is 2½″"* — which is the same figure at the same height in the other
 * book, arrived at here by measuring rather than by borrowing.
 */
const BACK_SCYE_HOLLOW_BELOW_8 = 2.5;

/**
 * How the back scye **arrives at P**: **25° below horizontal**.
 *
 * Not `flat` — curvature run out at P, the arrival left to whatever the shape gives —
 * because a free end is wrong whenever the drawing has an opinion. A clothoid that starts
 * vertical at the hollow and runs its curvature out before P does all its turning at the
 * top and comes down as a straight diagonal: 37.8°, and 0.56in inside the engraved run by
 * the chest line. That is the fault the tailor sees in it.
 *
 * **The engraving does the opposite.** Below the hollow it stays hollow — 6.79, 6.84,
 * 6.94 at half-inch steps, barely leaving the vertical — and then turns hard into the
 * underarm. Traced row by row below the chest line it comes in at 22° over its last inch
 * and eases to about 14° over the last quarter.
 *
 * **This is not a fact about the back seam.** `scyeArrivingAt11` reads the forepart's
 * direction at 11 off this one through the side-seam join, so it is the armhole's own
 * direction at the underarm and both halves are drafted from it. It is the one number in
 * this draft that four separate things pull on, and they do not all fit:
 *
 * | | wants |
 * | --- | --- |
 * | the traced back scye, seven stations from the hollow down | 20–22° |
 * | the front scye passing through **15**, which the book names | 25° (it misses by 0.017in) |
 * | the stated **¼in** dip below the chest line | about 35° |
 * | the deepest ink on the plate, 0.30in down | 40° or more |
 *
 * 25° is taken. It is within this plate's scatter of the 22° traced, it puts the run
 * through the station the book names, and against the drawn back run at seven stations it
 * is worth 0.30in at worst where `flat` is worth 0.56in. What it costs is 0.09in of the
 * stated dip, which `FRONT_SCYE_DROP` records and which is listed for the tailor.
 *
 * The engraving cannot settle it, because the engraving is not self-consistent here: its
 * own two halves want 22° on the back's side of the seam and about 34° on the forepart's,
 * and those are the same direction once P is sewn to 11.
 */
const BACK_SCYE_ARRIVAL_AT_P = -25;

/**
 * *"hollowing ½in. behind the line 22-24"* — the front scye off its guide line. The
 * identical figure off the identical guide in MTOC (*"this has ½″ hollow at 21"*),
 * which is the closest the two drafts come to being the same sentence.
 */
const FRONT_SCYE_HOLLOW = 0.5;

/**
 * How far the front scye drops below the chest line: **¼in stated, 0.16in drafted, and
 * it is an output rather than an input**.
 *
 * *"shape the armhole, or scye, from 22 through 24 and 15, ¼in. below 11"*. Predicted
 * before measuring and then measured: the drawn run bottoms 0.248in below the chest line
 * between 11 and 15, and the deepest ink on the plate is 0.30in down. MTOC drops ½in
 * below its 12 and lands its 24 there; this book's dip is *between* 15 and 11 and the run
 * comes back up to 11, which is what makes the underarm a junction rather than a low point.
 *
 * **It is not imposed, because imposing it costs too much.** Carried as a depth on a
 * 15→11 stretch of its own it makes the front scye three clothoids and reverses its
 * curvature twice — see `frontScye`, and the shaper that shows it. With the run built as two stretches
 * the dip is whatever the two tangents give, and at the drafted 25° at the underarm that
 * is 0.161in. The 0.09in short of the book's figure is the price of a scye that holds one
 * sign, and it is listed for the tailor.
 *
 * Kept as a constant because the tests compare against it.
 */
const FRONT_SCYE_DROP = 0.25;

/** *"Complete the bottom edges … by connecting 31-26"*. Measured: **0.60in**, bowing up into the piece. */
const FORE_HEM_BOW = 0.6;

/**
 * How far the front edge passes **clear of** 18: **¼in stated, 0.44in drafted**, and it is
 * an *output* — *"shape the entire front edge from 20 through B, ¼in. clear of 18 and
 * through 29 and 30 to 31"*.
 *
 * ---------------------------------------------------------------------------
 * "CLEAR OF" MEANS CLEAR OF
 * ---------------------------------------------------------------------------
 * The tailor: *"the illustration never actually connects B to 18. there is a smooth curve
 * from B to maybe ¾in below 18."* The edge **misses 18 altogether**, so any reading that
 * takes it to 18 — ¼in beyond, or a station ¼in behind it on the chest line — either bulges
 * past the front edge line and comes back in an S no cutter draws, or arrives at 18's own
 * height, which the plate does not draw.
 *
 * The trap is the **dashed vertical squared down from 18**: it runs together with the cut
 * edge lower down, where the real edge is a third of an inch inside it. Traced properly, in
 * this draft's own coordinates:
 *
 * | below the chest line | 0 | ¼ | ¾ | 1¼ | 1¾ | 2¼ |
 * | --- | --- | --- | --- | --- | --- | --- |
 * | the engraved edge | 20.08 | 20.15 | 20.28 | 20.39 | 20.47 | 20.51 |
 *
 * — 18 stands at 20.50, so the edge passes **0.42in clear of it** and only reaches the
 * front edge line **2¼in lower down**, which is `FRONT_EDGE_PLUMB_BELOW_18`.
 *
 * ---------------------------------------------------------------------------
 * AND THE ¼IN IS A CHECK ON B, NOT ON THE EDGE
 * ---------------------------------------------------------------------------
 * The swing is not free: leaving B along the run above it and arriving plumb on the front
 * edge line, the clearance is whatever those two directions give. At the drafted B it
 * cannot be made smaller than **0.426in** — no fair curve gets nearer 18 than that. Put B
 * where the **plate** draws it, 7.86in below the top line against the drafted 8.33, and
 * the tightest fair swing clears 18 by **0.257in**.
 *
 * So the book's ¼in is met, to a hundredth, by the plate's B and not by the tape's. B's
 * 0.47in residual is the third largest on this page; this is a second, independent thing
 * saying the same. Whether the opening measure or its
 * back-neck deduction is at fault is a question for the tailor.
 */
const FRONT_EDGE_CLEAR_18 = 0.25;

/**
 * How far below 18 the front edge becomes plumb and joins the front edge line: **2¼in**.
 *
 * Measured — the engraved edge is within 0.04in of the line by 2¼in down and runs along it
 * from there through 29 and 30 (see the table above). It is also very nearly the tightest
 * swing the construction allows: below about 2in, a run leaving B in the direction of the
 * seam above it and arriving plumb cannot be built at all.
 */
const FRONT_EDGE_PLUMB_BELOW_18 = 2.25;

// -- the runs -----------------------------------------------------------------

/**
 * The back neck, 0 → 6.
 *
 * **It leaves 0 horizontally, and that is a constraint rather than a choice.** The
 * centre back is a mirror join — the two backs are sewn to each other along it — and a
 * direction carries onto its own reflection only where it meets the seam square. The
 * seam runs straight down from 0, so square to it is horizontal.
 */
export function backNeck(p: FcWaistcoatPoints): SeamRun<FcWaistcoatPointId> {
  return buildRun(p, '0', [
    {
      kind: 'curve',
      to: '6',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        // Sagging into the piece. Named by 4, which is down the back line inside the back.
        { kind: 'depth', by: BACK_NECK_SAG, toward: p['4'] },
      ],
    },
  ]);
}

/**
 * The centre back seam, walked up from the hem corner: H → 3X → 2X → 1 → 0.
 *
 * **Three straight-ish phases and no seat flare**, which is where this book and MTOC
 * part company on the same seam. 2X and 3X are both ½in out, so below the waist the
 * seam is a plumb line and H is ½in further down it. MTOC springs its 4 back *toward*
 * the centre back to give the piece cloth over the seat, and its shape is the tailor's
 * *"smooth S curve … flat between 0-7-1, then curves in at the waist, then flairs out
 * to the seat"*.
 *
 * The tailor's rule is a rule about bodies, so it is not MTOC's to keep — but this book
 * draws no flare and this back is the **longer** of the two by ¾in, which makes the
 * absence more pointed rather than less. Drawn as the book draws it, and listed for the
 * tailor.
 *
 * The one curve is 2X → 1, and it needs an inflection for the same reason MTOC's does:
 * the waist is the most suppressed place, so the seam runs parallel to the centre back
 * there, and it is parallel to it again at 1 — vertical at both ends while moving ½in
 * sideways is an S by definition.
 */
export function centreBackSeam(p: FcWaistcoatPoints): SeamRun<FcWaistcoatPointId> {
  const alongSeam = { x: 0, y: 1 };
  return buildRun(p, 'H', [
    // H, 3X and 2X are all ½in out: one plumb line, drawn as two segments so 3X stays
    // a visible station rather than being swallowed.
    { kind: 'line', to: '3X' },
    { kind: 'line', to: '2X' },
    {
      kind: 'curve',
      to: '1',
      shape: [
        { kind: 'tangent', end: 'start', dir: alongSeam },
        { kind: 'tangent', end: 'end', dir: alongSeam },
      ],
      // Required by the construction, not tolerated in spite of it — see the header.
      opts: { allowInflection: true },
    },
    { kind: 'line', to: '0' },
  ]);
}

/**
 * The back shoulder, 6 → 10 — **a straight line, by construction**.
 *
 * *"connect 9 to 6. 10 from 9 is ¾in.; draw the back shoulder seam from 6 to 10."* 10
 * is placed on the line 9→6, so 6→10 is that line shortened and there is nothing to
 * shape. MTOC hollows the corresponding seam *"a little"* and its figure is traced off
 * the engraving (0.175in); here the book has removed the question by
 * choosing a different construction for the same point.
 */
export function backShoulder(p: FcWaistcoatPoints): SeamRun<FcWaistcoatPointId> {
  return buildRun(p, '6', [{ kind: 'line', to: '10' }]);
}

/**
 * The forepart shoulder, 20 → 22 — **straight to within a sixteenth**.
 *
 * *"Shape the forepart shoulder seam from 20 to 22, ⅜in. below 21."* 20, 19 and 21 are
 * all on the line 8→19, and 22 leaves it by the ⅜in drop at the very end, so the
 * straight 20→22 passes 0.056in from 19. Drawn straight, with that figure recorded
 * rather than a shape invented to carry it.
 *
 * **19→20 is not sewn to anything.** *"The dash line running above 0-6 shows the ¼in.
 * which must be allowed when cutting; this is turned in to the neck-piece, indicated by
 * the dash line projection above 19-20."* So the seam that meets the back is 19→22 and
 * the ¾in beyond is the neck-piece's ground — which is MTOC's C question answered by
 * the sister book.
 */
export function forepartShoulder(p: FcWaistcoatPoints): SeamRun<FcWaistcoatPointId> {
  return buildRun(p, '20', [{ kind: 'line', to: '22' }]);
}

/**
 * The back side seam, P → BMB → 12 → 13 → M, and the forepart's, 11 → BMF → 25 → 26.
 *
 * **Both leave their corners squared down**, and stay straight to the balance mark.
 * That is the same construction MTOC's engraving forced on its two seams, and here
 * three things ask for it:
 *
 * - the arrows on the plate, 2in below P and 2in below 11 — the mark a tailor matches;
 * - 13 is *"on the line down from 11"* and 26 *"just clear"* of it, so the seams leave
 *   that vertical and come back to it, and a bow that starts and ends on a line is at
 *   its own extremum where it leaves;
 * - the trade's reason, which MTOC's file already records from the tailor: the underarm
 *   is where nothing is taken out of a garment, and the suppression belongs at the waist.
 *
 * It also has to be true for the armhole to work. The two seams' departure directions
 * are what the side-seam join is built from, and the scye crosses that join — so two
 * seams leaving in different directions would turn one piece against the other and take
 * the armhole with them. Squared down on both, the join is a pure translation.
 */
export function backSideSeam(p: FcWaistcoatPoints): SeamRun<FcWaistcoatPointId> {
  return buildRun(p, 'P', [
    { kind: 'line', to: 'BMB' },
    { kind: 'curve', to: '12', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
    { kind: 'curve', to: '13', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
    // "and continue ¾in. to M" — M is the 12→13 line carried on, so this is a line.
    { kind: 'line', to: 'M' },
  ]);
}

export function forepartSideSeam(p: FcWaistcoatPoints): SeamRun<FcWaistcoatPointId> {
  return buildRun(p, '11', [
    { kind: 'line', to: 'BMF' },
    { kind: 'curve', to: '25', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
    { kind: 'curve', to: '26', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/**
 * The bottom edge of the back, M → H.
 *
 * **It arrives at H square to the centre back seam, and its bow is an output.** The
 * tailor's ruling on MTOC's hem is a ruling about mirror joins, so it holds here:
 * *"the hem should be squared at 4. that will be sewn up into a continuous hemline."*
 * The seam is plumb below the waist, so square to it is level.
 *
 * The other end carries no figure at all — `flat`, curvature run out at M — where
 * MTOC's hem takes a measured 0.18in bow. That is deliberate: the drawn bow here is
 * **0.07in over a 9.9in run**, which is half a pixel at the resolution this plate
 * settles anything, so imposing it would be inventing a shape. Left to the
 * construction, and `test/draft/fcWaistcoat.test.ts` reports what comes out so the
 * 0.07in stays a check rather than becoming an input.
 */
export function backHem(p: FcWaistcoatPoints): SeamRun<FcWaistcoatPointId> {
  const spine = centreBackSeam(p);
  const upTheSeam = startTangent(p['H'], spine.stretches[0]!.segments);
  return buildRun(p, 'M', [
    {
      kind: 'curve',
      to: 'H',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: squareAcross(upTheSeam, sub(p['H'], p['M'])) },
      ],
    },
  ]);
}

/** The bottom edge of the forepart, 26 → 31, bowing up into the piece. */
export function forepartHem(p: FcWaistcoatPoints): SeamRun<FcWaistcoatPointId> {
  return buildRun(p, '26', [
    {
      kind: 'curve',
      to: '31',
      shape: [{ kind: 'depth', by: FORE_HEM_BOW, toward: p['27'] }, { kind: 'flat', end: 'start' }],
    },
  ]);
}

// -- the scye ------------------------------------------------------------------

/** Where the back scye is at its hollowest: `BACK_SCYE_HOLLOW` behind the 7–8 line. */
function backScyeHollow(p: FcWaistcoatPoints): Point {
  return at(p['8'].x - BACK_SCYE_HOLLOW, p['8'].y - BACK_SCYE_HOLLOW_BELOW_8);
}

/**
 * The back half of the armhole, 10 → P.
 *
 * Two clothoids meeting at the hollow, which is MTOC's construction and for the same
 * three reasons — none of them borrowed, all three stated or drawn here:
 *
 * - **dead straight where it leaves 10.** The tailor, of an armhole with its shoulder
 *   seam joined: *"you should get a very long, smooth curve"*. A rule about armholes.
 * - **hollowest in line with the hollow.** *"hollowing … about 1¼in. behind the line
 *   7-8"* is a statement about the deepest part of a scoop, and a curve at its own
 *   extremum runs parallel to the axis it is the extremum of — so its direction there
 *   is straight down.
 * - **arriving at P at 25° below horizontal** (`BACK_SCYE_ARRIVAL_AT_P`), the one
 *   figure on this seam taken from the ink — traced at 20–22°, and set at 25° to pass
 *   through the book's 15. A free end here is not free at all: the forepart's direction
 *   at 11 is derived from it.
 */
export function backScye(p: FcWaistcoatPoints): Path {
  const hollow = backScyeHollow(p);
  // Down the 7–8 line: the direction the edge travels where it is at its hollowest.
  const atTheHollow = { x: 0, y: -1 };

  const above = shapeBetween(p['10'], hollow, [
    { kind: 'flat', end: 'start' },
    { kind: 'tangent', end: 'end', dir: atTheHollow },
  ]);
  const arrival = (BACK_SCYE_ARRIVAL_AT_P * Math.PI) / 180;
  const below = shapeBetween(hollow, p['P'], [
    { kind: 'tangent', end: 'start', dir: atTheHollow },
    { kind: 'tangent', end: 'end', dir: { x: Math.cos(arrival), y: Math.sin(arrival) } },
  ]);
  if (!above.report.converged || !below.report.converged) {
    throw new Error('backScye: the run through the hollow behind 7-8 cannot meet its tangents');
  }
  return { start: { ...p['10'] }, segments: [...above.segments, ...below.segments] };
}

/**
 * Which way the front scye sets off from 22 — **read off the shoulder join, not chosen**.
 *
 * The armhole arrives at 10 travelling back up the way the back scye leaves it; carried
 * through the inverse of the transform that lays the forepart's shoulder against the
 * back's, that is the direction it leaves 22 in the forepart's own space. Both shoulder
 * seams are straight lines here, so the transform is as clean as it gets.
 */
function scyeLeaving22(p: FcWaistcoatPoints): Point {
  const backRun = backScye(p);
  const arrivingAt10 = startTangent(backRun.start, backRun.segments);

  const backShoulderFrom10 = reverseRun({ start: { ...p['6'] }, segments: backShoulder(p).segments });
  // 19, not 20: the seam sewn to the back ends at the neck point and the ¾in on to 20 is
  // the neck-piece's ground, which the book says in as many words.
  const foreShoulderFrom22: Path = { start: { ...p['22'] }, segments: [{ kind: 'line', to: { ...p['19'] } }] };

  const onto: JoinSide = { ...joinSide(backShoulderFrom10), body: p['1'] };
  const moving: JoinSide = { ...joinSide(foreShoulderFrom22), body: p['17'] };
  const unsewn = invert(sewnFlat(onto, moving));
  if (unsewn === null) {
    throw new Error('scyeLeaving22: the sewn transform is singular, which is impossible for an isometry');
  }
  return applyToVector(unsewn, { x: -arrivingAt10.x, y: -arrivingAt10.y });
}

/**
 * Which way the front scye arrives at 11 — **read off the side-seam join**.
 *
 * This is the piece of machinery the two waistcoats need in different places. MTOC
 * brings both side seams to one point 24 and both scyes into it level, so its underarm
 * needs no derivation; here the two pieces meet the armhole at different heights on the
 * paper (P and 11) and the armhole's lowest point is ¼in *past* the junction, so nothing
 * is level and the handover has to be computed.
 *
 * Both side seams leave squared down, so `sewnFlat` returns a pure translation and the
 * direction carries over unchanged. It is still taken through the join rather than
 * copied, because that is the statement being made — if either seam stopped leaving its
 * corner vertically this would follow it, and the test that pins the armhole smooth
 * would go on passing for the right reason.
 */
function scyeArrivingAt11(p: FcWaistcoatPoints): Point {
  const backRun = backScye(p);
  const arrivingAtP = endTangent(backRun.start, backRun.segments);

  const onto: JoinSide = { ...joinSide(asPath(backSideSeam(p), p['P'])), body: p['1'] };
  const moving: JoinSide = { ...joinSide(asPath(forepartSideSeam(p), p['11'])), body: p['17'] };
  const unsewn = invert(sewnFlat(onto, moving));
  if (unsewn === null) {
    throw new Error('scyeArrivingAt11: the sewn transform is singular, which is impossible for an isometry');
  }
  // The armhole travels INTO P and out of 11 the same way; `frontScye` is drafted
  // 22 -> 11, so it arrives at 11 head-on to that.
  const leaving11 = applyToVector(unsewn, arrivingAtP);
  return { x: -leaving11.x, y: -leaving11.y };
}

/**
 * The front half of the armhole, 22 → 24 → 11: **two clothoids blended at 24**.
 *
 * *"Now shape the armhole, or scye, from 22 through 24 and 15, ¼in. below 11 … hollowing
 * ½in. behind the line 22-24."*
 *
 * - **22 → 24** leaves 22 in the direction the shoulder join requires and is hollowed
 *   the stated ½in off the 22–24 guide. The guide is a chord of the run, so "behind" it
 *   is a `depth`, and the side is named by 17, the centre front — the scye hollows into
 *   the forepart, which is what an armhole does.
 * - **24 → 11** carries that stretch's direction at 24 and arrives at 11 in the direction
 *   the side-seam join requires. Two tangents, no room left for a figure — so **15 and
 *   the ¼in dip are both outputs**, and both come out: the run passes **0.017in from 15**
 *   and bottoms **0.161in** below the chest line.
 *
 * ---------------------------------------------------------------------------
 * WHY TWO STRETCHES AND NOT THREE, WHICH IS THE SHAPER'S DOING
 * ---------------------------------------------------------------------------
 * Three clothoids — 22→24, 24→15, 15→11 — with 15 as a hard station and the ¼in carried
 * as a depth on the last of them draw a curve that hits every figure the book prints and
 * **reverses its curvature twice, both times within a quarter inch of 15.**
 *
 * Nothing in this book shows that. The tailor's own armhole ruler does
 * (`docs/sources/shapers/armhole/`), whose whole point is that a scye is one shape: its
 * curved edge holds **one sign for its entire length**, and MTOC's waistcoat armhole is
 * built to hold one sign for exactly that reason. Measured against it the three-stretch
 * run has two reversals; with the middle stretch gone it has none, at every arrival
 * angle that converges.
 *
 * The trade is the one MTOC's front scye makes and the tailor ruled on there: *"passes
 * through 20 and 13"* is drafted as a run passing ⅛in inside 13, chosen by eye over both
 * the engraving and this ruler. Here the same trade costs a fiftieth of an inch
 * at 15 and 0.09in of dip, and buys a run that does not double back.
 */
export function frontScye(p: FcWaistcoatPoints): Path {
  const upper = shapeBetween(p['22'], p['24'], [
    { kind: 'tangent', end: 'start', dir: scyeLeaving22(p) },
    { kind: 'depth', by: FRONT_SCYE_HOLLOW, toward: p['17'] },
  ]);
  const lower = shapeBetween(p['24'], p['11'], [
    { kind: 'tangent', end: 'start', dir: endTangent(p['22'], upper.segments) },
    { kind: 'tangent', end: 'end', dir: scyeArrivingAt11(p) },
  ]);
  if (!upper.report.converged || !lower.report.converged) {
    throw new Error(
      'frontScye: the run through 24 to the underarm cannot meet its tangents ' +
        `(upper ${upper.report.converged}, lower ${lower.report.converged})`,
    );
  }
  return { start: { ...p['22'] }, segments: [...upper.segments, ...lower.segments] };
}

// -- the front edge -------------------------------------------------------------

/**
 * The forepart's front edge, 20 → B → clear of 18 → 29 → 30 → 31: **one smooth run in
 * four stretches, with no corner anywhere in it.**
 *
 * *"Now shape the entire front edge from 20 through B, ¼in. clear of 18 and through 29
 * and 30 to 31."*
 *
 * - **20 → B, straight.** Traced at fifteen stations down its eight inches the ink never
 *   leaves its own chord by more than 0.03in.
 * - **B → the front edge line**, leaving B in the direction of that straight run — the ink
 *   below B is at 24.9° off plumb against the 25.9° above it, so nothing turns at B, and
 *   *"place a mark at B"* means exactly that: a mark on a line you have just drawn — and
 *   arriving **plumb** `FRONT_EDGE_PLUMB_BELOW_18` down. Both ends of the swing are
 *   directions rather than figures, so the ¼in falls out of it (`FRONT_EDGE_CLEAR_18`).
 * - **plumb through 29 and 30**, which are squared down from 18 and therefore both *on*
 *   that line. This is what the engraving draws for eight inches together.
 * - **30 → 31**, leaving plumb and with the curvature run out at 31, which puts the turn
 *   just below 30 and the last two inches straight — traced, the ink runs dead straight
 *   from 0.55in below 30 all the way to 31.
 *
 * **Two readings of this sentence are wrong.** Fitted through all six stations at once,
 * the run takes an S. Split at B as though B were a corner, it loses the S and takes a
 * hard turn the engraving has no trace of. What settles the whole run is the tailor's:
 * *"the illustration never actually connects B to 18."* Nothing goes to 18. The edge
 * misses it and joins the front edge line two inches lower.
 *
 * Between 29 and 30 the run is told the line is a line: a spline fitted through two knots
 * on one plumb line, either side of a seven-inch span, wobbles otherwise.
 */
export function frontEdge(p: FcWaistcoatPoints): Path {
  const alongTheOpening = sub(p['B'], p['20']);
  const plumb = { x: 0, y: -1 };
  const joinsTheLine = at(p['18'].x, p['18'].y - FRONT_EDGE_PLUMB_BELOW_18);

  const swing = shapeBetween(p['B'], joinsTheLine, [
    { kind: 'tangent', end: 'start', dir: alongTheOpening },
    { kind: 'tangent', end: 'end', dir: plumb },
  ]);
  // Leaving 30 plumb, curvature run out at 31: the turn sits just below 30 and the tail is
  // straight, which is what the ink does.
  const intoThePoint = shapeBetween(p['30'], p['31'], [
    { kind: 'tangent', end: 'start', dir: plumb },
    { kind: 'flat', end: 'end' },
  ]);
  if (!swing.report.converged || !intoThePoint.report.converged) {
    throw new Error(
      'frontEdge: the swing from B onto the front edge line, or the run into 31, cannot ' +
        `meet its ends (swing ${swing.report.converged}, point ${intoThePoint.report.converged})`,
    );
  }
  return {
    start: { ...p['20'] },
    segments: [
      { kind: 'line', to: { ...p['B'] } },
      ...swing.segments,
      // 29 is on this line, so the run passes through it without being told to.
      { kind: 'line', to: { ...p['30'] } },
      ...intoThePoint.segments,
    ],
  };
}

/** The centre line, B → 17 → 27 → 28 → 31 — drawn, and not an edge of anything. */
export function centreLine(p: FcWaistcoatPoints): Path {
  const knots = [p['B'], p['17'], p['27'], p['28'], p['31']];
  return { start: { ...knots[0]! }, segments: fitThrough(knots) };
}

/** A `SeamRun`'s segments, with the start point it was built from, as a `Path`. */
export function asPath(run: { segments: Segment[] }, start: Point): Path {
  return { start: { ...start }, segments: [...run.segments] };
}

export {
  BACK_SCYE_HOLLOW,
  BACK_SCYE_HOLLOW_BELOW_8,
  // Both stated by the book and both OUTPUTS of the shape rather than inputs to it —
  // the tests compare what comes out against what is printed.
  FRONT_SCYE_DROP,
  FRONT_EDGE_CLEAR_18,
  FRONT_EDGE_PLUMB_BELOW_18,
  backScyeHollow,
};
