/**
 * Vincent and Iley's fly-front trousers behind the `DraftModule` interface: the declared
 * figures, the spans Diagram 7 draws, and what is still open for the tailor.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { dist } from '../../geom/vec';
import { joinSides, type Joins } from '../joins';
import { validate, type Measures } from '../measures';
import { sewingLinesOf } from '../allowances';
import { FISHTAIL_FORK, trouserFields, trouserJoins } from '../trouserModule';
import {
  VINCENT_LEG_FIGURES,
  draftVincentPieces,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './flyFrontTrouserPieces';
import { VINCENT_SEAT_SEAM_FIGURES } from './flyFrontSeatSeam';
import { VINCENT_EXAMPLE_MEASURES, VINCENT_POINTS, VINCENT_POINT_FIGURES, draftVincentTrousers, type VincentPointId } from './flyFrontTrousers';
import { draftVincentAnnotations } from './flyFrontTrouserAnnotations';

const pick = (m: Measures, id: VincentPointId) => draftVincentTrousers(m).points[id];
const span = (m: Measures, a: VincentPointId, b: VincentPointId): number => dist(pick(m, a), pick(m, b));

export const VINCENT_FLY_FRONT_TROUSERS_MODULE: DraftModule<Measures> = {
  key: 'vincent-fly-front-trousers',
  name: 'Fly-Front Trousers',
  source: {
    book: 'vincent',
    bookTitle: "A Beginner's First Course in Cutting, Part I (W. D. F. Vincent and J. T. Iley)",
    at: 'pp. 2–6, Diagrams 1–7',
    plate: 'docs/sources/vincent/fly-front-trousers/plate-p5.png',
  },
  note: 'The T&C Elementary Class trouser: a centre-line system by CPG\'s author — grown-on top, fishtail back, hollowed bottom, side pockets',
  fields: trouserFields({
    seat: 'Seat measure — taken "about 3 inches above the level of the fork" (p. 2). The scale is half of this',
    bottom: 'Finished bottom width. The topside is drafted a quarter less ¼in, the underside 1½in wider',
  }),
  exampleMeasures: VINCENT_EXAMPLE_MEASURES,
  validate,
  figures: [...VINCENT_POINT_FIGURES, ...VINCENT_SEAT_SEAM_FIGURES, ...VINCENT_LEG_FIGURES],
  // Through `plate-p5-frame.json`, proved off Diagram 7's construction lines: heights true
  // to 0.06in, the centre line engraved ¼in toward the side. Nothing asserts on these.
  drawn: [
    { label: 'E → W, the seat angle, "one-fourth of the seat"', drafted: (m) => span(m, 'E', 'W'), plate: 8.73 },
    { label: '7 → 2, the topside\'s seat, "9 inches in this case"', drafted: (m) => span(m, '7', '2'), plate: 8.97 },
    { label: '3 → 4, half-seat plus 2 less 7 → 2', drafted: (m) => span(m, '3', '4'), plate: 11.05 },
    { label: '5 → 6, half-waist plus 1 less J → L (drawn to the side seam)', drafted: (m) => span(m, '5', '6'), plate: 9.6 },
    { label: 'G → O, the knee', drafted: (m) => span(m, 'G', 'O'), plate: 9.15 },
    { label: 'E → T, "invariably one-eighth of the seat"', drafted: (m) => span(m, 'E', 'T'), plate: 4.6 },
    { label: 'the seat-measure level above the seat line, Lesson 5\'s "about one-twelfth of seat"', drafted: (m) => pick(m, '7').y, plate: 3.65 },
  ],
  open: [
    'WHERE 5 IS ON THE SEAT SEAM. The page applies the topside\'s waist "on seat-seam at point 5" and never places 5. It is put where the tape from it, 8½in squared off the seam, lands 6 level with L, so the waist points of the two pieces are sewn to each other: 12.69in above the seat line at the worked measures. Diagram 7 draws 5 about ½in higher up the seam, and its tape meeting the underside side seam about at the waist level (9.5–9.9in up, J at 10).',
    'WHICH WAY 3→4 AND 5→6 RUN. "Measure across to 4", "measure to 6": no direction. Both are squared off the seat seam toward the side, as Diagram 7 draws them and Diagram 16 draws its C→D, each within a few degrees.',
    'WHERE ALONG THE ARC THE UNDERSIDE\'S SIDE-SEAM CORNER IS. "Sweeping from M, to where we registered size of waist" fixes its height: the arc about O through M. Where along it, the page does not say. It is put on the line up from 6 parallel to L→M, so the underside\'s 2in above its waist is the topside\'s, the two being sewn — 6.78in out at the worked measures. Diagram 7 draws the underside side seam plumb above 6 instead, which would put it at 6.29.',
    'DIAGRAM 7 DRAWS THE UNDERSIDE\'S WAIST ABOUT AN INCH FULLER, AND ITS SEAT NOT. Drafted, 6 is 6.29in out from the centre line; Diagram 7 draws the underside side seam plumb at about 7.5 from its corner to below 6, and the tape from 5 about 9.6in to it, against the 8½ the waist arithmetic gives. At 4 the two agree: drafted 7.44, drawn about 7.35, and 3→4 is drawn 11.05 against 11. The draft keeps the arithmetic, so its underside side seam swings out 1.4in from 6 to 4 where the plate\'s runs nearly straight. Is the underside meant fuller at the waist than half plus 1, or 5→6 measured some other way?',
    'THE TOP OF THE SEAT SEAM IS ½IN ABOVE X. "X to Y is 2 inches, and square up to Z, 1½in., and shape as I have illustrated." Diagram 7 runs the seat seam on 0.55in past X before the edge turns back to Z; the slider "underside: the top of the seat seam above X" holds ½in. At 0 the edge runs X→Z, as CPG Diagram 1 runs its 22→27.',
    'THE TOPSIDE\'S SEAT IS MEASURED BETWEEN THE FLY LINE AND THE SIDE LINE, ¹⁄₁₂ seat up (Lesson 5). That gives ¼ seat, the page\'s "9 inches in this case" exactly, and Diagram 7 draws both edges on those lines at that height. On the drafted edges at that height the topside runs from the curving front to 5.90 on the side, so measuring the edges instead moves 4 by the difference. Which did the cutter measure?',
    'THE TEXT SAYS "POINT 1 TO 2"; Diagram 7 letters the front end 7. The text\'s 1 is already the fork point on the bisector. Read as a misprint for 7.',
    'E→T: THE SWEEP AND THE EIGHTH AGREE ONLY AT A 36 SEAT. T is drafted 1½in round the arc from F, which puts it ⅛ seat from E at the worked measures (4.49in). At other seats they part, ¹⁄₁₂ seat + 1½ against ⅛ seat — at a 42 seat by ¼in. Lesson 5 offers both, "or, if preferred". The sweep is drafted; is "invariably one-eighth" the rule and the 1½ its value at 36? With the easy fit\'s ¼in at F (not taken) E→T comes to 4¾.',
    'HOW MUCH OF THE DRAWN HUMP EACH HALF OF THE CROTCH RUN CARRIES. The sliders "seat: how much of the drawn hump" and "fly: how much of the drawn hump" sit at 1, the shared default. On the diagonal from E the drafted seat seam crosses at 3 1/16in, Diagram 7 at 3.08, so the plate is matched without asking. The fly crosses at 1¾, through 1 as the text puts it; Diagram 7 draws its fly 2.19 out on that diagonal. Both are measured from E, the fly line on the seat line.',
    'WHERE THE SEAT SEAM LEAVES THE F–W LINE: 3½in above the seat line, read off Diagram 7 (slider "underside: where the seat seam leaves the F–W line"). The page says only "curve out to T".',
    'THE HOLLOWS BELOW THE KNEE COME OUT SHALLOWER THAN DIAGRAM 7 DRAWS THEM. O→P leaves the knee on N→O\'s ruled line and runs out flat at P: 0.32in deep at the worked measures, drawn 0.46 ("slightly hollowed"). U→V runs out flat at V and arrives at U on the stick\'s bearing: 0.16in, drawn 0.29 ("a nice spring towards V"). Neither is a slider; a stated depth would not build on a figure whose knee and bottom leave no hollow. Deeper?',
    'THE TROUSER STICK ABOVE THE KNEE, T→U, is CPG Diagram 1\'s lay (sliders "underside leg seam: where on long curve 2 the knee end sits" and "underside leg seam: where on long curve 2 the fork end sits"), not scored against this plate.',
    'THE UNDERSIDE SIDE SEAM MEETS THE TOPSIDE\'S HALF-WAY TO THE KNEE, as stated, 7in below the seat line at the worked measures. Diagram 7 merges the two about 4½in below, tangentially.',
    'NO FISH. "If the waist is small in proportion to the seat measure, as 30 waist 36 seat, we add 2 inches over and take the surplus out in a waist cut from the undersides." Not drafted: 32/36 is not small in proportion, and the page gives neither where the fish goes nor at what waist it starts.',
    'THE DRESS IS MARKED, NOT CUT: R ¾in in from F, the low end of "from ¾in. to 1 inch", right topside only. Diagrams 5–7 also letter an S on the dress curve beside 1, which no text names.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftVincentPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftVincentAnnotations(draftVincentTrousers(m).points),
  points: (m) => describePoints(VINCENT_POINTS, draftVincentTrousers(m).points),
  joins: (m): Joins => {
    const { points, seams } = draftVincentPieces(m);
    return trouserJoins({
      inseam: { sides: joinSides(inseamEdges(points, seams)), toward: points['M'] },
      sideSeam: { sides: sideSeamJoinSides(points, seams), toward: points['K'], crossing: waistCrossingEdges(points, seams) },
      // K to M is level and the fly arrives plumb at K, so the waistline crosses square.
      flySeam: { sides: flySeamJoinSides(points, seams), toward: points['M'] },
      // Sewn up to seamTop; the fishtail forks above it.
      seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['sideTop'], crossingEdge: FISHTAIL_FORK },
    });
  },
};
