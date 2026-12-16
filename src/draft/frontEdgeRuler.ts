/**
 * **The front edge's shaper**: the International School of Tailoring's *Front Edge Curve*,
 * laid on a draft the way a cutter lays a shaper on cloth. The tailor: *"use this shaper
 * for front edge."* Its geometry and what it is worth are in
 * `docs/sources/shapers/front-edge/README.md`.
 *
 * **Placed, not fitted.** Its straight part is laid on the plumb front edge and its end on
 * the hem line: a slide, with no turning and no scaling, because a shaper is a piece of
 * card. Two lines the draft states fix it, and where the round begins and where it meets
 * the hem fall out of the ruler's own geometry. Handing its drawing to the curve solver as
 * a profile instead, the way `seatRuler.ts` does, swings the edge outside the front of the
 * coat; the README has the numbers.
 *
 * Front toward +x, as every English forepart here is drafted: the ruler runs back (−x)
 * and down from its top.
 */

import curve from '../../docs/sources/shapers/front-edge/curve.json';
import type { Point, Segment } from '../geom/types';

/** The ruler's working edge, top of the front edge to the hem. Inches, y up, start at the origin. */
export const FRONT_EDGE_CURVE: readonly { c1: Point; c2: Point; to: Point }[] = curve.topEndFirst.cubics.map(
  (seg) => ({
    c1: { x: (seg.c1 as number[])[0]!, y: (seg.c1 as number[])[1]! },
    c2: { x: (seg.c2 as number[])[0]!, y: (seg.c2 as number[])[1]! },
    to: { x: (seg.to as number[])[0]!, y: (seg.to as number[])[1]! },
  }),
);

/**
 * Where the ruler's hem end sits from its top end: 4.966in back, 9.813in down. This is
 * what places it — with the top on the plumb front edge, the end is on the vertical this
 * far behind it, and where that vertical meets the hem line fixes both ends.
 */
export const FRONT_EDGE_REACH: Point = { ...FRONT_EDGE_CURVE[FRONT_EDGE_CURVE.length - 1]!.to };

/** The ruler's own measurements, for reading tables and tests. */
export const FRONT_EDGE_RULER = {
  lengthIn: curve.measured.curveLength_in,
  turnDeg: Math.abs(curve.measured.turning_deg),
  tightestRadiusIn: curve.measured.tightestRadius_in,
} as const;

/** The ruler's curve as segments, its top end laid at `top`: a pure translation. */
export function placeFrontEdge(top: Point): Segment[] {
  return FRONT_EDGE_CURVE.map((seg) => ({
    kind: 'cubic' as const,
    c1: { x: top.x + seg.c1.x, y: top.y + seg.c1.y },
    c2: { x: top.x + seg.c2.x, y: top.y + seg.c2.y },
    to: { x: top.x + seg.to.x, y: top.y + seg.to.y },
  }));
}
