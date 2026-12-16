/**
 * The First Course plain-top trousers draft, behind the `DraftModule` interface.
 *
 * Pure composition — no logic of its own, like the six modules next door.
 *
 * The key is `first-course-plain-top-trousers` and the `source` names the book,
 * because **three** drafts in this repo are now somebody's plain top and they are
 * three different constructions. This one and MTOC's are the same house twenty years
 * apart and correspond point for point; CPG's "Normal Trousers" is a different route
 * to the same garment.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { joinSides, type Joins } from '../joins';
import { validate, type Measures } from '../measures';
import { sewingLinesOf } from '../allowances';
import { FISHTAIL_FORK, trouserFields, trouserJoins } from '../trouserModule';
import {
  FC_PLAIN_TOP_SIDE_FIGURES,
  draftFcPlainTopPieces,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './plainTopTrouserPieces';
import { FC_PLAIN_TOP_EXAMPLE_MEASURES, FC_PLAIN_TOP_POINTS, draftFcPlainTopTrousers } from './plainTopTrousers';
import { draftFcPlainTopAnnotations } from './plainTopTrouserAnnotations';

export const FC_PLAIN_TOP_TROUSERS_MODULE: DraftModule<Measures> = {
  key: 'first-course-plain-top-trousers',
  name: 'Plain Tops and Bottoms',
  source: {
    book: 'first-course',
    bookTitle: "A First Course in Gentlemen's Garment Cutting (A. A. Whife)",
    at: 'pp. 12–13',
    plate: 'docs/sources/first-course/plain-top-trousers/plate-p13.png',
  },
  note: "The Tailor and Cutter's beginners' block trouser — grown-on waistband, fishtail back, plain bottoms",
  fields: trouserFields({
    bottom: 'Finished bottom width. Plain bottoms on this draft — no permanent turn-up. The book deducts for "break" BEFORE drafting (p. 8), so pass the drafting length',
  }),
  exampleMeasures: FC_PLAIN_TOP_EXAMPLE_MEASURES,
  // The ordinary proportional check. This book has a corpulent trouser of its own
  // (p. 130, "Trousers for Corpulent Figure"), which is not drafted here.
  validate,
  figures: FC_PLAIN_TOP_SIDE_FIGURES,
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftFcPlainTopPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftFcPlainTopAnnotations(draftFcPlainTopTrousers(m).points),
  points: (m) => describePoints(FC_PLAIN_TOP_POINTS, draftFcPlainTopTrousers(m).points),
  joins: (m): Joins => {
    const { points, seams } = draftFcPlainTopPieces(m);
    return trouserJoins({
      inseam: {
        sides: joinSides(inseamEdges(points, seams)),
        // 11 is the top of the topside's side seam, so it names the far side of the
        // piece from the inseam — the direction the underside laps in.
        toward: points['11'],
      },
      sideSeam: {
        sides: sideSeamJoinSides(points, seams),
        // 6 is the topside's waist at the fly, across the piece from the side seam.
        toward: points['6'],
        crossing: waistCrossingEdges(points, seams),
      },
      // The waistline crosses the fly join too, and on this draft it crosses square
      // for nothing: 6-to-11 is level and the front fall is vertical at 6.
      flySeam: { sides: flySeamJoinSides(points, seams), toward: points['11'] },
      // The seat seam is sewn up to B only — the fishtail's two tails fork above it
      // and are sewn separately, so nothing crosses the join there.
      seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['26'], crossingEdge: FISHTAIL_FORK },
    });
  },
};
