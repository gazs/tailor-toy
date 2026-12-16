/**
 * The blazer's own shaped edges — the one the book redraws, and the figures the page
 * leaves to the drawing.
 *
 * Everything else is the lounge's: `backNeck`, `backScye`, `backSideSeam`,
 * `centreBackSeam`, `forepartShoulder`, `frontScye`, `forepartSideSeam`, `forepartHem`,
 * `gorge`, `lapelTop` and `frontEdge` are imported by `blazerPieces.ts` from
 * `loungeJacketSeams.ts` and drawn unchanged over this draft's points. What is here is
 * the **back shoulder**, because p. 110 draws its guide line differently, and the four
 * figures this draft decided.
 */

import { buildRun, endTangent, type SeamRun } from '../seams';
import { shapeBetween } from '../../geom/shaper';
import type { Point } from '../../geom/types';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { LOUNGE_JACKET_FIGURES } from './loungeJacketSeams';
import type { BlazerPointId, BlazerPoints } from './singleBreastedBlazer';

/**
 * How hollow the gorge runs between 24 and the notch: **0.42in** off that chord, toward 40.
 *
 * The lounge's construction, this draft's own number — the recipe is shared
 * (`loungeJacketSeams.ts#gorge`) and the figure is not, because this coat's gorge corner
 * sits an inch further back and the same shaping hollows it differently. Committed at
 * what a flat start at 24 draws here, as the lounge's 0.376 and the hacking's 0.426 are.
 */
const GORGE_HOLLOW = 0.42;

/**
 * How far the lapel's outer edge bows out between the point and the top button:
 * **0.22in**, measured off this plate against the LP→41 chord.
 *
 * The **making-up round**, and the reefer's page says what it is for: *"The finished edge
 * of the lapel should be almost dead straight; this could not be accomplished if the round
 * were not added."* Each coat carries its own, because each rolls a different
 * length — the lounge 5in of edge, the hacking 13⅓, this one 8¼ between a lapel point at
 * −3.0 and a break at −11.25.
 *
 * **It is the drawn figure and not the tailor's.** On the lounge the tailor took 0.43
 * where the plate drew 0.26, on the argument that a cut edge has to bow more than the
 * finished one does; nobody has said yet whether the same uplift belongs here. That is in
 * the module's open list, and this is why the figure has a slider.
 */
const LAPEL_EDGE_ROUND = 0.22;

/**
 * How deep the patch hangs: **8in**, the low end of *"about 8″ to 8½″"*.
 *
 * The low end because the drawing runs shorter still — Diagram 20's patch measures 7.63in
 * deep — and because the depth is what places the mouth: 37 is this figure plus the 2in
 * the page leaves between the patch's bottom and M, so half an inch of depth is half an
 * inch of pocket height as well. At 8½ the mouth would sit 10½in up from M against a drawn
 * 9.96.
 */
const PATCH_DEPTH = 8;

/**
 * The radius the patch's two bottom corners are turned on: **½in**, measured off the
 * drawing.
 *
 * A patch pocket is a piece of cloth laid on the forepart, so both its bottom corners are
 * shaped and neither is a seam — unlike a flap, whose front corner is rounded to rhyme
 * with the front edge and whose back one is square. Diagram 20 draws both of this one's
 * turned, and turned about the same.
 */
const PATCH_CORNER_ROUND = 0.5;

/**
 * How far the patch's **back edge kicks out** at the bottom: **1in**, the tailor's — *"the
 * back should kick out maybe an 1″."*
 *
 * Four times a flap's quarter inch, and it is the same shaping for the same reason: the
 * back of a pocket wants width where the body is widest under it. The *"maybe"* is theirs,
 * so it is a slider and a guess rather than a figure off the page — p. 110 gives the patch
 * a depth and a height off M and nothing else at all.
 *
 * It goes with the plumb front edge, also the tailor's, which together make the patch a
 * parallelogram with one side flared — see `pockets.ts#patchRun`.
 */
const PATCH_BACK_KICK = 1;

/**
 * Where the front edge **meets the hem**: **1¼in back from 35**, measured along the hem —
 * the tailor's, taken over the traced line.
 *
 * *"F - M - 35 are on a straight line. the front curve starts to curve a good 1 1/4in
 * before 35."*
 *
 * Both halves matter. The hem is that straight line and always was — M is placed on it by
 * construction and comes out on it to a thousandth — so what the ruling changes is where
 * the front edge leaves it. Diagram 20's own drawn edge parts company with the F–35 line
 * **7.9in before 35** and this draft followed it there; the book's own NOTE is on the
 * tailor's side — *"The fronts should not be cut away too much above 31 at the bottom"* —
 * and so is its second model, *"some blazers are cut almost straight down from 41, and are
 * just slightly rounded at the extreme bottom—just above 35."*
 *
 * 35 itself stays what it is on every draft in this chapter: the corner the round cuts
 * away, drafted and not cut.
 */
const ROUND_BEFORE_35 = 1.25;

/**
 * The radius the front edge is turned into the hem on: **1¼in**.
 *
 * The tailor, on the corner the hip curve left at RD: *"make the connection at RD into a
 * tight curve."* How tight is the trade's rather than this page's, and there are two
 * independent readings of it in this repo already, both from the tailor's own side of the
 * table:
 *
 * - `docs/sources/shapers/front-edge/` is a ruler from the tailor's school — *Front Edge
 *   Curve*, International School of Tailoring — and its tightest point is a **1.257in
 *   radius**;
 * - the lounge jacket's front edge, traced off Diagram 15's own ink, rounds at about
 *   **1.2in**.
 *
 * A ruler and an engraving from different decades agreeing to a hundredth of an inch is
 * what makes 1¼ a figure rather than a guess. It is also, by coincidence and not by
 * construction, the same 1¼in the tailor gave for where that round meets the hem.
 */
const HEM_ROUND_RADIUS = 1.25;

/**
 * Which way the front edge runs **where it crosses the waist line**: **plumb**.
 *
 * The one bearing the run needs and the one place the drawing states it plainly. Followed
 * down its own ink through the committed frame, Diagram 20's front edge leans off plumb by
 * +1.1° a foot above the waist, **0.0° at it**, −0.6° just below, and then steadily more —
 * 3° at the seat line's height, 8° two inches under it, 17° at the hem. A curve that is
 * dead plumb at one point and turns evenly away from it below is a hip curve, and this is
 * where the tailor's *"single continuous smooth curve"* is pinned.
 *
 * It also says what FW is *for*: the page's 1¾in out at 30 is the fullest the edge gets,
 * not a point it passes on the way out.
 */
const FRONT_EDGE_AT_WAIST_DEG = 0;

/**
 * The shapes this draft decided. The two that shape the **body** — the back shoulder's
 * hollow and the front scye's bearing at SE — are `LOUNGE_JACKET_FIGURES`, read once off
 * Diagram 15 and shared by every coat in the chapter; this draft takes their committed
 * values.
 */
export const BLAZER_JACKET_FIGURES: readonly SeamFigure[] = [
  {
    key: 'gorgeHollow',
    label: 'Gorge hollow',
    value: GORGE_HOLLOW,
    // Below about 0.29 the run cannot hold the book's square at H and a hollow this
    // shallow at once — the same kind of floor the lounge's (0.25) and the hacking's
    // (0.28) have, a little higher here because this gorge corner sits further back.
    min: 0.3,
    max: 1.2,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'What a flat start at 24 draws on this draft\'s own gorge corner, as on the lounge and the hacking. p. 112 gives the gorge a direction — "place angle of square at H, as a guide line" — and nothing else',
  },
  {
    key: 'lapelEdgeRound',
    label: 'Lapel edge round',
    value: LAPEL_EDGE_ROUND,
    min: 0,
    max: 1,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the drawn LP→41 chord on Diagram 20. The lounge carries the TAILOR\'s larger figure over its own drawn one (0.43 against 0.26); whether this edge wants the same uplift is open',
  },
  {
    key: 'patchDepth',
    label: 'Patch pocket depth',
    value: PATCH_DEPTH,
    // The book's own range, and nothing outside it: "about 8in to 8 1/2in".
    min: 8,
    max: 8.5,
    step: 0.125,
    unit: 'in',
    basis: 'read',
    why: 'The low end of the book\'s stated "about 8″ to 8½″", and the end the drawing leans to — Diagram 20\'s patch measures 7.63in deep. It also places the mouth: 37 is this plus the 2in above M',
  },
  {
    key: 'patchBackKick',
    label: 'Patch back kick',
    value: PATCH_BACK_KICK,
    min: 0,
    max: 2,
    step: 0.05,
    unit: 'in',
    basis: 'guessed',
    why: 'The tailor\'s — "the back should kick out maybe an 1in" — and the "maybe" is theirs. A flap\'s is a quarter inch; p. 110 gives the patch no width figure of any kind',
  },
  {
    key: 'roundBefore35',
    label: 'Where the front edge meets the hem, before 35',
    value: ROUND_BEFORE_35,
    min: 0.5,
    // Past about 6.3in back from 35 the hip curve has too little drop left to reach the
    // hem without inflecting — which is the drawing's own arrangement (it meets the hem
    // 7.9in before 35) and not a shape this construction can draw.
    max: 6,
    step: 0.05,
    unit: 'in',
    basis: 'guessed',
    why: 'The tailor\'s: "the front curve starts to curve a good 1 1/4in before 35". Diagram 20 draws its own edge leaving the hem line 7.9in before 35, and the page\'s NOTE is on the tailor\'s side — "the fronts should not be cut away too much above 31 at the bottom"',
  },
  {
    key: 'hemRoundRadius',
    label: 'The round into the hem, radius',
    value: HEM_ROUND_RADIUS,
    min: 0.4,
    max: 3,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The tailor asked for "a tight curve" at RD and the trade\'s figure is read twice over: the front-edge ruler from the tailor\'s own school is tightest at a 1.257in radius, and the lounge\'s traced front edge rounds at about 1.2in',
  },
  {
    key: 'frontEdgeAtWaist',
    label: 'The front edge at the waist, off plumb',
    value: FRONT_EDGE_AT_WAIST_DEG,
    min: -6,
    max: 12,
    step: 0.5,
    unit: 'deg',
    basis: 'read',
    why: 'Followed down the drawn edge\'s own ink: +1.1° a foot above the waist, 0.0° at it, −0.6° below, then steadily more to 17° at the hem. The one bearing a single smooth run from 41 to the hem needs, and the drawing states it',
  },
  {
    key: 'patchCornerRound',
    label: 'Patch corner round',
    value: PATCH_CORNER_ROUND,
    min: 0,
    max: 1.5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Both bottom corners, measured off the drawing. A patch is laid on the forepart, so both are shaped — a flap\'s back corner is square',
  },
];

/**
 * The back shoulder seam, 8 → 16: **hollowed off the connect line itself**.
 *
 * *"Connect 16 and 8 for the back shoulder-seam, shaping it as shown."* — where the lounge
 * draws its guide *"from 16 to a point about midway between 7 and 8"* and shapes the seam
 * to arrive along **that**. It is the one construction on the back this page changes, and
 * the change is what the guide IS: here it is the chord, so there is no direction to
 * arrive along that the chord does not already give, and the whole of the shaping is the
 * hollow off it.
 *
 * Read as a tangent instead — the run arriving at 16 along the chord — the two constraints
 * cannot both be met with a hollow: the shaper reports that it would have to bow the other
 * way, away from 10, which is not what a back shoulder does. So the chord is a chord.
 *
 * The curvature is run out at **8**, which puts the fullest part of the hollow past the
 * middle of the seam. Diagram 20 draws its own deepest at 49–55% of the way along — it is
 * drawing the lounge's shoulder, like the rest of its body — and this is the nearer of the
 * two ends to put it.
 *
 * The depth is the lounge's `backShoulderHollow`, unchanged: it is the same drawn shape,
 * read once off Diagram 15, and this page says only *"shaping it as shown"*.
 */
export function backShoulder(p: BlazerPoints, t?: SeamTuning): SeamRun<BlazerPointId> {
  return buildRun(p, '8', [
    {
      kind: 'curve',
      to: '16',
      shape: [
        { kind: 'depth', by: figureIn(LOUNGE_JACKET_FIGURES, 'backShoulderHollow', t), toward: p['10'] },
        { kind: 'flat', end: 'start' },
      ],
    },
  ]);
}

/** Down the page, leaning back by the bearing the waist is drafted at. Drafting space is y-up. */
function atWaist(t: SeamTuning | undefined): Point {
  const off = (figureIn(BLAZER_JACKET_FIGURES, 'frontEdgeAtWaist', t) * Math.PI) / 180;
  return { x: -Math.sin(off), y: -Math.cos(off) };
}

/** Turned a quarter clockwise: the direction from a point on the round to its centre. */
const inward = (v: Point): Point => ({ x: v.y, y: -v.x });

const unit = (v: Point): Point => {
  const n = Math.hypot(v.x, v.y);
  return { x: v.x / n, y: v.y / n };
};

/**
 * **Where the front edge stops sweeping and starts rounding**, solved.
 *
 * The tailor asked for the corner at RD to become *"a tight curve"*, and a tight curve
 * between a sweep and a straight hem is a **fillet**: an arc of `HEM_ROUND_RADIUS`, tangent
 * to the hem at RD — which is where the tailor put it, `ROUND_BEFORE_35` back from 35 — and
 * tangent to the sweep where the two meet. That second tangent point is what this is.
 *
 * It cannot be stepped off, because the sweep's own arrival direction depends on where it
 * stops: shorten the run and it arrives more upright, which moves the tangent point, which
 * shortens the run again. So it is **solved**, the way `loungeJacketSeams.ts#hemPointF`
 * solves for F: draw the sweep to a guess, read the direction it arrives in, put the
 * tangent point where the arc has that same direction, and go round again. Four passes
 * settle it to a ten-thousandth of an inch — the first move is about an inch and a tenth,
 * the last about a thousandth.
 *
 * The centre never moves: it is `r` square off the hem at RD, on the piece's side of it.
 */
export function roundStart(fw: Point, rd: Point, hem: Point, r: number, t?: SeamTuning): Point {
  const n = inward(unit(hem));
  const centre = { x: rd.x + n.x * r, y: rd.y + n.y * r };
  let end = rd;
  for (let pass = 0; pass < 4; pass++) {
    const sweep = shapeBetween(fw, end, [
      { kind: 'tangent', end: 'start', dir: atWaist(t) },
      { kind: 'flat', end: 'start' },
    ]);
    const arriving = inward(unit(endTangent(fw, sweep.segments)));
    end = { x: centre.x - arriving.x * r, y: centre.y - arriving.y * r };
  }
  return end;
}

/**
 * The **front edge below the break: one continuous smooth curve, 41 → FW → FR → RD**, and
 * a tight round into the hem at the end of it.
 *
 * The tailor, in two messages: *"the front curve is drawn as a single continuous smooth
 * curve (the shape of a hip curve) from 41 to the point you labelled RD"*, and then *"make
 * the connection at RD into a tight curve."* So there is no straight in it and no corner at
 * either end of it: three stretches, each continuing the last in direction, and FW and FR
 * are **waypoints** rather than corners.
 *
 * What each part of it is founded on:
 *
 * - **41 and FW are the page's**, and they are the only two figures it gives this edge:
 *   *"41 from centre line is 1½″"* and *"the front edge is 1¾″ beyond the centre line at
 *   30."*
 * - **The bearing at FW is the drawing's**: plumb (`FRONT_EDGE_AT_WAIST_DEG`). So FW is the
 *   fullest the edge gets rather than a point it passes on the way out, and everything
 *   below the waist is cut away.
 * - **FW → FR is a pure clothoid off zero curvature** — straight where it leaves the waist
 *   and turning steadily harder all the way down. That is what a hip curve is, and it is
 *   what the drawing draws: 3° off plumb an inch under the waist, 9° at the seat line, 19°
 *   three inches from the bottom, against this run's own 0.7°, 9.1° and 18.6°.
 * - **FR → RD is the round**, `HEM_ROUND_RADIUS`, tangent to the sweep above it and to the
 *   hem below it — so the front edge and the hem meet without a corner, which is what the
 *   book means by *"just slightly rounded at the extreme bottom"*.
 * - **RD is the tailor's**, `ROUND_BEFORE_35` back from 35.
 *
 * **One corner it leaves standing, and it is not this run's.** The lapel's own edge arrives
 * at 41 leaning 3.6° back where this run leaves it leaning 4.2° forward, so the break
 * carries a 7.8° corner. The lounge's own front carries 10.2° at the same point, so the
 * chapter is consistent about it; nobody has ruled on whether it should be there.
 *
 * **This replaces a trace.** The drawn line was followed off the plate first
 * (`plate-follow.py --through 41,M`); it leaves the hem 7.9in before 35, six and a half
 * inches earlier than the ruling. `plateTrace.ts`'s header says to prefer a construction
 * that can be argued from the book, and between the page's two points, the drawing's
 * bearing and the tailor's two figures there is one.
 */
export function frontEdgeBelowBreak(p: BlazerPoints, t?: SeamTuning): SeamRun<BlazerPointId> {
  return buildRun(p, '41', [
    {
      kind: 'curve',
      to: 'FW',
      shape: [
        // No curvature at the break, so the lapel's edge above — which arrives flat too —
        // hands over without a step in the comb.
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: atWaist(t) },
      ],
    },
    {
      kind: 'curve',
      to: 'FR',
      shape: [
        // The same direction out of FW as into it: one curve, split at a stated point.
        { kind: 'smooth', end: 'start' },
        // ...and straight there, so the whole of the turn below the waist is spent going
        // down. This is the hip curve.
        { kind: 'flat', end: 'start' },
      ],
    },
    {
      kind: 'curve',
      to: 'RD',
      shape: [
        { kind: 'smooth', end: 'start' },
        // Along the hem at RD, travelling back toward F — the direction the hem's own
        // straight run arrives in, so the two meet without a corner.
        { kind: 'tangent', end: 'end', dir: { x: p['F'].x - p['35'].x, y: p['F'].y - p['35'].y } },
      ],
    },
  ]);
}
