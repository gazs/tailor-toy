/**
 * The First Course plain-top's seat seam — this draft's instance of `seatSeam.ts`.
 *
 * That file has the argument for why this is **one curve and not two**, and the
 * machinery for opening the two pieces out flat along the inseam. What is written
 * down here is only what the book says: which points the run passes through, in
 * what order, and where it is straight.
 *
 * The run, from the underside's waist down through the fork and up to the
 * topside's:
 *
 *     B → C → 23 → (straight) → 22 → (19 ≡ 5) → X → 9 → (straight) → 6
 *
 * Two stretches are ruled rather than faired, and both are the book's. 23 to 22 is
 * the seat angle line itself — both points are on it, 23 by construction and 22 by
 * being one of the two that draw it — and 9 to 6 is the topside's front edge,
 * which stands straight up the fly vertical through 7.
 *
 * The book's two shaping words are the two curved stretches:
 *
 * > "draw the seat-seam from B through C (**¼in. from the line**), 23 and 22 to 19,
 * > **hollowing about ⅜in. behind the line below 22**"
 *
 * — out ¼in at C above the top line, and behind the line by ⅜in below 22. The first
 * is a point (C is drafted at that offset and the curve passes through it); the
 * second is a depth, and it is what the ruler's back hump is solved from
 * (`HOLLOW_BEHIND_LINE` below). `draft-table-fc-plain-top.ts` still measures the
 * drawn seam against the line and prints what it comes to, which should now read
 * the book's own ⅜.
 */

import { apply, applyToPath } from '../../geom/mat';
import type { JoinEdges } from '../joins';
import type { Point, Segment } from '../../geom/types';
import { copy, normalize, sub } from '../../geom/vec';
import { FLY_HUMP_FIGURE, humpForHollow, seatRuler } from '../seatRuler';
import { faired, forkTangent, openedFlat, ruledAtTheFork, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { FcPlainTopPoints } from './plainTopTrousers';

/**
 * Which point the topside's fork sits at.
 *
 * **5, not A.** The dress narrows the topside at the fork — "mark back from 5 to A
 * *on the right topside*, when cutting from the cloth" — so it is an option cut on
 * one leg, not the draft. The construction says so twice over: the underside's fork
 * is swept from 5 and not from A, and the underside's own seat angle line is drawn
 * *from* A, which it could not be if A were the fork itself.
 *
 * Same reasoning and the same conclusion as `mtoc/plainTopSeatSeam.ts`'s choice of 5
 * over 21, and `cpg/normalSeatSeam.ts`'s of 9 over D. Changing this constant is all
 * that switching to the dress should need.
 */
const TOPSIDE_FORK = '5' as const;

/** Straight up, for pinning the topside's arrival at 9. */
const UP: Point = { x: 0, y: 1 };

/**
 * The shaper's figures, unchanged from the shared default — and what the plate on p. 13
 * says about them, which is less than it looks like it says.
 *
 * The Shaper page put seventeen points along the drawn seam by the tailor's hand, and
 * `docs/sources/first-course/plain-top-trousers/clicked-seat-seam.json` is that run in this
 * draft's own inches. It cannot be compared to the drafted seam **where it lies**, because
 * the plate does not put this draft's own points where the text does. Measured off the
 * plate's construction grid, up the fly vertical:
 *
 *   6   44.55 drawn   44.50 drafted     7   42.51 / 42.50     4   31.87 / 31.75
 *   8   35.15 / 34.75      9   38.28 / 37.75      22  39.33 / 38.75
 *
 * 6, 7 and 4 land. 8, 9 and 22 do not, and by an amount that grows with each ⅙-scale step:
 * the plate draws 4→8 as 3.28in and 8→9 as 3.13in where a 36in seat makes both 3.00in, and
 * 4→5 as 3.56in against 3.25in. The fork block is engraved 5-9% long in both directions,
 * so the drawn 22 stands 0.58in above ours. The text is unambiguous — *"8 from 4 is 1/6
 * scale; 9 from 8 is the same"* — and MTOC and CPG build the same two points the same way,
 * so the draft keeps its points and the plate loses this one. `docs/mistakes.md` §3.
 *
 * What is left is the *shape* between two ends that are in the wrong place, which is read by
 * registering the drawn run on its own two ends. Doing that:
 *
 * - the departure at the fork agrees to within a degree at any hump;
 * - the drawn run arrives at 22 about **3° steeper** than our seat angle line permits, so
 *   its total turn is 57° against our 53-54°;
 * - its extra fullness sits at the **fork** end — 0.131 and 0.174 of the chord at 0.2 and
 *   0.3 along, against 0.119 and 0.153 at hump 2 — while toward 22 it is flatter than every
 *   setting. The hump moves fullness the other way, so no value of it draws this shape.
 *
 * So the plate rules out 0 (worst of the seven tried, 0.196in rms registered, against 0.119
 * at Müller's own 1) and does not choose between 1 and 1.5. What settles it is the text:
 * the stated ⅜in hollow behind the line is exactly the depth the back hump moves, so the
 * back is **solved** from that figure (`HOLLOW_BEHIND_LINE` below) rather than slid, and
 * only the fly's share of the hump is left on a slider.
 */

/**
 * "…hollowing about ⅜in. behind the line below 22."
 *
 * The book's own depth for the scoop under the seat, and the plate settles the side:
 * composited over p. 13, the drawn seam runs along the A–22 line above 22 and on the
 * **side-seam side** of it below (`docs/mistakes.md` §25). Both bearings on the 22→fork
 * run are already fixed, so this figure is what settles the ruler's back hump —
 * `seatRuler.ts#humpForHollow` — and there is no back slider on this draft: the book
 * prints the figure.
 */
const HOLLOW_BEHIND_LINE = 0.375;

export const FC_PLAIN_TOP_SEAT_SEAM_FIGURES = [FLY_HUMP_FIGURE];

/** Build both halves of the First Course plain-top's seat seam. */
export function buildFcPlainTopSeatSeam(
  p: FcPlainTopPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): SeatSeam {
  const fly = seatRuler('fly', tuning['flyHump'] ?? FLY_HUMP_FIGURE.value);
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p[TOPSIDE_FORK]; // === apply(sewn, p['19']), by construction

  // Square across the inseam, on the side 1 lies — i.e. pointing into the piece.
  // Both halves are pinned to this same direction, so the fork is smooth on both
  // counts and there is no corner to blend afterwards. `seatSeam.ts#forkTangent`.
  const acrossTheFork = forkTangent(inseams.onto, fork, p['1']);

  const pB = apply(sewn, p['B']);
  const pC = apply(sewn, p['C']);
  const p23 = apply(sewn, p['23']);
  const p22 = apply(sewn, p['22']);
  const downTheLine = normalize(sub(p22, p23));

  // The back hump, solved so the 22→fork run stands the book's ⅜in off the seat angle
  // line at its deepest, on the side 27 lies — the side-seam side, which is where the
  // plate draws the scoop. See `HOLLOW_BEHIND_LINE`.
  const back = seatRuler(
    'back',
    humpForHollow(
      (family) => ({
        start: copy(p22),
        segments: ruledAtTheFork([p22, fork], { start: downTheLine, end: acrossTheFork }, 'end', family),
      }),
      { from: p23, to: p22, toward: apply(sewn, p['27']) },
      HOLLOW_BEHIND_LINE,
    ),
  );

  // Not one long curve. It runs:
  //
  //   B -> C -> 23   swinging in off the ½in spring at B, through the ¼in bulge at
  //                  C, arriving tangent to the seat angle line at 23
  //   23 -> 22       DEAD STRAIGHT down the seat angle line — both points are on it
  //   22 -> fork     the hollow — ⅜in behind the line at its deepest, on the
  //                  side-seam side, which is what `back` was solved to draw — arriving
  //                  square across the inseam
  //
  // Fairing the whole thing as one spline would bow the straight stretch, which is
  // the part a cutter draws against a rule. Same three-part shape as its MTOC and
  // CPG counterparts, and for the same reason.
  //
  // Note what is NOT in the run: 24, E and F. 24 is a construction point that B and
  // E are measured off; E in turn only places F; F is on the *top* edge, not on this
  // seam. Fitting the seam through any of them would be the mistake
  // `docs/reading-tailoring-drafts.md` §8 records — a run made to touch a point the
  // book uses to locate something else.
  const undersideSegments: Segment[] = [
    ...faired([pB, pC, p23], { end: downTheLine }),
    { kind: 'line', to: copy(p22) },
    ...ruledAtTheFork([p22, fork], { start: downTheLine, end: acrossTheFork }, 'end', back),
  ];

  // The front fall, "shaped from 6 through 9 and X to 5" — so X is a point ON the
  // edge, which the book states outright, and not a construction point the run has
  // to be kept off. Above 9 the front edge is straight up the fly vertical through 7
  // to 6, so the curve ends at 9 with its tangent pinned vertical and the run to 6 is
  // a line: the two stay continuous without the curve invading the straight part.
  const topsideSegments: Segment[] = [
    ...ruledAtTheFork([fork, p['X'], p['9']], { start: acrossTheFork, end: UP }, 'start', fly),
    { kind: 'line', to: copy(p['6']) },
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs B → C → 23 → 22 → 19.
    underside: applyToPath(unsewn, { start: copy(pB), segments: undersideSegments }),
    sewn,
  };
}
