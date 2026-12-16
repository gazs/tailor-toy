/**
 * The morning coat's shaped edges.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS DRAFT STATES ABOUT SHAPE, AND WHAT IT LEAVES TO THE DRAWING
 * ---------------------------------------------------------------------------
 * Diagram 27 states exactly **three** shaping figures — the ½in hollow in the front scye
 * between 25 and 26, the ¼in opening at the top of the sidebody's rear seam, and the
 * *"slightly rounded"* line 32–35–36 — and then says "shape" seven times. What fills the
 * gap is the plate, and on this page that is a good instrument: it measures true (see
 * `morningCoat.ts`'s header and the source README's nineteen spans), so a bearing taken
 * off it is worth about the width of the ink.
 *
 * Every figure below therefore says where it came from. The ones the plate could not
 * settle are settled by the construction instead:
 *
 * - **the back shoulder's arrival at 15** is the book's own guide line, not a measurement:
 *   *"From a point midway between 7 and 8 strike a guide line to 15; then draw the back
 *   shoulder seam to 8, as indicated"* — a guide struck *to* 15 is a statement about the
 *   direction the seam arrives in there;
 * - **the front scye at 26 and at 19** is the extremum rule. 26 is the front of scye, the
 *   furthest forward the armhole reaches, so the run is plumb through it; 19 is the bottom
 *   of it, so the run is level through it. Neither had to be chosen;
 * - **the skirt's contour at 40** is the book's own pair of guide lines: 38–39 and 39–36
 *   are drawn *"for the shaping of the skirt"*, so the contour leaves 38 along the first
 *   and arrives at 36 along the second, and rounds the corner through 40.
 *
 * ---------------------------------------------------------------------------
 * THE ARMHOLE IS MADE OF THREE PIECES HERE, NOT TWO
 * ---------------------------------------------------------------------------
 * The scye leaves the back at 15, runs down to N, crosses the blade seam into the
 * sidebody at NX, runs down to the step at 17, crosses the sidebody/forepart seam and
 * runs back up through 19 and 26 to 25. So it is a closed curve made of **three** drafted
 * edges and three seams, where the lounge's is two and two, and it is smooth only if all
 * three seams are crossed smoothly. `morningCoatJoins.ts` measures what is left of it at
 * each.
 *
 * The two gaps in it are drafted on purpose and are different sizes. At the blade seam it
 * is ⅝in (N to NX); at the sidebody seam it is ½in (SB to SF, two ¼in steps). Half of each
 * is the two turnings; what is left over is the ease the maker works in.
 */

import { reverseRun } from '../../geom/path';
import type { Path } from '../../geom/types';
import { buildRun, type SeamRun } from '../seams';
import { placeRulerPortion } from '../armholeRuler';
import { lapelEdgeStretches } from './loungeJacketSeams';

import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { awayFrom, evenBow, halfway } from '../bookGeometry';
import { type MorningPoints, type MorningPointId } from './morningCoat';

/**
 * Every figure this draft decided — the shape constants the book does not print.
 *
 * `basis: 'read'` means the committed value came off Diagram 27's own ink and does not
 * get re-checked; `basis: 'guessed'` means it is this repo's first honest value and the
 * tailor's to move. Three of the sixteen are guesses: two *depths* — how much a run bows
 * off its own chord, the back shoulder's hollow and the waist seam's dip — and the front
 * scye's bearing at the step. Depths are the class of figure `docs/mistakes.md` §24
 * records the tailor correcting four of in one message.
 *
 * Every other depth here is read off the plate: the blade seam's 0.72in, the sidebody's
 * rear seam's 0.95in, the lapel's round 0.75in and the gorge's 0.45in with GE where the
 * drawing stops it. A guessed depth errs on one side: a run the drawing scoops comes out
 * nearly straight. **A depth is the cheapest thing on a plate to measure and the easiest
 * to leave at a plausible value; on a plate that measures true there is no excuse for
 * guessing one.**
 */
export const MORNING_COAT_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backShoulderHollow',
    label: 'the back shoulder, hollowed by',
    value: 0.1,
    // 0.07 to 0.13 is the whole of what this seam can be built at, and that is a finding
    // rather than a limit of the tool: the run arrives at 15 along the book's own guide
    // line and leaves 8 toward 7, and between two pinned tangents only so much depth can
    // be spent without the curve having to inflect. Diagram 15's own back shoulder has
    // the same window to the hundredth, which is two drafts agreeing by construction.
    min: 0.07,
    max: 0.13,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'Diagram 15\'s own back shoulder traced at 0.10in and this page draws the same seam at the same size, but this run was not traced. The tailor\'s rule for the lounge — "yes, it\'s got a slight hollow" — is what a tenth of an inch is',
  },
  // The back's and the sidebody's stretches of the armhole are PORTIONS OF THE TAILOR'S
  // SHAPER (`armholeRuler.ts`), laid between their two drafted points — the tailor's
  // rule for every jacket scye. Each figure is where the shaper is cut, in inches along
  // it from its back end; the shaper is turned over for both. `read`: with the plate under
  // the draft the shaper's back portion sits 0.016in off the engraved line and the
  // sidebody's 0.003in, at one scale, 0.82, for both — `npm run armhole:ruler`.
  {
    key: 'backScyeShaperFrom',
    label: 'the back scye: the shaper cut at, 15 end',
    value: 1.7,
    min: 0,
    max: 5.5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Portion 1.70–6.00 of the shaper, turned over, is 0.016in off the engraved back scye at worst. Where the shaper is cut is the only thing free once 15 and N are drafted',
  },
  {
    key: 'backScyeShaperTo',
    label: 'the back scye: the shaper cut at, N end',
    value: 6.0,
    min: 2,
    max: 9.5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The N end of the same portion. Moving it changes the bearing the armhole crosses the blade seam in, which morningCoatJoins reports',
  },
  {
    key: 'sidebodyScyeShaperFrom',
    label: 'the sidebody scye: the shaper cut at, NX end',
    value: 3.85,
    min: 0.5,
    max: 9,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Portion 3.85–0.20 of the shaper, turned over and laid the other way about, is 0.003in off the engraved run from NX down to the step',
  },
  {
    key: 'sidebodyScyeShaperTo',
    label: 'the sidebody scye: the shaper cut at, SB end',
    value: 0.2,
    min: 0,
    max: 3.5,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'The SB end of the same portion — the shaper\'s own back end all but reached, which is its straightest inch',
  },
  {
    key: 'bladeSeamHollow',
    label: 'the blade seam, hollowed above M by',
    value: 0.72,
    min: 0,
    // 1.2 is the ceiling: past it the run leaves N heading backwards.
    max: 1.2,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate: the drawn run leaves N almost HORIZONTALLY and scoops down to M, standing 0.76in off the N-M chord against the drafted points and 0.69in against the drawn ones. A scoop and not a slight bow, and it is what makes the back narrow under the arm and wide at the blade',
  },
  {
    key: 'sidebodyRearHollow',
    label: 'the sidebody\'s rear seam, hollowed above M by',
    value: 0.95,
    min: 0,
    // Past 1.3 the scoop asks for a quarter turn out of NX and the stretch has to inflect.
    max: 1.3,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The same scoop as the blade seam it is sewn to, measured on its own chord: the two drawn runs are ¼in apart at the top and one merged stroke from about 1½in along down to M. 0.98in off the NX-M chord as the ink lies; 0.95 here. It has to carry the blade seam\'s shape or the seam gapes, and the book says so — "continue through M"',
  },
  {
    key: 'frontScyeAt25',
    label: 'the front scye, off plumb at 25',
    value: 31.5,
    // 26 to 33 is the whole of what this run can be built at, and both ends are the
    // construction: below 26 the run cannot reach SH's half inch by coasting and has to
    // bend forward first and back after — the inflection this figure exists to kill —
    // and above 33 it is so far past the half inch that it must come back to reach SH.
    min: 26,
    max: 33,
    step: 0.5,
    unit: 'deg',
    basis: 'read',
    why: 'Traced off the ink between the two drawn dots and fitted at the end: the run leaves 25 at 31.4 degrees off plumb, 15.9 degrees AHEAD of its own 25-26 chord. Carrying the back scye\'s arrival at 15 across the shoulder seam instead — the lounge\'s construction, and the one that keeps an armhole from cornering at a seam — gives 23.4, which is too flat to reach the hollow without an S. The DRAWING breaks about 9 degrees there itself: its back scye leaves 15 at 23.2 degrees the other way. See the open list',
  },
  {
    key: 'frontScyeAt26',
    label: 'the front scye, off plumb at 26',
    value: 20,
    // 18 to 21 is the whole of what this stretch can be built at, and the window is the
    // construction all but settling the figure by itself: flatter than 18 and the corner
    // into 19 asks for a full quarter turn over a 2½in chord, which is more than a
    // clothoid carries; steeper than 21 and the ½in hollow above it has to inflect.
    min: 18,
    max: 21,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'The extremum rule would put the run PLUMB through 26, since 26 is the front of scye — but Diagram 15\'s own front of scye turned out not to be its extremum, and neither is this one: the drawn run is fullest at 0.58 of the chord and has come back by the time it gets there. Traced, it arrives at 10.5 degrees, which the corner into 19 will not carry; 20 is Diagram 15\'s figure for the same corner and is what lets that quarter turn be drawn at all',
  },
  {
    key: 'frontScyeAtTheStep',
    label: 'the front scye, off plumb at the step',
    value: 20,
    // 5 to 24 is the whole of what this stretch can be built at, and the ceiling is the
    // construction rather than the tool: 19 is level by the extremum rule and SF stands
    // 1½in back and 1in up from it, so a run arriving flatter than about 24 degrees off
    // plumb would have to turn past its own chord and come back — an S in an armhole.
    min: 5,
    max: 24,
    step: 1,
    unit: 'deg',
    basis: 'guessed',
    why: 'Diagram 15 measured 40 degrees at the same place, but its own underarm is drafted further from the bottom of the scye and this one cannot be built that flat. 20 degrees is a steep sweep up out of 19, which is what a narrow underarm wants and what leaves the sidebody\'s near-plumb end of the armhole something to meet',
  },
  {
    key: 'gorgeHollow',
    label: 'the gorge, hollowed by',
    value: 0.45,
    min: 0,
    // 0.9 is the ceiling on a chord this short; past it the run has to double back.
    max: 0.9,
    step: 0.02,
    unit: 'in',
    basis: 'read',
    why: 'The book gives the gorge neither a figure nor a direction on this page — the square at H governs the LAPEL\'s edge here, not the gorge — but the drawn run is unambiguous once GE sits where the drawing stops the gorge: it leaves 23 steeply, flattens, and stands 0.45in off its own chord. Diagram 15\'s gorge hollow is 0.38in and the reefer\'s 1.04in',
  },
  {
    key: 'lapelEdgeRound',
    label: 'the lapel edge, round',
    value: 0.75,
    min: 0,
    max: 1.2,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate: 0.79in off the LP-42 chord against the drafted ends and 0.73in against the drawn ones, and the drawn edge is flat-topped from about a third of the way down to half. Nearly twice the tailor\'s 0.43in for the lounge, which is what this figure carried before it was measured — but a body-coat\'s roll is 13½in against the lounge\'s 8½in, and the round is what the maker shrinks away: p. 98, "The finished edge of the lapel should be almost dead straight; this could not be accomplished if the round were not added"',
  },
  {
    key: 'skirtCornerBearing',
    label: '40 from 39, above the horizontal',
    value: 45,
    // Below about 27 degrees 40 falls behind the 39-36 guide and the contour has to
    // double back to reach it.
    min: 27,
    max: 70,
    step: 0.5,
    unit: 'deg',
    basis: 'read',
    why: 'Measured off the plate at 45.1 degrees. The book says only "on a slanting line", and the obvious alternative — the bisector of the two guide lines 39-36 and 38-39 — would be 55 degrees and lands 0.9in from the drawn dot',
  },
  {
    key: 'skirtBackRound',
    label: 'the skirt\'s back edge, rounded by',
    value: 0.12,
    min: 0,
    max: 0.5,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"Connect 32-35-36 by a SLIGHTLY rounded line, as shown" — the book\'s own word, and 35 is already half an inch off the 32-34 guide, so what is left is how much the run bows between the three points it passes through',
  },
  {
    key: 'waistSeamDip',
    label: 'the forepart\'s waist seam, dipping by',
    value: 0.12,
    min: 0,
    max: 0.5,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: 'The book never describes the FOREPART\'s waist edge — it places its two ends and leaves the run between, where the sidebody\'s bottom it does describe ("shape … slightly sprung out from 30"). Traced, the drawn run from 29 out to 37 is close to straight: on its own chord to within 0.03in over the first half and about 0.1in low over the second. This is that fall as a depth off the chord',
  },
  {
    key: 'sidebodyBottomDip',
    label: 'the sidebody\'s bottom, dipping by',
    value: 0.27,
    // 0.18 to 0.28 is the whole of what this edge can be built at once it leaves 32
    // level: a level start and a chord that rises ¾in over 4⅔ leave only so much room
    // below, and 0.28 is nearly the corner itself.
    min: 0.18,
    max: 0.28,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the ink at nine columns between 32 and SG: the drawn edge leaves 32 LEVEL and stands 0.19in, 0.27in and 0.38in below its own chord at 0.4, 0.55 and 0.7 of it, against the guessed 0.12in dip the forepart\'s waist seam takes. This is the edge the book actually shapes — "shape the bottom of sidebody from 32 to a point ½″ above the fashion waist line, slightly \'sprung\' out from 30" — and shaping it is most of what makes the sidebody\'s own outline',
  },
];

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(MORNING_COAT_FIGURES, key, t);

/** A run as a `Path`, which is what the outline builder and the joins want. */
export function asPath(run: SeamRun<MorningPointId>, start: { x: number; y: number }): Path {
  return { start: { x: start.x, y: start.y }, segments: run.segments };
}

// -- the back -----------------------------------------------------------------

/**
 * The back neck, 0 → 8.
 *
 * **It leaves 0 horizontally, and that is not a choice.** The centre back seam is a
 * *mirror* join — the two backs are sewn to each other along it — and a direction carries
 * onto its own reflection only where the crossing edge meets the seam square
 * (`joins.ts`, and `docs/reading-tailoring-drafts.md` §4). The seam runs straight down
 * from 0 to 1, so square to it is horizontal, and any other tangent puts a visible notch
 * in the neckline at the centre back.
 */
export function backNeck(p: MorningPoints): SeamRun<MorningPointId> {
  return buildRun(p, '0', [
    {
      kind: 'curve',
      to: '8',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        { kind: 'depth', by: 0.28, toward: p['10'] },
      ],
    },
  ]);
}

/**
 * The back shoulder, 8 → 15, hollowed a little and **arriving along the book's own guide
 * line**: *"From a point midway between 7 and 8 strike a guide line to 15; then draw the
 * back shoulder seam to 8, as indicated."*
 *
 * That sentence is doing something specific. A guide struck *to* 15 from a point on the
 * neck end says where the seam is meant to **lie at the shoulder point** — along the guide
 * there, rising away from it toward 8. Diagram 15's own instruction is the same sentence
 * with the two ends swapped, and its plate bears the reading out.
 */
export function backShoulder(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  const guide = halfway(p['7'], p['8']);
  return buildRun(p, '8', [
    {
      kind: 'curve',
      to: '15',
      shape: [
        { kind: 'depth', by: figure('backShoulderHollow', t), toward: p['10'] },
        { kind: 'tangent', end: 'end', dir: { x: p['15'].x - guide.x, y: p['15'].y - guide.y } },
      ],
    },
  ]);
}

/**
 * The back's share of the armhole, 15 → N. *"N from 11 is ⅝″; connect to 15."*
 *
 * "Connect" and then a drawn hollow: the engraving does not run a straight line between
 * them. It is one stretch, and the stretch is a portion of the tailor's armhole shaper
 * laid between 15 and N — *"all jacket armscyes should be drawn using portions of the
 * curve of the shaper"* — which the engraved line agrees with to 0.016in.
 */
export function backScye(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  // A portion of the tailor's shaper between the two drafted points: nothing solved,
  // one curvature sign end to end by the shaper's own nature, and the bearing at N an
  // OUTPUT — the shaper's — which the blade seam then has to agree with.
  const { segments } = placeRulerPortion(figure('backScyeShaperFrom', t), figure('backScyeShaperTo', t), p['15'], p['N'], true);
  return buildRun(p, '15', [{ kind: 'placed', to: 'N', segments }]);
}

/** A direction `deg` off plumb, travelling **down** and forward — the armhole's own convention here. */
function offPlumb(deg: number): { x: number; y: number } {
  const r = (deg * Math.PI) / 180;
  return { x: Math.sin(r), y: -Math.cos(r) };
}

/**
 * The **blade seam**, N → M → 5X. *"shape the blade seam from N through M to 5X."*
 *
 * Two stretches, because M is a point the run passes *through* and not a knot a spline
 * gets to move. Above M it hollows in over the shoulder blade; below M it runs down to
 * the waist nearly straight, which is what the drawing does and what the waist
 * suppression at 5X wants.
 */
export function bladeSeam(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  return buildRun(p, 'N', [
    {
      kind: 'curve',
      to: 'M',
      shape: [
        // Zero curvature at N — the armhole ends there and the blade seam starts, so the
        // corner is the piece's and the seam leaves it straight before it takes its bow.
        { kind: 'flat', end: 'start' },
        { kind: 'depth', by: figure('bladeSeamHollow', t), toward: p['1'] },
      ],
    },
    {
      kind: 'curve',
      to: '5X',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * The back below the waist, 5X → BT — the **tail**, and the edge the skirt's own back edge
 * is sewn to.
 *
 * The book never describes it. **The engraving draws it dashed**, plumb down from 5X, with
 * a dashed hem squared back from its foot to 6 — and dashed because the skirt is drawn
 * over it, not because it is a guide. Measured against the drawn centre back at ten
 * heights between the waist and the hem it holds a constant width: 2.08, 2.13, 2.07,
 * 2.09, 2.03, 2.02, 2.00, 2.00, 1.99, 1.97. So **the tail is a 2in strap for its whole
 * length**, carrying 5X's own *"2″ from 5"* down to the bottom line, and there is nothing
 * to shape.
 *
 * Two heavy lines do converge at 6, and read as the tail's edge they would bring it to a
 * point, 2in wide at the waist and nothing at the hem. They are the centre back seam and
 * the SKIRT's back edge, which is drawn across the tail and not sewn along its whole
 * length. The tailor read the dashed line off
 * the plate. `docs/mistakes.md` §3 is a point on a guide taken for a point on an edge;
 * this is its opposite.
 */
export function backBelowWaist(p: MorningPoints): SeamRun<MorningPointId> {
  return buildRun(p, '5X', [{ kind: 'line', to: 'BT' }]);
}

/**
 * The tail's **hem**, BT → 6 — squared back along the bottom line, as the engraving's
 * dashed line squares it.
 *
 * The tail's hem is 2in of edge, and **how deep a turning it should carry is on the
 * open list** — the book says nothing, so it takes Ch X's ¼in like everything else.
 */
export function backHem(p: MorningPoints): SeamRun<MorningPointId> {
  return buildRun(p, 'BT', [{ kind: 'line', to: '6' }]);
}

/**
 * The centre back seam, 6 → 5 → 1 → 0.
 *
 * *"Connect 5 to 1 and square down to the bottom parallel with the line, 3–4"* — so it is
 * three straight stretches with one corner in it, at 5. Below the waist it is plumb;
 * between the waist and the chest it slants in by the ½in that is the back's own
 * suppression; above the chest it runs straight up the construction line.
 */
export function centreBackSeam(p: MorningPoints): SeamRun<MorningPointId> {
  return buildRun(p, '6', [
    { kind: 'line', to: '5' },
    { kind: 'line', to: '1' },
    { kind: 'line', to: '0' },
  ]);
}

// -- the sidebody ---------------------------------------------------------------

/**
 * The sidebody's share of the armhole, NX → SB. *"Shape the scye part of sidebody from 17
 * to a point ⅝″ out from N."*
 *
 * A short, nearly straight run down the front of the underarm to the step, which is
 * what the engraving draws and what the straight end of the tailor's shaper is.
 */
export function sidebodyScye(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  // The shaper again, its straightest inch, turned over and laid the other way about.
  // Its bearing at NX is the shaper's, as the back's at N is: the corner the armhole
  // turns at the blade seam is now the difference between two placed portions, and
  // `morningCoatJoins` reports it.
  const { segments } = placeRulerPortion(figure('sidebodyScyeShaperFrom', t), figure('sidebodyScyeShaperTo', t), p['NX'], p['SB'], true);
  return buildRun(p, 'NX', [{ kind: 'placed', to: 'SB', segments }]);
}

/**
 * The sidebody's rear seam, NX → M → 31 → 32 — *"Shape the rear part of sidebody from the
 * point outside N, making a ¼″ opening there, as indicated; continue through M and 31,
 * down to 32."*
 *
 * The edge it is sewn to is the back's blade seam, and the two **meet at M**: they are
 * ⅝in apart at the top, touch at the blade, and open again to the waist suppression at
 * 31–5X. That is not an accident of drafting — it is the suppression, drawn: a wedge at
 * the scye, nothing at the blade, and the waist's own share below. The engraving shows
 * the two lines crossing at M plainly.
 *
 * So it takes the **blade seam's own scoop**, on the blade seam's own side, and the ¼in
 * the book asks for at the top falls out of the two rather than being drafted into one:
 * NX stands ⅝in in front of N and both runs leave heading nearly horizontally, which
 * opens them by a quarter of an inch square to themselves. `morningCoatModule.ts` prints
 * that as a check against the book's figure. Drawn on the other side, the two edges are an
 * inch apart in the middle of a seam they are sewn by.
 */
export function sidebodyRear(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  return buildRun(p, 'NX', [
    {
      kind: 'curve',
      to: 'M',
      shape: [
        // Zero curvature at NX, as the blade seam has at N: the armhole ends there and
        // the seam starts, so it leaves the corner straight before it takes its scoop.
        // It is also what opens the two by the book's ¼in — both leave nearly level, and
        // NX stands ⅝in in front of N.
        { kind: 'flat', end: 'start' },
        { kind: 'depth', by: figure('sidebodyRearHollow', t), toward: p['1'] },
      ],
    },
    // Through M and on to 31 with no corner at the blade: the two stretches are one run.
    {
      kind: 'curve',
      to: '31',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'flat', end: 'end' },
      ],
    },
    { kind: 'line', to: '32' },
  ]);
}

/**
 * The sidebody's front seam, 17 → 30 → SG. Its pair is the forepart's back seam, and
 * between them they take the share of the waist surplus 30 and 29 are placed by.
 *
 * Straight from 17 to 30 and on to the bottom corner: the engraving draws the two edges
 * coincident for the first couple of inches below 17 and then opening, which is what a
 * straight line to 30 gives once the forepart's own edge is plumb.
 */
export function sidebodyFront(p: MorningPoints): SeamRun<MorningPointId> {
  return buildRun(p, '17', [
    { kind: 'line', to: '30' },
    { kind: 'line', to: 'SG' },
  ]);
}

/**
 * The sidebody's bottom, 32 → SG — its share of the waist seam. *"Shape the bottom of
 * sidebody from 32 to a point ½″ above the fashion waist line, slightly 'sprung' out from
 * 30."*
 */
export function sidebodyBottom(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  return buildRun(p, '32', [
    {
      kind: 'curve',
      to: 'SG',
      shape: [
        // LEVEL out of 32, which is what the ink does: it holds the height it leaves at
        // for the first inch and a half and spends its whole rise in the last two, so the
        // bottom of the sidebody hangs rather than running straight to the corner.
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        { kind: 'depth', by: figure('sidebodyBottomDip', t), toward: p['4'] },
      ],
    },
  ]);
}

// -- the forepart ----------------------------------------------------------------

/**
 * The forepart's shoulder, 23 → 25, **rounded by what the back is hollowed**.
 *
 * The tailor, on Diagram 15 and then on the chapter: *"the front shoulder should have a
 * similar curve to the back curve. this also applies to most drafts in mtoc."* The two
 * edges are sewn to each other, and a hollowed back against a ruled straight front does
 * not lie together — the front bows out by what the back bows in, and the pair nests.
 *
 * The engraving draws it, which makes a straight front shoulder a misreading rather than
 * a simplification: sampled across the drawn 23→25 line the ink stands about **0.10in**
 * off its own chord over the middle two thirds, on the neck side, and the same method
 * reads **0.18in** on this page's back shoulder. So the round takes `backShoulderHollow`
 * rather than a figure of its own — one shape, spent on both sides of the one seam.
 */
export function forepartShoulder(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  return buildRun(p, '23', [
    {
      kind: 'curve',
      to: '25',
      // Away from 19, the bottom of the scye: the round stands on the neck side.
      shape: evenBow(p['23'], p['25'], figure('backShoulderHollow', t), awayFrom(p['23'], p['25'], p['19'])),
    },
  ]);
}

/**
 * The front scye, 25 → 26 → 19 → SF. *"Shape the scye from 25 to 26, hollowing about ½″,
 * and continue through 19 to 17."*
 *
 * Three stretches, and only the first has a figure of its own — the book's ½in hollow off
 * the 25→26 chord, which is one of the three shaping figures it prints. The other two
 * are pinned by the extremum rule rather than chosen: **19 is the bottom of the scye**, so
 * the run is level through it. A curve at its own extremum runs parallel to the axis it is
 * the extremum of, and that fixes the tangent there without a slider.
 *
 * **25 → 26 is ONE bow and takes the ½in as a depth off its chord.** Drafted as two
 * stretches meeting at SH with the curvature run out — which is how Diagram 15's own front
 * scye is built — this run leaves 25 bending the wrong way and reverses a third of the way
 * down: an S in an armhole, and the tailor read it off the drawn piece before any comb
 * did. The cause is that the two ends over-determine it: leaving 25 along the chord and
 * arriving at SH flat leaves nowhere for the hollow to come from but a wiggle. Taken as a
 * depth the run is one bow from the shoulder point to the front of scye, which is what the
 * engraving draws and what *"hollowing about ½″"* says.
 */
export function frontScye(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  const at26 = (figure('frontScyeAt26', t) * Math.PI) / 180;
  const atStep = (figure('frontScyeAtTheStep', t) * Math.PI) / 180;
  return buildRun(p, '25', [
    // "hollowing about 1/2in" is a POINT on the run, not a shape between two: SH is where
    // the half inch is measured, halfway along the 25->26 chord. Diagram 15 states the
    // same figure the same way and gives its own point a number (29).
    {
      kind: 'curve',
      to: 'SH',
      shape: [
        // The direction the run LEAVES the shoulder point, traced off the plate — NOT the
        // 25->26 chord, which puts an S in the armhole. A run that leaves along its own chord and is then asked to reach
        // SH — half an inch off that chord — with its curvature run out has nowhere to
        // find the hollow but a wiggle, and the tailor reads the reversal off the drawn
        // piece. Leaving 25 well ahead of the chord, as the drawing does, the run is
        // already past the half inch and bends back the whole way: one sign of curvature.
        { kind: 'tangent', end: 'start', dir: offPlumb(figure('frontScyeAt25', t)) },
        // Curvature run out at the hollow, which leaves the stretch below it free to
        // gather the turn the corner into 19 needs. The lounge's own reasoning at its 29.
        { kind: 'flat', end: 'end' },
      ],
    },
    {
      kind: 'curve',
      to: '26',
      shape: [
        { kind: 'smooth', end: 'start' },
        // Travelling DOWN and leaning back: by 26 the run has already turned away from
        // its own fullest point, which the trace puts at 0.58 of the chord.
        { kind: 'tangent', end: 'end', dir: { x: -Math.sin(at26), y: -Math.cos(at26) } },
      ],
    },
    {
      kind: 'curve',
      to: '19',
      shape: [
        { kind: 'smooth', end: 'start' },
        // Level: 19 is the bottom of the armhole.
        { kind: 'tangent', end: 'end', dir: { x: -1, y: 0 } },
      ],
    },
    {
      kind: 'curve',
      to: 'SF',
      shape: [
        { kind: 'smooth', end: 'start' },
        // Travelling UP out of the bottom of the armhole and still leaning back — the
        // underarm sweeps rather than turning a corner into the step.
        { kind: 'tangent', end: 'end', dir: { x: -Math.sin(atStep), y: Math.cos(atStep) } },
      ],
    },
  ]);
}

/**
 * The forepart's back seam, 17 → 29 → FG. Plumb from 17 through 18 to 29, because *"29 is
 * squared down from 18"* and 17 is directly above 18, then on to the bottom corner.
 */
export function forepartBack(p: MorningPoints): SeamRun<MorningPointId> {
  return buildRun(p, '17', [
    { kind: 'line', to: '29' },
    { kind: 'line', to: 'FG' },
  ]);
}

/** The forepart's share of the waist seam, FG → 37, falling away toward the front as the plate draws it. */
export function forepartBottom(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  return buildRun(p, 'FG', [
    {
      kind: 'curve',
      to: '37',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'depth', by: figure('waistSeamDip', t), toward: p['4'] },
      ],
    },
  ]);
}

/**
 * The cut-away, 37 → 42 — the front edge between the waist seam and the one button.
 *
 * **A straight line, and that is a measurement rather than a simplification.** The ink was
 * traced at nine heights between the two drawn dots and stands off their chord by at most
 * 0.024in — a line width on a plate whose scatter is ±0.2in. So there is no figure here
 * and no slider: a round of a quarter inch, which this stretch carried while it was a
 * guess, is ten times what the engraver drew.
 *
 * The morning coat's *real* cut-away is the skirt's front contour, which the book draws to
 * three points and gives no figure for at all.
 */
export function cutaway(p: MorningPoints): SeamRun<MorningPointId> {
  return buildRun(p, '37', [{ kind: 'line', to: '42' }]);
}

/**
 * The lapel's outer edge, LP → LB → 42 — the front edge above the break, folded back when
 * the coat is worn.
 *
 * The same construction as every other lapel here: straight off the point at LP,
 * fullest at `lapelBellyAt` of the way down the roll, arriving at the break along the
 * chord. `lapel.ts` holds the rule and the round is this draft's own figure.
 */
export function lapelEdge(p: MorningPoints): SeamRun<MorningPointId> {
  return buildRun(p, 'LP', lapelEdgeStretches(p, 'LP', 'LB', '42'));
}

/**
 * The lapel's top edge, LP → D → LC — the peak's own lower edge.
 *
 * **D is the book's**, and it is the one part of this lapel the page constructs rather
 * than leaves to taste: *"Place one arm of the square at 23 and move the angle back ¾″ to
 * H; make D from H about 5″."* So the edge runs out from the gorge's end through D and up
 * to the peak, and it is drawn as two straight stretches because that is what the
 * engraving draws — a peaked lapel's lower edge has a corner in it at the point the
 * width is taken at.
 */
export function lapelTop(p: MorningPoints): SeamRun<MorningPointId> {
  return buildRun(p, 'LP', [
    { kind: 'line', to: 'D' },
    { kind: 'line', to: 'LC' },
  ]);
}

/**
 * The **chest dart**, LC → CD → GE — the narrow V the engraving cuts into the gorge, and
 * the reason a peaked lapel's gorge stops short of its own top edge.
 *
 * It is part of the forepart's outline rather than a mark on it: the dart's mouth is half
 * an inch of the gorge line, so the ring walks down one leg and back up the other, as it
 * does round any dart cut into an edge. The dart at R is different — a fish in the middle
 * of the piece — and stays a mark; `morningCoatPieces.ts` says why.
 *
 * Diagram 15 draws this dart as a single line and leaves it shut — *"a small dart is taken
 * out, as shown; it is not opened—seamed only"* — and Diagram 27 draws it open.
 */
export function chestDartEdge(p: MorningPoints): SeamRun<MorningPointId> {
  return buildRun(p, 'LC', [
    { kind: 'line', to: 'CD' },
    { kind: 'line', to: 'GE' },
  ]);
}

/**
 * The gorge, GE → 23 — the edge the collar is sewn to.
 *
 * Hollowed, as every gorge in this chapter is, and with no figure from the page: unlike
 * Diagram 15, this draft's square at H governs the **lapel's** edge and not the gorge, so
 * there is nothing here to arrive along. The hollow is a slider starting at the lounge's.
 */
export function gorge(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  return buildRun(p, 'GE', [
    {
      kind: 'curve',
      to: '23',
      shape: [
        { kind: 'depth', by: figure('gorgeHollow', t), toward: p['1'] },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

// -- the skirt ---------------------------------------------------------------------

/**
 * The skirt's waist edge, 32 → 38 — the edge sewn to the sidebody's bottom and the
 * forepart's.
 *
 * **It is the body's own bottom edge, drawn through the same corner.** SG is the stitch
 * the sidebody, the forepart and the skirt all meet at, so the skirt's waist edge passes
 * through it rather than running straight from 32 to 38 — which it cannot, since a chord
 * across a seam that has a corner in it is longer than the seam.
 *
 * p. 136 states what it then has to measure, and this draft prints it: *"The contour of
 * the waist seam of the skirt should be slightly longer than that of the forepart and
 * side-body combined—after the side-body seam and the darts have been sewn."* Drawn this
 * way the extra is the dart at R and the half inch at 38, which is what the same page
 * says the ease is for: *"Some of this extra length will be taken away by the small dart
 * below 29–30; if the dart is not used, a little more of the skirt can be eased in here."*
 */
export function skirtWaist(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  return buildRun(p, '32', [
    // The sidebody's own bottom, edge for edge — SG is the stitch the sidebody, the
    // forepart and the skirt all meet at, so the skirt is drawn through it.
    {
      kind: 'curve',
      to: 'SG',
      shape: [
        { kind: 'depth', by: figure('waistSeamDip', t), toward: p['4'] },
        { kind: 'flat', end: 'end' },
      ],
    },
    // ...and the forepart's, ending half an inch lower at 38.
    {
      kind: 'curve',
      to: '38',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'depth', by: figure('waistSeamDip', t), toward: p['4'] },
      ],
    },
  ]);
}

/**
 * The skirt's front contour, 38 → 40 → 36 — the long sweep that is what a cut-away
 * morning coat *is*. p. 132: *"In some respects it is a Frock Coat with the tails cut
 * away. The latter had a 'square' skirt section, whilst the former has the skirt sloping
 * away from the waist seam."*
 *
 * The book draws two guide lines for it and names them as such — *"connect 38–39 and
 * 39–36. These lines form a guide for the shaping of the skirt"* — so the contour leaves
 * 38 along 38→39, passes through 40, and arrives at 36 along 39→36, which is level. No
 * figure is needed and none is offered: three points and two tangents settle it.
 */
export function skirtFront(p: MorningPoints): SeamRun<MorningPointId> {
  return buildRun(p, '38', [
    {
      kind: 'curve',
      to: '40',
      shape: [
        // Leaving 38 along the book's own guide, 38-39.
        { kind: 'tangent', end: 'start', dir: { x: p['39'].x - p['38'].x, y: p['39'].y - p['38'].y } },
        // Curvature run out at 40, so the corner's round is gathered either side of it.
        { kind: 'flat', end: 'end' },
      ],
    },
    {
      kind: 'curve',
      to: '36',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: -1, y: 0 } },
      ],
    },
  ]);
}

/**
 * The skirt's back edge, 36 → 35 → 32. *"Connect 32–35–36 by a slightly rounded line, as
 * shown."*
 *
 * One of the three shaping figures the book prints, and it prints it as an adverb. 35 is
 * a point the run passes through — it is half an inch off the 32–34 guide the whole run
 * was struck along — so what "slightly rounded" adds is only how the run bows between the
 * three, and that is `skirtBackRound`.
 */
export function skirtBack(p: MorningPoints, t?: SeamTuning): SeamRun<MorningPointId> {
  const round = figure('skirtBackRound', t);
  return buildRun(p, '36', [
    {
      kind: 'curve',
      to: '35',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'depth', by: round, toward: p['39'] },
      ],
    },
    {
      kind: 'curve',
      to: '32',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/** Reversed runs, for the outlines that walk an edge the other way. */
export { reverseRun };
