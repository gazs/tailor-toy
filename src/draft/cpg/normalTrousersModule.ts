/**
 * The Normal Trousers draft, behind the `DraftModule` interface.
 *
 * Pure composition — no logic of its own. This is the one place that glues
 * `measures.ts`/`normalTrousers.ts`/`normalTrouserPieces.ts`/
 * `normalTrouserAnnotations.ts` together into the shape the app shell and the
 * fixture picker consume.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { joinSides, type Joins } from '../joins';
import { EXAMPLE_MEASURES, validate, type Measures } from '../measures';
import {
  NORMAL_LEG_FIGURES,
  draftNormalTrouserPieces,
  flySeamJoinSides,
  seatSeamJoinSides,
  inseamEdges,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './normalTrouserPieces';
import { sewingLinesOf } from '../allowances';
import { NORMAL_SEAT_SEAM_FIGURES, fallClearanceAt3 } from './normalSeatSeam';
import { NORMAL_TROUSER_POINTS, draftNormalTrousers, type PointDef } from './normalTrousers';
import { draftNormalTrouserAnnotations } from './normalTrouserAnnotations';
import { FISHTAIL_FORK, trouserFields, trouserJoins } from '../trouserModule';

export const NORMAL_TROUSERS_MODULE: DraftModule<Measures> = normalTrousersModule(NORMAL_TROUSER_POINTS);

/** Diagram 1 over any table with its ids: this edition's, or one built off it (`cpg18/`). */
export function normalTrousersModule(table: readonly PointDef[]): DraftModule<Measures> {
  return {
    key: 'cpg-normal-trousers',
    name: 'Normal Trousers',
    source: {
      book: 'cpg',
      bookTitle: "Cutter's Practical Guide, Pocket Ed., 17th",
      at: 'Diagram 1',
      plate: 'docs/sources/cpg/diagram-1-normal/diagram-1.png',
    },
    note: "Topside and underside drafted from the book's worked example",
    fields: trouserFields(),
    exampleMeasures: EXAMPLE_MEASURES,
    validate,
    open: [
      'HOW MUCH OF THE DRAWN HUMP EACH HALF OF THE CROTCH RUN CARRIES. Both sliders — "seat: how much of the drawn hump" and "fly: how much of the drawn hump" — are the one thing a crotch run leaves free once its two bearings are spent, and both are committed at 1, the drawing\'s own: Müller p. 19 prints a seat seam whole and `seatRuler.ts` reduces it to a curvature profile. 0 is a plain clothoid, which puts the fullness hard against the fork; above 1 pushes it back into the seat. Nothing in this book states it, and this is the English draft being shaped by the one German figure — which is why it is a slider and not a constant.',
      'WHERE THE BACK SEAM LEAVES ITS STRAIGHT LINE. "leaves the line below the seat line" is this repo\'s ½in, not the book\'s: Diagram 1 gives the seam its points and a cue to draw and says nothing about where it stops being straight. The engraving lays it on the 19–20 line through the seat line and curves it out below. Raising the figure starts the fork curve sooner and makes it shallower; at 0 this draft becomes Diagrams 2 and 3, which hand over at 20 itself.',
      'THE SHAPER\'S ARRIVAL AT THE FORK. The underside\'s placed stretch arrives at the fork about 13° steeper than the topside\'s plain run — the plate draws it that way, recovering from its hollow — so the crotch seam, which crosses square to the topside\'s arrival, meets the underside\'s off square and the two inseam sewing corners sit 0.028in apart (bounded in test/draft/allowances.test.ts). Either that is the trade\'s to ease on the stretched seam, or the shaper\'s last inch should be eased onto the shared fork bearing; the drawn seam supports the first.',
      'THE LEG SEAMS AT THE KNEE. The tailor\'s two rules — draw them with the long curve sticks, and "it should never bow inwards at the knee" — cannot both be satisfied against this plate everywhere: the engraved seams leave the knee about 15° inside the continued rule. The underside gets both (Long Curve 2 face up, knee end at 49¾, fork end at 35¾ — within 1° of the rule at the knee and on the drawn seam to 0.017in at scale 0.95; the two sliders slide that lay). The topside\'s fork stands 0.14in inside its own continued rule and no stretch of either shaper leaves its knee clean while drawing the dashed hollow, so it keeps the plain smooth run and gives up the engraving\'s hollow — the one place "never" costs a drawn shape.',
      'WHERE THE TOPSIDE\'S FORK CURVE STOPS BEING A CURVE. The fall clears 3 by about ⅜ (the tailor\'s reading, and the plate\'s 0.41) and rejoins the fly line about 4in above it — "fly: where the fall rejoins the line" — from where the edge is ruled to 1. The text does not mention it. The book\'s own 19th edition names the rejoin outright — "A from O, 5¼ins." — higher up the fly line; `cpg19-normal-trousers` is drafted to it. That is a fact about the later edition and not a correction of this one.',
      'THE SIDE SEAMS KEEP THE CONSTRUCTED RUN — the topside one hip aimed at its seat and fork points (`trouserPieces.ts#aimedHip`), the underside in three moves, swept against the curve sticks like the legs. The underside\'s drawn seam is one smooth mid-bulged sweep from 21 to 15 that no monotone stretch of either shaper draws (0.12in rms with the shaper against 0.07 constructed), and the topside\'s drawn hollow below 6 is reached only by a pair of lays cornering 5° there — where the engraving\'s own line bends about 1°. A corner the plate does not draw is not drafted; both verdicts for the tailor.',
    ],
    figures: [...NORMAL_SEAT_SEAM_FIGURES, ...NORMAL_LEG_FIGURES],
    drawn: [
      {
        label: 'the fall off the fly line, at 3\'s height',
        plate: 0.41,
        drafted: (m) => {
          const { points, seams } = draftNormalTrouserPieces(m, {}, table);
          return fallClearanceAt3(points, inseamEdges(points, seams));
        },
      },
    ],
    draft: (m, tuning) => {
      const { pieces, annotations, rings } = draftNormalTrouserPieces(m, tuning, table);
      return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
    },
    skeleton: (m) => draftNormalTrouserAnnotations(draftNormalTrousers(m, table).points),
    points: (m) => describePoints(table, draftNormalTrousers(m, table).points),
    joins: (m): Joins => {
      const { points, seams } = draftNormalTrouserPieces(m, {}, table);
      return trouserJoins({
        inseam: {
          sides: joinSides(inseamEdges(points, seams)),
          // 8 is the top of the topside's side seam, so it names the far side of the
          // piece from the inseam — the direction the underside laps in.
          toward: points['8'],
        },
        sideSeam: {
          sides: sideSeamJoinSides(points, seams),
          // 1 is the topside's waist at the seat seam, across the piece from the side
          // seam. The draft table laps by the same landmark.
          toward: points['1'],
          // The waistline is what crosses here, and it does not cross square — so it is
          // needed to place the two sewing corners. See `TrouserJoinSpec.crossing`.
          crossing: waistCrossingEdges(points, seams),
        },
        // The waistline crosses the fly join too, and on this draft it crosses square
        // for nothing: 1-to-8 is level and the seat seam is vertical at 1.
        flySeam: { sides: flySeamJoinSides(points, seams), toward: points['8'] },
        // The seat seam is sewn up to 22 only — the fishtail's two tails fork above it
        // and are sewn separately, so nothing crosses the join there.
        seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['25'], crossingEdge: FISHTAIL_FORK },
      });
    },
  };
}
