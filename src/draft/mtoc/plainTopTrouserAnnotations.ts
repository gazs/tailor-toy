/**
 * MTOC Diagram 2's construction lines and numbered points, as scene annotations.
 *
 * Comparing this against the engraving on p. 51 is how a misread instruction gets
 * caught — a wrong reading puts a numbered dot somewhere the diagram plainly does
 * not. It is also the fastest way to see the one structural difference from the CPG
 * drafts: the main construction line stands at the **side seam** here, so the draft
 * runs out to the left of it and every x is negative.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { PlainTopTrouserPointId, PlainTopTrouserPoints } from './plainTopTrousers';

/** Which points get a labelled dot. Every one the book names, numbered and lettered. */
const PLAIN_TOP_LABELLED: readonly PlainTopTrouserPointId[] = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13',
  '14', '15', '16', '17', '18', '19', '20', '21', '22',
  '23', '24', '25', 'L', 'S', 'A', 'B', 'C', 'D',
  '26', '27', '28', 'E', 'F', 'G', 'H', '29',
];

/**
 * Construction lines, given as pairs of points to run between — the lines a cutter
 * would actually square on the cloth.
 *
 * Each horizontal is drawn out to its **full working length** rather than stopping
 * at the topside, because on this draft the underside is swept around the cut-out
 * topside and several of them are extended to reach it: the seat line is squared
 * from 7 and then "extended out to 26", and the bottom line carries on past 16 to
 * the underside's 25.
 */
const PLAIN_TOP_GUIDES: readonly (readonly [PlainTopTrouserPointId, PlainTopTrouserPointId])[] = [
  // Horizontals, top to bottom.
  ['6', '2'], // the top line, squared out from 2 — 11 and A both sit on it
  ['9', '10'], // the waist construction line, squared out from 9 — and S sits on it
  ['7', '26'], // the seat line, squared out from 7 and extended past 8 to 26
  ['5', '1'], // the fork line, squared out from 1
  ['24', '19'], // the knee line, squared out both sides of 17
  ['25', '16'], // the bottom line, squared out from 0
  // Verticals.
  ['0', '2'], // the main construction line, 0-1-2 — the side-seam side
  ['4', '6'], // the fly vertical: 4, 7, 12, 9, 6
  ['3', '14'], // the leg centre: 3, 17, 14
  // The seat angle line, 21 through L and on up to C. Drawn to its full length
  // because that is the whole of what it does: S, A, B, D and C are all on it, and
  // it is what sets how far the underside slants back over the seat. See
  // `docs/reading-tailoring-drafts.md`, "The seat angle line".
  ['21', 'C'],
];

/**
 * Guides drawn with role 'sweep': the two arc constructions, the two tapes, the
 * dress line and the dart.
 *
 * There are more of these here than on any CPG draft, and that is the point — MTOC
 * builds its underside by sweeping around the cut-out topside rather than off shared
 * construction lines, so the working lines *are* arcs and tapes.
 */
const PLAIN_TOP_SWEEP_GUIDES: readonly (readonly [PlainTopTrouserPointId, PlainTopTrouserPointId])[] = [
  ['18', '5'], // the radius the underside's fork is swept on...
  ['18', '23'], // ...and where it lands
  ['19', '10'], // the radius the underside's waist is swept on...
  ['19', '27'], // ...and where it lands
  ['D', '27'], // the waist tape
  ['L', '26'], // the seat tape
  ['13', '20'], // the dress, taken from the right topside only
  ['5', '21'],
  ['G', 'H'], // the dart
];

export function draftPlainTopTrouserAnnotations(points: PlainTopTrouserPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: PLAIN_TOP_LABELLED,
    guides: PLAIN_TOP_GUIDES,
    sweeps: PLAIN_TOP_SWEEP_GUIDES,
  });
}
