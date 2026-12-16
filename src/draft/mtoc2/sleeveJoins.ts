/**
 * How the ladies' sleeve is put together: the **forearm seam** and the **hindarm seam**,
 * and the head that crosses both of them.
 *
 * The sleeve's own armhole is the top sleeve's head, the under-half's scye and two seams,
 * so the hole it presents to the coat is one fair curve only if it is fair across both
 * stitchings. That is what these two joins report, and it is the one thing about the
 * drawing that cannot be checked flat. The Tailor & Cutter's sleeve is built on the same
 * argument (`tailorAndCutter/sleeveJoins.ts`), in the tailor's words on Vol. I's: *"it
 * should be a continous shape when sewn up."*
 *
 * Every edge carries a ¼in seam and the under scye runs notch to notch, so the landings
 * are Vol. I's, in the tailor's words on that sleeve: *"point 7 and point 19 are on top of
 * each other. they are sewn at the usual 1/4" distance. this means that when you are
 * visualising this being pressed open, the curve continues on the underarm from S19, not
 * 19."* Here 10 lands on UTS and 5 on 5US, and the lap is the top's alone — its head runs
 * out to its cut corners where the under's is drawn from the notches — measured as what
 * the ¼in step reaches square to the seam at the plate's 39°, 0.155in. The under
 * scye takes both of its ends from the top head carried across the seams, so both breaks
 * should read zero.
 */

import { reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { breakAcross, joinSides, sewnFlat, type JoinDef, type JoinSide, type Joins } from '../joins';
import { flipJoinSide, flipPoint } from '../pieces';
import { draftLadiesSleevePieces } from './sleevePieces';

/** How far the step reaches square to the under half's seam — the lap, all of it the top's. */
function lapAcross(corner: Point, apex: Point, alongSeam: Point): number {
  const n = Math.hypot(alongSeam.x, alongSeam.y);
  return Math.abs(((apex.x - corner.x) * -alongSeam.y + (apex.y - corner.y) * alongSeam.x) / n);
}
import { LADIES_SLEEVE_EXAMPLE_MEASURES, type LadiesSleeveMeasures } from './sleeveMeasures';

export type LadiesSleeveJoinName = 'forearmSeam' | 'hindarmSeam';

export function ladiesSleeveJoinSet(m: LadiesSleeveMeasures = LADIES_SLEEVE_EXAMPLE_MEASURES): {
  readonly joins: Joins;
  readonly breaks: Record<LadiesSleeveJoinName, number>;
} {
  const { points: p, edges } = draftLadiesSleevePieces(m);
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`ladiesSleeveJoinSet: no edge called ${name}`);
    return found;
  };

  const head = edge('top sleeve head'); // 5 → 10
  const scye = edge('under sleeve scye'); // UT → 5U

  // A landmark inside each half, off both seams: halfway across the piece at the elbow.
  const inTheTop: Point = { x: p['3'].x, y: (p['3'].y + p['12'].y) / 2 };
  const inTheUnder: Point = { x: p['3X'].x, y: (p['3X'].y + p['12U'].y) / 2 };

  // Walked FROM the corner each join is taken at.
  const forearm = joinSides({ onto: edge('top sleeve forearm'), moving: edge('under sleeve forearm') });
  const hindarm = joinSides({
    onto: reverseRun(edge('top sleeve hindarm')),
    moving: reverseRun(edge('under sleeve hindarm')),
  });

  // Round the sleeve's armhole one way: at the forearm seam the top's head arrives at 5
  // (walked 10 → 5) and the under's scye leaves 5U (walked 5U → UT); at the hindarm seam
  // the top's head arrives at 10 and the under's scye leaves UT.
  const crossing = {
    forearm: { arriving: reverseRun(head), leaving: reverseRun(scye) },
    hindarm: { arriving: head, leaving: scye },
  };

  const def = (
    sides: { onto: JoinSide; moving: JoinSide },
    cross: { arriving: Path; leaving: Path },
    lands: { onto: Point; moving: Point },
    lap: number,
  ): JoinDef => {
    const onto: JoinSide = { ...sides.onto, body: inTheTop, inset: lands.onto };
    const moving: JoinSide = { ...sides.moving, body: inTheUnder, inset: lands.moving };
    return {
      onto: { pieceLabel: 'topsleeve', side: flipJoinSide(onto) },
      moving: { pieceLabel: 'undersleeve', side: flipJoinSide(moving) },
      crossingEdge: 'the sleeve head crosses here',
      overlap: { by: lap, ontoAllowance: lap, toward: flipPoint(inTheTop) },
      breakDeg: breakAcross(cross.arriving, cross.leaving, sewnFlat(onto, moving)),
    };
  };

  // The top's cut corners land on the under's notch apexes. The lap is what the step
  // reaches square to the seam — 0.155in on a ¼in step laid at 39°, all of it the top's —
  // as `tailorAndCutter/sleeveJoins.ts#lapAcross` measures the same V.
  const forearmSeam = def(forearm, crossing.forearm, { onto: p['5'], moving: p['5US'] }, lapAcross(p['5U'], p['5US'], forearm.moving.along));
  const hindarmSeam = def(hindarm, crossing.hindarm, { onto: p['10'], moving: p['UTS'] }, lapAcross(p['UT'], p['UTS'], hindarm.moving.along));
  return {
    joins: { forearmSeam, hindarmSeam },
    breaks: { forearmSeam: forearmSeam.breakDeg!, hindarmSeam: hindarmSeam.breakDeg! },
  };
}

export function ladiesSleeveJoins(m: LadiesSleeveMeasures = LADIES_SLEEVE_EXAMPLE_MEASURES): Joins {
  return ladiesSleeveJoinSet(m).joins;
}
