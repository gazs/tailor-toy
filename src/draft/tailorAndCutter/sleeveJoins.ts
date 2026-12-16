/**
 * How the Tailor & Cutter sleeve is put together: the **forearm seam** and the **hindarm
 * seam**, and the cap that crosses both of them.
 *
 * The sleeve's own armhole is not one edge. It is the top sleeve's cap, the under
 * sleeve's cap, and two seams — so the hole this sleeve presents to the coat is a fair
 * curve only if it is fair across both stitchings. That is what these two joins report,
 * and it is the one thing about the drawing that cannot be checked by measuring it flat.
 *
 * The page marks the two corners it crosses at, and marks them with figures rather than
 * with words: `1"` at the forearm, between the two drawn dots on the underarm vertical,
 * and `¾` at the hindarm, between the top sleeve's back corner and the under's. Nothing
 * else on the page is about the two halves' relation to each other.
 *
 * ---------------------------------------------------------------------------
 * WHICH POINT LANDS ON WHICH
 * ---------------------------------------------------------------------------
 * The under half's cap is drawn between its **steps** and the top half's out to its
 * corners, so the two heads are one curve at `FA` → `SUF` and at `T` → `SU`, and that pair
 * of landings is what these joins assert — `JoinSide.inset` on both sides of both, which
 * `sewnFlat` lays one exactly onto the other. It is MTOC's own arrangement at 2 → S16 and
 * 7 → S19, in the tailor's words there, and this sleeve is stepped because that one is.
 *
 * The lap is what the step reaches: the under half's cap end, measured square to the seam it
 * is sewn by. A step cut square to the seam would leave the whole quarter inch; slanted at
 * the bearing the page's own V is drawn at it leaves about four fifths of it, and the figure
 * therefore moves with the `underStepBearing` slider rather than being written down here.
 */

import { reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import {
  breakAcross,
  joinSides,
  sewnFlat,
  type JoinDef,
  type JoinSide,
  type Joins,
} from '../joins';
import { flipJoinSide, flipPoint } from '../pieces';
import { draftReeferSleevePieces } from './sleevePieces';
import { REEFER_SLEEVE_EXAMPLE_MEASURES, type ReeferSleeveMeasures } from './sleeveMeasures';

/**
 * How far the step reaches square to the seam — the lap, and all of it the top sleeve's.
 *
 * Measured on the UNDER half's own seam direction, over the chord the join lines the two up
 * on: butting the two seams turns that direction onto the top half's, so what survives the
 * lay is the step's reach square to the seam it is cut on. Measured on the top half's
 * instead, the hindarm is out by a sixtieth of an inch — the two seams do not leave their
 * corner on quite the same bearing.
 */
function lapAcross(corner: Point, capEnd: Point, alongSeam: Point): number {
  const n = Math.hypot(alongSeam.x, alongSeam.y);
  return Math.abs(((capEnd.x - corner.x) * -alongSeam.y + (capEnd.y - corner.y) * alongSeam.x) / n);
}

export type ReeferSleeveJoinName = 'forearmSeam' | 'hindarmSeam';

export function reeferSleeveJoinSet(m: ReeferSleeveMeasures = REEFER_SLEEVE_EXAMPLE_MEASURES): {
  readonly joins: Joins;
  readonly breaks: Record<ReeferSleeveJoinName, number>;
} {
  const { points: p, edges } = draftReeferSleevePieces(m);
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`reeferSleeveJoinSet: no edge called ${name}`);
    return found;
  };

  const topCap = edge('top sleeve cap');
  const underCap = edge('under sleeve cap');

  // A landmark inside each half, off both seams — never a sign. Halfway across the piece
  // at the elbow is as far from the two seams as a point in it gets.
  const inTheTop: Point = { x: p['EH'].x, y: (p['EF'].y + p['EH'].y) / 2 };
  const inTheUnder: Point = { x: p['EH'].x, y: (p['EU'].y + p['EH'].y) / 2 };

  const withBody = (side: JoinSide, body: Point, inset: Point): JoinSide => ({ ...side, body, inset });

  // Walked FROM the corner each join is taken at: the two forearm corners on the underarm
  // vertical, and the two back corners at the top of the cap.
  const forearm = joinSides({
    onto: edge('top sleeve forearm'),
    moving: edge('under sleeve forearm'),
  });
  const hindarm = joinSides({
    onto: reverseRun(edge('top sleeve hindarm')),
    moving: reverseRun(edge('under sleeve hindarm')),
  });

  // Where the two caps become one curve: the top half's corner onto the under half's STEP,
  // not onto its corner.
  const meeting = {
    forearm: { onto: p['FA'], moving: p['SUF'] },
    hindarm: { onto: p['T'], moving: p['SU'] },
  };

  // Round the sleeve's own armhole, one way of travel. At the forearm seam the top's cap
  // arrives at `FA` and the under's leaves `SUF`; at the hindarm seam the top's arrives at
  // `T` and the under's leaves `SU`. `arriving` is always the staying piece's edge and
  // `leaving` the moving one's, which is the order `breakAcross` reads them in.
  const crossing = {
    forearm: { arriving: topCap, leaving: reverseRun(underCap) },
    hindarm: { arriving: reverseRun(topCap), leaving: underCap },
  };

  const def = (
    sides: { onto: JoinSide; moving: JoinSide },
    cross: { arriving: Path; leaving: Path },
    lands: { onto: Point; moving: Point },
    lap: number,
  ): JoinDef => {
    const onto = withBody(sides.onto, inTheTop, lands.onto);
    const moving = withBody(sides.moving, inTheUnder, lands.moving);
    return {
      onto: { pieceLabel: 'topsleeve', side: flipJoinSide(onto) },
      moving: { pieceLabel: 'undersleeve', side: flipJoinSide(moving) },
      crossingEdge: 'the sleeve cap crosses here',
      overlap: { by: lap, ontoAllowance: lap, toward: flipPoint(inTheTop) },
      breakDeg: breakAcross(cross.arriving, cross.leaving, sewnFlat(onto, moving)),
    };
  };

  const forearmSeam = def(forearm, crossing.forearm, meeting.forearm, lapAcross(p['UF'], p['SUF'], forearm.moving.along));
  const hindarmSeam = def(hindarm, crossing.hindarm, meeting.hindarm, lapAcross(p['U'], p['SU'], hindarm.moving.along));
  return {
    joins: { forearmSeam, hindarmSeam },
    breaks: { forearmSeam: forearmSeam.breakDeg!, hindarmSeam: hindarmSeam.breakDeg! },
  };
}

export function reeferSleeveJoins(m: ReeferSleeveMeasures = REEFER_SLEEVE_EXAMPLE_MEASURES): Joins {
  return reeferSleeveJoinSet(m).joins;
}
