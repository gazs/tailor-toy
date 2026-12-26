/**
 * The No. 1 Dress Jacket, behind the `DraftModule` interface. Pure composition.
 */

import { englishSeams } from '../englishSeams';
import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { NO1_DRESS_EXAMPLE_MEASURES, validateUniformJacket, type UniformJacketMeasures } from './uniformMeasures';
import { NO1_DRESS_POINTS, NO1_DRESS_STYLE_FIGURES, draftNo1DressJacket, underArmDartWidth, type No1DressPointId } from './no1DressJacket';
import { NO1_DRESS_FIGURES } from './no1DressJacketSeams';
import { draftNo1DressPieces, no1DressEase, no1DressSeamPairs } from './no1DressJacketPieces';
import { no1DressJoins } from './no1DressJacketJoins';
import { standCollarPaper } from './standCollarPaper';

const at = (m: UniformJacketMeasures, id: No1DressPointId) => draftNo1DressJacket(m).points[id];

export const MTOC2_NO1_DRESS_JACKET_MODULE: DraftModule<UniformJacketMeasures> = {
  key: 'mtoc2-no1-dress-jacket',
  name: 'No. 1 Dress Jacket, patrol pattern (MTOC Vol. II)',
  source: {
    book: 'mtoc2',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. II',
    at: 'Ch. XX, Army Uniforms, Diagram 71, pp. 229–232',
    plate: 'docs/sources/mtoc2/no1-dress-jacket/diagram-71.png',
  },
  note: 'The officer\'s patrol jacket: stand collar, five buttons, four patch pockets. A PATROL BACK — cut on the fold, no centre seam, seamed to a side body on a curve from the scye at 12 through 13 to the hem. Vol. I\'s scales and measures, with the neck',
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. Both scales come off it' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. Used once, at E: ½ waist + 2¾ from the centre back' },
    { key: 'seat', label: 'Seat', hint: 'Taken, and not used by this draft: 29 and 30 are stated inches' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH: nape to the natural waist. Plus ¼ for 3' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom. Plus ¼ for 5. The example\'s is blurred; the tailor reads 29½' },
    { key: 'xBack', label: 'Across back', hint: 'Half the across-back. Plus ¼ for 8' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's. The jacket does not use it" },
    { key: 'toCuff', label: 'To cuff', hint: "The sleeve's. The jacket does not use it" },
    { key: 'standHeight', label: 'Stand height', hint: 'Section A, 1¾″ to 2¼″ at the centre back fold.' },
    { key: 'neck', label: 'Neck', hint: 'The LINEN COLLAR size. The back neck width may be ⅙ of it + ¾, and 31 and the neck length at 32 come off it' },
  ],
  exampleMeasures: NO1_DRESS_EXAMPLE_MEASURES,
  validate: validateUniformJacket,
  figures: [...NO1_DRESS_FIGURES, ...NO1_DRESS_STYLE_FIGURES],
  drawn: [
    { label: '0 -> 2   the chest line (½ working scale)', drafted: (m) => at(m, '0').y - at(m, '2').y, plate: 9.0 },
    { label: '3 -> 4   the seat line (8in)', drafted: (m) => at(m, '3').y - at(m, '4').y, plate: 7.87 },
    { label: '4 -> 5   seat line to the bottom (full length 29½ + ¼ − 24¾)', drafted: (m) => at(m, '4').y - at(m, '5').y, plate: 3.0 },
    { label: '2 -> 13  (3in)', drafted: (m) => at(m, '13').x, plate: 2.85 },
    { label: '3 -> 14  (⅛ working scale + ¼)', drafted: (m) => at(m, '14').x, plate: 2.23 },
    { label: '14 -> 28 (1in)', drafted: (m) => at(m, '28').x - at(m, '14').x, plate: 1.09 },
    { label: '5 -> 15  (3 → 14 + ½)', drafted: (m) => at(m, '15').x, plate: 2.75 },
    { label: '2 -> 8   (across back + ¼)', drafted: (m) => at(m, '8').x, plate: 7.68 },
    { label: '9 -> 10  (⅞)', drafted: (m) => at(m, '10').y - at(m, '9').y, plate: 0.85 },
    { label: '10 -> 11 (¾)', drafted: (m) => at(m, '11').x - at(m, '10').x, plate: 0.66 },
    { label: '10 -> 12 (3in)', drafted: (m) => at(m, '10').y - at(m, '12').y, plate: 3.26 },
    { label: '16 -> 17 (¹⁄₁₂ working scale + ¼)', drafted: (m) => at(m, '17').y - at(m, '16').y, plate: 1.39 },
    { label: '2 -> 18  (⅓ chest scale)', drafted: (m) => at(m, '18').x, plate: 6.17 },
    { label: '18 -> 19 (¼ chest scale)', drafted: (m) => at(m, '19').x - at(m, '18').x, plate: 4.56 },
    { label: '20 -> 22 (⅙ working scale + ½)', drafted: (m) => at(m, '22').x - at(m, '20').x, plate: 3.57 },
    { label: '2 -> 21  (½ chest + 2½)', drafted: (m) => at(m, '21').x, plate: 20.42 },
    { label: '23 -> 24 (back shoulder less ¼)', drafted: (m) => Math.hypot(at(m, '24').x - at(m, '23').x, at(m, '24').y - at(m, '23').y), plate: 5.85 },
    { label: '24 -> 25 (1in)', drafted: (m) => Math.hypot(at(m, '25').x - at(m, '24').x, at(m, '25').y - at(m, '24').y), plate: 1.02 },
    { label: '23 -> 31 (⅙ neck − ¼)', drafted: (m) => at(m, '23').y - at(m, '31').y, plate: 2.12 },
    { label: '31 -> 32 across', drafted: (m) => at(m, '32').x - at(m, '31').x, plate: 3.1 },
    { label: '3 -> E   (½ waist + 2¾)', drafted: (m) => at(m, 'E').x, plate: 18.79 },
    { label: 'M -> 27  (⅓ of E → B)', drafted: (m) => at(m, '27').x - at(m, 'M').x, plate: 0.8 },
    { label: 'M -> N   (½)', drafted: (m) => at(m, 'M').x - at(m, 'N').x, plate: 0.45 },
    { label: 'E -> K   (about 3)', drafted: (m) => at(m, 'E').x - at(m, 'K').x, plate: 3.01 },
    { label: 'the under-arm dart at the waist (¼ of E → B)', drafted: (m) => underArmDartWidth(draftNo1DressJacket(m).points), plate: 0.38 },
    { label: 'C -> D   (1in)', drafted: (m) => at(m, 'C').y - at(m, 'D').y, plate: 1.18 },
    { label: 'the chest, finished', drafted: (m) => no1DressEase(m).chestFinished, plate: () => no1DressEase().chestFinished },
    { label: 'the waist, finished', drafted: (m) => no1DressEase(m).waistFinished, plate: () => no1DressEase().waistFinished },
    { label: 'the back shoulder against the forepart\'s', drafted: (m) => no1DressSeamPairs(m)[0]!.a, plate: () => no1DressSeamPairs()[0]!.b },
    { label: 'the patrol seam\'s two edges', drafted: (m) => no1DressSeamPairs(m)[1]!.a, plate: () => no1DressSeamPairs()[1]!.b },
    { label: 'the side seam\'s two edges', drafted: (m) => no1DressSeamPairs(m)[2]!.a, plate: () => no1DressSeamPairs()[2]!.b },
  ],
  open: [
    'Section A, p. 232. Cut A1–A2 on the fold and add turnings when cutting. A4 and the curves are inferred from the plate. Walk the net collar against the closed neck dart before cutting.',
    'THE FOREPART LOOKS NARROW OVERALL (the tailor). The finished chest has 2.98in ease and the waist 0.38 (Diagram 15\'s lounge 4.49 and 3.14); 21 stays at ½ chest + 2½, the tailor\'s reading. Two places it could come from. The plate draws 8 at 7.68 and 16 at 8.53, drafted 8.00 and 9.00: 8 as the bare across back moves the side seam ¼in back, the forepart ¼in wider all the way down, the back and side body ¼in narrower, the girth unchanged. And the waist: Diagram 15\'s ½ waist + 2½ is laid across every piece, so its pieces sum to it less the front dart; here E→B goes to 27 and the under-arm dart, and the patrol seam\'s 1in, N\'s ½ and the ½ at K come on top — the pieces sum to 17.19 a side against E\'s 18.75. Which is it?',
    'THE FRONT DART AT K. The waist takes the plate\'s proportions — ½ of E → B at the side seam, ¼ in the under-arm dart — and the ½in single-seam dart at K the tailor asked for, which the plate draws with no width: it finishes at 32.4in on the 32 waist, 33.4 without the dart at K. Does the dart at K stay?',
    '32 AND THE NECK. "measure from 0 to 7 on the back neck, place this amount at 23 and continue to 32, half the neck measure plus 1″ … allowing for a ½″ dart" — drafted literally, 32 lands 0.27in short of the centre line. The plate\'s neck is 1.3in shorter: its 32 is 3.1in from 31, and it is its 33 that the stated length reaches. Is the length taken to 33, or does the collar stand take the difference?',
    'THE PATROL SEAM\'S TWO EDGES are drafted as the plate draws them: the back\'s from 12 and the side body\'s from X, two arcs that meet about 2½in back and pass together through 13, part to 14 and 28 at the waist, and meet again at 15. The side body\'s edge comes out 0.3in longer than the back\'s — the ½in at X. Is it eased into the back over the blade, or should the arcs be drawn to the same length?',
    'THE SIDE BODY\'S SCYE X → 17B, BOWED TOWARD THE BACK OFF ITS CHORD by 0.2in — a guess, after the tailor\'s "this part looks flat" on the armhole laid together. It leaves X on the back scye\'s direction at 12; only 0.15 to 0.20 builds from that start, and 0.20 is the roundest. Is it round enough, or should its start at X give?',
    'THE BACK SCYE 11 → 12 IS HOLLOWED 0.19in INTO THE BACK — a guess, after the tailor\'s "missing the curve": the hollow at which the scye comes to 12 plumb (the plate\'s ink stands only 0.06 off its chord). It sets where the side body scye starts at X and the front scye at 25. Is 0.19 the right depth?',
    'THE UNDER-ARM DART closes at the under-arm dart\'s point, 2in under the side pocket\'s mouth — a guess at the tailor\'s "a few inches"; the plate closes it just under the mouth. Is 2in right?',
    'THE SIDE BODY\'S PATROL EDGE BELOW THE WAIST, BOWED OUT TOWARD THE BACK: 0.18in behind its chord 28 → 15, 2.9in below the waist, where the tailor asked for ¼in more than the S drawn first. The plate draws the line within 0.03 of straight. Is 0.18 right, now it is drawn?',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftNo1DressPieces(m, tuning);
    const collar = standCollarPaper(m.neck, m.standHeight);
    return {
      pieces: [...pieces, collar.piece],
      annotations: [...annotations, ...collar.annotations],
      // Section A drafts the stand net.
      sewingLines: sewingLinesOf({ ...rings, collar: englishSeams(collar.piece.path, 'finished*') }),
    };
  },
  skeleton: (m) => [...draftNo1DressPieces(m).annotations, ...standCollarPaper(m.neck, m.standHeight).annotations],
  points: (m) => [
    ...describePoints(NO1_DRESS_POINTS, draftNo1DressJacket(m).points),
    ...standCollarPaper(m.neck, m.standHeight).table,
  ],
  joins: (m) => no1DressJoins(m),
};
