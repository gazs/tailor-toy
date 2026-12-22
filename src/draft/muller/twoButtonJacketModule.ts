/**
 * Müller's Single-Breasted Jacket with 2 Buttons, behind the `DraftModule`
 * interface.
 *
 * Pure composition, over the block's own five measures — this chapter draws on
 * the finished block of pp. 80–90 and takes no measure the block does not.
 *
 * **One declared figure, the collar's outer edge.** The nine that shape the
 * body are the block's, declared and swept **there**: they are one drawn shape
 * read once off fig. 12 on p. 89 and shared by both drafts, and offering them here
 * as well would give the tailor two sliders for one reading. The front's own edge
 * has no slider at all — it is traced off the book's vector rather than
 * constructed, and `twoButtonJacketSeams.ts#frontEdge` says why.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { mullerJacketEase } from './jacketPieces';
import { mullerJacketJoins } from './jacketJoins';
import {
  MULLER_TWO_BUTTON_EXAMPLE_MEASURES,
  MULLER_TWO_BUTTON_POINTS,
  draftMullerTwoButton,
  validateMullerJacket,
  type MullerJacketMeasures,
  type MullerTwoButtonPointId,
} from './twoButtonJacket';
import { MULLER_TWO_BUTTON_FIGURES } from './twoButtonJacketSeams';
import {
  draftMullerTwoButtonPieces,
  mullerTwoButtonCollarCheck,
  mullerTwoButtonLapelWidth,
} from './twoButtonJacketPieces';
import { draftMullerTwoButtonAnnotations } from './twoButtonJacketAnnotations';
import { mullerFrontGrainlinesByPiece } from './jacketAnnotations';
import { grainlinesToWorld } from '../annotations';

/** One drafted point, so a span reads in one line. */
const at = (m: MullerJacketMeasures, id: MullerTwoButtonPointId) => draftMullerTwoButton(m).points[id];

export const MULLER_TWO_BUTTON_JACKET_MODULE: DraftModule<MullerJacketMeasures> = {
  key: 'muller-two-button-jacket',
  name: 'S.B. Jacket with 2 Buttons (Müller)',
  units: 'cm',
  source: {
    book: 'muller',
    bookTitle: 'M. Müller & Sohn, Fundamentals Menswear',
    at: 'Front Variations: Single-Breasted Jacket with 2 Buttons, pp. 101–102',
    plate: 'docs/sources/muller/two-button-jacket/figure-p102.png',
  },
  note:
    'The German block cut as a two-button lounge: a cut-away front, a welt pocket with a flap, ' +
    'a chest pocket, a notched lapel mirrored over the break, and a collar drafted off it',
  fields: [
    { key: 'bodyHeight', label: 'Body height (Bh)', hint: 'cm. The block’s — the waistline, the hip line and the length all come off it' },
    { key: 'chest', label: 'Chest girth (Cg)', hint: 'cm. Six of the block’s ten auxiliary measures come off this one number' },
    { key: 'waist', label: 'Waist girth (Wg)', hint: 'cm. The abdomen width, and nothing else' },
    { key: 'hip', label: 'Hip girth (Hg)', hint: 'cm. Used once — step 8’s hip check on the block' },
    { key: 'sleeveLength', label: 'Sleeve length (Slg)', hint: 'cm. Unused by the body; the two-piece sleeve is drafted on it' },
  ],
  exampleMeasures: MULLER_TWO_BUTTON_EXAMPLE_MEASURES,
  validate: validateMullerJacket,
  figures: MULLER_TWO_BUTTON_FIGURES,
  // pp. 101-102 are in the book's vector half and both frames are proven from their
  // own construction lines at a dead-true 1:6, so on these pages a drawn distance IS
  // evidence — see the source README. Fig. 1 (p. 101) settles the pockets and the
  // button; figs. 2-4 (p. 102) the break, the lapel and the collar.
  drawn: [
    { label: 'the closing button above the waistline (2.5)', drafted: (m) => at(m, 'closingButton').y - at(m, 'waistCB').y, plate: 2.53 },
    { label: 'the overlap in front of the centre front (1.3)', drafted: (m) => at(m, 'overlapButton').x - at(m, 'closingButton').x, plate: 1.3 },
    { label: 'the two buttonholes apart (11.5)', drafted: (m) => at(m, 'closingButton').y - at(m, 'lowerButton').y, plate: 11.55 },
    { label: 'the chest pocket, along its own slant (11)', drafted: (m) => span(m, 'chestPocketCF', 'chestPocketBack'), plate: 10.89 },
    { label: 'the chest pocket, squared up (1″ standard)', drafted: (m) => at(m, 'chestPocketCFTop').y - at(m, 'chestPocketCF').y, plate: 2.81 },
    { label: 'the pocket flap, along the entry (16)', drafted: (m) => span(m, 'flapDartEnd', 'flapOuter'), plate: 16.01 },
    { label: 'the pocket flap, square to the entry (5.5)', drafted: (m) => span(m, 'flapDartEnd', 'flapDartBottom'), plate: 5.55 },
    { label: 'the cut-away’s foot, in from the centre front along the hem', drafted: (m) => span(m, 'cfHem', 'hemFront'), plate: 8 },
    { label: 'the lapel break, foot to top', drafted: (m) => span(m, 'lapelBreakFoot', 'lapelBreakTop'), plate: 46.09 },
    { label: 'the lapel width, square out at the 10 cm point (8.5)', drafted: (m) => mullerTwoButtonLapelWidth(m).drawnOn, plate: 8.5 },
    { label: '...and the same width as cut, the other side of the break', drafted: (m) => mullerTwoButtonLapelWidth(m).asCut, plate: 8.5 },
    { label: 'the gorge seam, lapel point to the break (4.5 above the 10)', drafted: (m) => span(m, 'lapelPoint', 'gorgePoint'), plate: 9.62 },
    { label: 'the lapel corner back along the gorge (4)', drafted: (m) => span(m, 'lapelPoint', 'lapelNotch'), plate: 4 },
    { label: 'the collar edge (3.7)', drafted: (m) => span(m, 'lapelNotch', 'collarTip'), plate: 3.7 },
    { label: 'the collar tip from the lapel point (4)', drafted: (m) => span(m, 'lapelPoint', 'collarTip'), plate: 4.05 },
    { label: 'the back neckline less 1, neck point to the extended break', drafted: (m) => span(m, 'frontNeck', 'collarBreakTop'), plate: 8.37 },
    { label: 'the collar roll plus stand, square off the break (3.7)', drafted: (m) => span(m, 'collarBreakTop', 'collarStand'), plate: 3.7 },
    { label: 'the collar’s centre back, stand plus back (6.3)', drafted: (m) => span(m, 'collarStand', 'collarOuter'), plate: 6.3 },
    { label: 'half chest, both paper gaps taken out (the block’s own 58.1)', drafted: (m) => mullerJacketEase(m).chestFinished / 2, plate: 58.1 },
    { label: 'half waist (the block’s own 50.5)', drafted: (m) => mullerJacketEase(m).waistFinished / 2, plate: 50.5 },
    { label: 'the neckline less the collar line (the book asks for about 1)', drafted: (m) => mullerTwoButtonCollarCheck(m).shorterBy, plate: 1 },
  ],
  open: [
    'EVERY CURVE ON THESE TWO PAGES IS "as shown in the illustration" — the cut-away, the gorge seamline and the whole collar shape. One is a declared figure and the slider: the collar’s OUTER edge, measured off fig. 4 in its own proven frame. The collar LINE needs none — the book pins both its ends, and what falls out sits 0.14 cm from the drawn line. The front edge is traced; see below.',
    'WHICH DEPTH THE COLLAR’S OUTER EDGE IS CARRIED AT. Fig. 4 draws it 0.34, 0.56, 0.46 and 0.13 cm off its chord at four knots; the figure is a depth, and it is carried at 0.46, the third knot, not at the fullest 0.56. The three-button front carries its own fullest knot, 0.59. Should this one be 0.56?',
    'THE FRONT EDGE IS TRACED, NOT CONSTRUCTED — `docs/sources/muller/two-button-jacket/front-edge.json`, lifted off fig. 4’s own stroked path. A construction cannot draw it: the round leaves the hem level and is nearly plumb 13 cm later and spends almost all of that turn in the first five centimetres, which a clothoid’s linear curvature ramp cannot do. The best single clothoid that builds without an inflection misses the drawn line by 0.84 cm. Traced, it lands on it. The cost is that it has no slider and nothing inside it responds to a measure — see `plateTrace.ts`.',
    'WHERE THE CUT-AWAY LEAVES THE HEM is not stated. Fig. 4 cuts the hem 8.00 cm back from the centre front along the hemline, which is round enough to look deliberate; drafted at 8, listed. It is one of the traced run’s three anchors, so moving it moves the whole cut-away with it.',
    'THE LOWER BUTTONHOLE is measured off the front-edge GUIDELINE here, 1.3 cm in from it, where the book measures 1.3 from the drawn cut-away. By that height the drawn edge has come 0.21 cm inside its own guideline, so this button stands further out than fig. 4’s (69.77 here, 69.42 drawn). A point cannot hang off a shape; if the 0.2 matters, say so and it can be placed on the finished edge instead.',
    'THE COLLAR’S CENTRE BACK is drafted at 14.3° off square to the lapel break. The book squares it off the COLLAR LINE — "Draw the centre back of the collar perpendicular to the collar line" — whose own shape it never states, so the two are one figure read from either end and this end is the one two points hang off. Read off fig. 4, whose drawn centre back measures 6.297 against the 6.3 the stand and the back add up to.',
    'THE LAPEL HAS NO NOTCH CUT INTO THE FRONT. Fig. 4 runs the front’s gorge dead straight from the lapel point past the corner to the neckline and draws the collar lying across it, so the V appears only when the two pieces are put together. `lapelNotchOut` is a named vertex on that straight run, not a turn in it.',
    'THE POCKET FLAP OVERRUNS THE FRONT by 3.8 cm of paper at its outer end — 1.8 of them garment, the other 2 being the block’s separation from the side panel. Fig. 1 draws exactly that. It is SHAPED like every other flap here: front corner rounded on fig. 1’s own 0.6 radius, back end kicked out a quarter inch at the bottom with its corner square. The page defers the shaping ("Shape the front corner of the pocket flap later according to the shape of the round front edge") and the tailor supplies the rule it was deferred to. Fig. 1 itself draws the flap flat and rounds the outer corner instead; the tailor settled it against the drawing, the kick being trade shaping that every flap takes. The flap’s drafted corner points are unmoved; only the drawing is shaped.',
    'THE CHEST POCKET’S SLANT is taken at the text’s 3 cm up the front pitch line. Fig. 1 draws the guideline landing on the front armhole notch instead, which is 2.925 — 0.075 cm apart, and the text wins on a figure.',
    'THE COLLAR OVERLAPS THE FRONT in the layout, because step 3 draws its corner onto the front pattern and step 4 builds it off the front’s own break. That is the drawing; it is not a paper gap to be closed.',
    'FIG. 1 AND THE BLOCK’S FIG. 12 DISAGREE ABOUT ONE POINT. Fig. 1 redraws pp. 80–90’s front whole and every point lands to within a millimetre except the DART’S BACK LEG AT THE POCKET: fig. 12 stops it 0.7 cm above the pocket entry, and figs. 1–4 stand it on the entry. The tailor settled it on the drawn piece for figs. 1–4, so the block draws the mouth as a wedge closing at the dart, fig. 12 on p. 89 is the odd one out, and two of the book’s own step-12 figures do not close on it. See the block’s own open list.',
    'THE BODY’S NINE SHAPE FIGURES are the block’s and are declared, swept and moved THERE, because they are one drawn shape shared by both drafts. The collar hangs off one of them: `collarBreakTop` is swung on the BACK NECKLINE’s length, so moving `backNeckDepth` on the block moves this collar. This draft takes that figure’s committed value, not the slider’s.',
    'THE FRONT’S GRAINLINE is "along the dart middle line" and the page gives it no ends, so it is drawn the whole drawn length of that line: from the front hemline, where the block squares the line off, up to the chest pocket’s centre, which is as far as this page extends it. The back’s and the side panel’s are the block’s two, on the block’s own reading.',
    'THE FOUR JOINS are the block’s, unchanged: shoulder, back side seam, front side seam, centre back. The COLLAR’s two seams — its gorge against the front’s, and its collar line against the neckline — are not modelled as joins; the book checks the second one by length instead, and `mullerTwoButtonCollarCheck` is that check.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftMullerTwoButtonPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftMullerTwoButtonAnnotations(draftMullerTwoButton(m).points),
  points: (m) => describePoints(MULLER_TWO_BUTTON_POINTS, draftMullerTwoButton(m).points),
  // The four seams this coat is assembled by are the block's, edge for edge — this
  // chapter changes only the front's outer edges, none of which is a join.
  joins: (m) => mullerJacketJoins(m),
  grainlines: (m) => grainlinesToWorld(mullerFrontGrainlinesByPiece(draftMullerTwoButton(m).points)),
  lapel: (m) => draftMullerTwoButtonPieces(m).lapel,
};

/** The straight-line distance between two drafted points. */
function span(m: MullerJacketMeasures, a: MullerTwoButtonPointId, b: MullerTwoButtonPointId): number {
  const p = draftMullerTwoButton(m).points;
  return Math.hypot(p[b].x - p[a].x, p[b].y - p[a].y);
}
