/**
 * The overcoat's shaped edges.
 *
 * ---------------------------------------------------------------------------
 * WHAT DIAGRAM 29 SAYS ABOUT SHAPE, AND WHAT IT LEAVES TO THE DRAWING
 * ---------------------------------------------------------------------------
 * Less than the lounge does. Diagram 29 states **no shaping figure at all** — no bow off a
 * chord, no drop below a step — and says "shape" nine times. The two things it does give
 * are directions: *"keeping just outside the line"* for the back scye, and *"shape the
 * gorge on this slope"* for the gorge. Everything else that has a number below is measured
 * off p. 142, whose frame is proved off its own construction lines and holds to about a
 * quarter of an inch (`docs/sources/mtoc/overcoat/README.md`).
 *
 * So eight of the nine figures here are `read`, each saying which rows of ink it came off;
 * the ninth, the back scye's bow, is `guessed` at 0.4in against a traced 0.30. The whole
 * set is one slider board for the tailor to move in front of the drawing.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE INK SAYS ABOUT THE RUNS THAT ARE RULED
 * ---------------------------------------------------------------------------
 * Three stretches are drawn as lines here, and each was measured off its own chord first
 * (`new-garment-draft` step 9, and `docs/mistakes.md` §65):
 *
 * - **18 → SC → BM → 33**, the two side seams' shared top. The drawn line holds within
 *   0.02in of straight from the step to the balance mark, and the forepart's carries on to
 *   33 on the same bearing (−0.145 per inch against the shared line's −0.161).
 * - **19 → D**, the back's skirt. Sampled every 1⅓in over twenty-one inches it is within
 *   **0.05in** of its own chord — ruled.
 * - **31 → FH**, the front of the hem. The engraving draws 31 at 47.34 below the top line
 *   and the front corner at 47.38: level.
 *
 * The forepart's skirt is **not** one of them: 34 → E leaves its chord by up to 0.16in, so
 * it is faired through SS, 33, 34 and E with the rest of the side seam
 * (`forepartSideSeam`).
 */

import { reverseRun, startTangent } from '../../geom/path';
import { applyToVector, invert } from '../../geom/mat';
import { joinSide, sewnFlat, type JoinSide } from '../joins';
import type { Path, Point } from '../../geom/types';
import { buildRun, fairThrough, type SeamRun, type Stretch } from '../seams';
import type { DraftPoints } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { awayFrom, evenBow } from '../bookGeometry';
import { lapelEdgeStretches } from './loungeJacketSeams';
import { gorgeSlope, type OvercoatPointId, type OvercoatPoints } from './overcoat';

// -- shapes measured off the engraving ---------------------------------------

/**
 * The nine figures this draft decided, none printed by the page: eight `read` off p. 142,
 * and the back scye's bow `guessed` — see this file's header for why that is the whole
 * list rather than a selection.
 */
export const OVERCOAT_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backShoulderHollow',
    label: 'Back shoulder hollow',
    value: 0.19,
    min: 0.05,
    max: 0.4,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The drawn 8→15 seam sags 0.20, 0.19 and 0.14in below its own chord at three heights — about twice the lounge\'s 0.10. The forepart\'s shoulder takes the same figure as a round, so the pair nests',
  },
  {
    key: 'backScyeBow',
    label: 'Back scye, bow behind its chord',
    value: 0.4,
    min: 0.23,
    max: 0.41,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: '"keeping just outside the line, as indicated. (This is done to preserve a fairly straight run of the seam at that part.)" — traced row by row the scye runs 9.05 at 3.4in down, in to 8.75 at 5.5–6.6, and back out to 8.86 at the step, which is 0.30in behind its own drawn 15→BS chord and 0.18–0.48in in FRONT of 12\'s vertical. One bow, one sign of curvature, and the start direction the bow\'s own',
  },
  {
    key: 'backScyeOffPlumbAt15',
    label: 'Back scye, off plumb at 15',
    value: 12,
    // 11.4 to 20.6 at the committed bow, and the floor is the coupling rather than the
    // tool: below it the run cannot reach 0.40in of depth off so plumb a start without
    // turning back on itself. Every degree ABOVE the committed 12 comes straight off the
    // front scye's own departure, which is carried from here through the shoulder join.
    min: 12,
    max: 20,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'Traced every half inch the drawn run leaves 15 at 9.35 and is at 9.17 an inch down and 9.05 half an inch after that — 11 to 13° back of plumb, against a 15→BS chord lying 2° back. Its own figure rather than whatever the bow\'s symmetry implies, because this departure is carried across the shoulder seam and sets how the front scye leaves 25 — and the two drawn departures agree through that join, which is the check that both readings are right: 12° here puts the front\'s at 27.3° against a drawn 26.6°',
  },
  {
    key: 'upperScyeBow',
    label: 'Front scye, bow off the 26–25 chord',
    value: 0.5,
    min: 0.1,
    max: 0.9,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'HALF AN INCH, which is what this whole house draws: MTOC\'s six Ch X coats print it as their point 29 ("29 from 28 is ½″"), the West End lounge measures 0.51 and First Course 0.55. Traced every 0.4in between 25 and 26 this engraving stands 0.38–0.46in in front of its own drawn guide, so the family figure is a shade over what the ink gives and well inside the plate\'s quarter inch. Diagram 29 marks the midpoint and leaves the bow out of the sentence — see 27\'s record and the open list',
  },
  {
    key: 'scyeOffPlumbAtSE',
    label: 'Front scye, off plumb at SE',
    value: 44,
    min: 20,
    // 51 and no higher, and that is the construction talking: the drafted DP→SE chord
    // itself lies at 52.3° off plumb, so a run arriving shallower than that has to inflect
    // to do it. The drawn run arrives STEEPER than its own chord by about 8°, which is
    // what this figure is.
    max: 51,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'Traced every tenth of an inch the drawn scye leaves the step at about 50° off plumb and flattens to 74° by the bottom of the scye, where its own DP→SE chord lies at 58° — so it arrives some 8° STEEPER than the chord, which on the drafted points is 44°. The back arrives at BS about 5° off plumb, so the book\'s own draft has a 45° break in the armhole at the underarm, and the ¼in the forepart\'s step sits lower is what pays for it. NOT carried across the side seam, for the lounge\'s reason',
  },
  {
    key: 'gorgeOffPlumbAt24',
    label: 'Gorge, off plumb at 24',
    value: 23,
    // 21 to 43, and that is the construction rather than a limit of the tool: the run has
    // to arrive along the square's own slope, and between two pinned tangents only so much
    // steepness can be spent at the other end without the curve having to inflect. The
    // committed 23° sits near the steep end of that window, which is what the ink draws.
    min: 21,
    max: 43,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: 'The drawn gorge leaves 24 steeply and flattens onto the square\'s slope: traced every 0.2in down it runs 17.71 at 0.41in below the top line to 17.97 at 1.01in, which is 23° off plumb, and by 41 it is down to about 17° below horizontal. The page gives the run its ARRIVAL direction and says nothing about how it leaves 24',
  },
  {
    key: 'frontEdgeBow',
    label: 'Front edge bow',
    value: 0.93,
    min: 0.2,
    max: 1.3,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'The drawn edge stands 0.93in off its own LP→39 chord at 0.60 of the way down — more than twice the lounge\'s 0.43, which is what a wide double-breasted lapel wants. The page leaves the whole lapel at "shape the lapel according to taste"',
  },
  {
    key: 'lapelPointForward',
    label: 'Lapel point, in front of 41',
    value: 2.02,
    min: 0.5,
    max: 4,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured: the peak of the drawn front is at 26.05 against 41 at 24.03. Style — "shape the lapel according to taste" — with the page\'s own 5¼in width as the check the draft table prints',
  },
  {
    key: 'lapelPointUp',
    label: 'Lapel point, above 41',
    value: 2.58,
    min: 0.5,
    max: 4,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured: the peak is 2.58in above 41. Above the notch, which is what makes this lapel PEAKED — the double-breasted front the page describes',
  },
];

/** One of the nine above, or the tuning standing in for it. `figures.ts#figureIn` throws on a typo. */
const figure = (key: string, t: SeamTuning | undefined): number => figureIn(OVERCOAT_FIGURES, key, t);

/**
 * How far the back neck sags below its own 0→8 chord. Measured at one station — the ink is
 * 0.11in off the chord three quarters of the way along — which puts the deepest point near
 * 0.15in. Not a slider: it is a neck, it is the same shape on every draft in the chapter,
 * and no reading depends on it.
 */
const BACK_NECK_SAG = 0.15;

// -- the back -----------------------------------------------------------------

/**
 * The back neck, 0 → 8.
 *
 * **It leaves 0 horizontally, and that is not a choice.** The centre back is a *mirror*
 * join — the two backs are sewn to each other along it — and a direction is carried onto
 * its own reflection only where the crossing edge meets the seam square (`joins.ts`, and
 * `docs/reading-tailoring-drafts.md` §4). Here the seam runs straight down from 0 to 2, so
 * square to it is horizontal, and any other tangent puts a notch in the neckline at the
 * centre back.
 */
export function backNeck(p: OvercoatPoints): SeamRun<OvercoatPointId> {
  return buildRun(p, '0', [
    {
      kind: 'curve',
      to: '8',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 1, y: 0 } },
        { kind: 'depth', by: BACK_NECK_SAG, toward: p['10'] },
      ],
    },
  ]);
}

/**
 * The back shoulder, 8 → 15, hollowed.
 *
 * *"Shape the back shoulder seam from 15 to 8"* is the whole instruction — this draft gives
 * no guide line where the lounge gives one (*"draw a line from 16 to a point about midway
 * between 7 and 8"*), so the shape is the drawing's: an even bow **sagging INTO the back**,
 * which is what a hollowed shoulder is.
 *
 * The side it sags on was wrong for a commit and the tailor read it off the piece at once —
 * *"back shoulder seam curves the wrong way."* The landmark is 10, straight down the back
 * construction line and unambiguously inside the piece; naming it as *away from 0* instead
 * put the bow on the neck side of the chord, so the seam arched over its own chord and the
 * forepart's round — which takes the same figure — arched with it. Traced, the drawn seam
 * sits 0.20, 0.19 and 0.14in **below** its own 8→15 chord at three heights.
 *
 * It matters twice over: this seam's arrival at 15 is carried across the shoulder join to
 * set how the front scye leaves 25, so a bow on the wrong side turns the whole upper
 * armhole with it.
 */
export function backShoulder(p: OvercoatPoints, t?: SeamTuning): SeamRun<OvercoatPointId> {
  return buildRun(p, '8', [
    {
      kind: 'curve',
      to: '15',
      shape: evenBow(p['8'], p['15'], figure('backShoulderHollow', t), p['10']),
    },
  ]);
}

/**
 * The back scye, 15 → BS — **one curve with one sign of curvature**, bowed back off its own
 * chord and so standing just in front of 11's vertical the whole way.
 *
 * *"Draw the back scye from 15 to the 'step' at 18, keeping just outside the line, as
 * indicated. (This is done to preserve a fairly straight run of the seam at that part.)"*
 * The parenthesis is about the *side seam*: the seam leaves the step and crosses the chest
 * line ¼in clear of 12, and if the armhole cut in past the line above it the two would
 * meet in a hook. So the scye is held out — and the ink does exactly that, never coming
 * nearer the vertical than 0.18in.
 *
 * It ends at BS and not at 18: the armhole stops a ¼in step inside the side seam's top —
 * `overcoat.ts#STEP`.
 */
export function backScye(p: OvercoatPoints, t?: SeamTuning): SeamRun<OvercoatPointId> {
  return buildRun(p, '15', [
    {
      kind: 'curve',
      to: 'BS',
      shape: [
        // **The departure is read off the ink, not left to the bow's symmetry.** Traced every
        // half inch the drawn run leaves 15 at about 12° back of plumb — 9.35 at 15, 9.17
        // one inch down, 9.05 half an inch after that — and only turns harder below. Drawn
        // as an even bow instead, the departure was whatever the depth happened to imply,
        // and raising the depth swung it: at 0.53 it left 15 at 20.9°. That is carried across
        // the shoulder seam to set how the FRONT scye leaves 25, so it arrived there 8° too
        // plumb and the first three inches of the front scye bowed INTO the armhole — which
        // the engraving never does. See `backScyeOffPlumbAt15`.
        { kind: 'tangent', end: 'start', dir: offPlumb(-figure('backScyeOffPlumbAt15', t)) },
        { kind: 'depth', by: figure('backScyeBow', t), toward: awayFrom(p['15'], p['BS'], p['22']) },
      ],
    },
  ]);
}

/**
 * The back's side seam, 18 → SC → BM → B → 19 → D.
 *
 * ---------------------------------------------------------------------------
 * SHAPED FROM THE STEP, NOT RULED TO THE BALANCE MARK
 * ---------------------------------------------------------------------------
 * *"Shape the back side-seam from the 'step' at 18, ¼″ clear of 12, through B and 19 to
 * D."* **Shape**, and through four stations — the page never says any of it is straight.
 * `¼″ clear of 12` is one of those stations rather than a point the page letters, and it is
 * what fixes the seam's direction out of the step — and, read backwards, what settles where
 * the step itself is: see `overcoat.ts#STEP`. From 18 at 17 + ¾ the run leaves at 0.32in of
 * travel per inch of drop, where the engraving draws 0.345.
 *
 * It was built for a commit with a ruled stretch carried four inches past the chest line to
 * the balance mark, on the lounge's pattern, and the tailor read it off the piece — *"back
 * sideseam is wrong shape above waist."* The engraving is against it too: traced every 0.4in
 * the drawn seam is at 8.71 on the chest line, 8.03 two inches below it and 7.65 four inches
 * below, where the ruled version held 8.71 at the chest and was still at 8.36 at the balance
 * mark — two thirds of an inch adrift through the whole of the blade. The drawn run does most
 * of its travel in the first two inches under the arm and then eases into B; a straight leg
 * followed by a dive does the opposite.
 *
 * Built this way the run comes out within 3.4° of one straight line from 18 all the way down
 * to an inch above B, which is the rest of what the tailor said — *"B-18 is straighter"* —
 * and it tracks the ink's own profile: 0.32in of travel per inch of drop at the step against
 * a drawn 0.345, 0.36 through the blade against 0.35, and 0.20 into the waist against 0.19.
 *
 * ---------------------------------------------------------------------------
 * B IS AN EXTREMUM AND 19 → D IS RULED
 * ---------------------------------------------------------------------------
 * The seam comes in to B, its narrowest, and springs back out over the seat to 19 and on to
 * D. A curve at its own extremum runs parallel to the axis it is the extremum of, so the
 * tangent at B is vertical and was not read off anything. 19 is **not** an extremum — the
 * run keeps going forward past it — so nothing is pinned there; the stretch above it simply
 * arrives on the bearing the ruled 19 → D leaves with, and the two make one shape.
 *
 * And 19 → D really is ruled: sampled every 1⅓in over twenty-one inches the drawn line sits
 * within 0.05in of its own chord.
 */
export function backSideSeam(p: OvercoatPoints): SeamRun<OvercoatPointId> {
  const toD = { x: p['D'].x - p['19'].x, y: p['D'].y - p['19'].y };
  return buildRun(p, '18', [
    // The step's own inch and a half down to the chest line, which is all the page's two
    // stations settle between them.
    { kind: 'line', to: 'SC' },
    {
      kind: 'curve',
      to: 'B',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
      ],
      // An S, and it has to be: leaving the chest line along the step's own bearing and
      // arriving plumb at B puts the two tangents on opposite sides of the chord.
      opts: { allowInflection: true },
    },
    {
      kind: 'curve',
      to: '19',
      shape: [
        { kind: 'tangent', end: 'start', dir: { x: 0, y: -1 } },
        { kind: 'tangent', end: 'end', dir: toD },
      ],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'D' },
  ]);
}

/**
 * The centre back seam, 5 → 6 → 2 → 0 — **drawn as the book draws it, in straight lines**:
 * *"draw the centre back seam by connecting 0–2–6–5."* Connect, not shape.
 *
 * The corner at 6 is the point of it. p. 144: *"It will be noticed that the run of the back
 * seam from 6 to 5 is slightly outward in tendency. This will allow a certain amount of
 * 'spring' for the vent, an essential feature."* So unlike the lounge — whose 5 and 6 are
 * both ½in in, leaving its lower back dead vertical — this seam comes in half an inch at
 * the waist and goes back out to the construction line at the hem.
 *
 * It **arrives at 0 vertically**, which the back neck's tangent there depends on.
 */
export function centreBackSeam(p: OvercoatPoints): SeamRun<OvercoatPointId> {
  return buildRun(p, '5', [
    { kind: 'line', to: '6' },
    { kind: 'line', to: '2' },
    { kind: 'line', to: '0' },
  ]);
}

/**
 * The bottom of the back, D → 5, along the bottom line.
 *
 * Level — and **not** square to the centre back seam, because 5 is on the construction line
 * and 6 is half an inch in front of it, so the seam arrives at 5 leaning about 1.5°. That
 * lean is the vent's spring and the page asks for it outright, so the hem crosses the
 * mirror join a degree and a half off square rather than dead on. `overcoatJoins.ts`
 * measures it.
 */
export function backHem(p: OvercoatPoints): SeamRun<OvercoatPointId> {
  return buildRun(p, 'D', [{ kind: 'line', to: '5' }]);
}

// -- the forepart --------------------------------------------------------------

/**
 * The forepart shoulder, 24 → 25, **rounded by as much as the back is hollowed**.
 *
 * The tailor's rule, and it applies here for the reason it applies to the lounge: the two
 * edges are sewn to each other, so a back hollowed off its chord and a front ruled straight
 * do not lie together. One drawn shape, read once, spent on both sides of the seam.
 *
 * Its length is drafted ⅜in short of the back's on purpose — *"the same as that between 8
 * and 15 on the back, less ⅜″"* — where the lounge takes a quarter. The draft table prints
 * both lengths.
 */
export function forepartShoulder(p: OvercoatPoints, t?: SeamTuning): SeamRun<OvercoatPointId> {
  return buildRun(p, '24', [
    {
      kind: 'curve',
      to: '25',
      shape: evenBow(p['24'], p['25'], figure('backShoulderHollow', t), awayFrom(p['24'], p['25'], p['DP'])),
    },
  ]);
}

/**
 * The direction the front scye **leaves 25**, carried across the shoulder seam from the back
 * scye's arrival at 15.
 *
 * `waistline.ts`'s one idea, and it has no give in it: a direction is taken across a join
 * **through the sewn transform**, never by hand-rolled angle arithmetic, because the
 * hand-rolled version silently assumes the transform is a pure rotation — `docs/mistakes.md`
 * §19 by the back door. The join sides are built from the two shoulder edges only, so
 * nothing here depends on the scye and there is no circularity.
 */
function acrossJoin(onto: Path, moving: Path, p: OvercoatPoints, dir: Point): Point {
  const ontoSide: JoinSide = { ...joinSide(onto), body: p['2'] };
  const movingSide: JoinSide = { ...joinSide(moving), body: p['22'] };
  const unsewn = invert(sewnFlat(ontoSide, movingSide));
  if (unsewn === null) {
    throw new Error('acrossJoin: the sewn transform is singular, which is impossible for an isometry');
  }
  return applyToVector(unsewn, dir);
}

function scyeLeaving25(p: OvercoatPoints, t?: SeamTuning): Point {
  const back = backScye(p, t);
  const leaving15 = startTangent(p['15'], back.segments);
  const shoulderOnto = reverseRun({ start: { ...p['8'] }, segments: backShoulder(p, t).segments });
  const shoulderMoving = reverseRun({ start: { ...p['24'] }, segments: forepartShoulder(p, t).segments });
  return acrossJoin(shoulderOnto, shoulderMoving, p, { x: -leaving15.x, y: -leaving15.y });
}

/** A direction `deg` off plumb, travelling DOWN and forward — how both this draft's two read bearings are stated. */
function offPlumb(deg: number): Point {
  const rad = (deg * Math.PI) / 180;
  return { x: Math.sin(rad), y: -Math.cos(rad) };
}

/** The direction the front scye **arrives at SE** — measured, not carried. See `scyeOffPlumbAtSE`. */
function scyeArrivingAtSE(t?: SeamTuning): Point {
  const rad = (figure('scyeOffPlumbAtSE', t) * Math.PI) / 180;
  return { x: -Math.sin(rad), y: Math.cos(rad) };
}

/**
 * The front scye, 25 → 27 → 26 → DP → SE.
 *
 * *"Shape the front scye from 25 through 27 and 26, on to the dropped position and round to
 * 18."* One fair curve — `fairThrough`, a clothoid span per gap with the curvature
 * continuous across every knot — with its two end directions the only ones pinned. Every
 * named point between is a knot the run passes through and none is a place where its
 * direction is fixed.
 *
 * **The run goes through SB and not through 27**, and that is a finding rather than a
 * liberty. Diagram 29 marks the midpoint of the 26–25 chord and says the scye runs through
 * it, where the lounge marks the same midpoint and then bows the run ½in off it at 29. The
 * engraving here draws the lounge's bow — 0.38 to 0.46in in front of its own drawn guide,
 * traced every 0.4in — so the sentence is the one that is missing something. On which points
 * a run passes through, the diagram is the evidence; and a straight upper scye is a shape no
 * armhole has. 27 stays as the station the bow is measured from, and it is on the open list.
 */
export function frontScye(p: OvercoatPoints, t?: SeamTuning): SeamRun<OvercoatPointId> {
  return buildRun(p, '25', [
    {
      kind: 'placed',
      to: 'SE',
      segments: fairThrough([p['25'], p['SB'], p['26'], p['DP'], p['SE']], {
        start: scyeLeaving25(p, t),
        end: scyeArrivingAtSE(t),
      }),
    },
  ]);
}

/**
 * The forepart's side seam, SS → BM → 33 → 34 → E.
 *
 * *"Shape the forepart side-seam from the 'step' at 18 through 33 and 34 to E."* **One
 * shaped run through three stations**, and nothing in it ruled: measured off its own chord
 * the drawn seam bows 0.23in back between the chest line and 33, 0.14in back between 33 and
 * 34 and 0.16in back between 34 and E — one gentle backward bow the whole way, with no
 * reversal at any of them.
 *
 * It starts ¼in lower than the back's, at SS, which is exactly the ease the page asks for:
 * *"the little extra length on the back is eased in to the forepart side-seam."* Below the
 * waist it goes **out to 33 and back past C to 34**, crossing the back's seam, and then down
 * to E — where the back's hem is eight inches wide and this one starts four inches behind
 * it, so the two skirt pieces overlap by that four inches on the paper.
 *
 * 34 has to be a knot the run passes through rather than a place it is aimed near: it is the
 * one point the seat measure enters this draft at.
 */
export function forepartSideSeam(p: OvercoatPoints): SeamRun<OvercoatPointId> {
  return buildRun(p, 'SS', [
    {
      kind: 'placed',
      to: 'E',
      segments: fairThrough([p['SS'], p['33'], p['34'], p['E']], {
        // Off the step on the back's own bearing — the two seams leave the same corner and
        // the armhole crosses between them.
        start: { x: p['SC'].x - p['18'].x, y: p['SC'].y - p['18'].y },
        end: { x: p['E'].x - p['34'].x, y: p['E'].y - p['34'].y },
      }),
    },
  ]);
}

/**
 * The forepart's bottom edge, E → 31 → FH.
 *
 * *"Shape the bottom edge round to E, on a very slight curve, as indicated."* Two stretches
 * and nothing chosen: the run leaves E with its curvature run out, arrives **level** at 31,
 * and is level from there forward to the front edge — which is what the engraving draws,
 * 31 at 47.34 below the top line and the front corner at 47.38.
 */
export function forepartHem(p: OvercoatPoints): SeamRun<OvercoatPointId> {
  return buildRun(p, 'E', [
    {
      kind: 'curve',
      to: '31',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: 1, y: 0 } },
      ],
    },
    { kind: 'line', to: 'FH' },
  ]);
}

/**
 * The front edge below the break, FH → 39 — **a plumb line, and the book's own**: *"Draw the
 * front edge parallel with the centre-line, 28–29–30–31."*
 *
 * The engraving agrees to a hundredth: sampled at six heights from the waist to the hem the
 * drawn edge sits between 27.03 and 27.10.
 */
export function frontEdgeBelowBreak(p: OvercoatPoints): SeamRun<OvercoatPointId> {
  return buildRun(p, 'FH', [{ kind: 'line', to: '39' }]);
}

/**
 * The **lapel's outer edge**, LP → LB → 39, drawn through its own belly with
 * `loungeJacketSeams.ts#lapelEdgeStretches` — the shape every English lapel here is drawn
 * by, so the drafts cannot drift apart. The bow is this coat's own (`frontEdgeBow`).
 */
export function lapelEdge(p: OvercoatPoints): SeamRun<OvercoatPointId> {
  return buildRun(p, 'LP', lapelEdgeStretches(p as DraftPoints<OvercoatPointId>, 'LP', 'LB', '39') as Stretch<OvercoatPointId>[]);
}

/** The lapel's top edge, 41 → LP. Straight, and the drawing says so: sampled at 3.15in down it is 0.08in off the chord. */
export function lapelTop(p: OvercoatPoints): SeamRun<OvercoatPointId> {
  return buildRun(p, '41', [{ kind: 'line', to: 'LP' }]);
}

/**
 * The gorge, 24 → 41, arriving **along the square's own slope**.
 *
 * *"Mark point 40 by placing the angle of the square ¾″ back from the line 23–24 and about
 * 1¾″ down; shape the gorge on this slope to 41, as shown."* The square's corner sits at 40
 * with one arm on 40→24; the other arm is where 41 is laid off and the direction the run
 * arrives in — `overcoat.ts#gorgeSlope`. That takes one of the two freedoms; the other is
 * `gorgeBow`, which is the drawing's.
 */
export function gorge(p: OvercoatPoints, t?: SeamTuning): SeamRun<OvercoatPointId> {
  return buildRun(p, '24', [
    {
      kind: 'curve',
      to: '41',
      shape: [
        { kind: 'tangent', end: 'start', dir: offPlumb(figure('gorgeOffPlumbAt24', t)) },
        { kind: 'tangent', end: 'end', dir: gorgeSlope({ '24': p['24'], '40': p['40'] }) },
      ],
    },
  ]);
}
