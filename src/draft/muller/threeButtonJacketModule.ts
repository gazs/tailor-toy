/**
 * Müller's Single-Breasted Jacket with 3 Buttons, behind the `DraftModule` interface.
 *
 * Pure composition, over the block's own five measures — this page draws on the finished
 * block of pp. 80–90 and takes no measure the block does not.
 *
 * **One declared figure, the collar's outer edge.** The nine that shape the body are the
 * block's, declared and swept **there**: they are one drawn shape read once off fig. 12 on
 * p. 89 and shared by every draft over that block, and offering them here as well would
 * give the tailor two sliders for one reading. The front's own edge has no slider at all —
 * it is traced off the book's vector rather than constructed, and
 * `threeButtonJacketSeams.ts#frontEdge` says why.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { mullerJacketEase } from './jacketPieces';
import { mullerJacketJoins } from './jacketJoins';
import {
  MULLER_THREE_BUTTON_EXAMPLE_MEASURES,
  MULLER_THREE_BUTTON_POINTS,
  draftMullerThreeButton,
  validateMullerJacket,
  type MullerJacketMeasures,
  type MullerThreeButtonPointId,
} from './threeButtonJacket';
import { MULLER_THREE_BUTTON_FIGURES } from './threeButtonJacketSeams';
import {
  draftMullerThreeButtonPieces,
  mullerThreeButtonCollarCheck,
  mullerThreeButtonCutawayAtHip,
  mullerThreeButtonLapelWidth,
  mullerThreeButtonUpperOverlap,
} from './threeButtonJacketPieces';
import { draftMullerThreeButtonAnnotations } from './threeButtonJacketAnnotations';
import { mullerFrontGrainlinesByPiece } from './jacketAnnotations';
import { grainlinesToWorld } from '../annotations';

/** One drafted point, so a span reads in one line. */
const at = (m: MullerJacketMeasures, id: MullerThreeButtonPointId) => draftMullerThreeButton(m).points[id];

export const MULLER_THREE_BUTTON_JACKET_MODULE: DraftModule<MullerJacketMeasures> = {
  key: 'muller-three-button-jacket',
  name: 'S.B. Jacket with 3 Buttons (Müller)',
  units: 'cm',
  source: {
    book: 'muller',
    bookTitle: 'M. Müller & Sohn, Fundamentals Menswear',
    at: 'Front Variations: Single-Breasted Jacket with 3 Buttons, p. 103',
    plate: 'docs/sources/muller/three-button-jacket/figure-p103.png',
  },
  note:
    'The German block cut as a three-button lounge: a cut-away front breaking twelve and a half ' +
    'centimetres above the closing button, a Frankfurt pocket, a chest welt, a notched lapel ' +
    'mirrored over the break, and a collar drafted off it',
  fields: [
    { key: 'bodyHeight', label: 'Body height (Bh)', hint: 'cm. The block’s — the waistline, the hip line and the length all come off it' },
    { key: 'chest', label: 'Chest girth (Cg)', hint: 'cm. Six of the block’s ten auxiliary measures come off this one number' },
    { key: 'waist', label: 'Waist girth (Wg)', hint: 'cm. The abdomen width, and nothing else' },
    { key: 'hip', label: 'Hip girth (Hg)', hint: 'cm. Used once — step 8’s hip check on the block' },
    { key: 'sleeveLength', label: 'Sleeve length (Slg)', hint: 'cm. Unused by the body; the two-piece sleeve is drafted on it' },
  ],
  exampleMeasures: MULLER_THREE_BUTTON_EXAMPLE_MEASURES,
  validate: validateMullerJacket,
  figures: MULLER_THREE_BUTTON_FIGURES,
  // p. 103 is in the book's vector half and its frame is proven from fig. 1's own
  // construction lines at a dead-true 1:6, so on this page a drawn distance IS evidence —
  // see the source README. Every `plate` below was measured in that frame.
  drawn: [
    { label: 'the closing button above the waistline (2.5)', drafted: (m) => at(m, 'closingButton').y - at(m, 'waistCB').y, plate: 2.5 },
    { label: 'the overlap in front of the centre front (1.3)', drafted: (m) => at(m, 'overlapButton').x - at(m, 'closingButton').x, plate: 1.3 },
    { label: 'the upper button above the closing one (11.5)', drafted: (m) => at(m, 'upperButton').y - at(m, 'closingButton').y, plate: 11.51 },
    { label: 'the lower button below the closing one (11.5)', drafted: (m) => at(m, 'closingButton').y - at(m, 'lowerButton').y, plate: 11.5 },
    { label: 'the overlap at the upper buttonhole (the page: not over 1.6–1.8)', drafted: (m) => mullerThreeButtonUpperOverlap(m), plate: 1.77 },
    { label: 'the cut-away’s foot, in from the centre front along the hem (approx. 8)', drafted: (m) => span(m, 'cfHem', 'hemFront'), plate: 8 },
    { label: 'the cut-away behind the centre front at the hip line (approx. 1)', drafted: (m) => mullerThreeButtonCutawayAtHip(m), plate: 1.15 },
    { label: 'the chest welt, along its own slant (11)', drafted: (m) => span(m, 'chestPocketCF', 'chestPocketBack'), plate: 11 },
    { label: 'the chest welt, squared up (1″ standard)', drafted: (m) => at(m, 'chestPocketCFTop').y - at(m, 'chestPocketCF').y, plate: 2.8 },
    { label: 'the pocket flap, along the entry (16)', drafted: (m) => span(m, 'flapDartEnd', 'flapOuter'), plate: 16 },
    { label: 'the pocket flap, square to the entry (5.5)', drafted: (m) => span(m, 'flapDartEnd', 'flapDartBottom'), plate: 5.5 },
    { label: 'the lapel break, foot to top', drafted: (m) => span(m, 'lapelBreakFoot', 'lapelBreakTop'), plate: 35.19 },
    { label: 'the lapel width, square out at the 10 cm point (8)', drafted: (m) => mullerThreeButtonLapelWidth(m).drawnOn, plate: 7.99 },
    { label: '...and the same width as cut, the other side of the break', drafted: (m) => mullerThreeButtonLapelWidth(m).asCut, plate: 7.99 },
    { label: 'the gorge seam, lapel point to the break (4.5 above the 10)', drafted: (m) => span(m, 'lapelPoint', 'gorgePoint'), plate: 9.16 },
    { label: 'the lapel corner back along the gorge (3.8)', drafted: (m) => span(m, 'lapelPoint', 'lapelNotch'), plate: 3.8 },
    { label: 'the collar edge (3.5)', drafted: (m) => span(m, 'lapelNotch', 'collarTip'), plate: 3.49 },
    { label: 'the collar tip from the lapel point (4)', drafted: (m) => span(m, 'lapelPoint', 'collarTip'), plate: 4 },
    { label: 'the back neckline less 1, neck point to the extended break', drafted: (m) => span(m, 'frontNeck', 'collarBreakTop'), plate: 8.4 },
    { label: 'the collar roll plus stand, square off the break (4)', drafted: (m) => span(m, 'collarBreakTop', 'collarStand'), plate: 3.99 },
    { label: 'the collar’s centre back, stand plus back (6.3)', drafted: (m) => span(m, 'collarStand', 'collarOuter'), plate: 6.3 },
    { label: 'half chest, both paper gaps taken out (the block’s own 58.1)', drafted: (m) => mullerJacketEase(m).chestFinished / 2, plate: 58.1 },
    { label: 'half waist (the block’s own 50.5)', drafted: (m) => mullerJacketEase(m).waistFinished / 2, plate: 50.5 },
    { label: 'the neckline less the collar line (the page asks for about 1)', drafted: (m) => mullerThreeButtonCollarCheck(m).shorterBy, plate: 1 },
  ],
  open: [
    'THE OVERLAP AT THE UPPER BUTTONHOLE is a reading, not a construction. p. 103 states it as a ceiling — "The overlap should not exceed 1.6 – 1.8 cm at the upper buttonhole" — and fig. 1 draws 1.77, which is what `UPPER_BUTTON_OVERLAP` takes. It matters because it is the top of the front edge: over the twelve and a half centimetres between the closing button and the lapel break the drawn cut-away LEAVES its own guideline (fig. 1’s guideline carried on gives 2.06, this draft’s 1.97), and the break’s foot, the upper buttonhole, the whole lapel and the collar all hang off where the edge is up there. If the tailor wants 1.6 or 1.8 instead, that is one number.',
    'EVERY CURVE ON THIS PAGE IS "as shown in the illustration" — the cut-away, the gorge seamline and the whole collar shape. One is a declared figure and the slider: the collar’s OUTER edge, measured off fig. 1 in its own proven frame, which comes out at 0.589 off its chord against the drawing’s 0.591. The collar LINE needs none — the page pins both its ends, in the same sentence pp. 101–102 use — but what falls out is FLATTER than the drawing: 0.26 off its own chord where fig. 1 draws 0.43, and within 0.19 of the drawn line over its whole length. pp. 101–102’s collar line is flatter than its own drawing by the same proportion (0.20 against 0.32), and a depth figure was tried there in place of the arrival tangent: with that tangent fixed the clothoid family cannot reach any stated depth at all. The front edge is traced; see below.',
    'THE FRONT EDGE IS TRACED, NOT CONSTRUCTED — `docs/sources/muller/three-button-jacket/front-edge.json`, lifted off fig. 1’s own stroked path, on four anchors that are all drafted points. pp. 101–102’s edge was tried as a construction first and the shaper refused it: the round leaves the hem level and is nearly plumb 13 cm later and spends almost all of that turn in the first five centimetres, which a clothoid’s linear curvature ramp cannot do. The cost is that it has no slider and nothing inside it responds to a measure — see `plateTrace.ts`.',
    'THE LOWER BUTTONHOLE is measured off the front-edge GUIDELINE here, 1.3 cm in from it, where the page measures 1.3 from the drawn cut-away. By that height the drawn edge has come 0.29 cm inside its own guideline, so this button stands that much further out than fig. 1’s. A point cannot hang off a shape; if the 0.3 matters, say so and it can be placed on the finished edge instead. The UPPER buttonhole does not have the problem — it hangs off `upperOverlap`, which is on the edge.',
    'THE COLLAR’S CENTRE BACK is drafted at 15.25° off square to the lapel break. The page squares it off the COLLAR LINE — "Draw the centre back of the collar perpendicular to the collar line" — whose own shape it never states, so the two are one figure read from either end and this end is the one two points hang off. Read off fig. 1, whose drawn centre back measures 6.297 against the 6.3 the stand and the back add up to.',
    'THE LAPEL HAS NO NOTCH CUT INTO THE FRONT. Fig. 1 runs the front’s gorge dead straight from the lapel point past the corner to the neckline and draws the collar lying across it, so the V appears only when the two pieces are put together. `lapelNotchOut` is a named vertex on that straight run, not a turn in it.',
    'THE POCKET FLAP IS SHAPED like every other flap here: the front corner rounded on fig. 1’s own radius of about 0.6, the back end kicked out a quarter inch at the bottom with its corner square. pp. 101–102 defer the shaping ("Shape the front corner of the pocket flap later according to the shape of the round front edge") and the tailor gives the rule it was deferred to — rounded on a single-breasted front, squarer on a double-breasted one, and the back kicked either way. Fig. 1 draws the flap flat and rounds the outer corner instead; the tailor settled it against the drawing, the kick being trade shaping every flap takes. The flap is still CUT as the plain 5.5 × 16 the dimensions give, as that draft’s is: only the drawing is shaped. It overruns the front’s side seam by 3.8 cm of paper (1.8 of garment), which fig. 1 draws.',
    'THE PAGE CALLS THE HIP POCKET A "FRANKFURT POCKET" and the chest one "the welt pocket", and dimensions neither in the running text. Both are read off fig. 1, and both come out at pp. 101–102’s figures to a hundredth — 11 × 2.8 on a 3 cm slant, and a flap 5.5 × 16 ending 1 cm beside the dart. Fig. 1 also draws a line 0.5 cm below the pocket entry, from the flap’s dart end to the front’s side seam, which pp. 101–102’s fig. 1 draws too and neither draft models.',
    'THE COLLAR OVERLAPS THE FRONT in the layout, because the lapel’s corner is drawn onto the front pattern and the collar is built off the front’s own break. That is the drawing; it is not a paper gap to be closed.',
    'THE BODY’S NINE SHAPE FIGURES are the block’s and are declared, swept and moved THERE, because they are one drawn shape shared by every draft over that block. The collar hangs off one of them: `collarBreakTop` is swung on the BACK NECKLINE’s length, so moving `backNeckDepth` on the block moves this collar. This draft takes that figure’s committed value, not the slider’s.',
    'THE FRONT’S GRAINLINE is "along the dart middle line" and the page gives it no ends, so it is drawn the whole drawn length of that line: from the front hemline, where the block squares the line off, up to the chest welt’s centre, which is as far as this page extends it. The back’s and the side panel’s are the block’s two, on the block’s own reading.',
    'THE FOUR JOINS are the block’s, unchanged: shoulder, back side seam, front side seam, centre back. The COLLAR’s two seams — its gorge against the front’s, and its collar line against the neckline — are not modelled as joins; the page checks the second one by length instead, and `mullerThreeButtonCollarCheck` is that check.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftMullerThreeButtonPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftMullerThreeButtonAnnotations(draftMullerThreeButton(m).points),
  points: (m) => describePoints(MULLER_THREE_BUTTON_POINTS, draftMullerThreeButton(m).points),
  // The four seams this coat is assembled by are the block's, edge for edge — this page
  // changes only the front's outer edges, none of which is a join.
  joins: (m) => mullerJacketJoins(m),
  grainlines: (m) => grainlinesToWorld(mullerFrontGrainlinesByPiece(draftMullerThreeButton(m).points)),
  lapel: (m) => draftMullerThreeButtonPieces(m).lapel,
};

/** The straight-line distance between two drafted points. */
function span(m: MullerJacketMeasures, a: MullerThreeButtonPointId, b: MullerThreeButtonPointId): number {
  const p = draftMullerThreeButton(m).points;
  return Math.hypot(p[b].x - p[a].x, p[b].y - p[a].y);
}
