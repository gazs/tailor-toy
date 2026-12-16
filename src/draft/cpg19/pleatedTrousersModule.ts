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
  CPG19_PLEATED_LEG_FIGURES,
  draftCpg19PleatedPieces,
  flySeamJoinSides,
  seatSeamJoinSides,
  inseamEdges,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './pleatedTrouserPieces';
import { sewingLinesOf } from '../allowances';
import { CPG19_PLEATED_SEAT_SEAM_FIGURES } from './pleatedSeatSeam';
import { trouserFields, trouserJoins } from '../trouserModule';
import { CPG19_PLEATED_POINTS, draftCpg19PleatedTrousers, CPG19_PLEATED_EXAMPLE_MEASURES } from './pleatedTrousers';
import { draftCpg19PleatedAnnotations } from './pleatedTrouserAnnotations';

export const CPG19_PLEATED_TROUSERS_MODULE: DraftModule<Measures> = {
  key: 'cpg19-pleated-trousers',
  name: 'Pleated Trousers, Waistband, P.T.U.',
  source: {
    book: 'cpg19',
    bookTitle: "Cutter's Practical Guide, Pocket Ed., 19th",
    at: 'Diagram 3, pp. 16–17',
    plate: 'docs/sources/cpg19/diagram-3-pleated/diagram-3.png',
  },
  note: "Topside, underside and waistband drafted from Diagram 3's worked example",
  fields: trouserFields({ seat: 'Seat measure — the scale is half of this; the 17th edition\'s page calls it the "hip measure"' }),
  exampleMeasures: CPG19_PLEATED_EXAMPLE_MEASURES,
  validate,
  // Stated against drawn, through `diagram-3-frame.json`, on the LEFT (topside) figure.
  // Nothing asserts on these. The four pleat marks are the check worth having: they are
  // the only place the drawing can separate this edition's 1¼in front pleat from the
  // 17th's 1½in, and it lands on this one.
  drawn: [
    { label: '1 above the fork line — the bodyrise less the 1½ins of band', drafted: (m) => m.sideseam - m.leg - 1.5, plate: 10.29 },
    { label: '1 to 5, the top edge — a quarter waist plus 2¼ins of pleats', drafted: (m) => m.waist / 4 + 2.25, plate: 10.20 },
    { label: '15 from 1', drafted: () => 3.5, plate: 3.48 },
    { label: '16 from 1 — the front pleat\'s far leg, 1¼ins on from 15 (the 17th edition says 1½)', drafted: () => 4.75, plate: 4.80 },
    { label: '17 from 1', drafted: () => 7.25, plate: 7.17 },
    { label: '18 from 1 — the back pleat\'s far leg', drafted: () => 8.25, plate: 8.09 },
    { label: 'O to 3, the topside at the fork line', drafted: (m) => m.seat / 4 + 0.5, plate: 10.16 },
    { label: '2 to 4, the topside at the seat line', drafted: (m) => m.seat / 4 + 0.75, plate: 10.43 },
    { label: '11 to 12, the knee', drafted: (m) => m.knee / 2, plate: 10.03 },
    { label: '9 to 10, the bottom', drafted: (m) => m.bottom / 2, plate: 8.21 },
    { label: 'the knee line below the fork — "half leg less 2in."', drafted: (m) => m.leg / 2 - 2, plate: 13.65 },
  ],
  open: [
    'THE WAISTBAND\'S INLAY IS DRAWN BUT NOT SIZED: the plate draws it dashed past the back end, lettered "INLAY" with no figure. Drafted at 1in, the figure the 17th\'s plate writes on the same part (a guess), and the "EXT." end\'s rounded corners at ¼in by eye (a guess).',
    'HOW MUCH OF THE DRAWN HUMP EACH HALF OF THE CROTCH RUN CARRIES. Both sliders — "seat: how much of the drawn hump" and "fly: how much of the drawn hump" — are the one thing a crotch run leaves free once its two bearings are spent, and both are committed at 1, the drawing\'s own: Müller p. 19 prints a seat seam whole and `seatRuler.ts` reduces it to a curvature profile. Carried across from the 17th edition\'s drafts unchanged, so THIS edition\'s plates have never judged them — and two of the three are worth judging on: Diagram 2\'s holds its scale to 0.084in and Diagram 3\'s to 0.21in.',
    'THE WAISTLINE HAS A CORNER AT THE CENTRE BACK, 10.0°. The seat seam is sewn right up to 21 on this draft — the tailor\'s own distinction from the fishtail backs — so the waistline crosses that mirror join, and a mirror join carries a direction across only where it is square. The 17th edition\'s figures come out square to 1.3°; this edition\'s do not, and nothing here is free to be shaped: the run 21 to 23 is straight and measured, and the seat angle line is drawn through 19 and 20. What moved is 21, down from 2ins above the 1-to-5 line to 1¼ins. Does the back waist leave 21 square to the seat seam on this cut, or does it cross with a corner?',
    'THE WAIST ARITHMETIC NO LONGER ITEMISES. "Plus 2ins. for seams and waist dart" is carried over word for word from the 17th edition, where it came apart as 1in of dart and four ¼in seams. This edition\'s dart is ½in, which leaves 1½in for the same four seams.',
    'THE SEAT SHARING RULE IS A RANGE and is drafted at its close end: "half seat measure plus 2 to 2½ins." `SEAT_EASE` is 2in, on a slider. So is the band\'s "2¾ to 3ins. for extension band finish", drafted at 2¾.',
    'THE DRAWN KNEE LINE SITS 0.65in BELOW "half leg less 2in." Under a frame the other four rows fix to 0.21in, the engraved knee is 13.65in below the fork where the text puts it at 13.00. The 17th edition\'s "less 1in" would put it at 14.00, so the drawing falls between the two editions. The text wins and the figure stands; the row is left out of the frame\'s fit and said so there.',
    'THE PLATE MARKS A D AT THE FORK and the text never mentions one. It sits just inside 13, where Diagram 1\'s ½in for dress sits inside 9. No distance is given for it, so nothing is drafted from it.',
    'THE UNDERSIDE\'S SHAPER LAY IS A GUESS: "underside inseam: where on long curve 2 the knee end sits" and "underside inseam: where on long curve 2 the fork end sits" have no ink to be judged on — the plate\'s frame is proved on the topside figure and the underside is drawn as a separate figure outside it. Seeded from the same-edition Diagram 1\'s settled lay (Long Curve 2 face up, for this edition\'s narrower leg) rather than the 17th Diagram 3\'s lay, because the edition carries the leg. Which sibling should it follow?',
    'THE TOPSIDE\'S SHAPER STOPS 0.040in SHORT OF THE UNDERSIDE\'S SEWING CORNER AT THE FORK (both legs shaper-drawn here; bounded in test/draft/allowances.test.ts) — the trade\'s ease on that stretch, or should a shaper\'s last inch be eased onto the shared fork bearing?',
    'WHERE THE BACK SEAM LEAVES THE SEAT ANGLE LINE is the tailor\'s reading of the 17th edition\'s engraving, carried here: straight down the line until level with 2, then out to the fork through a waypoint 1¼in from 19 on the diagonal (`backDiagonal`, on a slider). This edition\'s plate has not been measured against that reading.',
    'THE SIDE SEAMS KEEP THE CONSTRUCTED RUN — the topside one hip aimed at its seat and fork points (`trouserPieces.ts#aimedHip`), the underside in three moves: no smooth chain of shaper lays fits this plate better, the plate is coarse (24 px/in), and the underside is drawn as a separate figure outside the frame, as with its leg.',
  ],
  figures: [...CPG19_PLEATED_SEAT_SEAM_FIGURES, ...CPG19_PLEATED_LEG_FIGURES],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftCpg19PleatedPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftCpg19PleatedAnnotations(draftCpg19PleatedTrousers(m).points),
  points: (m) => describePoints(CPG19_PLEATED_POINTS, draftCpg19PleatedTrousers(m).points),
  joins: (m): Joins => {
    const { points, seams } = draftCpg19PleatedPieces(m);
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
      // fishtail fork — so the waistline really does cross here. It comes out 10.0°
      // off square (on the open list), where the 17th's comes out square to 1.3°.
      seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['23'] },
    });
  },
};
