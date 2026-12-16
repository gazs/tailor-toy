/**
 * The Plain-Top Trousers draft, behind the `DraftModule` interface.
 *
 * Pure composition — no logic of its own, like the three CPG modules next door.
 *
 * The key is `mtoc-plain-top-trousers` and the `source` names the book, because
 * both books have a draft they call their normal one and they are different
 * constructions. MTOC calls this its own "Diagram 2", which is the number CPG gives
 * its Corpulent draft, so the book is doing real work in the key here rather than
 * decorating it.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { joinSides, type Joins } from '../joins';
import { validate, type Measures } from '../measures';
import { sewingLinesOf } from '../allowances';
import { FISHTAIL_FORK, trouserFields, trouserJoins } from '../trouserModule';
import {
  PLAIN_TOP_LEG_FIGURES,
  draftPlainTopTrouserPieces,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './plainTopTrouserPieces';
import { PLAIN_TOP_EXAMPLE_MEASURES, PLAIN_TOP_TROUSER_POINTS, draftPlainTopTrousers } from './plainTopTrousers';
import { draftPlainTopTrouserAnnotations } from './plainTopTrouserAnnotations';

export const PLAIN_TOP_TROUSERS_MODULE: DraftModule<Measures> = {
  key: 'mtoc-plain-top-trousers',
  name: 'Plain-Top Trousers',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 2, pp. 50–52',
    plate: 'docs/sources/mtoc/plain-top-trousers/diagram-2.png',
  },
  note: "MTOC's block trouser — the book's own \"basis for all trousers construction\"",
  fields: trouserFields({
    bottom: 'Finished bottom width. Plain bottoms on this draft — no permanent turn-up',
  }),
  exampleMeasures: PLAIN_TOP_EXAMPLE_MEASURES,
  // The ordinary proportional check. Nothing in this draft is for a disproportionate
  // figure — MTOC has a separate corpulent draft (Ch. XII), as CPG does.
  validate,
  figures: PLAIN_TOP_LEG_FIGURES,
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftPlainTopTrouserPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftPlainTopTrouserAnnotations(draftPlainTopTrousers(m).points),
  points: (m) => describePoints(PLAIN_TOP_TROUSER_POINTS, draftPlainTopTrousers(m).points),
  joins: (m): Joins => {
    const { points, seams } = draftPlainTopTrouserPieces(m);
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
      // for nothing: 6-to-11 is level and the fly seam is vertical at 6.
      flySeam: { sides: flySeamJoinSides(points, seams), toward: points['11'] },
      // The seat seam is sewn up to C only — the fishtail's two tails fork above it
      // and are sewn separately, so nothing crosses the join there.
      seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['28'], crossingEdge: FISHTAIL_FORK },
    });
  },
};
