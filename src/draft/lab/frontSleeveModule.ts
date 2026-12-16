/**
 * The second LAB sleeve, behind the `DraftModule` interface.
 *
 * Same measures as the first, because it is the same coat's sleeve measured on the same
 * armhole, and its plate is `plateUnframed` for the same reason: a photograph of paper,
 * taken at an angle.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { runLength } from '../../geom/arclen';
import { sewingLinesOf } from '../allowances';
import {
  LAB_FRONT_SLEEVE_POINTS,
  draftLabFrontSleeve,
  draftLabFrontSleevePieces,
  labFrontSleeveAnnotations,
} from './frontSleeve';
import { labSleeveChecks } from './sleevePieces';
import {
  ARMHOLE_NET,
  CROWN_OVER_BACK_PITCH,
  LAB_SLEEVE_EXAMPLE_MEASURES,
  validateLabSleeve,
  type LabSleeveMeasures,
} from './sleeveMeasures';

const cap = (m: LabSleeveMeasures): number => {
  const e = draftLabFrontSleevePieces(m).edges['cap']!;
  return runLength(e.start, e.segments);
};

export const LAB_FRONT_SLEEVE_MODULE: DraftModule<LabSleeveMeasures> = {
  key: 'lab-front-sleeve',
  name: 'Front Sleeve (LAB)',
  source: {
    book: 'lab',
    bookTitle: 'The London Academy of Bespoke — course notes',
    at: 'the brown-paper draft numbered 50–58, with its instructions written on the pattern',
    plate: 'docs/sources/lab/sleeve/draft-50s.jpg',
    plateUnframed:
      'A photograph of a hand-worked paper draft taken at an angle, like every LAB drawing here: the distortion is a perspective one and no scale-and-offset frame rectifies it. Shown beside the draft, never under it. It is still the only copy of the instructions — they are written on the pattern — so every `book:` line on this draft is read straight off it.',
  },
  note: 'The school\'s OTHER sleeve, and the same sleeve: fifteen steps that match the first sheet\'s one for one, in letters instead of numbers. It gives a range where the first gives a figure, and it is a fragment — its numbering starts at 50, so three of its spans are on paper this repo does not have',
  fields: [
    { key: 'sleeveLength', label: 'Sleeve length', hint: 'From the centre back. This sheet does not place its cuff at all — "E is found" — so the length rule is the sister sheet\'s' },
    { key: 'chest', label: 'Chest', hint: 'Redrafts the coat this sleeve is measured on, and carries the working scale' },
    { key: 'waist', label: 'Waist', hint: 'The coat\'s' },
    { key: 'height', label: 'Height', hint: 'The coat\'s' },
  ],
  exampleMeasures: LAB_SLEEVE_EXAMPLE_MEASURES,
  validate: validateLabSleeve,
  figures: [ARMHOLE_NET, CROWN_OVER_BACK_PITCH],
  drawn: [
    {
      label: 'the head, against this sheet\'s own "TOP SLEEVE HAS 1 1/2" EASE" over the front armhole — the same check the first sheet fails',
      drafted: cap,
      plate: 10.36 + 1.5,
    },
    {
      label: 'the head against the FIRST sheet\'s, drafted on the same body — the two sheets are one method; the first sheet\'s front run is the tailor\'s shaper lay',
      drafted: cap,
      plate: () => labSleeveChecks().cap,
    },
  ],
  open: [
    '47, 49 AND 50 ARE NOT ON THIS SHEET. The first three steps measure between them — "51 from 50 = 49 to 50", "52 " 50 = 49 to 47" — and the numbering starts at 50, so they belong to the coat, on paper this repo does not have. Read as heights above the coat\'s CHEST LINE, which is what "axis 1 to A" in the step between them says outright: 50 → A the front pitch\'s stand above that line, 50 → 51 the back pitch\'s. 47 stays unplaced, so 50 → 52 is drafted as the gap `crownOverBackPitch` instead of as a height. It sets the whole width of the sleeve and the height of its crown.',
    'C CANNOT BE PLACED, AND TWO STEPS USE IT. "C from D = 13 to 0 + 1/2" of seam" — the coat\'s own 13 → 0 is 9.12in, and swung from D that lands C off the sleeve altogether, where the photograph puts it about 3½in from D on the crown line. So "draw line from C to A" is drawn from 53X instead, and "measure from C to E and make from C + 3/4"" is drafted as the sister sheet\'s plain pivot instead — the ¾ is three quarters about C, which about D is a different step, so it goes with C rather than being carried across. Both are what the sister sheet does in the same words, so the drafted result is that sheet\'s; what is lost is whatever C was for. Which span on the coat is "13 to 0"?',
    '"E IS FOUND" — and not here. The cuff\'s forearm corner is placed by a step before 50. Taken from the sister sheet: the sleeve length less the across-back and a quarter inch, swung from D. The half inch above the axis is this sheet\'s own.',
    'THREE RANGES, DRAFTED AT ONE END. "1/2" to 5/8" at the elbow\'s hollow, "1 to 1 1/2"" at its round, and a cuff of "narrow 10, normal 11 to 11 1/2". Each is drafted at the amount the sister sheet states flat — ½in, 1in, and 11in — so the two drafts land on one figure and can be laid over each other. The other ends of the ranges are a fitting choice, not a reading.',
    'THE HEAD IS 0.76in OVER, AND THE SISTER SHEET\'S 0.97in. "TOP SLEEVE HAS 1 1/2" EASE" is written along the foot of this paper, and it is the same rule the calculations page states; the head as constructed measures 12.62in against 11.86in, where the sister sheet\'s, whose front run is the tailor\'s shaper lay, measures 12.83in. The crown gap that closes this sheet\'s check exactly is 1.44in. See `lab-sleeve`\'s open list, which sets out the three things that could be wrong. The crown line is the slider `crownOverBackPitch` — crown beyond the back pitch line — committed at 2in. Nothing here is fudged to close it.',
    'THE ARMHOLE IS MEASURED ON THE DRAFTED LINE AND THE CALCULATIONS PAGE SAYS NET, so `armholeNet` — net armhole over the drafted one — is a slider here as it is on the sister sheet, committed at 0. Everything on this draft is stepped off the two armhole halves, so it moves the width, the crown and the head together. The argument either way is in `lab-sleeve`\'s open list.',
    'G, I, J, K, 55 AND 58 ARE LETTERED ON THE PLATE AND NOWHERE IN THE TEXT. Six marks with no instruction beside them — 55 at the far end of axis line 5, 58 and J up by the crown, I and K along the top, G below 53X. Not drafted, and not guessed at.',
    'THE UNDER SLEEVE IS NOT DRAFTED HERE EITHER. This sheet is titled by its own note — "draw front sleeve" — and draws one complete outline. The under half\'s cap length is on the other sheet ("back armhole + 1") and its frame is on neither.',
    'THE ELBOW IS HALVED BETWEEN THE CORNERS, NOT BETWEEN THE CONSTRUCTION POINTS. "56 = 1/2 of E to A" where the sister sheet writes "1/2 0 to 8". Both land ON the line the forearm runs between — this sheet says so outright, "square across from A to E line", and the sister sheet\'s plate draws its 11 on the 0 → 9 line rather than the 0 → 8 one. The two come out 0.075in apart, which is the whole visible difference between the two drafts below the head.'
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftLabFrontSleevePieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => labFrontSleeveAnnotations(draftLabFrontSleeve(m).points),
  points: (m) => describePoints(LAB_FRONT_SLEEVE_POINTS, draftLabFrontSleeve(m).points),
};
