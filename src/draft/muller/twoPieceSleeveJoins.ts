/**
 * How the Müller sleeve is put together: the **front sleeve seam** and the **upper
 * sleeve seam**, which are this book's names for the forearm and the hindarm, and
 * the sleeve cap that crosses both of them.
 *
 * ---------------------------------------------------------------------------
 * THE BOOK ASKS FOR THIS CHECK BY NAME, AND DRAWS IT TWICE
 * ---------------------------------------------------------------------------
 * Page 95, under *"Check the Seam Transitions"*:
 *
 *   *"Cut out the pattern pieces, join them at the seams and check the seam
 *   transitions. Adjust and blend the seam transitions if necessary."*
 *
 * and then two figures, captioned **1 Front Sleeve Seam** and **2 Upper Sleeve
 * Seam**. Each shows the two halves sewn along one seam with the word `join` at the
 * stitching and `blend` beside the cap where it crosses. The first is taken at FAN,
 * the second up by S. So these two joins are the book's own step, not a check this
 * repo invented — the same arrangement as the waistcoat's p. 67 and the coat's.
 *
 * Registered, the viewer lays the under sleeve against the upper along either seam
 * and the cap can be looked at as it will be sewn.
 *
 * ---------------------------------------------------------------------------
 * WHAT IS BEING ASSERTED
 * ---------------------------------------------------------------------------
 * The cap is not one edge. It is the **sleeve cap line** on the upper half, the
 * **lower sleeve line** on the under half, and two seams — so the armhole this
 * sleeve presents to the coat is one curve only if both seams are crossed smoothly.
 * Travel round it from the upper's back corner, over the crown, down through the
 * notch, across the front sleeve seam and away along the under's cap; then the same
 * again the other way at the back corners.
 *
 * Both edges are the drawing's own line — `twoPieceSleeveCap.ts` — so what these
 * joins report is the **figure's** transition and not a shape chosen here. The book
 * writes `blend` on both of its own diagrams, so a corner is expected rather than
 * ruled out; the number is what says how much blending, and whether it is the amount
 * the drawing itself asks for.
 *
 * ---------------------------------------------------------------------------
 * NET, SO THE CORNERS SIMPLY MEET
 * ---------------------------------------------------------------------------
 * Müller drafts every edge net, so the drafted corner *is* the sewing corner and the
 * two land on each other with nothing to slide. That is a zero rather than an
 * absence, as everywhere else in this book's drafts: worked out, and it is none.
 */

import { reverseRun, startTangent } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import {
  breakAcross,
  insetCorner,
  joinSides,
  sewnFlat,
  type JoinDef,
  type JoinSide,
  type Joins,
} from '../joins';
import { flipJoinSide, flipPoint } from '../pieces';
import { MULLER_JACKET_EXAMPLE_MEASURES, type MullerJacketMeasures } from './basicJacket';
import { draftMullerSleevePieces } from './twoPieceSleevePieces';

/** Net on every edge, so nothing laps. */
const NET = { by: 0, ontoAllowance: 0 };

/** Both joins, and the corner each leaves in the cap. */
export function mullerSleeveJoinSet(m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES): {
  readonly joins: Joins;
  readonly breaks: { readonly forearmSeam: number; readonly hindarmSeam: number };
} {
  const { points: p, edges } = draftMullerSleevePieces(m);
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`mullerSleeveJoinSet: no edge called ${name}`);
    return found;
  };

  const upperCap = edge('upper sleeve cap');
  const lowerLine = edge('lower sleeve line');

  // A landmark inside each half, off both seams — never a sign (`docs/mistakes.md`
  // §11). Halfway across each piece at the elbow is as far from the two seams as a
  // point in it gets.
  const inTheUpper: Point = { x: (p.upperFrontElbow.x + p.backFoldElbow.x) / 2, y: p.backFoldElbow.y };
  const inTheUnder: Point = { x: (p.underFrontElbow.x + p.backFoldElbow.x) / 2, y: p.backFoldElbow.y };

  const cornerOf = (side: JoinSide, body: Point, crossing: Path): JoinSide => ({
    ...side,
    body,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), NET.by, NET.by),
  });

  // Walked FROM the corner each join is taken at: the two forearm corners on the
  // biceps line, and the two back corners on the squared horizontal.
  const forearm = joinSides({
    onto: reverseRun(edge('upper sleeve forearm')),
    moving: reverseRun(edge('under sleeve forearm')),
  });
  const hindarm = joinSides({ onto: edge('upper sleeve hindarm'), moving: edge('under sleeve hindarm') });

  // Round the cap, one way of travel. At the front sleeve seam the upper's cap
  // arrives at its forearm corner and the under's leaves; at the upper sleeve seam
  // the upper's arrives at its back corner and the under's leaves from there.
  const crossing = {
    forearm: { arriving: reverseRun(upperCap), leaving: lowerLine },
    hindarm: { arriving: upperCap, leaving: reverseRun(lowerLine) },
  };

  const def = (
    sides: { onto: JoinSide; moving: JoinSide },
    cross: { arriving: Path; leaving: Path },
  ): JoinDef => {
    const onto = cornerOf(sides.onto, inTheUpper, cross.arriving);
    const moving = cornerOf(sides.moving, inTheUnder, cross.leaving);
    return {
      onto: { pieceLabel: 'topsleeve', side: flipJoinSide(onto) },
      moving: { pieceLabel: 'undersleeve', side: flipJoinSide(moving) },
      crossingEdge: 'the sleeve cap crosses here',
      overlap: { ...NET, toward: flipPoint(inTheUpper) },
      breakDeg: breakAcross(cross.arriving, cross.leaving, sewnFlat(onto, moving, { ...NET, toward: inTheUpper })),
    };
  };

  const forearmSeam = def(forearm, crossing.forearm);
  const hindarmSeam = def(hindarm, crossing.hindarm);
  return {
    joins: { forearmSeam, hindarmSeam },
    breaks: { forearmSeam: forearmSeam.breakDeg!, hindarmSeam: hindarmSeam.breakDeg! },
  };
}

export function mullerSleeveJoins(m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES): Joins {
  return mullerSleeveJoinSet(m).joins;
}
