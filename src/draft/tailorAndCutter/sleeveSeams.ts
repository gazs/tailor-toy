/**
 * The Tailor & Cutter sleeve's shaped edges, and the four figures they need.
 *
 * ---------------------------------------------------------------------------
 * A PAGE WITH NO WORDS, AND A PLATE THAT MEASURES TRUE
 * ---------------------------------------------------------------------------
 * The same standing as `reeferSeams.ts`: the page says nothing whatever about shape, and
 * the drawing is a Reduced Model whose frame is right to within 0.02in. So each depth below is a
 * **measurement** off `plate.jpg` at two or three places along the run, filed `read`, and
 * the tailor argues with the drawing rather than with this repo.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE CONSTRUCTION SETTLES, SO NEEDS NO FIGURE
 * ---------------------------------------------------------------------------
 * - **The cap is plumb at `CR`.** The back of the cap is the *extremum* — followed row by
 *   row the drawn line stands at its furthest back for four rows together, touching the
 *   target's vertical at the half-way line — so its tangent there is the vertical, and
 *   that is stated rather than chosen. This is what the page's `1/12 SCYE` is for.
 * - **The cap leaves `T` along the ½in the page writes there.** `sleeve.ts` places the
 *   corner; the run from it carries straight on into the curve, so the top of the cap has
 *   no corner in it.
 * - **The hindarm runs parallel to its own chord at the elbow.** `EH` is 1½in outside the
 *   chord and it is the *fullest* point of the bow — measured, 1.42in at the elbow against
 *   0.65 three inches from either end — so the extremum rule fixes the tangent there and
 *   the two stretches want only their far ends saying, which the chord does by running out
 *   flat into it.
 * - **Both hems are straight.** The plate draws one hem line, from the cuff's top corner
 *   through the length point on the base line and on past it; the two forearm edges land on
 *   it an inch apart. Nothing rounds it.
 *
 * ---------------------------------------------------------------------------
 * THE TWO HALVES ARE ONE EDGE APART AT THE FRONT
 * ---------------------------------------------------------------------------
 * The under sleeve's forearm is the top sleeve's carried an inch toward the hindarm — the
 * page's `1"` at the underarm, the second drawn dot on the elbow line, and the `1" →` at
 * the cuff. So both forearms take the same two figures below, and the check that says the
 * seam can close is that they come out the same length (`reeferSleeveSeamPairs`).
 */

import { endTangent, startTangent } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { carriedAcross, leavesAlong } from '../joins';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { buildRun, fairThrough, type SeamRun } from '../seams';
import type { ReeferSleevePointId, ReeferSleevePoints } from './sleeve';

const figure = (key: string, t: SeamTuning | undefined): number => figureIn(REEFER_SLEEVE_FIGURES, key, t);

export const REEFER_SLEEVE_FIGURES: readonly SeamFigure[] = [
  {
    key: 'forearmAtElbow',
    label: 'Forearm bow, underarm to elbow',
    value: 0.12,
    min: 0.0,
    max: 0.3,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate at 0.12in outside the chord from the underarm point to the elbow. The drawn hollow is at its fullest about two inches back from the elbow line, where the page writes its ¼ on the line itself — a hand-drawn difference of three hundredths',
  },
  {
    key: 'forearmRunOff',
    label: 'Forearm bow, elbow to hem',
    value: 0.31,
    min: 0.17,
    max: 0.6,
    step: 0.01,
    unit: 'in',
    basis: 'read',
    why: 'And below the elbow, where the forearm falls an inch and a half under the base line to meet the hem: 0.31in outside its own chord at the middle of that run. Ruled straight instead, the edge crosses the base line a foot too early and the sleeve loses its forward hang. It cannot go below 0.17 at all — that is where the run stops being able to leave the elbow smoothly',
  },
];

// -- the top sleeve -------------------------------------------------------------

/**
 * The **top sleeve's cap**, `T → A → CR → FA`.
 *
 * The ½in off `T` is straight — the page draws it so — and the curve carries on from it
 * smoothly. It arrives at the crown plumb, which is the extremum and not a choice, and
 * leaves it plumb again for the long run down to the underarm.
 *
 * It ends in a corner at `FA`, about 22° off the forearm's own start, and that corner is
 * reported rather than designed away: it is the cap's forearm corner, which is where a
 * sleeve head is eased in. `reeferSleeveChecks` prints it.
 */
export function topCap(p: ReeferSleevePoints): SeamRun<ReeferSleevePointId> {
  return buildRun(p, 'T', [
    { kind: 'line', to: 'A' },
    {
      kind: 'curve',
      to: 'CR',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } },
      ],
    },
    // ...and down to the underarm THROUGH `CX`, the crossing of `HW`–`B` taken a quarter of
    // an inch up that vertical — the tailor's instruction, `capRaiseAtB` in `sleeve.ts`.
    {
      kind: 'curve',
      to: 'CX',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'flat', end: 'end' },
      ],
    },
    {
      kind: 'curve',
      to: 'FA',
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * The **under sleeve's cap**, `SU → UP → SUF` — one fair run through the mark, and both of
 * its ends taken from the top sleeve.
 *
 * Between the **steps**, not between the corners: the ¼in jog at either end is the seam it
 * is cut for, so the run this half presents to the armhole starts and finishes a quarter of
 * an inch inside `U` and `UF`. MTOC's under half is drawn the same way, S16 to S19.
 *
 * **Its two directions are the top sleeve's own cap, carried across the two seams.** The
 * armhole is one line on the finished sleeve and two runs on the paper, so where the top
 * half's cap arrives at `FA` the under half's has to leave `SUF` on the same direction read
 * in the under half's frame, and the same at the back corner — which is what `carriedAcross`
 * does, over the chords the joins are laid on. Between them the run is faired: one clothoid
 * span per gap with the direction at `UP` solved so that the curvature does not step there
 * (`fairThrough`). Given as a straight to the mark and a chosen bow instead, the two halves
 * meet at 39.5° at the forearm and 6.1° at the back — corners in an armhole no sleeve can be
 * set with. MTOC's under half is built on this argument and the tailor gave it there:
 * *"it should be a continous shape when sewn up"*.
 *
 * What it costs is the ink. The page draws this cap as a straight from `UP` up to the back
 * corner and a bow below, and a run faired through `UP` is neither; the drawn straight is
 * also drawn to a `UP` this draft cannot reach, being 0.4in below the figure the page prints
 * for it. The module's open list carries both amounts.
 */
export function underCap(p: ReeferSleevePoints, t?: SeamTuning): SeamRun<ReeferSleevePointId> {
  const cap = topCapRun(p);
  const knots = [{ ...p['SU'] }, { ...p['UP'] }, { ...p['SUF'] }];
  const ends = {
    // Walked from `SU` toward the forearm, which is the top half's cap walked backwards from
    // `T` — so the direction to carry is the one it leaves `T` on, reversed.
    start: carriedAcross(
      negated(startTangent(cap.start, cap.segments)),
      leavesAlong(topHindarmRun(p), 'end'),
      leavesAlong(underHindarmRun(p), 'end'),
    ),
    // ...and arriving at `SUF`, where the top half's cap arrives at `FA`.
    end: carriedAcross(
      endTangent(cap.start, cap.segments),
      leavesAlong(topForearmRun(p, t), 'start'),
      leavesAlong(underForearmRun(p, t), 'start'),
    ),
  };
  return {
    from: 'SU',
    segments: fairThrough(knots, { start: ends.start, end: negated(ends.end) }),
    stretches: [],
  };
}

/**
 * A direction reversed. Which end of the top sleeve's cap is being carried decides the sign,
 * and it is worth naming rather than writing twice: `carriedAcross` takes the direction
 * pointing INTO the corner on the staying piece and gives back the one pointing AWAY from it
 * on the moving piece, so both ends need turning round — once going in, once coming out.
 */
function negated(d: Point): Point {
  return { x: -d.x, y: -d.y };
}

/** The runs the two frames above are read off, as `Path`s. */
function topCapRun(p: ReeferSleevePoints): Path {
  const run = topCap(p);
  return { start: { ...p['T'] }, segments: [...run.segments] };
}

function topForearmRun(p: ReeferSleevePoints, t?: SeamTuning): Path {
  const run = forearm(p, 'top', t);
  return { start: { ...p['FA'] }, segments: [...run.segments] };
}

function underForearmRun(p: ReeferSleevePoints, t?: SeamTuning): Path {
  const run = forearm(p, 'under', t);
  return { start: { ...p['UF'] }, segments: [...run.segments] };
}

function topHindarmRun(p: ReeferSleevePoints): Path {
  const run = hindarm(p, 'top');
  return { start: { ...p['C1'] }, segments: [...run.segments] };
}

function underHindarmRun(p: ReeferSleevePoints): Path {
  const run = hindarm(p, 'under');
  return { start: { ...p['C1'] }, segments: [...run.segments] };
}

/**
 * A **forearm seam**, cap corner → elbow → hem. The same two bows on both halves, an inch
 * apart: `FA → EF → TH` on the top sleeve and `UF → EU → UH` on the under.
 */
export function forearm(
  p: ReeferSleevePoints,
  half: 'top' | 'under',
  t?: SeamTuning,
): SeamRun<ReeferSleevePointId> {
  const [from, elbow, hem] =
    half === 'top' ? (['FA', 'EF', 'TH'] as const) : (['UF', 'EU', 'UH'] as const);
  return buildRun(p, from, [
    {
      kind: 'curve',
      to: elbow,
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'depth', by: figure('forearmAtElbow', t), toward: p['EH'] },
      ],
    },
    {
      kind: 'curve',
      to: hem,
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'depth', by: figure('forearmRunOff', t), toward: p['EH'] },
      ],
      // The forearm's own extremum is about two inches head-side of the elbow line, so the
      // curvature changes sign just past `EF`: hollow above the base line, then rounding
      // out and away below it. The drawn line does exactly that and it is why the ¼ is
      // written ON the elbow line and the ink is fullest before it.
      opts: { allowInflection: true },
    },
  ]);
}

/**
 * A **hindarm seam**, cuff corner → elbow → cap corner: `C1 → EH → T` on the top sleeve
 * and `C1 → EH → U` on the under.
 *
 * One line on the page, and the two halves differ only in which corner they finish at —
 * `T`, or `U` three quarters of an inch below it. Müller's sleeve is built the same way,
 * with its own two back corners 6.2cm apart.
 *
 * `EH` is the fullest point of the bow, so the run passes it parallel to the chord it is
 * measured off; both far ends run out flat, which is what the drawn line does as it closes
 * on the chord at either end.
 */
export function hindarm(
  p: ReeferSleevePoints,
  half: 'top' | 'under',
): SeamRun<ReeferSleevePointId> {
  const to = half === 'top' ? ('T' as const) : ('U' as const);
  const chord: Point = { x: p['T'].x - p['C1'].x, y: p['T'].y - p['C1'].y };
  return buildRun(p, 'C1', [
    {
      kind: 'curve',
      to: 'EH',
      shape: [
        { kind: 'flat', end: 'start' },
        { kind: 'tangent', end: 'end', dir: chord },
      ],
    },
    {
      kind: 'curve',
      to,
      shape: [
        { kind: 'smooth', end: 'start' },
        { kind: 'flat', end: 'end' },
      ],
    },
  ]);
}

/**
 * A **step**, corner → the cap's own end: the ¼in jog cut for the seam that finishes there.
 *
 * Two of them, one at each end of the under sleeve's cap, and both are walked from the
 * corner the seam starts at. They are cut NET — the allowance the rest of the ring carries
 * is what they stand for, and a turning inside a turning is not a thing (`sleevePieces.ts`).
 */
export function step(p: ReeferSleevePoints, at: 'hindarm' | 'forearm'): SeamRun<ReeferSleevePointId> {
  return at === 'hindarm'
    ? buildRun(p, 'U', [{ kind: 'line', to: 'SU' }])
    : buildRun(p, 'SUF', [{ kind: 'line', to: 'UF' }]);
}

/** A **hem**, forearm corner → cuff corner. Straight: the plate draws one ruled line. */
export function hem(p: ReeferSleevePoints, half: 'top' | 'under'): SeamRun<ReeferSleevePointId> {
  return buildRun(p, half === 'top' ? 'TH' : 'UH', [{ kind: 'line', to: 'C1' }]);
}

/** Every edge, both halves, by the name the pieces walk them under. */
export function reeferSleeveEdges(
  p: ReeferSleevePoints,
  t?: SeamTuning,
): Readonly<Record<string, Path>> {
  const asPath = (run: SeamRun<ReeferSleevePointId>, start: Point): Path => ({
    start: { ...start },
    segments: [...run.segments],
  });
  return {
    'top sleeve cap': asPath(topCap(p), p['T']),
    'top sleeve forearm': asPath(forearm(p, 'top', t), p['FA']),
    'top sleeve hem': asPath(hem(p, 'top'), p['TH']),
    'top sleeve hindarm': asPath(hindarm(p, 'top'), p['C1']),
    'under sleeve step at the hindarm': asPath(step(p, 'hindarm'), p['U']),
    'under sleeve cap': asPath(underCap(p, t), p['SU']),
    'under sleeve step at the forearm': asPath(step(p, 'forearm'), p['SUF']),
    'under sleeve forearm': asPath(forearm(p, 'under', t), p['UF']),
    'under sleeve hem': asPath(hem(p, 'under'), p['UH']),
    'under sleeve hindarm': asPath(hindarm(p, 'under'), p['C1']),
  };
}
