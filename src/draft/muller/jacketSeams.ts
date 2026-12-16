/**
 * The Müller suit jacket's shaped edges.
 *
 * ---------------------------------------------------------------------------
 * THIS BOOK SAYS "AS SHOWN IN THE ILLUSTRATION" AND MEANS IT
 * ---------------------------------------------------------------------------
 * The German system states its *points* to the millimetre and almost never its
 * shapes: *"Draw the back neckline as shown in the illustration"*, *"Draw the
 * shaped sideseam as shown"*, *"Draw the back armhole in a shallow curve"*,
 * *"Draw the armhole on the front and side panel pattern"*. So every run below
 * is argued from something other than a printed figure, and each says which of
 * the four it is:
 *
 * - **a construction** — the run leaves or arrives along a line the book itself
 *   drew (the front armhole sets off along step 9's own guideline to the
 *   ¼-scye-depth point; the back's side seam leaves its underarm along the
 *   guideline it was ruled with);
 * - **an extremum** — a curve at its own deepest point runs parallel to the axis
 *   it is deepest along, which pins a tangent nothing states (both side seams at
 *   the waist, the centre back at the ½-scye-depth point). Worth knowing where
 *   this goes wrong: the side panel's armhole was read this way twice, because its
 *   front corner sits on the chest line, and it is *not* at its lowest there;
 * - **a mirror** — the front neckline crosses the centre front, so it can only
 *   meet it square;
 * - **a declared figure** — nine, all of them in `jacketModule.ts` so the tailor
 *   can move them against the plate. Six are the tailor's own: the two necklines'
 *   depths and the front's waist suppression, given against the drawn draft; the
 *   side panel's back edge; and the two that place the bottom of the side panel's
 *   armhole, which the tailor **traced** point by point. Of the other three, two are
 *   bearings measured off fig. 12 — the back armhole's at the shoulder point and the
 *   side panel's at the underarm — and the third is the front armhole's at the chest
 *   line, measured off fig. 4 of p. 102.
 *
 * ---------------------------------------------------------------------------
 * ONE RUN IS TRACED RATHER THAN ARGUED
 * ---------------------------------------------------------------------------
 * The side panel's armhole is pinned by
 * `docs/sources/muller/jacket/clicked-the-seam.json` — the tailor's own clicks,
 * written by the Shaper page's draw-a-line mode (`npm run dev`, `/shaper.html`) in the
 * draft's own centimetres. The drafted run
 * passes within 0.7 mm of every one of them, and `test/draft/mullerJacket.test.ts`
 * asserts it. Fig. 12's ink, traced in the figure's native raster, agrees with the
 * clicks to under a millimetre, so the two are one piece of evidence and not two
 * competing ones.
 *
 * ---------------------------------------------------------------------------
 * THE ARMHOLE CROSSES TWO SEAMS AND THE BOOK EXPECTS A CORNER AT BOTH
 * ---------------------------------------------------------------------------
 * Page 90 is *"Check the Seam Transitions"*, and its first figure is this very
 * armhole: *"Place the front, side and back patterns together at the upper part
 * of the sideseam. In the example, the armhole on the front side seam will be
 * lowered and slightly blended at the side panel. Blend the back side seam."*
 *
 * So unlike the waistcoat — where the front armhole's two ends are *derived*
 * from the back's through the joins so that the crossing comes out at zero —
 * here each of the three armholes is drawn from its own evidence and the corners
 * are **reported**, by `jacketJoins.ts#mullerJacketBreaks`. Driving them to zero
 * would be drafting something the book does not draw.
 */

import { sub } from '../../geom/vec';
import { endTangent, lineRun } from '../../geom/path';
import type { Path, Point, Segment } from '../../geom/types';
import { buildRun, type SeamRun } from '../seams';
import { shapeBetween } from '../../geom/shaper';
import { at } from '../bookGeometry';
import { tuned, type SeamTuning } from '../figures';
import {
  BACK_NECK_DEPTH,
  BACK_SCYE_HOLLOW,
  FRONT_NECK_DEPTH,
  FRONT_SCYE_BEARING,
  FRONT_WAIST_SUPPRESSION,
  SIDE_PANEL_BACK_BEARING,
  SIDE_PANEL_SCYE_BEARING,
  SIDE_PANEL_SCYE_DIP,
  SIDE_PANEL_SCYE_DIP_BACK,
  type MullerJacketPointId,
  type MullerJacketPoints,
} from './basicJacket';

type Id = MullerJacketPointId;

/** Straight down the page — where a curve travels at its widest or hollowest. */
const PLUMB = { x: 0, y: -1 };
/** Straight across — where an armhole travels at its lowest point. */
const LEVEL = { x: 1, y: 0 };

/**
 * A scoop from `a` to `b` that passes `deep` off **the halfway point of its
 * chord**, on the side `toward` lies, leaving `a` along `startDir` and arriving at
 * `b` along `endDir` — or `flat` there, if none is given.
 *
 * Three curves here are settled this way — the two necklines and the side panel's
 * armhole — because *"deeper at the halfway point"* is how the tailor reads them,
 * and a waypoint is the literal form of that. `shapeBetween`'s own `depth`
 * constraint says the same thing about the curve's **fullest** point rather than
 * its halfway one, and it pairs with a single end condition; these three each have
 * two end conditions worth keeping, so the depth goes in as a point on the run
 * instead of as a constraint on it.
 *
 * The waypoint is `flat` — zero curvature at the bottom of the scoop, which is
 * what the deepest part of a scoop looks like — and the second stretch carries the
 * first's tangent on, so there is no corner at the join.
 *
 * Returned as a `Path` rather than a `SeamRun`: `seams.ts` requires every
 * stretch's end to be a named point in the draft's table, and the waypoint is not
 * one — it is a figure, not a place the book marks.
 */
function scoopThrough(a: Point, b: Point, deep: number, toward: Point, startDir: Point, endDir?: Point): Path {
  const span = sub(b, a);
  const len = Math.hypot(span.x, span.y);
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  let normal = { x: -span.y / len, y: span.x / len };
  if ((toward.x - mid.x) * normal.x + (toward.y - mid.y) * normal.y < 0) {
    normal = { x: -normal.x, y: -normal.y };
  }
  const waypoint = { x: mid.x + normal.x * deep, y: mid.y + normal.y * deep };

  const first = shapeBetween(a, waypoint, [
    { kind: 'tangent', end: 'start', dir: startDir },
    { kind: 'flat', end: 'end' },
  ]);
  // The waypoint is flat on the way in, so the second stretch has to be flat on
  // the way out or the curvature steps at the join and the run reads as a kink —
  // which the tailor sees on the side panel's armhole.
  // `curvature` is `shapeBetween`'s G2 handover and needs two tangents beside it,
  // so a scoop with a stated bearing at its far end gets the smooth join and one
  // ending `flat` cannot.
  const second = shapeBetween(
    waypoint,
    b,
    endDir === undefined
      ? [{ kind: 'tangent', end: 'start', dir: endTangent(a, first.segments) }, { kind: 'flat', end: 'end' }]
      : [
          { kind: 'tangent', end: 'start', dir: endTangent(a, first.segments) },
          { kind: 'tangent', end: 'end', dir: endDir },
          { kind: 'curvature', end: 'start', kappa: 0 },
        ],
  );
  return { start: { ...a }, segments: [...first.segments, ...second.segments] };
}

// ---------------------------------------------------------------------------
// THE BACK
// ---------------------------------------------------------------------------

/**
 * The back neckline, N → the extended neck point.
 *
 * **It leaves N horizontally, and that is a constraint rather than a choice**:
 * the centre back is a mirror join — the two backs are sewn to each other along
 * it — and a direction carries onto its own reflection only where it meets the
 * seam square. The seam runs plumb out of N, so square to it is level. Every
 * figure in the chapter prints a right-angle mark at N.
 *
 * How far it scoops is `BACK_NECK_DEPTH`, the tailor's own figure and a slider.
 * The book says only *"Draw the back neckline as shown in the illustration. Make
 * sure that the neckline curve is not too shallow."* — a direction and no number,
 * which is what a declared figure is for.
 *
 * It does not arrive on `NECK_ARRIVAL_DEG` — that bearing places `backNeckPoint`
 * and shapes nothing. So this neckline meets the shoulder seam at an angle, which
 * is p. 90's second check: *"Blend the back neckline for a better seam transition."*
 */
export function backNeck(p: MullerJacketPoints, t?: SeamTuning): Path {
  return scoopThrough(p.N, p.backNeckPoint, tuned(BACK_NECK_DEPTH, t), p.chestCB, LEVEL);
}

/**
 * The back shoulder seam, neck point → shoulder point — **a straight line**.
 *
 * *"draw the shoulder seam to the raised neck point"*, and the shoulder point is
 * on the guideline that runs to that same neck point, so nothing bends it.
 */
export function backShoulderSeam(p: MullerJacketPoints): SeamRun<Id> {
  return buildRun(p, 'backNeckPoint', [{ kind: 'line', to: 'backShoulder' }]);
}

/**
 * The back armhole, shoulder point → underarm — *"a shallow curve for good
 * freedom of movement"*, and fig. 5's own label beside it, *"armhole not too
 * round"*.
 *
 * Two constraints and neither is a printed figure:
 *
 * - **the bearing where it leaves the shoulder point, `BACK_SCYE_HOLLOW` times the
 *   lean of its own chord**, which is the one thing "shallow" can be made to mean
 *   as a number and keeps the bow's shape at every size. Measured off fig. 12
 *   (9.2° against a chord of 3.18° at 100 cm) and declared, so it can be swept.
 * - **plumb at the underarm.** The seam it hands over to leaves the same point
 *   at 6.9° off plumb and fig. 12 draws the two as one continuous run through
 *   the ¼-scye-depth line — 22.75 at 17 cm and 22.74 at 18.45, which is plumb to
 *   a fifth of a degree.
 *
 * The hollow those two produce is the figure to check it by: about 0.45 cm
 * inside its own chord at the fullest, against a drawn 0.47 at 7 cm and 0.44 at
 * 13.
 */
export function backScye(p: MullerJacketPoints, t?: SeamTuning): SeamRun<Id> {
  // A multiple of the chord's own lean off plumb, so the bow keeps its shape at every size.
  const chord = Math.atan2(p.backShoulder.x - p.backUnderarm.x, p.backShoulder.y - p.backUnderarm.y);
  const rad = tuned(BACK_SCYE_HOLLOW, t) * chord;
  return buildRun(p, 'backShoulder', [
    {
      kind: 'curve',
      to: 'backUnderarm',
      shape: [
        // Travelling down and toward the centre back, which is where the hollow is.
        { kind: 'tangent', end: 'start', dir: at(-Math.sin(rad), -Math.cos(rad)) },
        { kind: 'tangent', end: 'end', dir: PLUMB },
      ],
    },
  ]);
}

/**
 * The back's side seam, underarm → waist → hip → hem corner.
 *
 * **It leaves the underarm along its own guideline and arrives at the waist
 * plumb.** Both are the book's:
 *
 * - the guideline is *"draw another guideline to the 0.3-cm point at the extended
 *   back width"* — the 0.5-point at the waist to the 0.3-point at the chest — and
 *   the underarm sits *on* it, *"extend the sideseam over the 0.3-cm point to the
 *   ¼-scye-depth line"*. So the seam sets off in the direction it was ruled in,
 *   and fig. 12 holds it there to a millimetre down to 38 cm;
 * - plumb at the waist is the extremum rule: the waist is where the seam is most
 *   suppressed.
 *
 * Below the waist it is straight to the hip point — *"draw guidelines to the hip
 * depth"* — and straight again from there to the hem, on the other bearing that
 * *"from the hem square up"* gives it. There is a real corner at the hip, and
 * fig. 12 draws one.
 */
export function backSideSeam(p: MullerJacketPoints): SeamRun<Id> {
  return buildRun(p, 'backUnderarm', [
    {
      kind: 'curve',
      to: 'backSideWaist',
      shape: [
        { kind: 'tangent', end: 'start', dir: sub(p.backSideUpperWaist, p.backChestOut) },
        { kind: 'tangent', end: 'end', dir: PLUMB },
      ],
      // An S, and it has to be: the run leaves along the upper guideline and has to
      // arrive plumb on the lower one, which is 0.5 cm outside it. Required by the
      // construction rather than tolerated in spite of it.
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'backHipSide' },
    { kind: 'line', to: 'backHemSide' },
  ]);
}

/**
 * The back hem, hem corner → centre back.
 *
 * *"Draw the back hemline perpendicular to the tapered centre back."* A straight
 * line, and both its ends were placed on that perpendicular, so it is the
 * book's own line and not a shape.
 */
export function backHem(p: MullerJacketPoints): SeamRun<Id> {
  return buildRun(p, 'backHemSide', [{ kind: 'line', to: 'cbHem' }]);
}

/**
 * The centre back seam, walked up from the hem: cbHem → cbWaist → halfSd → N.
 *
 * Three phases and the book draws all three:
 *
 * - **straight below the waist**, over the 4-cm hip point to the hem — *"Draw the
 *   centre back over this line to the hem"*;
 * - **an S from the ½-scye-depth point to the waist** — *"Draw the centre back
 *   slightly hollow and then in a curve over the ½-scye depth point to the
 *   baseline."* It leaves the waist along the straight it arrived on (no corner
 *   at the taper point, which is what *"over this line"* buys) and reaches the
 *   ½-scye-depth point plumb, because above that point the seam is the baseline.
 *   Vertical at one end and 2.2° off it at the other while moving 3.2 cm sideways
 *   is an inflection by definition. Fig. 12 draws the hollow: 2.40 at 36 cm
 *   against a chord of 2.34, 1.66 at 30 against 1.75, 0.55 at 20 against 0.76;
 * - **plumb above it**, up the baseline to N.
 */
export function centreBackSeam(p: MullerJacketPoints): SeamRun<Id> {
  return buildRun(p, 'cbHem', [
    { kind: 'line', to: 'cbWaist' },
    {
      kind: 'curve',
      to: 'halfSd',
      shape: [
        { kind: 'tangent', end: 'start', dir: sub(p.cbWaist, p.cbHipGuide) },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } },
      ],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'N' },
  ]);
}

// ---------------------------------------------------------------------------
// THE SIDE PANEL
// ---------------------------------------------------------------------------

/**
 * The side panel's armhole, front corner → underarm.
 *
 * **It is not at its lowest where it meets the chest line.** The piece's front
 * corner sits on that line, so this draft twice took the armhole to bottom out
 * there and leave it level. It does not: the tailor's traced run and fig. 12's own
 * ink, read in the figure's native raster, both put the lowest point
 * `SIDE_PANEL_SCYE_DIP` **below** the chest line and `SIDE_PANEL_SCYE_DIP_BACK`
 * behind the corner, and both then rise gently to it.
 *
 * So the run is two stretches meeting at that low point, level from both sides:
 *
 * - the corner to the low point, leaving the corner `flat` — the traced run is
 *   nearly straight over that stretch;
 * - the low point to the underarm, arriving on `SIDE_PANEL_SCYE_BEARING`.
 *
 * Nothing smooths the curvature across the low point, and that is not an
 * oversight: handing the second stretch the first's end curvature (`shapeBetween`'s
 * G2 constraint) takes the fit against the traced run from 0.04 cm to 0.20. The
 * drawn armhole turns harder below the low point than above it.
 *
 * This is the run p. 90's first check is about — *"the armhole on the front side
 * seam will be lowered and slightly blended at the side panel"* — so the corner
 * it leaves at either end is the book's own and is reported rather than removed.
 */
export function sidePanelScye(p: MullerJacketPoints, t?: SeamTuning): Path {
  const A = p.sidePanelFrontChest;
  const low = { x: A.x - tuned(SIDE_PANEL_SCYE_DIP_BACK, t), y: A.y - tuned(SIDE_PANEL_SCYE_DIP, t) };
  const rad = (tuned(SIDE_PANEL_SCYE_BEARING, t) * Math.PI) / 180;
  const first = shapeBetween(A, low, [
    { kind: 'flat', end: 'start' },
    // Level at the bottom of the scye, which is what a lowest point means.
    { kind: 'tangent', end: 'end', dir: { x: -1, y: 0 } },
  ]);
  const second = shapeBetween(low, p.sidePanelUnderarm, [
    { kind: 'tangent', end: 'start', dir: { x: -1, y: 0 } },
    // Travelling up and toward the back, tipped off plumb the way the drawing is.
    { kind: 'tangent', end: 'end', dir: { x: -Math.sin(rad), y: Math.cos(rad) } },
  ]);
  return { start: { ...A }, segments: [...first.segments, ...second.segments] };
}

/**
 * The side panel's back edge, underarm → waist → hem.
 *
 * Plumb at the waist for the same extremum reason as the back's side seam, and
 * below it straight to the hem. Above the waist it **bows outwards** — it leaves
 * the underarm on `SIDE_PANEL_BACK_BEARING`, which stands the run outside its own
 * chord through the chest before it takes the waist in.
 *
 * That is the one place this edge parts company with the back's side seam it is
 * sewn to, and the book's own two sentences are why. The back's seam is *"extended
 * over the 0.3-cm point to the ¼-scye-depth line"*, so it is on its guideline by
 * instruction and leaves along it. This one *"ends between the two guidelines"*, so
 * its corner is on neither and nothing states the direction out of it. Leaving
 * along the ruled guideline anyway — which is what this draft did — put the run
 * inside its chord from end to end and cut into the panel where the blade wants
 * width.
 */
export function sidePanelBackSeam(p: MullerJacketPoints, t?: SeamTuning): SeamRun<Id> {
  const rad = (tuned(SIDE_PANEL_BACK_BEARING, t) * Math.PI) / 180;
  return buildRun(p, 'sidePanelUnderarm', [
    {
      kind: 'curve',
      to: 'sidePanelBackWaist',
      // Travelling down, tipped off plumb toward the front by the bearing.
      shape: [
        { kind: 'tangent', end: 'start', dir: at(Math.sin(rad), -Math.cos(rad)) },
        { kind: 'tangent', end: 'end', dir: PLUMB },
      ],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'sidePanelBackHem' },
  ]);
}

/**
 * The side panel's hem — the middle stretch of the **one** hemline step 10 draws.
 * At that step the front and the side panel are still a single piece, so
 * *"Connect both points with a line for the front hemline"* joins `cfHemline` to
 * `sidePanelBackHem`, and the side panel keeps that run unaltered: it carries no
 * pocket, so nothing is given back to it (`basicJacket.ts#FRONT_HEM_DROP`).
 */
export function sidePanelHem(p: MullerJacketPoints): SeamRun<Id> {
  return buildRun(p, 'sidePanelBackHem', [{ kind: 'line', to: 'sidePanelFrontHem' }]);
}

/**
 * The side panel's front edge, hem → hip → pocket entry → chest.
 *
 * Three straight stretches, all of them the book's own guidelines: square to the
 * hemline up to the hip, then 2 cm parallel to the front's side seam as far as
 * the pocket entry, and then the 1 cm slant up to the chest line. Fig. 12 draws
 * the slant plainly — the two edges stand 3.1 cm apart at the chest and 2.04 at
 * the hip.
 */
export function sidePanelFrontSeam(p: MullerJacketPoints): SeamRun<Id> {
  return buildRun(p, 'sidePanelFrontHem', [
    { kind: 'line', to: 'sidePanelFrontHip' },
    { kind: 'line', to: 'sidePanelFrontPocket' },
    { kind: 'line', to: 'sidePanelFrontChest' },
  ]);
}

// ---------------------------------------------------------------------------
// THE FRONT
// ---------------------------------------------------------------------------

/**
 * The front neckline, centre front → neck point.
 *
 * - **square to the centre front where it leaves it.** The centre front is a
 *   mirror line — the two fronts meet there — so the neckline can only cross it
 *   at a right angle without a corner, and figs. 8 and 12 print the right-angle
 *   mark.
 * - **`FRONT_NECK_DEPTH` below its own chord**, the tailor's figure and a slider.
 *   A `flat` at the shoulder end — running straight into the shoulder seam — is not
 *   the book's, and would spend the freedom the depth needs.
 */
export function frontNeck(p: MullerJacketPoints, t?: SeamTuning): Path {
  return scoopThrough(
    p.cfNeck,
    p.frontNeck,
    tuned(FRONT_NECK_DEPTH, t),
    p.chestCF,
    perpendicular(sub(p.chestCF, p.cfNeck)),
  );
}

/**
 * The front shoulder seam, neck point → shoulder point — **a straight line**.
 *
 * *"Draw a guideline from the neck point to the shoulder slant and transfer the
 * back shoulder width…"*, and then *"lower the seamline 0.5 cm at the armhole"*,
 * which moves the end and not the middle. Fig. 12's ink is straight over its
 * whole length to within the width of the stroke.
 */
export function frontShoulderSeam(p: MullerJacketPoints): SeamRun<Id> {
  return buildRun(p, 'frontNeck', [{ kind: 'line', to: 'frontShoulder' }]);
}

/**
 * The front armhole, shoulder point → ¼-scye-depth → notch → chest line.
 *
 * Three stretches, and the book draws every one of them:
 *
 * - **shoulder point → ¼-scye-depth point.** *"Draw a guideline from the shoulder
 *   width to the ¼-scye-depth point"* is the chord, and the run bows in front of
 *   it: fig. 12 puts the ink 0.7 cm ahead of the guideline at its fullest. It
 *   leaves the shoulder point **straight** — the tailor's rule about armholes,
 *   recorded on both English waistcoats, that joined at the shoulder seam *"you
 *   should get a very long, smooth curve"* — and arrives **plumb**, tangent to
 *   the front pitch line. (Setting off *along* the guideline instead is not
 *   available: a run that leaves along its own chord and ends on it has to be an
 *   S, and this one is drawn as a single bow.)
 * - **¼-scye-depth point → the notch (FAN).** Straight down the front pitch line;
 *   both points are on it, and the ink is on it too (48.51 at 18.45 cm, 48.34 at
 *   22, against a line at 48.41).
 * - **notch → the chest line.** Carries the plumb on (`smooth`) and arrives on
 *   `FRONT_SCYE_BEARING`, the one end of this run nothing constructs. Run `flat`
 *   into that corner, the armhole is wonky — the tailor's word: flat there means
 *   the curvature is spent before the corner, and with ninety degrees to turn
 *   in four and a half centimetres it all lands just below the notch — 2.2 cm of
 *   radius there against 15.1 at the chest line. On the drawing's own bearing the
 *   stretch reads 2.5 to 4.7 throughout, which is the near-circle fig. 4 draws.
 */
export function frontScye(p: MullerJacketPoints, t?: SeamTuning): SeamRun<Id> {
  const rad = (tuned(FRONT_SCYE_BEARING, t) * Math.PI) / 180;
  return buildRun(p, 'frontShoulder', [
    {
      kind: 'curve',
      to: 'quarterSdFront',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: PLUMB },
      ],
    },
    { kind: 'line', to: 'frontNotch' },
    {
      kind: 'curve',
      to: 'frontSideChest',
      // Travelling toward the back and dipping by the bearing, as fig. 4 does.
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: at(-Math.cos(rad), -Math.sin(rad)) },
      ],
    },
  ]);
}

/**
 * The front's side seam **above** the pocket, chest line → the pocket opening's
 * outer corner — **the front panel's waist suppression**.
 *
 * *"On the chest line, measure 3.5 cm from the front pitch line to the right and
 * draw the guideline to this point"*, the other end of that guideline being 2 cm
 * parallel to the front pitch line at the pocket entry. That is the guideline; the
 * seam is drawn in front of it, standing `FRONT_WAIST_SUPPRESSION` off its own
 * chord at the fullest, and it leaves the chest-line corner `flat` — the armhole
 * runs flat into that same corner, so the two hand over with no curvature step
 * across a corner the book does draw.
 *
 * **The seam does not end on that guideline**: it ends where the pocket opening
 * does, and the opening's outer corner is fixed by the mouth having to be the same
 * length top and bottom (`jacketPieces.ts#pocketAndDart`). Which end it runs to
 * decides how much suppression step 12's half waist will allow — half a centimetre
 * further back leaves room for 0.6 and here there is room for 0.1 — so the two
 * readings are not independent, and the mouth is the one the book states outright.
 *
 * A dead straight seam closes the half waist just as well, so long as its lower end
 * is carried half a centimetre in front of the guideline: straight to a point too far
 * forward measures the same at one height as a shaped seam to the right point. Which
 * is why the check cannot settle the curve. `docs/mistakes.md` §36.
 */
export function frontSideAbovePocket(p: MullerJacketPoints, pocketOuter: Point, t?: SeamTuning): Path {
  const run = shapeBetween(
    p.frontSideChest,
    pocketOuter,
    [
      { kind: 'flat', end: 'start' },
      { kind: 'depth', by: tuned(FRONT_WAIST_SUPPRESSION, t), toward: p.chestCF },
    ],
    { allowInflection: true },
  );
  return { start: { ...p.frontSideChest }, segments: run.segments };
}

/**
 * The front's side seam **below** the pocket, the mouth's lower corner → hip →
 * hem corner.
 *
 * *"Draw a guideline for the front sideseam 2 cm parallel to the front pitch
 * line between the hip line and the pocket entry"*, so the seam eases off the
 * pocket entry onto that guideline (`flat` at the hip, where the guideline takes
 * over) and then runs to the hem — leaning off plumb by the hemline's own slope,
 * because step 12 draws it *"perpendicular to the hemline"*. Fig. 12 draws that
 * lean plainly: 46.54 at the hip and 46.22 at the hem.
 *
 * It starts where the **entry** stops, not at the 6.5 point on the front pitch
 * line — `basicJacket.ts#POCKET_MOUTH_BEYOND_PITCH`. Started at the pitch line it
 * left the pocket about 0.7 cm in front of the drawn line and only caught it up
 * near the hip; from the traced corner it runs within a quarter of a centimetre of
 * the ink all the way down (47.50 and 47.15 at 51.6 and 56.3 cm down, against 47.35
 * and 46.90 traced in fig. 12's native raster).
 */
export function frontSideBelowPocket(p: MullerJacketPoints, entryOuter: Point): Path {
  const toHip = shapeBetween(entryOuter, p.frontSideHip, [
    { kind: 'tangent', end: 'start', dir: sub(p.frontSideHip, entryOuter) },
    { kind: 'flat', end: 'end' },
  ]);
  return {
    start: { ...entryOuter },
    segments: [...toHip.segments, ...lineRun([p.frontSideHip, p.frontSideHem])],
  };
}

/** The front hem — that same line carried down by the pocket's 0.7, from the front's corner home to the centre front. */
export function frontHem(p: MullerJacketPoints): SeamRun<Id> {
  return buildRun(p, 'frontSideHem', [{ kind: 'line', to: 'cfHem' }]);
}

/**
 * The centre front, hem → waist → chest → neck.
 *
 * Three straight stretches with two corners in them, and the corners are the
 * book's: the line is squared down from the abdomen width below the waist and
 * *"draw the centre front from this point to the chest width"* above it, and the
 * chest and abdomen widths are half a centimetre apart. The waistcoat chapter
 * says so in as many words about its own — *"The centre front line runs over two
 * corners - this is quite normal for menswear design and reflects the body
 * contour"* — and blending them is a making-up instruction.
 */
export function centreFront(p: MullerJacketPoints): SeamRun<Id> {
  return buildRun(p, 'cfHem', [
    { kind: 'line', to: 'waistCF' },
    { kind: 'line', to: 'chestCF' },
    { kind: 'line', to: 'cfNeck' },
  ]);
}

/** Turned a quarter turn. */
function perpendicular(v: Point): Point {
  return { x: -v.y, y: v.x };
}

/** A `SeamRun`'s segments, with the start point it was built from, as a `Path`. */
export function asPath(run: { segments: Segment[] }, start: Point): Path {
  return { start: { ...start }, segments: [...run.segments] };
}
