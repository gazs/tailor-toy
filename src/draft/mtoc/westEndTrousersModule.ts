/**
 * The West End Trousers draft, behind the `DraftModule` interface.
 *
 * Pure composition, like its siblings. The key's book part is `mtoc` — Diagram
 * 69 is the same volume as Diagrams 2 and 3, from its back half (the West End
 * Models) — and the draft part keeps it apart from both of that book's Chapter
 * trousers, exactly as `mtoc-west-end-sb-lounge` sits beside `mtoc-lounge-jacket`.
 */

import type { DraftModule, DraftField } from '../registry';
import { describePoints } from '../engine';
import { joinSides, type Joins } from '../joins';
import { sewingLinesOf } from '../allowances';
import { trouserJoins } from '../trouserModule';
import {
  draftWestEndTrouserPieces,
  flySeamJoinSides,
  inseamEdges,
  seatSeamJoinSides,
  sideSeamJoinSides,
  waistCrossingEdges,
} from './westEndTrouserPieces';
import { WEST_END_SEAT_SEAM_FIGURES } from './westEndSeatSeam';
import {
  WEST_END_EXAMPLE_MEASURES,
  WEST_END_LEG_FIGURES,
  WEST_END_TROUSER_POINTS,
  draftWestEndTrousers,
  validateWestEnd,
  type WestEndTrouserMeasures,
} from './westEndTrousers';
import { draftWestEndTrouserAnnotations } from './westEndTrouserAnnotations';

/**
 * The trouser panel's six fields less the knee, in the book's own order-book
 * sequence — this page takes no knee: both leg seams are ruled straight to the
 * bottom and the knee falls where they cross the knee line.
 */
const WEST_END_FIELDS: readonly DraftField<WestEndTrouserMeasures>[] = [
  { key: 'sideseam', label: 'Sideseam', hint: 'Outside leg, waist to floor. Less the leg, this gives the rise' },
  { key: 'leg', label: 'Leg', hint: 'Inside leg, crotch to floor' },
  { key: 'waist', label: 'Waist', hint: 'Waist measure' },
  { key: 'seat', label: 'Seat', hint: 'Seat measure. The working scale is half of this — "Working scale is ½ Seat—18″"' },
  { key: 'bottom', label: 'Bottom', hint: 'Finished bottom width. No knee on this draft — the leg seams are ruled straight to the bottom' },
];

export const WEST_END_TROUSERS_MODULE: DraftModule<WestEndTrouserMeasures> = {
  key: 'mtoc-west-end-trousers',
  name: 'West End Trousers',
  source: {
    book: 'mtoc',
    bookTitle: 'The Modern Tailor Outfitter and Clothier, Vol. I',
    at: 'Diagram 69, pp. 263–264 (the West End Models)',
    plate: 'docs/sources/mtoc/west-end-trousers/diagram-69.png',
  },
  note: 'The West End Models\' stylish trouser — pleats and permanent turn-ups, built from the hem upward, no knee measure',
  fields: WEST_END_FIELDS,
  exampleMeasures: WEST_END_EXAMPLE_MEASURES,
  validate: validateWestEnd,
  figures: [...WEST_END_SEAT_SEAM_FIGURES, ...WEST_END_LEG_FIGURES],
  open: [
    'HOW MUCH OF THE DRAWN HUMP THE BACK OF THE CROTCH RUN CARRIES. The "seat: how much of the drawn hump" slider is committed at 1, the drawing\'s own, still a guess. The fly\'s is SETTLED — the tailor, at the slider: "0 looks best" — a plain clothoid, because at any hump the fall crosses the 5–7 line and hollows the front fly below 9. And the seam\'s depth is the tailor\'s own figure built in as a waypoint: 1⅜in from 5 on the crotch diagonal ("seat seam is very shallow… it should be 1 3/8"), where a faired run without it crosses at 2.44.',
    'THE WAISTBAND WIDTH. "Square up from 5 to 7—the rise, less width of waistband required" names no width. Drafted at 1¾in, the finished band this book states as usual (p. 53); the plate draws 5→7 at 10.1in of a 12in rise — a band of about 1.9.',
    'WHERE 14 SITS ON THE SEAT SEAM. "Let its angle fall on 14" comes with no distance. Drafted 2¾in up the seam from 12 — the sibling pleated-top\'s stated back rise — where the plate draws about 2.8.',
    'THE SEAT SEAM\'S SLANT. The seam is anchored at 12 and 13 with nothing fixing its lean above the fork curve, and no seat angle line to take it from as the Chapter drafts have. Drafted at 15° off the vertical, measured off the plate.',
    'THE SPRING AT 14. "Make a slight \'spring\'" — no figure. Drafted at ⅛in off the ruled line, half the plain-top\'s stated ¼in side-seam spring.',
    'THE VEE. "With due allowances made for seams and a vee" — no width, length or place anywhere. Drafted ½in wide (the sibling drafts\' dart), 2¼in long with its mouth 4¾in from 14 (both off the plate, which draws the wedge about 2.3in long, 4.7in out).',
    'THE REAR PLEAT\'S PLACE. "Mark the pleats as shown" — the front pleat stands where the dotted A–4 line meets the top edge, which the construction fixes; the rear one only the engraving places, its hatching centring about 3in from 8, and 3in is what is drafted.',
    'THE LEG-SEAM\'S HOLLOW IS SETTLED. "Draw the leg-seam, 6–10 … complete the leg-seam as indicated" — the plate draws the finished seam hollowed INSIDE the ruled 6–10: straight from 10 up through a knee station inside the rule\'s crossing, curving out to 6 only near the fork, the underside the same with its printed 1in kept. The amount is the tailor\'s, set at the slider: ¾in, where the plate draws about 0.4 — a drawn distance, which is not evidence.',
    'THE SIDE SEAM\'S THREE STATIONS DO NOT ALIGN. "The side-seam, 8–3–11 … runs straight from 8 to bottom" — but the ruled 8–11 passes about ¼in outside 3. Drafted as two rules breaking 1.7° at 3, reading "straight" against the Chapter drafts\' hollowed side seams rather than as a collinearity claim.',
    'NO LENGTH DEDUCTION FOR THE P.T.U. The preamble gives the trouser permanent turn-ups; Diagram 3 deducts 1in from both stated lengths for its own and this page deducts nothing. The stated lengths are drafted verbatim, the turn-up folded below the bottom line.',
    'THE DRESS. "Take out \'dress\' as dotted lines" — no figure, and on the Chapter drafts the dress is an option cut on the right leg only. Not drafted, as on the siblings.',
  ],
  draft: (m, tuning) => {
    const { pieces, annotations, rings } = draftWestEndTrouserPieces(m, tuning);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: (m) => draftWestEndTrouserAnnotations(draftWestEndTrousers(m).points),
  points: (m) => describePoints(WEST_END_TROUSER_POINTS, draftWestEndTrousers(m).points),
  joins: (m): Joins => {
    const { points, seams } = draftWestEndTrouserPieces(m);
    return trouserJoins({
      inseam: {
        sides: joinSides(inseamEdges(points, seams)),
        // 8 is the topside's side-seam waist corner, the far side of the piece
        // from the inseam — the direction the underside laps in.
        toward: points['8'],
      },
      sideSeam: {
        sides: sideSeamJoinSides(points, seams),
        // 7 is the topside's waist at the fly, across the piece from the side seam.
        toward: points['7'],
        crossing: waistCrossingEdges(points, seams),
      },
      // The waistline crosses the fly join square for nothing: the top edge is
      // squared from the 5–7 line at 7 and the fly edge runs straight down it.
      flySeam: { sides: flySeamJoinSides(points, seams), toward: points['8'] },
      // A banded draft, no fishtail: the seat seam is sewn right up to 14 and
      // the waist edge genuinely crosses the centre-back join — square, by the
      // square's own construction.
      seatSeam: { sides: seatSeamJoinSides(points, seams), toward: points['15'] },
    });
  },
};
