/**
 * The Pleated-Top Trousers draft, behind the `DraftModule` interface.
 *
 * Pure composition — no logic of its own, like its four siblings.
 *
 * The key is `mtoc-pleated-top-trousers`: MTOC calls this its Diagram 3, which is
 * the number CPG gives *its* pleated trousers — the same style by a different
 * construction — so the book prefix is doing real work in the key, exactly as it
 * does for the two "normal" drafts.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { joinSides, type Joins } from '../joins';
import { validate, type Measures } from '../measures';
import { sewingLinesOf } from '../allowances';
import { trouserFields, trouserJoins } from '../trouserModule';
import {
  PLEATED_TOP_SIDE_FIGURES,
  PLEATED_TOP_LEG_FIGURES,
  draftPleatedTopTrouserPieces,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './pleatedTopTrouserPieces';
import {
  PLEATED_TOP_EXAMPLE_MEASURES,
  PLEATED_TOP_TROUSER_POINTS,
  draftPleatedTopTrousers,
} from './pleatedTopTrousers';
import { draftPleatedTopTrouserAnnotations } from './pleatedTopTrouserAnnotations';

export const PLEATED_TOP_TROUSERS_MODULE: DraftModule<Measures> = {
  key: 'mtoc-pleated-top-trousers',
  name: 'Pleated-Top Trousers',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 3, pp. 53–56',
    plate: 'docs/sources/mtoc/pleated-top-trousers/diagram-3.png',
  },
  note: 'MTOC\'s daily-wear style — the plain-top with pleats, a drafted waistband and permanent turn-ups',
  fields: trouserFields({
    sideseam: 'Outside leg, waist to floor. The draft deducts 1in for the turn-up and 1¼in for the band',
    leg: 'Inside leg, crotch to floor. The draft deducts 1in for the turn-up',
    bottom: 'Finished bottom width. Permanent turn-ups on this draft — 4½in drawn below the bottom line',
  }),
  exampleMeasures: PLEATED_TOP_EXAMPLE_MEASURES,
  // The ordinary proportional check; the draft's own Section B (stout) and
  // Section C (extra ease) adjustments are not implemented.
  validate,
  figures: [...PLEATED_TOP_LEG_FIGURES, ...PLEATED_TOP_SIDE_FIGURES],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftPleatedTopTrouserPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftPleatedTopTrouserAnnotations(draftPleatedTopTrousers(m).points),
  points: (m) => describePoints(PLEATED_TOP_TROUSER_POINTS, draftPleatedTopTrousers(m).points),
  joins: (m): Joins => {
    const { points, seams } = draftPleatedTopTrouserPieces(m);
    return trouserJoins({
      inseam: {
        sides: joinSides(inseamEdges(points, seams)),
        // 17 is the top of the topside's side seam, the far side of the piece from
        // the inseam — the direction the underside laps in.
        toward: points['17'],
      },
      sideSeam: {
        sides: sideSeamJoinSides(points, seams),
        // 6 is the topside's waist at the fly, across the piece from the side seam.
        toward: points['6'],
        crossing: waistCrossingEdges(points, seams),
      },
      // The waistline crosses the fly join square for nothing: 6-to-17 is level
      // and the front edge is vertical at 6.
      flySeam: { sides: flySeamJoinSides(points, seams), toward: points['17'] },
      // No fishtail on a banded draft: the seat seam is sewn right up to 20 and
      // the braces top genuinely crosses the centre-back join.
      seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['22'] },
    });
  },
};
