/**
 * The LAB sleeve, behind the `DraftModule` interface.
 *
 * It takes the lounge's three measures and a sleeve length, because it is that coat's
 * sleeve and is measured on that coat's armhole — the same arrangement MTOC's sleeve has
 * with Diagram 15 and Müller's with its own jacket.
 *
 * Its plate is declared **`plateUnframed`**, for the reason the lounge's is: the only
 * drawing is a photograph of a paper draft taken at an angle, and a perspective
 * distortion has no scale-and-offset frame. So it is shown beside the draft and never
 * under it, and every shape figure here is a guess with nothing to hold it up to.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { LAB_SLEEVE_POINTS, draftLabSleeve, frontRunShaperScale } from './sleeve';
import { draftLabSleevePieces, labSleeveAnnotations, labSleeveChecks, labSleeveJoins } from './sleevePieces';
import {
  ARMHOLE_NET,
  CROWN_OVER_BACK_PITCH,
  FRONT_RUN_SHAPER_FROM,
  FRONT_RUN_SHAPER_TO,
  LAB_SLEEVE_EXAMPLE_MEASURES,
  NOTCH_BEARING,
  labPitches,
  labSleeveArmhole,
  validateLabSleeve,
  type LabSleeveMeasures,
} from './sleeveMeasures';

export const LAB_SLEEVE_MODULE: DraftModule<LabSleeveMeasures> = {
  key: 'lab-sleeve',
  name: 'Sleeve (LAB)',
  source: {
    book: 'lab',
    bookTitle: 'The London Academy of Bespoke — course notes',
    at: 'the `sleeve` tab, the printed "Main calculations for top Sleeve", and the brown-paper draft numbered 0–16',
    plate: 'docs/sources/lab/sleeve/draft-0-16.jpg',
    plateUnframed:
      'A photograph of a hand-worked paper draft taken at an angle, like the lounge\'s. Its distortion is a perspective one, so no scale-and-offset frame rectifies it and none is written: shown beside the draft, never under it. What it is still good for is directions and the order of marks along a line — the ticks on the back pitch line come out 2, 7, 6, 5, 4, which is the order this reading predicts.',
  },
  note: 'The LAB lounge\'s own sleeve, drafted off that coat\'s armhole. The sheet draws the top sleeve complete and MARKS the under sleeve — 4X, 15, 16 — without drawing it; the under half here is those marks read with the tailor\'s own pivot and its head built to run on from the top\'s cap across both seams. Two of the top\'s amounts are lost in transcription and the school\'s second sleeve supplies them',
  fields: [
    { key: 'sleeveLength', label: 'Sleeve length', hint: 'Taken from the CENTRE BACK — the across-back is deducted from it. 32¼in is what the paper\'s own "24 1/2" works out at' },
    { key: 'chest', label: 'Chest', hint: 'Redrafts the coat this sleeve is measured on, and carries the working scale' },
    { key: 'waist', label: 'Waist', hint: 'The coat\'s. It moves the forepart\'s side seam a little, and so this armhole' },
    { key: 'height', label: 'Height', hint: 'The coat\'s — the waist length and the full length are read off it' },
  ],
  exampleMeasures: LAB_SLEEVE_EXAMPLE_MEASURES,
  validate: validateLabSleeve,
  figures: [ARMHOLE_NET, CROWN_OVER_BACK_PITCH, FRONT_RUN_SHAPER_FROM, FRONT_RUN_SHAPER_TO, NOTCH_BEARING],
  drawn: [
    {
      label: 'the cap, against the page\'s own "Top Sleeve = Front armhole + 1½" — THE CHECK THAT DOES NOT AGREE',
      drafted: (m) => labSleeveChecks(m).cap,
      plate: 10.36 + 1.5,
    },
    {
      label: 'front pitch to back pitch WALKED on the coat, against the page\'s "½ armhole + 1" — two ways at the same figure, and nothing ties them',
      drafted: (m) => labPitches(m).frontToBack,
      plate: 10.36,
    },
    {
      label: 'the coat\'s armhole as this repo draws it (the tailor\'s margin note works a 20in one)',
      drafted: (m) => labSleeveArmhole(m).drafted,
      plate: 20,
    },
    {
      label: 'the front run\'s shaper lay, its realised scale — one shaper, one size; the morning coat\'s two portions sit at 0.82',
      drafted: (m) => frontRunShaperScale(draftLabSleeve(m).points),
      plate: 0.82,
    },
    {
      label: 'the under sleeve\'s head, against the page\'s own "Under Sleeve: Back armhole + 1" — built with no figure, and lands within a quarter inch of it',
      drafted: (m) => labSleeveChecks(m).underHead,
      plate: 8.36 + 1,
    },
    {
      label: 'the chord 1 → 16X, which the sheet\'s 1¼ makes the back armhole exactly (front armhole − ¾ − 1¼, and front = back + 2)',
      drafted: (m) => { const p = draftLabSleeve(m).points; return Math.hypot(p['16X'].x - p['1'].x, p['16X'].y - p['1'].y); },
      plate: 8.36,
    },
    {
      label: 'the armhole seam\'s corner at the FOREARM seam, the two heads sewn and opened — 0 by construction',
      drafted: (m) => labSleeveChecks(m).acrossForearmSeam,
      plate: 0,
    },
    {
      label: 'the armhole seam\'s corner at the HINDARM seam, the same way — 0 by construction',
      drafted: (m) => labSleeveChecks(m).acrossHindarmSeam,
      plate: 0,
    },
    {
      label: 'the corner the outline turns at the front pitch, where the forearm meets the cap',
      drafted: (m) => labSleeveChecks(m).atFrontPitch,
      plate: 0,
    },
    {
      label: 'the corner it turns at the back pitch, where the cap meets the hindarm',
      drafted: (m) => labSleeveChecks(m).atBackPitch,
      plate: 0,
    },
  ],
  open: [
    'THE UNDER SLEEVE IS READ OFF THREE MARKS, AND TWO THINGS IN IT ARE STILL YOURS TO CONFIRM. (1) Its top corner 16X: read as the swing from 1 through 4X (1 → 4 less 1¼) meeting the top\'s hindarm PIVOTED ABOUT 10 — your own method, said of MTOC\'s sleeve — with the apex 16 a notch leg beyond it, toward the head. The photograph puts 16 a quarter inch beyond the back pitch line and 1.5in below 4; this reading gives 0.13 and 1.49. (2) Its forearm is the top\'s own line — the paper rules no second one, and you confirmed it: "most english sleeves dont do a false forearm". (3) Its head, 1 → 16, is the sheet\'s OWN DRAWN LINE — the pencil curve that leaves 1 toward the cuff, lies along the 0 line for an inch and runs up to 16 — read by eye off the cap photograph and scaled between the draft\'s 1 and 16, its ends carried across the seams from the top\'s cap. It comes out 9.23in against the page\'s "Back armhole + 1" = 9.36, told nothing of that figure. Is the drawn hollow the shape you would cut?',
    'THE CROWN LINE IS THE ONE STATION LEFT UNDERIVED, AND IT IS YOUR CALL. Every other station on this frame is a height measured on the coat — 0 the chest line, 1 the front pitch\'s stand above it, 2 the back pitch\'s. 3 is "52 from 50 = 49 to 47" and 47 is on paper this repo does not have, so what is drafted is the GAP between 3 and 2: the slider `crownOverBackPitch`, crown beyond the back pitch line, committed at 2in. Three ends bear on it, 0.71in apart, and none of them derives it — 2in as committed, 1.67in as the cap sheet draws the gap against its own chord, 1.29in as what closes the cap rule exactly. Which do you want?',
    'THE CAP COMES OUT 0.97in OVER WHAT THE PAGE ALLOWS IT. "Top Sleeve = Front armhole + 1½" wants 11.86in on this coat\'s 18.7in armhole; the head as constructed measures 12.83in. Nothing is fudged to close it. What is left is the crown line above, the 1½in of ease, or the armhole it is taken on (see the next line). The crown gap that closes it exactly is 1.29in, against the 2in shipped and the 1.67in the cap sheet draws.',
    'THE ARMHOLE IS MEASURED ON THE DRAFTED LINE, AND THE PAGE SAYS NET. "½ Arm hole circumference net + 1" — and the lounge is drafted to the CUT line, ¼in outside the sewing line all the way round, which is worth about 1½in on a hole this size. `armholeNet` — net armhole over the drafted one — is that difference as a slider, committed at 0. What argues for 0: walking the coat\'s armhole from pitch to pitch over the shoulder gives 10.57in against the formula\'s 10.36in on the drafted line — a fifth of an inch apart, where the net reading would put them half an inch apart. What argues against it: the tailor\'s own margin note on this plate works a 20in armhole, 11 front and 9 back, where this coat draws 18.7.',
    'THE TOP HEAD\'S FRONT RUN IS YOUR SHAPER LAY. "topscye curve (suggestion)" on the Shaper page: portion 12.57–18.40 of the armhole shaper between 1 and 7, not turned over, at scale 0.836 — the front run: the shaper cut at, 1 end and 7 end are the two sliders. It is a hollow: it leaves 1 at 62° to the forearm line and arrives at 7 at 19°, standing 0.38in on the piece\'s side of the straight line the sheet draws, which is "steeper, from 7 heading towards 0 before curving out to 1" read from 7 downward. The round from 7 to the crown takes the lay\'s arrival direction and turns one way into 3X; the head changes sign once, at 7. What follows from it: the under head leaves 1 at 118°, continuing the cap across the forearm seam, where the sheet\'s drawn under head leaves nearer 140°. PARKED: on seeing it drawn the tailor said "its not quite right but lets leave it for now" — the head as it stands is a first lay, not a settled shape, and the next sitting should start here.',
    'THE FRONT PITCH IS "THE DIAGONAL FROM 20" — your reading, and the distance is not given. Taken here as the bisector of the corner at 20 (the chest line back to 39, the square up to 21), struck until it strikes the drawn scye. Nothing states the 45°; what supports it is that the walk it produces lands a fifth of an inch from the page\'s own front armhole. The back pitch is 10, which needs no reading at all.',
    'WHAT 0 IS, AND WHAT 47, 49 AND 50 ARE. Neither sheet says what 0 is, and the marks its first two steps measure between are on paper this repo does not have. Read on your instruction — "front is diagonal from 20", so 0-1 is about a half — as the coat\'s CHEST LINE, with each station a height measured on the coat above it: 1 the front pitch\'s stand, 2 the back pitch\'s (10, at half the depth of scye). This repo strikes the diagonal from 20 as that corner\'s own bisector and gets 0.33in where you expect about 0.5, the difference being the diagonal\'s slop rather than a second reading. The three sheets\' own drawings put 0-1 at 8 to 10 per cent of 0-2, against the 7 per cent this reading gives and the 30 per cent that reading 0-1 and 0-2 as the armhole\'s two halves gives.',
    'THE SEAM-ALLOWANCE V AT 16 — your reading: "that line is the hindarm 1 seam in. 16 is the top of the triangle. we have similar notches signifying the seam allowance as for the mtoc sleeve." Drafted as MTOC Vol. II\'s UT and the Tailor & Cutter\'s SU are: the cut corner 16X is where the swing from 1 meets the pivoted hindarm, the outline steps ¼in from 16X to the apex 16 at `notchBearing` off the hindarm produced, the head starts at 16, and a ¼in tick runs from 16 back to the hindarm\'s line at 16N. The bearing is a GUESS at the 39° both plates draw — the slider `notchBearing`, "Notch step at 16, bearing off the hindarm produced": at it the apex stands 0.16in inside the hindarm\'s line, not the ¼ your "1 seam in" says; 90° would put it a full seam in and close the V to a plain step.',
'THE TWO HEADS TOGETHER ARE 17.8% BIGGER THAN THE ARMHOLE THEY GO INTO, where the page\'s own two figures come to 13% and Müller asks 7 to 10 for a bespoke coat. The cap at 12.83in and the under head at 9.23 against 18.7in of armhole. All of the excess is the cap\'s, the line above: the under head is 0.13in under its own rule of 9.36.',
    'THE CUFFS ARE SQUARE AT THE HINDARM AND NOT AT THE FOREARM, AND THAT IS YOUR CALL. "Square the hind cuff": each piece\'s cuff leaves 10 square to its own hindarm and runs out straight into 9 — the sheet\'s ruled line 9 → 10 was already 91° to the top\'s hindarm, and sewn the two cuffs now run on in one line. "Square the front cuff too" was tried and taken out: with 9 and 10 where the sheet puts them the cuff meets the forearm at 102°, since 10 stands 1¼in nearer the cuff end than 9, and a run square at both ends has to be an S that bows 0.16in INTO the sleeve — "the hem is curving inward, that\'s not expected". Squaring the forearm end without the S moves a corner: rule square from 9 and the hindarm corner lands 1.12in up the hindarm from 10 (cuff 5.60in for 5.50); rule square from 10 and the forearm corner falls past 9, the forearm about 1.2in longer. Which, if either?',
    '`25 1/4` LABELS NOTHING THIS DRAFT DRAWS. It is pencilled on the line back from 10 to 4, where `24 1/2` is pencilled on the line back from 8 to 4 — and the second is the sheet\'s own formula, "8-4 = sleeve len − xback + 1/4", which lands exactly. On your rule the first cannot: pinned at 4 and swung from 9 to 10, a pivot keeps its radius, so 4 → 10 is 4 → 9, which is 24.33in — a shade SHORTER than 24 1/2, 9 standing half an inch across from 8. `25 1/4` is 24 1/2 plus the second sheet\'s ¾, and that ¾ is taken about C ("measure from C to E and make from C + 3/4"), which is not the same step taken about 4. So the ¾ went with C when C could not be placed. It leaves 4 → 10 drafted at 24.33 against a pencilled 25 1/4, and the hindarm edge 4 → 14 → 10 at 24.42. What is 25 1/4 the length of?',
    'NO VENT AND NO BUTTONS. The sheet marks neither, where Müller\'s sleeve chapter dimensions both. Not invented.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftLabSleevePieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  joins: (m) => labSleeveJoins(m),
  skeleton: (m) => labSleeveAnnotations(draftLabSleeve(m).points),
  points: (m) => describePoints(LAB_SLEEVE_POINTS, draftLabSleeve(m).points),
};
