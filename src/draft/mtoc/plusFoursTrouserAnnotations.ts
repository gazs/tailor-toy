/**
 * MTOC Diagram 8's construction lines and numbered points, as scene annotations.
 *
 * Comparing this against the engraving on p. 72 is how a misread instruction gets
 * caught — a wrong reading puts a numbered dot somewhere the diagram plainly does
 * not. Three things are worth seeing at a glance, and all three are what makes a
 * plus-four a plus-four rather than a trouser:
 *
 * - the **main construction line is the fork line**, drawn across, with 0 at the
 *   side-seam end of it, so the draft runs out to the left and only 19 stands to
 *   the right;
 * - **19 and 18 stand two inches outside it**, on one plumb line, which is the
 *   whole of the width the style carries above the band;
 * - the leg centre carries on well below the small at 8, through the fall-over's
 *   midpoint at 10 to the bottom at 9.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import { PLEAT_FOLD_DEPTH, type PlusFoursPointId, type PlusFoursPoints } from './plusFoursTrousers';

/**
 * Which points get a labelled dot: every one the book names, on all four pieces,
 * plus the six this file adds — the pleats' four mouth corners and the dart's two
 * ends, which the book draws and never numbers.
 */
const PLUS_FOURS_LABELLED: readonly PlusFoursPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19',
  'F1', 'F2', 'S1', 'S2',
  '3x', '20', '21', '22', '23', '23s', '24', '25', '26', '27', '28', 'G', 'H',
  'wb0', 'wb1', 'wb2', 'wb3', 'wb4', 'wb5',
  'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9',
];

/**
 * Construction lines, given as pairs of points to run between — the lines a cutter
 * would actually square on the cloth.
 *
 * Each is drawn to its **full working length** rather than stopping at the
 * topside, because Diagram 8 draws the underside over the cut-out topside and
 * several of the horizontals have to reach it: the small's line carries past 16
 * and 18 out to 25 and 27, and the waist line past 5 to 24.
 */
const PLUS_FOURS_GUIDES: readonly (readonly [PlusFoursPointId, PlusFoursPointId])[] = [
  // Horizontals, top to bottom.
  ['4', '24'], // the waist line, squared out from 4 and extended past 5 to 24
  ['3x', '19'], // the fork line — the main construction line, 0 at its right-hand end
  ['25', '27'], // the small, where the garter buttons: squared out both sides of 17
  ['11', '12'], // the bottom line, squared out from 9
  // Verticals.
  ['2', '4'], // the front vertical: 2, 20, 6, 4
  ['1', '9'], // the leg centre: 1, 8, 10, 9 — and F1's pleat crease stands on it
  ['0', '17'], // the main construction line squared down to the small
  ['15', '16'], // the dress squared down to the small, which locates the sweep's pivot
  // The seat angle line, 20 to 21 — what sets how far the underside slants back
  // over the seat. `docs/reading-tailoring-drafts.md`, "The seat angle line".
  ['20', '21'],
  // ...and the line squared off it at 20, which 22 and 23 are both set on.
  ['20', '23'],
];

/**
 * Guides drawn with role 'sweep': the one arc construction, the waist tape, the
 * dress line and the dart.
 */
const PLUS_FOURS_SWEEP_GUIDES: readonly (readonly [PlusFoursPointId, PlusFoursPointId])[] = [
  ['16', '3'], // the radius the underside's fork is swept on...
  ['16', '3x'], // ...and where it lands
  ['22', '24'], // the waist tape, laid from 22 to make ½ waist plus 2in with the topside's
  ['3', '15'], // the dress, taken from the right topside only
  ['G', 'H'], // the dart
];

export function draftPlusFoursAnnotations(points: PlusFoursPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: PLUS_FOURS_LABELLED,
    guides: PLUS_FOURS_GUIDES,
    sweeps: PLUS_FOURS_SWEEP_GUIDES,
    // The two pleats, in the project's own notation — the mouth's two edges, the
    // fold line halfway between them, and two chevrons. The book gives the depths
    // (1¾in and 1¼in) and draws the wedges; where they sit along the waist is
    // borrowed from Diagram 3, and `PLEAT_FOLD_DEPTH` is off the engraving.
    folds: [
      { kind: 'pleat', from: 'F1', to: 'F2', depth: PLEAT_FOLD_DEPTH },
      { kind: 'pleat', from: 'S1', to: 'S2', depth: PLEAT_FOLD_DEPTH },
    ],
  });
}
