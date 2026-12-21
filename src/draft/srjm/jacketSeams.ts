/**
 * The SRJM jacket's shaped edges.
 *
 * What the **handout** says about shape — more than LAB's notes, less than an
 * engraving: a ⅛in bow at 2, a ⅛in taken in at three named stations (3in above 7, 1in
 * above 23, 1in above 20), the two 45° guide points for the armhole, the ⅝in at 36,
 * a "slight curve" on the front shoulder, and "curve ruler" three times. What the
 * **photograph** settles: it is nearly to scale and lies under the draft, so every figure
 * below can be judged against it, and each says whether it was read there or guessed.
 *
 * What the construction settles and so needs no figure:
 *
 * - **the back neck leaves 0 level** — the centre back is a mirror join;
 * - **the back scye is plumb at 13**, the back pitch and the armhole's backmost point,
 *   and nowhere else — it does not run along 12's vertical;
 * - **the sidebody's and forepart's edges are plumb at 40 and 41** — each is its piece's
 *   extremum there — and plumb again at 48 and 49, where the upper seams end
 *   at the pocket;
 * - **the front scye is level where it meets the chest line at 37**, and the underarm
 *   curve arrives there level too — so the sidebody-to-forepart join is crossed level
 *   from both sides;
 * - **the sidebody's and the forepart's edges both leave 37 plumb** and run out to their
 *   ½in and ⅜in an inch above the waist — suppression to nothing at the chest line, the
 *   page's own words for the other two seams — so the sewing corners land on each other
 *   and the armhole's level arrival carries across the seam unturned;
 * - **the front scye runs straight off 34 for 36**, then through 30 and the ½in point on
 *   29's diagonal, all three points the page places, and arrives at 37 the way the
 *   underarm curve's level arrival carries across that seam — level, since both edges
 *   leave 37 plumb;
 * - **the back seam's ⅛in at 2 is plumb at 0**, for the mirror join.
 */

import type { Path, Point } from '../../geom/types';
import { applyToVector, invert } from '../../geom/mat';
import { joinSide, sewnFlat, type JoinSide } from '../joins';
import { buildRun, fairThrough, type SeamRun } from '../seams';
import { lapelEdgeStretches } from '../mtoc/loungeJacketSeams';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { SrjmJacketPointId, SrjmJacketPoints } from './jacket';

/** The back neck's sag off its chord 0 → 11. *"draw in neck curve"*. */
const BACK_NECK_SAG = 0.2;
/** *"Join 34 to 32 with a slight curve."* — hollowed, off the chord. */
const FRONT_SHOULDER_HOLLOW = 0.08;
/** The gorge's depth off its chord G → 32. *"Complete neck curve"*. */
const GORGE_HOLLOW = 0.3;
/** How far forward of plumb the back's armhole arrives at 18. Read off the ink. */
const BACK_SCYE_AT_18_DEG = 11;
/** How far below level the underarm curve leaves the step at 18S. Read off the ink. */
const UNDERARM_LEAVING_18S_DEG = 60;

export const SRJM_JACKET_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backScyeAt18Deg',
    label: 'Back armhole arriving at 18, degrees forward of plumb',
    value: BACK_SCYE_AT_18_DEG,
    min: 11,
    max: 20,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: '"complete back armhole from 18 join to 13-16" — the run leaves 12\'s vertical below 13 and reaches 18, ⅜ forward, over two inches. The ink leaves the vertical at about 6° and arrives at 18 at about 11°, which is the least a run leaving plumb can arrive at without an S — the chord is 10.6°',
  },
  {
    key: 'underarmLeaving18SDeg',
    label: 'Underarm curve leaving the step, degrees below level',
    value: UNDERARM_LEAVING_18S_DEG,
    min: 40,
    max: 80,
    step: 1,
    unit: 'deg',
    basis: 'read',
    why: '"Draw in armhole shape" with the 1¾in point on 12\'s diagonal to pass through. The ink leaves the step\'s end at about 60° below level, passes through that point, and flattens onto the chest line the last inch before 37',
  },
  {
    key: 'backNeckSag',
    label: 'Back neck sag, 0 to 11',
    value: BACK_NECK_SAG,
    // 0.17 to 0.35 is the whole of what builds: level at 0 and a fixed chord to 11.
    min: 0.18,
    max: 0.34,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"draw in neck curve" and nothing more. The photograph draws the curve about 0.2in below the chord, leaving 0 level',
  },
  {
    key: 'frontShoulderHollow',
    label: 'Front shoulder, "slight curve" off 32 to 34',
    value: FRONT_SHOULDER_HOLLOW,
    min: 0.0,
    max: 0.25,
    step: 0.01,
    unit: 'in',
    basis: 'guessed',
    why: '"Join 34 to 32 with a slight curve" — neither the amount nor the side. Drawn hollow (toward the scye), which is where the photograph\'s line sits against the straight 32 to 33; how slight is the tailor\'s',
  },
  {
    key: 'gorgeHollow',
    label: 'Gorge, depth off the chord G to 32',
    value: GORGE_HOLLOW,
    min: 0.15,
    max: 0.6,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: '"Complete neck curve from across Scye line 3 crossing over to break line" — the ends are stated, the shape is not. Read off the photograph: a shallow bow toward the back, about 0.3in off the chord, leaving 32 at an angle rather than plumb',
  },
];

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(SRJM_JACKET_FIGURES, key, t);

const PLUMB: Point = { x: 0, y: -1 };
const LEVEL: Point = { x: 1, y: 0 };

function dirTo(a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  return { x: dx / len, y: dy / len };
}

type Run = SeamRun<SrjmJacketPointId>;

// -- the back ------------------------------------------------------------------

/** 0 → 11, *"draw in neck curve"*. Level at 0 for the mirror join; sags toward 10. */
export function backNeck(p: SrjmJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, '0', [
    { kind: 'curve', to: '11', shape: [{ kind: 'tangent', end: 'start', dir: LEVEL }, { kind: 'depth', by: figure('backNeckSag', t), toward: p['10'] }] },
  ]);
}

/** 11 → 16, one ruled line through 15. */
export function backShoulder(p: SrjmJacketPoints): Run {
  return buildRun(p, '11', [{ kind: 'line', to: '16' }]);
}

/**
 * 16 → 13 → 18: the back armhole, *"from 18 join to 13-16"* — ONE curve. From the
 * shoulder point it sweeps down and back to the back pitch at 13, where it is plumb —
 * the armhole's backmost point — and on to 18, ⅜ in front of the vertical, leaning by
 * the read figure. It does not touch 14: the ink stands a third of an inch in front of
 * 12's vertical at line 3 and merges with it only at 13. 14 is where the shoulder guide
 * 32 → 14 lands and nothing more. A run 16 → 14 → 13, hooking into the vertical and
 * dead straight down it, is wrong at sight — mistakes.md §56.
 */
export function backScye(p: SrjmJacketPoints, t?: SeamTuning): Run {
  const rad = (figure('backScyeAt18Deg', t) * Math.PI) / 180;
  return buildRun(p, '16', [
    { kind: 'curve', to: '13', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }] },
    { kind: 'curve', to: '18', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: Math.sin(rad), y: -Math.cos(rad) } }] },
  ]);
}

/** 16 → 13 alone — what the sleeve measures as *"(BP) measurement to 16"*. */
export function backScyeAbovePitch(p: SrjmJacketPoints): Run {
  return buildRun(p, '16', [
    { kind: 'curve', to: '13', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }] },
  ]);
}

/** *"make a step of 3/8 inch at 18"* — 18 → 18S, level, on the sidebody. Net. */
export function sidebodyStep(p: SrjmJacketPoints): Run {
  return buildRun(p, '18', [{ kind: 'line', to: '18S' }]);
}

/**
 * *"back seam 18,23,24. Mark up 1 inch from 23. Then mark in 1/8 inch. Taking in waist to
 * create smooth run with curve ruler. Mark to noting at chest line."* Leaves 18 along the
 * chord — "to nothing" at the top — and stands ⅛in behind it, toward the back; then
 * straight to 24.
 */
export function backSideSeam(p: SrjmJacketPoints): Run {
  return buildRun(p, '18', [
    // At the marked intake the tangent runs parallel to the original guide.
    { kind: 'curve', to: '23X', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: p['23'].x - p['18'].x, y: p['23'].y - p['18'].y } }] },
    { kind: 'curve', to: '23', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
    { kind: 'line', to: '24' },
  ]);
}

/** 24 → 9 along the hem line. Net. */
export function backHem(p: SrjmJacketPoints): Run {
  return buildRun(p, '24', [{ kind: 'line', to: '9' }]);
}

/**
 * The centre back, 9 → 8 → 7 plumb, 7 → 1 with ⅛in taken in *"3 inches from 7 ... up to
 * nothing at Mark 1"*, then 1 → 0 bellying ⅛in backward at 2 and arriving plumb at 0 for
 * the mirror join. Net: *"Except for the ... back seam."*
 */
export function centreBackSeam(p: SrjmJacketPoints): Run {
  return buildRun(p, '9', [
    { kind: 'line', to: '8' },
    { kind: 'line', to: '7' },
    { kind: 'placed', to: '2X', segments: fairThrough([p['7'], p['7X'], p['1'], p['2X']], {
      start: { x: 0, y: 1 }, end: { x: 0, y: 1 },
    }) },
    { kind: 'curve', to: '0', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } }], opts: { allowInflection: true } },
  ]);
}

// -- the sidebody ---------------------------------------------------------------

/**
 * The underarm curve, 18S → UA → 37: off the step's end at the read angle, through the
 * 1¾in point on 12's diagonal — a point it passes through, not a direction — and level
 * onto the chest line at 37, which the ink reaches the best part of an inch before 37
 * and runs along. One fair run, curvature continuous through UA.
 *
 * NOT carried across the side seam from the back's arrival at 18: the back arrives 11°
 * off plumb and this leaves 30° off it, and the ink draws both. Sewn, the armhole turns
 * a corner there; `srjmJacketBreaks` prints it and it is on the open list.
 */
export function sidebodyScye(p: SrjmJacketPoints, t?: SeamTuning): Run {
  const rad = (figure('underarmLeaving18SDeg', t) * Math.PI) / 180;
  return buildRun(p, '18S', [
    { kind: 'placed', to: '37', segments: fairThrough([p['18S'], p['UA'], p['37']], { start: { x: Math.cos(rad), y: -Math.sin(rad) }, end: LEVEL }) },
  ]);
}

/**
 * *"Side body seam from 37, ½ inch in to 40 - 48"*, then on down the vertical to 39. Plumb
 * at 37 — the suppression runs out to nothing at the chest line, as the page says of
 * the other two seams, and the forepart's edge leaves the same corner the same way, so
 * the two sewing corners land on each other — plumb at 40, the piece's narrowest, and
 * plumb again at 48 where the straight takes over.
 */
export function sidebodyFront(p: SrjmJacketPoints): Run {
  return buildRun(p, '37', [
    { kind: 'curve', to: '40', shape: [{ kind: 'tangent', end: 'start', dir: PLUMB }, { kind: 'tangent', end: 'end', dir: PLUMB }], opts: { allowInflection: true } },
    { kind: 'curve', to: '48', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }], opts: { allowInflection: true } },
    { kind: 'line', to: '39' },
  ]);
}

/** 39 → 19 along the hem line. Net. */
export function sidebodyHem(p: SrjmJacketPoints): Run {
  return buildRun(p, '39', [{ kind: 'line', to: '19' }]);
}

/**
 * *"back seam of side body 18,20,19. Mark up 1 inch from 20. Then mark in 1/8 inch"* —
 * walked upward: 19 → 20 straight, then to 18 with the ⅛in standing forward of the
 * chord, running out to nothing at the top.
 */
export function sidebodyBack(p: SrjmJacketPoints): Run {
  return buildRun(p, '19', [
    { kind: 'line', to: '20' },
    { kind: 'curve', to: '20X', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: 1 } }] },
    { kind: 'curve', to: '18', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

// -- the forepart -----------------------------------------------------------------

/** *"Join 34 to 32 with a slight curve."* Walked 32 → 34. */
export function forepartShoulder(p: SrjmJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, '32', [
    { kind: 'curve', to: '34', shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: figure('frontShoulderHollow', t), toward: p['1'] }] },
  ]);
}

/**
 * The front scye, 34 → 36 → 30 → FA → 37: leaves 34 straight for 36 — the ⅝in off the
 * guide, which the ink runs to all but straight — then through 30 and the ½in point on
 * 29's diagonal, the three points the page places on it, and level onto the chest line
 * at 37. One fair run through the five.
 *
 * NOT carried across the shoulder seam from the back's departure at 16. Tried: the
 * carried direction leaves 34 heading back, and a run holding it and still reaching 36
 * is an S, which no armhole front is. The ink draws a straight slope off 34, and so the
 * armhole turns a corner at the shoulder seam when sewn — `srjmJacketBreaks` prints it
 * and it is on the open list, as LAB's is.
 */
export function frontScye(p: SrjmJacketPoints, _t?: SeamTuning): Run {
  return buildRun(p, '34', [
    { kind: 'placed', to: '37', segments: fairThrough([p['34'], p['36'], p['30'], p['FA'], p['37']], { start: dirTo(p['34'], p['36']), end: scyeArriving37(p) }) },
  ]);
}

/**
 * *"Add seam on 37 Mark 43"* — 37 → 43, the ⅜in of chest line that is the top of the
 * forepart's side seam allowance. Not armhole: sewn, it lies over the sidebody. Its own
 * edge, as the back's step is, so that the armhole's length and its crossing at this
 * seam are taken on the scye and not on the stub.
 */
export function forepartStep(p: SrjmJacketPoints): Run {
  return buildRun(p, '37', [{ kind: 'line', to: '43' }]);
}

/**
 * The direction the front scye **arrives at 37**: the underarm curve's level arrival
 * there, carried across the sewn side panel seam. The sidebody's edge leaves 37 for 40
 * and the forepart's leaves it for 41, ½ and ⅜ either side of the vertical, so "level" on
 * one piece is a few degrees off level on the other once they are sewn. The sides are
 * the two seam edges only: the sidebody's cut line from 37 and the forepart's from 43.
 */
function scyeArriving37(p: SrjmJacketPoints): Point {
  const onto: JoinSide = { ...joinSide({ start: { ...p['37'] }, segments: sidebodyFront(p).segments }), body: p['20'] };
  const moving: JoinSide = { ...joinSide({ start: { ...p['43'] }, segments: forepartSideSeam(p).segments }), body: p['31'] };
  const unsewn = invert(sewnFlat(onto, moving));
  if (unsewn === null) throw new Error('scyeArriving37: the sewn transform is singular, which is impossible for an isometry');
  // The underarm arrives at 37 heading forward; carried, that is the armhole continuing
  // onto the forepart, and the front scye walks the other way, into the seam.
  const continuing = applyToVector(unsewn, LEVEL);
  return { x: -continuing.x, y: -continuing.y };
}

/** *"front seam of forepart ... 43-41-49"*, ending at the pocket mouth. Plumb at 43, as the sidebody's is at 37; plumb at 41 and at 49. */
export function forepartSideSeam(p: SrjmJacketPoints): Run {
  return buildRun(p, '43', [
    { kind: 'curve', to: '41', shape: [{ kind: 'tangent', end: 'start', dir: PLUMB }, { kind: 'tangent', end: 'end', dir: PLUMB }], opts: { allowInflection: true } },
    { kind: 'curve', to: '49', shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }], opts: { allowInflection: true } },
  ]);
}

/** The ½in taken up by the dart ends at the mouth. Below it, start
 * on 37's vertical and ease back to a plumb finish at the hem. */
export function forepartBelowPocket(p: SrjmJacketPoints): Run {
  return buildRun(p, '48', [
    { kind: 'curve', to: '42', shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }] },
  ]);
}

/** 42 → 58 along the hem line. Net. */
export function forepartHem(p: SrjmJacketPoints): Run {
  return buildRun(p, '42', [{ kind: 'line', to: '58' }]);
}

/**
 * *"join 57-58 with curve ruler and front shape pattern"* — the front's round, leaving the
 * hem on its own line at 58 and arriving plumb on the front edge at 57. Net.
 *
 * A **template's** shape, not a construction: it rises 8in over 3¾ of run, tangent at
 * both ends, and that is too lopsided a bow for the shaper's clothoids. Drawn as one
 * cubic — a curve ruler laid to both tangents. The photograph draws it hugging the front
 * edge and turning late: laid over it, a handle of 0.35 chord off the hem and 0.8 chord
 * down the front edge follows the drawn line.
 */
export function frontRound(p: SrjmJacketPoints): Run {
  const hem = dirTo(p['24'], p['28']);
  const chord = Math.hypot(p['57'].x - p['58'].x, p['57'].y - p['58'].y);
  return buildRun(p, '58', [
    {
      kind: 'placed',
      to: '57',
      segments: [
        {
          kind: 'cubic',
          c1: { x: p['58'].x + hem.x * chord * 0.35, y: p['58'].y + hem.y * chord * 0.35 },
          c2: { x: p['57'].x, y: p['57'].y - chord * 0.8 },
          to: { ...p['57'] },
        },
      ],
    },
  ]);
}

/** 57 → 54 → 56, plumb up the front edge to the break. Net. */
export function frontEdge(p: SrjmJacketPoints): Run {
  return buildRun(p, '57', [{ kind: 'line', to: '54' }, { kind: 'line', to: '56' }]);
}

/**
 * The lapel's own edge, LP → LB → 56 — the roll from the point down to the break, drawn
 * by `lapel.ts`'s shared rule so that it compares with the six other lapels here:
 * straight off the point, fullest at the belly, curvature running out at 56 into the
 * plumb front edge. The photograph draws exactly this round, 0.65in out at its fullest.
 */
export function lapelEdge(p: SrjmJacketPoints): Run {
  return buildRun(p, 'LP', lapelEdgeStretches(p, 'LP', 'LB', '56'));
}

/** The lapel's top edge, LP → G, level along line 3 — as the photograph draws it. Net. */
export function lapelTop(p: SrjmJacketPoints): Run {
  return buildRun(p, 'LP', [{ kind: 'line', to: 'G' }]);
}

/**
 * The gorge, G → 32: *"crossing over to break line"* — it meets the break line at the
 * notch G at an angle, not tangent to it, and bows toward the back on its way up to 32,
 * which the photograph draws it reaching at an angle too, not plumb. Straight at G —
 * curvature running out where the lapel's top edge takes over — and the read depth. Net.
 */
export function gorge(p: SrjmJacketPoints, t?: SeamTuning): Run {
  return buildRun(p, 'G', [
    { kind: 'curve', to: '32', shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: figure('gorgeHollow', t), toward: p['13'] }] },
  ]);
}

// -- everything, by name -----------------------------------------------------------

export function srjmJacketEdges(p: SrjmJacketPoints, t?: SeamTuning): Record<string, Path> {
  const asPath = (run: Run, start: Point): Path => ({ start: { ...start }, segments: [...run.segments] });
  return {
    'back neck': asPath(backNeck(p, t), p['0']),
    'back shoulder': asPath(backShoulder(p), p['11']),
    'back scye': asPath(backScye(p, t), p['16']),
    'back side seam': asPath(backSideSeam(p), p['18']),
    'back hem': asPath(backHem(p), p['24']),
    'centre back seam': asPath(centreBackSeam(p), p['9']),
    'sidebody step': asPath(sidebodyStep(p), p['18']),
    'sidebody scye': asPath(sidebodyScye(p, t), p['18S']),
    'sidebody front': asPath(sidebodyFront(p), p['37']),
    'sidebody hem': asPath(sidebodyHem(p), p['39']),
    'sidebody back': asPath(sidebodyBack(p), p['19']),
    'forepart shoulder': asPath(forepartShoulder(p, t), p['32']),
    'front scye': asPath(frontScye(p, t), p['34']),
    'forepart step': asPath(forepartStep(p), p['37']),
    'forepart side seam': asPath(forepartSideSeam(p), p['43']),
    'pocket step': asPath(buildRun(p, '49', [{ kind: 'line', to: '48' }]), p['49']),
    'forepart below pocket': asPath(forepartBelowPocket(p), p['48']),
    'forepart hem': asPath(forepartHem(p), p['42']),
    'front round': asPath(frontRound(p), p['58']),
    'front edge': asPath(frontEdge(p), p['57']),
    'lapel edge': asPath(lapelEdge(p), p['LP']),
    'lapel top': asPath(lapelTop(p), p['LP']),
    gorge: asPath(gorge(p, t), p['G']),
  };
}
