/**
 * First Course pp. 47–49's construction lines and points, as scene annotations.
 *
 * The skeleton — points and guides, no outlines — is the fastest way to compare a
 * reading against the engraving on p. 49, and it is where a misread instruction shows
 * up as a dot in the wrong place.
 *
 * Two things to know before laying it over the plate:
 *
 * - **Four horizontals, not three.** *"square right across from 4, 1, 2 and 3"* gives
 *   the bottom of the back a squared line of its own, and 13, 26, 28 and 30 all sit on
 *   it. MTOC's waistcoat squares three and measures its hem heights instead.
 * - **The draft builds downward** from 0 at the top of the back construction line, so
 *   every y below the top line is negative — as in MTOC's waistcoat and the reverse of
 *   every trouser draft here.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { FcWaistcoatPointId, FcWaistcoatPoints } from './singleBreastedWaistcoat';

/** Every point the book names, plus the three this draft had to letter itself. */
const FC_WAISTCOAT_LABELLED: readonly FcWaistcoatPointId[] = [
  '0', '1', '2', '3', '2X', '3X', '4', '5', '6', '7', '8', '9', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33',
  'A', 'B', 'C', 'H', 'M', 'P', 'BMB', 'BMF',
];

/** The lines a cutter would square on the cloth. */
const FC_WAISTCOAT_GUIDES: readonly (readonly [FcWaistcoatPointId, FcWaistcoatPointId])[] = [
  ['0', '3'], // the back construction line, 0-4-1-2-3
  ['0', '5'], // the top line
  ['4', '8'], // the across-back line
  ['1', '18'], // the chest line, right across to the front edge
  ['2', '29'], // the waist line
  ['3', '30'], // the bottom line — the fourth horizontal, and this draft's own
  ['7', '9'], // the 7-8 vertical, on up to 9
  ['16', '19'], // squared up from 16 to the front neck point
  ['11', '13'], // squared down from 11, which carries P, BMF and 13
  ['17', '31'], // the centre line: 27, 28, B and 31 are all on it
  ['18', '30'], // squared down from 18, which carries 29 and 30
];

/**
 * Working lines: the two shoulder guides, the scye guide, the waist tape, the two
 * applied measures and the front dart's axis.
 *
 * Drawn as sweeps rather than as construction because none of them is an edge, and
 * because this draft has the same trap MTOC's does — a point on a guide that gets
 * mistaken for a point on a seam (`docs/mistakes.md` §3). 21 and 24 are both on guides:
 * the scye passes ½in from 24's line and 21 is only where the shoulder's length is
 * stepped off.
 */
const FC_WAISTCOAT_SWEEPS: readonly (readonly [FcWaistcoatPointId, FcWaistcoatPointId])[] = [
  ['8', '20'], // the forepart shoulder guide, carrying 19 and 21
  ['6', '9'], // the back shoulder's own line, of which 6-10 is the seam
  ['22', '24'], // the front scye guide, hollowed ½in behind
  ['2X', 'A'], // the waist tape: half the waist plus 1¼in, across both pieces
  ['20', 'B'], // the opening, applied from 20
  ['20', '31'], // the length, applied from 20 — and it lands, where MTOC's does not
  ['32', '16'], // the front dart's axis
];

export function draftFcWaistcoatAnnotations(points: FcWaistcoatPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: FC_WAISTCOAT_LABELLED,
    guides: FC_WAISTCOAT_GUIDES,
    sweeps: FC_WAISTCOAT_SWEEPS,
  });
}
