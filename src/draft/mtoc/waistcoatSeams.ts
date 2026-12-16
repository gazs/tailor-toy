/**
 * The waistcoat's shaped edges: the runs the book names but mostly does not
 * measure.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS DRAFT NEEDS MORE JUDGEMENT THAN THE TROUSERS DID
 * ---------------------------------------------------------------------------
 * The trouser drafts state a figure for nearly every shape: ⅜in of hollow at 23,
 * ½in at 28, 3/16in of hip fullness. This one says **"shape"**, **"curve"** and
 * **"hollowing a little"** a dozen times and gives a figure three times — ¾in at W,
 * ½in at 21, ½in below 12. Everything else is a shape the engraving carries and the
 * text does not.
 *
 * So the figures below come from **measuring the plate**, and each says so. The plate
 * is good to about ⅜in (see `docs/sources/mtoc/single-breasted-waistcoat/README.md`),
 * which is coarse for a hollow of 0.175in — but it is the only evidence there is, and
 * a measured shape with its provenance recorded is a better thing than a plausible
 * one invented here. Where the trace could not be trusted it says that too, rather
 * than reporting a number: `docs/mistakes.md` §12c is about checks that produce
 * confidence rather than information.
 *
 * The measuring pass walks the ink from one named point to the next and **refuses**
 * when it does not arrive where it should, because a trace that has wandered onto the
 * neighbouring line looks exactly like a measurement. Four of the ten refused; those
 * four are marked below and are either read from the construction instead or left as
 * a stated judgement.
 */

import { fitThrough } from '../../geom/fit';
import { applyToVector, invert } from '../../geom/mat';
import { endTangent, reverseRun, startTangent } from '../../geom/path';
import { joinSide, sewnFlat, squareAcross, type JoinSide } from '../joins';
import { sub } from '../../geom/vec';
import type { Path, Point } from '../../geom/types';
import { buildRun, type SeamRun } from '../seams';
import { shapeBetween } from '../../geom/shaper';
import { at, awayFrom } from '../bookGeometry';
import {
  BACK_SCYE_HOLLOW,
  FRONT_SCYE_HOLLOW,
  type WaistcoatPoints,
  type WaistcoatPointId,
} from './singleBreastedWaistcoat';

// -- shapes measured off the engraving ---------------------------------------

/**
 * How far the back neck sags below its own chord. **Measured: 0.243in**, over a
 * 3.48in chord, by tracing the drawn curve and smoothing the pixel jitter out of it.
 *
 * This is also the figure the tailor's question about the length application turned
 * on — the neck run measures 3.54in against the 3.48in chord — so it is a number this
 * draft already had to get right for a different reason. See `backNeck` below for why
 * the run and the chord both matter.
 */
const BACK_NECK_SAG = 0.243;

/**
 * *"draw the back shoulder-seam from 11 to 6, hollowing a little"*. Measured: **0.175in**.
 *
 * **And the book gives the construction, which agrees with it.** The sentence after that
 * one is *"A useful guide for this is provided by striking a line from 11 to a point
 * half-way between 5 and 6."* A cutter
 * strikes that straight line and draws the hollowed seam off it, so the seam leaves 11
 * along it.
 *
 * It does: the run built from this measured hollow leaves 11 within **0.03°** of the
 * guide's own bearing, at every chest from 32in to 48in. Two independent things — a
 * distance traced off a plate good to ⅜in, and a construction printed in the text —
 * landing on the same curve.
 *
 * Which is why the figure stays as a hollow rather than being rebuilt as a tangent at
 * 11: the tangent alone does not fix the curve, and the shallower run that satisfies it
 * with the curvature run out at 6 hollows only 0.087in, which the plate contradicts.
 */
const BACK_SHOULDER_HOLLOW = 0.175;

/**
 * **Neither side seam takes a measured bow**, and the plate is the reason rather than
 * an oversight: **25 sits 0.44in to the back of its own 24→26 chord and 27 sits 0.22in
 * to the front of its 24→28 chord.** Two drafted points on opposite sides of their own
 * chords, so no single bow can serve both, and the shape has to come from the
 * construction instead. See `backSideSeam`.
 *
 * A trace of the forepart's seam is not worth having either: three near-parallel lines
 * run down the same half-inch corridor there — the back side seam, the 24–B construction
 * vertical, and this — and the tracer reports the seam bowing 0.33in toward the back
 * where 27 is drafted 0.22in toward the front.
 */

/** *"Shape the bottom edge of back from 26 to 4"*. Measured: **0.18in**, bowing DOWN. */
const BACK_HEM_BOW = 0.18;

/** *"Connect 32 to 28 by a gracefully curved line"*. Measured: **0.47in**. */
const FORE_HEM_BOW = 0.47;

/**
 * *"draw a curved line from 29 to 15"* — the centre front. **0.42in**, bowing toward the
 * front.
 *
 * The line is drawn **dashed**, and the front edge and the button-stand dash line both run
 * within a quarter inch of it over its lower half; the solid line that runs beside it and
 * crosses it is the opening from C to 30. A trace of the ink takes part of that and reads
 * 0.62in.
 *
 * Measured off the dashes themselves, twenty-six of them, against the chord from 29
 * to 15: the perpendicular offset rises to **0.426in** at 0.45 of the way down and falls
 * away either side, always on the **front** side of the chord. The run built here follows
 * those twenty-six samples to within 0.072in, well inside the ⅜in this plate is worth.
 */
const CENTRE_FRONT_BOW = 0.42;

/**
 * Where the back dart's upper point falls, above the waist line. **Measured: 2.5in.**
 *
 * The book places the dart's *position* ("square down from M to the waist line") and
 * its *width* (¾in) and says nothing about its length or its ends. The engraving
 * closes it to a point about 2½in above the waist and leaves it **open at the hem** —
 * which is what *"Shape the bottom edge of back from 26 to 4, **breaking at the
 * dart**"* means, and the plate draws the bottom edge stopping either side of it.
 *
 * So the back dart is **not** a fish, unlike the forepart's. One end is a point and
 * the other is a mouth in the hem — the difference matters, because a fish is a lens
 * routed into the ring and this one is a notch cut out of an edge.
 */
const BACK_DART_ABOVE_WAIST = 2.5;

/** And how wide it still is where it reaches the hem. **Measured: 0.24in.** */
const BACK_DART_AT_HEM = 0.24;

// -- shapes the construction settles, so no measurement was needed ------------

/**
 * The forepart's shoulder is **straight**, and that falls out of the point table
 * rather than being a reading: C is placed *along* the 18→16 line extended, so C, 16
 * and 18 are collinear for any set of measures. The plate appears to bend at 16, and
 * that is drawing tolerance — the two stretches differ by under a degree.
 *
 * Worth stating because a tracer cannot measure it (a straight run crossing three
 * other lines gives it nothing to hold); the construction settles it instead.
 */
export const FOREPART_SHOULDER_IS_STRAIGHT = true;

// -- the runs -----------------------------------------------------------------

/**
 * The back neck, 0 → 6.
 *
 * **It leaves 0 horizontally, and that is not a choice.** The centre back seam is a
 * *mirror* join — the two backs are sewn to each other along it — and a direction is
 * carried onto its own reflection only where it meets the seam **square**
 * (`joins.ts`, and `docs/reading-tailoring-drafts.md` §4). The seam runs straight down
 * from 0, so square to it is horizontal, and any other tangent puts a visible notch in
 * the neckline of the finished garment at the centre back.
 *
 * The trouser drafts got this for nothing twice over — a vertical front edge into a
 * level top edge is already a right angle — and Diagram 2's raised front is the one
 * place it had to be worked for. Here it has to be worked for at the neck, and the
 * constraint is what fixes a tangent the book never mentions.
 */
export function backNeck(p: WaistcoatPoints): SeamRun<WaistcoatPointId> {
  return buildRun(p, '0', [
    {
      kind: 'curve',
      to: '6',
      shape: [
        // Square to the centre back seam, which runs straight down from 0.
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        // Sagging into the piece. Named by 7, which is down the back line inside the back.
        { kind: 'depth', by: BACK_NECK_SAG, toward: p['7'] },
      ],
    },
  ]);
}

/**
 * The centre back seam, 4 → 3 → 1 → 0 — **the spine**.
 *
 * The tailor, setting it: *"clothing must follow the anatomy of the body and the centre
 * back seam on a fitted garment is always going to be following the curve of the spine,
 * a smooth S curve. It is almost completely flat between 0-7-1, then curves in at the
 * waist, then flairs out to the seat."*
 *
 * That is three phases and one shape, with no corner at 1 or 3. A corner in a centre back
 * seam is a corner down the middle of the finished garment.
 *
 * ---------------------------------------------------------------------------
 * WHY THE TANGENT AT 3 IS VERTICAL, AND WHY THAT SETTLES EVERYTHING ELSE
 * ---------------------------------------------------------------------------
 * The waist is where the seam is **most suppressed** — it comes in to 3 from above and
 * goes back out below it. So 3 is an extremum in x, and a curve at its own extremum runs
 * parallel to the axis it is the extremum of: the tangent there is along the centre back,
 * vertical. Nothing had to be chosen for that; it falls out of "in, then out".
 *
 * Given a vertical tangent at 3, and 1 and 0 both sitting on `x = 0` so the flat run is
 * vertical too, the lumbar stretch **3 → 1 is vertical at both ends while moving ½in
 * sideways** — which is an S in itself, and needs `allowInflection`. That is the one
 * place in this repo where an inflection is asked for outright rather than argued down.
 * `docs/reading-tailoring-drafts.md` §4b says an unasked-for inflection is a misreading
 * signal, and then says to check whether the construction *requires* one first. Here the
 * anatomy requires it: the hollow of the lower back and the flat of the upper back are
 * opposite bends, and something has to join them.
 *
 * The flat run is drawn as a **line**, not a shallow curve. The tailor: *"there can
 * potentially be a very slight round there, however it should be kept to a MINIMUM. For
 * a normal body it should be effectively straight."* A round back is a figure variation,
 * which is what MTOC Ch. XIV is for, not something to build into the proportional draft.
 * It also means the seam leaves 0 vertically for nothing — and it has to, because the
 * centre back is a **mirror join**, so the back neck can only cross it smoothly by
 * meeting it square. See `backNeck`.
 */
export function centreBackSeam(p: WaistcoatPoints): SeamRun<WaistcoatPointId> {
  // Up the seam, in the direction the outline ring walks it.
  const alongSeam = { x: 0, y: 1 };
  return buildRun(p, '4', [
    {
      kind: 'curve',
      to: '3',
      shape: [
        // The hem is a corner with the bottom edge, and the curvature runs out into it
        // rather than the seat spring carrying on past the end of the cloth.
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: alongSeam },
      ],
    },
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

/** The back shoulder, 6 → 11, hollowed a little into the back. */
export function backShoulder(p: WaistcoatPoints): SeamRun<WaistcoatPointId> {
  return buildRun(p, '6', [
    {
      kind: 'curve',
      to: '11',
      shape: [
        { kind: 'depth', by: BACK_SHOULDER_HOLLOW, toward: p['9'] },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * The back side seam, 24 → BM → 25 → 26, and the forepart's, 24 → BM → 27 → 28.
 *
 * Both hang from the **same point 24**, which no trouser draft here manages — their
 * two side seams leave a shared corner up to 7.36° apart and that is an open question
 * in the reading doc §8. Here one point serves both by construction.
 *
 * ---------------------------------------------------------------------------
 * AND FOR THE FIRST TWO INCHES THEY ARE THE SAME LINE
 * ---------------------------------------------------------------------------
 * Both run **squared down from 24** as far as the balance mark, and only there does the
 * waist suppression open them apart. That is what the engraving draws, unmistakably: one
 * line from 24 down to the arrowed marks, forking below them into the two runs to 25 and
 * 27, with the dashed 24–B square-down continuing between. And p. 81 places those arrows
 * independently — *"balance marks at the side-seams … about 2″ below point 24"* — so the
 * position is attested twice, by the drawing and by the text, which is as well as
 * anything in this draft is attested.
 *
 * **This is what makes the armhole work.** Two seams leaving a shared corner in different
 * directions turn one piece against the other when they are sewn, and turn whatever crosses
 * the seam with it — a scye smooth on the paper and broken on the garment. Nothing in the
 * flat draft shows it; `waistcoatJoins.ts` is what does.
 *
 * There is a tailor's reason underneath the drawing, which is why it is believable: 24 is
 * under the arm. Nothing is taken out of a garment there. The suppression belongs at the
 * waist, and the seam should leave the armhole straight and start shaping below it — which
 * is exactly what a balance mark 2in down is *for*.
 *
 * So the shape comes from the construction and not from a measured bow: leave 24 squared
 * down, run straight to the balance mark, carry that direction on out of it, and come in
 * to 25 and 27.
 *
 * ---------------------------------------------------------------------------
 * 25 AND 27 ARE THE WAIST, SO THE SEAM IS PLUMB THERE
 * ---------------------------------------------------------------------------
 * The side seam comes in to the waist and goes out again to the hem, so 25 and 27 are each
 * piece's extreme in x and the seam runs plumb through them: the argument `centreBackSeam`
 * makes for 3. Plumb at the balance mark and plumb at the waist, the run between moves
 * sideways by the suppression, which is an S; the ribs above and the hollow of the waist are
 * the two bends. The plate agrees: 25 sits 7/16in back of its 24→26 chord and 27 7/32in in
 * front of its 24→28 chord, each the furthest point of its seam.
 *
 * At the book's measures this is within ⅛in of a seam with no tangent set at 25 and 27.
 * At a larger suppression it is the difference between a seam and none: left free at 27,
 * the forepart carried the incoming slant on past the waist line and could not turn to 28
 * at a 6⅜in drop.
 */
/** Down the side seam, the direction the run walks it: plumb at the waist, 25 and 27. */
const DOWN = { x: 0, y: -1 };

export function backSideSeam(p: WaistcoatPoints): SeamRun<WaistcoatPointId> {
  return buildRun(p, '24', [
    // Squared down from 24, dead straight, shared with the forepart's seam.
    { kind: 'line', to: 'BM' },
    // `smooth` here is the whole point: the seam carries the vertical out of the balance
    // mark rather than turning at it. A corner at a balance mark would be a corner in the
    // finished side seam two inches below the armhole.
    { kind: 'curve', to: '25', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: DOWN }], opts: { allowInflection: true } },
    { kind: 'curve', to: '26', shape: [{ kind: 'tangent', end: 'start', dir: DOWN }, { kind: 'flat', end: 'end' }] },
  ]);
}

export function forepartSideSeam(p: WaistcoatPoints): SeamRun<WaistcoatPointId> {
  return buildRun(p, '24', [
    { kind: 'line', to: 'BM' },
    { kind: 'curve', to: '27', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: DOWN }], opts: { allowInflection: true } },
    { kind: 'curve', to: '28', shape: [{ kind: 'tangent', end: 'start', dir: DOWN }, { kind: 'flat', end: 'end' }] },
  ]);
}

/**
 * The bottom edge of the back, 26 → 4. The dart is cut out of it separately.
 *
 * **It arrives at 4 square to the centre back seam** — the tailor: *"the hem
 * should be squared at 4. that will be sewn up into a continuous hemline. 4-26
 * does have a slight curve for a pleasing run."* The centre back is a mirror
 * join, and a direction is carried onto its own reflection only where it is
 * square to the seam, so squaring here is what makes the two backs' hems one
 * unbroken line — exactly the neck's construction at 0, at the other end of the
 * same seam. The slight curve stays: the down-bow is untouched, only the arrival
 * direction is pinned. A `flat` end would fix curvature and leave the angle to the
 * fitter, which picks 2.22° off square — a ~4.4° corner in the sewn hemline
 * (`docs/mistakes.md` §5's pattern).
 */
export function backHem(p: WaistcoatPoints): SeamRun<WaistcoatPointId> {
  // The seam's own direction leaving 4, read off the built run rather than
  // assumed vertical — the seat spring flares, so it leaves about 5° off.
  const spine = centreBackSeam(p);
  const upTheSeam = startTangent(p['4'], spine.stretches[0]!.segments);
  return buildRun(p, '26', [
    // Bowing DOWN, away from the waist. Aimed at 2 the bow falls on the wrong side of
    // the chord — the plate has the hem sagging below it.
    {
      kind: 'curve',
      to: '4',
      shape: [
        { kind: 'depth', by: BACK_HEM_BOW, toward: awayFrom(p['26'], p['4'], p['2']) },
        // Square to the seam, on the side the run is travelling toward — a landmark,
        // not a sign.
        { kind: 'tangent', end: 'end', dir: squareAcross(upTheSeam, sub(p['4'], p['26'])) },
      ],
      // Required by the construction, not tolerated in spite of it (§4b's test: the
      // start at 26 is the only free tangent, and the shaper refused every choice of
      // it). The seat spring tips the seam ~5° off vertical, so square-to-the-seam
      // leans the arrival ~2° past what the 0.18in bow alone would choose, and the
      // hem has to unbend that much in its last stretch to land square.
      opts: { allowInflection: true },
    },
  ]);
}

/** The bottom edge of the forepart, 28 → 32. *"a gracefully curved line"*. */
export function forepartHem(p: WaistcoatPoints): SeamRun<WaistcoatPointId> {
  return buildRun(p, '28', [
    { kind: 'curve', to: '32', shape: [{ kind: 'depth', by: FORE_HEM_BOW, toward: p['22'] }, { kind: 'flat', end: 'start' }] },
  ]);
}

// -- the scye, which is the new thing -----------------------------------------

/**
 * Where the back scye passes at W: **`BACK_SCYE_HOLLOW` in from the 9–10 line**, into the
 * back, and at its deepest there.
 *
 * *"shape the back scye from 11 down to a position ½″ below the chest line, as
 * indicated, hollowing about ¾″ at W."* W itself is not on the edge — it is the place
 * the hollow is measured at, exactly as CPG's 23 is (`docs/mistakes.md` §7: *a hollow
 * that is computed and then not applied to any curve has been misread*).
 *
 * Which side: **toward the centre back**, so the armhole is scooped out of the back
 * rather than added to it. The plate puts the drawn edge 0.65in to the back of W, which
 * settles the direction outright, and the figure with it: the draft hollows ⅝in rather
 * than the book's rounded ¾in, and `BACK_SCYE_HOLLOW` sets out the case.
 */
function backScyeAtW(p: WaistcoatPoints): Point {
  return at(p['W'].x - BACK_SCYE_HOLLOW, p['W'].y);
}

/**
 * **21 is not on the edge, and never was.** *"Connect 18 and 20, using this as a guide
 * line for shaping the front scye; this has ½″ hollow at 21"* — so 21 marks the place on
 * the *guide* where the hollow is measured, exactly as W does for the back scye, and
 * `docs/mistakes.md` §7 is about what happens when a figure like that is computed and then
 * not applied to any curve.
 *
 * So it is a `depth` on the 18→20 stretch rather than a point the run is fitted
 * through, which is what the sentence describes: the run bows ½in off the guide
 * line. The direction is named by a landmark rather than a sign (`docs/mistakes.md` §11):
 * 15 is the centre front, so it names the side the forepart lies on, and the scye hollows
 * toward it — into the forepart, which is what an armhole does.
 *
 * A `depth` is the deviation at the run's *fullest*, and 21 is drawn 0.52 of the way along
 * the guide, so the two coincide to within the drawing. The plate measures 0.26in where
 * the book says ½in; the *direction* is unambiguous and the *figure* is the book's, which
 * is the right way round for a plate good to ⅜in.
 */

/**
 * The **scye**, in two halves that meet at 24.
 *
 * This is the edge with no counterpart in the trouser drafts: it **crosses two joins**
 * — the shoulder seam at the top and the side seam at 24 — so it has to run smoothly
 * across both, where every trouser edge crosses at most one.
 *
 * ---------------------------------------------------------------------------
 * THE BACK HALF IS ONE CLOTHOID, AND THE BOOK'S OWN HOLLOW FALLS OUT OF IT
 * ---------------------------------------------------------------------------
 * A straight run from 11 to the hollow the book puts at W, and then **one clothoid** into
 * 24 — dead flat where it leaves the shoulder point, turning harder and harder to a 2.7in
 * radius at the underarm. That is the curvature profile the tailor's shaper has (0.017 per
 * inch at the top of its back edge, 0.394 at the bottom, one sign throughout), and a
 * clothoid's curvature is monotone by definition, so there is nothing here that *can*
 * inflect.
 *
 * **Nothing here corroborates the hollow itself**, and it is worth being plain about that
 * rather than leaving a check that looks like one. The hollow is an *input*: the run is
 * built to be at its deepest there, so its being honoured is arithmetic. What supports the
 * shape is the comparison with the tailor's ruler in
 * `docs/sources/shapers/armhole/README.md` — 9.52in of run against the ruler's 9.58in,
 * curvature 0.039 → 0.448 per inch against 0.017 → 0.394, one sign throughout on both.
 *
 * **Why a clothoid and not a spline through the three points.** The tailor's rule, from a
 * picture of a different system: joined at the shoulder, *"you should get a very long,
 * smooth curve"*. A spline threaded through 11, the hollow and 24 dips the wrong way in
 * its first fifth of an inch and changes the curvature's sign at the shoulder point. A
 * clothoid's curvature is monotone by definition, so there is no inflection to argue about.
 *
 * The **front half is two clothoids blended at 20** — see `frontScye` for the
 * construction, and for the one departure from the book's text it takes on the
 * tailor's word.
 */
export function backScye(p: WaistcoatPoints): Path {
  const hollow = backScyeAtW(p);
  // Down the 9–10 line: the direction the edge travels where it is at its hollowest.
  const atTheHollow = { x: 0, y: -1 };

  const above = shapeBetween(p['11'], hollow, [
    // Dead straight where it leaves the shoulder point — the tailor, of the armhole with
    // the shoulder seam joined: *"you should get a very long, smooth curve"*.
    { kind: 'flat', end: 'start' },
    { kind: 'tangent', end: 'end', dir: atTheHollow },
  ]);
  const below = shapeBetween(hollow, p['24'], [
    { kind: 'tangent', end: 'start', dir: atTheHollow },
    // Level at 24: it is the bottom of the armhole, and a curve at its own lowest point
    // runs parallel to the axis it is the lowest point of.
    { kind: 'tangent', end: 'end', dir: { x: 1, y: 0 } },
  ]);
  if (!above.report.converged || !below.report.converged) {
    throw new Error('backScye: the run through the hollow at W cannot meet its tangents');
  }
  return { start: { ...p['11'] }, segments: [...above.segments, ...below.segments] };
}

/**
 * Which way the back scye sets off from 11 — **read off the run rather than chosen**.
 *
 * Nothing sets this directly any more. `backScye` is fixed by three statements, none of
 * them about the direction at 11:
 *
 * - it is **dead straight where it leaves 11** — the tailor's *"very long, smooth curve"*
 *   through the shoulder point once the pieces are joined there;
 * - it is at its **hollowest in line with W**, `BACK_SCYE_HOLLOW` back of the 9–10 line
 *   (⅝in, departing from the book's *"hollowing about ¾″ at W"* — the constant sets out
 *   the case), read as an extremum. A curve at its own extremum runs parallel to the
 *   axis it is the extremum of, so its direction there is straight down;
 * - it arrives **level at 24**, the bottom of the armhole, for the same reason.
 *
 * The direction at 11 is what those produce, and the forepart's at 18 then follows from
 * the shoulder join. It comes out about 13° back of vertical at the book's own measures.
 *
 * **"Hollowest in line with W" is the tailor's and it is not a nicety.** A run straight
 * from 11 to the hollow and curved from there leaves 11 heading 13° back of vertical and
 * *keeps going back* — so the edge reaches its hollowest below W, not at it, and the ¾in
 * the book states is not the deepest part of the scoop it describes. Pinning the direction
 * at W to vertical is what makes the stated figure mean what it says.
 */
function scyeLeaving11(p: WaistcoatPoints): Point {
  const run = backScye(p);
  return startTangent(run.start, run.segments);
}

function scyeLeaving18(p: WaistcoatPoints): Point {
  const backShoulderFrom11 = reverseRun({ start: { ...p['6'] }, segments: backShoulder(p).segments });
  // 16, not C: the seam sewn to the back ends at 16 and the ¾in on to C is the top of the
  // opening. Collinear, so this changes no number — it is here so the two files say the
  // same thing about what the shoulder seam is.
  const foreShoulderFrom18: Path = { start: { ...p['18'] }, segments: [{ kind: 'line', to: { ...p['16'] } }] };

  // The same two sides `waistcoatJoins.ts` builds for the shoulder seam, with the same
  // body landmarks — 1 the centre back, 15 the centre front — so `sewnFlat` decides
  // rotation-against-reflection from the pieces themselves. Doing the angle arithmetic by
  // hand here is what `waistline.ts` exists to forbid: it assumes the transform is a pure
  // rotation, true for this draft whose pieces are drafted already open, and exactly the
  // fitted assumption of `docs/mistakes.md` §19 for the first garment whose shoulder
  // pieces are stacked.
  const onto: JoinSide = { ...joinSide(backShoulderFrom11), body: p['1'] };
  const moving: JoinSide = { ...joinSide(foreShoulderFrom18), body: p['15'] };
  const unsewn = invert(sewnFlat(onto, moving));
  if (unsewn === null) {
    throw new Error('scyeLeaving18: the sewn transform is singular, which is impossible for an isometry');
  }

  // The armhole ARRIVES at 11 travelling back up the way the back scye leaves it;
  // carried through the inverse of the sewn transform, that is the direction it
  // LEAVES 18 in the forepart's own space — `waistline.ts`'s one idea, with no give.
  const leaving11 = scyeLeaving11(p);
  return applyToVector(unsewn, { x: -leaving11.x, y: -leaving11.y });
}

/**
 * The front half of the scye: **two clothoids blended at 20**.
 *
 * The first stretch, 18 → 20, carries both of its stated things: it leaves 18 in the
 * direction the shoulder join requires, and it is hollowed the stated **½in off the
 * 18–20 guide** — *"Connect 18 and 20, using this as a guide line for shaping the front
 * scye; this has ½″ hollow at 21."* 21 is on the *guide*, not on the edge — the same
 * relation W has to the back scye. The hollow's direction is named by a landmark rather
 * than a sign (`docs/mistakes.md` §11): 15 is the centre front, it names the side the
 * forepart lies on, and the scye hollows toward it. The `depth` lands at 0.58 of the run
 * where 21 sits at 0.52 of the guide — coincident to within the drawing.
 *
 * The **tangent at 20 is read off that stretch, not chosen** — the same pattern as
 * `scyeLeaving11`. It comes out about −97½° at the book's measures. The second stretch
 * is then one clothoid from 20 arriving **level at 24**, travelling toward the BACK,
 * head-on to the back scye's arrival: the two side seams leave 24 along one line, so an
 * armhole smooth through 24 on the paper is smooth through it on the garment as well.
 *
 * ---------------------------------------------------------------------------
 * THE ONE THING IT GIVES UP
 * ---------------------------------------------------------------------------
 * The book says the run *"passes through 20 and 13"*. A spline through 18, the ½in
 * hollow, 20, 13 and 24 honours every point — five things on a run is not a clothoid —
 * and pays for it in curvature: less even than the ruler's, with a dip mid-front where
 * the ruler's rises steadily (`docs/sources/shapers/armhole/README.md` has the account).
 *
 * The blend keeps 20 (it is the knot), keeps the stated ½in hollow (to 0.013in, as an
 * output), and **passes 13 about ⅛in inside** rather than through it. That departure is
 * taken on the tailor's word: shown both runs over the engraving and the shaper, they
 * chose this shape — freehand at a tangent of −96.9°, within a degree
 * of what the ½in hollow produces on its own, so the hollow is kept as the thing that
 * *determines* the blend and no chosen angle needs recording.
 *
 * The first stretch allows an inflection because a strict clothoid stalls flat at 18,
 * a degree short of the join's tangent; allowed, it starts at a **200in radius** — dead
 * straight to any pencil, which is the tailor's own requirement for the 1½in around the
 * shoulder point, and the generic scye tests hold it to that.
 */
export function frontScye(p: WaistcoatPoints): Path {
  const above = shapeBetween(p['18'], p['20'], [
    { kind: 'tangent', end: 'start', dir: scyeLeaving18(p) },
    { kind: 'depth', by: FRONT_SCYE_HOLLOW, toward: p['15'] },
  ], { allowInflection: true });
  const below = shapeBetween(p['20'], p['24'], [
    { kind: 'tangent', end: 'start', dir: endTangent(p['18'], above.segments) },
    { kind: 'tangent', end: 'end', dir: { x: -1, y: 0 } },
  ]);
  if (!above.report.converged || !below.report.converged) {
    throw new Error('frontScye: the run through the hollow at 21 cannot meet its tangents');
  }
  return { start: { ...p['18'] }, segments: [...above.segments, ...below.segments] };
}

// -- the front edge ------------------------------------------------------------

/**
 * How far the front edge stands beyond the centre line: **¾in**, stated.
 *
 * *"shape the opening from C to 30 and continue for the front edge ¾″ beyond the
 * centre line, running into the bottom point 32 as already described."*
 */
const FRONT_EDGE_BEYOND_CENTRE = 0.75;

/**
 * The forepart's front edge, C → 30 → out → 32.
 *
 * Two readings are folded in here and both come from the same sentence pair. The edge
 * stands ¾in beyond the centre line over its lower part; and the run back in to 32
 * starts *"opposite 22"* — the book says so while explaining what it is for:
 *
 * > the run from opposite 22 is designed for a waistcoat which will be worn with the
 * > bottom button unfastened. If this were not desired, the front edge would be level
 * > with the centre line (15–22–31) to a point about 2″ below 22.
 *
 * So the corner is cut away from 22's height downward, which is what makes 32 sit ¾in
 * back from 31 on the centre line. The counterfactual in the second sentence is the
 * useful part: it says what the edge would do *instead*, and therefore where the
 * departure begins.
 *
 * The measuring pass **refused** both halves of this edge — the button-stand dash line
 * runs a few tenths outside it the whole way and the tracer could not tell them apart
 * — so the shape here is the construction rather than the engraving, and the two
 * stretches are drawn as the book describes them rather than as measured.
 *
 * **This is the one run still built with wholly free tangents**, and it inflects
 * twice. A fitted curve is exempt from none of the checks a drawn one gets
 * (`docs/mistakes.md` §6's own waistcoat entry) — recorded in `ROADMAP.md` with the
 * candidate constraint (the extremum rule pins the tangent vertical at `out`), not
 * changed on a guess.
 */
export function frontEdge(p: WaistcoatPoints): Path {
  const out = at(p['22'].x + FRONT_EDGE_BEYOND_CENTRE, p['22'].y);
  const knots = [p['C'], p['30'], out, p['32']];
  return { start: { ...knots[0]! }, segments: fitThrough(knots) };
}

/**
 * The centre-front guide line, 29 → 15 → 22 → 31. Not an edge of any piece — the book
 * calls it *"an important guide when cutting waistcoats which button high at the
 * neck"* — but it is drawn, and 30 is placed against it.
 *
 * **Two things, not one**, and the book names them separately: *"draw a curved line from
 * 29 to 15"*, and then *"the centre line (15–22–31)"*, which is squared down from 15 and
 * is what 22 and 31 are placed on. So the curve stops at 15 and a straight line carries
 * on down.
 *
 * One spline through all four knots is wrong twice over: it bows the 29→15 stretch only
 * 0.063in where the plate draws 0.42in, leaving `CENTRE_FRONT_BOW` computed and never
 * applied (`docs/mistakes.md` §7); and it pushes the 15–22–31 stretch 0.074in off the
 * vertical it is squared down as — a guide line that disagrees with the point squared
 * down onto it.
 *
 * The curvature is run out at 15 so the curve meets the straight line without a
 * curvature step. It still meets it at an angle, which is what the engraving draws.
 */
export function centreFrontLine(p: WaistcoatPoints): Path {
  const curve = shapeBetween(p['29'], p['15'], [
    // Toward the front: named by a landmark rather than a sign (`docs/mistakes.md` §11),
    // and 13 is the front of scye, which lies behind the centre front line.
    { kind: 'depth', by: CENTRE_FRONT_BOW, toward: awayFrom(p['29'], p['15'], p['13']) },
    { kind: 'flat', end: 'end' },
  ]);
  if (!curve.report.converged) {
    throw new Error('centreFrontLine: the curve from 29 to 15 cannot meet its bow');
  }
  return {
    start: { ...p['29'] },
    segments: [...curve.segments, { kind: 'line', to: { ...p['31'] } }],
  };
}

export { BACK_DART_ABOVE_WAIST, BACK_DART_AT_HEM, CENTRE_FRONT_BOW };
