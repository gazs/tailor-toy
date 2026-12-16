/**
 * The fishtail back that CPG's Diagrams 1 and 2 share, in one place.
 *
 * The two drafts draw the same feature with the same point numerals — the straight
 * tail 22 to 27, the sweep diving under the 22–25 line at 28 and settling onto the
 * side-seam corner at 25, and the double-ended fish dart 28–29–30 — so it lives here
 * once: a correction to two copies quietly reaches only one of them.
 *
 * **What stays per-draft, deliberately:**
 *
 *  - **every figure** — the hollow at 28 (¼in guessed on Diagram 1, ½in stated on
 *    Diagram 2, an open question in reading-doc §8), the tail's 1½in against 2in,
 *    the dart's 4½in — all live in each draft's own point table, where the book's
 *    words are;
 *  - **the direction the top edge arrives at its corner**, which is the genuine
 *    difference between the two: Diagram 1's top edge is a straight line, so its
 *    chord is its direction; Diagram 2's is a curve squared to the fly seam, so
 *    the tangent must be read off the run (`endTangent`), which lands about 1.8°
 *    flatter than the chord. The caller computes it and passes it in.
 *
 * The point ids are fixed rather than parameters because they are not an accident:
 * Diagram 2 reuses Diagram 1's numerals for these roles on purpose, and a draft
 * whose fishtail is numbered differently (MTOC's plain-top, with its C–F–G–H) is
 * a different construction, not this one with other names.
 */

import type { Path, Point, Segment } from '../../geom/types';
import type { OffsetStretch } from '../../geom/offset';
import { dir, dist, scale } from '../../geom/vec';
import { normalTo } from '../bookGeometry';
import type { DraftPoints } from '../engine';
import { sewnFlat, type JoinSide } from '../joins';
import { copy, dartMouth } from '../pieces';
import { buildRun, type SeamRun } from '../seams';
import { crossingDirections, TOPSIDE_WAIST_GIVE_DEG } from '../waistline';

/** The points the fishtail construction touches — the same numerals on both drafts. */
export type FishtailId = '22' | '25' | '27' | '28' | '29' | '30';

/**
 * The underside waist sweep, 27 through 28 to 25.
 *
 * One sweeping curve off the tip of the fishtail, diving under the 22–25 line at
 * 28 and settling onto the side-seam corner at 25. Flat at 27, so the tail's
 * straight edge above takes over cleanly.
 *
 * **The tangent at 28 is the 22–25 line's direction**, because that is the line 28
 * is measured off — a curve at its own extreme runs parallel to whatever it is the
 * extreme of. Pinned to the 27–25 chord instead it is 10.4° out on Diagram 1, and
 * that tilt makes the blend below unsatisfiable (`docs/mistakes.md` §2).
 *
 * **It arrives at 25 on a pinned direction, not merely flat.** That direction is
 * whatever makes the waistline carry straight on across the side seam into the
 * topside's top edge — the tailor's requirement, worked out by `waistline.ts`
 * from `arriving`, the direction the top edge actually reaches its own corner.
 * `flat` is not the same thing: it fixes the curvature at zero and leaves the angle
 * to the fitter, and this edge then meets the topside 10.6° out of true.
 */
export function fishtailWaistSweep(
  p: DraftPoints<FishtailId>,
  sideJoin: { onto: JoinSide; moving: JoinSide },
  arriving: Point,
): SeamRun<FishtailId> {
  const { leaving } = crossingDirections(
    sewnFlat(sideJoin.onto, sideJoin.moving),
    arriving,
    // Only a landmark naming which way any give would be spent, and there is none
    // to spend (`TOPSIDE_WAIST_GIVE_DEG` is 0). The chord will do for that.
    dir(p['25'], p['28']),
    TOPSIDE_WAIST_GIVE_DEG,
  );

  return buildRun(p, '27', [
    {
      kind: 'curve',
      to: '28',
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: dir(p['22'], p['25']) }],
    },
    {
      kind: 'curve',
      to: '25',
      shape: [
        { kind: 'smooth', end: 'start' },
        // Negated: `leaving` is the way the edge sets off from 25 travelling round
        // the garment, and this run reaches 25 from the other side.
        { kind: 'tangent', end: 'end', dir: scale(leaving, -dist(p['28'], p['25'])) },
      ],
      // This stretch has to inflect, and it is the documented kind that has to
      // (reading doc §4b): it leaves 28 running parallel to the 22–25 line, sits
      // below that line the whole way, and comes back onto it at 25 tangentially.
      // A bump that leaves a line and returns to it tangentially reverses which
      // way it bends on the way back — there is no way to draw it that does not.
      opts: { allowInflection: true },
    },
  ]);
}

/**
 * The underside's whole waist edge, 22 to 25: the fishtail's dead-straight back to
 * the tip at 27 — a corner, and meant to be: it is the point of the tail — then
 * the sweep. `sweep` is the draft's own 'underside waist sweep' run, so this edge
 * and the outline are built from the same segments.
 *
 * The dart is deliberately not in here. It is a lens cut out of the ring, not a
 * notch in this edge — 28 is a pinch in the outline, and the waist line itself
 * runs on through it unbroken.
 */
export function fishtailWaistEdge(p: DraftPoints<FishtailId>, sweep: { readonly segments: readonly Segment[] }): Path {
  return { start: copy(p['22']), segments: [{ kind: 'line', to: copy(p['27']) }, ...sweep.segments] };
}

/**
 * Unit direction the fish dart runs in: square to the **22–25 line**, pointing
 * into the body of the piece.
 *
 * The two lines are easy to conflate: 22–25 spans the underside's top corners and
 * is what the dart is squared to; the underside's **waistline** is the 23–24 line,
 * which is where the dart's mouth at 29 sits. They are not parallel, so squaring
 * to the wrong one tilts the dart. Which of the two perpendiculars is "into the
 * piece" gets decided by a landmark (6, well down inside it) rather than by a
 * sign, because a bare sign silently inverts if the run is ever built the other
 * way round.
 */
export function fishDartDirection(c: { p(id: '22' | '25' | '6'): Point }): Point {
  return normalTo(c.p('22'), c.p('25'), c.p('22'), c.p('6'));
}

/**
 * The dart's two widest points: half `width` either side of 29, square to the
 * dart's own axis.
 *
 * This is a **double-ended** dart — a fish. It is widest at 29, where it crosses
 * the underside waistline, and closes to nothing at *both* ends: at 28 up on the
 * waist run, and at 30 down in the body of the piece. It is not a notch cut into
 * the waist edge; it is a lens taken out of the cloth, and the waist run passes
 * through 28 without a gap in it.
 */
export function fishDartWidest(p: DraftPoints<FishtailId>, width: number): [Point, Point] {
  return dartMouth({ from: p['28'], to: p['30'] }, p['29'], width, p['27']);
}

/**
 * The dart as a ring stretch: down one side to the lower point and back up the
 * other, returning to 28. Double-ended, so it closes to nothing at 28 as well as
 * at 30, and the waist run itself is not interrupted — 28 is a pinch in the ring,
 * not a gap in the edge.
 *
 * NET, and not because a dart is sewn net: a dart is not an edge of the piece at
 * all, it is a lens taken out of the middle of it. Insetting it would draw a
 * sewing line round a shape that is already the sewing line.
 */
export function fishLensStretch(p: DraftPoints<FishtailId>, width: number): OffsetStretch {
  const [wide27, wide25] = fishDartWidest(p, width);
  return {
    segments: [
      { kind: 'line', to: copy(wide27) },
      { kind: 'line', to: copy(p['30']) },
      { kind: 'line', to: copy(wide25) },
      { kind: 'line', to: copy(p['28']) },
    ],
    by: 0,
  };
}
