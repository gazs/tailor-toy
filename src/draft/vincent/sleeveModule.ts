/**
 * The Vincent sleeve behind the `DraftModule` interface. It takes the coat's measures — the
 * coat's type already carries the two lengths — and drafts off the coat's own armhole.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { dist } from '../bookGeometry';
import { VINCENT_LOUNGE_EXAMPLE_MEASURES, validateVincentLounge, type VincentLoungeMeasures } from './loungeMeasures';
import { VINCENT_SLEEVE_POINTS, draftVincentSleeve, type VincentSleevePointId } from './sleeve';
import { VINCENT_SLEEVE_FIGURES } from './sleeveSeams';
import { draftVincentSleevePieces, vincentSleeveAnnotations, vincentSleeveChecks, vincentSleeveJoinSet } from './sleevePieces';
import { VINCENT_LOUNGE_JACKET_MODULE } from './loungeJacketModule';

const at = (m: VincentLoungeMeasures, id: VincentSleevePointId) => draftVincentSleeve(m).points[id];
const span = (m: VincentLoungeMeasures, a: VincentSleevePointId, b: VincentSleevePointId) => dist(at(m, a), at(m, b));

export const VINCENT_SLEEVE_MODULE: DraftModule<VincentLoungeMeasures> = {
  key: 'vincent-sleeve',
  name: 'Sleeve (Vincent & Iley)',
  source: {
    book: 'vincent',
    bookTitle: "A Beginner's First Course in Cutting, Part I (W. D. F. Vincent and J. T. Iley)",
    at: 'Lesson 13, pp. 29–30 (Diagrams 54–56), and "The Sleeve" in the brief, pp. 30–31 — on the plate on p. 31',
    plate: 'docs/sources/vincent/lounge-jacket/plate-p31.png',
  },
  note: 'The lounge\'s two-piece sleeve, drafted off the coat\'s drafted armhole by four measures taken of the scye — its width, the balance, the width of topsleeve and of undersleeve. One forearm for both halves, as English sleeves have it (no false forearm), the hindarm shared below the elbow',
  fields: VINCENT_LOUNGE_JACKET_MODULE.fields,
  exampleMeasures: VINCENT_LOUNGE_EXAMPLE_MEASURES,
  validate: validateVincentLounge,
  figures: VINCENT_SLEEVE_FIGURES,
  // p. 31, through the coat's frame.
  drawn: [
    { label: 'O -> 5, the width of scye', drafted: (m) => at(m, 'O').y - at(m, '5').y, plate: 5.36 },
    { label: '5 -> 1, the balance (Diagram 54 draws about 3.6)', drafted: (m) => at(m, '1').y - at(m, '5').y, plate: 4.26 },
    { label: '1 -> 9, the width of topsleeve', drafted: (m) => at(m, '1').x - at(m, '9').x, plate: 9.29 },
    { label: '5 -> 7, the width of undersleeve', drafted: (m) => span(m, '5', '7'), plate: 8.1 },
    { label: '9 -> 21½', drafted: (m) => span(m, '9', 'EH'), plate: 13.9 },
    { label: 'the elbow, 21½ -> forearm (¼ breast − 1)', drafted: (m) => at(m, 'EF').x - at(m, 'EH').x, plate: 8.06 },
    { label: 'the forearm hollow at the elbow (1in)', drafted: (m) => at(m, 'O').x - at(m, 'EF').x, plate: 1.23 },
    { label: '9 -> 32½', drafted: (m) => span(m, '9', '32.5'), plate: 25.5 },
    { label: 'the cuff (⅙ breast + ¾)', drafted: (m) => span(m, '32.5', 'CF'), plate: 6.98 },
    { label: 'the forearm corner above 32½ (printed 1½)', drafted: (m) => at(m, 'CF').y - at(m, '32.5').y, plate: 1.65 },
    { label: 'the cap over the coat\'s armhole, % ("plenty of fulness")', drafted: (m) => vincentSleeveChecks(m).easePercent, plate: 0 },
    { label: 'the armhole across the forearm seam, deg', drafted: (m) => vincentSleeveJoinSet(m).breaks.forearmSeam, plate: 0 },
    { label: 'the armhole across the hindarm seam, deg', drafted: (m) => vincentSleeveJoinSet(m).breaks.hindarmSeam, plate: 0 },
    { label: 'the two hindarms, topsleeve', drafted: (m) => vincentSleeveChecks(m).topHindarm, plate: () => vincentSleeveChecks().underHindarm },
  ],
  open: [
    'THE BALANCE. Diagram 54\'s square — long arm from the forearm pitch toward the middle of the flap pocket, the short arm square to it through the back pitch, A → B the balance — gives about 3.7in on the drafted coat, and Diagram 54 draws its own A → B about 3.6. p. 31\'s sleeve draws 5 → 1 at 4.26. The construction is drafted; the plate\'s figure is above. Is the long arm hung where the system means?',
    'THE WIDTH OF TOPSLEEVE is D → B "straight" with the back turned onto the forepart at the shoulder seam, as Diagram 54 draws the back laid there: the back pitch D to the forearm pitch B across the armhole. Diagram 54\'s own D → B measures 9.4 and p. 31\'s 1 → 9 9.3. Taken through the drafted shoulder seam\'s sewn transform.',
    'WHERE 32½ SWINGS TO. "Continue to wrist or full length, as at 32½" gives the distance (the length to cuff less the length to elbow, on from 21½) and no direction. p. 31 draws the cuff\'s forearm corner on the line squared down from O, and the cuff square to 21½ → 32½ — so 32½ is turned until that holds, and the 1½ the plate prints beside the forearm corner comes out at 1.48. Lesson 13\'s other method, the cuff swept about 9, is not used.',
    'THE LENGTHS ALLOW FOR "THE WIDTH OF THE BACK AS CUT" less ¾in: the back as cut is taken as the across-back plus ½ (its 7½ on line 5), so 9 → 21½ is the elbow length less 6¾. p. 31 draws 9 → 21½ 13.9 against 14.75, and 9 → 32½ 25.5, about what the draft gives.',
    'THE HINDARMS ABOVE THE ELBOW. Lesson 13: "slightly hollow 9 to 21½", and the undersleeve "after the manner of the topside sleeve". p. 31 draws the topsleeve\'s within 0.07in of straight and the undersleeve\'s 0.19 ROUND. Drafted straight off each corner and arriving at the elbow on the round below it, so they come out as those two ends leave them. Hollowed, as the text says?',
    'THE UNDERSLEEVE\'S 2½ is the brief\'s 2½in in from 5; Lesson 13 makes it "one-third of this measure", 2.4 on the drafted undersleeve width.',
    'THE UNDERSLEEVE CAP AT 5. Drawn even about the ¼in hollow, deepest at UH (the tailor: "it should be steepest at the ¼"), so it comes into 5 as flat as it leaves 2½, as p. 31 draws it. The top cap comes into 5 nearly plumb, so once sewn the armhole turns a corner of about 36° at the forearm seam. Is that corner the trade\'s, eased away in setting the sleeve, or should the top cap come into 5 flatter?',
    'THE CAP\'S EASE over the coat\'s armhole is printed above; the book says only "Plenty of fulness will be found in this sleevehead".',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftVincentSleevePieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => vincentSleeveAnnotations(draftVincentSleeve(m).points),
  points: (m) => describePoints(VINCENT_SLEEVE_POINTS, draftVincentSleeve(m).points),
  // No `joins`, for the reason the coat's side seam is withheld
  // (`loungeJacketJoins.ts#vincentJacketJoins`): both seams cross the sleeve's armhole where
  // it runs nearly along them, at the two pitches, and with the armhole carried across on one
  // direction the undersleeve's corner is acute at both — its sewing corner falls 1.1in from
  // the topsleeve's at 5. Laid on each other the undersleeve slides up the seam, which
  // `test/draft/allowances.test.ts` reads as lapping away. `vincentSleeveJoinSet` keeps both,
  // and the drawn spans above print their breaks.
};
