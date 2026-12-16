/**
 * Müller's Roll Lapel Collar on the two-button jacket, behind the `DraftModule` interface.
 * The body is the two-button jacket's, edge for edge; the collar is three pieces in place
 * of one: the upper collar, its stand, and the felt under collar.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { runLength } from '../../geom/arclen';
import { grainlinesToWorld } from '../annotations';
import { mullerJacketJoins } from './jacketJoins';
import { mullerFrontGrainlinesByPiece } from './jacketAnnotations';
import { draftMullerTwoButtonAnnotations } from './twoButtonJacketAnnotations';
import type { MullerJacketMeasures } from './basicJacket';
import {
  MULLER_ROLL_COLLAR_EXAMPLE_MEASURES,
  MULLER_ROLL_COLLAR_POINTS,
  draftMullerRollCollar,
  type MullerRollCollarPointId,
} from './rollLapelCollar';
import { MULLER_ROLL_COLLAR_FIGURES, SEAM_TAKEN_OUT, draftMullerRollCollarPieces } from './rollLapelCollarPieces';
import { validateMullerJacket } from './twoButtonJacket';

const edge = (m: MullerJacketMeasures, name: string): number => {
  const e = draftMullerRollCollarPieces(m).edges[name]!;
  return runLength(e.start, e.segments);
};

export const MULLER_ROLL_COLLAR_JACKET_MODULE: DraftModule<MullerJacketMeasures> = {
  key: 'muller-roll-collar-jacket',
  name: 'S.B. Jacket with 2 Buttons, roll lapel collar (Müller)',
  units: 'cm',
  source: {
    book: 'muller',
    bookTitle: 'M. Müller & Sohn, Fundamentals Menswear',
    at: 'Roll Lapel Collar, pp. 129–130, on the Single-Breasted Jacket with 2 Buttons, pp. 101–102',
  plate: 'docs/sources/muller/roll-lapel-collar/figure-p129.png',
  plateUnframed: 'pp. 129–130 draw the collar alone at 1:3 on a collar of their own (a 4 cm fall where this jacket’s is 3.8), so there is no frame for this draft. The drawn runs are laid on it from fig. 3’s vector: docs/sources/muller/roll-lapel-collar/',
  },
  note: 'The two-button jacket with its collar cut into shape: an upper collar with its stand cut off, the fall turned down and lengthened at the outer edge, and the basic collar as a felt under collar',
  fields: [
    { key: 'bodyHeight', label: 'Body height (Bh)', hint: 'cm. The block’s' },
    { key: 'chest', label: 'Chest girth (Cg)', hint: 'cm' },
    { key: 'waist', label: 'Waist girth (Wg)', hint: 'cm' },
    { key: 'hip', label: 'Hip girth (Hg)', hint: 'cm' },
    { key: 'sleeveLength', label: 'Sleeve length (Slg)', hint: 'cm. Unused by the body' },
  ],
  exampleMeasures: MULLER_ROLL_COLLAR_EXAMPLE_MEASURES,
  validate: validateMullerJacket,
  figures: MULLER_ROLL_COLLAR_FIGURES,
  drawn: [
    { label: 'the stand’s seam edge less the upper collar’s seamline before the wedge, "the same length" (15.60 and 15.60 on the page)', drafted: (m) => edge(m, 'stand to collar') - edge(m, 'upper collar seam') - SEAM_TAKEN_OUT.value, plate: 0 },
    { label: 'the stand’s neck edge less the basic collar line (15.35 and 15.42 on the page)', drafted: (m) => edge(m, 'stand neck') - edge(m, 'collar line'), plate: -0.07 },
  ],
  open: [
    'THE NEW CENTRE BACK is 5.3 cm here, where the page prints 5.5: "This corresponds to 4 cm collar width, 1 cm for relocating the collar stand to the inside and 0.5 cm roll width." The page’s own basic collar has a 4 cm fall (fig. 1 draws it 4.0); this jacket’s is pp. 101–102’s 3.8, so it is carried as 3.8 + 1 + 0.5. Or is 5.5 meant whatever the fall?',
    'THE ROLL WIDTH AT THE TIP moves the collar’s outer corner 0.3 cm along the bisector of its outside angle, which is the direction fig. 3 moves it (0.33 drawn), and the outer edge is redrawn to it running out at the edge notch. The text says only "Add 0.3 cm roll width to the collar tip".',
    'HOW MUCH IS TAKEN OUT OF THE UPPER COLLAR’S SEAM (`seamTakenOut`, "taken out of the upper collar’s seam"): 0.25 cm, the middle of the page’s 2–3 mm, a guess. It is placed where fig. 4 draws it, 0.40 of the seamline from the centre back, and cut parallel to the centre back (drawn 4.5° off). Its pivot is on the outer edge, so the outer edge keeps its length and the seamline loses the wedge.',
    'THE STAND’S EDGES: the one from the upper collar’s seam corner, the seamline’s length, is sewn to the upper collar, and the one 1.5 cm from it is the neck edge — the tailor\'s reading of fig. 3. Both are fig. 3’s drawn runs laid on by one similarity between their drafted ends, as is the upper collar’s seamline.',
    'THE SHOULDER-POINT NOTCH (step 1) is not placed: it marks where the collar meets the shoulder seam when it is sewn, and places nothing on these pieces.',
    'STEPS 5 AND 6 are not drafted: the corner fold, the seam allowances, and the felt under collar sewn open with a zig-zag stitch are making up.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftMullerRollCollarPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftMullerTwoButtonAnnotations(draftMullerRollCollar(m).points),
  points: (m) => describePoints(MULLER_ROLL_COLLAR_POINTS, draftMullerRollCollar(m).points),
  joins: (m) => mullerJacketJoins(m),
  grainlines: (m) => grainlinesToWorld(mullerFrontGrainlinesByPiece(draftMullerRollCollar(m).points)),
  lapel: (m) => draftMullerRollCollarPieces(m).lapel,
};

export type { MullerRollCollarPointId };
