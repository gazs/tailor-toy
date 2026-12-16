/**
 * MTOC Diagram 3's construction lines and numbered points, as scene annotations.
 *
 * Comparing this against the engraving on p. 54 is how a misread instruction gets
 * caught. The layout is the plain-top's — the main construction line stands at the
 * **side seam** — with two additions worth seeing at a glance: the leg centre
 * carries on up to C for the front pleat, and 17, 18, 22 and 24 stand to the
 * *right* of the main line, pushed there by the pleat allowance.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { PleatedTopTrouserPointId, PleatedTopTrouserPoints } from './pleatedTopTrousers';

/** Which points get a labelled dot. Every one the book names, on all three pieces. */
const PLEATED_TOP_LABELLED: readonly PleatedTopTrouserPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', 'A', '8', '9', '10', '11', '12', '13',
  '14', '15', '16', '17', '18', 'W', 'C', 'D', 'E', 'F',
  'L', '19', '20', '21', '22', '23', '24', '25', '26', 'H',
  'wb0', 'wb1', 'wb2', 'wb3', 'wb4', 'wb5',
];

/**
 * Construction lines, given as pairs of points to run between — each drawn to its
 * full working length, because the underside is swept around the cut-out topside
 * and several are extended to reach it.
 */
const PLEATED_TOP_GUIDES: readonly (readonly [PleatedTopTrouserPointId, PleatedTopTrouserPointId])[] = [
  // Horizontals, top to bottom.
  ['6', '22'], // the top line — "the line 6–2", extended past 2 to 17 and 22
  ['7', '24'], // the seat line, squared out from 7 and extended past A and 18 to 24
  ['21', '1'], // the fork line, squared out from 1
  ['25', '15'], // the knee line, squared out both sides of 10
  ['26', '13'], // the bottom line, squared out from 0
  // Verticals.
  ['0', '2'], // the main construction line, 0-1-2 — the side-seam side
  ['4', '6'], // the fly vertical: 4, 7, 8, 6
  ['11', 'C'], // the leg centre, 11-10-3, continued up to C for the front pleat
  ['D', 'F'], // the front pleat's fold, D at the waist dying out at F on the fork line
  // The seat angle line, W through L and on up past 19. Drawn to its full length
  // because it is what sets how far the underside slants back over the seat.
  ['W', '19'],
];

/**
 * Guides drawn with role 'sweep': the two arc constructions, the two tapes, the
 * dress line, the belt-variant top and the dart's line toward 3.
 */
const PLEATED_TOP_SWEEP_GUIDES: readonly (readonly [PleatedTopTrouserPointId, PleatedTopTrouserPointId])[] = [
  ['14', '5'], // the radius the underside's fork is swept on...
  ['14', '21'], // ...and where it lands
  ['15', '18'], // the radius the underside's seat is swept on...
  ['15', '24'], // ...and where it lands
  ['23', '22'], // the waist tape — and the belt-variant top, the dash line 22 to 23
  ['L', '24'], // the seat tape
  ['5', 'W'], // the dress, taken from the right topside only
  ['H', '3'], // the dart's line, "draw a line … from H to 3"
];

/**
 * The draft's annotations, plus the turn-up's creases if the caller has them —
 * same shape as `cpg/pleatedTrouserAnnotations.ts`: the creases fall out of the
 * outline build, so `skeleton` (which builds no outlines) draws none, and that is
 * the honest answer rather than a shortcut. The pleats' own folds are the guides
 * above (the leg centre up to C, and D dying out at F); the rear pleat's edges
 * carry no book rule for their depth and are not drawn until the plate work
 * settles one.
 */
export function draftPleatedTopTrouserAnnotations(
  points: PleatedTopTrouserPoints,
  creases: readonly (readonly [{ x: number; y: number }, { x: number; y: number }])[] = [],
): Annotation[] {
  return buildAnnotations(points, {
    labelled: PLEATED_TOP_LABELLED,
    guides: PLEATED_TOP_GUIDES,
    sweeps: PLEATED_TOP_SWEEP_GUIDES,
    folds: creases.map(([from, to]) => ({ kind: 'between' as const, from, to })),
  });
}
