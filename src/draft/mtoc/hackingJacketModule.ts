/**
 * The S.B. Hacking (Sports) Jacket, behind the `DraftModule` interface.
 *
 * Composition over the same `JacketMeasures` as the lounge and the reefer — the same
 * eight measures and the same two scales — with the book's own worked example, which is
 * the lounge's an inch longer and a quarter inch wider across the back.
 *
 * The seat field's hint differs from the lounge's and the reefer's and it is not a slip: this
 * draft does not use the seat at all. Its 34 is an inch behind D *"for this style of
 * jacket"*, where the lounge's is the difference between the half chest and the half
 * seat. See `SKIRT_FLARE`.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { validateJacket, type JacketMeasures } from '../jacketMeasures';
import { HACKING_LAPEL_FIGURES, HACKING_EXAMPLE_MEASURES, HACKING_POINTS, draftHacking } from './hackingJacket';
import { HACKING_JACKET_FIGURES } from './hackingJacketSeams';
import { draftHackingPieces } from './hackingJacketPieces';
import { draftHackingAnnotations } from './hackingJacketAnnotations';
import { jacketJoinsOf } from './loungeJacketJoins';
import type { JacketPoints } from './loungeJacket';

export const HACKING_JACKET_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-hacking-jacket',
  name: 'S.B. Hacking (Sports) Jacket',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 19, pp. 107–109',
    plate: 'docs/sources/mtoc/hacking-jacket/diagram-19.png',
  },
  note:
    'The lounge made skirty: button-two fronts rolling to the waist, an inch of flare either side of D, ' +
    'side slits tacked at 19 and 34 with inlays left on, and a sloped pocket',
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. Both scales come off this — see jacketMeasures.ts' },
    {
      key: 'waist',
      label: 'Waist',
      hint: 'Waist girth. Applied once across both pieces, from 5 to 32 — and on this page WITHOUT the lounge\'s 2½in of ease, as printed. See waistPoint',
    },
    { key: 'seat', label: 'Seat', hint: 'Seat girth. Diagram 19 does not use it — the flare at 34 is style, an inch off D' },
    { key: 'naturalWaist', label: 'Natural waist', hint: 'A LENGTH, not a girth: nape to the natural waist. Plus ¼in for 2' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom of the coat. Plus ½in for 4. The book works 30in here, an inch longer than the lounge' },
    { key: 'xBack', label: 'X-back', hint: 'Half the across-back. Plus ONE SEAM at 12 — the centre back seam is sewn in the mark' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's. Diagram 19 does not use it" },
    { key: 'toCuff', label: 'To cuff', hint: "The sleeve's. Diagram 19 does not use it either" },
  ],
  exampleMeasures: HACKING_EXAMPLE_MEASURES,
  validate: validateJacket,
  // This draft's own: the gorge's hollow, the lapel edge's round and the notch and peak.
  // The two that shape the BODY — the back shoulder's hollow and the front scye's bearing
  // at SE — are the lounge's, declared and moved there; this draft takes their committed
  // values.
  figures: [...HACKING_JACKET_FIGURES, ...HACKING_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES],
  open: [
    'THE KEPT READINGS WORK DIAGRAM 15\'S EXAMPLE, not this page\'s. Every point this draft does not replace carries the lounge\'s record, and where that reading works a figure through it names Diagram 15. On this page\'s 30in full length and 8in x-back the numbers are: 4 at 30½in below the top line (the lounge\'s 29½), 12 at 8¼in from 1 (8), and 30–E 0.625in with 33 1¼in from B (0.583 and 1.167). The coordinates in the table are this draft\'s; the arithmetic in those readings is the lounge\'s.',
    'THE CHEST DART AT THE GORGE IS DRAWN AS A LINE, as the lounge\'s is, and this plate draws it much more raked: 2.81in below LN and 0.79in back over that drop, against the lounge\'s 3.35 and 0.33. p. 109 says nothing about it at all — the lounge\'s "not opened—seamed only" is being carried, and so is drawing it with no intake.',
    'The GORGE HOLLOW is 0.43in off the 24→LN chord — what a gorge leaving 24 flat draws on this construction, declared so it can be moved. The lounge’s same construction hollows 0.38 because its notch sits differently; the reefer’s, set by the tailor on the slider, is 1.04. p. 109 gives the gorge no figure at all.',
    'THE TWO BUTTONS ARE "BUTTON-TWO FRONTS" (p. 107) AND THE PITCH IS THE DRAWING’S: 4½in, drawn 4.56. The top one is the lounge’s ½in below 41 — which here is the dropped suppression line ⅜in under the waist, so the front rolls to a button at the waist as the model says. Diagram 19 draws the rings at −17.71 and −22.27 against its own 41 at −17.13.',
    'THE POCKET IS THE ONE HERE THAT IS NOT PARALLEL TO THE HEM. The tailor’s rule is that a hip pocket always runs parallel to the bottom hem, and every other coat in the repo does; this hem falls 0.083in per inch toward the front where this mouth rises 0.257, 19° apart. p. 107 is why — "slanting side pockets, with flaps" and "mark the moderate slope, as shown" — so the slant is the model. The flap over it is the lounge’s — 2in deep, its front corner rounded, its back end kicked out a quarter inch — but hung PLUMB rather than square to the mouth, the tailor’s rule for a slanted pocket ("the flap sides are more of a parallelogram, but the back side still flared out the same way"). Diagram 19 draws its back edge falling plumb but for the kick, where square to this mouth would carry it a quarter inch forward.',
    'THE TICKET POCKET IS NOT DRAFTED. "In some cases, an outside flapped ticket pocket is placed on the right forepart—about 1½″ above the side pocket" — Diagram 19 draws none, and "in some cases" is not a construction.',
    'THE PAGE AND THE PLATE DISAGREE AT 32, AND THE READING IS THE TAILOR’S. p. 109 prints "On the waist line apply ½ waist measure from 5 to 32" — no ease, where the lounge’s same instruction carries plus 2½in — and the engraving draws 2½in of it anyway. Reconciled without inventing an ease: the ½ waist is applied as CLOTH, the tape stepping the B–33 gap and both darts, which puts 32 at 18⅞in against a drawn 19.03 and leaves the under-arm dart at ⅝in, inside the book’s own ¾in cap. The lounge and the reefer keep the straight tape, because stepping theirs the same way would double their printed ease. See `waistPoint` for the two readings this replaced, and for the quarter inch it would move again if the tape should step the turnings too.',
    'THE SEAT MEASURE IS UNUSED IN THIS DRAFT. "19 from D is 1″ for this style of jacket" and "34 from D is the same as 19 from D", where the lounge derives 34 from the half seat less the half chest. So a hacking jacket cut for a big seat gets no more room over it than one cut for a small one — the flare is style, and the book says outright it "may be varied according to the amount of ‘flare’ required".',
    'HOW HIGH C AND F SIT ABOVE THE BOTTOM LINE is withheld — "slightly above the line squared from 4. This gives a certain rounded contour to the bottom edge." Drawn 0.31in and 0.35in; one figure of 0.3in serves both, and it is guessed at that precision rather than read.',
    'THE "DROPPED SUPPRESSION LINE" 41 SITS ON IS NOT DEFINED on the page. The plate draws 41 0.37in below the waist line with the suppression’s own line on the waist line itself, so it is read as the waist line dropped ⅜in at the front. Guessed at that rounding.',
    'THE POCKET’S HEIGHT AND SLOPE ARE THE DRAWING’S. The page says only "Use 37 as pocket centre and mark the moderate slope, as shown": the height is drawn 10.56in up from M, taken as 10½ (the lounge’s 9½ is never restated), and the slope is drawn at 0.257in per inch, 14.4°. Both darts die on the mouth, so the slope tilts them. The mouth’s LENGTH is the tailor’s 6½in standard, which this plate draws to within a sixteenth (6.37in).',
    'WHERE THE FRONT DART STARTS AND STOPS IS PLATE-ONLY. Neither of the lounge’s two rules carries: the top button is at the waist on a button-two front, and the drawn dart does not reach the pocket. Drawn closed at both ends, 4.27in below the chest line and 2.30in below the waist line; taken as 4¼ and 2¼. The under-arm dart is the one the book gives an end for — "terminated 2″ below the chest line".',
    'THE LAPEL PEAK AND THE NOTCH ARE STYLE, measured off the plate as offsets from 24 — the notch 2.92in forward and 3.19in down, the peak 6.33in forward and 3.85in down, against the lounge’s notch at 3.3 and 2.65. Measured along the notch line from the crease line that gives about 4.4in against the book’s "about 4″ wide at the top".',
    'THE INLAY IS AN INCH, NOT A ¼in SEAM. "Inlays are left on both back and forepart, as shown" — shown and not stated; the plate’s shaded strips run 0.95in on the back and 1.15in on the forepart. Taken as 1in, OUTSIDE the drafted line, because an inlay is cloth added when cutting rather than a turning inside the mark.',
    'THE LAPEL EDGE’S ROUND IS 0.89in, a declared figure with a slider. It is the making-up round the reefer’s page explains — "the finished edge of the lapel should be almost dead straight; this could not be accomplished if the round were not added" — over thirteen inches of roll here against the lounge’s five. The lounge’s 0.26 would leave the drafted edge 0.6in inside the drawn one.',
    'THE FOREPART’S SIDE SEAM BELOW 33 IS CONSTRUCTED, not followed off the plate as the lounge’s is: Diagram 19 runs that seam through its own shaded inlay for the whole length, which `plate-follow.py` cannot walk. The run is fully determined without it — plumb at 33, its frontmost point, and heading for F at the tack.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftHackingPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftHackingAnnotations(draftHacking(m).points),
  points: (m) => describePoints(HACKING_POINTS, draftHacking(m).points),
  joins: (m) => {
    const { points, edges } = draftHackingPieces(m);
    return jacketJoinsOf(points as unknown as JacketPoints, edges);
  },
  lapel: (m) => draftHackingPieces(m).lapel,
};
