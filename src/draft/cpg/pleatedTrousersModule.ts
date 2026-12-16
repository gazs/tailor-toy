/**
 * The Pleated Trousers draft, behind the `DraftModule` interface.
 *
 * Pure composition — no logic of its own. Reuses `measures.ts`'s `Measures`
 * as-is: this draft's "hip measure" is this system's alternate name for the
 * seat measurement, not a separate field, so its measures panel is identical
 * in shape to Normal Trousers'.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { joinSides, type Joins } from '../joins';
import { validate, type Measures } from '../measures';
import {
  draftPleatedTrouserPieces,
  PLEATED_LEG_FIGURES,
  flySeamJoinSides,
  seatSeamJoinSides,
  inseamEdges,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './pleatedTrouserPieces';
import { sewingLinesOf } from '../allowances';
import { PLEATED_SEAT_SEAM_FIGURES } from './pleatedSeatSeam';
import { trouserFields, trouserJoins } from '../trouserModule';
import { PLEATED_TROUSER_POINTS, draftPleatedTrousers, PLEATED_EXAMPLE_MEASURES, type PointDef } from './pleatedTrousers';
import { draftPleatedTrouserAnnotations } from './pleatedTrouserAnnotations';

export const PLEATED_TROUSERS_MODULE: DraftModule<Measures> = pleatedTrousersModule(PLEATED_TROUSER_POINTS);

/** Diagram 3 over any table with its ids: this edition's, or one built off it (`cpg18/`). */
export function pleatedTrousersModule(table: readonly PointDef[]): DraftModule<Measures> {
  return {
    key: 'cpg-pleated-trousers',
    name: 'Pleated Trousers',
    source: {
      book: 'cpg',
      bookTitle: "Cutter's Practical Guide, Pocket Ed., 17th",
      at: 'Diagram 3',
      plate: 'docs/sources/cpg/diagram-3-pleated/diagram-3.png',
    },
    note: "Topside, underside and waistband drafted from Diagram 3's worked example",
    fields: trouserFields({ seat: 'Seat measure — the scale is half of this; also this system\'s "hip measure"' }),
    exampleMeasures: PLEATED_EXAMPLE_MEASURES,
    validate,
    open: [
      'HOW MUCH OF THE DRAWN HUMP EACH HALF OF THE CROTCH RUN CARRIES. Both sliders — "seat: how much of the drawn hump" and "fly: how much of the drawn hump" — are the one thing a crotch run leaves free once its two bearings are spent, and both are committed at 1, the drawing\'s own: Müller p. 19 prints a seat seam whole and `seatRuler.ts` reduces it to a curvature profile. 0 is a plain clothoid, which puts the fullness hard against the fork; above 1 pushes it back into the seat. Nothing in this book states it, and this is the English draft being shaped by the one German figure — which is why it is a slider and not a constant.',
      'THE TWO SIDE SEAMS LEAVE THEIR CORNERS ON BEARINGS 1.24° APART, which they should not: the two edges are sewn to each other, so they should leave the waist on one bearing. Recorded as an open question rather than quietly blended.',
      'THE TOPSIDE KEEPS THE PLAIN 11–13 RUN AND GIVES UP THE ENGRAVING\'S DASHED HOLLOW. Unlike Diagram 1\'s topside the curve sticks CAN draw this hollow with the knee left clean — but every such lay arrives at 13 eight to ten degrees steeper than the plain run, and the crotch crossing, square to that arrival, then either S-bends the fly curve (against the one-continuous-sweep ruling) or pushes the crotch curve up to 0.19in past the fork along the inseam. The trade rules at the fork won. Is that right, or should the shaper\'s last stretch be eased onto the fork bearing so the topside can carry its drawn hollow?',
      'THE UNDERSIDE\'S SHAPER STOPS 0.021in SHORT OF THE TOPSIDE\'S SEWING CORNER AT THE FORK (same lay and same gap as Diagram 1\'s, bounded in test/draft/allowances.test.ts) — the trade\'s ease on that stretch, or should the shaper\'s last inch be eased onto the shared fork bearing?',
      'THE WAISTBAND IS DRAWN AS THE PLATE DRAWS IT: a 1in inlay at the back end ("1\" INLAY", on the plate only), the body at half waist plus ¼, and the extension with its end corners rounded, ¼in read by eye (a guess). The plate also narrows one long edge by about ⅕in over the inlay; not drafted. Which edge, and is it meant?',
      'THE SIDE SEAMS CANNOT BE JUDGED ON THIS PLATE: the engraving draws both about half an inch from the drafted runs along their whole length — the same displacement its fork region carries at 26 — so neither the constructed runs nor any shaper lay can be read against it. They keep the constructed three-move run.',
    ],
    figures: [...PLEATED_SEAT_SEAM_FIGURES, ...PLEATED_LEG_FIGURES],
    draft: (m, tuning) => {
      const { pieces, annotations, rings } = draftPleatedTrouserPieces(m, tuning, table);
      return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
    },
    skeleton: (m) => draftPleatedTrouserAnnotations(draftPleatedTrousers(m, table).points),
    points: (m) => describePoints(table, draftPleatedTrousers(m, table).points),
    joins: (m): Joins => {
      const { points, seams } = draftPleatedTrouserPieces(m, {}, table);
      return trouserJoins({
        inseam: {
          sides: joinSides(inseamEdges(points, seams)),
          // 5 is the top of the topside's side seam — Diagram 1's 8, and named for the
          // same reason: the far side of the piece from the inseam.
          toward: points['5'],
        },
        sideSeam: { sides: sideSeamJoinSides(points, seams), toward: points['1'], crossing: waistCrossingEdges(points, seams) },
        // Square for nothing here as well: 1-to-5 is level and the seat seam runs
        // vertical from 2 up to 1.
        flySeam: { sides: flySeamJoinSides(points, seams), toward: points['5'] },
        // The one draft whose seat seam is sewn right up to the waist — 21, not a
        // fishtail fork — so the waistline really does cross here. It comes out square
        // to within 1.3° with nothing done to it.
        seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['23'] },
      });
    },
  };
}
