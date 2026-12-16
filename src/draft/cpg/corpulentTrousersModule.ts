/**
 * The Corpulent Trousers draft, behind the `DraftModule` interface.
 *
 * Pure composition, as the other two modules are, with two things it cannot
 * borrow:
 *
 *  - **its own `validate`**, because the shared one rejects a waist that has
 *    caught up with the seat, and this draft exists for exactly those figures;
 *  - **`chartSuggestions: false`**, because a size chart describes a
 *    *proportional* figure — one with no disproportion at all, which is the one
 *    customer this draft has nothing to say about. Taking its suggestions would
 *    put a zero corpulency into a corpulent draft and collapse C, 8 and 9 onto
 *    the points they are measured from, so the picker does not offer them here.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { joinSides, type Joins } from '../joins';
import { validateCommon, type Measures } from '../measures';
import {
  CORPULENT_LEG_FIGURES,
  draftCorpulentTrouserPieces,
  flySeamJoinSides,
  seatSeamJoinSides,
  inseamEdges,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './corpulentTrouserPieces';
import { sewingLinesOf } from '../allowances';
import { CORPULENT_SEAT_SEAM_FIGURES } from './corpulentSeatSeam';
import { FISHTAIL_FORK, trouserFields, trouserJoins } from '../trouserModule';
import { CORPULENT_EXAMPLE_MEASURES, CORPULENT_TROUSER_POINTS, deriveCorpulent, draftCorpulentTrousers, type PointDef } from './corpulentTrousers';
import { draftCorpulentTrouserAnnotations } from './corpulentTrouserAnnotations';

/**
 * The shared checks, minus the one about the seat exceeding the waist, plus the
 * one this draft needs instead: there has to *be* a disproportion, or the customer
 * is proportional and wants Normal Trousers.
 *
 * A waist exactly equal to the normal waist for that seat is allowed through as a
 * degenerate rather than an error — the book's own framing is "equal to or even
 * larger than the seat measurement", so the boundary is a matter of degree — but
 * a waist *under* it means the measures have been entered against the wrong draft.
 */
export function validateCorpulent(m: Measures): string[] {
  const problems = validateCommon(m);
  if (problems.length > 0) return problems;

  const { normalWaist, disproportion } = deriveCorpulent(m);
  if (disproportion < 0) {
    problems.push(
      `waist (${m.waist}") is under the normal waist of ${normalWaist}" for a ${m.seat}" seat, ` +
        'so this figure is not corpulent — use the Normal Trousers draft',
    );
  }
  return problems;
}

export const CORPULENT_TROUSERS_MODULE: DraftModule<Measures> = corpulentTrousersModule(CORPULENT_TROUSER_POINTS);

/** Diagram 2 over any table with its ids: this edition's, or one built off it (`cpg18/`). */
export function corpulentTrousersModule(table: readonly PointDef[]): DraftModule<Measures> {
  return {
    key: 'cpg-corpulent-trousers',
    name: 'Corpulent Trousers',
    source: {
      book: 'cpg',
      bookTitle: "Cutter's Practical Guide, Pocket Ed., 17th",
      at: 'Diagram 2',
      plate: 'docs/sources/cpg/diagram-2-corpulent/diagram-2.png',
    },
    note: "Topside and underside drafted from Diagram 2's worked example, for a waist at or above the seat",
    fields: trouserFields({ waist: 'Waist measure. Its excess over seat − 6in is the degree of corpulency' }),
    exampleMeasures: CORPULENT_EXAMPLE_MEASURES,
    validate: validateCorpulent,
    // See the header: a proportionate chart has no disproportion in it.
    chartSuggestions: false,
    open: [
      'HOW MUCH OF THE DRAWN HUMP THE SEAT RUN CARRIES. The slider "seat: how much of the drawn hump" is the one thing this crotch run leaves free once its two bearings are spent, and it is committed at 1, the drawing\'s own: Müller p. 19 prints a seat seam whole and `seatRuler.ts` reduces it to a curvature profile. This draft offers no fly slider: its fork curve is one constructed circle, leaving the fork square across the inseam and running tangent into the C\u2013O line, so the radius and the handover are both outputs. 0 is a plain clothoid, which puts the fullness hard against the fork; above 1 pushes it back into the seat. Nothing in this book states it, and this is the English draft being shaped by the one German figure — which is why it is a slider and not a constant. This draft offers no fly slider: its fork curve is one constructed circle, leaving the fork square across the inseam and running tangent into the C–O line, so the radius and the handover are both outputs.',
      'THE TOPSIDE KEEPS THE PLAIN 18–12 RUN AND GIVES UP THE ENGRAVING\'S DASHED HOLLOW, like both siblings but for this draft\'s own reason: every knee-clean shaper lay arrives at 12 about 14° steeper than the plain run, and the ball struck from the tilted square crossing swells to pass 0.70in in front of F where the engraving draws 0.40, dragging the front edge 0.07in off the C–O rule. The leg\'s drawn hollow against the crotch\'s drawn shape — the crotch won here. Is that right?',
      'THE UNDERSIDE\'S SHAPER STOPS 0.028in SHORT OF THE TOPSIDE\'S SEWING CORNER AT THE FORK (the same gap as on Diagrams 1 and 3, bounded in test/draft/allowances.test.ts) — the trade\'s ease on that stretch, or should the shaper\'s last inch be eased onto the shared fork bearing?',
      'THE SIDE SEAMS KEEP THE CONSTRUCTED RUN — the topside one hip aimed at its seat and fork points (`trouserPieces.ts#aimedHip`), the underside in three moves. The topside\'s already sits on the drawn line (0.05-0.16in rms); the underside\'s drawn line is reached only by a pair of shaper lays cornering about 7° at 21, where hatching crosses the seam and no drawn bend can be read, and the smooth chain fits no better than the construction.',
    ],
    figures: [...CORPULENT_SEAT_SEAM_FIGURES, ...CORPULENT_LEG_FIGURES],
    draft: (m, tuning) => {
      const { pieces, annotations, rings } = draftCorpulentTrouserPieces(m, tuning, table);
      return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
    },
    skeleton: (m) => draftCorpulentTrouserAnnotations(draftCorpulentTrousers(m, table).points),
    points: (m) => describePoints(table, draftCorpulentTrousers(m, table).points),
    joins: (m): Joins => {
      const { points, seams } = draftCorpulentTrouserPieces(m, {}, table);
      return trouserJoins({
        inseam: {
          sides: joinSides(inseamEdges(points, seams)),
          // 11 is the top of the topside's side seam, so it names the far side of the
          // piece from the inseam — the direction the underside laps in.
          toward: points['11'],
        },
        sideSeam: {
          sides: sideSeamJoinSides(points, seams),
          // 9 is the topside's waist at the fly, across the piece from the side seam.
          // Diagram 1 names its own 1 here for the same reason.
          toward: points['9'],
          crossing: waistCrossingEdges(points, seams),
        },
        // **The join that shapes the top edge on this draft.** The piece meets its own
        // mirror image at 9, and the waistline only runs on across it where the top
        // edge is square to the seam. The other two drafts get that from a right angle.
        flySeam: { sides: flySeamJoinSides(points, seams), toward: points['11'] },
        // A fishtail back, as Diagram 1 has: sewn up to 22, the two tails forking above.
        seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['25'], crossingEdge: FISHTAIL_FORK },
      });
    },
  };
}
