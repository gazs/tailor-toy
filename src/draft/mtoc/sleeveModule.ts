/**
 * The sleeve, behind the `DraftModule` interface.
 *
 * It takes the **jacket's** measures type, unchanged, because it is the jacket's sleeve:
 * `toElbow` and `toCuff` were put in `jacketMeasures.ts` for this draft and sat unused
 * while Diagram 15 was built. The panel's fields are the same eight; what changes is which
 * of them do any work — the sleeve uses three, and takes everything else off the coat's own
 * armhole (`sleeveScye.ts`).
 *
 * So changing the chest here redrafts the jacket first and the sleeve after it, which is
 * exactly the dependency the book describes and the reason there is no separate example
 * body to keep in step.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { JACKET_EXAMPLE_MEASURES, validateJacket, type JacketMeasures } from '../jacketMeasures';
import { SLEEVE_POINTS, draftSleeve } from './sleeve';
import { draftSleevePieces } from './sleevePieces';
import { draftSleeveAnnotations } from './sleeveAnnotations';
import { sleeveJoins } from './sleeveJoins';

export const SLEEVE_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-sleeve',
  name: 'Sleeve',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 24, pp. 122–125',
    plate: 'docs/sources/mtoc/sleeve/diagram-24.png',
  },
  note: "MTOC's sleeve for every coat in the chapter — drafted off the lounge jacket's own scye, not off the body",
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Sets the working scale, and redrafts the coat whose armhole this sleeve is measured off' },
    { key: 'toCuff', label: 'To cuff', hint: 'The sleeve length, less the across-back and two seams' },
    { key: 'xBack', label: 'X-back', hint: 'Deducted from the to-cuff measure, as the book says' },
    { key: 'toElbow', label: 'To elbow', hint: 'Not used: 15 is placed by the scale here. The book offers the elbow measure as an alternative' },
    { key: 'waist', label: 'Waist', hint: "The coat's — it moves the armhole a little, and so this sleeve" },
    { key: 'seat', label: 'Seat', hint: "The coat's" },
    { key: 'naturalWaist', label: 'Natural waist', hint: "The coat's" },
    { key: 'fullLength', label: 'Full length', hint: "The coat's" },
  ],
  exampleMeasures: JACKET_EXAMPLE_MEASURES,
  validate: validateJacket,
  open: [
    'THE CUFF CARRIES NO BUTTONS AND NO VENT YET, and Diagram 24 cannot settle either: its three sections draw the head, the two halves and the inlay, and the cuff end at 10–18–12 is plain — no vent line, no button marks, not a tick. The chapter only ever says how MANY, and leaves it open at that: "The cuffs carry one, three or four buttons, according to taste" (the reefer, p. 98) and "cuffs have three or four buttons" (the dinner jacket, p. 113). So the placement is the tailor’s to give, and it is deferred rather than guessed.',
    'WHAT IS ALREADY DECIDED FOR IT: the SIZE. A cuff button is 24 ligne — 15 mm, 0.591in — against the 32L the coat fronts take (`loungeJacket.ts#BUTTON_DIAMETER`, which states the ligne). The nearest drafted comparison is the German sleeve, whose own page does dimension all of it: a 9 cm vent, the lowest button 3.5 cm up the hindarm seam, 1.5 cm apart, 1.2 cm in from the seam (`muller/twoPieceSleeve.ts`). Those are that system’s figures in that system’s units and do not carry over; they are what to hold this sleeve’s answer against.',
  ],
  draft: (m) => {
    const { pieces, annotations, rings } = draftSleevePieces(m);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftSleeveAnnotations(draftSleeve(m).points),
  points: (m) => describePoints(SLEEVE_POINTS, draftSleeve(m).points),
  // The forearm and the hindarm, laid flat on the tailor's own correspondence: 2 onto S16 and
  // 7 onto S19, which is what makes the two heads one armhole. `sleeveJoins.ts` has it in full.
  joins: sleeveJoins,
};
