/**
 * The Müller Basic Waistcoat Block for Normal Sizes, behind the `DraftModule`
 * interface.
 *
 * Pure composition, like every other module here. Two things it does not share
 * with its four Müller siblings: it is not a trouser, so none of
 * `mullerBlockAssembly`'s machinery applies, and its measures are the book's
 * *waistcoat* chart — three body measures where the trouser chart takes five, and
 * not one name in common. `registry.ts` has been generic over the measures type
 * since the first English waistcoat was registered, so nothing shared had to
 * move for either.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import {
  MULLER_WAISTCOAT_EXAMPLE_MEASURES,
  MULLER_WAISTCOAT_POINTS,
  draftMullerWaistcoat,
  validateMullerWaistcoat,
  type MullerWaistcoatMeasures,
} from './basicWaistcoat';
import { draftMullerWaistcoatPieces } from './waistcoatPieces';
import { mullerWaistcoatJoins } from './waistcoatJoins';
import { draftMullerWaistcoatAnnotations } from './waistcoatAnnotations';

export const MULLER_WAISTCOAT_MODULE: DraftModule<MullerWaistcoatMeasures> = {
  key: 'muller-basic-waistcoat',
  name: 'Basic Waistcoat Block (Müller)',
  units: 'cm',
  source: {
    book: 'muller',
    bookTitle: 'M. Müller & Sohn, Fundamentals Menswear',
    at: 'Basic Waistcoat Block for Normal Sizes, pp. 62–67',
    plate: 'docs/sources/muller/waistcoat/figure-p65.png',
  },
  note: 'The German system’s waistcoat — metric, net, size 50 in the chart, and the first non-trouser from this book',
  open: [
    'THE LOWER WELT POCKET’S LENGTH. "Draw the welt pocket according to the illustration" is the whole of the text, so every figure comes off fig. 8 — and that figure disagrees with itself on this one: its label reads 11, and it draws the welt 12.5 long. Drawn, the welt’s two ends are coherent (the front end 2 below the waistline, the back end ON the waistline, 0.9 in front of the front pitch line); at 11 the back end stops 0.36 below the waistline. The printed 11 is carried. Every other figure on both welts agrees with the ink to within a millimetre or two — 9 against 9.02, 2 against 2.07, 2.5 against 2.59.',
    'THE SHOULDER SEAM AFTER THE RAISE. Step 7 drafts the front shoulder 0.15 shorter than the back (11.109 against 11.259 at size 50). Step 8 raises the back shoulder seam at both ends and the front only at the neck, so the front seam grows to 11.265 and the finished back is 0.006 shorter than the front — outside the book’s "minus 0 cm to 0.3 cm". The trade rule is that the back shoulder is the longer seam. Should the front shoulder point go up with its neck point, or the seam be shortened again after the raise, so the back keeps its ease? Or is the raise read wrongly?',
  ],
  fields: [
    { key: 'bodyHeight', label: 'Body height (Bh)', hint: 'cm. Only the back waist length comes off it: ¼ Bh + 1.5 to 2 cm' },
    { key: 'chest', label: 'Chest girth (Cg)', hint: 'cm. Six of the eight auxiliary measures come off this one number' },
    { key: 'waist', label: 'Waist girth (Wg)', hint: 'cm. The abdomen width and the waist tape, and nothing else' },
  ],
  exampleMeasures: MULLER_WAISTCOAT_EXAMPLE_MEASURES,
  validate: validateMullerWaistcoat,
  draft: (m) => {
    const { pieces, annotations, rings } = draftMullerWaistcoatPieces(m);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftMullerWaistcoatAnnotations(draftMullerWaistcoat(m).points),
  points: (m) => describePoints(MULLER_WAISTCOAT_POINTS, draftMullerWaistcoat(m).points),
  joins: (m) => mullerWaistcoatJoins(m),
};
