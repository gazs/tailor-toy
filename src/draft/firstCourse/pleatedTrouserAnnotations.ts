/**
 * The First Course pleated draft's construction lines, numbered points and pleat
 * markings, as scene annotations.
 *
 * Comparing this against the plate on p. 15 is how a misread instruction gets
 * caught. The layout is the plain top's — the main construction line stands at the
 * **side seam** — with two things worth seeing at a glance: the leg centre carries on
 * up to B for the front pleat, and 16, 17 and 24 stand to the *right* of the main
 * line, pushed there by the pleat allowance.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import { PLEAT_DEPTH, type FcPleatedPointId, type FcPleatedPoints } from './pleatedTrousers';

/** Which points get a labelled dot. Every one the book names, on all three pieces. */
const FC_PLEATED_LABELLED: readonly FcPleatedPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', 'X', '9',
  '10', '11', '12', '13', '14', '15', 'A', 'B', 'C', 'D', 'E', '16', '17',
  '18', '19', '20', '21', '22', '23', '24', '25', 'H',
  'wb1', 'wb2', 'wb3', 'wb4', 'wb5', 'wb6', 'wb7', 'wb8',
];

/**
 * Construction lines, each drawn to its full working length: the underside is
 * drafted around the cut-out topside, and the book extends two of them to reach it
 * — *"Extend a line from 16 to 24 and from 17 to 25."*
 */
const FC_PLEATED_GUIDES: readonly (readonly [FcPleatedPointId, FcPleatedPointId])[] = [
  // Horizontals, top to bottom.
  ['6', '24'], // the top line, squared out from 2 — and on this draft it IS the waist
  ['7', '25'], // the seat line, squared across from 7 through X and 17 and on to 25
  ['21', '1'], // the fork line, squared out from 1
  ['22', '13'], // the knee line, squared out both sides of 10
  ['23', '15'], // the bottom line, squared out from 0
  // Verticals.
  ['0', '2'], // the main construction line, 0-1-2 — the side-seam side
  ['4', '6'], // the fly vertical: 4, 7, 8, 6 — and 18 an inch above 8
  ['11', 'B'], // the leg centre, 11-10-3, carried on up to B for the front pleat
  // The seat angle line, A through 18 and on up past 19. Drawn to its full length
  // because it is what sets how far the underside slants back over the seat.
  ['A', '19'],
];

/**
 * Guides drawn with role 'sweep': the two tapes, the dress line and the dart's line.
 *
 * **No arc on this draft**, where the plain top has one: the underside's fork is
 * stepped flat along the fork line here rather than swept about the topside's knee.
 * The two tapes are still tapes — a circle meeting a line — so they are drawn as
 * working lines.
 */
const FC_PLEATED_SWEEPS: readonly (readonly [FcPleatedPointId, FcPleatedPointId])[] = [
  ['20', '24'], // the waist tape
  ['18', '25'], // the seat tape, "draw a line from 18 to 25"
  ['5', 'A'], // the dress, taken from the right topside only
  ['H', '3'], // the dart's line, "draw a line from H to 3"
];

/**
 * The two pleats, in the project's pleat notation (`FoldSpec`'s `pleat` kind): the
 * mouth's beginning and end, the halfway fold line, and the two chevrons.
 *
 * The book gives the widths and no depth — `PLEAT_DEPTH` is read off the plate.
 * Drawn straight down, which is what a pair of creases folded one onto the other
 * requires: they have to stay parallel.
 */
const FC_PLEATED_FOLDS: readonly FoldSpec<FcPleatedPointId>[] = [
  { kind: 'pleat', from: 'B', to: 'C', depth: PLEAT_DEPTH },
  { kind: 'pleat', from: 'D', to: 'E', depth: PLEAT_DEPTH },
];

export function draftFcPleatedAnnotations(points: FcPleatedPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: FC_PLEATED_LABELLED,
    guides: FC_PLEATED_GUIDES,
    sweeps: FC_PLEATED_SWEEPS,
    folds: FC_PLEATED_FOLDS,
  });
}
