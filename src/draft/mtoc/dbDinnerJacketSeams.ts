/**
 * The D.B. dinner jacket's own shaped edges: the gorge, the lapel's top edge, the front
 * edge and the hem. Everything else — both scyes, both shoulders, both side seams, the
 * back — is the lounge's recipe over this draft's points, imported unchanged by
 * `dbDinnerJacketPieces.ts`, exactly as the S.B. dinner jacket does.
 *
 * What this front is, in four edges:
 *
 * - the **gorge**, 24 → L, hollowed toward the neck with the bend at 24 — the S.B. dinner
 *   jacket's shape, at this plate's own depth;
 * - the **lapel's top edge**, L → LP, straight and rising to the peak;
 * - the **front edge**, LP → 41 → Z: the lapel's making-up round down to the roll foot,
 *   then plumb down X's vertical to the corner. The reefer's front, on a dinner jacket's
 *   roll;
 * - the **hem**, F → 35 → Z: the lounge's sloping line to 35, then level to Z, both an
 *   inch below the bottom line — *"35 from 31 is 1″; Z from Y is the same."*
 */

import { buildRun, type SeamRun } from '../seams';
import { lapelEdgeStretches } from './loungeJacketSeams';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { DbDinnerPointId, DbDinnerPoints } from './dbDinnerJacket';

/**
 * How far the **gorge** hollows behind its own 24→L chord: **0.83in**, read off Section A
 * row by row through its frame — fullest 37% of the way down, which is the S.B. dinner
 * jacket's own profile (its drawn gorge peaks at 43%). Deeper than that draft's 0.525
 * because the chord is longer: L is an inch further forward and half an inch lower.
 */
const GORGE_HOLLOW = 0.83;

/**
 * How far the **lapel's outer edge** rounds out of the LP→41 chord: **1.28in**, read off
 * Section A at every twentieth of an inch of drop, fullest at 0.58 of the way down —
 * exactly the belly station every English lapel here shares (`lapelBellyAt`). A bigger
 * making-up round than the reefer's drawn 0.71 or the S.B. dinner jacket's drawn 1.10, on
 * a long roll.
 */
const LAPEL_EDGE_ROUND = 1.28;

export const DB_DINNER_JACKET_FIGURES: readonly SeamFigure[] = [
  {
    key: 'gorgeHollow',
    label: 'Gorge hollow',
    value: GORGE_HOLLOW,
    min: 0,
    max: 1.1,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Read off Section A through its construction frame: 0.83in square to the 24→L chord at its deepest, 37% of the way along. The page says nothing of the gorge but where L is',
  },
  {
    key: 'lapelEdgeRound',
    label: 'Lapel edge round',
    value: LAPEL_EDGE_ROUND,
    min: 0,
    max: 1.6,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Read off Section A: 1.28in off the LP→41 chord, fullest at 0.58 of the roll. p. 98 says why it is there — the finished edge should be "almost dead straight" and the round is lost in padding',
  },
];

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(DB_DINNER_JACKET_FIGURES, key, t);

/** The gorge, 24 → L: the S.B. dinner jacket's shape — bend at 24, running out into L, hollowed toward 23. */
export function gorge(p: DbDinnerPoints, t?: SeamTuning): SeamRun<DbDinnerPointId> {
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

/** The lapel's top edge, L → LP, straight and rising. */
export function lapelTop(p: DbDinnerPoints): SeamRun<DbDinnerPointId> {
  return buildRun(p, 'L', [{ kind: 'line', to: 'LP' }]);
}

/**
 * The front edge, LP → LB → 41 → Z. The lapel's edge through its belly (the shared
 * construction), arriving at the roll foot with its curvature run out; then the plumb line
 * to the corner. The turn left at 41 is on the crease, where the lapel folds — the reefer's
 * reasoning, `reeferJacketSeams.ts#reeferFrontEdge`.
 */
export function frontEdge(p: DbDinnerPoints): SeamRun<DbDinnerPointId> {
  return buildRun(p, 'LP', [...lapelEdgeStretches<DbDinnerPointId>(p, 'LP', 'LB', '41'), { kind: 'line', to: 'Z' }]);
}

/** The hem, F → 35 → Z — the lounge's sloping line, then level to the corner. A 4° corner at 35, which the plate draws. */
export function hem(p: DbDinnerPoints): SeamRun<DbDinnerPointId> {
  return buildRun(p, 'F', [{ kind: 'line', to: '35' }, { kind: 'line', to: 'Z' }]);
}
