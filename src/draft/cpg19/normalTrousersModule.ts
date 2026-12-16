/**
 * The 19th edition's Normal Trousers, behind the `DraftModule` interface.
 *
 * Pure composition — no logic of its own. This is the one place that glues
 * `measures.ts`/`normalTrousers.ts`/`normalTrouserPieces.ts`/
 * `normalTrouserAnnotations.ts` together into the shape the app shell and the
 * fixture picker consume.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { joinSides, type Joins } from '../joins';
import { validate, type Measures } from '../measures';
import {
  CPG19_NORMAL_LEG_FIGURES,
  draftCpg19NormalTrouserPieces,
  flySeamJoinSides,
  seatSeamJoinSides,
  inseamEdges,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './normalTrouserPieces';
import { sewingLinesOf } from '../allowances';
import { CPG19_NORMAL_SEAT_SEAM_FIGURES } from './normalSeatSeam';
import { CPG19_NORMAL_EXAMPLE_MEASURES, CPG19_NORMAL_POINTS, draftCpg19NormalTrousers } from './normalTrousers';
import { draftCpg19NormalTrouserAnnotations } from './normalTrouserAnnotations';
import { FISHTAIL_FORK, trouserFields, trouserJoins } from '../trouserModule';

export const CPG19_NORMAL_TROUSERS_MODULE: DraftModule<Measures> = {
  key: 'cpg19-normal-trousers',
  name: 'Normal Trousers, Plain Tops & Bottoms',
  source: {
    book: 'cpg19',
    bookTitle: "Cutter's Practical Guide, Pocket Ed., 19th",
    at: 'Diagram 1, pp. 13–14',
    plate: 'docs/sources/cpg19/diagram-1-normal/diagram-1.png',
  },
  note: "Topside and underside drafted from the book's worked example",
  fields: trouserFields(),
  exampleMeasures: CPG19_NORMAL_EXAMPLE_MEASURES,
  validate,
  // Stated against drawn, through `diagram-1-frame.json` — a frame proved off the
  // engraving's own construction lines, so a delta here is the plate talking. Nothing
  // asserts on these: CLAUDE.md's rule is that an English engraving is not evidence
  // for an absolute distance. Read them as a group. Everything below the seat line
  // agrees to a fiftieth of an inch, and everything the waist block carries is drawn
  // short — which is the same finding the frame's own `from` field records.
  drawn: [
    { label: 'the bodyrise, 1 above the fork line — the page\'s own "13ins."', drafted: (m) => m.sideseam - m.leg, plate: 11.97 },
    { label: '1 to 8, the finished top edge', drafted: (m) => m.waist / 4 + 0.75, plate: 8.71 },
    { label: '2 to 7, the topside waist', drafted: (m) => m.waist / 4 + 0.5, plate: 8.48 },
    { label: '3 to 6, the topside at the seat line', drafted: (m) => m.seat / 4 - 0.25, plate: 9.40 },
    { label: 'O to 5, the topside at the fork line', drafted: (m) => m.seat / 4, plate: 9.34 },
    { label: '21 out from the fly line, on the seat line', drafted: (m) => draftCpg19NormalTrousers(m).points['21'].x, plate: 10.53 },
    { label: '14 to 15, the knee', drafted: (m) => m.knee / 2, plate: 10.02 },
    { label: '12 to 13, the bottom', drafted: (m) => m.bottom / 2, plate: 8.04 },
  ],
  open: [
    'HOW MUCH OF THE DRAWN HUMP EACH HALF OF THE CROTCH RUN CARRIES. Both sliders — "seat: how much of the drawn hump" and "fly: how much of the drawn hump" — are the one thing a crotch run leaves free once its two bearings are spent, and both are committed at 1, the drawing\'s own: Müller p. 19 prints a seat seam whole and `seatRuler.ts` reduces it to a curvature profile. Carried across from the 17th edition\'s drafts unchanged, so THIS edition\'s plates have never judged them — and two of the three are worth judging on: Diagram 2\'s holds its scale to 0.084in and Diagram 3\'s to 0.21in.',
    'THE ENGRAVED RISE IS AN INCH SHORT. The drawing\'s four lower construction rows — seat line, fork, knee, bottom — fix its scale to a sixth of an inch, and on that scale the top line stands 11.97in above the fork where the page prints 13ins. Everything the waist block carries goes with it: 21 is drawn half an inch inside where the text puts it and 25 three quarters. The body below the seat line is drawn true. So this plate is evidence about the LEG and about directions everywhere, and not about a waist figure.',
    'WHERE THE BACK SEAM LEAVES ITS STRAIGHT LINE is not stated, in this edition any more than the 17th. The slider "leaves the line below the seat line" is this repo\'s ½in, not the book\'s. The engraving lays the seam on the 19–20 line through the seat line and curves it out below.',
    'THE DRAWN FORK CURVE MISSES 3 by about an eighth of an inch on the fly side. The seam is built through 3, as the 17th\'s is. At 21.8 px/in with a two-pixel line that is one line width, so it is recorded rather than acted on — but A being stated makes it answerable: the curve now runs from the fork to a tangent point the page names, and whether it passes through 3 or just outside it is a question about the shaper, not about the reading.',
    '"26 FROM 2" IS READ AS 26 FROM 22. The page prints 2; 2 is on the fly line and 26 is drawn on the fishtail. The 17th edition prints 22 for the same construction. If it is not a misprint, nothing on this page places 26.',
    'THE P.T.U. REDUCTION MOVED, AND IT IS THE BIGGEST CHANGE IN THE TEXT. "If permanent turn-ups, reduce leg length 1½ins. and add 4½ins. for P.T.U." — the 17th edition reduces by ½in for the same 4½ins added. Not implemented either way: this draft is the plain bottom the page\'s own title gives it.',
    'THE SIDE SEAMS KEEP THE CONSTRUCTED RUN — the topside one hip aimed at its seat and fork points (`trouserPieces.ts#aimedHip`), the underside in three moves. On this page\'s measures the aimed hip misses 6 by 0.08in (outside it) and 5 by 0.07 (inside): 6 sits a ¼in inside 5, where no convex hip reaches both, so the seam is widest on the fork line. Swept against the curve sticks like the legs: no chain of lays both leaves the knee along the continued below-knee rule and continues the hip within 3°, and on this 22 px/in plate the margins between what was tried are under half a pixel. The underside\'s 0.33in rms at the top is the displaced waist block (the engraved rise is an inch short), not a shape to chase.',
    'THE SEAT SWEEP STOPS AN EIGHTH SHORT OF THE ENGRAVING\'S DIAGONAL DEPTH. The drawn seat seam crosses the crotch-corner diagonal 2.56in out; one fair sweep of the shaper — monotone from 16 the whole way, the ruling given twice — reaches 2.44 at its deepest (hump 0, the fullness against the fork). Forcing the last eighth through a waypoint always left a flat spot mid-curve. The ink is 0.19in wide on a 22 px/in plate with 0.16in frame residuals, so the eighth is inside what the plate can claim — but if the depth is real, the shaper\'s own profile is what falls short, and that is worth knowing.',
  ],
  figures: [...CPG19_NORMAL_SEAT_SEAM_FIGURES, ...CPG19_NORMAL_LEG_FIGURES],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftCpg19NormalTrouserPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftCpg19NormalTrouserAnnotations(draftCpg19NormalTrousers(m).points),
  points: (m) => describePoints(CPG19_NORMAL_POINTS, draftCpg19NormalTrousers(m).points),
  joins: (m): Joins => {
    const { points, seams } = draftCpg19NormalTrouserPieces(m);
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
