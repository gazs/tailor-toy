/**
 * The First Course plain-top's construction lines and numbered points, as scene
 * annotations.
 *
 * Comparing this against the plate on p. 13 is how a misread instruction gets
 * caught — a wrong reading puts a numbered dot somewhere the diagram plainly does
 * not. It is also the fastest way to see the frame: the main construction line
 * stands at the **side seam**, so the draft runs out to the left of it and every x
 * is negative, exactly as MTOC's plain-top does and unlike all three CPG drafts.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { FcPlainTopPointId, FcPlainTopPoints } from './plainTopTrousers';

/** Which points get a labelled dot. Every one the book names, and the two hem centres. */
const FC_PLAIN_TOP_LABELLED: readonly FcPlainTopPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'X',
  '13', '14', '15', '16', '17', '18', 'A', 'hemT',
  '19', '20', '21', '22', '23', '24', 'B', 'E', 'F', 'C', '25', '26', '27', '28', 'hemU',
];

/**
 * Construction lines, given as pairs of points to run between — the lines a cutter
 * would actually square on the cloth.
 *
 * Each horizontal is drawn to its **full working length** rather than stopping at
 * the topside, because the underside is drafted around the cut-out topside and the
 * book extends three of them to reach it: *"Extend lines from 11 to 26, 10 to 25 and
 * 12 to 27, as shown."*
 */
const FC_PLAIN_TOP_GUIDES: readonly (readonly [FcPlainTopPointId, FcPlainTopPointId])[] = [
  // Horizontals, top to bottom.
  ['6', '26'], // the top line, squared out from 2 — 11, 23 and 26 all sit on it
  ['7', '25'], // the waist line, squared across from 7 and extended past 10 to 25
  ['8', '27'], // the seat line, squared across from 8 and extended past 12 to 27
  ['5', '1'], // the fork line, squared out from 1
  ['20', '16'], // the knee line, squared out both sides of 13
  ['21', '18'], // the bottom line, squared out from 0
  // Verticals.
  ['0', '2'], // the main construction line, 0-1-2 — the side-seam side
  ['4', '6'], // the fly vertical: 4, 8, 9, 7, 6
  ['3', '14'], // the leg centre: 3, 13, 14
  // The seat angle line, A through 22 and on up past 23 to 24. Drawn to its full
  // length because that is the whole of what it does: 23, 24, B, C, E and F are all
  // set off it, and it is what sets how far the underside slants back over the seat.
  // See `docs/reading-tailoring-drafts.md`, "The seat angle line".
  ['A', '24'],
];

/**
 * Guides drawn with role 'sweep': the arc construction, the two tapes, the dress
 * line and the dart.
 *
 * There are more of these than on a CPG draft because the underside is built by
 * sweeping and taping around the cut-out topside rather than off shared construction
 * lines — but fewer than on MTOC's plain-top, because this book lands its waist and
 * seat on **extended straight lines** where MTOC lands them on an arc.
 */
const FC_PLAIN_TOP_SWEEPS: readonly (readonly [FcPlainTopPointId, FcPlainTopPointId])[] = [
  ['15', '5'], // the radius the underside's fork is swept on...
  ['15', '19'], // ...and where it lands
  ['C', '25'], // the waist tape — and the underside's waistline, which the dart is widest at
  ['22', '27'], // the seat tape
  ['5', 'A'], // the dress, taken from the right topside only
  ['24', 'E'], // E squared off the seat line...
  ['E', 'F'], // ...and F squared back up it
  ['28', '3'], // the dart's line
];

export function draftFcPlainTopAnnotations(points: FcPlainTopPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: FC_PLAIN_TOP_LABELLED,
    guides: FC_PLAIN_TOP_GUIDES,
    sweeps: FC_PLAIN_TOP_SWEEPS,
  });
}
