/**
 * The First Course Single-Breasted No-Collar Waistcoat, behind the `DraftModule`
 * interface.
 *
 * Pure composition, like every other module here. Its measures are MTOC's waistcoat's
 * five **plus the across back**, so it takes its own type — `registry.ts` has been
 * generic over that since the first waistcoat was registered, and a sixth measure costs
 * nothing shared.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import {
  FC_WAISTCOAT_EXAMPLE_MEASURES,
  FC_WAISTCOAT_POINTS,
  draftFcWaistcoat,
  validateFcWaistcoat,
  type FcWaistcoatMeasures,
} from './singleBreastedWaistcoat';
import { draftFcWaistcoatPieces } from './waistcoatPieces';
import { fcWaistcoatJoins } from './waistcoatJoins';
import { draftFcWaistcoatAnnotations } from './waistcoatAnnotations';

export const FC_WAISTCOAT_MODULE: DraftModule<FcWaistcoatMeasures> = {
  key: 'first-course-single-breasted-waistcoat',
  name: 'Single-Breasted Waistcoat (First Course)',
  source: {
    book: 'first-course',
    bookTitle: "A First Course in Gentlemen's Garment Cutting (A. A. Whife)",
    at: 'pp. 47–49',
    plate: 'docs/sources/first-course/waistcoat/diagram-p49.png',
  },
  note: "The Tailor and Cutter's own waistcoat twenty years after MTOC's — \"the most generally worn style of waistcoat at the present time\"",
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. Both scales come off this — see waistcoatMeasures.ts' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. The surplus is half the chest-waist difference' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH, not a girth: nape to the natural waist. The draft adds ¼in' },
    { key: 'acrossBack', label: 'Across back', hint: 'Half the back at the scye, taken as for a jacket. The draft adds ¼in' },
    { key: 'opening', label: 'Opening', hint: 'How far down the front the garment is left open' },
    { key: 'length', label: 'Length (front)', hint: 'Front length. Applied from 20 with the back neck deducted' },
  ],
  exampleMeasures: FC_WAISTCOAT_EXAMPLE_MEASURES,
  validate: validateFcWaistcoat,
  draft: (m) => {
    const { pieces, annotations, rings } = draftFcWaistcoatPieces(m);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftFcWaistcoatAnnotations(draftFcWaistcoat(m).points),
  points: (m) => describePoints(FC_WAISTCOAT_POINTS, draftFcWaistcoat(m).points),
  joins: (m) => fcWaistcoatJoins(m),
};
