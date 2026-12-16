/**
 * Diagram 24 Section B's construction lines and points, as scene annotations.
 *
 * Two things to know before laying this over the plate on p. 123:
 *
 * - **The sleeve is drafted lying down.** The head is at the left and the cuff at the
 *   right, so the "top line" through 0, 1 and 2 runs along the sleeve and the line squared
 *   from it runs *across* the sleeve.
 * - **The two halves are drawn one over the other**, as every garment in this book is: the
 *   under-half's head and forearm sit inside the top-half's outline rather than beside it.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { SleevePointId, SleevePoints } from './sleeve';

/** Every point the book numbers on Section B. 11 is not drafted — see `sleeve.ts`. */
const SLEEVE_LABELLED: readonly SleevePointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '12', '13', '14', '15', '16', '17', '18', '19', '20', '21',
  'S16', 'S19',
];


/**
 * The lines the book actually squares and strikes, and no others.
 *
 * `0→2` is the top line; `1→3` the line squared from it that the head's depth is measured
 * on; `2→8` the line the under-half's own head is measured down; `2→9` the line the
 * sleeve's length is squared *from*, which is what makes the sleeve hang forward; `2→10`
 * the forearm's chord, which 13 and 14 are measured on; and `3→2` the line 19 lands on.
 */
const SLEEVE_GUIDES: readonly (readonly [SleevePointId, SleevePointId])[] = [
  ['0', '2'],
  ['1', '3'],
  ['2', '8'],
  ['8', '9'],
  ['4', '6'],
  ['2', '10'],
  ['13', '14'],
  ['14', '15'],
];

/**
 * `2→9` and `3→2` are drawn as working lines rather than construction: the first is a
 * direction to square from and the second is a line a measure is applied along, and neither
 * is an edge of anything.
 */
const SLEEVE_SWEEPS: readonly (readonly [SleevePointId, SleevePointId])[] = [
  ['2', '9'],
  ['3', '2'],
  ['3', '10'],
  ['3', '12'],
];

/**
 * The forearm's balance marks, each snipped into its own half across the sleeve: both halves lie
 * on the hindarm side of their forearm, which is down in the drafting frame.
 */
function forearmNotches(p: SleevePoints): (readonly [SleevePointId, { x: number; y: number }])[] {
  return (['BM1', 'BM1u', 'BM2', 'BM2u'] as const).map((id) => [id, { x: p[id].x, y: p[id].y - 1 }] as const);
}

export function draftSleeveAnnotations(p: SleevePoints): Annotation[] {
  return buildAnnotations(p, {
    labelled: SLEEVE_LABELLED,
    guides: SLEEVE_GUIDES,
    sweeps: SLEEVE_SWEEPS,
    notches: forearmNotches(p),
    notchLength: 0.25,
  });
}
