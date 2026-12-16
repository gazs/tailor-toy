/**
 * The Plus Fours draft, behind the `DraftModule` interface.
 *
 * Pure composition, like the five trouser modules next door, with two differences
 * that are the draft's rather than this file's:
 *
 * - **Its own measures type.** Five measures, not six: the book takes no knee and
 *   no bottom, and takes the **small** instead. `trouserFields` cannot serve, so
 *   the five fields are written out here — in the order MTOC p. 38 says a cutter
 *   takes them, which is the reason that list is ordered at all.
 * - **Four pieces.** The waistband and the garter are drafted, because Diagram 8
 *   drafts them as Sections A and B.
 *
 * The key is `mtoc-plus-fours-trousers` and the `source` names the book, because
 * both English books have drafts they call by names the other uses too.
 */

import type { DraftField, DraftModule } from '../registry';
import { describePoints } from '../engine';
import { joinSides, type Joins } from '../joins';
import { sewingLinesOf } from '../allowances';
import { trouserJoins } from '../trouserModule';
import {
  draftPlusFoursPieces,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './plusFoursTrouserPieces';
import {
  PLUS_FOURS_EXAMPLE_MEASURES,
  PLUS_FOURS_POINTS,
  draftPlusFours,
  validatePlusFours,
  type PlusFoursMeasures,
} from './plusFoursTrousers';
import { draftPlusFoursAnnotations } from './plusFoursTrouserAnnotations';

/**
 * The five measures, in the order MTOC p. 38 has a cutter take them — *"side-seam,
 * leg-seam, waist, seat"* — with the small last, where the knee and the bottom
 * would be.
 *
 * **The book expects a sixth**, and it is not offered here because Diagram 8 does
 * not use one: Ch VII's plus-fours section (p. 42) says the usual way is to proceed
 * as for trousers *"with the addition of a measure from fork to small on the inside
 * leg"*, and the draft gives that position proportionally instead (`8 from 1 is ½
 * leg measure`). Whether it should take the measured span is a question for the
 * tailor — see the source README.
 */
const PLUS_FOURS_FIELDS: readonly DraftField<PlusFoursMeasures>[] = [
  { key: 'sideseam', label: 'Sideseam', hint: 'Outside leg, waist to floor. Less the leg, this gives the bodyrise' },
  { key: 'leg', label: 'Leg', hint: 'Inside leg, crotch to floor' },
  { key: 'waist', label: 'Waist', hint: 'Waist measure' },
  { key: 'seat', label: 'Seat', hint: 'Seat measure — taken 3in or 4in above the fork. The scale is half of this' },
  {
    key: 'small',
    label: 'Small',
    hint: 'Round the leg where the garter buttons, 2in to 2½in under the knee. Taken LOOSE — "the tape is not held so tightly as … for breeches" (Ch VII, p. 42). Sets the bottom width and the garter',
  },
];

export const PLUS_FOURS_TROUSERS_MODULE: DraftModule<PlusFoursMeasures> = {
  key: 'mtoc-plus-fours-trousers',
  name: 'Plus Fours',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 8, pp. 71–73',
    plate: 'docs/sources/mtoc/plus-fours/diagram-8.png',
  },
  note: "MTOC's breeches draft — a bagged leg gathered into a garter at the small, with the fall-over",
  fields: PLUS_FOURS_FIELDS,
  exampleMeasures: PLUS_FOURS_EXAMPLE_MEASURES,
  // Cut for a proportional figure. The book's own note at the end of Diagram 8
  // sends the large-waisted figure elsewhere: "For the large-waisted figure the
  // construction of the tops will follow that described for the pleated trousers."
  open: [
    'THE WAISTBAND END\'S LEAN. "5 is sprung out ½″ from the line 2–1 and is 1¾″ from 2." The end 2–5 is drafted at the pleated top\'s 20°, a lean read off that draft\'s plate, which puts 5 0.60in off the line 2–1 where this page prints ½in. The page\'s own ½ and 1¾ fix the lean at about 16.6°. Should this band take its lean from its own two figures, or keep the 20° it shares with the pleated top?',
  ],
  validate: validatePlusFours,
  draft: (m) => {
    const { pieces, annotations, rings } = draftPlusFoursPieces(m);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftPlusFoursAnnotations(draftPlusFours(m).points),
  points: (m) => describePoints(PLUS_FOURS_POINTS, draftPlusFours(m).points),
  joins: (m): Joins => {
    const { points, seams } = draftPlusFoursPieces(m);
    return trouserJoins({
      inseam: {
        sides: joinSides(inseamEdges(points, seams)),
        // 5 is the top of the topside's side seam, so it names the far side of
        // the piece from the inseam — the direction the underside laps in.
        toward: points['5'],
      },
      sideSeam: {
        sides: sideSeamJoinSides(points, seams),
        // 4 is the topside's waist at the front, across the piece from the side seam.
        toward: points['4'],
        crossing: waistCrossingEdges(points, seams),
      },
      // The waistline crosses the fly join too, and here it crosses square for
      // nothing: 4 to 5 is level and the front edge is vertical at 4.
      flySeam: { sides: flySeamJoinSides(points, seams), toward: points['5'] },
      // No fishtail on a banded draft — the seat seam is sewn right up to 23s, so
      // the top edge genuinely crosses it.
      seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['24'] },
    });
  },
};
