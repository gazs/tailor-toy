/**
 * Diagram 69's construction lines and lettered points, as scene annotations.
 *
 * Comparing this against the engraving on p. 264 is how a misread instruction
 * gets caught. The layout is the plate's own: A at the bottom of the
 * construction line, the fork left, the side seam right — the one draft in this
 * book built from the hem upward.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { WestEndTrouserPointId, WestEndTrouserPoints } from './westEndTrousers';

/** Which points get a labelled dot: every one the book names. */
const WEST_END_LABELLED: readonly WestEndTrouserPointId[] = [
  'A', 'B', 'C', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11',
  '12', '13', '14', '15',
];

/** Construction lines, as pairs of points to run between. */
const WEST_END_GUIDES: readonly (readonly [WestEndTrouserPointId, WestEndTrouserPointId])[] = [
  ['A', 'B'], // the main construction line
  ['13', '3'], // the fork line — 4–5–6 squared from the dotted line, continued to 13, and 1–3 squared out
  ['K13', 'K11'], // the knee line, squared from 2
  ['B13', '11'], // the bottom line
  ['C', '5'], // "draw a line to connect 5 and C" — the topside crease
  ['A', 'P1'], // the dotted line struck from A through 4, up to where the front pleat stands on it
];

/**
 * The draft's annotations, plus the turn-up's creases when the caller has them
 * (the pieces build passes them; `skeleton` builds no outlines and draws none).
 * The two pleats are marked in the project's pleat notation — mouth, fold line
 * and chevrons — at the depths the CPG pleated draft marks its own with, the
 * marking depth being notation rather than a book figure.
 */
export function draftWestEndTrouserAnnotations(
  points: WestEndTrouserPoints,
  creases: readonly (readonly [{ x: number; y: number }, { x: number; y: number }])[] = [],
): Annotation[] {
  return buildAnnotations(points, {
    labelled: WEST_END_LABELLED,
    guides: WEST_END_GUIDES,
    folds: [
      { kind: 'pleat', from: 'P1', to: 'P2', depth: 6 },
      { kind: 'pleat', from: 'R1', to: 'R2', depth: 5 },
      ...creases.map(([from, to]) => ({ kind: 'between' as const, from, to })),
    ],
  });
}
