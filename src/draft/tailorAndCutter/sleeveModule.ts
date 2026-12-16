/**
 * The Tailor & Cutter's 1938 two-piece sleeve, behind the `DraftModule` interface.
 *
 * The lower half of p. 404, drafted off the reefer on the upper half — so it takes that
 * coat's three measures and one of its own, and its `SCYE` is that coat's armhole. Every
 * sleeve in this repo is drafted off its own coat's armhole, and this one is a
 * **two-piece**.
 *
 * What is new here is the evidence. LAB's sleeve has a photograph that cannot be framed
 * and Müller's has vector at a stated 1:6; this one has a Reduced Model that holds its
 * scale, so its drawn shape can be laid under the drafted one and argued with.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { CAP_TOP_FIGURES, REEFER_SLEEVE_POINTS, draftReeferSleeve, type ReeferSleevePointId } from './sleeve';
import { REEFER_SLEEVE_FIGURES } from './sleeveSeams';
import {
  draftReeferSleevePieces,
  reeferSleeveCapEase,
  reeferSleeveChecks,
  reeferSleeveSeamPairs,
} from './sleevePieces';
import { reeferSleeveJoins, reeferSleeveJoinSet } from './sleeveJoins';
import { draftReeferSleeveAnnotations } from './sleeveAnnotations';
import {
  PRINTED_SCYE,
  REEFER_SLEEVE_EXAMPLE_MEASURES,
  reeferSleeveDerived,
  validateReeferSleeve,
  type ReeferSleeveMeasures,
} from './sleeveMeasures';

const at = (m: ReeferSleeveMeasures, id: ReeferSleevePointId) => draftReeferSleeve(m).points[id];
const span = (m: ReeferSleeveMeasures, a: ReeferSleevePointId, b: ReeferSleevePointId): number =>
  Math.hypot(at(m, b).x - at(m, a).x, at(m, b).y - at(m, a).y);

export const TC_DB_REEFER_SLEEVE_MODULE: DraftModule<ReeferSleeveMeasures> = {
  key: 'tc-db-reefer-sleeve',
  name: 'D.B. Reefer sleeve (Tailor & Cutter, 1938)',
  source: {
    book: 'tailor-and-cutter',
    bookTitle: 'The Tailor & Cutter and Outfitting News, 15 April 1938',
    at: 'p. 404, lower half — the two-piece sleeve on the "Reduced Model D.B. Reefer" page',
    plate: 'docs/sources/tailor-and-cutter/db-reefer-1938/plate.jpg',
  },
  note: 'The reefer\'s own two-piece sleeve, on the same page and drafted off that coat\'s armhole. Drawn lying down — cuff left, head right, forearm hollowed ¼ at the elbow along the bottom, hindarm rounded 1½ along the top. Four measures: the coat\'s three, and the sleeve\'s own Full Length. The two halves differ by ONE INCH at the forearm and THREE QUARTERS at the back corner, and those two figures are the whole of what the page says about their relation',
  fields: [
    { key: 'breast', label: 'Breast', hint: 'Carries the scale, and redrafts the coat this sleeve is measured on' },
    { key: 'sleeveLength', label: 'Sleeve length', hint: 'The page\'s `Full Length ---- 23½″ ⊙` — the drawn target at the head of the sleeve out to the cuff, along the forearm line' },
    { key: 'waistLength', label: 'Waist length', hint: 'The coat\'s. Nothing in the sleeve reads it; it is here because the sleeve is drafted on the coat\'s armhole and the coat wants telling' },
    { key: 'fullLength', label: 'Full length', hint: 'The coat\'s, for the same reason' },
  ],
  exampleMeasures: REEFER_SLEEVE_EXAMPLE_MEASURES,
  validate: validateReeferSleeve,
  figures: [...CAP_TOP_FIGURES, ...REEFER_SLEEVE_FIGURES],
  // Spans the plate draws, against what the draft builds. Unlike CPG's, MTOC's and First
  // Course's engravings these ARE evidence: the frame is fitted from the page's own construction
  // lines and is right to within 0.02in.
  drawn: [
    { label: 'the crown depth (½ SC − ¾, on the target\'s vertical)', drafted: (m) => at(m, 'TR').y - at(m, 'O').y, plate: 8.24 },
    { label: '1/12 SCYE, the target forward to B', drafted: (m) => at(m, 'O').x - at(m, 'B').x, plate: 1.48 },
    { label: '...and what the PRINTED 18½ would make it — the check that does not agree', drafted: () => PRINTED_SCYE / 12, plate: 1.48 },
    { label: '¼ SCYE − ¾, B forward to the underarm point', drafted: (m) => at(m, 'B').x - at(m, 'FA').x, plate: 3.78 },
    { label: '...and the printed 18½\'s version of that', drafted: () => PRINTED_SCYE / 4 - 0.75, plate: 3.78 },
    { label: 'Half Way A-B, above the base line', drafted: (m) => at(m, 'HW').y - at(m, 'B').y, plate: 4.5 },
    { label: '⅙ SC + ¾, the under sleeve\'s forearm corner up the underarm vertical', drafted: (m) => at(m, 'UP').y - at(m, 'UF').y, plate: 3.32 },
    { label: 'the 1in between the two forearm corners at the cap', drafted: (m) => at(m, 'UF').y - at(m, 'FA').y, plate: 1.02 },
    { label: '9in, the underarm point forward to the elbow', drafted: (m) => at(m, 'FA').x - at(m, 'E').x, plate: 9.08 },
    { label: 'the forearm\'s ¼ hollow at the elbow', drafted: (m) => at(m, 'EF').y - at(m, 'E').y, plate: 0.23 },
    { label: 'and the 1in between the two forearms there', drafted: (m) => at(m, 'EU').y - at(m, 'EF').y, plate: 0.97 },
    { label: 'the Full Length, the target forward to the cuff', drafted: (m) => at(m, 'O').x - at(m, 'F').x, plate: 23.36 },
    { label: 'the 1½ the cuff line stands beyond it', drafted: (m) => at(m, 'F').x - at(m, 'C0').x, plate: 1.37 },
    { label: 'the cuff width (⅓ SC − 1)', drafted: (m) => at(m, 'C1').y - at(m, 'C0').y, plate: 4.99 },
    { label: 'the ½ at the top of the cap, A to the top sleeve\'s back corner', drafted: (m) => span(m, 'A', 'T'), plate: 0.53 },
    { label: 'the ¾ below it, to the under sleeve\'s', drafted: (m) => at(m, 'T').y - at(m, 'U').y, plate: 0.65 },
    { label: 'the 1in between the two hem corners, along the hem', drafted: (m) => span(m, 'TH', 'UH'), plate: 0.99 },
    { label: 'the coat\'s armhole this sleeve is struck off, against the page\'s printed 18½', drafted: (m) => reeferSleeveDerived(m).scye, plate: PRINTED_SCYE },
    { label: 'the cap\'s ease over the armhole it is struck off, %, against Müller\'s 7–10 for a bespoke coat', drafted: (m) => reeferSleeveCapEase(m).easePercent, plate: 8.5 },
    { label: '...and the same cap over the PRINTED 18½, %', drafted: (m) => ((reeferSleeveCapEase(m).cap - PRINTED_SCYE) / PRINTED_SCYE) * 100, plate: 8.5 },
    { label: 'the corner the top sleeve turns at its forearm corner, deg', drafted: (m) => reeferSleeveChecks(m).topAtForearm, plate: 23 },
    { label: 'and at its back corner, deg', drafted: (m) => reeferSleeveChecks(m).topAtHindarm, plate: 49 },
    { label: 'the armhole across the forearm seam once the two halves are sewn, deg — nothing is what it should be', drafted: (m) => reeferSleeveJoinSet(m).breaks.forearmSeam, plate: 0 },
    { label: '...and across the hindarm seam, deg', drafted: (m) => reeferSleeveJoinSet(m).breaks.hindarmSeam, plate: 0 },
    { label: 'the two forearm seams, which are sewn to each other', drafted: (m) => reeferSleeveSeamPairs(m)[0]!.a, plate: () => reeferSleeveSeamPairs()[0]!.b },
    { label: 'the two hindarm seams, the same', drafted: (m) => reeferSleeveSeamPairs(m)[1]!.a, plate: () => reeferSleeveSeamPairs()[1]!.b },
  ],
  open: [
    'WHICH ARMHOLE `SCYE` IS. The page writes "Scye Circumference 18½″ For Sleeve" inside the coat\'s drawn armhole, and the coat as drafted comes out 17.7. The DRAWING agrees with the coat rather than with its own label: 1/12 SCYE is drawn 1.480 against 1.478 off the drafted armhole and 1.542 off the printed 18½, and ¼ SCYE − ¾ is drawn 3.776 against 3.683 and 3.875. Drafted off the coat\'s own armhole, because on this page a drawn span is evidence — and the printed figure is reported beside it above. The same disagreement is already the third line of the coat\'s own open list; it wants settling once, at whichever end you think is wrong.',
    'THE `HALF WAY A-B` MARK IS DRAWN ⅜in HIGH, AND IT IS THE WHOLE OF WHY THE CAP SITS INSIDE ITS OWN INK. Drafted at 4⅛in above the base line; its two dots sit 4.50 and 4.56 above it, and half of the drawn crown depth is 4.12 — on a frame that puts the crown depth itself within a hundredth of its own figure — and the drawn cap really is tangent to the target\'s vertical up there, holding within 0.05in of it from 3.93 to 5.48. Drafted at the page\'s words, as the coat\'s `¼ ↓` is. The cost is measured rather than guessed at: followed at matched heights the drafted cap runs 0.2in inside the drawn one at the top of the run and 0.8 at the bottom — and shifting the DRAWN line down by the 0.59in the two crowns differ by brings it back inside 0.25in the whole way. So the shape is right and the one mark is what is in dispute. Raise the crown and this draft follows the ink.',
    'THE `⅙ SC + ¾` IS DRAWN 3.32 AND THE FIGURE GIVES 3.75, AND IT IS WHAT MAKES THE UNDER SCYE TOO FULL. Measured from `UF`, the under sleeve\'s own forearm corner, which is where the drawing puts it: the `1"` between the two forearm corners is dimensioned separately below, with its own pair of arrows, and this label is written on the run above them against a point that belongs to the under sleeve. Taken from the base line the figure falls 0.59in short of the ink, which draws the mark 4.34 above it; taken from `UF` it is 0.43in long, so the datum is the better of the two and neither agrees with the drawing. The cost is the whole shape of the under scye: the mark sits that much high, the run has to reach it and still leave both seams true, and it comes out 0.84in forward of the underarm vertical at its fullest where the drawn one is 0.39, and 8.77in long. Drafted at the figure all the same. ⅙ SC + ¼ = 3.25 and ⅙ SCYE + ⅜ = 3.33 both land on the ink and both would restore the drawn scye; the glyph is not the answer — enlarged and unrotated it is plainly a 3 over a 4 — so it is the figure itself that wants an eye.',
    'WHAT PLACES THE TOP SLEEVE\'S BACK CORNER. The page writes `½` beside it and draws no direction. Drafted half an inch from A on the bearing the plate gives, 40° off plumb — the slider `capTopBearing`. What supports it: the hindarm chord ruled back to the cuff\'s top corner passes within 0.03in of the corner that bearing produces, so the ½ and the chord agree. What is missing: any statement of the direction.',
    'THE HEM\'S FAR END IS A MEASUREMENT. The hem is the straight from the cuff\'s top corner through the length point on the base line — the drawn line passes 0.09in from it — but both forearm edges finish BELOW the base line, and the page writes no figure for how far. Taken off the plate at 1.55in beyond the length point (`FOREARM_RUNOFF` in `sleeve.ts`), with the under sleeve\'s corner the drawn inch back up the hem from it. Everything else at the cuff is a transcription.',
    'THE UNDER SLEEVE\'S HINDARM IS NOT DRAWN. The plate rules ONE hindarm line and one chord for it, and says `¾` at the top. So the under half is drafted as the top half\'s hindarm finishing three quarters of an inch lower — same elbow point, same chord, same cuff corner — which leaves the two hindarms ¾in apart in length where the two forearms come out level. Müller\'s two-piece is built the same way and reports the same thing. Whether this sleeve is meant to be worked on over that ¾ or the under half\'s edge is meant to be its own line is a question for you.',
    'A DRAWN WEDGE ON THE UNDER SLEEVE\'S CAP, NOT DRAFTED. Just above the under half\'s forearm corner the plate cuts a small V into the cap, at about (19.68, 37.57) in the coat\'s frame — the same mark the coat\'s own back pitch is drawn with, which this repo reads there as a balance notch. It is not notched here, because there is one of them and no matching mark on the top sleeve\'s cap for it to be balanced against. Worth your eye on the plate.',
    'THE CAP IS 17% BIGGER THAN THE ARMHOLE IT IS STRUCK OFF, AND 12% BIGGER THAN THE ONE THE PAGE PRINTS. Both halves together come to 20.74in against the coat\'s drafted 17.73 — 17.0% — where Müller asks 7–10% for a bespoke coat. Against the printed 18½ the same cap is 12.1%. Nothing is fudged either way: the two numbers are printed side by side above. Nearly all of the excess is the under half, and all of that is the entry below: taking `⅙ SC + ¾` from `UF` puts the mark 0.4in above where the plate draws it, and a scye that has to reach the mark and still meet both seams true comes out 0.84in forward of the underarm vertical at its fullest where the drawn one is 0.39.',
    'THE TWO FOREARM SEAMS COME OUT 0.29in APART, 18.10 AGAINST 18.39. They are sewn to each other, and the under half is the longer — which is the way round a two-piece sleeve is usually worked, the under sleeve being eased onto the top over the elbow. It is not designed in: it falls out of the inch between the two edges and the inch between their hem corners, both of which the page writes. The two hindarms come out within 0.02in, which is what says the ¾ at the top is absorbed by the curve rather than left hanging.',
    'THE SEAM ALLOWANCE IS CARRIED, NOT READ. ¼in on every edge, the coat\'s, from MTOC Ch X p. 94 and First Course — this magazine\'s own house books. A sleeve hem is usually left with an inlay on top of that; the page draws none, so none is added.',
    'THE TOP CAP RAISED WHERE IT CROSSES B\'S VERTICAL, BY ¼in — YOUR INSTRUCTION, AND NOTHING THE PAGE SAYS. Where the cap runs from the crown at `CR` down to the underarm at `FA` it crosses the vertical `HW`–`B` 1.45in above the base line, and the run is taken through a point a quarter of an inch up that vertical instead (`CX`, the slider `capRaiseAtB`). At zero it is the plain run\'s own crossing and the cap keeps the shape it had. What it costs is the ink at that station — the drawn cap passes through the unraised crossing — and what it buys is a quarter inch less scoop in the deepest part of the top sleeve\'s scye. It carries into the under half as well, that cap taking both its ends from this one: the pair together come to 20.74in, and 20.99 at zero.',
    'THE UNDER SLEEVE\'S CAP IS NOT DRAWN THE WAY THE PAGE DRAWS IT. The page rules it as a straight from `UP` up to the back corner with a bow below; this draft runs one faired curve through `UP` instead, because the two ends are taken from the top sleeve\'s own cap carried across the two seams. That is what makes the armhole one line when the sleeve is sewn up — both breaks are zero where a straight and a chosen bow left 39.5° at the forearm and 6.1° at the back — and it is the argument MTOC\'s under half is built on, in the tailor\'s own words there: "it should be a continous shape when sewn up". The drawn straight is in any case drawn to a `UP` this draft cannot reach; see the entry above.',
    'THE TWO STEPS ARE DRAWN BUT NOT DIMENSIONED. The page writes nothing about them — it writes nothing about anything — but it DRAWS one at each end of the under sleeve\'s cap: a small V standing on the vertical the corner is on and kicking out toward the head. The forearm\'s is the clearer: legs of 0.247in, which is the seam to a thousandth, on a base of 0.386in with its apex 0.155in out, so 39° off plumb. The back corner\'s is the same mark drawn smaller, 0.18in legs on a 0.23in base. Drafted as ONE leg each — ¼in from the corner at the forearm\'s bearing, `underStepBearing`, with the cap leaving the step\'s end — which is MTOC\'s arrangement at its own 16 and 19 and the one you asked for. What is NOT drafted is the second leg: the page draws the V closing back onto the vertical, so its own cap ends 0.386in from the corner where this draft\'s ends a quarter inch out on the slant. Sewn, the top half\'s corner lands on the under half\'s step and the two caps read as one line.',
    'NO VENT, NO BUTTONS, NO PITCH MARKS. The page draws none of the three, where Müller\'s sleeve chapter dimensions the vent and its buttons and marks a front pitch. Not invented. The coat above does carry a back pitch — the drawn wedge at ¼ SC − ½ — and nothing on the sleeve is drawn to answer it.',
    'THE PRINT IS A SIXTH OF A DEGREE OUT OF SQUARE. The sleeve\'s base line falls about 2.5px over the 920px it is drawn across, where the coat above it is flat. That is print rather than construction and is not modelled, so the overlay drifts about a twentieth of an inch by the cuff.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftReeferSleevePieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftReeferSleeveAnnotations(draftReeferSleeve(m).points),
  points: (m) => describePoints(REEFER_SLEEVE_POINTS, draftReeferSleeve(m).points),
  joins: (m) => reeferSleeveJoins(m),
};
