/**
 * How the No. 1 Dress Jacket is put together — four joins, in the names every three-piece
 * coat here uses:
 *
 *   `shoulderSeam`     back to forepart, taken at 11 / 25, where the armhole crosses
 *   `sideSeam`         back to side body: **the patrol seam**, 12 / X down to 15. The
 *                      armhole crosses it at the top
 *   `sidePanelSeam`    side body to forepart: the page's *"side-seams"*, from 17. The
 *                      armhole crosses it at the two steps
 *   `centreBackSeam`   the back to its own reflection — a FOLD here, *"laid on the crease
 *                      edge of the material"*, so net; the back neck crosses it at 0
 *
 * Every edge but the fold carries ¼in, so the sewn pieces lap by two.
 */

import { reverseRun, startTangent } from '../../geom/path';
import type { Mat, Path, Point } from '../../geom/types';
import { breakAcross, insetCorner, joinSides, sewnFlat, type JoinDef, type JoinOverlap, type JoinSide, type Joins } from '../joins';
import { halfway } from '../bookGeometry';
import { flipJoinSide, flipPoint, mirrorCrossingEdges, mirrorJoinSides } from '../pieces';
import { JACKET_SEAM_ALLOWANCE } from '../jacketMeasures';
import { NO1_DRESS_EXAMPLE_MEASURES, type UniformJacketMeasures } from './uniformMeasures';
import { draftNo1DressPieces } from './no1DressJacketPieces';
import type { No1DressPoints } from './no1DressJacket';

export type No1DressJoinName = 'shoulderSeam' | 'sideSeam' | 'sidePanelSeam' | 'centreBackSeam';

export interface No1DressJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  readonly toward: Point;
  readonly lap: { readonly by: number; readonly ontoAllowance: number };
}

const A = JACKET_SEAM_ALLOWANCE;
const SEAMED = { by: 2 * A, ontoAllowance: A };
const NET = { by: 0, ontoAllowance: 0 };

export function no1DressJoinSet(p: No1DressPoints, edges: Readonly<Record<string, Path>>): Record<No1DressJoinName, No1DressJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`no1DressJoinSet: no edge called ${name}`);
    return found;
  };
  const backScye = edge('back scye');
  const sidebodyScye = edge('sidebody scye');
  const frontScye = edge('front scye');

  // Line 1, between the centre back and 9: inside the back and ABOVE the patrol seam's first
  // two inches, which run nearly level from 12. A landmark lower down lies on the side
  // body's side of that chord and would read the two pieces as stacked.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: halfway(p['1'], p['9']) });
  const inTheSidebody = (side: JoinSide): JoinSide => ({ ...side, body: halfway(p['28'], p['N']) });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['22'] });

  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  const shoulder = joinSides({ onto: reverseRun(edge('back shoulder')), moving: reverseRun(edge('forepart shoulder')) });
  const patrol = joinSides({ onto: edge('back patrol seam'), moving: reverseRun(edge('sidebody patrol seam')) });
  const side = joinSides({ onto: edge('sidebody side seam'), moving: edge('forepart side seam') });
  const fold = mirrorJoinSides(reverseRun(edge('centre back fold')));

  return {
    shoulderSeam: {
      sides: {
        onto: cornerOf(inTheBack(shoulder.onto), backScye, A, A),
        moving: cornerOf(inTheForepart(shoulder.moving), frontScye, A, A),
      },
      crossing: { arriving: reverseRun(backScye), leaving: frontScye },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the armhole crosses here',
      toward: halfway(p['2'], p['13']),
      lap: SEAMED,
    },
    sideSeam: {
      sides: {
        onto: cornerOf(inTheBack(patrol.onto), reverseRun(backScye), A, A),
        moving: cornerOf(inTheSidebody(patrol.moving), sidebodyScye, A, A),
      },
      crossing: { arriving: backScye, leaving: sidebodyScye },
      onto: 'back',
      moving: 'sidebody',
      crossingEdge: 'the armhole crosses here',
      toward: halfway(p['2'], p['13']),
      lap: SEAMED,
    },
    sidePanelSeam: {
      sides: {
        // The crossing edge at the top of the side seam is the step on each piece: the
        // armhole ends a step short of the seam, and the jog is the seam's allowance. The
        // step is net, so the corner is a seam in from the side seam and none from it.
        onto: cornerOf(inTheSidebody(side.onto), reverseRun(edge('sidebody step')), A, 0),
        moving: cornerOf(inTheForepart(side.moving), reverseRun(edge('forepart step')), A, 0),
      },
      crossing: { arriving: sidebodyScye, leaving: reverseRun(frontScye) },
      onto: 'sidebody',
      moving: 'forepart',
      crossingEdge: 'the armhole crosses here',
      toward: halfway(p['28'], p['N']),
      lap: SEAMED,
    },
    centreBackSeam: {
      sides: (() => {
        const withCorner = cornerOf({ ...fold.onto, body: p['13'] }, edge('back neck'), 0, A);
        return { onto: withCorner, moving: withCorner };
      })(),
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      toward: p['13'],
      lap: NET,
    },
  };
}

export function sewnAlong(join: No1DressJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/** The corner left in the crossing edge at each join, in degrees. */
export function no1DressBreaks(m: UniformJacketMeasures = NO1_DRESS_EXAMPLE_MEASURES): Record<No1DressJoinName, number> {
  const { points, edges } = draftNo1DressPieces(m);
  const set = no1DressJoinSet(points, edges);
  const out = {} as Record<No1DressJoinName, number>;
  for (const [name, join] of Object.entries(set) as [No1DressJoinName, No1DressJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/**
 * The joins in the space the finished pieces are handed back in — y down.
 *
 * **The patrol seam is withheld**, as Vol. I's lounge and the panel jacket withhold their
 * side seams. `test/draft/allowances.test.ts` tells which side of a seam each piece lies on
 * from the seam's first two inches and the pieces' centroids, and a patrol back defeats
 * that from either end: from 12 the seam runs nearly level back over the back, and from 15
 * its line produced upward passes inside the back's centroid, the back being 8in wide at
 * the top and 2½ at the waist. The join itself is sound — `no1DressJoinSet` builds it with
 * a body landmark each side, the armhole crosses it at 0°, and `coatAnatomy.test.ts` holds
 * that through the catalog.
 */
export function no1DressJoins(m: UniformJacketMeasures = NO1_DRESS_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftNo1DressPieces(m);
  const set = no1DressJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [No1DressJoinName, No1DressJoin][]) {
    if (name === 'sideSeam') continue;
    const overlap: JoinOverlap = { by: join.lap.by, ontoAllowance: join.lap.ontoAllowance, toward: flipPoint(join.toward) };
    const def: JoinDef = {
      onto: { pieceLabel: join.onto, side: flipJoinSide(join.sides.onto) },
      moving: { pieceLabel: join.moving, side: flipJoinSide(join.sides.moving) },
      crossingEdge: join.crossingEdge,
      breakDeg: breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join)),
      overlap,
    };
    out[name] = def;
  }
  return out;
}
