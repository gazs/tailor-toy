/**
 * The 19th edition's Corpulent Trousers, behind the `DraftModule` interface.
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
  CPG19_CORPULENT_SIDE_FIGURES,
  CPG19_CORPULENT_LEG_FIGURES,
  draftCpg19CorpulentPieces,
  flySeamJoinSides,
  seatSeamJoinSides,
  inseamEdges,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './corpulentTrouserPieces';
import { sewingLinesOf } from '../allowances';
import { CPG19_CORPULENT_SEAT_SEAM_FIGURES } from './corpulentSeatSeam';
import { FISHTAIL_FORK, trouserFields, trouserJoins } from '../trouserModule';
import { CPG19_CORPULENT_EXAMPLE_MEASURES, CPG19_CORPULENT_POINTS, deriveCpg19Corpulent, draftCpg19CorpulentTrousers } from './corpulentTrousers';
import { draftCpg19CorpulentAnnotations } from './corpulentTrouserAnnotations';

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
export function validateCpg19Corpulent(m: Measures): string[] {
  const problems = validateCommon(m);
  if (problems.length > 0) return problems;

  const { normalWaist, disproportion } = deriveCpg19Corpulent(m);
  if (disproportion < 0) {
    problems.push(
      `waist (${m.waist}") is under the normal waist of ${normalWaist}" for a ${m.seat}" seat, ` +
        'so this figure is not corpulent — use the Normal Trousers draft',
    );
  }
  return problems;
}

export const CPG19_CORPULENT_TROUSERS_MODULE: DraftModule<Measures> = {
  key: 'cpg19-corpulent-trousers',
  name: 'Corpulent Trousers, Plain Tops, P.T.U.',
  source: {
    book: 'cpg19',
    bookTitle: "Cutter's Practical Guide, Pocket Ed., 19th",
    at: 'Diagram 2, pp. 14–16',
    plate: 'docs/sources/cpg19/diagram-2-corpulent/diagram-2.png',
  },
  note: "Topside and underside drafted from Diagram 2's worked example, for a waist at or above the seat",
  fields: trouserFields({ waist: 'Waist measure. Its excess over seat − 6in is the degree of corpulency' }),
  exampleMeasures: CPG19_CORPULENT_EXAMPLE_MEASURES,
  validate: validateCpg19Corpulent,
  // Stated against drawn, through `diagram-2-frame.json` — proved off the engraving's
  // own construction lines. This is the best of the three plates in the chapter: twelve
  // stations inside 0.084in, both axes within half a per cent, and nothing left out of
  // the fit. Nothing asserts on these; an English engraving is not evidence for an
  // absolute distance. What they say as a group is that the drawing is true everywhere
  // except at the back of the waist.
  drawn: [
    { label: 'the bodyrise, 1 above the fork line — the page\'s own "13ins."', drafted: (m) => m.sideseam - m.leg, plate: 13.15 },
    { label: 'O to 5, the topside at the fork line', drafted: (m) => m.seat / 4 + 0.5, plate: 12.74 },
    { label: '3 to 6, the topside at the seat line', drafted: (m) => m.seat / 4 + 0.75, plate: 13.04 },
    { label: '2 to 10, the topside waist — a quarter of the waist NETT', drafted: (m) => m.waist / 4, plate: 11.94 },
    { label: '11, out from the fly line on the top line', drafted: (m) => m.waist / 4 + 0.25, plate: 11.91 },
    { label: '21, out from the fly line on the seat line', drafted: (m) => draftCpg19CorpulentTrousers(m).points['21'].x, plate: 13.57 },
    { label: '25, out from the fly line on the top line', drafted: (m) => draftCpg19CorpulentTrousers(m).points['25'].x, plate: 14.71 },
    { label: '18 to 17, the knee', drafted: (m) => m.knee / 2, plate: 11.51 },
    { label: '16 to 15, the bottom', drafted: (m) => m.bottom / 2, plate: 9.20 },
  ],
  open: [
    'HOW MUCH OF THE DRAWN HUMP THE SEAT RUN CARRIES. The slider "seat: how much of the drawn hump" is the one thing this crotch run leaves free once its two bearings are spent, and it is committed at 1, the drawing\'s own: Müller p. 19 prints a seat seam whole and `seatRuler.ts` reduces it to a curvature profile. Carried across from the 17th edition\'s drafts unchanged, so THIS edition\'s plates have never judged them — and two of the three are worth judging on: Diagram 2\'s holds its scale to 0.084in and Diagram 3\'s to 0.21in. This draft offers no fly slider: its fork curve runs from the fork to A with both bearings stated, so there is no freedom left in it.',
    'IS THE NORMAL WAIST ALWAYS SIX INCHES UNDER THE SEAT? The page states the relation only through its own figure — "Normal waist is 42 for a 48 seat" — and C, 8 and 9 are all fractions of what that leaves. `WAIST_UNDER_SEAT` is 6in here, as in the 17th edition\'s draft, and the coat table in `proportions.ts` would give 3in and halve every one of them.',
    'A IS READ AS A DISTANCE ALONG THE FRONT LINE, not a height above O. The line leans 4.4° on a 6in corpulency, so the two differ by a sixty-fourth of an inch and the drawing cannot separate them. It matters only if a bigger disproportion is drafted: at 12in of corpulency the two readings are an eighth of an inch apart.',
    'D IS DRAFTED AND NOT CUT TO. "Mark ¾in. back to D" narrows the topside at the fork, but 12 is what the underside\'s 31 is swept from, so the fork stays at 12 and D is carried as the mark the cutter works to — the same treatment Diagram 1\'s ½in for dress gets.',
    'THE PLATE DRAWS NO TURN-UP, and the page\'s own title says P.T.U. "Add 4½ins. for the permanent turn-up bottom finish" is drafted; the engraving stops at the bottom line and shows none of it, where Diagram 3\'s draws the folds.',
    'THE BACK OF THE WAIST IS DRAWN WIDE. 21 measures 13.57in out from the fly line against a drafted 13.00, and 11 measures 11.91 against 12.25 — a half inch out at the seat and a third of an inch in at the top, where every other span on this plate lands inside a quarter. The sharing rules that place them are the 17th edition\'s word for word.',
  ],
  // See the header: a proportionate chart has no disproportion in it.
  chartSuggestions: false,
  figures: [...CPG19_CORPULENT_SEAT_SEAM_FIGURES, ...CPG19_CORPULENT_LEG_FIGURES, ...CPG19_CORPULENT_SIDE_FIGURES],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftCpg19CorpulentPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftCpg19CorpulentAnnotations(draftCpg19CorpulentTrousers(m).points),
  points: (m) => describePoints(CPG19_CORPULENT_POINTS, draftCpg19CorpulentTrousers(m).points),
  joins: (m): Joins => {
    const { points, seams } = draftCpg19CorpulentPieces(m);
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
