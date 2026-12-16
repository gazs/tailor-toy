/**
 * The two-button jacket's own shaped edges — the front's cut-away, its lapel and
 * gorge, and the whole of the collar.
 *
 * Everything else is the block's and is imported unchanged by
 * `twoButtonJacketPieces.ts`: the back's six edges, the side panel's four, and on
 * the front the shoulder, the armhole, both stretches of the side seam and the
 * pocket. pp. 101–102 draw the finished block underneath every one of their four
 * figures and change nothing behind the front pitch line, and that import list is
 * the same statement.
 *
 * ---------------------------------------------------------------------------
 * THREE SHAPES, AND THE BOOK STATES NONE OF THEM
 * ---------------------------------------------------------------------------
 * *"Draw the cut-away front as shown in the illustration"*, *"draw the seamline
 * as shown in the illustration"*, *"Finish the collar shape as shown in the
 * illustration"*. So the three curves below are the drawing's — and the drawing
 * is **vector**: `scripts/muller-vector.py` lifts it out of the PDF as a polyline
 * whose knots are on the curve, in a frame proven at a dead-true 1:6.
 *
 * One of them — the collar's outer edge — is **constructed** from what that
 * measured, as a clothoid with a declared depth, and is the draft's only slider.
 * The collar line needs no figure at all: the book pins both its ends. The front
 * edge is **traced**, because it is the one the shaper cannot draw; `frontEdge` has
 * the argument.
 *
 * The straight edges are straight because the construction makes them so: the
 * gorge is the mirror of a line drawn between two points, the collar's centre
 * back is squared off the collar line, and the collar edge is the 3.7 the book
 * measures between two points it has already placed.
 *
 * ---------------------------------------------------------------------------
 * THE FRONT EDGE AND THE LAPEL'S EDGE ARE ONE RUN
 * ---------------------------------------------------------------------------
 * Both are the same cut edge of the same piece — below the break it hangs and
 * above it folds back — so they are one run from the hem to the lapel point, and
 * the drawing treats them as one too: it arrives at the lapel break's foot 1.2°
 * off plumb and leaves it 3.2°, which is a corner too small to be one.
 *
 * The **notch is not a corner in the front either**. The mirrored gorge runs dead
 * straight from the lapel point past `lapelNotchOut` to the neckline; the notch is
 * where the collar's own corner meets it, and the V appears when the two pieces
 * are put together. Fig. 4's front outline is a single straight run over that
 * whole stretch, and the collar is drawn lying across it.
 */

import { endTangent, flatten } from '../../geom/path';
import type { Path } from '../../geom/types';
import { shapeBetween } from '../../geom/shaper';
import frontEdgeTrace from '../../../docs/sources/muller/two-button-jacket/front-edge.json';
import { onDraft, plateTrace, spline } from '../plateTrace';
import { normalTo } from '../bookGeometry';
import { buildRun, type SeamRun } from '../seams';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { frontNeck as blockFrontNeck } from './jacketSeams';
import type { MullerJacketPoints } from './basicJacket';
import type { MullerTwoButtonPointId, MullerTwoButtonPoints } from './twoButtonJacket';

type Id = MullerTwoButtonPointId;

// ---------------------------------------------------------------------------
// THE SHAPE FIGURES THIS DRAFT DECIDED
// ---------------------------------------------------------------------------

/**
 * How far the **collar's outer edge** hollows inside its chord, between the outer
 * corner at the centre back and the mirrored collar tip: **0.46 cm**.
 *
 * READ off fig. 4: 0.34, 0.56, 0.46 and 0.13 cm at four knots, fullest about
 * two-fifths of the way along. The figure is a depth, and it is carried at the third
 * knot's 0.46 rather than the fullest knot's 0.56, where the three-button front takes
 * its own fullest knot (0.59) — which is meant is on the tailor's list. It hollows *toward the collar*, which is what
 * keeps the fall lying down — *"The collar roll amount … determines the roundness
 * of the collar and therefore the length of the outer collar edge."*
 */
const COLLAR_OUTER_ROUND = 0.46;

export const MULLER_TWO_BUTTON_FIGURES: readonly SeamFigure[] = [
  {
    key: 'collarOuterRound',
    label: 'Collar outer edge round',
    value: COLLAR_OUTER_ROUND,
    min: 0,
    max: 1.2,
    step: 0.02,
    unit: 'cm',
    basis: 'read',
    why: 'Measured off fig. 4 against the outer-corner-to-collar-tip chord: 0.56 cm at its fullest knot and 0.46 at the next, and carried at 0.46, where the three-button front carries its own fullest knot, 0.59. Hollows toward the collar',
  },
];

/** The one figure above, or the tuning standing in for it. `figures.ts#figureIn` throws on a typo. */
const figure = (key: string, t: SeamTuning | undefined): number => figureIn(MULLER_TWO_BUTTON_FIGURES, key, t);

// ---------------------------------------------------------------------------
// THE FRONT
// ---------------------------------------------------------------------------

/**
 * The front's **hem**, shortened: the block's own hemline from the side-seam
 * corner as far as `hemFront`, where the cut-away takes over. Everything from
 * there to the centre front is cut off.
 */
export function frontHem(p: MullerTwoButtonPoints): SeamRun<Id> {
  return buildRun(p, 'frontSideHem', [{ kind: 'line', to: 'hemFront' }]);
}

/**
 * The **front edge**, hem corner → lapel break → lapel point — **traced off the
 * book's own vector**, not constructed.
 *
 * *"Draw the cut-away front as shown in the illustration"* is the whole of the
 * instruction, which is the case `plateTrace.ts` exists for, and here the
 * illustration is not a scan: fig. 4's outline is a stroked path in the PDF and
 * `pdftocairo` emits it as a polyline, so every knot in
 * `docs/sources/muller/two-button-jacket/front-edge.json` is a point **on** the
 * drawn curve in a frame proven at a dead-true 1:6.
 *
 * It was tried as a construction first and the shaper says why it cannot be one.
 * The round leaves the hem level and is nearly plumb again 13 cm later, and it
 * spends almost all of that turn in the first five centimetres — a clothoid ramps
 * its curvature linearly and cannot. Split at the hip line, the best single
 * clothoid that will build without an inflection stands 3.0 cm off its chord where
 * the drawing stands 2.5, and it misses the drawn line by 0.84 cm; asking for the
 * drawing's own 2.5 only converges once the curve is allowed to reverse, which is
 * a shape the drawing does not have (its bearing climbs 0°, 15°, 30°, 44°, 53°,
 * 64°, 71°, 76°, 79° and never turns back).
 *
 * **Three anchors, all drafted points**: `hemFront`, where the round leaves the
 * hem; `lapelBreakFoot`, where the front edge becomes the lapel's; and
 * `lapelPointOut`, the lapel's own tip. The stretches between them are scaled
 * independently in x and y, so the run follows the anchors at any size — see
 * `plateTrace.ts` for what that buys and what it costs.
 */
export function frontEdge(p: MullerTwoButtonPoints): Path {
  const k = onDraft(FRONT_EDGE, (id) => p[id]);
  const dir = (a: number, b: number) => ({ x: k[b]!.x - k[a]!.x, y: k[b]!.y - k[a]!.y });
  const [mid, end] = ROUND_KNOTS;
  const onward = dir(end - 1, end + 1);
  return {
    start: k[0]!,
    segments: [
      ...spline([k[0]!, k[mid]!, k[end]!], { start: dir(0, 1), end: onward }),
      ...spline(k.slice(end).filter((_, i) => i + end !== BREAK_NEIGHBOUR), { start: onward }),
    ],
  };
}

/**
 * One knot is left out above the round: the seventeenth, 1 cm below `lapelBreakFoot` on
 * a stretch whose other knots are 3-5 cm apart. The run is all but straight there — its
 * bearing wanders 93°, 92°, 91°, 93° — and a Catmull-Rom through a knot that close to
 * the anchor turns that wander into a bulge of 0.66in radius, out and back, visible on
 * the outline at the closing button. Left out, the knot is passed within 0.03 cm, and the
 * tightest radius on the climb is 18in.
 */
const BREAK_NEIGHBOUR = 16;

/**
 * **The round at the hem is two cubics through three of its knots, not a spline through
 * all nine.** The drawn polyline runs level for 1.2 cm past `hemFront` and then turns 70°
 * in the next 6 cm, with knots 0.3-2.3 cm apart and unevenly so, and a Catmull-Rom through
 * every one reads each as a bend of its own: the comb steps by 1.8/in at the hem corner
 * and its radius there is 0.6in, where the drawing's turn is a steady 1in radius. Through
 * the hem corner, the fifth knot and the ninth — leaving level along the drawing's own
 * first chord and arriving on the polyline's direction at the ninth, which the rest of the
 * run then leaves on — it passes within 0.11 cm of all nine, about the drawn line's own
 * width, and keeps the drawing's radius. Indices into `front-edge.json`; retracing the run
 * means re-reading them. The three-button front does the same on its own trace.
 */
const ROUND_KNOTS = [4, 8] as const;

const FRONT_EDGE = plateTrace<Id>(frontEdgeTrace, ['hemFront', 'lapelBreakFoot', 'lapelPointOut']);

/**
 * The **gorge**, lapel point → notch → neckline. **Straight**, and one line
 * rather than two: step 3 draws it between two points and mirrors it, and step 3
 * then *"extend[s] the mirrored gorge seam to the neckline"* — an extension of the
 * same line, so `gorgeNeck` is on it by construction.
 *
 * It is walked in two stretches only so the **notch** is a named vertex on it. Out
 * from the notch to the lapel point the edge is the notch's own free arm; in from
 * the notch to the neckline it is the seam the collar is sewn to.
 */
export function gorge(p: MullerTwoButtonPoints): SeamRun<Id> {
  return buildRun(p, 'lapelPointOut', [
    { kind: 'line', to: 'lapelNotchOut' },
    { kind: 'line', to: 'gorgeNeck' },
  ]);
}

/**
 * What is left of the block's **front neckline** — from where the gorge meets it
 * home to the neck point.
 *
 * Not redrawn: it is the block's own run, taken from the crossing onward, so it
 * leaves `gorgeNeck` and arrives at the shoulder seam on the block's own two
 * tangents. Everything in front of the crossing — `cfNeck` and the whole centre
 * front below it — is cut away by the lapel.
 */
export function frontNeckStub(p: MullerTwoButtonPoints, t?: SeamTuning): Path {
  const whole = blockFrontNeck(p as unknown as MullerJacketPoints, t);
  const pts = flatten(whole);
  // The block's own direction where the gorge cuts it: the flattened step that
  // straddles the crossing, which `gorgeNeck` was solved on.
  let dir = endTangent(whole.start, whole.segments);
  let best = Infinity;
  for (let i = 1; i < pts.length; i += 1) {
    const d = Math.hypot(pts[i]!.x - p.gorgeNeck.x, pts[i]!.y - p.gorgeNeck.y);
    if (d < best) {
      best = d;
      dir = { x: pts[i]!.x - pts[i - 1]!.x, y: pts[i]!.y - pts[i - 1]!.y };
    }
  }
  const run = shapeBetween(p.gorgeNeck, p.frontNeck, [
    { kind: 'tangent', end: 'start', dir },
    { kind: 'tangent', end: 'end', dir: endTangent(whole.start, whole.segments) },
  ]);
  return { start: { ...p.gorgeNeck }, segments: run.segments };
}

// ---------------------------------------------------------------------------
// THE COLLAR
// ---------------------------------------------------------------------------

/**
 * The **collar line**, the stand point → the neckline. The collar's neck seam,
 * and the run p. 102 closes the chapter by checking: *"Verify the seam length of
 * the collar. The collar line should be about 1 cm shorter than the neckline
 * since the collar will be stretched during the seam shaping process."*
 * `mullerTwoButtonCollarCheck` is that sentence.
 *
 * **Nothing is declared here**, which is worth saying because every other curve on
 * these two pages is. Two constraints and both are the book's:
 *
 * - it leaves the stand point **square to the collar's centre back**, which is that
 *   page's own sentence read backwards — *"Draw the centre back of the collar
 *   perpendicular to the collar line"*;
 * - it arrives at the neckline **flat**, the ruler lifting where the gorge takes
 *   over.
 *
 * What falls out is a run standing 0.20 cm off its own chord where fig. 4 draws
 * 0.32, and within 0.14 cm of the drawn line over its whole length. A depth figure
 * was tried in place of the `flat` and the two constraints fight: with the tangent
 * fixed, the clothoid family cannot reach any stated depth at all.
 */
export function collarLine(p: MullerTwoButtonPoints): Path {
  const run = shapeBetween(p.collarStand, p.gorgeNeck, [
    {
      kind: 'tangent',
      end: 'start',
      dir: normalTo(p.collarStand, p.collarOuter, p.collarStand, p.gorgeNeck),
    },
    { kind: 'flat', end: 'end' },
  ]);
  return { start: { ...p.collarStand }, segments: run.segments };
}

/**
 * The collar's **centre back**, stand point → fold → outer corner. Straight, and
 * walked in two stretches so the fold between the 2.5 cm stand and the 3.8 cm
 * back is a named vertex on it. Its direction is `COLLAR_CB_OFF_SQUARE`.
 */
export function collarCentreBack(p: MullerTwoButtonPoints): SeamRun<Id> {
  return buildRun(p, 'collarStand', [
    { kind: 'line', to: 'collarFold' },
    { kind: 'line', to: 'collarOuter' },
  ]);
}

/**
 * The collar's **outer edge**, the outer corner at the centre back → the mirrored
 * collar tip. *"Finish the collar shape as shown in the illustration."*
 *
 * It hollows `collarOuterRound` toward the collar and is `flat` where it meets the
 * centre back, so the corner there is the right angle the drawing marks with a dot
 * and not a place the run is still turning.
 */
export function collarOuterEdge(p: MullerTwoButtonPoints, t?: SeamTuning): Path {
  const run = shapeBetween(p.collarOuter, p.collarTipOut, [
    { kind: 'flat', end: 'start' },
    { kind: 'depth', by: figure('collarOuterRound', t), toward: p.collarStand },
  ]);
  return { start: { ...p.collarOuter }, segments: run.segments };
}

/** The **collar edge**, the collar tip → the notch — the 3.7 cm step 3 measures, mirrored. Straight. */
export function collarEdge(p: MullerTwoButtonPoints): SeamRun<Id> {
  return buildRun(p, 'collarTipOut', [{ kind: 'line', to: 'lapelNotchOut' }]);
}

/** The collar's share of the **gorge**, the notch → the neckline. The same straight line the front's gorge is. */
export function collarGorge(p: MullerTwoButtonPoints): SeamRun<Id> {
  return buildRun(p, 'lapelNotchOut', [{ kind: 'line', to: 'gorgeNeck' }]);
}

