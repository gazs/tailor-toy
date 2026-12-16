/**
 * The Lounge Jacket, behind the `DraftModule` interface.
 *
 * Pure composition, as the waistcoat modules are, with its own measures type. The
 * registry is generic over that, so a coat plugs in without anything shared moving.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { JACKET_EXAMPLE_MEASURES, validateJacket, type JacketMeasures } from '../jacketMeasures';
import { LOUNGE_LAPEL_FIGURES, JACKET_POINTS, draftJacket, type JacketPointId } from './loungeJacket';
import { LOUNGE_JACKET_FIGURES } from './loungeJacketSeams';
import { FIGURE_VARIATION_FIGURES } from './figureVariations';
import { draftJacketPieces } from './loungeJacketPieces';
import { jacketJoins } from './loungeJacketJoins';
import { draftJacketAnnotations } from './loungeJacketAnnotations';

/** One drafted point, for the `drawn` spans — short enough to read a span off in one line. */
const at = (m: JacketMeasures, id: JacketPointId) => draftJacket(m).points[id];

export const LOUNGE_JACKET_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-lounge-jacket',
  name: 'Lounge Jacket',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 15, pp. 95–97',
    plate: 'docs/sources/mtoc/lounge-jacket/diagram-15.png',
  },
  note: "MTOC's lounge — \"the one most generally worn by men at the present time\"; a back and a forepart, with darts in place of a side body",
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. Both scales come off this — see jacketMeasures.ts' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. Applied once across both pieces, from 5 to 32' },
    { key: 'seat', label: 'Seat', hint: 'Seat girth. Used once, at 34, and only as its difference from the chest' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH, not a girth: nape to the natural waist. Plus ¼in for 2' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom of the coat. Plus ½in for 4' },
    { key: 'xBack', label: 'X-back', hint: 'Half the across-back. Plus ONE SEAM at 12 — the centre back seam is sewn in the mark' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's. Diagram 15 does not use it" },
    { key: 'toCuff', label: 'To cuff', hint: "The sleeve's. Diagram 15 does not use it either" },
    {
      key: 'neck',
      label: 'Neck',
      hint: 'Ch. XIV, Section A, an alteration of the block: plus for a long neck or sloping shoulders, minus for a short neck or square shoulders, 0 for the proportionate figure. Moves the neck points and the front curve to the end of the lapel; the shoulder ends stay',
      signed: true,
    },
    {
      key: 'erect',
      label: 'Erect',
      hint: 'Ch. XIV, Section C, an alteration of the block for the erect figure: the back shortened and the front shoulder raised by this much, the back scye narrowed, the neck point taken back, the across chest widened and a dart taken out at the neck, each a guessed multiple of it (the sliders). 0 for the proportionate figure',
    },
    {
      key: 'stoop',
      label: 'Stoop',
      hint: 'Ch. XIV, Section B, for the stooping figure: the back raised by this much and its top brought in half of it for the round over the blade, the front neck point dropped and carried forward by it; the front shoulder end dropped and the front scye hollowed by guessed multiples (the sliders). 0 for the proportionate figure',
    },
    {
      key: 'stocky',
      label: 'Stocky',
      hint: 'Ch. XIV, Section D, for the short stocky figure: the front scye advanced this much from the shoulder seam, the book saying "say ½″"; the back neck lowered by a guessed multiple of it (the slider), as for square shoulders. 0 for the proportionate figure',
    },
  ],
  exampleMeasures: { ...JACKET_EXAMPLE_MEASURES, neck: 0, erect: 0, stoop: 0, stocky: 0 },
  validate: validateJacket,
  // The seam figures this draft decided, and the four (two, on the dinner jacket) its
  // LAPEL hangs off — style the book leaves at "as shown". Both are sliders.
  figures: [...LOUNGE_JACKET_FIGURES, ...LOUNGE_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES, ...FIGURE_VARIATION_FIGURES],
  // Diagram 15's plate measures true — `loungeJacket.ts`'s header has the ten spans that
  // prove its frame — so these are worth stating as distances, which on an English
  // engraving is the exception and not the rule.
  drawn: [
    { label: '21 -> 22  (the construction frame)', drafted: (m) => at(m, '22').x - at(m, '21').x, plate: 8.0 },
    { label: '20 -> 21  (2¼in)', drafted: (m) => at(m, '21').x - at(m, '20').x, plate: 2.03 },
    { label: '21 -> 23  (⅙ working scale + ½in)', drafted: (m) => at(m, '23').x - at(m, '21').x, plate: 3.56 },
    { label: 'chest line -> waist line', drafted: (m) => at(m, '1').y - at(m, '2').y, plate: 7.76 },
    { label: '24 -> N   (the collar stand)', drafted: (m) => at(m, 'N').x - at(m, '24').x, plate: 1.22 },
  ],
  open: [
    'NECK (Ch. XIV, Section A) drafts 8 and 24 the amount higher or lower and lets what is built off them follow, the front curve to the end of the lapel among it; the nape 0, being the origin, is moved after, and each shoulder end is connected to its moved neck point at the block\'s shoulder length, coming in 3/16in at +1/2in (the tailor). docs/sources/mtoc/variations/README.md has Sections B to D and their questions.',
    'ERECT (Ch. XIV, Section C) shortens the back and raises the front shoulder right across by the amount, 26 by all of it though Diagram 48 barely moves its 6. Guessed at half the amount each, on the sliders, the book saying only "as shown": Erect: back scye in at 13; Erect: neck point back; Erect: across chest out at 27; Erect: neck dart width, the chest dart at LN opened. What should they be?',
    'STOOP (Ch. XIV, Section B) raises the back by the amount and brings its top in half of it, as read; drops the front neck point by it and carries it forward by it. Guessed, on the sliders: Stoop: front shoulder end down; Stoop: front scye hollowed at 27; Stoop: back scye out at 13, nought unless the figure needs a wider back. The centre back seam runs straight from the moved nape to 1, where the book wants "the necessary round over the blade": should it curve?',
    'STOCKY (Ch. XIV, Section D) advances 26 and the front scye down to 27 by the amount, the book\'s "say ½″". Guessed, on the slider: Stocky: back neck lowered.',
    'THE POCKET IS 6½in, PARALLEL TO THE HEM, AND FLAPPED — the tailor’s standard rather than the book’s, which gives only the centre (37, "9½″ up from M"). The plate corroborates the length, drawing its flap 6.46in, but NOT the direction: the engraved mouth slants 0.035in per inch where the hem falls 0.075, so the rule is being taken over the engraver’s straight-edge. The flap’s own figures are read off the same plate — 2in deep, the front corner rounded (single-breasted, so it rhymes with the round front edge), the back end kicked out the tailor’s ¼in against a drawn 0.18.',
    'The scye at SE is deliberately NOT carried across the side seam — the back arrives 5.7° off plumb where the forepart leaves at 40°, and the book’s own ⅜in of ease is what pays for the difference. Pinning them equal spends that ease twice; is the difference right as drawn?',
    'The GORGE HOLLOW is 0.38in off the 24→LN chord — what a gorge leaving 24 flat draws on this construction, declared so it can be moved. The book gives the gorge its direction and nothing else ("place the angle of square at H as a guide line"), and the reefer’s own hollow, set on the slider, is 1.04in. How hollow should the lounge’s be?',
    'The FRONT EDGE BOW is the tailor’s 0.43in, above what Diagram 15 draws: the traced edge stands 0.26in off the LP→41 chord and the plate’s own ink reads 0.37in at its fullest. "A certain amount is lost during padding and shaping", and how much of it this lapel should carry is his to move — the drawing is the floor, not the answer.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftJacketPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftJacketAnnotations(draftJacket(m).points),
  points: (m) => describePoints(JACKET_POINTS, draftJacket(m).points),
  joins: (m) => jacketJoins(m),
  lapel: (m) => draftJacketPieces(m).lapel,
};
