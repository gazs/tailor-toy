/**
 * The LAB lounge jacket's shaped edges.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS SOURCE SAYS ABOUT SHAPE, AND WHAT IT LEAVES OUT
 * ---------------------------------------------------------------------------
 * Even less than First Course, which was already the book that stated no shaping figure
 * at all. These notes are a **step list**: *"connect"* eleven times, *"draw"* six,
 * *"square"* five, *"shaper"* twice, and exactly one adjective — *"give it a good run"* —
 * at the bottom of the sidebody.
 *
 * So every figure below is **guessed**, and the reason is worth being blunt about: there
 * is no plate to measure them against. `diagram.jpg` is a photograph taken at an angle of
 * a hand-worked paper draft, its distortion is a perspective one, and the tailor's own
 * caveat is that it is *"for reference only"*. Where First Course's figures could be
 * traced row by row off an engraving, these can only be argued from the construction. The
 * module names the photograph but declares it `plateUnframed` for the same reason: it is
 * shown beside the draft and cannot be laid under it.
 *
 * What the **construction** settles, and so needs no figure at all:
 *
 * - **the back neck leaves 0 horizontally**, because the centre back is a mirror join and
 *   the seam is plumb there — a direction is carried onto its own reflection only where
 *   the crossing edge meets it square;
 * - **the back scye is plumb at 10**, 10 being the furthest-back point of the armhole
 *   (8.25in, against 9.00 at 13 and 8.50 at S) — the extremum rule;
 * - **the back's side seam is plumb at 17**, for the same reason: it is the seam's
 *   furthest point back below the chest;
 * - **the front scye is plumb at 21**, 21 being the armhole's frontmost point;
 * - **the sidebody's back edge is one ruled line from 31 through 18 to 32**, because that
 *   is how it is placed: *"draw line through 31 → 18. 32 is at axis 4"*;
 * - **the forepart's side seam below the pocket is plumb**, outright: *"square down
 *   (parallel on Y axis) — forepart sideseam"*.
 *
 * ---------------------------------------------------------------------------
 * THE ARMHOLE IS ONE RUN AND IT CROSSES TWO SEAMS
 * ---------------------------------------------------------------------------
 * Back: 13 → 10 → S. Sidebody: **S → 39, the underarm curve**. Forepart: 39 → 21 → 30.
 * Between them two seams, and each has to be crossed smoothly or a sleeve will not go in.
 * It comes out at about 18.7in on a 36in chest.
 *
 * **S is on the armhole rather than at the end of it**, which is what settled the largest
 * open question on this draft. The back's scye ends at S and the sidebody's begins there:
 * S is the *seam line*, and each piece's quarter inch laps past it toward the other — the
 * back's forward to 15, the sidebody's back to 14 — which is what the halving of 14 → 15
 * is for. Per the tailor: *"S-39 is the underarm curve. A step (seam) left from S is the
 * top corner of the sidebody, which connects to 9."* Read that way the two edges sewn to
 * each other measure 22.62in and 22.60in, where the sidebody's back edge stopped at 9
 * left them two and a half inches apart.
 */

import type { Path, Point, Segment } from '../../geom/types';
import { reverse } from '../../geom/path';
import { placeFrontEdge } from '../frontEdgeRuler';
import { buildRun, endTangent, type SeamRun, type Stretch } from '../seams';
import { lapelEdgeStretches } from '../mtoc/loungeJacketSeams';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { LAB_LOUNGE_LAPEL_FIGURES, type LabJacketPointId, type LabJacketPoints } from './loungeJacket';

// -- the shapes, all of them guesses ------------------------------------------

/**
 * The back neck's sag below its chord, 0 → 8.
 *
 * *"draw back neck (shaper)"* is the whole instruction. A quarter inch is what MTOC's
 * plate and First Course's both measure on the same body, and it is carried here as the
 * one figure with corroboration from outside — filed as a guess all the same, because
 * corroboration from another house is not evidence about this one.
 */
const BACK_NECK_SAG = 0.25;

/** The back scye's hollow off its chord, 13 → 10. *"connect 13 - 10 - S (shaper)"*. */
const BACK_SCYE_UPPER = 0.18;

/** And below 10, 10 → S — shallower, because the run is only 2in long and starts plumb. */
const BACK_SCYE_LOWER = 0.05;

/** The back's side seam, hollowed between 15 and 17. *"connect 15 - 17 - 18X (long shaper)"*. */
const BACK_SIDE_HOLLOW = 0.25;

/** The front scye's depth off its chord, 30 → 21. Its departure at 30 is not free; this is. */
const FRONT_SCYE_HOLLOW = 0.55;

/** *"give it a good run"* — the sidebody's bottom, swept from the seat line out to 40. */
const SIDEBODY_HEM_RUN = 0.12;

/** How far each leg of the under-arm cut bows off its chord above the ¼in point. */
const UNDER_ARM_CUT_BOW = 0.15;


export const LAB_LOUNGE_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backNeckSag',
    label: 'Back neck sag',
    value: BACK_NECK_SAG,
    min: 0.15,
    max: 0.29,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    // 0.15 to 0.29 is the WHOLE of what this run can be built at, which is a finding rather
    // than a limit of the tool: the neck leaves 0 square to the centre back seam and has to
    // reach 8, and between a pinned tangent and a fixed chord only so much depth can be
    // spent before the curve inflects. The committed 0.25 sits 70% along that window.
    why: 'These notes say only "draw back neck (shaper)". A quarter inch is what both Tailor and Cutter plates measure on the same body — corroboration from another house, which is not evidence about this one',
  },
  {
    key: 'backScyeUpper',
    label: 'Back scye hollow, 13 to 10',
    value: BACK_SCYE_UPPER,
    min: 0.15,
    max: 0.29,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    // Also 0.15 to 0.29, and for the same reason: plumb at 10 pins it down. The committed
    // 0.18 sits near the bottom of it.
    why: '"connect 13 - 10 - S (shaper)" gives the three points and nothing else. Plumb at 10 is the construction; the depth above it is not',
  },
  {
    key: 'backScyeLower',
    label: 'Back scye hollow, 10 to S',
    value: BACK_SCYE_LOWER,
    min: 0.05,
    max: 0.09,
    step: 0.005,
    unit: 'in',
    basis: 'guessed',
    // 0.05 to 0.09 is all of it. Two inches of run leaving 10 plumb all but settles this
    // figure by itself — the construction is doing the work, not the choice.
    why: 'Two inches of run leaving 10 plumb and arriving at the ¼in flat. Nearly settled by its two ends',
  },
  {
    key: 'backSideHollow',
    label: "Back side seam, hollow above the waist",
    value: BACK_SIDE_HOLLOW,
    min: 0.25,
    max: 0.48,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    // 0.25 to 0.48, and the committed value is the floor. The window has a HOLE in the
    // middle rather than a bound at one end: 17 stands ¾in behind the across-back point and
    // 15 half an inch in front of it, so the chord leans 7° while the seam has to arrive
    // plumb at 17, and no run under a quarter inch of bow can hold both. Straight is not
    // available on this seam.
    why: '"long shaper" is the only word for ten inches of seam. A quarter inch of hollow is the least the two ends allow once 16 is read as ¾in behind 9',
  },
  {
    key: 'frontScyeHollow',
    label: 'Front scye hollow, 30 to 21',
    value: FRONT_SCYE_HOLLOW,
    min: 0.42,
    max: 0.85,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    // 0.42 to 0.85 — the widest window on this draft, and the only figure here that is
    // genuinely loose. Plumb at 21 and level at 39 pin the ends; the depth between is open.
    why: '"draw scye (roughly)" — the source\'s own word. The run starts at the shoulder point 30 and the departure there cannot be carried across the shoulder seam (see the module\'s open list), so only the depth is free',
  },
  {
    key: 'underArmCutBow',
    label: "Under-arm cut, bow of each leg above the ¼in point",
    value: UNDER_ARM_CUT_BOW,
    min: 0.05,
    max: 0.45,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    // 0.01 to 0.59 is what the run can be built at; this window is the part of it worth
    // offering. Ruled — which is how this file drew it — the leg ran out to a 5.6° corner
    // and back, and the whole cut read as a paper cutout.
    why: 'The tailor, shown it ruled: "I\'m just expecting more shape, similar to Müller at the same place." Müller\'s front side seam above its own pocket stands 0.36in off its chord and was ruled until he asked for it there too. "Connect" is not shape; how much shape is his',
  },
  {
    key: 'sidebodyHemRun',
    label: "Sidebody's bottom, seat line to 40",
    value: SIDEBODY_HEM_RUN,
    min: 0.105,
    max: 0.2,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    // 0.105 to 0.20 is the whole window, the straight above it fixing the departure and 40
    // fixing the arrival.
    why: '"curve bottom of sidebody of 43 - 44 line to near 40, give it a good run" — the one adjective in the whole step list, and no figure',
  },
];

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(LAB_LOUNGE_FIGURES, key, t);

const PLUMB: Point = { x: 0, y: -1 };

/** The unit direction from `a` to `b` — for a tangent that has to run into a straight. */
function dirTo(a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  return { x: dx / len, y: dy / len };
}

// -- the back ------------------------------------------------------------------

/**
 * The back neck, 0 → 8.
 *
 * **It leaves 0 horizontally, and that is not a choice.** The centre back is a *mirror*
 * join — the back meets its own reflection there — and a direction carries onto a
 * reflection only where the crossing edge meets the line square. It runs plumb from 6 up
 * through 0, so square to it is horizontal, and any other tangent puts a visible notch in
 * the neckline at the centre back. `docs/reading-tailoring-drafts.md` §4.
 *
 * There is **no stitching** at the centre back — the back is cut whole and the shaping at
 * the waist presses open — so the join is registered for this check alone.
 */
export function backNeck(p: LabJacketPoints, t?: SeamTuning): SeamRun<LabJacketPointId> {
  return buildRun(p, '0', [
    {
      kind: 'curve',
      to: '8',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        { kind: 'depth', by: figure('backNeckSag', t), toward: p['10'] },
      ],
    },
  ]);
}

/**
 * The back shoulder, 8 → 13. **Straight** — *"connect 13-8"*, and connect is not shape.
 *
 * Its length is what places the forepart's shoulder point: *"measure 8-13, take ¼" off =
 * 29"*. The draft table prints both.
 */
export function backShoulder(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  return buildRun(p, '8', [{ kind: 'line', to: '13' }]);
}

/**
 * The back scye, 13 → 10 → S. *"connect 13 - 10 - S (shaper)"*.
 *
 * **Plumb at 10**, because 10 is the armhole's furthest point back — 8.25in against 9.00
 * at 13 and 8.50 at S — and a curve at its own extremum runs parallel to the axis it is
 * the extremum of. That is the construction and not a figure. The depth either side of it
 * is a guess twice over.
 */
export function backScye(p: LabJacketPoints, t?: SeamTuning): SeamRun<LabJacketPointId> {
  return buildRun(p, '13', [
    {
      kind: 'curve',
      to: '10',
      shape: [
        { kind: 'depth', by: figure('backScyeUpper', t), toward: p['1'] },
        { kind: 'tangent', end: 'end', dir: PLUMB },
      ],
    },
    {
      // It arrives at S all but PLUMB, and cannot do otherwise: S is a quarter inch in
      // front of 10 and two inches below it. The sidebody's own stretch of the armhole is
      // level — four inches of the chest line — so the two halves meet this seam ninety
      // degrees apart. That is not a shape to tune, it is the S-against-9 question in
      // another form; see the module's open list.
      kind: 'curve',
      to: 'S',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'depth', by: figure('backScyeLower', t), toward: p['1'] },
      ],
    },
  ]);
}

/**
 * The **flat at the underarm**, S → 15 — a quarter inch.
 *
 * The back scye ends at S and the back's side seam starts at 15, and S is the midpoint of
 * 14 → 15, so the two runs land on the two ends of a ¼in step instead of meeting at a
 * corner. Per the tailor, shown it: *"there is some overlap of the seams happening here
 * that might be slightly different than other English systems."*
 *
 * **Net**, like the steps on MTOC's and First Course's lounges: it is not a seam, it is
 * the width by which one edge's allowance stands proud of the other's, and a turning
 * inside a turning is not a thing.
 */
export function backStep(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  return buildRun(p, 'S', [{ kind: 'line', to: '15' }]);
}

/**
 * The back's side seam, 15 → 17 → 18X → BB. *"connect 15 - 17 - 18X (long shaper) - to 4th"*.
 *
 * **Plumb at 17**, the extremum rule again: 17 is where the seam is furthest back. Above
 * it the run is nearly straight — ten inches of "long shaper", which is a name for a tool
 * and not for an amount, and both other English lounges rule this stretch. Below it the
 * seam springs out to 18X and then runs straight on to the hem, which is what *"to 4th"*
 * means once 19 has been left off the shaper's list.
 */
export function backSideSeam(p: LabJacketPoints, t?: SeamTuning): SeamRun<LabJacketPointId> {
  return buildRun(p, '15', [
    {
      kind: 'curve',
      to: '17',
      shape: [
        { kind: 'depth', by: figure('backSideHollow', t), toward: p['2'] },
        { kind: 'tangent', end: 'end', dir: PLUMB },
      ],
    },
    {
      kind: 'curve',
      to: '18X',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: dirTo(p['18X'], p['BB']) },
      ],
      // Plumb at 17 and running straight on into 18X → BB, half an inch apart: vertical at
      // both ends of a stretch that moves sideways is an S and nothing else, so the
      // inflection is asked for outright rather than argued down —
      // `docs/reading-tailoring-drafts.md` §4b.
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'BB' },
  ]);
}

/** The bottom of the back, BB → 4X, along the hem line. Level: both ends are on `axis 4`. */
export function backHem(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  return buildRun(p, 'BB', [{ kind: 'line', to: '4X' }]);
}

/**
 * The centre back, 4X → 3X → 2X → 6 → 0. **Not a seam** — tailor's reading, the same as
 * MTOC's lounge: the back is cut whole, and the ½in in at the waist with the ¼ out again
 * at the seat and the hem is shaping that presses open. It keeps the name and the mirror
 * join all the same, because that join is what checks the back neck.
 *
 * **Drawn as the notes draw it, in straight lines**: *"connect 4X - 3X - 2X - 6"*, and
 * above 6 the centre back is `axis 0` itself.
 *
 * It arrives at 0 plumb, which is what `backNeck`'s horizontal tangent there depends on.
 * The corner at 2X is about 4°, and whether it is rounded away is the tailor's, not
 * something to infer — the draft table prints it.
 */
export function centreBackSeam(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  return buildRun(p, '4X', [
    { kind: 'line', to: '3X' },
    { kind: 'line', to: '2X' },
    { kind: 'line', to: '6' },
    { kind: 'line', to: '0' },
  ]);
}


/**
 * The top of the under-arm cut, 39 → its ¼in point — **drawn, not ruled**, on either piece.
 *
 * The notes give this stretch as *"connect 43 – 39"* and *"connect 42 – 39"*, and connect
 * is not shape (`docs/reading-tailoring-drafts.md`). Left as two ruled legs the cut turned
 * a 5.6° corner at 43 and again at 42 and the whole seam read as a paper cutout; per the
 * tailor, shown it: *"I'm just expecting more shape, similar to Müller at the same
 * place."* Müller's front side seam above its own pocket ran dead straight for the same
 * reason until he asked for it there too — `muller/basicJacket.ts#FRONT_WAIST_SUPPRESSION`.
 *
 * **One end is the note's and the other is a figure.** The stretch leaves 39 along the
 * very chord the note rules — so the wedge between the two pieces at 39, and with it the
 * armhole's corner there, is untouched — and bows *away* from the cut's own line on the
 * way down, which is what a fish does instead of running out to a corner and back.
 *
 * How far it bows is `underArmCutBow`, and it is a **slider** rather than a number argued
 * out here, because the shape is the tailor's: Müller's seam at the same place stands
 * 0.36in off its chord and this one is committed at less. The corner at the ¼in point
 * stays, because the run below it is ruled — *"draw line through 43 – 44"*, which is also
 * what places US.
 */
function cutShoulder(
  p: LabJacketPoints,
  to: LabJacketPointId,
  outward: LabJacketPointId,
  t: SeamTuning | undefined,
): Stretch<LabJacketPointId> {
  return {
    kind: 'curve',
    to,
    shape: [
      // Leaves 39 along the chord the note rules, so the wedge between the two pieces
      // there — and with it the armhole's corner at 39 — is untouched.
      { kind: 'flat', end: 'start' },
      // ...and bows AWAY from the cut's own line on the way down, which is what a fish
      // does. `outward` names the side: the sidebody's leg stands back of its chord, the
      // forepart's stands in front of its own.
      { kind: 'depth', by: figure('underArmCutBow', t), toward: p[outward] },
    ],
  };
}

// -- the sidebody ---------------------------------------------------------------

/**
 * The **flat at the underarm on the sidebody's side**, 14 → S — the other half of the ½in
 * between 14 and 15, and the mirror of `backStep`.
 *
 * *"14-15 ½" square across. split in half: S"*, and **S is the seam line**: the back's
 * quarter inch runs forward from it to 15 and the sidebody's runs back from it to 14, so
 * each piece's allowance laps past the seam toward the other. That is what the halving is
 * for, and it is why the two edges' sewing lines coincide at the top of this seam where
 * their cut edges stand half an inch apart. Per the tailor: *"a step (seam) left from S is
 * the top corner of the sidebody, which connects to 9."*
 *
 * **Net**, like `backStep` and for the same reason: it is not a seam, it is the width the
 * allowance stands proud by, and a turning inside a turning is not a thing.
 */
export function sidebodyStep(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  return buildRun(p, '14', [{ kind: 'line', to: 'S' }]);
}

/**
 * The sidebody's stretch of the **armhole**, S → 39 — *"S-39 is the underarm curve"*, per
 * the tailor, and the whole underarm of this coat.
 *
 * It is a **curve and not the chest line**. S is two and a half inches above the chest
 * line and 39 is on it, so the run sweeps down and forward: the back scye's own direction
 * carried across the seam at S — which is the same point on both pieces, S being the
 * sewing line — turning to **level at 39**, where the forepart takes over and rises to 21.
 * So the armhole's lowest point is 39 and the whole of it, 13 → 10 → S → 39 → 21 → 29,
 * is one run with no corner in it.
 *
 * **Nothing here is a figure.** Both ends are pinned — the tangent at S by the back scye,
 * the tangent at 39 by the forepart — and two tangents and two points are a curve, drawn as
 * one bow between them (`bowBetween`). That is why this run has no slider: it is
 * construction the whole way.
 */
export function sidebodyScye(p: LabJacketPoints, t?: SeamTuning): SeamRun<LabJacketPointId> {
  const back = backScye(p, t);
  return buildRun(p, 'S', [{ kind: 'placed', to: '39', segments: [bowBetween(p['S'], endTangent(p['13'], back.segments), p['39'], { x: 1, y: 0 })] }]);
}

/**
 * The sidebody's front edge, 39 → 43 → 44 → US → 40.
 *
 * Three straights and a run: *"connect 43 – 39"*, *"draw line through 43 – 44, stop at
 * axis 3"*, and then the one shaped instruction in the whole source — *"curve bottom of
 * sidebody of 43 – 44 line to near 40, give it a good run."*
 *
 * So the ruler does everything down to the seat line and the shaper takes it from there
 * out to 40. *"Near"* is not a figure and 40 itself is what is drawn to.
 */
export function sidebodyFront(p: LabJacketPoints, t?: SeamTuning): SeamRun<LabJacketPointId> {
  return buildRun(p, '39', [
    cutShoulder(p, '43', '1', t),
    { kind: 'line', to: '44' },
    { kind: 'line', to: 'US' },
    {
      kind: 'curve',
      to: '40',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'depth', by: figure('sidebodyHemRun', t), toward: p['27'] },
      ],
    },
  ]);
}

/** The sidebody's bottom, 40 → 32, along the hem line. Both ends are on it by construction. */
export function sidebodyHem(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  return buildRun(p, '40', [{ kind: 'line', to: '32' }]);
}

/**
 * The sidebody's back edge, 32 → 18 → 31 → 9 → 14.
 *
 * **One ruled line from 32 through 18 to 31**, because that is how 32 was placed — *"draw
 * line through 31 → 18. 32 is at axis 4"* — and then a second straight up through 9 to the
 * piece's top corner at 14.
 *
 * ***"Draw line from 31 → 9"* gives the line, not its end**, which is the reading the
 * tailor settled: *"a step (seam) left from S is the top corner of the sidebody, which
 * connects to 9."* The step left from S is 14, and running 31 → 9 on to that corner is
 * what makes this edge the same length as the back's side seam it is sewn to — 22.60in
 * against 22.62in, where stopping at 9 left them two and a half inches apart. The
 * continuation is very nearly the line's own: 31 → 9 produced to 14's level lands a
 * twelfth of an inch behind 14, so the turn at 9 is half a degree.
 */
export function sidebodyBack(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  return buildRun(p, '32', [
    { kind: 'line', to: '18' },
    { kind: 'line', to: '31' },
    { kind: 'line', to: '9' },
    { kind: 'line', to: '14' },
  ]);
}

// -- the forepart -----------------------------------------------------------------

/**
 * The forepart's shoulder, 28 → 30. **Straight**, and the line the notes name twice:
 * *"continue line 30 → 28 to add collar stand"* is this seam produced past the neck point.
 *
 * **30 is the shoulder point, not 29.** Per the tailor: *"the front shoulder seam is
 * 30-28."* 29 is the length mark — *"connect 28 to 11. measure 8-13, take ¼" off = 29"* —
 * and 30 is ⅜in down the scye's chord from it, which is the shoulder-point drop MTOC and
 * First Course both make square off their own guide. Reading 30 as a point on a guide
 * rather than the corner of an edge was `docs/mistakes.md` §3 from the other side: the
 * guide point was taken for the corner's neighbour instead of the corner.
 *
 * The seam measures 5.90in against the back's 6.17 — the ⅜in drop takes a further 0.02
 * off the ¼in the notes ask for — and the rest is got back by stretching the forepart onto
 * the back. The draft table prints both lengths.
 */
export function forepartShoulder(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  return buildRun(p, '28', [{ kind: 'line', to: '30' }]);
}

/**
 * The front scye, 29 → 21 → 39. *"connect 29-21. 30 from 29 ⅜". draw scye (roughly)"* —
 * and *roughly* is the source's own word, not a hedge added here.
 *
 * **30 is where it starts, because 30 is the shoulder point** — *"the front shoulder seam
 * is 30-28"*, per the tailor. The ⅜in from 29 is the shoulder-point drop, the same figure
 * MTOC and First Course take square off their own shoulder guide; this house takes it
 * *along* the scye's chord instead, which is a different construction and is read as
 * written. 29 stays a length mark on the guide 28 → 11 and no edge passes through it.
 *
 * **The shoulder crossing is not pinned here, and that is a finding rather than a
 * choice.** Every other coat in this repo carries the back scye's departure across the
 * shoulder seam so the armhole runs on smoothly; try it on this draft and the run cannot
 * be built. The carried direction arrives at 30 steeper than the chord to 21, and 21 is
 * plumb, so a curve holding both would have to be an S — which an armhole front is not.
 * Drawn instead with 21 plumb and the depth free, the armhole turns a corner crossing the
 * shoulder; the number is in the module's open list and nothing in the notes pays for it.
 *
 * What **is** settled:
 *
 * - at 21 it is **plumb**, 21 being the armhole's frontmost point — the extremum rule;
 * - at 39 it is **level**, because the sidebody's four inches of underarm are the chest
 *   line and the two halves have to meet that seam running the same way.
 *
 * Between them one figure is free: how deep the run is hollowed off the 29 → 21 chord.
 */
export function frontScye(p: LabJacketPoints, t?: SeamTuning): SeamRun<LabJacketPointId> {
  return buildRun(p, '30', [
    {
      kind: 'curve',
      to: '21',
      shape: [
        { kind: 'depth', by: figure('frontScyeHollow', t), toward: p['22'] },
        { kind: 'tangent', end: 'end', dir: PLUMB },
      ],
    },
    {
      // Level at 39, for the same reason the back's half is level at S: the sidebody's
      // stretch of the armhole runs along the chest line, so both halves have to reach it
      // level or a sleeve meets a corner at the underarm. Construction, not a figure. A
      // quarter ellipse: 21 is a fixed inch above the chest line and 39 a twelfth of the
      // scale back along it, so the corner widens with the coat and stays one bow.
      kind: 'placed',
      to: '39',
      segments: [quarterEllipse(p['21'], p['39'])],
    },
  ]);
}

/**
 * One bow from `from` leaving along `leave` to `to` arriving along `arrive`: a cubic whose
 * handles lie on the two directions, each 0.4 of the chord. It draws whenever the chord lies
 * between the two directions, which a single clothoid does not once the chord strays toward
 * one of them, as the sidebody's does from chest 50.
 */
function bowBetween(from: Point, leave: Point, to: Point, arrive: Point): Segment {
  const h = 0.4 * Math.hypot(to.x - from.x, to.y - from.y);
  const l = Math.hypot(leave.x, leave.y), a = Math.hypot(arrive.x, arrive.y);
  return { kind: 'cubic', c1: { x: from.x + (leave.x / l) * h, y: from.y + (leave.y / l) * h }, c2: { x: to.x - (arrive.x / a) * h, y: to.y - (arrive.y / a) * h }, to: { ...to } };
}

/**
 * A quarter ellipse from `from`, leaving plumb, to `to`, arriving level: one bow whatever the
 * corner's width against its depth, and stretched rather than re-solved as the coat grows,
 * the way a graded seam is carried on. The cubic's own quarter-circle constant.
 */
function quarterEllipse(from: Point, to: Point): Segment {
  const k = 0.5523;
  return { kind: 'cubic', c1: { x: from.x, y: from.y + (to.y - from.y) * k }, c2: { x: to.x + (from.x - to.x) * k, y: to.y }, to: { ...to } };
}

/**
 * The forepart's back edge, 39 → 42 → 44 → 45 → FB.
 *
 * *"connect 42 – 39"*, *"connect 42 – 44"*, then the ½in step at the pocket line and
 * *"square down (parallel on Y axis) — forepart sideseam"*. All straights; the source
 * gives no shaper anywhere on it.
 *
 * The stretch 44 → 45 lies **on the pocket line**, which is also the pocket mouth's own
 * line, so the piece's edge and its pocket meet here — the ½in is where the mouth's back
 * tack goes.
 */
export function forepartSideSeam(p: LabJacketPoints, t?: SeamTuning): SeamRun<LabJacketPointId> {
  return buildRun(p, '39', [
    cutShoulder(p, '42', '22', t),
    { kind: 'line', to: '44' },
    { kind: 'line', to: '45' },
    { kind: 'line', to: 'FB' },
  ]);
}

/** The forepart's bottom, FB → RD, along the hem line continued past 27 to where the front round meets it. */
export function forepartHem(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  return buildRun(p, 'FB', [{ kind: 'line', to: 'RD' }]);
}

/**
 * The front edge, RD → RS → 34X: the tailor's front-edge shaper from the hem up to where
 * its straight part leaves the wrap line, then straight up the wrap line to the break.
 *
 * The notes place the wrap (*"24 → 24X : 1¼" wrap"*) and stop, and say nothing about the
 * front below the buttons. The tailor asked for *"a normal front edge"* and to *"try to
 * just place the front edge shaper we have"*: laid on, not fitted — `frontEdgeRuler.ts`.
 */
export function frontEdge(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  const ruler: Path = { start: p['RS'], segments: placeFrontEdge(p['RS']) };
  return buildRun(p, 'RD', [
    { kind: 'placed', to: 'RS', segments: reverse(ruler).segments },
    { kind: 'line', to: '34X' },
  ]);
}

/**
 * The lapel's own edge, 38 → LB → 34X — the roll from the point down to the break.
 *
 * Drawn by `lapel.ts`'s shared rule so that this lapel is comparable with the six others
 * here: fullest at 58% of the way up the chord, standing `lapelEdgeRound` off it. Both
 * figures are the tailor's rather than this source's, which says only *"lapel width:
 * 3¼""*.
 */
export function lapelEdge(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  return buildRun(p, '38', lapelEdgeStretches(p, '38', 'LB', '34X'));
}

/**
 * The gorge and the front neck, 38 → G → 28: the gorge ruled, the neck an **oval**.
 *
 * 36, 37 and 38 are collinear by construction — 37 is stepped down the front edge's line
 * and 38 is set off along 36 → 37 extended — so the gorge proper is one ruled run. What
 * happens above it the notes do not say at all: they place 36, they place 28, and they
 * draw no edge between them.
 *
 * **The neck does not meet 36.** Per the tailor: *"the front neck curve does not connect
 * to point 36. It connects to the intersection of P-34X of the 36-38 line"* — G, which is
 * the same crossing 38 is measured from. 36 stays a construction point: it fixes the gorge
 * line's direction, and the vertical it stands on is the line the neck leaves 28 along.
 *
 * **And its shape is not a figure.** *"We are looking for a similar oval shape every time
 * in this position, because it is meant to be wrapping around a neck."* An oval in this
 * position is a quarter of one, and both of its tangents are already on the draft:
 *
 * - at **G** it runs along the **gorge line**, so the top of the forepart is one unbroken
 *   run from 38 round to 28 with no corner in it;
 * - at **28** it runs **plumb**, up the 22 → 28 vertical the notes already draw — which is
 *   what a quarter-oval does at the end of an axis, and what puts the neck's deepest point
 *   at the neck point rather than somewhere along the shoulder.
 *
 * Two tangents and two points are a curve, so nothing here is guessed and there is no
 * slider. The run passes about 0.9in in front of 36 at 36's own height.
 *
 * **This ought to be shared.** Every coat here has a front neck and each draws its own;
 * the tailor's *"every time"* says they are one shape placed, not a shape fitted per draft,
 * the way `seatRuler.ts` is one shaper for every trouser. Doing that is a job of its own
 * and is on `ROADMAP.md`; this draft states the construction so the shared version has
 * something to be checked against.
 */
export function gorge(p: LabJacketPoints): SeamRun<LabJacketPointId> {
  return buildRun(p, '38', [
    { kind: 'line', to: 'G' },
    {
      kind: 'curve',
      to: '28',
      shape: [
        { kind: 'smooth', end: 'start' },
        // Plumb at 28, arriving from below: the end of the oval's own axis.
        { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } },
      ],
    },
  ]);
}

// -- everything, by name -----------------------------------------------------------

export function labJacketEdges(p: LabJacketPoints, t?: SeamTuning): Record<string, Path> {
  const asPath = (run: SeamRun<LabJacketPointId>, start: Point): Path => ({
    start: { ...start },
    segments: [...run.segments],
  });
  return {
    'back neck': asPath(backNeck(p, t), p['0']),
    'back shoulder': asPath(backShoulder(p), p['8']),
    'back scye': asPath(backScye(p, t), p['13']),
    'back step': asPath(backStep(p), p['S']),
    'back side seam': asPath(backSideSeam(p, t), p['15']),
    'back hem': asPath(backHem(p), p['BB']),
    'centre back seam': asPath(centreBackSeam(p), p['4X']),
    'sidebody step': asPath(sidebodyStep(p), p['14']),
    'sidebody scye': asPath(sidebodyScye(p, t), p['S']),
    'sidebody front': asPath(sidebodyFront(p, t), p['39']),
    'sidebody hem': asPath(sidebodyHem(p), p['40']),
    'sidebody back': asPath(sidebodyBack(p), p['32']),
    'forepart shoulder': asPath(forepartShoulder(p), p['28']),
    'front scye': asPath(frontScye(p, t), p['30']),
    'forepart side seam': asPath(forepartSideSeam(p, t), p['39']),
    'forepart hem': asPath(forepartHem(p), p['FB']),
    'front edge': asPath(frontEdge(p), p['RD']),
    'lapel edge': asPath(lapelEdge(p), p['38']),
    gorge: asPath(gorge(p), p['38']),
  };
}

/** Re-exported so the module can hand the panel one list. */
export { LAB_LOUNGE_LAPEL_FIGURES };
