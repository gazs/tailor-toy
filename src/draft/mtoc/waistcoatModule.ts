/**
 * The Standard Single-Breasted, No-Collar Waistcoat, behind the `DraftModule`
 * interface.
 *
 * Pure composition, like the four trouser modules — except for the measures, which
 * are this draft's own type rather than the trousers' `Measures`. `registry.ts` was
 * already generic over that, so a garment sharing only the waist girth with a trouser
 * plugs in without the interface moving. That is worth noting because it is the one
 * place a *non-trouser* draft could have forced a change to shared code and did not.
 *
 * The **joins** are `waistcoatJoins.ts` — three of them, two names added to `JoinName`
 * and one (`sideSeam`) shared with the trousers. They are the instrument for the scye:
 * that edge crosses two of the three, so whether the armhole is one curve or three
 * pieces of one is a question only the joins can answer.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import {
  WAISTCOAT_EXAMPLE_MEASURES,
  validateWaistcoat,
  type WaistcoatMeasures,
} from '../waistcoatMeasures';
import { WAISTCOAT_POINTS, draftWaistcoat } from './singleBreastedWaistcoat';
import { draftWaistcoatPieces } from './waistcoatPieces';
import { waistcoatJoins } from './waistcoatJoins';
import { draftWaistcoatAnnotations } from './waistcoatAnnotations';

export const WAISTCOAT_MODULE: DraftModule<WaistcoatMeasures> = {
  key: 'mtoc-single-breasted-waistcoat',
  name: 'Single-Breasted Waistcoat',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 10, pp. 78–81',
    plate: 'docs/sources/mtoc/single-breasted-waistcoat/diagram-10.png',
  },
  note: "MTOC's standard waistcoat — \"the most generally worn style at the present time\"",
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. Both scales come off this — see waistcoatMeasures.ts' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. Applied once across both pieces, from A to 23' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH, not a girth: nape to the natural waist' },
    { key: 'opening', label: 'Opening', hint: 'How far down the front the garment is left open' },
    { key: 'length', label: 'Length (front)', hint: 'Front length. Applied from 16 with the back neck deducted' },
  ],
  exampleMeasures: WAISTCOAT_EXAMPLE_MEASURES,
  validate: validateWaistcoat,
  draft: (m) => {
    const { pieces, annotations, rings } = draftWaistcoatPieces(m);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftWaistcoatAnnotations(draftWaistcoat(m).points),
  points: (m) => describePoints(WAISTCOAT_POINTS, draftWaistcoat(m).points),
  joins: (m) => waistcoatJoins(m),
};
