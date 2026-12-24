/**
 * The Vincent single-breasted no-collar vest behind the `DraftModule` interface. Its own
 * measures type: a direct-measure system takes the depth of scye and the two shoulder
 * measures where the chest-scale waistcoats take none of them.
 */

import type { DraftModule } from '../registry';
import type { Point } from '../../geom/types';
import { dist } from '../bookGeometry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import {
  VINCENT_WAISTCOAT_EXAMPLE_MEASURES,
  VINCENT_WAISTCOAT_FIGURES,
  VINCENT_WAISTCOAT_POINTS,
  draftVincentWaistcoat,
  validateVincentWaistcoat,
  type VincentWaistcoatMeasures,
  type VincentWaistcoatPointId,
} from './singleBreastedWaistcoat';
import { draftVincentWaistcoatPieces } from './waistcoatPieces';
import { vincentWaistcoatJoins } from './waistcoatJoins';
import { draftVincentWaistcoatAnnotations } from './waistcoatAnnotations';
import { VINCENT_SEAM_FIGURES } from './waistcoatSeams';

const at = (m: VincentWaistcoatMeasures, id: VincentWaistcoatPointId): Point => draftVincentWaistcoat(m).points[id];
const span = (m: VincentWaistcoatMeasures, a: VincentWaistcoatPointId, b: VincentWaistcoatPointId): number =>
  dist(at(m, a), at(m, b));

export const VINCENT_WAISTCOAT_MODULE: DraftModule<VincentWaistcoatMeasures> = {
  key: 'vincent-single-breasted-waistcoat',
  name: 'Single-Breasted Vest (Vincent and Iley)',
  source: {
    book: 'vincent',
    bookTitle: "A Beginner's First Course in Cutting, Part I (W. D. F. Vincent and J. T. Iley)",
    at: 'pp. 19–21, Diagrams 1–2 ("The C.P.G. Vest System"); Lesson 8, pp. 14–17',
    plate: 'docs/sources/vincent/waistcoat/diagrams-1-2.png',
  },
  note: 'A direct-measure vest from CPG\'s house: the neck point and shoulder point swept by the front-shoulder and over-shoulder measures, not divided off the breast',
  fields: [
    { key: 'chest', label: 'Breast', hint: 'Taken over the vest. The quarters, back neck and shoulder width come off it' },
    { key: 'waist', label: 'Waist', hint: 'Taken over the vest' },
    { key: 'scyeDepth', label: 'Depth of scye', hint: 'Nape to the level of the armpits, down the back seam' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A length: nape to the natural waist' },
    { key: 'opening', label: 'Opening', hint: 'From the nape, in the half. Applied from the neck point H′ less the back neck, plus ½in' },
    { key: 'length', label: 'Full length', hint: 'From the nape, in the half. Applied from the neck point H′ less the back neck, plus 1in' },
    { key: 'frontShoulder', label: 'Front shoulder', hint: 'Over the coat: nape over the front of the shoulder to the bottom of the front of the armhole. The draft deducts ¼in' },
    { key: 'overShoulder', label: 'Over-shoulder', hint: 'Over the coat: scye-depth mark at centre back, over the shoulder, down to the scye level in front. The draft deducts ¼in' },
  ],
  exampleMeasures: VINCENT_WAISTCOAT_EXAMPLE_MEASURES,
  validate: validateVincentWaistcoat,
  figures: [...VINCENT_WAISTCOAT_FIGURES, ...VINCENT_SEAM_FIGURES],
  // Read off the gridded plate through diagrams-1-2-frame.json (worst station residual 0.085in).
  drawn: [
    { label: 'O -> A   back neck (1/12 breast − ½in) — DRAWN ¼in WIDE', drafted: (m) => span(m, 'O', 'A'), plate: 2.74 },
    { label: 'C -> G   the back seam at the scye line (brief 9/17, Lesson 8 ¾)', drafted: (m) => span(m, 'C', 'G'), plate: 0.67 },
    { label: 'C -> H   back width at the scye', drafted: (m) => span(m, 'C', 'H'), plate: 10.42 },
    { label: 'B -> J   back shoulder (⅛ breast + ½in)', drafted: (m) => span(m, 'B', 'J'), plate: 5.08 },
    { label: 'J -> I   back scye guide', drafted: (m) => span(m, 'J', 'I'), plate: 6.73 },
    { label: 'L -> M   back side seam below the waist (B′N′ + ½in)', drafted: (m) => span(m, 'L', 'M'), plate: 2.53 },
    { label: 'C′ -> H′ front shoulder − ¼ − O A', drafted: (m) => span(m, 'C′', 'H′'), plate: 9.76 },
    { label: 'D′ -> H′ the same + ¾in', drafted: (m) => span(m, 'D′', 'H′'), plate: 10.51 },
    { label: 'H′ -> I′ forepart shoulder (B J − ¼in) — DRAWN ¼in LONG', drafted: (m) => span(m, 'H′', 'I′'), plate: 5.03 },
    { label: 'H′ -> K′ opening − O A + ½in — the plate\'s opening is about 10', drafted: (m) => span(m, 'H′', 'K′'), plate: 7.98 },
    { label: 'H′ -> M′ full length − O A + 1in — the plate\'s length is about 24½', drafted: (m) => span(m, 'H′', 'M′'), plate: 22.87 },
    { label: 'L′ -> M′ (about 1½in)', drafted: (m) => span(m, 'L′', 'M′'), plate: 1.36 },
    { label: 'B′ -> N′ (2½in)', drafted: (m) => span(m, 'B′', 'N′'), plate: 2.53 },
  ],
  open: [
    'K′ and M′: the back neck O→A is taken off the opening and the full length (both run from the nape, p. 13; Lesson 10 deducts it in words; Lesson 8\'s "from X to 10½" is Poole\'s 13 less 2½). The worked opening is Poole\'s 13 and the full length Lesson 10\'s 26 (the Scale says 25). At those K′ lands 0.56in BELOW D′ and M′ 6.9in below the waist; Diagram 2 draws K′ 2.7in above D′ and M′ 5.3in below the waist, Diagram 32 the opening 1.6in above. Lesson 10\'s 11 opening puts K′ 1.5in above D′. Which opening and full length does the class draft on, and what is Lesson 8\'s "from X to 28, plus 1 inch" — no full length in the book less 2½ gives 28?',
    'G: the brief rules O→E and starts the back seam where it crosses the scye line, 0.53in in; Lesson 8 pivots on "point ¾ on line 9" and measures the back width "from ¾ to 10½". Diagram 1 draws G at 0.67in. Drafted to the brief: H is 10.28in out, not 10½. Which?',
    'C′: the brief says "O to C is 2¼ inches"; Lesson 8 says "9 to 2½ is 2½ inches" and keeps 2¼ for a sleeved vest ("when 9 to 2½ is reduced to 2¼ or 2 inches"). Diagram 2 draws C′ at 2.42in, and its H′ where 2½ puts it (2½: H′ 5.08, 9.40 from O′; 2¼: 4.99, 9.36; drawn 5.05, 9.40). Drafted 2¼. Misprint in the brief, or the brief\'s own figure?',
    'M′: the brief says "L to M is about 1½in"; Lesson 8\'s Diagram 33 writes 1 at the same place. Drafted 1½.',
    'I′: the brief sweeps the over-shoulder from C′ less G→K; Lesson 8 holds the tape at 9in on C′, runs it up to the point 1½in above (E′) and sweeps from there — I′ moves 0.06in. Drafted to the brief. Is Lesson 8\'s the same measure applied over the front of the scye, or a different pivot?',
    'The back scye: Lesson 8 hollows it ⅜in behind the line J→I (text and Diagram 29); Diagram 1 draws it on that line with no hollow at all. Drafted with the ⅜in. With the hollow, back scye off plumb leaving J is a guess: the armhole crosses the shoulder seam smooth, but under about 20° the front scye goes straight at F′ and inflects, over about 24° the back bends tightest at J, so the shoulder point is never the flattest place. 22° is drafted.',
    'The back side seam is ½in longer than the forepart\'s below the waist by the brief\'s own words ("L to M of the back is made ½in. longer than B N"). Is that ½in a vent left open at the bottom, or eased in?',
    'Allowances: the neck, front edge and centre back are drafted net (a "ribbon-bound vest"; the nape), hems net, shoulders and side seams ¼in. The armhole carries ¼in as every waistcoat here does — on a bound vest is it net too?',
    'The bottom pocket: S′ squared down from T′ at the slope Diagram 2 draws gives a mouth 4.4in long; the brief says "about 5 to 5½", Lesson 8 "about 5½". Which gives way, T′ or the length?',
    'Lesson 8 marks a ¾in notch at the neck ("the notch is marked down a similar quantity") for a back-neck piece; the brief takes none ("no notch is taken out at H"). Drafted without, as the brief draws.',
    'The second sweep: the brief adds ¾in to the front-shoulder sweep from D′; Lesson 8 calls ½in "a capital quantity … it gives a closer-fitting front edge", and Lesson 11 has pupils use both. Drafted ¾. Is ½ the house\'s working figure for a vest?',
    'Diagram 1 draws a back strap across the waist that neither text describes. Not drafted.',
  ],
  draft: (m, t) => {
    const { pieces, annotations, rings } = draftVincentWaistcoatPieces(m, t);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftVincentWaistcoatAnnotations(draftVincentWaistcoat(m).points),
  points: (m) => describePoints(VINCENT_WAISTCOAT_POINTS, draftVincentWaistcoat(m).points),
  joins: (m) => vincentWaistcoatJoins(m),
};
