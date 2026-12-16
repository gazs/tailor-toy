/**
 * The LAB lounge jacket, behind the `DraftModule` interface.
 *
 * Pure composition, as every module here is — except in one place: its plate is declared
 * **`plateUnframed`**. The only drawing of this draft is a photograph, taken at an angle,
 * of a hand-worked paper draft, and its distortion is a perspective one rather than a
 * scale and an offset, so no honest `<image>-frame.json` can be written for it. A frame
 * fitted to the drafted points would make the overlay agree with the draft by
 * construction, which is worse than no overlay: it would turn the checking instrument
 * into a mirror.
 *
 * So the photograph is committed and named all the same, and the viewer shows it **beside**
 * the draft — a book open on the bench is worth having even when it cannot be laid under
 * the work, and it is the only thing that settles a direction here. What it cannot do is
 * go under, and the panel greys the Overlay box out with the reason on it rather than
 * hiding the box and leaving that to be read as "no plate on file".
 *
 * The cost is real and is stated here rather than buried: **every shape figure on this
 * draft is a guess and none of them can be judged against a drawing to scale.** The
 * sliders still work; what is missing is the thing to hold them up to.
 */

import type { DraftModule } from '../registry';
import { LAPEL_EDGE_FIGURES } from '../lapel';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import {
  LAB_JACKET_EXAMPLE_MEASURES,
  validateLabJacket,
  type LabJacketMeasures,
} from './labMeasures';
import {
  LAB_JACKET_POINTS,
  LAB_LOUNGE_LAPEL_FIGURES,
  draftLabJacket,
  type LabJacketPointId,
} from './loungeJacket';
import { LAB_LOUNGE_FIGURES } from './loungeJacketSeams';
import { draftLabJacketPieces } from './loungeJacketPieces';
import { labJacketJoins } from './loungeJacketJoins';
import { draftLabJacketAnnotations } from './loungeJacketAnnotations';

/** One drafted point, for the `drawn` spans — short enough to read a span off in one line. */
const at = (m: LabJacketMeasures, id: LabJacketPointId) => draftLabJacket(m).points[id];

export const LAB_LOUNGE_JACKET_MODULE: DraftModule<LabJacketMeasures> = {
  key: 'lab-lounge-jacket',
  name: 'Lounge Jacket (LAB)',
  source: {
    book: 'lab',
    bookTitle: 'The London Academy of Bespoke — course notes',
    at: 'the `jacket` sheet, and the two photographed pages of handwritten steps',
    plate: 'docs/sources/lab/lounge-jacket/diagram.jpg',
    plateUnframed:
      'A photograph taken at an angle of a hand-worked paper draft, so its distortion is a perspective one and no scale-and-offset frame will rectify it. Shown beside the draft, never under it — and the tailor\'s own caveat is that "the diagram is for reference only, it is not going to be fully to scale".',
  },
  note: "An English lounge with a SIDEBODY. Three measures rather than eight — the scye depth, the across-back, the waist length and the full length are all formulas off the chest and the height — one scale instead of two, and a step list with almost no shaping in it",
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. The working scale (½ chest), the depth of scye and the across-back all come off it' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. Used once, in the check: ½ waist + 2½in of ease and make-up' },
    { key: 'height', label: 'Height', hint: 'The customer\'s height. The waist length is ¼ of it and the full length ½ of it less 4in' },
  ],
  exampleMeasures: LAB_JACKET_EXAMPLE_MEASURES,
  validate: validateLabJacket,
  figures: [...LAB_LOUNGE_FIGURES, ...LAB_LOUNGE_LAPEL_FIGURES, ...LAPEL_EDGE_FIGURES],
  // Not spans off a plate — there is no measurable plate. These are the figures the SOURCE
  // states, checked against what the draft builds, which is the only external ruler this
  // draft has. A mismatch here is a coding fault, not a plate's noise.
  drawn: [
    { label: '0 -> 1   the chest line (½ working scale = ¼ chest)', drafted: (m) => at(m, '0').y - at(m, '1').y, plate: 9 },
    { label: '0 -> 2   the waist line (¼ height)', drafted: (m) => at(m, '0').y - at(m, '2').y, plate: 16.5 },
    { label: '2 -> 3   the seat line (a flat 8in)', drafted: (m) => at(m, '2').y - at(m, '3').y, plate: 8 },
    { label: '0 -> 4   the hem line (½ height − 4in)', drafted: (m) => at(m, '0').y - at(m, '4').y, plate: 29 },
    { label: '0 -> 7   the back neck (⅙ scale + ¼in)', drafted: (m) => at(m, '7').x - at(m, '0').x, plate: 3.25 },
    { label: '1 -> 9   the across-back (⅛ chest + 3½in, + ¼in)', drafted: (m) => at(m, '9').x - at(m, '1').x, plate: 8.25 },
    { label: '9 -> 20  (¼ scale + 1in)', drafted: (m) => at(m, '20').x - at(m, '9').x, plate: 5.5 },
    { label: '20 -> 22 (⅙ scale + ½in)', drafted: (m) => at(m, '22').x - at(m, '20').x, plate: 3.5 },
    { label: '1X -> 23 the centre line (½ chest + 2½in)', drafted: (m) => at(m, '23').x - at(m, '1X').x, plate: 20.5 },
    { label: '28 -> 33 (⅙ scale)', drafted: (m) => at(m, '33').x - at(m, '28').x, plate: 3 },
    { label: '24 -> 24X the wrap (1¼in)', drafted: (m) => at(m, '24X').x - at(m, '24').x, plate: 1.25 },
    { label: '24 -> 34 the top button (4in up)', drafted: (m) => at(m, '34').y - at(m, '24').y, plate: 4 },
    { label: '9 -> 16  the back\'s own vertical, behind 9 (¾in)', drafted: (m) => at(m, '9').x - at(m, '16').x, plate: 0.75 },
    { label: '17 -> 31 the side seam\'s whole suppression (1in)', drafted: (m) => at(m, '31').x - at(m, '17').x, plate: 1 },
    { label: '20 -> 39 the under-arm cut (1/12 scale)', drafted: (m) => at(m, '20').x - at(m, '39').x, plate: 1.5 },
    { label: '22 -> A  the front dart\'s point (⅙ scale − ½in)', drafted: (m) => at(m, '22').y - at(m, 'A').y, plate: 2.5 },
  ],
  open: [
    'WHICH WAY THE ¾in AT 16 GOES, AND WHETHER IT IS ¾ OR ½. "9-16 ¾"; square down. find 17, 18, 19" gives the figure and not the direction. It is drafted BACK along the chest line, on the plate: the photograph draws the across-back vertical STOPPING at the chest line at 9, and a SECOND vertical squared down from a tick on the chest line behind it with 16 written under that tick — two offset lines, not one. Read as ¾in DOWN instead, which is how this file had it, 16 would land on 9\'s own vertical and place nothing, which is the argument that settled 12 → 13. But the plate\'s own gap measures about ½in rather than ¾ — 9 falls halfway between 17 and 31 on it, where ¾ puts it three quarters of the way — so the figure and the drawing disagree by a quarter inch. The text\'s ¾ is drafted. Two things corroborate the direction since: the line 31 → 9 produced to 14 lands a twelfth of an inch behind it, where ¾in down would put it well over half an inch out; and the back\'s side seam and the sidebody\'s back edge then come out 22.62in and 22.60in, which is the seam pair closing. **Is it ¾ back, or ½?**',
    'THE ARMHOLE BREAKS 25.6° AT THE SHOULDER SEAM, AND NOTHING PAYS FOR IT. Every other coat here carries the back scye\'s departure across the shoulder seam so that the armhole runs on smoothly; on this draft the run still cannot be built that way, now that the shoulder seam is 30 → 28. Carried across the sewn seam, the direction reaches 30 pointing down and BACKWARD while the chord to 21 runs down and forward — and 21 is plumb, being the armhole\'s frontmost point — so a curve holding both would have to be an S, which an armhole front is not. Drawn instead with 21 plumb and the depth free, the armhole turns 25.6° at the shoulder. Is that real — some coats are drafted with the forepart\'s scye eased on — or is 30 or 13 misplaced here?',
    'THE ARMHOLE BREAKS 10.8° AT THE SIDE SEAM, AND 5.2° AT THE SIDE PANEL SEAM. Both are what the source\'s own construction leaves once S is read as the seam line. At S the two edges sewn together are shaped differently — the back\'s side seam is hollowed a quarter inch and leaves 15 running 10.7° off plumb, the sidebody\'s back edge is ruled and leaves 14 plumb — so the sewing rotates the sidebody by that much and the armhole turns with it. The committed hollow is the FLOOR of what the back\'s two ends allow, so this is the smallest the break gets without moving a drafted point. The 7.8° at 39 is the wedge between the two pieces\' edges rather than a reading: 42 and 43 are ¼in either side of the 39 → 40 line, so the edges part there and the armhole turns by what is between them. It grew from 5.2° when the top of the cut was DRAWN instead of ruled — the two edges bow away from each other, which is what a fish does, and the sewing lays them at a wider angle.',
    'HOW MUCH SHAPE THE UNDER-ARM CUT SHOULD CARRY — `underArmCutBow`, and it is a slider. You said, shown it ruled: "I\'m just expecting more shape, similar to Müller at the same place." The top of the cut is now DRAWN: each leg leaves 39 on the chord the note gives — so the wedge there is untouched — and bows away from the cut\'s own line, which is what a fish does instead of running out to a corner and back. **Committed at 0.15in off the chord**, against the 0.36in Müller\'s front side seam above its own pocket stands — the same seam in the same place, and ruled there too until you asked. Two things move with the slider and neither is a book figure: the armhole\'s corner at 39, which is 12.2° at 0.15 and 5.2° ruled, and the two edges\' lengths. The corner where the ruled 43 → 44 takes over stays whatever the bow, because that run is the notes\' own.',
    'THE FRONT NECK IS ONE SHAPE AND IT SHOULD BE SHARED. You said it: "we are looking for a similar oval shape every time in this position, because it is meant to be wrapping around a neck." Here it is drawn as a quarter-oval with both tangents taken off the draft — along the gorge line at G, plumb up the 22 → 28 vertical at 28 — so it needs no figure and gets no slider. But every coat in this repo has a front neck and each still draws its own; "every time" says they are one shaper placed, the way `seatRuler.ts` is one shaper for every trouser. This draft states the construction so the shared version has something to be checked against. On ROADMAP.md.',
    'THE SHAPE FIGURES HERE ARE JUDGED BY EYE, NOT AGAINST THE PLATE. The plate is a photograph taken at an angle, so no frame lays it under the draft; it is shown beside it (press P), and the tailor: "it’s fine, the illustration is not exact anyway, only for reference". So these stay guesses, to be judged on the drawing: **back neck sag**; **back scye hollow** (both halves of it, 13→10 and 10→S); **back side seam**, hollowed above the waist; **front scye hollow**, 30→21; the **sidebody\'s bottom**, run out to 40; **the notch** on the gorge, which is your 1⅝in rule because these notes draw none; and **the lapel edge**\'s round, carried from MTOC because nothing here states or draws one to scale. Most of them build in a window a fifth of an inch wide or less — the construction very nearly settles them by itself, and `--sweep` prints each one.',
    'WHICH WAY THE ½in AT 45 GOES. "45 from 44, reduce by amount of C on pocket line" — the amount is ½in, the whole front dart, but the direction is not written. Drafted FORWARD, on the reading that "reduce" narrows the forepart, and the plate agrees: it labels 45 in front of 44 and drops the plumb from there. Backward would widen the forepart by an inch instead and put its hem corner in front of the sidebody\'s rather than behind it.',
    'THE FRONT IS ROUNDED WITH THE TAILOR\'S FRONT-EDGE SHAPER. The notes draw it square; the tailor asked for "a normal front edge" and to "try to just place the front edge shaper we have". Laid on, not fitted: its straight part on the wrap line, its end on the hem line, a slide with no turning. So its top (RS) sits ¾in above the bottom button, the round begins about 5¼in below the button, and it meets the hem (RD) 4.97in back from the square corner, 1.0° off the hem line; at RS it leans 0.6° off the wrap line. The alternative offered was MTOC Diagram 15\'s cutaway from the bottom button. Keep the shaper?',
    'THE WAIST CHECK COMES OUT 0.20in OVER, which the notes expect — "distribute difference" is the instruction. Printed by `labJacketEase` rather than absorbed. Worth saying that it closing at all is evidence the four spans have been read the right way round, and that moving 16 does not touch it: the back loses what the sidebody gains.',
    'THE COAT FINISHES AT THE CHEST PLUS 3in, WHERE BOTH TAILOR AND CUTTER LOUNGES FINISH AT PLUS 4½. "23 from 1X = ½ chest + 2½"" less the four ¼in seams the source\'s own check counts leaves a 19½in half — a 39in coat on a 36in body. MTOC and First Course both take ½ chest + 2¾ and count two seams, which is 20½ net. So this is a closer coat by an inch and a half, and it is the source\'s figure rather than a reading: the only choice made here is that 23 is measured from 1X, the SEAM, which the notes state outright. It is also what makes the pocket overrun above.',
    'NO SEAT MEASURE IS TAKEN. There is a seat line, placed at a flat 8in below the waist, and nothing is measured on it — the sidebody\'s and the back\'s widths there fall out of their own straight lines.',
    'THE COLLAR IS NOT CUT. "continue line 30 → 28 to add collar stand" and "write lapel width & collar stand height on pattern" — so the stand is a figure written on the forepart, not a piece. The line is the shoulder seam itself, now that 30 is read as the shoulder point, produced 1¼in past the neck point to P.',
    'THE SLEEVE IS DRAFTED, ON TWO SHEETS — `lab-sleeve` and `lab-front-sleeve`, which are the same sleeve in two alphabets. Both are measured on THIS coat\'s armhole, so a correction here moves them. Two things they want from this draft and do not get: the coat\'s PITCH MARKS, which these notes never mark and which are the tailor\'s reading (back pitch at 10, front pitch on the diagonal from 20), and the armhole NET, where every line here is the cut one. The two sleeves\' heads come out 0.97in and 0.76in longer than their own calculations page allows, and this coat\'s armhole is one of the three things that could be the reason.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftLabJacketPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftLabJacketAnnotations(draftLabJacket(m).points),
  points: (m) => describePoints(LAB_JACKET_POINTS, draftLabJacket(m).points),
  joins: (m) => labJacketJoins(m),
  lapel: (m) => draftLabJacketPieces(m).lapel,
};
