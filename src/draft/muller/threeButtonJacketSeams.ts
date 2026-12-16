/**
 * The three-button front's own two shaped edges — the cut-away, and the collar's outer
 * edge.
 *
 * ---------------------------------------------------------------------------
 * WHAT IS SHARED, AND WHY THAT IS NOT A CROSS-PAGE INFERENCE
 * ---------------------------------------------------------------------------
 * The body's edges are the block's and are imported from `jacketSeams.ts` by
 * `threeButtonJacketPieces.ts`, exactly as pp. 101–102's front imports them: p. 103
 * changes nothing behind the front pitch line.
 *
 * Seven more recipes are imported from `twoButtonJacketSeams.ts` — `frontHem`, `gorge`,
 * `frontNeckStub`, `collarLine`, `collarCentreBack`, `collarEdge` and `collarGorge`. That
 * is not one page's reading governing another's: each of those is either pure structure
 * (a hem cut short at `hemFront`, a straight gorge walked through its notch, what is left
 * of the block's neckline) or is built from **the same sentence, printed twice**. p. 103's
 * *"Draw the collar line from this point to the neckline. Draw the centre back of the
 * collar perpendicular to the collar line"* is p. 102's, word for word, and the collar line
 * that falls out of it is pinned at both ends by it — square to the centre back where it
 * leaves the stand, flat where the gorge takes over. Nothing is declared in it.
 *
 * What is **not** shared is everything the two pages give different figures for: the front
 * edge (a different cut-away, traced off this page's own vector), the collar's outer round,
 * and every constant in `threeButtonJacket.ts`.
 *
 * ---------------------------------------------------------------------------
 * THE FRONT EDGE AND THE LAPEL'S EDGE ARE ONE RUN
 * ---------------------------------------------------------------------------
 * Both are the same cut edge of the same piece — below the break it hangs and above it
 * folds back — and fig. 1 draws them as one polyline from the hem to the lapel point,
 * with knots at the closing button's overlap and at the break's foot and no corner at
 * either. The **notch is not a corner in the front** either: the mirrored gorge runs dead
 * straight from the lapel point past `lapelNotchOut` to the neckline, and the V appears
 * when the collar is put on.
 */

import type { Path } from '../../geom/types';
import { shapeBetween } from '../../geom/shaper';
import frontEdgeTrace from '../../../docs/sources/muller/three-button-jacket/front-edge.json';
import { onDraft, plateTrace, spline } from '../plateTrace';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { MullerThreeButtonPointId, MullerThreeButtonPoints } from './threeButtonJacket';

type Id = MullerThreeButtonPointId;

// ---------------------------------------------------------------------------
// THE SHAPE FIGURE THIS DRAFT DECIDED
// ---------------------------------------------------------------------------

/**
 * How far the **collar's outer edge** hollows inside its chord, between the outer corner
 * at the centre back and the mirrored collar tip: **0.59 cm**.
 *
 * READ off fig. 1: 0.19, 0.51, 0.59, 0.48, 0.28 and 0.13 cm at its six knots, fullest
 * about two-fifths of the way along a 16.53 cm chord. It hollows *toward the collar*,
 * which is what keeps the fall lying down — *"The collar roll amount … determines the
 * roundness of the collar and therefore the length of the outer collar edge."* This
 * collar carries 1.5 cm of roll where pp. 101–102's carries 1.2, and its outer edge is
 * rounder to match.
 */
const COLLAR_OUTER_ROUND = 0.59;

export const MULLER_THREE_BUTTON_FIGURES: readonly SeamFigure[] = [
  {
    key: 'collarOuterRound',
    label: 'Collar outer edge round',
    value: COLLAR_OUTER_ROUND,
    min: 0,
    max: 1.2,
    step: 0.02,
    unit: 'cm',
    basis: 'read',
    why: 'Measured off fig. 1 against the outer-corner-to-collar-tip chord: 0.59 cm at its fullest, hollowing toward the collar',
  },
];

/** The one figure above, or the tuning standing in for it. `figures.ts#figureIn` throws on a typo. */
const figure = (key: string, t: SeamTuning | undefined): number => figureIn(MULLER_THREE_BUTTON_FIGURES, key, t);

// ---------------------------------------------------------------------------
// THE FRONT EDGE
// ---------------------------------------------------------------------------

/**
 * The **front edge**, hem corner → the closing button's overlap → the break's foot →
 * the lapel point — **traced off the book's own vector**, not constructed.
 *
 * *"Draw the cut-away front edge according to the illustration"* is the whole of the
 * instruction, which is the case `plateTrace.ts` exists for, and here the illustration is
 * not a scan: fig. 1's outline is a stroked path in the PDF and `pdftocairo` emits it as a
 * polyline, so every knot in `docs/sources/muller/three-button-jacket/front-edge.json` is a
 * point **on** the drawn curve in a frame proven at a dead-true 1:6. pp. 101–102's edge was
 * tried as a construction first and the shaper is what refused it: the round leaves the hem
 * level and is nearly plumb again 13 cm later, and it spends almost all of that turn in the
 * first five centimetres, which a clothoid's linear curvature ramp cannot do. This one has
 * the same shape below the waist and a longer, straighter climb above it.
 *
 * **Four anchors, all drafted points**: `hemFront`, where the round leaves the hem;
 * `overlapButton`, where the page states the 1.3 of overlap; `lapelBreakFoot`, where the
 * front edge becomes the lapel's; and `lapelPointOut`, the lapel's own tip. The stretches
 * between them are scaled independently in x and y, so the run follows the anchors at any
 * size — see `plateTrace.ts` for what that buys and what it costs.
 */
export function frontEdge(p: MullerThreeButtonPoints): Path {
  const k = onDraft(FRONT_EDGE, (id) => p[id]);
  const dir = (a: number, b: number) => ({ x: k[b]!.x - k[a]!.x, y: k[b]!.y - k[a]!.y });
  const [mid, end] = ROUND_KNOTS;
  const onward = dir(end - 1, end + 1);
  return {
    start: k[0]!,
    segments: [
      ...spline([k[0]!, k[mid]!, k[end]!], { start: dir(0, 1), end: onward }),
      ...spline(k.slice(end), { start: onward }),
    ],
  };
}

/**
 * **The round at the hem is two cubics through three of its knots, not a spline through
 * all seven.** The drawn polyline turns 70° in the 6 cm above `hemFront`, with its knots
 * 0.5-1.4 cm apart and unevenly so, and a Catmull-Rom through every one reads each as a
 * bend of its own: the comb steps at four of them and the radius at the hem corner is
 * half an inch, where the drawing's turn is a steady 1.2in radius. Through the hem corner,
 * the fourth knot and the sixth — leaving along the drawing's own first chord and arriving
 * on the polyline's direction at the sixth, which the rest of the run then leaves on — it
 * passes within 0.06 cm of all seven and keeps the drawing's radius. Indices into
 * `front-edge.json`; retracing the run means re-reading them.
 */
const ROUND_KNOTS = [4, 6] as const;

const FRONT_EDGE = plateTrace<Id>(frontEdgeTrace, [
  'hemFront',
  'overlapButton',
  'lapelBreakFoot',
  'lapelPointOut',
]);

// ---------------------------------------------------------------------------
// THE COLLAR
// ---------------------------------------------------------------------------

/**
 * The collar's **outer edge**, the outer corner at the centre back → the mirrored collar
 * tip. *"Finish the collar shape as shown in the illustration."*
 *
 * It hollows `collarOuterRound` toward the collar and is `flat` where it meets the centre
 * back, so the corner there is the right angle the drawing marks with a dot and not a
 * place the run is still turning.
 */
export function collarOuterEdge(p: MullerThreeButtonPoints, t?: SeamTuning): Path {
  const run = shapeBetween(p.collarOuter, p.collarTipOut, [
    { kind: 'flat', end: 'start' },
    { kind: 'depth', by: figure('collarOuterRound', t), toward: p.collarStand },
  ]);
  return { start: { ...p.collarOuter }, segments: run.segments };
}
