/**
 * The SRJM two-piece sleeve behind the `DraftModule` interface. Its plate is a photograph
 * taken at an angle, so it is declared `plateUnframed` and shown beside the draft, as
 * LAB's sleeves are.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLine } from '../allowances';
import { SRJM_SLEEVE_EXAMPLE_MEASURES, validateSrjmSleeve, type SrjmSleeveMeasures } from './sleeveMeasures';
import { SRJM_SLEEVE_POINTS } from './sleeve';
import { draftSrjmSleevePieces, sewnUnderSleeve, srjmSleeveJoins } from './sleevePieces';

export const SRJM_SLEEVE_MODULE: DraftModule<SrjmSleeveMeasures> = {
  key: 'srjm-sleeve',
  name: 'Two-piece sleeve (SRJM, Lee Marsh)',
  source: {
    book: 'srjm',
    bookTitle: 'Savile Row Jacket Masterclass — Lee Marsh, course handout',
    at: '"Two Piece Sleeve Pattern — Top Sleeve / Under Sleeve", and the photographed draft numbered 0–18',
    plate: 'docs/sources/srjm/sleeve/draft.jpg',
    plateUnframed:
      'A photograph of the half-scale paper draft taken at an angle — the 0 line down its right edge leans and the cuff line is foreshortened — so its distortion is a perspective one and no scale-and-offset frame rectifies it. Shown beside the draft, never under it. It settles directions: 9 along the crown from 5, 16 out from 15, 10 between 13 and 14.',
  },
  note: 'The SRJM jacket\'s own sleeve, drafted off that coat\'s armhole: its front and back armholes swung for the crown, a third of the whole for the crown height, and the coat\'s underarm curve laid at true size on the under sleeve\'s head — "using your side body". Takes a sleeve length and a cuff the handout never lists',
  fields: [
    { key: 'sleeveLength', label: 'Sleeve length', hint: 'From the crown top at 4 to the cuff. Not in the handout\'s list; read off the photograph at about 24¾' },
    { key: 'cuff', label: 'Cuff', hint: 'The cuff\'s round; half of it plus ⅜ is 13 → 14. Not in the list; the photograph\'s pencilled "13¼"' },
    { key: 'chest', label: 'Chest', hint: 'Redrafts the coat this sleeve is measured on' },
    { key: 'scyeDepth', label: 'Depth of scye', hint: 'The coat\'s' },
    { key: 'backNeckToWaist', label: 'Back neck to waist', hint: 'The coat\'s' },
    { key: 'neckSize', label: 'Neck size', hint: 'The coat\'s' },
    { key: 'halfBack', label: 'Half back', hint: 'The coat\'s — moves 12, and with it the back pitch and 0 → 2' },
    { key: 'halfWaist', label: 'Half waist', hint: 'The coat\'s; the sleeve does not read it' },
    { key: 'hip', label: 'Hip', hint: 'The coat\'s; the sleeve does not read it' },
    { key: 'shoulder', label: 'Shoulder', hint: 'The coat\'s — moves 16 and 34, both ends of the armhole the crown is swung from' },
    { key: 'jacketLength', label: 'Jacket length', hint: 'The coat\'s; the sleeve does not read it' },
  ],
  exampleMeasures: SRJM_SLEEVE_EXAMPLE_MEASURES,
  validate: validateSrjmSleeve,
  open: [
    'THE SLEEVE LENGTH AND THE CUFF ARE NOT IN THE MEASURES LIST. "4-10 sleeve length minus 3/8 seam" and "½ cuff size plus 3/8" are the only mentions. The cuff is taken as the "13¼" pencilled on the sheet, which makes 13 → 14 about 7in, the drawn cuff; the sleeve length as the drawn 4 → 10, about 24¾in. Both are the tailor\'s to correct.',
    'UNDER SLEEVE. The ⅜in allowance is measured across the seam. True the diagonal step at 18 until the two inside pencil marks at 5 and 18 are level. Both steps are net.',
    '"0-1 FRONT PITCH MEASUREMENT. THE ¼ INCH MARK UP FROM CHEST LINE" — read as ¼in, the front pitch\'s own height above the chest line. The photograph draws 1 further above 0 than a quarter, but it is at the near edge of an angled photograph.',
    'CUFF. The photograph puts 14 on the dotted line from 6 close to 10. Read the instruction as half the cuff back from 10 to 13 and ⅜in forward to 14, squared to 4 → 10. The lean follows from those distances.',
    'THE HEAD. Fair the top from 5 through 7, 4 and 8 to 6. Read 9 as ⅜in along the curve from 5. Carry the direction at 5 across the hindarm to 18S. Lay the sidebody with 37 on 0 and turn the last two seam widths into SUF to carry the top cap smoothly across the forearm.',
    'FOREARM. Read 6 as the top corner (FA) and 0 as the under corner (UF). Carry the ½in between them through the elbow and along the cuff. The method follows the 1938 reefer. Marsh gives no separate inset figure.',
    'THE CUFF IS NET here — "sleeve length minus 3/8 seam" is read as the seam at the head.',
    'THE SEAM WALK. Walk from the inside intersections to the net cuff. True the under cuff at both ends to match the top. The worked example gives 23.19in at the hindarm, 16.74in at the forearm and 1.26in of cap ease, almost all above the pitches.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftSrjmSleevePieces(m, tuning);
    return { pieces, annotations, sewingLines: { topsleeve: sewingLine(rings.topsleeve!), undersleeve: sewnUnderSleeve(rings.undersleeve!).outline } };
  },
  skeleton: (m) => draftSrjmSleevePieces(m).annotations,
  points: (m) => describePoints(SRJM_SLEEVE_POINTS, draftSrjmSleevePieces(m).points),
  joins: (m) => srjmSleeveJoins(m),
};
