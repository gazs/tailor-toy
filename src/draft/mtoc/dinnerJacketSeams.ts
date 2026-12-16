/**
 * The dinner jacket's own shaped edges — the four the front changes, and nothing else.
 *
 * Everything else is the lounge's and is imported unchanged by
 * `dinnerJacketPieces.ts`: `backNeck`, `backShoulder`, `backScye`, `backSideSeam`,
 * `backHem`, `centreBackSeam`, `forepartShoulder`, `frontScye`, `forepartSideSeam` and
 * `forepartHem`. p. 113's *"the basis of construction for this garment is similar to that
 * adopted for the lounge"* is that import list.
 *
 * The forepart's side seam deserves a note, because reusing it is the sort of borrowing
 * `hackingJacketSeams.ts` refuses. Below 33 the lounge's run is **Diagram 15's own drawn
 * line**, traced and deformed. Here that is not a borrowed line but the one the page asks
 * for: *"34 may be located as in the Lounge (see the dash outline at that part) … the
 * location of 34 will be effected exactly as in the Lounge Draft; and the remainder of the
 * forepart will be drafted as shown."* The dash contour on Diagram 21 **is** Diagram 15's,
 * printed for comparison, and the ordinary-dart version of this coat takes it.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS FRONT IS, IN THREE EDGES
 * ---------------------------------------------------------------------------
 * *"The fronts fasten with a link button."* One button, at the waist. So:
 *
 * - the **gorge** runs from 24 to L, which the book places outright — there is no square
 *   at H here and no H;
 * - the **lapel's top edge** runs from L **up** to the peak, which is what makes this a
 *   peaked lapel rather than the lounge's notched one;
 * - the **front edge** runs from the peak all the way to the hem in three stretches: the
 *   lapel's outer edge down to the button, a long sweep down the chest, and the round into
 *   the hem. Nothing is pinned at either knot; see `frontEdge`.
 *
 * ---------------------------------------------------------------------------
 * HOW CLOSE THE CONSTRUCTED FRONT EDGE COMES TO THE DRAWN ONE
 * ---------------------------------------------------------------------------
 * It is **constructed, not traced** — Diagram 15's line was traced for the lounge, and this
 * front is a different shape, so nothing was borrowed and `plate-follow.py` was not run on
 * Diagram 21. Measured against twelve heights of traced ink, the drafted edge sits within
 * **0.36in** everywhere and 0.16in on average, with the two worst places both explained by
 * the same thing: `depth` puts a bow's fullest point at the middle of its chord, and this
 * engraver puts both of his at about a third. That is inside the plate's own landmark
 * residuals (0.167in mean, 0.469in worst) and it is in the module's `open` list.
 */

import { buildRun, type SeamRun } from '../seams';
import { lapelEdgeStretches } from './loungeJacketSeams';
import { awayFrom } from '../bookGeometry';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { DinnerPointId, DinnerPoints } from './dinnerJacket';

// -- shapes measured off the engraving ---------------------------------------

/**
 * How far the **gorge** hollows behind its own 24→L chord: **0.525in**, the tailor's
 * figure — and his way of stating it is not this one.
 *
 * *"Shape the gorge, as indicated"* is the whole instruction, and the lounge's own
 * guide — the square at H — is not here to take its place, because this page puts the
 * gorge's far end at L directly. So the shape is the drawing's, until it is overruled.
 *
 * **What the drawing gives.** Measured row by row across the whole run, the drawn gorge
 * stands 0.26, 0.57, 0.62, 0.55, 0.31 and 0.08in horizontally off its own chord at six
 * evenly spaced drops — **0.40in square to that chord** at its deepest, peaking at 43%
 * of the way along. Sampling has to run the whole length: the hollow peaks between the
 * fifth-of-the-way station and the middle, so either alone under-reads it at 0.3.
 *
 * **What the tailor asked for**, on being shown that: *"from 40 diagonally where it would
 * meet the curve, 1/8" closer"*. So the figure is a **distance from 40**, not a depth off
 * a chord: the drawing's own shaping passes **2.23in** from 40 at its nearest, and this
 * passes **2.11in**. The hollow that does it is 0.525, and that is what is committed —
 * the depth is the mechanism, the clearance at 40 is the instruction.
 *
 * The reefer's gorge is set the same way and in the same words — *"from where it's
 * closest to point 40, pull the line about ¾ closer"* — which is why both are recorded
 * as a distance from 40 rather than as a bow.
 *
 * It hollows *toward the neck*, which is the side 23 lies on — a gorge that bowed the
 * other way would stand the collar off the neck.
 */
const GORGE_HOLLOW = 0.525;

/**
 * How far the **lapel's outer edge** rounds out between the peak and the link button:
 * **1.06in**, the tailor's figure.
 *
 * The trace of the drawn edge reads 0.85 against the LP→41 chord, and reading the same
 * plate's ink at ten heights gives a fullest 1.10 — the trace's own knots are a third and
 * two-thirds of the way down, and this round's deepest point is below both of them, so the
 * trace under-reads exactly where the edge is fullest. The tailor's 1.06 sits between the
 * two readings and nearer the second.
 *
 * It is the **making-up round**, and this house says what it is for on p. 98, on the
 * reefer: *"The finished edge of the lapel should be almost dead straight; this could not
 * be accomplished if the round were not added."* The cut edge bows out so that the
 * finished one, once the lapel is padded and shaped, does not fall away.
 *
 * The lounge's own is 0.43in over five inches of roll; the hacking's 0.89in over thirteen;
 * this one 1.06in over fifteen. The two long rolls are read from different evidence — the
 * hacking's is the plate's figure, this one the tailor's.
 *
 * ---------------------------------------------------------------------------
 * READING THE RIGHT LINE, WHICH TOOK TWO GOES
 * ---------------------------------------------------------------------------
 * The engraving runs the **Lounge's dash contour alongside this one for the whole front**,
 * so an `ink row` across the edge returns two runs at nearly every height and the trace is
 * only as good as knowing which is which. They swap sides at the button: above 41 the
 * dinner jacket's solid edge is the **outer** of the pair and the lounge's dashes lie
 * inside it; below 41 the dinner's is the **inner**, because this front cuts away less
 * than the lounge's. Read consistently outer, the round comes out at 0.48in and the whole
 * shape of the front is wrong — which is `docs/mistakes.md` §3 in a new dress: a line on
 * the plate mistaken for the line being measured.
 */
const LAPEL_EDGE_ROUND = 1.06;

/**
 * How far the **cutaway** stands outside its own 41→FR chord: **0.58in**, traced at three
 * heights below the button (0.57 at the seat line, 0.55 a third lower, 0.30 near FR).
 *
 * The dinner jacket's front below the button is a long, nearly straight sweep — 2½in of
 * setback over fourteen — where the lounge's cuts away 4¼in over the same drop. This is
 * the little that is not straight in it: the edge holds close to plumb under the button
 * and gives its ground up low, which is what leaves the fronts *"fairly 'snug' at the
 * hips"*.
 */
const CUTAWAY_SWEEP = 0.58;

/**
 * The three measured shapes above, declared — `src/draft/figures.ts` says why declared
 * rather than left as literals.
 *
 * One is `read` off Diagram 21, whose frame the source README proves — the cutaway's
 * sweep — and two are `guessed`: the gorge's hollow and the lapel edge's round, the
 * latter the tailor's. All three are **this draft's own front**. The two that shape the
 * body are the lounge's, declared and moved there, and are deliberately not offered here as well — see
 * `dinnerJacketModule.ts`.
 *
 * The windows are the ones the construction actually builds in, probed at this draft's own
 * measures; each `why` says where the committed value sits in its window.
 */
export const DINNER_JACKET_FIGURES: readonly SeamFigure[] = [
  {
    key: 'gorgeHollow',
    label: 'Gorge hollow',
    value: GORGE_HOLLOW,
    // The stretch builds from 0 to 1.12in; past that the hollow asks for more turn than a
    // clothoid leaving 24 flat can carry over four inches. Stopped at 0.6 because a gorge
    // hollowed twice what the drawing shows is a different neckline, not a different
    // reading of this one.
    min: 0,
    max: 0.6,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'The tailor\'s: "from 40 diagonally where it would meet the curve, 1/8in closer", which puts the run 2.11in from 40 at its nearest where the drawing\'s own shaping passes 2.23. The drawing gives 0.40in square to the 24→L chord; this is 0.525',
  },
  {
    key: 'lapelEdgeRound',
    label: 'Lapel edge round',
    value: LAPEL_EDGE_ROUND,
    // This stretch builds at any depth the shaper was asked for, so the window is a
    // judgement and not a ceiling: 1.4in is two-thirds more round than the drawing has,
    // and a lapel edge rounder than that would not press flat.
    min: 0,
    max: 1.4,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'The tailor\'s figure; the plate reads 0.85 traced and 1.10 off its own ink at the fullest. p. 98, on the reefer: the finished edge should be "almost dead straight", which the round is what buys',
  },
  {
    key: 'cutawaySweep',
    label: 'Cutaway sweep',
    value: CUTAWAY_SWEEP,
    // 1.23 is where the sweep arrives at FR too steep for the round to reach the hem
    // inside a clothoid; 1 is inside that with room to spare.
    min: 0,
    max: 1,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'How far the drawn front edge stands outside its 41→FR chord below the button. Small on purpose: this front is nearly straight under the button, where the lounge\'s cuts away twice as much',
  },
];

/** One of the three above, or the tuning standing in for it. `figures.ts#figureIn` throws on a typo. */
const figure = (key: string, t: SeamTuning | undefined): number => figureIn(DINNER_JACKET_FIGURES, key, t);

// -- the front -----------------------------------------------------------------

/**
 * The gorge, 24 → L — **turning hard off the neck point and easing out into L**.
 *
 * The lounge's is shaped to the book's own square at H; this page has no H and places L
 * instead, so the two ends are given and the shape between them is the drawing's. Which
 * makes the drawing the only evidence, and which end the curvature runs out at is the
 * whole reading: leaving 24 flat puts the hollow at 58% of the way along, where Diagram 21
 * draws it at 43%, and the tailor names the result — *"the neck curve on sb dinner jacket
 * is incorrect"*.
 *
 * Read row by row off that plate through its committed frame, the drawn gorge stands
 * **0.40in** off its own 24→L chord at its deepest, and that deepest point sits **43%**
 * of the way down. Running the curvature out at **L** instead puts it at 42% — so the
 * bend is greatest at 24, which is also how the reefer's gorge is drawn and described.
 *
 * It arrives at L with nothing pinned beyond that, and that is deliberate: L is the
 * corner between the gorge and the lapel's top edge, so a smooth arrival there would be
 * drawing away a feature the book draws.
 */
export function gorge(p: DinnerPoints, t?: SeamTuning): SeamRun<DinnerPointId> {
  return buildRun(p, '24', [
    {
      kind: 'curve',
      to: 'L',
      shape: [
        { kind: 'depth', by: figure('gorgeHollow', t), toward: p['23'] },
        // At L, not at 24: the hollow belongs high on this run — see the header.
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * The lapel's top edge, L → LP. **Straight**, and rising — the peak stands nearly level
 * with the neck point where the lounge's notch is two and a half inches below it. Style;
 * see `LP`.
 */
export function lapelTop(p: DinnerPoints): SeamRun<DinnerPointId> {
  return buildRun(p, 'L', [{ kind: 'line', to: 'LP' }]);
}

/**
 * The whole front edge, LP → 41 → FR → RD, as one run in three stretches.
 *
 * - **LP → 41**, the lapel's outer edge, rounded `lapelEdgeRound` away from the centre
 *   line, with the curvature run out at the button;
 * - **41 → FR**, the cutaway's long sweep, standing `cutawaySweep` outside its own chord,
 *   again with the curvature run out at the button end;
 * - **FR → RD**, the round, arriving **along the hem** so that the corner at RD comes out
 *   at nothing. That is what a round into a hem is, and it is the one tangent in this run
 *   the construction fixes rather than the drawing.
 *
 * ---------------------------------------------------------------------------
 * 41 IS A CORNER, AND THE DRAWING PUTS IT THERE
 * ---------------------------------------------------------------------------
 * Nothing is pinned at the button and the two stretches meet it with their curvature run
 * out from either side, so the corner is whatever the two rounds leave. That is deliberate.
 * Above the button the edge is the **lapel's** — cut with a round that the padding takes
 * out — and below it it is the coat's front, which hangs. The engraving draws the break
 * plainly: it arrives at 41 about **15°** back of plumb and leaves it about **3°**, a
 * twelve-degree break, and this construction gives 15.5° and 1.0°.
 *
 * Drawn as one fair curve instead, the two are a different garment: the curve
 * pulls the edge a quarter of an inch inside the drawn one through the whole chest and
 * loses the break at the button entirely.
 *
 * The peak is left free at the far end, because the lapel's top edge arrives there straight
 * and the peak is a corner in its own right.
 */
export function frontEdge(p: DinnerPoints, t?: SeamTuning): SeamRun<DinnerPointId> {
  return buildRun(p, 'LP', [
    // The lapel's edge, drawn through its own belly, then this front's own cutaway.
    ...lapelEdgeStretches<DinnerPointId>(p, 'LP', 'LB', '41'),
    {
      kind: 'curve',
      to: 'FR',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'depth', by: figure('cutawaySweep', t), toward: awayFrom(p['41'], p['FR'], p['30']) },
      ],
    },
    {
      kind: 'curve',
      to: 'RD',
      shape: [
        { kind: 'smooth', end: 'start' },
        // Along the hem, travelling from 35 toward F — so the round dies into the hem line
        // and RD is not a corner. The hem is the book's own straight line, "connect to F".
        { kind: 'tangent', end: 'end', dir: { x: p['F'].x - p['35'].x, y: p['F'].y - p['35'].y } },
      ],
    },
  ]);
}

