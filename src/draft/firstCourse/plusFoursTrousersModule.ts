/**
 * The First Course plus-fours draft, behind the `DraftModule` interface.
 *
 * Pure composition, with the two differences that are the draft's rather than this
 * file's:
 *
 * - **Its own measures type.** Five, not six: no knee, no bottom, and the **small**
 *   instead. `trouserFields` cannot serve, so the five are written out here in the
 *   order the book has a cutter take them (p. 8) — which is the reason that list is
 *   ordered at all.
 * - **Four pieces.** The waistband and the garter are drafted, because the book
 *   drafts them as Sections A and B.
 */

import type { DraftField, DraftModule } from '../registry';
import { describePoints } from '../engine';
import { joinSides, type Joins } from '../joins';
import { sewingLinesOf } from '../allowances';
import { trouserJoins } from '../trouserModule';
import {
  draftFcPlusFoursPieces,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './plusFoursTrouserPieces';
import {
  FC_PLUS_FOURS_EXAMPLE_MEASURES,
  FC_PLUS_FOURS_POINTS,
  draftFcPlusFours,
  validateFcPlusFours,
  type FcPlusFoursMeasures,
} from './plusFoursTrousers';
import { draftFcPlusFoursAnnotations } from './plusFoursTrouserAnnotations';

/**
 * The five measures, in the order p. 8 has a cutter take them for a breech —
 * *"1 to 2, the side-seam length (as for trousers). 3 to 4, the leg-seam length (as
 * for trousers). 5, the waist circumference; 6 the seat circumference"* — with the
 * small where the knee and the bottom would be on a trouser.
 *
 * **The book offers a sixth and this draft does not use it.** p. 8 says a cutter may
 * take separate measures for the knee, small and calf positions and *"use them as
 * checks"*, and the chapter's own preamble promises that *"location of the small
 * position is effected during the drafting"* — proportionally, from the leg. Whether
 * it should take the measured span instead is a question for the tailor; see
 * `bookRules.ts#smallBelowFork`.
 */
const FC_PLUS_FOURS_FIELDS: readonly DraftField<FcPlusFoursMeasures>[] = [
  { key: 'sideseam', label: 'Sideseam', hint: 'Outside leg, waist to floor. Less the leg this gives the bodyrise, which this draft uses directly' },
  { key: 'leg', label: 'Leg', hint: 'Inside leg, crotch to floor. Sets the small position — half of it below the fork — and nothing else' },
  { key: 'waist', label: 'Waist', hint: 'Waist measure, taken close for a belted or banded top (p. 7)' },
  { key: 'seat', label: 'Seat', hint: 'Seat measure, "held fairly loosely" — the extra ease a breech needs is added in the cutting. The scale is half of this' },
  {
    key: 'small',
    label: 'Small (garter)',
    hint: 'Round the leg where the garter buckles, in the hollow just under the knee. Taken close over the skin (p. 8). Sets the garter and the gathering width at the bottom',
  },
];

export const FC_PLUS_FOURS_TROUSERS_MODULE: DraftModule<FcPlusFoursMeasures> = {
  key: 'first-course-plus-fours-trousers',
  name: 'Plus Fours',
  source: {
    book: 'first-course',
    bookTitle: "A First Course in Gentlemen's Garment Cutting (A. A. Whife)",
    at: 'Diagram 1, pp. 32–35',
    plate: 'docs/sources/first-course/plus-fours/plate-p33.png',
  },
  note: 'The book\'s breech: the leg cut open, the seat angle set with a set square, and the fall-over gathered into a garter at the small',
  fields: FC_PLUS_FOURS_FIELDS,
  exampleMeasures: FC_PLUS_FOURS_EXAMPLE_MEASURES,
  // Cut for a proportional figure; the book sends the large-waisted figure to its own
  // corpulent chapters. Shared with MTOC's plus-fours, which takes the same five.
  validate: validateFcPlusFours,
  draft: (m) => {
    const { pieces, annotations, rings } = draftFcPlusFoursPieces(m);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftFcPlusFoursAnnotations(draftFcPlusFours(m).points),
  points: (m) => describePoints(FC_PLUS_FOURS_POINTS, draftFcPlusFours(m).points),
  joins: (m): Joins => {
    const { points, seams } = draftFcPlusFoursPieces(m);
    return trouserJoins({
      inseam: {
        sides: joinSides(inseamEdges(points, seams)),
        // 7 is the top of the topside's side seam, so it names the far side of the
        // piece from the leg seam — the direction the underside laps in.
        toward: points['7'],
      },
      sideSeam: {
        sides: sideSeamJoinSides(points, seams),
        // 4 is the topside's waist at the front, across the piece from the side seam.
        toward: points['4'],
        crossing: waistCrossingEdges(points, seams),
      },
      // The waistline crosses the fly join too, and here it crosses square for
      // nothing: 4 to 7 is level and the fall is vertical at 4.
      flySeam: { sides: flySeamJoinSides(points, seams), toward: points['7'] },
      // No fishtail on a banded draft — the seat seam is sewn right up to 18.
      seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['19'] },
    });
  },
};
