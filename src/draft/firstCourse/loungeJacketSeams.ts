/**
 * The First Course lounge jacket's shaped edges.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS DRAFT SAYS ABOUT SHAPE, AND WHAT IT LEAVES TO THE DRAWING
 * ---------------------------------------------------------------------------
 * These four pages state **no** shaping figure at all — not one bow, not one hollow.
 * MTOC's Diagram 15 at least gives the ½in at 29 and the ⅜in below the step; this book
 * says *"shape"* nine times, *"as shown"* five, and then, on p. 71, says outright that it
 * means to: *"The contour of the front edge and of the lapel are subject to changes of
 * style and taste. The student should practise getting these runs and train his eye to
 * assess the most pleasing effects."*
 *
 * So every figure below is measured off p. 72 or fixed by the construction, and each says
 * which. Four are settled by the construction and need no figure at all, which is more
 * than Diagram 15 manages:
 *
 * - **the back shoulder is straight.** Traced at three heights its ink sits on its own
 *   9→12 chord to within 0.016in — a sixth of the hollow MTOC's plate draws. Drawn as a
 *   line, and the difference between the two books is on the tailor's list;
 * - **the scye passes through 22 and is frontmost above it**, not at it: the drawn run
 *   reaches 22's dot at x = 2371 px and goes on to 2383 at row 1250, three quarters of an
 *   inch higher. It bows in front of its 25→22 chord — `FRONT_SCYE_BOW`, the one figure
 *   this armhole takes off the plate — and is one fair curve from 25 to SE with 22 a knot
 *   on it, its direction there solved rather than pinned;
 * - **the scye is level at E**, E being the bottom of it — and the drawn armhole touches
 *   the chest line 1.07in in front of 17, which is E within this plate's scatter;
 * - **the gorge arrives at 32 along the square's own arm**, which is the book's, and runs
 *   straight on to H, which is also the book's;
 * - **the back's side seam is straight from the step to 6X**, which is 10in of ink sitting
 *   on its own chord to 0.03in — see `backSideSeam`, which has the trace.
 *
 * ---------------------------------------------------------------------------
 * THE ARMHOLE, AND THE ONE PLACE IT IS NOT CARRIED ACROSS ITS SEAM
 * ---------------------------------------------------------------------------
 * The scye is one closed curve: 25 → SE on the forepart, across the side seam to 13, up
 * the back to 12, and across the shoulder seam back to 25. The shoulder crossing is
 * **pinned** — the front scye leaves 25 in the direction the back scye leaves 12, taken
 * through the sewn transform (`waistline.ts`'s one idea, never hand-rolled angle
 * arithmetic: `docs/mistakes.md` §19).
 *
 * The **side-seam crossing is not**, and here that is a finding rather than a reading.
 * MTOC's lounge leaves the same 35° break at the underarm and has an answer for it — its
 * forepart scye is drafted ⅜in down the seam from the back's and *"the extra length on the
 * back … is eased-in to the forepart"*. **This book drafts no such ease**: its two scye
 * ends are level, half an inch apart across the step, and its engraving still leaves the
 * back arriving at 13 near plumb while the forepart leaves SE at 40°. Drawn as drawn, and
 * on the tailor's list.
 */

import { reverseRun, startTangent } from '../../geom/path';
import { applyToVector, invert } from '../../geom/mat';
import { joinSide, sewnFlat, type JoinSide } from '../joins';
import type { Path, Point } from '../../geom/types';
import { buildRun, fairThrough, type SeamRun } from '../seams';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { lapelEdgeStretches } from '../mtoc/loungeJacketSeams';
import { gorgeGuide, type FcJacketPointId, type FcJacketPoints } from './loungeJacket';

// -- shapes measured off the engraving ---------------------------------------

/**
 * How far the **back neck** sags below its own 0→9 chord: **0.25in**, traced row by row
 * across the drawn curve (0.19in at row 260, 0.23 at 280, 0.25 at 300, where the chord is
 * 482 px long).
 *
 * MTOC's own back neck is drawn at 0.28in on the same body, which is corroboration and
 * not a source. Both books shape this run and neither gives it a figure.
 */
const BACK_NECK_SAG = 0.25;

/**
 * How far the **back scye** hollows off its own 12→13 chord: **0.195in**, measured where
 * the drawn run is furthest from it (row 1010 of 562→1274).
 *
 * The run is near-straight for its top two thirds — the ink leans a steady 0.21 in x per
 * inch of drop from 12 down to y = −5 — and then goes plumb into 13, which is what a
 * curve arriving flat does. One clothoid with the curvature run out at 13 draws that; two
 * stretches with a knot in the middle would be drawing the engraver's hand rather than the
 * shape.
 */
const BACK_SCYE_HOLLOW = 0.195;

/**
 * How far the **gorge** hollows off its own 21→32 chord: **0.74in**, measured at four
 * rows (0.41 at row 400, 0.72 at 500, 0.74 at 600, 0.37 at 700).
 *
 * Twice MTOC's 0.38, and the two are not comparable: this chord is the whole 5.06in from
 * the neck point to the centre line, where Diagram 15's runs only from 24 to the corner
 * where its chest dart stands. What the two drafts do share is that neither book says
 * anything at all about how hollow the run between its two pinned ends is.
 */
const GORGE_HOLLOW = 0.74;

/**
 * How far the **lapel's edge** bows out between H and D: **0.35in**, measured off the
 * drawn edge at four rows (0.18, 0.29, 0.34, 0.30 down an 8.33in chord).
 *
 * *"Shape the edge of lapel from H to D, rounding slightly as shown."* — "slightly" is the
 * whole of the instruction. The figure here is the plate's; the tailor sets MTOC's lounge
 * at 0.43in against a drawn 0.37, on the grounds that *"a certain amount is lost during
 * padding and shaping"*, so this one is likely a floor rather than an answer. It is a
 * slider and it is on his list.
 */
const FRONT_EDGE_BOW = 0.35;

/**
 * How far off plumb the front scye runs **at SE**, its underarm end: **36°**, measured off
 * the drawn run over the first 80 rows below the step — x = 1757.5 px at row 1300 and 1817
 * at row 1380, 0.42in over 0.58in. Read from the dot's centroid to one row it comes out 40
 * to 44°, because the step's ink pulls the centroid back off the curve.
 *
 * Below those rows the ink's bearing climbs steadily — 40° by row 1420, 46° at 1460, 53° at
 * 1500, 64° at 1555 — which is a fair curve tightening into the bottom of the scye, not a
 * ruled line and a corner. Secants a hundred rows apart suggest 1.6in of straight and a
 * knot; twenty-row secants show no straight anywhere in it. MTOC's own measured figure is 40°, and the back's
 * arrival at 13 is near plumb in both books. See this file's header: the break is drawn, and
 * here it is not paid for.
 */
const SCYE_OFF_PLUMB_AT_SE = 36;

/**
 * How far the front scye **bows in front of its 25→22 chord**, at the chord's middle:
 * **0.55in**, measured off p. 72.
 *
 * The drawn 25 and 22 are the dots at (2119, 613) and (2370.5, 1403) px; the drawn run
 * stands off the line between them by 0.555in at row 950, 0.569 at row 1050 and 0.533 at
 * row 1150, and its furthest point forward is at row 1250, 0.09in in front of 22's dot and
 * 0.7in above it. A bow off its own chord is a ratio along one construction line, which is
 * what an English engraving is good for. MTOC's Diagram 15 prints the same figure as a
 * point — 29, *"½in from the centre of the line 26–27"* — and this book, which prints no
 * shaping figure at all, draws it a shade fuller.
 */
const FRONT_SCYE_BOW = 0.55;

/**
 * How far **behind the centre line** the front edge runs into the bottom edge line:
 * **2.1in**, measured off the plate, where the drawn edge and the drawn hem stop being
 * two runs of ink and become one (row 4550, x ≈ 3130 px).
 *
 * The book says *"running into the bottom edge line"* and gives no distance. "Running
 * into" is what fixes the *direction* — the edge arrives along the hem rather than
 * crossing it — and this is the only thing left to choose.
 */
const FRONT_ROUND_ENDS = 2.1;

/**
 * How far the **forepart's side seam** stands off its own 26→27 chord below the waist, as a
 * fraction of that chord's own sideways travel: **0.114** — 0.195in off a chord that
 * travels 1.705in on the plate.
 *
 * A fraction and not an inch, because the plate's 27 is not the book's: the engraving puts
 * it 1.10in behind 15 where "the difference between the half chest and half seat measures"
 * puts it 1½. The drawn run and the drafted one are the same curve sheared sideways, which
 * is how a plate is scaled everywhere here (`plateTrace.ts` — x and y apart, so plumb
 * stays plumb), and under that shear it is the ratio that carries over and not the depth.
 *
 * Traced at nine rows the drawn run leaves 26 at 0.24in of travel per inch of drop, holds
 * it to y = −21, and then eases to 0.09 by 27. Laid on the drafted chord beside the
 * curvature running out at 26, this fraction reproduces that profile to 0.019 of the
 * travel. Asking instead for the run to arrive **plumb** at 27 forces a depth of 0.423in
 * whatever else is said — the endpoints and a vertical tangent leave no other curve — and
 * that is three times as far off the drawing and visibly deeper on the piece.
 */
const SIDE_SEAM_DEPTH_BELOW_26 = 0.114;

export const FC_LOUNGE_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backNeckSag',
    label: 'Back neck sag',
    value: BACK_NECK_SAG,
    // 0.15 to 0.29 is the whole of what this run can be built at, and that is a finding
    // rather than a limit of the tool: the neck leaves 0 square to the centre back seam
    // and has to reach 9, and between a pinned tangent and a fixed chord only so much
    // depth can be spent without the curve inflecting. The traced 0.25 sits near the top
    // of that window, and MTOC's 0.28 would only just fit inside it.
    min: 0.15,
    max: 0.29,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: "Traced row by row off the drawn 0→9 neck; MTOC's own is 0.28in on the same body",
  },
  {
    key: 'backScyeHollow',
    label: 'Back scye hollow',
    value: BACK_SCYE_HOLLOW,
    // 0.15 to 0.21 is all this run will build at — arriving plumb at 13 is what pins it
    // down — and the measured 0.195 is three quarters of the way along. The construction
    // very nearly settles this figure by itself.
    min: 0.15,
    max: 0.21,
    step: 0.005,
    unit: 'in',
    basis: 'read',
    why: 'Measured where the drawn 12→13 run stands furthest off its own chord. The book says only "shape the back scye from 12 to 13"',
  },
  {
    key: 'gorgeHollow',
    label: 'Gorge hollow',
    value: GORGE_HOLLOW,
    min: 0.3,
    max: 1.2,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured at four rows off the drawn 21→32 gorge. Both ends are pinned by the book — 21 by construction, 32 by the square at 31 — and the depth between them is not',
  },
  {
    key: 'frontEdgeBow',
    label: 'Lapel edge bow',
    value: FRONT_EDGE_BOW,
    min: 0,
    max: 0.7,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"Rounding slightly as shown" — measured off the drawn H→D edge. The tailor sets MTOC\'s at 0.43 against a drawn 0.37, so this is likely a floor',
  },
  {
    key: 'frontScyeBow',
    label: 'Front scye bow',
    value: FRONT_SCYE_BOW,
    min: 0.3,
    max: 0.7,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured at three rows off the drawn 25→22 run, against its own chord between the drawn dots. MTOC prints the same thing as a point, 29, at ½in',
  },
  {
    key: 'scyeOffPlumbAtSE',
    label: 'Front scye, off plumb at SE',
    value: SCYE_OFF_PLUMB_AT_SE,
    // At 40° and above the run has to bend back for its last half inch to arrive so steep;
    // at 36 the curvature runs out to zero exactly at SE.
    min: 30,
    max: 46,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'Measured over the first 80 rows of the drawn run below the step. NOT carried across the side seam — and unlike MTOC this book drafts no ease there to pay for the difference',
  },
  {
    key: 'sideSeamDepthBelow26',
    label: 'Side seam below the waist, fullest at',
    value: SIDE_SEAM_DEPTH_BELOW_26,
    min: 0.05,
    max: 0.19,
    step: 0.005,
    unit: 'x',
    basis: 'read',
    why: 'Of the 26→27 chord\'s own sideways travel — 0.195in off a chord travelling 1.705in on the plate. A fraction, because the engraving\'s 27 is 0.4in nearer 15 than the book\'s arithmetic puts it and the two runs are one curve sheared',
  },
  {
    key: 'frontRoundEnds',
    label: 'Front edge, where it meets the hem',
    value: FRONT_ROUND_ENDS,
    // Nearer than 1.8in and the round has to turn more than a clothoid carries; further
    // than 3in and it runs out of chord to turn in.
    min: 1.8,
    max: 3,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Behind the centre line, measured where the drawn edge and the drawn hem become one run of ink. "Running into the bottom edge line" fixes the direction and not the place',
  },
];

/** One of the six above, or the tuning standing in for it. `figures.ts#figureIn` throws on a typo. */
const figure = (key: string, t: SeamTuning | undefined): number => figureIn(FC_LOUNGE_FIGURES, key, t);

// -- the back -----------------------------------------------------------------

/**
 * The back neck, 0 → 9.
 *
 * **It leaves 0 horizontally, and that is not a choice.** The centre back seam is a
 * *mirror* join — the two backs are sewn to each other along it — and a direction is
 * carried onto its own reflection only where the crossing edge meets the seam square
 * (`joins.ts`, and `docs/reading-tailoring-drafts.md` §4). The seam runs straight down
 * from 0 through 5 to 1, so square to it is horizontal, and any other tangent puts a
 * visible notch in the neckline at the centre back.
 *
 * The other end is the book's: *"shape the back neck from 9 to 0"*, 9 being the neck point.
 */
export function backNeck(p: FcJacketPoints, t?: SeamTuning): SeamRun<FcJacketPointId> {
  return buildRun(p, '0', [
    {
      kind: 'curve',
      to: '9',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        { kind: 'depth', by: figure('backNeckSag', t), toward: p['10X'] },
      ],
    },
  ]);
}

/**
 * The back shoulder, 9 → 12. **Straight.**
 *
 * *"Shape the back shoulder seam from 9 to 12"* — and the engraving does not. Traced at
 * three heights between them the drawn seam sits on its own chord at 0.4, 2.3 and 0.3 px
 * out of 783, which is 0.016in at worst: a straight line drawn with a pen.
 *
 * MTOC's own shoulder is hollowed 0.10in and the tailor, shown it, said *"yes, it's got a
 * slight hollow."* Two books from one house, twenty years apart, drawing the same seam two
 * ways — so this is drawn as this book draws it and the difference is in the module's open
 * list rather than quietly reconciled.
 */
export function backShoulder(p: FcJacketPoints): SeamRun<FcJacketPointId> {
  return buildRun(p, '9', [{ kind: 'line', to: '12' }]);
}

/**
 * The back scye, 12 → 13, hollowed off its own chord and arriving **plumb**.
 *
 * *"Shape the back scye from 12 to 13."* Plumb at 13 because the drawn run goes vertical
 * for its last inch and a half — the ink runs 1674.7, 1671.8, 1662 px over three rows —
 * and because 13 is where the armhole is at its furthest back, which is the extremum rule
 * saying the same thing. The departure at 12 is left to the shape, and it is what the
 * forepart's scye inherits across the shoulder seam (`scyeLeaving25`).
 */
export function backScye(p: FcJacketPoints, t?: SeamTuning): SeamRun<FcJacketPointId> {
  return buildRun(p, '12', [
    {
      kind: 'curve',
      to: '13',
      shape: [
        { kind: 'depth', by: figure('backScyeHollow', t), toward: p['1'] },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
      ],
    },
  ]);
}

/**
 * The back's side seam, SS → 10X → 6X → 15 → BB.
 *
 * *"Shape the side-seam from the 'step' at 13 through 6X and 15 to the bottom as shown."*
 *
 * Shape, and above the waist the engraving does not — `backShoulder`'s situation again,
 * settled the same way.
 *
 * **SS → 10X → 6X is one straight line**, ten inches of it. Traced at five rows the drawn
 * run is at x = 7.815, 7.680, 7.541, 7.434, 7.313in at y = −11, −12, −13, −14, −15, where
 * a line through the drawn step and the drawn 6X gives 7.789, 7.671, 7.553, 7.436, 7.318 —
 * 0.026in at worst over ten inches, which is a ruler and not a shape. That line passes
 * 0.05in in front of the drawn 10X dot, and the drafted line misses the drafted 10X by the
 * same 0.05in, so drawing and arithmetic disagree about 10X in the same direction and by
 * the same amount. It is kept as two segments through 10X because 10X is a drafted point
 * on this seam and the sixth of a degree between them is nothing.
 *
 * **SS → 10X is shared with the forepart's seam**: the engraving draws one line of ink
 * from the step down past the chest line and two only from about 1½in below it, the gap
 * measuring 0.07in at y = −10 and 0.15 at −11. So both seams leave 10X along this line and
 * neither turns a corner there — see `forepartSideSeam`. MTOC's part at a balance mark 2½in
 * below the chest line and turn 11.7° doing it; this book has no balance mark, and its two
 * seams open like a V from a point rather than from a corner.
 *
 * Below the waist it is an S, and it has to be: **plumb at 6X** (the seam's furthest point
 * back, extremum rule) and **plumb at 15** (its furthest point forward). Vertical at both
 * ends of a stretch that moves half an inch sideways is an S and nothing else, so the
 * inflection is asked for outright rather than argued down —
 * `docs/reading-tailoring-drafts.md` §4b. The straight above meets it at 5½°, and the
 * engraving turns about the same corner at 6X: its ink arrives at 0.11in of travel per inch
 * of drop and leaves at 0.05 the other way.
 */
export function backSideSeam(p: FcJacketPoints): SeamRun<FcJacketPointId> {
  return buildRun(p, 'SS', [
    { kind: 'line', to: '10X' },
    { kind: 'line', to: '6X' },
    {
      kind: 'curve',
      to: '15',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 0, y: -1 } },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
      ],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'BB' },
  ]);
}

/**
 * The centre back seam, CB → 7 → 6 → 1 → 0 — **drawn as the book draws it, in straight
 * lines**.
 *
 * *"Draw the centre back seam 0-5-1-6-7, continuing to the bottom, as shown."* Draw, not
 * shape. 0, 5 and 1 are all on the construction line, so the top half is one vertical with
 * 5 marked on it; 6 and 7 are both ½in in, so the bottom half is another vertical; the only
 * slant is 1 → 6, and the engraving draws it as one straight run.
 *
 * The corner at 6 is about 3°, and whether it should be rounded away is a question for the
 * tailor rather than something to infer — the same 3° corner MTOC's own seam has at its 5,
 * and the same answer: it is in the report the draft table prints.
 *
 * It **arrives at 0 vertically**, which `backNeck`'s tangent there depends on.
 */
export function centreBackSeam(p: FcJacketPoints): SeamRun<FcJacketPointId> {
  return buildRun(p, 'CB', [
    { kind: 'line', to: '7' },
    { kind: 'line', to: '6' },
    { kind: 'line', to: '1' },
    { kind: 'line', to: '0' },
  ]);
}

/**
 * The bottom of the back, BB → CB, along the bottom line.
 *
 * *"Connect the bottom of side-seam with the bottom of the back seam and draw the bottom
 * edge."* Both ends are on the bottom line, so it is level — and square to the centre back
 * seam for nothing, since 6 and 7 are both ½in in and the seam is plumb where the hem
 * reaches it. A mirror join carries a direction onto its own reflection only where the
 * crossing edge meets it square, and the construction hands that over.
 */
export function backHem(p: FcJacketPoints): SeamRun<FcJacketPointId> {
  return buildRun(p, 'BB', [{ kind: 'line', to: 'CB' }]);
}

/** The step at 13, 13 → SS. Part of the *outline*, not of the armhole. See `loungeJacket.ts#STEP`. */
export function backStep(p: FcJacketPoints): SeamRun<FcJacketPointId> {
  return buildRun(p, '13', [{ kind: 'line', to: 'SS' }]);
}

// -- the forepart ---------------------------------------------------------------

/**
 * The forepart shoulder, 21 → 25. **Straight**, and that is the construction rather than a
 * reading: 24 is placed *along* the 21→10 guide and 25 is ⅜in square off it, so there is
 * nothing between 21 and 25 for a curve to pass through.
 *
 * Its length is drafted ¼in short of the back's on purpose — *"measure from 21 to 24 the
 * same as from 9 to 12 on the back, less ¼in."* The draft table prints both lengths.
 */
export function forepartShoulder(p: FcJacketPoints): SeamRun<FcJacketPointId> {
  return buildRun(p, '21', [{ kind: 'line', to: '25' }]);
}

/** The forepart's step, SE → SS. Net, and the mirror image of the back's. */
export function forepartStep(p: FcJacketPoints): SeamRun<FcJacketPointId> {
  return buildRun(p, 'SE', [{ kind: 'line', to: 'SS' }]);
}

/**
 * The direction the front scye **leaves 25**, carried across the shoulder seam from the
 * back's arrival at 12.
 *
 * Taken **through the sewn transform** and never by hand-rolled angle arithmetic, because
 * the hand-rolled version silently assumes the transform is a pure rotation, and that is
 * `docs/mistakes.md` §19 by the back door. The join sides are built from the two shoulder
 * edges only — neither depends on the scye — so there is no circularity.
 */
function scyeLeaving25(p: FcJacketPoints, t?: SeamTuning): Point {
  const back = backScye(p, t);
  const leaving12 = startTangent(p['12'], back.segments);
  const ontoSide: JoinSide = {
    ...joinSide(reverseRun({ start: { ...p['9'] }, segments: backShoulder(p).segments })),
    body: p['1'],
  };
  const movingSide: JoinSide = {
    ...joinSide({ start: { ...p['25'] }, segments: [{ kind: 'line', to: { ...p['21'] } }] }),
    body: p['20'],
  };
  const unsewn = invert(sewnFlat(ontoSide, movingSide));
  if (unsewn === null) {
    throw new Error('scyeLeaving25: the sewn transform is singular, which is impossible for an isometry');
  }
  return applyToVector(unsewn, { x: -leaving12.x, y: -leaving12.y });
}

/** The direction the front scye **arrives at SE**, travelling up out of the sweep from E. */
function scyeArrivingAtSE(t?: SeamTuning): Point {
  const rad = (figure('scyeOffPlumbAtSE', t) * Math.PI) / 180;
  return { x: -Math.sin(rad), y: Math.cos(rad) };
}

/**
 * The front scye, 25 → M → 22 → K → E → SE.
 *
 * *"Now shape the scye from 25 through 22, just clear of 17 and round to 13."*
 *
 * One fair curve from 25 to SE — `fairThrough`: a clothoid span per gap and the curvature
 * continuous across every knot. Its two ends are the only pinned directions: it leaves 25
 * the way the back scye leaves 12, carried across the shoulder seam, and arrives at SE
 * `SCYE_OFF_PLUMB_AT_SE` off plumb. What it passes through:
 *
 * - **M**, `FRONT_SCYE_BOW` in front of the middle of the 25→22 chord — the one place the
 *   plate is asked for a figure. Without it the run from 25 is nearly straight and has to
 *   spend the whole turn into the round at 22, which the comb showed as a curvature step of
 *   0.87/in there; the drawing bows this stretch and gathers the turn along it;
 * - **22**, which the book names. The drawn armhole is frontmost three quarters of an inch
 *   above it and a tenth further forward, so it is a knot the run passes through and not a
 *   place where its direction is pinned;
 * - **K**, because 22 → E turns 90° in 1½in and one clothoid span cannot carry that — see
 *   that point's record;
 * - **E**, the bottom of the scye. Nothing pins the run level there and it comes out level:
 *   the built run's lowest point is E to a hundredth;
 * - **just clear of 17**, which is what the climb from E does: at 17's own x the run stands
 *   above the chest line;
 * - **E → SE**, the underarm climb, its curvature running out to nothing as it arrives.
 *   The plate's bearing rises steadily from 36° at the step to 64° near E, and the built
 *   run does the same. Drawn as a ruled 1.6in and a corner, it puts a curvature step of
 *   0.49/in where the tailor sees a hump.
 */
export function frontScye(p: FcJacketPoints, t?: SeamTuning): SeamRun<FcJacketPointId> {
  const a = p['25'];
  const b = p['22'];
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  // The chord runs down and forward, so its forward normal is (−dy, dx) over its length.
  const bow = figure('frontScyeBow', t);
  const m: Point = {
    x: (a.x + b.x) / 2 - ((b.y - a.y) / chord) * bow,
    y: (a.y + b.y) / 2 + ((b.x - a.x) / chord) * bow,
  };
  return buildRun(p, '25', [
    {
      kind: 'placed',
      to: 'SE',
      segments: fairThrough([a, m, b, p['K'], p['E'], p['SE']], { start: scyeLeaving25(p, t), end: scyeArrivingAtSE(t) }),
    },
  ]);
}

/**
 * The forepart's side seam, SS → 10X → 26 → 27 → 28.
 *
 * *"Shape the forepart side-seam from the 'step' at 13 through 26 and 27 to 28, as
 * indicated."*
 *
 * The top stretch is the back's own line — see `backSideSeam` — and the seam **leaves 10X
 * along it**, with no corner. It has to dip back before it comes forward, then: **plumb at
 * 26**, the seam's furthest point forward; down to **plumb at 27**, its furthest point
 * back; and a straight run to 28, which is squared below 27 by the book's own instruction.
 * The two side seams **cross** between the waist and the seat, which is 27's own record.
 *
 * **Above the waist the run dips back for the first two inches**, which the engraving is
 * plain about: the ink leaves the chest line at 7.996in, is at 7.968 at y = −10¾, 7.964 at
 * −11 and 7.968 at −11½ before turning forward through 8.032 at −13, 8.216 at −15 and
 * 8.305 at −16½. So the seam's furthest point *back* is an inch and a half below the chest
 * line and its furthest point *forward* is at the waist, and both fall out of leaving 10X
 * along the shared straight and arriving plumb at 26. Drafted that way it reads 7.932,
 * 7.999, 8.102, 8.218, 8.324 at y = −11 through −15, which is the drawing to 0.07in once
 * the 0.14in the plate and the arithmetic disagree about 26 is taken out.
 *
 * **Below the waist the run leaves 26 straight**, and this is the one stretch of the seam
 * carrying a figure. The drawn run holds 0.24in of travel per inch of drop from y = −17½ to
 * −21, eases through the middle, and is a ruled line again at 0.09 for the last two inches
 * into 27; at its fullest it stands 0.195in off its own chord, which is
 * `SIDE_SEAM_DEPTH_BELOW_26` of that chord's own sideways travel. Curvature run out at 26
 * and that depth are the two constraints, and everything else falls out: the run leaves 26
 * at 0.354 and arrives at 27 at 0.117, where the drawing's own two straights are 0.353 and
 * 0.132 once sheared onto the drafted chord.
 *
 * Neither end is plumb, so the seam **turns a corner at each**: 19½° at 26, where the run
 * above arrives plumb, and 6½° at 27, where the straight down to 28 takes over. The
 * engraving turns about 16° and 5°. Both extrema are still 26 and 27 — the corners are
 * which side of them the turn happens on, not where the seam is widest. The back's seam is
 * an S between two plumb ends (`backSideSeam`) and this one is not, which is the drawing's
 * asymmetry and not this file's.
 */
export function forepartSideSeam(p: FcJacketPoints, t?: SeamTuning): SeamRun<FcJacketPointId> {
  return buildRun(p, 'SS', [
    { kind: 'line', to: '10X' },
    {
      kind: 'curve',
      to: '26',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
      ],
      opts: { allowInflection: true },
    },
    {
      kind: 'curve',
      to: '27',
      shape: [
        { kind: 'flat', end: 'start' },
        {
          kind: 'depth',
          by: figure('sideSeamDepthBelow26', t) * (p['26'].x - p['27'].x),
          toward: p['1'],
        },
      ],
    },
    { kind: 'line', to: '28' },
  ]);
}

/**
 * The forepart's bottom edge, 28 → RH — the book's own straight line: *"Draw a line from
 * 28 to 30 as a guide for the bottom edge."*
 *
 * It stops at RH rather than at 30, because that is where the front edge runs into it and
 * 30 is off the finished pattern altogether — the round cuts that corner away, which is
 * what *"passing about 1in. from 29"* is telling you. Straight, because the book says line
 * and the engraving draws one.
 */
export function forepartHem(p: FcJacketPoints): SeamRun<FcJacketPointId> {
  return buildRun(p, '28', [{ kind: 'line', to: 'RH' }]);
}

/**
 * The front edge, D → C → R → RH.
 *
 * *"…continue for the front edge through C, passing about 1in. from 29 and running into the
 * bottom edge line."*
 *
 * - **D → C is plumb**, and by construction: both are squared down from 23, so the edge is
 *   dead straight from the break to the waist. MTOC's front edge does the same between its
 *   41 and its waist and states it as two separate 1½ins; this book states it once.
 * - **C → R** is the long sweep, leaving C plumb — smoothly off the straight above it — and
 *   running its curvature out at R so that the round below has somewhere to gather.
 * - **R → RH** is the round, arriving **along** the bottom edge line. "Running into" is
 *   what pins that tangent; nothing else in the sentence does.
 */
export function frontEdge(p: FcJacketPoints): SeamRun<FcJacketPointId> {
  return buildRun(p, 'D', [
    { kind: 'line', to: 'C' },
    {
      kind: 'curve',
      to: 'R',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'flat', end: 'end' },
      ],
    },
    {
      kind: 'curve',
      to: 'RH',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: p['28'].x - p['30'].x, y: p['28'].y - p['30'].y } },
      ],
    },
  ]);
}

/**
 * The **lapel's outer edge**, H → LB → D, bowed `frontEdgeBow` toward the front.
 *
 * Drawn by the shared rule every English lapel here is drawn by
 * (`mtoc/loungeJacketSeams.ts#lapelEdgeStretches`): straight off the point, arriving at
 * the belly along the chord and leaving it the same way, and the curvature running out
 * again at the break. Nothing below D is in this run — from D down it is the front edge.
 */
export function lapelEdge(p: FcJacketPoints): SeamRun<FcJacketPointId> {
  return buildRun(p, 'H', lapelEdgeStretches(p, 'H', 'LB', 'D'));
}

/**
 * The gorge, 21 → 32 → H.
 *
 * *"Shape the gorge from 21 through 32 to H."* Two stretches, and the second is straight:
 * 31, 32 and H are one line — the square's second arm — so the gorge arrives at 32 along
 * it and runs on to the lapel point without turning, at 17.35° here. The engraving draws
 * 16.7° into 32 and 22.5° out of it — a 5.8° turn this draft does not make, on the
 * tailor's list.
 *
 * The hollow between 21 and 32 is the one thing left, and it is `gorgeHollow`. The
 * departure at 21 falls out of it; the drawn run leaves the neck point about 12° off plumb.
 */
export function gorge(p: FcJacketPoints, hollow: number): SeamRun<FcJacketPointId> {
  const guide = gorgeGuide((id) => p[id]);
  return buildRun(p, '21', [
    {
      kind: 'curve',
      to: '32',
      shape: [
        { kind: 'depth', by: hollow, toward: p['19'] },
        { kind: 'tangent', end: 'end', dir: guide },
      ],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'H' },
  ]);
}

/** Every shaped edge of this draft, by name — the record the pieces, the joins and the table read. */
export function fcJacketEdges(p: FcJacketPoints, t?: SeamTuning): Record<string, Path> {
  const asPath = (run: SeamRun<FcJacketPointId>, start: Point): Path => ({
    start: { ...start },
    segments: [...run.segments],
  });
  return {
    'back neck': asPath(backNeck(p, t), p['0']),
    'back shoulder': asPath(backShoulder(p), p['9']),
    'back scye': asPath(backScye(p, t), p['12']),
    'back step': asPath(backStep(p), p['13']),
    'back side seam': asPath(backSideSeam(p), p['SS']),
    'back hem': asPath(backHem(p), p['BB']),
    'centre back seam': asPath(centreBackSeam(p), p['CB']),
    'forepart shoulder': asPath(forepartShoulder(p), p['21']),
    'front scye': asPath(frontScye(p, t), p['25']),
    'forepart step': asPath(forepartStep(p), p['SE']),
    'forepart side seam': asPath(forepartSideSeam(p, t), p['SS']),
    'forepart hem': asPath(forepartHem(p), p['28']),
    'front edge': asPath(frontEdge(p), p['D']),
    'lapel edge': asPath(lapelEdge(p), p['H']),
    gorge: asPath(gorge(p, figure('gorgeHollow', t)), p['21']),
  };
}
