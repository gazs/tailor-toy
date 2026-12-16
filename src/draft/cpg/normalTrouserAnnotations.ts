/**
 * The Normal Trousers draft's construction lines and numbered points, as
 * scene annotations.
 *
 * Comparing this against Diagram 1 is how a misread instruction gets caught —
 * a wrong reading puts a numbered dot somewhere the diagram plainly does not.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { NormalTrouserPointId, NormalTrouserPoints } from './normalTrousers';

/** Which points get a labelled dot. Every one the book names. */
const NORMAL_TROUSER_LABELLED: readonly NormalTrouserPointId[] = [
  'O', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13',
  '14', '15', 'D', 'A', 'B', '16', '17', '18', '19', '20', '21', '22', '23',
  '24', '25', '26', '27', '28', '29', '30',
];

/**
 * Construction lines, given as pairs of points to run between.
 *
 * These are the lines a cutter would actually square on the cloth: the
 * horizontals (top, waist, seat, fork, knee, bottom), the two verticals (the
 * seat-seam line through O and the leg centre through 4), and the two sloping
 * lines the underside's waist is set out from.
 */
const NORMAL_TROUSER_GUIDES: readonly (readonly [NormalTrouserPointId, NormalTrouserPointId])[] = [
  // Horizontals, left to right across the draft.
  // The top line, drawn out to 25 rather than stopping at 8: it is the 1-8
  // line *extended* that places both 23 and 25, so the guide shows its full
  // working length.
  ['1', '25'],
  ['2', '7'], // waist construction line
  ['3', '21'], // seat line
  // The fork line proper, 9 to 5. Drawn between those two because both sit on
  // it: 16 does not, it is swept a little below, so a guide out to 16 would be
  // very slightly off-level and not the line a cutter would square from.
  ['9', '5'],
  ['17', '15'], // knee line
  ['18', '13'], // bottom line
  // Verticals.
  ['22', 'O'], // the seat-seam line
  ['4', '10'], // the leg centre line
  // The underside's two sloping lines. Both are referred to constantly and are
  // easy to confuse, which is reason enough to draw them: 23-24 is the
  // underside **waistline**, where the dart's mouth at 29 sits; 22-25 spans the
  // top corners and is what 26 lies on and what the dart is squared to.
  //
  // They are NOT quite parallel — 2.78deg apart, converging ½in across the
  // waist — because the back rise is 2½in (22 above the 1-8 line) while the
  // front rise is 2in (the 1-8 line above the 2-7 line). Checked against the
  // diagram and accepted as drawing tolerance; do not "fix" it without moving
  // one of 22, 24 or 25 off a line the draft explicitly places it on.
  ['23', '24'],
  ['22', '25'],
];

/**
 * Guides drawn with role 'sweep': the arc that finds 16 (the one construction
 * in the draft that is an arc rather than a square), the tape from 20 to 21
 * that sets the underside seat width, and the dart line.
 */
const NORMAL_TROUSER_SWEEP_GUIDES: readonly (readonly [NormalTrouserPointId, NormalTrouserPointId])[] = [
  ['14', '9'],
  ['14', '16'],
  ['20', '21'],
  ['29', '30'],
];

export function draftNormalTrouserAnnotations(points: NormalTrouserPoints): Annotation[] {
  return buildAnnotations(points, {
    labelled: NORMAL_TROUSER_LABELLED,
    guides: NORMAL_TROUSER_GUIDES,
    sweeps: NORMAL_TROUSER_SWEEP_GUIDES,
  });
}
