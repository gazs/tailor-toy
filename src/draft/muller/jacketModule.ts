/**
 * The Müller Basic Suit Jacket Block for Normal Sizes, behind the `DraftModule`
 * interface.
 *
 * Pure composition, like every other module here. What it does not share with
 * its five Müller siblings: it is the first **coat** from that book, so it is the
 * first with three body pieces, and its measures are the jacket chart's five —
 * the waistcoat's three plus the hip girth and the sleeve length.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import {
  BACK_NECK_DEPTH,
  BACK_SCYE_HOLLOW,
  FRONT_SCYE_BEARING,
  FRONT_NECK_DEPTH,
  FRONT_WAIST_SUPPRESSION,
  MULLER_JACKET_EXAMPLE_MEASURES,
  MULLER_JACKET_POINTS,
  SIDE_PANEL_BACK_BEARING,
  SIDE_PANEL_SCYE_BEARING,
  SIDE_PANEL_SCYE_DIP,
  SIDE_PANEL_SCYE_DIP_BACK,
  draftMullerJacket,
  validateMullerJacket,
  type MullerJacketMeasures,
} from './basicJacket';
import { draftMullerJacketPieces, mullerJacketEase } from './jacketPieces';
import { mullerJacketJoins } from './jacketJoins';
import { draftMullerJacketAnnotations, mullerJacketGrainlinesByPiece } from './jacketAnnotations';
import { grainlinesToWorld } from '../annotations';

export const MULLER_JACKET_MODULE: DraftModule<MullerJacketMeasures> = {
  key: 'muller-basic-jacket',
  name: 'Basic Suit Jacket Block (Müller)',
  units: 'cm',
  source: {
    book: 'muller',
    bookTitle: 'M. Müller & Sohn, Fundamentals Menswear',
    at: 'Basic Suit Jacket Block for Normal Sizes, pp. 80–90',
    plate: 'docs/sources/muller/jacket/figure-p89.png',
  },
  note: 'The German system’s suit jacket — metric, net, size 50, three body pieces with two deliberate paper gaps between them',
  fields: [
    { key: 'bodyHeight', label: 'Body height (Bh)', hint: 'cm. The waistline, the hip line and the length all come off it' },
    { key: 'chest', label: 'Chest girth (Cg)', hint: 'cm. Six of the ten auxiliary measures come off this one number' },
    { key: 'waist', label: 'Waist girth (Wg)', hint: 'cm. The abdomen width, and nothing else' },
    { key: 'hip', label: 'Hip girth (Hg)', hint: 'cm. Used once — step 8’s hip check, which places the front side seam' },
    { key: 'sleeveLength', label: 'Sleeve length (Slg)', hint: 'cm. Unused by the body block; the two-piece sleeve is drafted on it' },
  ],
  exampleMeasures: MULLER_JACKET_EXAMPLE_MEASURES,
  validate: validateMullerJacket,
  figures: [
    FRONT_NECK_DEPTH,
    BACK_NECK_DEPTH,
    SIDE_PANEL_SCYE_DIP,
    SIDE_PANEL_SCYE_DIP_BACK,
    SIDE_PANEL_SCYE_BEARING,
    FRONT_WAIST_SUPPRESSION,
    SIDE_PANEL_BACK_BEARING,
    BACK_SCYE_HOLLOW,
    FRONT_SCYE_BEARING,
  ],
  open: [
    'THE CHART CONTRADICTS ITS OWN FORMULAS TWICE. It prints Bwl 46.0 against "= 1/4 body height" (which is 44.3, what every figure labels) and Sd 25.0 against "= 1/8 Cg + 12 to 12.5" with Ad 26.8 = "Sd + 2 to 2.5" beside it (which only closes from 24.6, again what every figure labels). Both are the waistcoat chapter’s values. Carried per the formulas and per the figures.',
    'Step 2 says "measure the SCYE width from the centre back to the left … (=back width line)". The line it describes is labelled "back width (Bw) 20.8" in that figure and every one after it; the scye width is 15.7. Read as the back width. Figs. 8 and 9 carry the mirror slip on the same pair of names — they label the chest-line span "Sd + 3 = 18.7", and Sd + 3 is 27.6 where Sw + 3 is 18.7.',
    'The 8 cm gap between the back and the side panel comes from fig. 6’s label. The text says only "Mark a gap between the back and the side panel on the chest line" — no figure at all.',
    'The back neckline’s arrival angle (35°) is carried over from the waistcoat chapter, which drew the same neck and had it traced. This chapter says only "Make sure that the neckline curve is not too shallow." A point hangs off it — the 1 cm extension runs along it.',
    'The middle line’s rotation, "1 – 1.5 cm to the right depending on the figure and the required front length", is carried at 1.1 measured at the shoulder line. The book’s own sentence says it is a fitting adjustment, so it is the figure most likely to want moving.',
    '"Lower the seamline 0.5 cm at the armhole" is taken as straight down. The book gives no direction; the guideline is nearly level there, so the difference against a perpendicular drop is under a millimetre.',
    '"Mark the same length plus 1-1.5 cm at the centre front" is carried at 1.25, the middle — the book gives no rule for moving inside it. Fig. 12 puts its hemline 1.37 below the transfer at the centre front, so the drawing is nearer the top of the range; 0.12 cm, and it tilts the whole front hemline and the dart with it.',
    'Step 9 says "transfer the back shoulder width minus 0.5 cm to 1 cm" and figs. 9 and 10 both label the same transfer "minus 0 cm to 0.3 cm". Read at the TEXT’s 0.75, which is also what fig. 12 draws — its front shoulder point lands within half a millimetre. The figure label is unexplained.',
    'WHERE THE POCKET MOUTH STOPS IS TRACED, not stated. "Measure the pocket entry and lengthen the upper line to the right" presumes the entry already has a length, and the running text never says what ends it — the 6.5 point only places it, and the 2-cm guideline is a further 2 cm out again. Fig. 12 runs the entry 0.85 cm past the front pitch line (0.74 and 0.94 measured in the native raster off the two corners, 0.89 and 0.88 in the committed frame), and the opening is still that same length transferred. Two things close on it together: an equal mouth and the fullness fig. 12 draws in the seam above the pocket. Step 12’s half waist comes to 50.43 on it against the printed 50.5 — a residual the tailor has settled, below.',
    'THE NINE SHAPE FIGURES ARE NOT THE BOOK’S — it says "as shown in the illustration" for every curve in the chapter. Six are the tailor’s own, one is the bearing the front armhole arrives at the chest line on (added after he called that run wonky), and all nine are sliders; fig. 12 is quoted beside each where it has anything to say.',
    'The side panel’s armhole is the one run in this draft settled by a TRACE rather than by an argument: `docs/sources/muller/jacket/clicked-the-seam.json`, the tailor’s own clicks. The drafted run passes within 0.7 mm of every one, and fig. 12’s native ink agrees with the clicks to under a millimetre.',
    'The deeper side panel armhole is a longer one: Ac comes out 55.33 where the book prints 55.0. The SLEEVE is drafted off Ac, so its two back cap corners land 6.36 apart where fig. 6 of the sleeve chapter draws 6.2. Cap ease is 8.5 %, inside the book’s 7–10 % bespoke, and the sleeve’s two hindarms differ by 0.14.',
    'THE POCKET MOUTH IS A WEDGE, not a parallel slit. "Measure 0.7 cm from the pocket entry upwards along the front pitch line" places a POINT, and "draw the pocket opening from this point to the right dart leg" runs the opening from it to the dart — so the mouth is 0.7 wide at the pitch line, nothing at the dart and 0.9 at its outer end, and BOTH dart legs stand on the entry. Raising the whole opening 0.7 instead leaves a tongue of cloth 1.5 by 0.7 hanging under the dart; figs. 1 and 4 of pp. 101-102 draw the wedge. docs/mistakes.md §39.',
    'TWO OF THE BOOK’S OWN CHECKS DO NOT CLOSE ON THE WEDGE, and the tailor has SETTLED that neither figure moves for them. Step 12’s half waist is 50.43 against the printed 50.5, and the front’s back edge is 0.18 cm shorter than the side panel’s front edge it is sewn to; both follow from the mouth’s outer corner standing 0.2 cm higher than a parallel slit puts it. Closing the seam pair would want FRONT_HEM_DROP at about 0.88 where fig. 12 dimensions 0.7 twice, and restoring the half waist would want FRONT_WAIST_SUPPRESSION down at 0.835, away from the 0.97 to 1.17 the same figure draws — so both stay where the book draws them and these two are residuals, recorded rather than open.',
    'The front’s hem hangs 0.7 cm below the hemline, and only fig. 12 says so — two dashed arrows springing from the hemline and pointing down, labelled "0.7 pocket opening" and "0.7", with the outline drawn 0.69 below at both stations. A figure label like "gap 8"; the running text has no sentence for it. It is the pocket’s own intake given back as length, and neither the side panel nor the back is dropped.',
    'The side panel’s back edge runs straight from the waist to the hem where the back’s own side seam has a corner at the hip line. The book draws the back’s corner; it does not say what the side panel does there.',
    'WHERE THE GRAINLINES START AND STOP IS THIS REPO’S. Step 12 gives each a direction and nothing else — "along the lower part of the centre back and perpendicular to the hem on the side panel pattern" — so the back’s is drawn as the centre back seam’s straight lower part, waist to hem, and the side panel’s square to its hem at the MIDDLE of that hem, up to the waistline. Fig. 12 draws the side panel’s a quarter of a centimetre behind that midpoint and runs it about 2 cm past the waistline; on the back it draws no line at all, only an arrowhead on the centre back where this draft’s seam passes. Each is drawn here with that arrowhead, which on the back is the only mark the piece carries — its line lies ON the centre back seam. THE FRONT HAS NO GRAINLINE HERE: this page marks none, and the sentence that marks one is on pp. 101-103, whose drafts draw it along the dart middle line.',
  ],
  drawn: [
    {
      label: 'chest line to waistline (Bwl − Sd, 19.7 by the chart)',
      drafted: (m) => draftMullerJacket(m).d.backWaistLength - draftMullerJacket(m).d.scyeDepth,
      plate: 19.67,
    },
    {
      label: 'waistline to hip line (Hd 22.2)',
      drafted: (m) => draftMullerJacket(m).d.hipDepth,
      plate: 22.22,
    },
    {
      label: 'centre back seam to the back width line, on the chest line (Bw 20.8)',
      drafted: (m) => draftMullerJacket(m).d.backWidth,
      plate: 20.79,
    },
    {
      label: 'the back width line to the side panel’s back edge, on the chest line (the gap, 8)',
      drafted: (m) => {
        const { points: p } = draftMullerJacket(m);
        return p.sidePanelBackChest.x - p.bwChest.x;
      },
      plate: 7.99,
    },
    {
      label: 'the side panel’s back edge to the front pitch line, on the chest line (Sw + 3 = 18.7)',
      drafted: (m) => draftMullerJacket(m).d.scyeWidth + 3,
      plate: 18.67,
    },
    {
      label: 'the front pitch line to the centre front, on the chest line (Cw 21.3)',
      drafted: (m) => draftMullerJacket(m).d.chestWidth,
      plate: 21.32,
    },
    {
      label: 'the centre back at the waist, off the baseline (guideline + 0.8)',
      drafted: (m) => draftMullerJacket(m).points.cbWaist.x,
      plate: 3.1,
    },
    {
      label: 'the front’s side seam at the hip, off the front pitch line (2)',
      drafted: (m) => {
        const { points: p } = draftMullerJacket(m);
        return p.frontPitchHip.x - p.frontSideHip.x;
      },
      plate: 1.9,
    },
    {
      label: 'the hemline at the side panel’s front corner, below the waistline',
      drafted: (m) => {
        const { points: p } = draftMullerJacket(m);
        return p.waistCB.y - p.sidePanelFrontHem.y;
      },
      plate: 32.58,
    },
    {
      label: 'the front’s own hem at the same corner (the hemline plus the 0.7 pocket intake)',
      drafted: (m) => {
        const { points: p } = draftMullerJacket(m);
        return p.waistCB.y - p.frontSideHem.y;
      },
      plate: 33.35,
    },
    {
      label: 'half chest, both paper gaps taken out (the book’s own 58.1)',
      drafted: (m) => mullerJacketEase(m).chestFinished / 2,
      plate: 58.1,
    },
    {
      label: 'half waist (the book’s own 50.5)',
      drafted: (m) => mullerJacketEase(m).waistFinished / 2,
      plate: 50.5,
    },
    {
      label: 'half hip (the book’s own 55.8)',
      drafted: (m) => mullerJacketEase(m).hipFinished / 2,
      plate: 55.8,
    },
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftMullerJacketPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftMullerJacketAnnotations(draftMullerJacket(m).points),
  points: (m) => describePoints(MULLER_JACKET_POINTS, draftMullerJacket(m).points),
  joins: (m) => mullerJacketJoins(m),
  grainlines: (m) => grainlinesToWorld(mullerJacketGrainlinesByPiece(draftMullerJacket(m).points)),
};
