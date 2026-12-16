/**
 * The Müller Basic Two-Piece Sleeve Block, behind the `DraftModule` interface.
 *
 * It takes the **jacket's** measures type, unchanged, because it is the jacket's
 * sleeve — the same arrangement `mtoc/sleeveModule.ts` has with its coat, and for
 * the same reason. Only the sleeve length does any work here directly; everything
 * else is measured on the coat's own armhole (`jacketPieces.ts#mullerJacketArmhole`),
 * so changing the chest redrafts the jacket first and the sleeve after it.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { MULLER_JACKET_EXAMPLE_MEASURES, type MullerJacketMeasures } from './basicJacket';
import { validateMullerJacket } from '../mullerMeasures';
import { mullerJacketArmhole } from './jacketPieces';
import {
  HINDARM_BOW,
  MULLER_SLEEVE_POINTS,
  UNDER_HINDARM_BOW,
  draftMullerSleeve,
} from './twoPieceSleeve';
import { draftMullerSleevePieces, mullerSleeveCapEase } from './twoPieceSleevePieces';
import { mullerSleeveJoinSet, mullerSleeveJoins } from './twoPieceSleeveJoins';
import { draftMullerSleeveAnnotations } from './twoPieceSleeveAnnotations';

export const MULLER_SLEEVE_MODULE: DraftModule<MullerJacketMeasures> = {
  key: 'muller-two-piece-sleeve',
  name: 'Basic Two-Piece Sleeve Block (Müller)',
  units: 'cm',
  source: {
    book: 'muller',
    bookTitle: 'M. Müller & Sohn, Fundamentals Menswear',
    at: 'Basic Two-Piece Sleeve Block, pp. 91–94',
    plate: 'docs/sources/muller/two-piece-sleeve/figure-p94.png',
  },
  note: 'The German system’s sleeve for its suit jacket — drafted off that coat’s own armhole, not off the body',
  fields: [
    { key: 'sleeveLength', label: 'Sleeve length (Slg)', hint: 'cm. The one body measure that reaches this draft directly' },
    { key: 'chest', label: 'Chest girth (Cg)', hint: 'Redrafts the coat whose armhole this sleeve is measured off' },
    { key: 'bodyHeight', label: 'Body height (Bh)', hint: 'The coat’s' },
    { key: 'waist', label: 'Waist girth (Wg)', hint: 'The coat’s — it moves the front’s side seam a little, and so this armhole' },
    { key: 'hip', label: 'Hip girth (Hg)', hint: 'The coat’s' },
  ],
  exampleMeasures: MULLER_JACKET_EXAMPLE_MEASURES,
  validate: validateMullerJacket,
  figures: [HINDARM_BOW, UNDER_HINDARM_BOW],
  open: [
    'Where the UNDER sleeve’s forearm seam stops. Fig. 6 ends it 0.23 cm ABOVE its own biceps line; this draft takes both forearm seams TO the biceps line, so that the two come out the same length and can be sewn. The drawn lower sleeve line is anchored on this draft’s corner and so gives up that 0.23 over its whole stretch: its dip lands 0.26 below the biceps line where the figure has it 0.02 below. Worth a ruling, because the figure’s own two forearm seams are 0.66 cm apart in length and this draft’s are equal.',
    'The upper sleeve hindarm bow above the elbow and the under sleeve hindarm bow above the elbow are still guessed, and the vector has them too: fig. 6 draws the upper sleeve’s hindarm in six knots between its cap corner and the elbow. Not traced here because the two hindarms have to come out the same length or the seam cannot be sewn, and that check belongs with the trace rather than after it.',
    'Both forearm seams are stopped at the BICEPS LINE. The book gives no height for the top of either. The vector settles the upper one — it ends at −17.72 where the drawing’s own biceps line is at −17.70, so it is on it — and leaves the under one open: that ends at −17.47, a quarter of a centimetre above.',
    'The HEM is drawn straight. The book asks for it "slightly curved to the sleeve seam" and gives no figure; the vector has the curve, in three knots between the two corners. Its 3 cm of slope is the book’s own front-and-back sleeve lengths and was never in doubt.',
    'The HEM CORNERS. The book squares them out from the front sleeve fold — "at the hem, square out to the left and right" — so this draft puts both on the front sleeve length. Fig. 6 puts the UNDER sleeve’s on the drawn hem curve instead, at 0.40 below it, which is most of why its own two forearm seams measure 44.87 and 45.53 where this draft’s are equal at 44.84.',
    'SlHw, the sleeve hem width, is 30 cm off the chart on p. 91 — the one row there with no calculation beside it, so it is a style figure and not a derived one.',
    '"Determine the position of the elbow line as shown in the illustration" gives no figure at all. Read off fig. 1’s own "½ − 1.5" and "½ + 1.5", and the vector puts the drawn elbow line at 38.599 where this draft computes 38.629.',
    'THE CAP’S CORNER AT THE UPPER SLEEVE SEAM is 1.1° here, where fig. 6’s own two cap lines turn 3.56° — a third of the drawing’s. At the front sleeve seam it is 6.5° against 7.94°. p. 95 says to blend both either way. Both cap lines are the drawing’s own; what differs is the corners they are anchored to (this draft’s back corners stand 0.15 and 0.19 further back than fig. 6’s) and the two guessed hindarm bows the seam is laid along, and which of those carries the difference is not worked out. Should the hindarm corner come out nearer the drawing’s 3.56°, or is 1.1° acceptable once blended?',
    'HOW FAR THE VENT BUTTONS STAND IN FROM THE HINDARM SEAM — 1.2 cm, TRACED off p. 95’s vector and not printed anywhere. The page dimensions the vent (9), the lowest button (3.5 up the seam) and the spacing (1.5), and leaves the stand-off to the drawing; its three drawn buttons measure 1.20 off the seam apiece, so they run parallel to it rather than up the grainline. The vent FACING and the underlap (fig. 8’s `4` along the hem) are left out altogether — the book adds them, which is making-up, and they would change the outline.',
  ],
  drawn: [
    {
      label: 'Ah, armhole height, measured on the coat (the book’s own 43.8)',
      drafted: (m) => mullerJacketArmhole(m).height,
      plate: 43.8,
    },
    {
      label: 'Ac, armhole circumference, walked round the coat (the book’s own 55.0)',
      drafted: (m) => mullerJacketArmhole(m).circumference,
      plate: 55.0,
    },
    {
      label: 'Ch, cap height (the chart’s 17.7)',
      drafted: (m) => draftMullerSleeve(m).d.capHeight,
      plate: 17.7,
    },
    {
      label: 'Slw, sleeve width (the chart’s 28.0)',
      drafted: (m) => draftMullerSleeve(m).d.sleeveWidth,
      plate: 28.0,
    },
    {
      label: 'the elbow line below the shoulder line (fig. 6’s vector draws 38.60)',
      drafted: (m) => -draftMullerSleeve(m).points.elbowCentre.y,
      plate: 38.6,
    },
    {
      label: 'the back sleeve fold on the elbow line (fig. 6’s vector draws 21.00)',
      drafted: (m) => draftMullerSleeve(m).points.backFoldElbow.x,
      plate: 21.0,
    },
    {
      label: 'the sleeve width point on the shoulder line (fig. 6’s vector draws 23.11)',
      drafted: (m) => draftMullerSleeve(m).points.widthTop.x,
      plate: 23.11,
    },
    {
      label: 'the UNDER sleeve’s back corner, 2 cm down the guideline (fig. 6’s vector draws 18.29)',
      drafted: (m) => draftMullerSleeve(m).points.underCapBack.x,
      plate: 18.29,
    },
    {
      label: 'the UPPER sleeve’s back corner, 2.2 swung onto that horizontal (fig. 6’s vector draws 24.61)',
      drafted: (m) => draftMullerSleeve(m).points.capBack.x,
      plate: 24.61,
    },
    {
      label: 'the corner the cap turns at the FRONT SLEEVE SEAM — p. 95 says to blend it; fig. 6’s own two lines turn 7.94°',
      drafted: () => mullerSleeveJoinSet().breaks.forearmSeam,
      plate: 7.94,
    },
    {
      label: 'the corner the cap turns at the UPPER SLEEVE SEAM — the same, and fig. 6 turns 3.56°',
      drafted: () => mullerSleeveJoinSet().breaks.hindarmSeam,
      plate: 3.56,
    },
    {
      label: 'cap ease in per cent — the book asks 5 to 8 industrial, 7 to 10 bespoke; fig. 6’s own two cap lines measure 8.25',
      drafted: (m) => mullerSleeveCapEase(m).easePercent,
      plate: 8.25,
    },
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftMullerSleevePieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  joins: (m) => mullerSleeveJoins(m),
  skeleton: (m) => draftMullerSleeveAnnotations(draftMullerSleeve(m).points),
  points: (m) => describePoints(MULLER_SLEEVE_POINTS, draftMullerSleeve(m).points),
};
