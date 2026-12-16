/**
 * The fly-front trousers' construction lines and lettered points, for laying over
 * Diagram 7.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { VincentPointId, VincentPoints } from './flyFrontTrousers';

/** Every point the book letters, and the ones minted here to name a run's station. */
const LABELLED: readonly VincentPointId[] = [
  'B', 'N', 'E', 'F', 'A', 'K', 'J', 'M', 'C', 'L', '1', 'front', 'D', 'G', 'O', 'H', 'P', 'Q', 'R', '7', '2',
  'T', 'U', 'V', 'hemU', 'W', 'seatOff', '3', '4', '5', '6', 'sideTop', 'sideMeet', 'X', 'Y', 'Z', 'seamTop',
];

const GUIDES: readonly (readonly [VincentPointId, VincentPointId])[] = [
  // Horizontals, top to bottom.
  ['K', 'M'], // the top line, squared across from K
  ['J', 'L'], // the waist line, where the topside's waist is measured
  ['F', 'N'], // the seat line: F, R, E, B, N
  ['U', 'O'], // the knee line
  ['V', 'P'], // the bottom line
  // Verticals.
  ['E', 'K'], // the fly line
  ['C', 'A'], // the centre line: C, B, D, A
  ['N', 'M'], // the side line, Diagram 1's A–B–C
  // The seat angle line, F through W to X. The back seam is this line down to where it
  // curves out to T, and 3, 4, 5, 6 and X all hang off it.
  ['F', 'seamTop'],
];

const SWEEPS: readonly (readonly [VincentPointId, VincentPointId])[] = [
  ['E', '1'], // the bisector at E
  ['G', 'F'], // the radius the underside's fork is swept on...
  ['G', 'T'], // ...and where it lands
  ['O', 'M'], // the radius the underside's side-seam height is swept on...
  ['O', 'sideTop'], // ...and where it lands
  ['7', '2'], // the topside's seat tape
  ['3', '4'], // the underside's seat tape
  ['5', '6'], // the underside's waist tape
  ['X', 'sideTop'], // the square from the seat seam to the top of the side seam
  ['Y', 'Z'], // Z squared up from Y
  ['F', 'R'], // the dress, right topside only
];

export function draftVincentAnnotations(points: VincentPoints): Annotation[] {
  return buildAnnotations(points, { labelled: LABELLED, guides: GUIDES, sweeps: SWEEPS });
}
