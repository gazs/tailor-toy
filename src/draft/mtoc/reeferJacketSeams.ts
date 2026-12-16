/**
 * The reefer's two edges of its own: the **double-breasted front edge**, LP → RF → RD,
 * and its **gorge**, 24 → LN, hollowed much deeper than the lounge's.
 *
 * Every other shaped edge on both pieces is the lounge's recipe unchanged
 * (`loungeJacketSeams.ts`) — including the lapel top, still the straight line LN → LP
 * over the reefer's own two points. The gorge keeps the book's square-at-H guide and
 * the steeper H, and spends its other freedom on the tailor's hollow rather than on
 * leaving 24 flat; see `GORGE_HOLLOW`.
 *
 * The front edge is three statements of p. 98 in one run:
 *
 * - **Below the roll it is the P vertical.** *"P from 22 is 3¾″; square down to 35"* —
 *   the edge of a double-breasted front is a plumb line at the overlap, and the plate
 *   draws it dead on the vertical from the waist down (2658, 2660, 2657 px at three
 *   heights, against P's 2666 with the dot's own scatter).
 * - **Above the roll it bows out, on purpose, to be lost.** The NOTE: *"The slight
 *   round made on the outer edge of the one shown here is allowed there for making-up
 *   purposes; a certain amount is lost during padding and shaping. The finished edge
 *   of the lapel should be almost dead straight; this could not be accomplished if
 *   the round were not added."* So the round is drafted — it is cloth the maker
 *   shrinks away — and the plate draws it at 0.71in off the LP→RF chord at its
 *   fullest, greatest at the chest line, dying out at both ends.
 * - **It arrives at the hem square.** No cutaway: the run is plumb from RF through 35's
 *   level to the corner at RD, and the hem meets it there at the front hang.
 */

import { buildRun, type SeamRun } from '../seams';

import { squareAcross } from '../joins';
import { lapelEdgeStretches } from './loungeJacketSeams';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { ReeferPointId, ReeferPoints } from './reeferJacket';

/**
 * How far the lapel's edge bows out of the LP→RF chord: **0.98in**, the tailor's figure.
 *
 * He was the one most likely to argue with this number and he has: the plate reads 0.71
 * at its fullest, and a double-breasted lapel gets 0.98 — a big round, which is what a
 * bold lapel on a long roll wants: the same device as the lounge's `frontEdgeBow`, on
 * more than twice the run.
 *
 * The round does not sit at the plate's mid-chord: `lapel.ts#LAPEL_EDGE_CURVATURE`
 * carries it low, into the roll.
 */
const EDGE_ROUND = 0.98;

/**
 * How far the gorge stands off the straight 24→LN chord at its fullest, hollowing
 * **toward 40**: **1.04in**, the tailor's own value off the slider.
 *
 * The lounge's gorge is shaped with the same square at H, but with its other freedom
 * spent on leaving 24 flat, and that draws it only 0.36in off the chord. The tailor
 * wants this one much deeper: *"from where it's closest to point 40, pull the line
 * about ¾ closer."* The book's own record for this reefer's H says the gorge is
 * *"a style feature which may be varied as taste suggests"*, so it is his to move.
 *
 * His instruction measured is 1.11in: with the lounge's shaping the run passes 1.71in
 * from 40 at its nearest, and hollowed 1.11in off the chord it passes 0.96in — three
 * quarters of an inch closer, at the same place on the run. Swept in front of the
 * drawing he settled a shade shallower, at 1.04, which passes 1.02in from 40 — the
 * ¾ was "about", and this is the figure he stopped at.
 *
 * What it costs is the flat start, not the book's construction: the run still arrives
 * along the square at H, and gives up only leaving 24 flat, which is this repo's
 * reading of the freedom the book leaves and not a sentence on p. 98. The curve leaves
 * 24 turning hard (almost plumb for the first quarter inch) and eases out into the
 * guide, so it is an S by the comb — mild, and the sign change is well past the hollow.
 */
const GORGE_HOLLOW = 1.04;

/** The one shape this draft decided — everything else it draws is the lounge's. */
export const REEFER_JACKET_FIGURES: readonly SeamFigure[] = [
  {
    key: 'lapelEdgeRound',
    label: 'Lapel edge round',
    value: EDGE_ROUND,
    // The stretch builds at any depth asked of it, so the ceiling is a judgement: twice
    // the drawing's round is already more than a padded edge would lose.
    min: 0,
    max: 1.4,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'The tailor\'s figure for a double-breasted lapel; the drawn LP→RF chord reads 0.71in, fullest at the chest line. p. 98 says why it is there at all — "the finished edge of the lapel should be almost dead straight; this could not be accomplished if the round were not added"',
  },
  {
    key: 'gorgeHollow',
    label: 'Gorge hollow',
    value: GORGE_HOLLOW,
    // Below the lounge's 0.36 the hollow is shallower than the flat-at-24 shaping gives;
    // above about 1.3 the shaper cannot hold the square at H as well.
    min: 0.3,
    max: 1.3,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'The tailor\'s, not the book\'s: "from where it\'s closest to point 40, pull the line about 3/4 closer", then settled at 1.04 on the slider — 1.02in from 40, where the lounge\'s shaping passes 1.71in and its hollow is 0.36. p. 98 calls the gorge slope "a style feature which may be varied as taste suggests"',
  },
];

/** The figure above, or the tuning standing in for it. `figures.ts#figureIn` throws on a typo. */
const figure = (key: string, t: SeamTuning | undefined): number => figureIn(REEFER_JACKET_FIGURES, key, t);

/**
 * The front edge, LP → RF → RD.
 *
 * The bow's arrival at RF is **flat, not pinned plumb** — the lounge's lapel-edge
 * ruling reused: a bow that leaves its chord, returns to it *and* arrives parallel to
 * it has to inflect, and the shaper refuses the S by name. Run flat, the curvature
 * dies out at the roll foot and the edge turns the ~3° that is left onto the plumb
 * line below in one step **at RF** — which is where the lapel folds, so the turn is
 * on the crease and not in the middle of an edge. The drawn edge does the same: its
 * ink leans about 7° just above the waist and is plumb just below it.
 */
export function reeferFrontEdge(p: ReeferPoints): SeamRun<ReeferPointId> {
  return buildRun(p, 'LP', [
    // The lapel's edge, drawn through its own belly — the lounge's construction, this
    // draft's own round in the point that places it.
    ...lapelEdgeStretches<ReeferPointId>(p, 'LP', 'LB', 'RF'),
    { kind: 'line', to: 'RD' },
  ]);
}

/**
 * The gorge, 24 → LN, and the reefer's own — **much deeper than the lounge's**.
 *
 * Same book construction at the notch end: *"Connect H and 24 and place the angle of
 * square at H as a guide line for shaping the gorge"*, and the reefer's H is the
 * quarter inch further back that steepens it. What differs is the other freedom. The
 * lounge spends it on leaving 24 flat; here it is spent on `GORGE_HOLLOW`, the depth
 * the run stands off the 24→LN chord toward 40 — the tailor's figure, and his reason
 * for it is in the constant.
 *
 * Inflection is allowed because a hollow this deep cannot both bow that far and arrive
 * on the guide without one. The sign change sits well past the hollow, near the notch,
 * where the run is already easing into the guide's straight-ish approach.
 */
export function reeferGorge(p: ReeferPoints, t?: SeamTuning): SeamRun<ReeferPointId> {
  // The square at H: one arm on H->24, the other across it, pointing forward.
  const guide = squareAcross({ x: p['24'].x - p['H'].x, y: p['24'].y - p['H'].y }, { x: p['LN'].x - p['H'].x, y: p['LN'].y - p['H'].y });
  return buildRun(p, '24', [
    {
      kind: 'curve',
      to: 'LN',
      shape: [
        { kind: 'depth', by: figure('gorgeHollow', t), toward: p['40'] },
        { kind: 'tangent', end: 'end', dir: guide },
      ],
      opts: { allowInflection: true },
    },
  ]);
}
