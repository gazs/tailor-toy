/**
 * The shawl-collar dinner jacket's own edges: the gorge, the front edge and the hem.
 * Everything else is the lounge's recipe over this draft's points.
 *
 * - the **gorge**, 24 → L: *"Curve the gorge down from 24 to L, as shown."* A ten-inch
 *   chord, hollowed toward the neck with the bend at 24 and the run straightening into L —
 *   the S.B. dinner jacket's profile (its hollow peaks at 43%, this one at 42%) at more
 *   than twice the depth. The collar (Diagram 25, Section B) is sewn along it;
 * - the **front edge**, L → LB → 41 → Z: one round from L to the roll foot, drawn by the
 *   construction every English lapel edge here shares — straight off L, fullest at 0.58 of
 *   the way down, curvature run out at 41 — then plumb to the corner. There is no lapel
 *   point: L is where the gorge stops and the round begins, and the shawl's outer edge is
 *   this round turned back on the crease. The plate draws exactly that: the shaded leaf is
 *   the lapel folded over, its outer boundary the mirror of this edge;
 * - the **hem**, F → 35 → Z, Section A's.
 */

import { buildRun, type SeamRun } from '../seams';
import { lapelEdgeStretches } from './loungeJacketSeams';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { ShawlPointId, ShawlPoints } from './shawlDinnerJacket';

/**
 * How far the gorge hollows behind its 24→L chord: **1.22in**, read off Section B row by
 * row through its frame, fullest 42% of the way along. The chord is 9.6in long — 7½
 * across and 5½ down — and the drawn run leaves 24 turning hard and arrives at L nearly
 * straight, which is what the flat end below draws.
 */
const GORGE_HOLLOW = 1.22;

/**
 * How far the front edge rounds out of the L→41 chord: **1.40in**, read off Section B at
 * every twentieth of an inch of drop, fullest at 0.58–0.64 of the way down. This is what
 * gives the shawl *"a bold appearance"*: 4.57in of lapel at the chest line on the plate
 * against the page's 4.
 */
const LAPEL_EDGE_ROUND = 1.4;

export const SHAWL_DINNER_JACKET_FIGURES: readonly SeamFigure[] = [
  {
    key: 'gorgeHollow',
    label: 'Gorge hollow',
    value: GORGE_HOLLOW,
    min: 0,
    max: 1.9,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Read off Section B through its construction frame: 1.22in square to the 24→L chord at its deepest, 42% of the way from 24. "Curve the gorge down from 24 to L, as shown" is the whole instruction',
  },
  {
    key: 'lapelEdgeRound',
    label: 'Lapel edge round',
    value: LAPEL_EDGE_ROUND,
    min: 0,
    max: 1.8,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Read off Section B: 1.40in off the L→41 chord, fullest at 0.58 of the roll. The page states the result rather than the round — 4in of lapel at the chest line, 3¼ at the waist — and the plate draws 4.57 and 1.97',
  },
];

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(SHAWL_DINNER_JACKET_FIGURES, key, t);

/** The gorge, 24 → L, hollowed toward 23 with the bend at 24. */
export function gorge(p: ShawlPoints, t?: SeamTuning): SeamRun<ShawlPointId> {
  return buildRun(p, '24', [
    {
      kind: 'curve',
      to: 'L',
      shape: [
        { kind: 'depth', by: figure('gorgeHollow', t), toward: p['23'] },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/** The front edge, L → LB → 41 → Z: the shared lapel-edge round from L, then plumb to the corner. */
export function frontEdge(p: ShawlPoints): SeamRun<ShawlPointId> {
  return buildRun(p, 'L', [...lapelEdgeStretches<ShawlPointId>(p, 'L', 'LB', '41'), { kind: 'line', to: 'Z' }]);
}

/** The hem, F → 35 → Z — Section A's. */
export function hem(p: ShawlPoints): SeamRun<ShawlPointId> {
  return buildRun(p, 'F', [{ kind: 'line', to: '35' }, { kind: 'line', to: 'Z' }]);
}
