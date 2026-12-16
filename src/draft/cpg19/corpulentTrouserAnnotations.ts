/**
 * The Corpulent Trousers draft's construction lines and numbered points, as scene
 * annotations. Same approach as `normalTrouserAnnotations.ts` — see that file.
 *
 * Comparing this against Diagram 2 is how a misread instruction gets caught: a
 * wrong reading puts a numbered dot somewhere the diagram plainly does not.
 */

import { buildAnnotations } from '../annotations';
import type { Annotation } from '../../model/types';
import type { Point } from '../../geom/types';
import type { Cpg19CorpulentPointId, Cpg19CorpulentPoints } from './corpulentTrousers';

/** Which points get a labelled dot. Every one the book names, A and D included. */
const CORPULENT_TROUSER_LABELLED: readonly Cpg19CorpulentPointId[] = [
  'O', '1', '2', '3', '4', '5', '6', 'A', 'C', '7', '8', '9', '10', '11', '12',
  'D', '13', '14', '15', '16', '17', '18',
  '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33',
];

/**
 * Construction lines, as pairs of points to run between — the lines a cutter
 * would actually square on the cloth, plus the sloping ones this draft is set out
 * from.
 */
const CORPULENT_TROUSER_GUIDES: readonly (readonly [Cpg19CorpulentPointId, Cpg19CorpulentPointId])[] = [
  // Horizontals, top to bottom. The first is the book's own "line 1 to 11",
  // drawn out to 25 because 1, 11 and 25 all sit on it and it is what places 22.
  ['1', '25'],
  ['7', '24'], // the waist construction line, 2 line — 7, 2, 10 and 24 are on it
  ['3', '21'], // seat line
  ['12', '5'], // fork line
  ['32', '17'], // knee line
  ['33', '15'], // bottom line
  ['4', '13'], // the leg centre line
  // **The front line.** The whole of the corpulent adjustment: C is 1in forward of
  // 1, the line runs from C to O, and 7 is where it crosses the waist line. Drawn
  // because without it 7 looks unplaced and C looks like a stray letter.
  ['C', 'O'],
  // **The topside's top edge.** Not a working line a cutter squares, but the edge
  // the waistline blend has to carry across the side seam, and the one thing the
  // corpulency actually moves. Worth seeing next to the 1-to-11 line it rises off.
  ['8', '11'],
  // **The seat angle line**, drawn full length per the book's own instruction:
  // "draw the seat angle line from 19 through 20 to 22." Every trouser draft has
  // one, and how far it slants is what fits the seat — more slant for a prominent
  // one (confirmed by the tailor). 23 is hollowed ⅜in off *this* line, which is
  // why it is drawn out to 22 rather than stopping at 20.
  ['19', '22'],
  // The underside's two sloping lines, which are referred to constantly and are
  // easy to confuse: 23-24 is the underside **waistline**, where the dart's mouth
  // at 29 sits; 22-25 spans the top corners, is what 26 lies on, is what the dart
  // is squared to, and is what 28's ½in hollow is measured under.
  ['23', '24'],
  ['22', '25'],
];

/**
 * Guides drawn with role 'sweep': the arc that finds 31 (the one construction in
 * this draft that is an arc rather than a square), the tape from 20 to 21 that
 * sets the underside seat width, and the dart line. The 17th edition's plate draws
 * one more — a leader from O out to a 1¾in mark on the fork curve — and this
 * edition's does not draw it or name it.
 */
const CORPULENT_TROUSER_SWEEP_GUIDES: readonly (readonly [Cpg19CorpulentPointId, Cpg19CorpulentPointId])[] = [
  ['18', '12'],
  ['18', '31'],
  ['20', '21'],
  ['29', '30'],
];

/**
 * The draft's annotations, plus the turn-up's creases if the caller has them.
 *
 * `creases` are the horizontal fold lines across each turn-up — three per piece,
 * at depths 0, 1¾ and 3½ below the bottom line. They are not `squared` folds
 * because no rule names their ends: they run between the two folded leg edges and
 * fall out of the outline, so only whoever built the outline has them. Hence the
 * default — `skeleton` builds no outlines, so it has none to give and draws none.
 */
export function draftCpg19CorpulentAnnotations(
  points: Cpg19CorpulentPoints,
  creases: readonly (readonly [Point, Point])[] = [],
): Annotation[] {
  return buildAnnotations(points, {
    labelled: CORPULENT_TROUSER_LABELLED,
    guides: CORPULENT_TROUSER_GUIDES,
    sweeps: CORPULENT_TROUSER_SWEEP_GUIDES,
    folds: creases.map(([from, to]) => ({ kind: 'between' as const, from, to })),
  });
}
