/**
 * The Pocket CPG's S.B. Jacket, Button Three (18th edition, Diagram 14), behind the
 * `DraftModule` interface, on `JacketMeasures` — the measures the house's other lounges
 * take, so they lie on one body.
 */

import type { DraftModule } from '../registry';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { validateJacket, type JacketMeasures } from '../jacketMeasures';
import { SB_JACKET_EXAMPLE_MEASURES, SB_JACKET_POINTS, SB_JACKET_POINT_FIGURES, draftSbJacket } from './sbJacket';
import { SB_JACKET_SEAM_FIGURES } from './sbJacketSeams';
import { draftSbJacketPieces } from './sbJacketPieces';
import { sbJacketJoins } from './sbJacketJoins';
import { draftSbJacketAnnotations } from './sbJacketAnnotations';

export const CPG18_SB_JACKET_MODULE: DraftModule<JacketMeasures> = {
  key: 'cpg18-sb-jacket',
  name: 'S.B. Jacket, Button Three',
  source: {
    book: 'cpg18',
    bookTitle: "Cutter's Practical Guide, Pocket Ed., 18th",
    at: 'Diagram 14, pp. 38–39',
    // The 18th prints the 17th's engraving block; this is the 17th's 600 dpi scan of it.
    plate: 'docs/sources/cpg/diagram-14-sb-jacket/diagram-14.png',
  },
  note: 'A two-piece lounge: the waist taken in at the back seam, the side seam, an under-arm cut from the base of the scye and a front cut, a notched lapel, three buttons',
  fields: [
    { key: 'chest', label: 'Chest', hint: 'Chest girth. The one scale is ⅓ of it plus 6in' },
    { key: 'waist', label: 'Waist', hint: 'Waist girth. Half of it plus 3in is laid from 5 to 31' },
    { key: 'seat', label: 'Seat', hint: 'Seat girth. Only its difference from the chest is read, at 35' },
    { key: 'naturalWaist', label: 'Waist length', hint: 'A LENGTH: nape to waist. Plus a seam for 2' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to the bottom of the coat. Plus a seam for 4' },
    { key: 'xBack', label: 'X-back', hint: 'Not on this page; carried so the lounges share one set of measures' },
    { key: 'toElbow', label: 'To elbow', hint: "The sleeve's. Diagram 14 does not use it" },
    { key: 'toCuff', label: 'To cuff', hint: "The sleeve's. Diagram 14 does not use it" },
  ],
  exampleMeasures: SB_JACKET_EXAMPLE_MEASURES,
  validate: validateJacket,
  figures: [...SB_JACKET_POINT_FIGURES, ...SB_JACKET_SEAM_FIGURES],
  open: [
    'THE ARMHOLE AT THE SHOULDER: 22° OF CORNER, or a turn in the back scye — which? The standard back scye (the tailor\'s "26-22-30") leaves 26 with its curvature run out and bends one way round to the step; the front scye leaves 28 at 40° off plumb (`scyeLeaving28`), as steep as it can and still bend one way. Sewn, the two meet at the shoulder seam 22° apart. Carrying one bearing across the seam closes it, but only if the back scye leaves 26 nearly plumb, which is what the plate draws (8° off plumb) — and then it has to turn back at 22 to come round into the step, as the plate also draws it.',
    'THE UNDERARM IS THE HOUSE\'S STEP ON BOTH PIECES. Per the tailor ("standard back scye shape from 26-22-30"), "30 equals ½in. for two seams at top of sideseam" is read as the house\'s step on both pieces, ¼in each side of 30 — the back steps forward from its line, the forepart\'s scye ends ¼in in front of 30 and steps back — as the plate draws it: one level stroke 0.57in long with 30 at 0.29. Both side seams start at 30. Its height is not printed; the plate draws it 1.9in above the chest line (`sideSeamTopAboveChest`).',
    'A IS LETTERED AND NEVER PLACED: "11 from A equals one-third scale." Taken as where the back seam\'s line from 7 to 5 crosses the chest line, 0.35in in from 1. The plate draws it 0.33in in from 1, which agrees.',
    'THE PLACES THE PAGE DOES NOT GIVE, all read off the plate and all sliders: the break and top button 3½in above the waist (so the three buttons are 3½in apart), the front cut\'s head 3.7in above the waist with the cut 2¼in in front of 13 there, the lapel point 1.9in in front of the centre line and 0.7in below 41, and the front edge\'s round. The two cuts are aimed at their prominences — the front cut at 19 on the chest line, per the tailor ("angle front dart towards chest"), the under-arm one hanging from the base of the scye at 37 — and both run down to the pocket mouth ("dart goes until pocket mouth"); the page\'s "finish 1in. above the pocket mouth" is taken as where the slit is cut to.',
    'THE HIP POCKET, compared with the other lounges on their own bodies: its mouth centred on D, 3in below the waist and about 9¼in above the hem at the back — MTOC puts its pocket\'s centre 9½in above the hem and First Course 9¼in, so the height agrees. Across, the page\'s line ½in in front of 13 puts the mouth\'s front end 1½in in front of the front cut; LAB\'s standing rule is ½in, and the plate draws the pocket centred on 13 itself, an inch further back. Drafted to the page, as the tailor judged it "fine".',
    'THE BACK SEAM is drawn ruled from about 2in below 7 to the waist at 5 and sprung out below, so it is drafted that way, with the drawn corner at 5. The back shoulder is hollowed 0.12in toward the neck, as drawn.',
    'THE BACK NECK is drawn a third of an inch below its chord — deeper than a run leaving O square to the back seam can be built (0.15 to 0.27in). Committed near the top, as the West End lounge\'s is for the same reason. The neck curve\'s bearing leaving 20 (`gorgeLeaving20`) and the front scye\'s leaving 28 (`scyeLeaving28`, steeper than 39° it bends the wrong way) are guesses.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftSbJacketPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftSbJacketAnnotations(draftSbJacket(m).points),
  points: (m) => describePoints(SB_JACKET_POINTS, draftSbJacket(m).points),
  joins: (m) => sbJacketJoins(m),
  lapel: (m) => draftSbJacketPieces(m).lapel,
};
