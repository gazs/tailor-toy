/**
 * The SRJM two-piece sleeve behind the `DraftModule` interface. Its plate is a photograph
 * taken at an angle, so it is declared `plateUnframed` and shown beside the draft, as
 * LAB's sleeves are.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { SRJM_SLEEVE_EXAMPLE_MEASURES, validateSrjmSleeve, type SrjmSleeveMeasures } from './sleeveMeasures';
import { SRJM_SLEEVE_POINTS, draftSrjmSleeve } from './sleeve';
import { draftSrjmSleeveAnnotations, draftSrjmSleevePieces, srjmSleeveJoins } from './sleevePieces';

export const SRJM_SLEEVE_MODULE: DraftModule<SrjmSleeveMeasures> = {
  key: 'srjm-sleeve',
  name: 'Two-piece sleeve (SRJM, Lee Marsh)',
  source: {
    book: 'srjm',
    bookTitle: 'Savile Row Jacket Masterclass — Lee Marsh, course handout',
    at: '"Two Piece Sleeve Pattern — Top Sleeve / Under Sleeve", and the photographed draft numbered 0–18',
    plate: 'docs/sources/srjm/sleeve/draft.jpg',
    plateUnframed:
      'A photograph of the half-scale paper draft taken at an angle — the 0 line down its right edge leans and the cuff line is foreshortened — so its distortion is a perspective one and no scale-and-offset frame rectifies it. Shown beside the draft, never under it. It settles directions: 9 above 5, 16 out from 15, 10 between 13 and 14.',
  },
  note: 'The SRJM jacket\'s own sleeve, drafted off that coat\'s armhole: its front and back armholes swung for the crown, a third of the whole for the crown height, and the coat\'s underarm curve scaled onto the under sleeve\'s head — "using your side body". Takes a sleeve length and a cuff the handout never lists',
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
    '"COMPLETE YOUR UNDER-SLEEVE ARMHOLE USING YOUR SIDE BODY" — read as the sidebody used as a SHAPER: its underarm curve, 18S → 37 on the coat, scaled between the under sleeve\'s 18 and 6, so the head is one scoop of the coat\'s own shape, steep off 18 and level into 6. Laid on at true size from 6 it reaches only half way to 18, and running the rest on made an S.',
    '"0-1 FRONT PITCH MEASUREMENT. THE ¼ INCH MARK UP FROM CHEST LINE" — read as ¼in, the front pitch\'s own height above the chest line. The photograph draws 1 further above 0 than a quarter, but it is at the near edge of an angled photograph.',
    '"4-10 SLEEVE LENGTH" IS TAKEN PLUMB, AND THE PHOTOGRAPH DOES NOT DRAW IT SO. Here 10 is plumb below 4 and the cuff line level through it, so 10 falls 2.06in in front of 13 and 4.94 behind 14. In the photograph the line 4 → 10 leans forward about 7° and 10 sits about ⅜in behind 14, nearly on the 0 line, with the cuff line squared to that leaning line — which reads "Square across ½ cuff size plus 3/8 inches. Mark 13 mark 14 from 10" as ½ cuff back to 13 and ⅜ forward to 14. 13 and 14 land in the same places either way; what moves is 10, the tilt of the cuff line (about 9°, 13 rising an inch), and the elbow line squared off it. Not settled from an angled photograph; the tailor\'s.',
    'THE HEAD IS "3.4,5,4,6" — taken as 5 over 4 to 6, through the ½in at 7 and the 1in at 8. Level at the crown top and plumb into 6; neither is stated.',
    'THE FOREARM SEAM IS ONE LINE FOR BOTH PIECES, as drafted: 6 → 14 hollowed ½ at the elbow. Nothing moves the under sleeve\'s forearm off it, where every other two-piece sleeve here displaces both seams.',
    'THE CUFF IS NET here — "sleeve length minus 3/8 seam" is read as the seam at the head — and the step 9 → 5 is net.',
    'THE CAP EASE comes out as `srjmSleeveCapEase` prints it — both heads against the coat\'s drafted armhole — and the handout gives no figure for it to be checked against beyond "double check your armhole circumference".',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftSrjmSleevePieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftSrjmSleeveAnnotations(draftSrjmSleeve(m).points),
  points: (m) => describePoints(SRJM_SLEEVE_POINTS, draftSrjmSleeve(m).points),
  joins: (m) => srjmSleeveJoins(m),
};
