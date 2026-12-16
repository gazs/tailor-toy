/**
 * The First Course plus-fours' construction lines, points and pleat markings, as
 * scene annotations.
 *
 * Comparing this against Diagram 1 on p. 33 is how a misread instruction gets caught,
 * and on this draft the first thing to check is the **frame**: O is on the fork line
 * at the side-seam end, so y = 0 is the fork and the leg runs *down* into negative y
 * — where both trouser drafts in this book stand their origin at the foot of the
 * side-seam vertical instead.
 *
 * The second thing to check is the **seat line**, which is defined by a right angle:
 * it leaves 15 square to 15–P, and the short arm 15–P is drawn here so that right angle
 * can be seen rather than taken on trust.
 */

import { buildAnnotations, type FoldSpec } from '../annotations';
import type { Annotation } from '../../model/types';
import { PLEAT_DEPTH, type FcPlusFoursPointId, type FcPlusFoursPoints } from './plusFoursTrousers';

/** Which points get a labelled dot. Every one the book names, on all four pieces. */
const FC_PLUS_FOURS_LABELLED: readonly FcPlusFoursPointId[] = [
  'O', '1', '2', '3', '4', '5', '6', 'A', 'B', 'C', 'D', '7',
  '8', '9', '10', '11', 'X', '13', '14', 'E', '12', 'M', 'hemT',
  '3X', '12X', '10X', '15', 'P', '16', '17', '18', '19', '20', '21', '22', '23', 'hemU',
  'wb0', 'wb1', 'wb2', 'wb3', 'wb4', 'wb5', 'wb6', 'wb7', 'wb8', 'wb9',
  'g0', 'g1', 'g2', 'g3', 'g4', 'g5',
];

/** Construction lines, each drawn to its full working length. */
const FC_PLUS_FOURS_GUIDES: readonly (readonly [FcPlusFoursPointId, FcPlusFoursPointId])[] = [
  // Horizontals, top to bottom.
  ['4', '19'], // the top line, squared out from 4 — 7, 16 and 19 all sit on it
  ['3', '20'], // the fork line, squared both ways from O — 14 and 20 stand outside it
  ['12X', '21'], // the small line, squared both ways from 8 — the garter's own level
  ['10X', '22'], // the bottom line, squared both ways from 9
  // Verticals.
  ['O', 'P'], // the main construction line, squared up from O — X hangs below it
  ['X', '14'], // and squared down from O to the small
  ['2', '4'], // the fly vertical: 2, 15, 5, 4
  ['9', 'A'], // the leg centre, 9-8-1, carried on up to A for the front pleat
  ['15', 'P'], // the SHORT ARM of the square — the one construction unique to this draft
  // The seat line, square to 15-P at 15 and running up through 16 to 17.
  ['15', '17'],
];

/**
 * Guides drawn with role 'sweep': the arc, the waist tape, the dress line and the
 * dart's line.
 */
const FC_PLUS_FOURS_SWEEPS: readonly (readonly [FcPlusFoursPointId, FcPlusFoursPointId])[] = [
  ['12', '3'], // the radius the underside's fork is swept on...
  ['12', '3X'], // ...and where it lands
  ['18', '19'], // the waist tape
  ['3', 'M'], // the dress, taken from the right topside only
  ['M', '12'], // and the dressed leg-seam the book draws from it
  ['23', '1'], // the dart's line, "draw a line from 23 to 1"
];

/**
 * The two pleats, in the project's pleat notation. The book gives the widths and no
 * depth; `PLEAT_DEPTH` is read off the plate, as on the pleated trousers.
 */
const FC_PLUS_FOURS_FOLDS: readonly FoldSpec<FcPlusFoursPointId>[] = [
  { kind: 'pleat', from: 'A', to: 'B', depth: PLEAT_DEPTH },
  { kind: 'pleat', from: 'C', to: 'D', depth: PLEAT_DEPTH },
];

export function draftFcPlusFoursAnnotations(points: FcPlusFoursPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: FC_PLUS_FOURS_LABELLED,
    guides: FC_PLUS_FOURS_GUIDES,
    sweeps: FC_PLUS_FOURS_SWEEPS,
    folds: FC_PLUS_FOURS_FOLDS,
  });
}
