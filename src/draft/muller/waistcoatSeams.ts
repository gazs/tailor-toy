/**
 * The Müller waistcoat's shaped edges.
 *
 * ---------------------------------------------------------------------------
 * THIS BOOK SAYS "AS SHOWN IN THE ILLUSTRATION" AND MEANS IT
 * ---------------------------------------------------------------------------
 * The German system states its *points* to the millimetre and almost never its
 * shapes: *"Draw the centre back seam as shown"*, *"Draw the back neckline as
 * shown"*, *"Draw the front neckline and the front and back armhole as shown"*,
 * *"Shape the front and back side seam as shown"*. So every run below is argued
 * from something other than a printed figure, and each says which of the three
 * it is:
 *
 * - **a construction** — the run leaves or arrives along a line the book itself
 *   drew (the neckline arrives at the centre front along the very perpendicular
 *   that placed it; the front EDGE leaves the raised neck point square to the
 *   shoulder seam, which is figs. 7 and 8's own right-angle mark);
 * - **an extremum** — a curve at its own deepest point runs parallel to the axis
 *   it is deepest along, which pins a tangent nothing states (both armhole
 *   hollows, both side seams at the waist, the armhole at the underarm);
 * - **a join** — the armhole crosses two seams, so one side's direction is
 *   *derived* from the other's through the sewn transform rather than chosen
 *   (`scyeLeavingFrontShoulder`, `scyeArrivingAtFrontUnderarm`). This is the
 *   piece of machinery the First Course waistcoat needed and for the same
 *   reason: an armhole with a corner in it will not take a sleeve.
 *
 * Only two figures below are measured off the plate, and both say so:
 * `NECK_ARRIVAL_DEG` (which lives in the point table, because a *point* hangs
 * off it) and nothing else. Every drawn station quoted in a doc comment is a
 * check on the shape, not an input to it — `docs/sources/muller/waistcoat/`
 * has them all with the frame each was measured in.
 */

import { applyToVector, invert } from '../../geom/mat';
import { endTangent, reverseRun, startTangent } from '../../geom/path';
import { joinSide, sewnFlat, squareAcross, type JoinSide } from '../joins';
import { sub } from '../../geom/vec';
import type { Path, Point, Segment } from '../../geom/types';
import { buildRun, type SeamRun } from '../seams';
import { shapeBetween } from '../../geom/shaper';
import { at } from '../bookGeometry';
import { NECK_ARRIVAL_DEG, upperSideSeam, type MullerWaistcoatPointId, type MullerWaistcoatPoints } from './basicWaistcoat';

type Id = MullerWaistcoatPointId;

/**
 * Where the armhole ends and how it gets there, when step 9 has swung the
 * underarm about the dart's end point.
 *
 * The *shape argument* stays here rather than moving to `waistcoatShaping.ts`,
 * because it is a statement about this armhole: the shoulder tangent and the
 * hollow are on the arc the cut did not move, so they are unchanged, and only the
 * arrival moves — carried round by the same rotation, which is what keeps the
 * side-seam crossing at zero. Absent, both runs draft the block.
 */
export interface SwungUnderarm {
  readonly at: Point;
  readonly arriving: Point;
}

/** Straight down the page — the direction a curve travels where it is at its widest or hollowest. */
const PLUMB = { x: 0, y: -1 };
/** Straight across — the direction an armhole travels at the underarm, which is its lowest point. */
const LEVEL = { x: 1, y: 0 };

// ---------------------------------------------------------------------------
// THE BACK
// ---------------------------------------------------------------------------

/**
 * The back neckline, nape → back neck point.
 *
 * **It leaves the nape horizontally, and that is a constraint rather than a
 * choice**: the centre back is a mirror join — the two backs are sewn to each
 * other along it — and a direction carries onto its own reflection only where it
 * meets the seam square. The seam runs plumb out of the nape, so square to it is
 * level. Both English waistcoats reach the identical conclusion about their own
 * centre backs, and fig. 2 and fig. 7 both print a right-angle mark at N.
 *
 * It arrives at `NECK_ARRIVAL_DEG` — the one figure on this draft traced off the
 * plate rather than argued, and it is in the point table because the 1 cm
 * extension runs along it. Traced in fig. 7's frame the drawn neckline sags to
 * 0.08 cm above the shoulder line at half the neck width, where this run gives
 * 0.11; it is flat for its first 4 cm and then turns up, which is what a back
 * neck does.
 */
export function backNeck(p: MullerWaistcoatPoints): SeamRun<Id> {
  const rad = (NECK_ARRIVAL_DEG * Math.PI) / 180;
  return buildRun(p, 'nape', [
    {
      kind: 'curve',
      to: 'backNeckPoint',
      shape: [
        { kind: 'tangent', end: 'start', dir: LEVEL },
        { kind: 'tangent', end: 'end', dir: at(Math.cos(rad), Math.sin(rad)) },
      ],
    },
  ]);
}

/**
 * The centre back seam, walked up from the hem: cbHem → cbWaist → halfSd → nape.
 *
 * Three phases and the book draws all three:
 *
 * - **plumb below the waist**, because the hem point is *"square down … from the
 *   centre back"* at the waist and nothing moves it sideways;
 * - **an S from the half-scye-depth point to the waist**, which is what
 *   *"a guideline from this point to the ½-scye depth point"* plus a drawn seam
 *   comes to. The waist is the most suppressed place, so the seam runs parallel
 *   to the centre back there; it is parallel to it again at the top of the
 *   taper, where the baseline continues straight up. Vertical at both ends while
 *   moving 2.5 cm sideways is an inflection by definition — the same argument
 *   both English waistcoats make about the same seam.
 * - **plumb above it**, up the baseline to the nape.
 *
 * **And the S is what the plate draws**, which is worth recording because it was
 * predicted before it was measured. Against the straight guideline the drawn
 * seam runs *inside* it above the chest line (0.46 where the chord gives 0.60)
 * and *outside* it below (2.04 where the chord gives 1.75) — inside then
 * outside, which is an S and is not a bow.
 */
export function centreBackSeam(p: MullerWaistcoatPoints): SeamRun<Id> {
  return buildRun(p, 'cbHem', [
    { kind: 'line', to: 'cbWaist' },
    {
      kind: 'curve',
      to: 'halfSd',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 0, y: 1 } },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } },
      ],
      // Required by the construction rather than tolerated in spite of it.
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'nape' },
  ]);
}

/**
 * The back shoulder seam, back neck point → shoulder point — **a straight line**.
 *
 * *"draw the finished shoulder seam from this point to the extended neckline"*,
 * and both ends were then raised the same 0.5 cm, so nothing bends it. Fig. 7's
 * ink is straight to 0.03 cm over its eleven centimetres.
 */
export function backShoulder(p: MullerWaistcoatPoints): SeamRun<Id> {
  return buildRun(p, 'backNeckPoint', [{ kind: 'line', to: 'backShoulder' }]);
}

/**
 * The back half of the armhole, shoulder point → hollow → underarm: **two
 * clothoids meeting at the hollow**.
 *
 * - **straight where it leaves the shoulder point.** The tailor's rule about
 *   armholes, recorded on both English waistcoats: joined at the shoulder seam
 *   *"you should get a very long, smooth curve"*.
 * - **plumb at the hollow.** *"mark the halfway point … and measure 3.5 cm from
 *   this point to the right"* places the deepest part of a scoop, and a curve at
 *   its own extremum runs parallel to the axis it is the extremum of.
 * - **level at the underarm.** Same rule, one turn of the page: the underarm is
 *   the *lowest* point of the armhole once the side seam is closed, so the run is
 *   horizontal there. That is also what makes the side-seam crossing come out at
 *   zero without anything being told to make it.
 *
 * Drawn check, fig. 7's frame: the ink passes 17.90 at the hollow's own height
 * against a construction 17.93, and bottoms at 17.81 about 2 cm above the
 * station — so the book's halfway point is where the run *passes*, and the
 * drawn extremum sits a little higher than this run puts it. Recorded, not
 * chased: moving the extremum off the station would mean inventing a figure the
 * book does not print.
 */
export function backScye(p: MullerWaistcoatPoints, swung?: SwungUnderarm): Path {
  const above = shapeBetween(p.backShoulder, p.backScyeHollow, [
    { kind: 'flat', end: 'start' },
    { kind: 'tangent', end: 'end', dir: PLUMB },
  ]);
  const below = shapeBetween(p.backScyeHollow, swung?.at ?? p.backUnderarm, [
    { kind: 'tangent', end: 'start', dir: PLUMB },
    { kind: 'tangent', end: 'end', dir: swung?.arriving ?? LEVEL },
  ]);
  if (!above.report.converged || !below.report.converged) {
    throw new Error('backScye: the run through the hollow behind the back width line cannot meet its tangents');
  }
  return { start: { ...p.backShoulder }, segments: [...above.segments, ...below.segments] };
}

/**
 * The back side seam, underarm → waist → hem corner.
 *
 * **It leaves the underarm along its own guideline and arrives at the waist
 * plumb.** Both are the book's:
 *
 * - the guideline is *"draw the front side seam over both points"* — the chest
 *   point and the waist point — and the underarm sits **on** it, two centimetres
 *   down. So the seam sets off in the direction it was ruled in;
 * - plumb at the waist is the extremum rule: the waist is where the seam is most
 *   suppressed, and a curve at its own extremum runs parallel to the axis it is
 *   the extremum of.
 *
 * Which means the seam is very nearly the ruled line and then flattens into the
 * waist, and that is what fig. 7 draws — the ink sits within 0.1 cm of the
 * guideline from the underarm down to 40 cm and then eases inside it.
 *
 * Below the waist it is a straight line to the corner, because the corner was
 * placed by squaring down and then stepping 1 cm out, and the book draws the
 * spring as a straight spring. There is a **real corner at the waist**, where the
 * plumb arrival meets that spring, and fig. 7 draws that too.
 */
export function backSideSeam(p: MullerWaistcoatPoints): SeamRun<Id> {
  return buildRun<Id>(p, 'backUnderarm', [
    upperSideSeam('backSideWaist', p.backSideChest, p.backSideWaist),
    { kind: 'line', to: 'backSideHem' },
  ]);
}

/**
 * The back hem, hem corner → dart → centre back.
 *
 * *"Finish the back hemline slightly curved and at right angles to the centre
 * back and the waist dart."* Two right angles in one sentence, and they say the
 * whole shape: the centre back seam is plumb below the waist and the dart's
 * centre line is squared from the waist, so square to both of them is **level**,
 * and the stretch between them is level throughout. All the curvature is in the
 * half centimetre between the dart and the side seam corner.
 *
 * Fig. 7 draws exactly that: flat at 55.99 below the shoulder line from the
 * centre back out past the dart to 16 cm, then rising to 55.61 at 28 and 55.5 at
 * the corner.
 */
export function backHem(p: MullerWaistcoatPoints): SeamRun<Id> {
  return buildRun(p, 'backSideHem', [
    {
      kind: 'curve',
      to: 'backDartHem',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: -1, y: 0 } },
      ],
    },
    { kind: 'line', to: 'cbHem' },
  ]);
}

// ---------------------------------------------------------------------------
// THE FRONT
// ---------------------------------------------------------------------------

/**
 * Which way the front edge leaves the raised neck point: **square to the front
 * shoulder seam**.
 *
 * A construction rather than a measurement, and the book draws the argument
 * rather than writing it — figs. 7 and 8 both print a right-angle mark in the
 * corner where the two meet.
 */
function edgeLeavingFrontShoulder(p: MullerWaistcoatPoints): Point {
  const alongShoulder = sub(p.frontShoulder, p.frontNeckRaised);
  return squareAcross(alongShoulder, sub(p.standTop, p.frontNeckRaised));
}

/**
 * The front shoulder seam, neck point → shoulder point — **a straight line**, and
 * the whole of step 7 is about its length rather than its shape.
 */
export function frontShoulder(p: MullerWaistcoatPoints): SeamRun<Id> {
  return buildRun(p, 'frontNeckRaised', [{ kind: 'line', to: 'frontShoulder' }]);
}

/**
 * Which way the front armhole sets off from the front shoulder point — **read off
 * the shoulder join, not chosen**.
 *
 * The armhole arrives at the back's shoulder point travelling back up the way the
 * back scye leaves it; carried through the inverse of the transform that lays the
 * front's shoulder seam against the back's, that is the direction it leaves the
 * front shoulder point in the front's own space.
 */
function scyeLeavingFrontShoulder(p: MullerWaistcoatPoints): Point {
  const backRun = backScye(p);
  const arriving = startTangent(backRun.start, backRun.segments);

  const backFromShoulder = reverseRun(asPath(backShoulder(p), p.backNeckPoint));
  const frontFromShoulder = reverseRun(asPath(frontShoulder(p), p.frontNeckRaised));

  const onto: JoinSide = { ...joinSide(backFromShoulder), body: p.chestCB };
  const moving: JoinSide = { ...joinSide(frontFromShoulder), body: p.chestCF };
  const unsewn = invert(sewnFlat(onto, moving));
  if (unsewn === null) {
    throw new Error('scyeLeavingFrontShoulder: the sewn transform is singular, which is impossible for an isometry');
  }
  return applyToVector(unsewn, { x: -arriving.x, y: -arriving.y });
}

/**
 * Which way the front armhole arrives at the front underarm — **read off the
 * side-seam join**.
 *
 * The two underarms sit 4 cm apart on the paper because the book lays the front
 * out with that separation, so unlike MTOC's waistcoat — which brings both side
 * seams to one point — the handover here has to be computed. Both side seams
 * leave their underarms squared down, so the transform is a pure translation and
 * the direction carries over unchanged; it is still taken *through* the join
 * rather than copied, because that is the statement being made.
 */
function scyeArrivingAtFrontUnderarm(p: MullerWaistcoatPoints): Point {
  const backRun = backScye(p);
  const arriving = endTangent(backRun.start, backRun.segments);

  const onto: JoinSide = { ...joinSide(asPath(backSideSeam(p), p.backUnderarm)), body: p.chestCB };
  const moving: JoinSide = { ...joinSide(asPath(frontSideSeam(p), p.frontUnderarm)), body: p.chestCF };
  const unsewn = invert(sewnFlat(onto, moving));
  if (unsewn === null) {
    throw new Error('scyeArrivingAtFrontUnderarm: the sewn transform is singular, which is impossible for an isometry');
  }
  // The armhole travels INTO the back's underarm and OUT of the front's the same
  // way; this run is drafted shoulder -> underarm, so it arrives head-on to that.
  const leaving = applyToVector(unsewn, arriving);
  return { x: -leaving.x, y: -leaving.y };
}

/**
 * The front half of the armhole, shoulder point → hollow → underarm: **one smooth
 * curve, aimed at the hollow**, which is a station here and not an extremum.
 *
 * Both ends come off joins — the departure from the shoulder point through the
 * shoulder seam, the arrival at the underarm through the side seam. Between them
 * two clothoids meet at the hollow with direction AND curvature continuous, so the
 * run has no flat spot and no kink there; the direction at the hollow is the one
 * unknown, found by that match.
 *
 * The hollow is a target, not a pin. Where the figure moves the ends so that no
 * curve of one sign can pass the station with both joins' directions — a flat
 * abdomen tilts the front middle line back, which carries the shoulder point
 * forward — the run passes level with the station, as near it as a smooth curve
 * can. Nothing reports the miss: nil at the book's sizes, 0.1 cm at the Drape
 * page's form.
 *
 * ---------------------------------------------------------------------------
 * WHY THE HOLLOW IS NOT PLUMB HERE WHERE IT IS ON THE BACK
 * ---------------------------------------------------------------------------
 * The obvious construction — plumb at the hollow, as `backScye` has — **cannot be
 * drawn at all**: from the station at (40.93, −14) to the underarm at (35.03,
 * −27) is a box thirteen centimetres deep and under six wide, and no clothoid
 * leaves it plumb and arrives level. Swept, the arrival has to be steeper than
 * about 18° below horizontal for the run to exist, and the join says 6°.
 *
 * That is the strongest evidence there is about what the book's sentence means,
 * because a reading cannot require something unbuildable. *"Mark the halfway
 * point … and measure 2.5 cm from this point to the left"* names a point the
 * armhole **passes through**, not the point it is deepest at — and the grammar is
 * word for word the back's, so the same holds there.
 *
 * The drawing says it twice over: fig. 7's front armhole is deepest at 41.02
 * about three and a half centimetres **below** its station, and its back armhole
 * at 17.81 about two centimetres **above** its own. Neither extremum is at the
 * station the book marks.
 *
 * `backScye` still takes its hollow as plumb, because there the shoulder end is
 * free and something has to pin it, and it costs nothing there. **That asymmetry
 * is the one shape in this draft that is a fit rather than a reading**, and it is
 * listed for the tailor.
 *
 * Against fig. 7's ten traced stations: a run held flat at the hollow measured
 * 0.21 cm rms, and at the book's example this one lies within 0.08 cm of it, so it
 * is no worse than 0.29 — the back's is 0.30, about what freehand ink on a 200 dpi
 * raster is worth. The stations are not committed, so the figure is not re-run.
 */
export function frontScye(p: MullerWaistcoatPoints, swung?: SwungUnderarm): Path {
  const leave = scyeLeavingFrontShoulder(p);
  const end = swung?.at ?? p.frontUnderarm;
  const arrive = swung?.arriving ?? scyeArrivingAtFrontUnderarm(p);
  // Nearest first, either side, in millimetres, as far as the station's own 2.5 cm offset.
  for (let mm = 0; mm <= 25; mm++) {
    for (const dx of mm === 0 ? [0] : [mm / 10, -mm / 10]) {
      const run = smoothThrough(p.frontShoulder, at(p.frontScyeHollow.x + dx, p.frontScyeHollow.y), end, leave, arrive);
      if (run !== null) return run;
    }
  }
  throw new Error('frontScye: no smooth curve of one sign runs from the shoulder point to the underarm within 2.5 cm of the hollow');
}

/**
 * Two clothoids a → mid → b, leaving a along `leave` and arriving at b along `arrive`,
 * direction and curvature continuous at `mid`. The direction at `mid` is swept by the
 * degree and halved on the curvature mismatch. Null when no direction lets both halves
 * build without a reversal.
 */
function smoothThrough(a: Point, mid: Point, b: Point, leave: Point, arrive: Point): Path | null {
  const curvature = (r: number): number => (Number.isFinite(r) ? 1 / r : 0);
  const halves = (theta: number) => {
    const dir = { x: Math.cos(theta), y: Math.sin(theta) };
    const above = shapeBetween(a, mid, [{ kind: 'tangent', end: 'start', dir: leave }, { kind: 'tangent', end: 'end', dir }]);
    const below = shapeBetween(mid, b, [{ kind: 'tangent', end: 'start', dir }, { kind: 'tangent', end: 'end', dir: arrive }]);
    return {
      above,
      below,
      ok: above.report.converged && below.report.converged,
      gap: curvature(above.report.endRadius) - curvature(below.report.startRadius),
    };
  };
  const chord = Math.atan2(b.y - a.y, b.x - a.x);
  const step = Math.PI / 180;
  let prev: { theta: number; gap: number } | null = null;
  for (let theta = chord - Math.PI / 2; theta <= chord + Math.PI / 2; theta += step) {
    const here = halves(theta);
    if (!here.ok) {
      prev = null;
      continue;
    }
    if (prev !== null && Math.sign(prev.gap) !== Math.sign(here.gap)) {
      let [lo, hi, gLo] = [prev.theta, theta, prev.gap];
      for (let i = 0; i < 40; i++) {
        const m = (lo + hi) / 2;
        const g = halves(m).gap;
        if (Math.sign(g) === Math.sign(gLo)) [lo, gLo] = [m, g];
        else hi = m;
      }
      const best = halves((lo + hi) / 2);
      return best.ok ? { start: { ...a }, segments: [...best.above.segments, ...best.below.segments] } : null;
    }
    prev = { theta, gap: here.gap };
  }
  return null;
}

/** The front side seam, underarm → waist → hem corner. Argued exactly as the back's is. */
export function frontSideSeam(p: MullerWaistcoatPoints): SeamRun<Id> {
  return buildRun<Id>(p, 'frontUnderarm', [
    upperSideSeam('frontSideWaist', p.frontSideChest, p.frontSideWaist),
    { kind: 'line', to: 'frontSideHem' },
  ]);
}

/**
 * The front hem, side seam corner → dart → point.
 *
 * *"Draw the front hemline from the right dart leg to the front side seam"*, and
 * then *"draw the pointed hemline as shown"*, which redraws it from the point.
 * Fig. 8's finished hem is **straight to a tenth of a centimetre**: from the
 * point at (55.79, −63.97) to the side seam corner at (34.81, −55.5) the ink is
 * within 0.15 of the chord at every station except across the dart, where it
 * flattens for the centimetre and a half of the dart's own mouth.
 *
 * Drawn as one straight line with the dart cut into it, therefore, and the small
 * flat at the mouth left to the dart. Fig. 7's steeper hem is an intermediate stage,
 * not this one: it runs from the *dart leg* to the corner while the front is still
 * square-bottomed.
 */
export function frontHem(p: MullerWaistcoatPoints): SeamRun<Id> {
  return buildRun(p, 'frontSideHem', [{ kind: 'line', to: 'frontPoint' }]);
}

/**
 * The front edge: **the raised neck point straight down to the top of the button
 * stand**, then the stand, then the point.
 *
 * ---------------------------------------------------------------------------
 * THE OPENING IS ONE RUN FROM THE NECK POINT, AND IT CROSSES THE CENTRE FRONT
 * ---------------------------------------------------------------------------
 * It does not run down the centre front from its top at `cfNeck`, over the chest
 * corner, and out onto the stand. The tailor: *"the point you labelled standTop
 * connects to the neckpoint. there should be a very slight curve near the
 * neckpoint."*
 *
 * Fig. 8 draws it plainly once you look at stroke weight rather than position.
 * The **bold** run leaves the raised neck point, crosses the thin centre front
 * line about two centimetres above the chest line, and carries on to the stand's
 * top corner; the fig. 7 neckline and the upper centre front are still drawn, as
 * **hairlines**, because they are the construction the opening cuts across. The
 * centre front line runs alongside the cut edge and reads as it if the trace goes
 * by position rather than by weight.
 *
 * So `cfNeck` and the fig. 7 front neckline are **not on the cut edge at all**.
 * The centre front stays as what the book uses it for — the line the buttons sit
 * on and the stand is offset from — and is drawn as a guide.
 *
 * ---------------------------------------------------------------------------
 * AND STEP 8'S "FRONT NECKLINE" IS THIS RUN
 * ---------------------------------------------------------------------------
 * *"Draw the front neckline slightly hollow to the raise neck point."* Read as a
 * redraw of the fig. 7 neckline it says very little; read as this edge it says
 * exactly what the ink does, and it is the only sentence in step 8 that accounts
 * for the shape at the top of the opening.
 *
 * Two constraints and no figure, as everywhere else on this draft:
 *
 * - it **leaves square to the front shoulder seam** — the right-angle mark the
 *   book prints at that corner in figs. 7 and 8;
 * - it is **straight where it meets the stand** (`flat`), which is what makes the
 *   long lower stretch the ruled diagonal the plate draws.
 *
 * The hollow then falls out of those two, and it falls out in the right place:
 * against fifteen stations traced down fig. 8's bold stroke this run holds its
 * shape to **0.086 cm rms** (worst 0.29), all of the turning inside the top three
 * centimetres and the last nineteen straight to a sixth of a millimetre per
 * centimetre. Imposing the measured departure angle instead is no better (0.093).
 *
 * Below the stand's top the run is straight, and fig. 8 draws each piece of it:
 * down the stand, which at size 50 has the same waist corner that the centre
 * front has because it *is* the centre front carried 1.5 cm forward; and the
 * stand's bottom corner to the point, traced at 0.788 cm of run per centimetre of
 * drop against a construction 0.786.
 */
export function frontEdge(p: MullerWaistcoatPoints): SeamRun<Id> {
  return buildRun(p, 'frontNeckRaised', [
    {
      kind: 'curve',
      to: 'standTop',
      shape: [
        { kind: 'tangent', end: 'start', dir: edgeLeavingFrontShoulder(p) },
        { kind: 'flat', end: 'end' },
      ],
    },
    { kind: 'line', to: 'standWaist' },
    { kind: 'line', to: 'standBottom' },
    { kind: 'line', to: 'frontPoint' },
  ]);
}

/**
 * The centre front line, top → chest → waist → hem. **Drawn, and not an edge of
 * anything** — the buttons sit on it and the stand is 1.5 cm forward of it.
 *
 * *"The centre front line runs over two corners - this is quite normal for
 * menswear design and reflects the body contour. The centre front line will be
 * blended later at these corners."* The corners are the book's and are
 * deliberate; blending them is a making-up instruction, so they stay in.
 */
export function centreFrontLine(p: MullerWaistcoatPoints): SeamRun<Id> {
  return buildRun(p, 'cfNeck', [
    { kind: 'line', to: 'chestCF' },
    { kind: 'line', to: 'waistCF' },
    { kind: 'line', to: 'cfHem' },
  ]);
}

/** A `SeamRun`'s segments, with the start point it was built from, as a `Path`. */
export function asPath(run: { segments: Segment[] }, start: Point): Path {
  return { start: { ...start }, segments: [...run.segments] };
}
