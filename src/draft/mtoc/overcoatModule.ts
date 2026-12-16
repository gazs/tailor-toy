/**
 * The Double-Breasted Semi-Fitting Overcoat, behind the `DraftModule` interface.
 *
 * Pure composition, as the other coat modules are. It takes `jacketMeasures.ts`'s eight —
 * the measures type the lounges share — and derives its own scales off
 * the increased girths, which is the whole of what makes it an overcoat rather than a long
 * lounge (`overcoat.ts`'s header).
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { validateJacket, type JacketMeasures } from '../jacketMeasures';
import { OVERCOAT_POINTS, draftOvercoat, type OvercoatPointId } from './overcoat';
import { OVERCOAT_FIGURES } from './overcoatSeams';
import { OVERCOAT_EXAMPLE_MEASURES, draftOvercoatPieces } from './overcoatPieces';
import { overcoatJoins } from './overcoatJoins';
import { draftOvercoatAnnotations } from './overcoatAnnotations';

/** One drafted point, for the `drawn` spans — short enough to read a span off in one line. */
const at = (m: JacketMeasures, id: OvercoatPointId) => draftOvercoat(m).points[id];

export const OVERCOAT_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-db-overcoat',
  name: 'D.B. Semi-Fitting Overcoat',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 29, pp. 141–144',
    plate: 'docs/sources/mtoc/overcoat/diagram-29.png',
  },
  note:
    "MTOC's overcoat block — \"probably, the most widely worn overgarment at the present time\"; a back and a forepart with an under-arm dart, a vent, and a skirt whose two pieces overlap four inches at the hem",
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth, taken over the waistcoat. INCREASED 2in before the scales are taken' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth, over the waistcoat. Increased 2in; applied once at 32' },
    { key: 'seat', label: 'Seat', hint: 'Seat girth, over the trousers. Increased 2in; used once, at 34' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH, not a girth: nape to the natural waist. Plus ½in for 3' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom of the coat. Plus ¾in for 5. 45–46in for a figure of 5ft 9in' },
    { key: 'xBack', label: 'X-back', hint: 'Half the across-back, taken over the lounge jacket. NOT increased; plus ¾in and one seam at 11' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's. Diagram 29 does not use it" },
    { key: 'toCuff', label: 'To cuff', hint: "The sleeve's. p. 140: at least ½in is added, the measure being taken over the jacket" },
  ],
  exampleMeasures: OVERCOAT_EXAMPLE_MEASURES,
  validate: validateJacket,
  figures: [...OVERCOAT_FIGURES, ...LAPEL_EDGE_FIGURES],
  // p. 142's frame is proved off its own construction lines and holds to about a quarter of
  // an inch on both axes — see docs/sources/mtoc/overcoat/README.md — so these are worth
  // stating as distances, which on an English engraving is the exception and not the rule.
  drawn: [
    { label: '2 -> 22  (½ increased chest + 3½in)', drafted: (m) => at(m, '22').x - at(m, '2').x, plate: 22.57 },
    { label: '20 -> 21  (2¾in)', drafted: (m) => at(m, '21').x - at(m, '20').x, plate: 3.06 },
    { label: '21 -> 23  (⅙ working scale + ¾in)', drafted: (m) => at(m, '23').x - at(m, '21').x, plate: 3.76 },
    { label: 'chest line -> waist line', drafted: (m) => at(m, '2').y - at(m, '3').y, plate: 7.55 },
    { label: '5 -> D  (the back skirt, 8in)', drafted: (m) => at(m, 'D').x - at(m, '5').x, plate: 8.52 },
    { label: 'E -> D  (the skirt overlap, 4in)', drafted: (m) => at(m, 'D').x - at(m, 'E').x, plate: 4.29 },
    { label: '28 -> 39  (the D.B. overlap, 3¾in)', drafted: (m) => at(m, '39').x - at(m, '28').x, plate: 4.34 },
    { label: '24 -> N   (the collar stand, 1¼in)', drafted: (m) => at(m, 'N').x - at(m, '24').x, plate: 1.48 },
    { label: '40 -> 41  (the gorge, 7in)', drafted: (m) => Math.hypot(at(m, '41').x - at(m, '40').x, at(m, '41').y - at(m, '40').y), plate: 7.29 },
  ],
  open: [
    '39 IS DRAWN 4.34in IN FRONT OF 28 WHERE p. 143 PRINTS 3¾″ — three quarters of an inch, on a plate that misses nothing else by more than a third, and not a misread fraction: the glyph is a clean 3 over 4 beside a known ¾ at ×8. The draft takes the text and the front is drafted 3¾in over the centre line. p. 144 gives the single-breasted figure against it, "2″ to 2½″", so the two are meant to be read as a pair — which is worth an eye on the drawn overlap.',
    'THE VENT IS MARKED, NOT CUT. p. 144 gives it a length ("about 17½″") and a reason ("this will allow a certain amount of ‘spring’ for the vent, an essential feature"), and the engraving draws an extension 1.45in wide on the far side of the centre back seam with its top cut diagonally. Taking that into the back\'s ring would put cloth on the far side of a mirror join. Is the extension part of the cut back, or an inlay added when drafting on the cloth?',
    'THE GORGE DART IS MARKED, NOT TAKEN OUT. "(It is broken, as in some other drafts, to allow for seaming out the ⅜″ gorge dart.)" — so the ⅜in is sewn out of the gorge, and the draft draws its lens on the forepart with the gorge edge left unbroken, as the lounge\'s chest dart is left. Should the wedge come out of the gorge edge itself? It is a WEDGE and not a fish — full width where it meets the gorge and closing to nothing at its point, because it is taken out of an edge; the engraving at ×5 draws its two legs 0.37in apart at the gorge and 0.25in apart an inch and a half lower. Its position and length are the plate\'s: the mouth 1.9in back from 41 along the gorge and the point 3.4in below it, leaning 1.4in back.',
    'THE BUTTONS. "Such an overcoat is usually made to button two, or button-two-show-three", and Diagram 29 draws none — so neither does this. Where the two rows stand, and how far apart, is style and yours.',
    'THE WELTED OUTSIDE BREAST POCKET is "customary" and the page neither places nor draws it. Not drawn here.',
    'THE SLEEVE PITCH MARKS are transcribed and not drawn: "The front pitch is marked ¾″ above the dropped scye line, almost level with point 21. The back pitch is marked at about ¼″ below 11." No sleeve is drafted off this armhole yet; p. 140 says Ch X\'s sleeve system applies.',
    'THE DRAWN DARTS\' LENSES ARE SHORTER THAN THE DARTS. Both open about 3¼in above the waist line and close about 2½in below it, with a single line carrying on to the scye and to the pocket. This draft follows the lounge and runs each dart from its head to the pocket mouth, taking the drawn lens as the suppression only. The front dart\'s head has no sentence behind it at all: it sits at the drawn 3.3in above the waist and RAKES FORWARD over the chest, 0.087in of setback per inch of drop, which is your reading of the engraving and not the page\'s — the page gives a direction only for the under-arm dart, "almost parallel with the line 35\u201336".',
    'THE SCYE RUNS THROUGH SB AND NOT THROUGH 27. p. 143 marks the midpoint of the 26–25 chord and says the front scye passes through it, where the lounge marks the same midpoint and then bows the run ½in off it at 29. Diagram 29 draws the lounge\'s bow anyway — traced every 0.4in the ink stands 0.38–0.46in in front of its own drawn guide the whole way down — and a straight upper scye is a shape no armhole has. Read as the sentence being the thing that is missing something, with the bow declared at ½in, the figure the rest of the house draws, against the traced 0.38–0.46.',
    '41 IS CONSTRUCTED AN INCH FROM WHERE THE PLATE DRAWS IT, and 40 is why: the page puts 40 ¾in behind 23\'s vertical and 1¾in below 24, and the engraving draws it 0.2in in front of that and 0.42in above it. Laid off the DRAWN 40 the square\'s slope puts 41 within a quarter inch of the drawn dot; laid off the page\'s own 40 it comes an inch lower and further back, and the lapel with it. The text is taken. The check that says the construction is nevertheless right is the page\'s own: the lapel comes out 5 3/16in square off the crease line against a printed 5¼in.',
    'NINE SHAPE FIGURES, EIGHT READ OFF p. 142 AND ONE GUESSED — the page states no shaping figure at all. The two things the page does constrain are directions — the back scye "keeping just outside the line" and the gorge "on this slope" — and both are built as constructions. Everything else is a slider: the back shoulder\'s 0.19in hollow, the back scye\'s bow, GUESSED at 0.4in over a traced 0.30 and held by its slider between 0.23 and 0.41, the front scye\'s ½in bow — the figure MTOC\'s six Ch X coats print, the West End lounge measures at 0.51 and First Course at 0.55, against a traced 0.45 here — and its 44° at SE, the gorge\'s 23° at 24, the front edge\'s 0.93in and the lapel point\'s two offsets.',
    'THE FRONT HEM DROPS 1.1in BELOW THE BOTTOM LINE AT 31, and the engraving draws 31 0.99in below 30. The page gives no figure. Should the drop be the drawn inch, or is 1.1 right?',
    'THE PRINTED WORKING SCALE IS 18¾″ AND ⅓ OF 38 PLUS 6 IS 18⅔. The arithmetic is taken. It reaches 1, 7, 17 and 23 and moves none of them by more than a twelfth of an inch.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftOvercoatPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftOvercoatAnnotations(draftOvercoat(m).points),
  points: (m) => describePoints(OVERCOAT_POINTS, draftOvercoat(m).points),
  joins: (m) => overcoatJoins(m),
  lapel: (m) => draftOvercoatPieces(m).lapel,
};
