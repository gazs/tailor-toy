/**
 * The First Course pleated-top-and-waistband trousers draft, behind the
 * `DraftModule` interface.
 *
 * Pure composition. The one thing worth reading here rather than in the pieces file
 * is which point each join laps toward, and where the seat seam stops — and on this
 * draft it does not stop short: there is no fishtail, so the top edge crosses the
 * centre-back join like any other edge.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { joinSides, type Joins } from '../joins';
import { validate, type Measures } from '../measures';
import { sewingLinesOf } from '../allowances';
import { trouserFields, trouserJoins } from '../trouserModule';
import {
  draftFcPleatedPieces,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './pleatedTrouserPieces';
import { FC_PLEATED_EXAMPLE_MEASURES, FC_PLEATED_POINTS, draftFcPleatedTrousers } from './pleatedTrousers';
import { draftFcPleatedAnnotations } from './pleatedTrouserAnnotations';

export const FC_PLEATED_TROUSERS_MODULE: DraftModule<Measures> = {
  key: 'first-course-pleated-trousers',
  name: 'Pleated Tops and Waistband',
  source: {
    book: 'first-course',
    bookTitle: "A First Course in Gentlemen's Garment Cutting (A. A. Whife)",
    at: 'pp. 14–16',
    plate: 'docs/sources/first-course/pleated-waistband-trousers/plate-p15.png',
  },
  note: 'The plain top varied for a separate waistband and two pleats — and the band drafted with it',
  fields: trouserFields({
    sideseam: 'Outside leg, waist to floor. Less the leg this gives the bodyrise — and the draft then takes the waistband width back off it',
    bottom: 'Finished bottom width. Plain bottoms as drawn; for a turn-up the book deducts from the LEG measure before drafting (p. 15), so pass the drafting length',
  }),
  exampleMeasures: FC_PLEATED_EXAMPLE_MEASURES,
  open: [
    'THE PLATE DRAWS THE LEG SEAMS FULLER THAN THE TEXT DRAFTS THEM, and the leg seams here stay the plain smooth runs. The engraved knee dots 12 and 22 sit about a quarter-inch OUTSIDE where "¼ knee measure from 10" puts them (the fork and hem dots land true), and both drawn knee-to-fork seams bow outward toward those displaced dots — so the ink between the drafted points cannot be read as a curve-stick lay, and no stretch of either shaper reproduces it from the true knee. The sibling p. 13 plate, which lands its dots true, draws both legs on the plain runs. Is the fuller drawn leg the engraver\'s slip, or does the pleated cut of 1968 want a rounder thigh than its own knee figure?',
    'WHAT THE ¼in AT THE FORK LINE IS. "1 from 0 is the leg length, plus ¼in." — and the plain top\'s "1 from 0 is the leg-seam length plus ¼in." The book never says what the ¼in is for. This draft\'s reading calls it the seam at the fork; the plain top\'s calls it a turning at the hem. The geometry is the same either way. Which is it?',
    'WHETHER 19\'s 3in IS A HEIGHT OR A STEP ALONG THE SEAT LINE. "making the last point 3in. above the top level of the topside" — drafted as a height (`BACK_RISE_IS_VERTICAL`), because "above the top level" reads as a statement about height. The plain top\'s "24 from 23 is 3in." is a step along the line. The two differ by about an eighth at 19, and the plate cannot separate them. Height, or along the line?',
    'THE SIDE SEAMS ALSO KEEP THE CONSTRUCTED RUN: the shaper-drawn chains fit this plate worse than the construction (0.20 against 0.12in rms on the topside), consistent with the displaced dots its leg seams found.',
  ],
  validate,
  draft: (m) => {
    const { pieces, annotations, rings } = draftFcPleatedPieces(m);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftFcPleatedAnnotations(draftFcPleatedTrousers(m).points),
  points: (m) => describePoints(FC_PLEATED_POINTS, draftFcPleatedTrousers(m).points),
  joins: (m): Joins => {
    const { points, seams } = draftFcPleatedPieces(m);
    return trouserJoins({
      inseam: {
        sides: joinSides(inseamEdges(points, seams)),
        // 16 is the top of the topside's side seam, so it names the far side of the
        // piece from the inseam — the direction the underside laps in.
        toward: points['16'],
      },
      sideSeam: {
        sides: sideSeamJoinSides(points, seams),
        // 6 is the topside's waist at the fly, across the piece from the side seam.
        toward: points['6'],
        crossing: waistCrossingEdges(points, seams),
      },
      // The waistline crosses the fly join too, and here it crosses square for
      // nothing: 6-to-16 is level and the front fall is vertical at 6.
      flySeam: { sides: flySeamJoinSides(points, seams), toward: points['16'] },
      // No fishtail on a banded draft — the seat seam is sewn right up to 20, so the
      // top edge genuinely crosses it, and the figure below is a corner rather than a
      // fork.
      seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['24'] },
    });
  },
};
