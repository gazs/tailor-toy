/**
 * The Müller one-pleat draft's seat seam — its instance of `seatSeam.ts`.
 *
 * That file has the argument for why this is **one curve and not two**, and the
 * machinery for opening the two pieces out flat along the inseam. Müller states
 * the same requirement as its own checking step — *"Join the front and back
 * trouser patterns at the inseam and check the seam transition at the crotch
 * line. Blend the seam transition if necessary"* (p. 19) — and building the
 * whole rise as one curve in sewn space is that check passed by construction,
 * with nothing left to blend.
 *
 * The run, from the back waist down through the fork and up to the front waist:
 *
 *     bCbTop → (straight down the centre back) → bBcw → (the back crotch curve)
 *     → (bFork ≡ fork) → (the "shallow curve for sufficient comfort")
 *     → cfCrotch → (straight up the centre front) → cfWaist
 *
 * Two stretches are ruled rather than faired, and both are the book's: the
 * centre back above bBcw is "the perpendicular line" squared up from the back
 * crotch width, and the centre front above cfCrotch is the straight C.F. drawn
 * from the hipline to the waistline.
 *
 * One thing is genuinely different from the English drafts: **the two inseams
 * are deliberately unequal** — the back is drafted 0.7 shorter ("Transfer the
 * front inseam length minus 0.7 cm") and the make stretches it on. The sewn
 * transform aligns the two forks (the corner is the corner), and the 0.7 of
 * ease lives along the seam where it belongs, so nothing here changes.
 */

import { apply, applyToPath, applyToVector } from '../../geom/mat';
import type { JoinEdges } from '../joins';
import type { Segment } from '../../geom/types';
import { shapeBetween } from '../../geom/shaper';
import { copy, normalize, sub } from '../../geom/vec';
import { along } from '../bookGeometry';
import { endTangent } from '../../geom/path';
import { openedFlat, type SeamFigure, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { OnePleatTrouserPoints } from './onePleatTrousers';

/**
 * Where the front crotch curve leaves the straight centre front: this far up
 * the C.F. from the cfCrotch mitre corner.
 *
 * "Extend the centre front line to the slanted line" builds a corner at
 * cfCrotch, and the "shallow curve for sufficient comfort" rounds it — the
 * seam never touches the corner. The whole curve is **one clothoid** from the
 * fork (leaving square across the inseam) to this point (arriving along the
 * C.F.): its tangents straddle the chord, so it bends one way with monotone
 * curvature — no inflection possible, which is what "a smooth curve" means and
 * what the comb confirms. Built that way it reproduces the drawn seam to
 * 0.2 cm mean, *including* the stretch where the drawn seam hugs the slanted
 * guideline — the guideline is the draughtsman's aid, and the fair curve is
 * the result. The 2.5 is READ off the fig. 5 raster (the drawn seam rejoins
 * the C.F. 2.5 above the corner). Run through the corner, the seam is wrong
 * (the tailor's check); two cubics butted mid-curve wobble on the comb.
 */
const CROTCH_ROUND_UP_CF = 2.5;

/**
 * The back crotch curve's one interior landmark — where it crosses the crotch
 * line — and the slope it crosses at, both READ off the Pattern Adaptation
 * chapter's **vector** back figure (book p. 22): the seam runs dead straight
 * from the CB top to the Bcw foot (confirming the structure here), turns hard,
 * crosses the crotch line about 6.5 before the fork falling at roughly 0.4
 * per 1 along, and flattens into the fork. "Draw the crotch line as shown in
 * the illustration" — the illustration is the only statement of this shape,
 * and the vector one is exact. Two clothoids through this landmark keep the
 * curvature fair, where a four-knot cubic fit jumps 0 to 15 at an interior
 * knot on the comb.
 */
const BACK_CROTCH_LINE_CROSS_BEFORE_FORK = 6.5;
const BACK_CROSS_FALL = 0.4;

/**
 * The three figures this seam's shape hangs off, offered for sweeping by
 * the Compare page.
 *
 * All three are filed **read**, off the Pattern Adaptation chapter's vector
 * figures — so moving one is arguing with the drawing rather than closing a
 * gap the book left, and the panel says as much. They are declared anyway
 * because sweeping a read figure is how its sensitivity is seen: a shape that
 * barely moves over the range the raster could support is a shape the reading
 * has pinned, and one that swings is a reading worth re-measuring.
 *
 * Shared by all four German chapters, which take this builder unchanged.
 */
export const ONE_PLEAT_SEAT_SEAM_FIGURES: readonly SeamFigure[] = [
  {
    key: 'crotchRoundUpCf',
    label: 'the seam rejoins the C.F. above the corner',
    value: CROTCH_ROUND_UP_CF,
    min: 0.5,
    max: 6,
    step: 0.1,
    unit: 'cm',
    basis: 'read',
    why: 'Read off the fig. 5 raster: the drawn seam rejoins the centre front 2.5 above the mitre corner, which it never touches. Lowering it runs the seam at the corner, which the tailor rules out.',
  },
  {
    key: 'backCrossBeforeFork',
    label: 'the back seam crosses the crotch line, before the fork',
    value: BACK_CROTCH_LINE_CROSS_BEFORE_FORK,
    min: 3,
    max: 10,
    step: 0.1,
    unit: 'cm',
    basis: 'read',
    why: 'The one interior landmark of the back crotch curve, read off the vector back figure. It lets two clothoids draw the curve, where a four-knot fit jumps 0 to 15 in curvature at an interior knot.',
  },
  {
    key: 'backCrossFall',
    label: 'its slope there, falling per 1 along',
    value: BACK_CROSS_FALL,
    min: 0,
    max: 1,
    step: 0.05,
    unit: 'x',
    basis: 'read',
    why: 'The bearing the drawn seam crosses the crotch line on, read off the same vector figure. It sets how hard the seam turns under the seat above the crossing, and how flat it runs into the fork below it.',
  },
];

/**
 * How the fork crossing direction is chosen: it is not.
 *
 * The English drafts cross their forks square, and the shared `forkTangent`
 * encodes that; but square is those books' drawing, not the machinery's
 * requirement — the join is smooth so long as **both halves share one
 * direction**. Müller's drawn seam crosses off square, and pinning square
 * here forces the underside's last stretch into a small S right at the fork
 * (both tangents land on one side of the chord). Pinning the drawn slope
 * instead leaves a degree the solver cannot close without the same S.
 *
 * So the direction is **derived, not stated**: the underside's run into the
 * fork ends `flat` — curvature dying to nothing, direction free — and
 * whatever bearing that fair curve naturally arrives on becomes the shared
 * crossing the topside departs along. The fork is 0° by construction, both
 * halves are single-bow to the very edge, and the result reproduces the
 * vector figure's own arrival (drawn: falling ≈0.11 per 1, about 6° past
 * square). The book's "blend the seam transition if necessary" is this
 * crossing, blended as drawn.
 */

/**
 * The points the seat seam is built from — a subset of the draft's, named so
 * the block's other chapters (whose crotch is this same construction under the
 * same ids) can pass their own points structurally. `blockPieces.ts` is what
 * hands this builder to them.
 */
export type MullerSeatSeamPoints = Pick<
  OnePleatTrouserPoints,
  'fork' | 'bFork' | 'crotch' | 'bCbTop' | 'bBcw' | 'cfWaist' | 'cfCrotch'
>;

/**
 * Build both halves of the one-pleat seat seam.
 *
 * `faired` gives one segment per span, so the fork lands exactly on a segment
 * boundary and splitting there needs no subdivision at all.
 */
export function buildOnePleatSeatSeam(
  p: MullerSeatSeamPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): SeatSeam {
  const roundUpCf = tuning['crotchRoundUpCf'] ?? CROTCH_ROUND_UP_CF;
  const crossBeforeFork = tuning['backCrossBeforeFork'] ?? BACK_CROTCH_LINE_CROSS_BEFORE_FORK;
  const crossFall = tuning['backCrossFall'] ?? BACK_CROSS_FALL;
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p['fork']; // === apply(sewn, p['bFork']), the corners butted

  // The back first, because its fair arrival at the fork *defines* the
  // crossing direction (see the note above). In sewn space: straight down the
  // centre back from the waist to the back-crotch-width mark, then the back
  // crotch curve — "Draw the crotch line as shown in the illustration" —
  // through the crossing landmark the drawn seam passes. A free two-point
  // fair here bows a centimeter below the drawn seam.
  const sTop = apply(sewn, p['bCbTop']);
  const sBcw = apply(sewn, p['bBcw']);
  const downTheCb = normalize(sub(sBcw, sTop));
  const crotchCross = apply(sewn, {
    x: p['bFork'].x - crossBeforeFork,
    y: p['crotch'].y,
  });
  // The drawn slope at the crossing, said in draft space and carried through
  // the sewn transform with the point it belongs to.
  const crossDir = applyToVector(sewn, normalize({ x: 1, y: -crossFall }));
  const intoFork = shapeBetween(crotchCross, fork, [
    { kind: 'tangent', end: 'start', dir: crossDir },
    // Flat, direction free: the curve straightens out and arrives on
    // whatever bearing is fair. That bearing becomes the shared crossing.
    { kind: 'flat', end: 'end' },
  ]);
  const undersideSegments: Segment[] = [
    { kind: 'line', to: copy(sBcw) },
    // The turn under the seat: one clothoid from the centre back's own
    // direction round to the crossing slope — tight at the top, easing out,
    // one sign of bend.
    ...shapeBetween(sBcw, crotchCross, [
      { kind: 'tangent', end: 'start', dir: downTheCb },
      { kind: 'tangent', end: 'end', dir: crossDir },
    ]).segments,
    // The run into the fork: nearly straight, flattening, dead flat at the
    // edge — single-bow the whole way.
    ...intoFork.segments,
  ];

  // The shared crossing direction: the bearing the underside's fair curve
  // actually arrives on.
  const acrossTheFork = endTangent(crotchCross, intoFork.segments);

  // The front: from the fork the seam rounds the cfCrotch mitre corner and
  // continues dead straight up the C.F. through cfHip to the waist. cfCrotch
  // itself is a construction corner the seam never touches.
  const upTheCf = normalize(sub(p['cfWaist'], p['cfCrotch']));
  const onCf = along(p['cfCrotch'], p['cfWaist'], roundUpCf);
  const topsideSegments: Segment[] = [
    // One clothoid, fork to the C.F.: departing along the shared crossing at
    // one end, along the centre front at the other, one sign of bend the
    // whole way — see CROTCH_ROUND_UP_CF for why one curve is both fair and
    // the drawing's.
    ...shapeBetween(fork, onCf, [
      { kind: 'tangent', end: 'start', dir: acrossTheFork },
      { kind: 'tangent', end: 'end', dir: upTheCf },
    ]).segments,
    { kind: 'line', to: copy(p['cfWaist']) },
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs bCbTop → bBcw → bFork.
    underside: applyToPath(unsewn, { start: copy(sTop), segments: undersideSegments }),
    sewn,
  };
}
