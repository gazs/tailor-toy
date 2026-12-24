/**
 * How the Vincent lounge goes together: the **shoulder seam**, the **side seam** and the
 * **centre back seam**, and the corner each leaves in the edge that crosses it.
 *
 * The armhole crosses two of them. Both scyes end at SS with no step between them, so the
 * side seam is crossed edge to edge like the shoulder, and the front scye takes its two
 * end directions across both seams from the back scye (`loungeJacketSeams.ts#frontScye`) —
 * what this file measures is that it did. The centre back is a mirror join, crossed by the
 * back neck at O.
 */

import { reverseRun, startTangent } from '../../geom/path';
import type { Mat, Path, Point } from '../../geom/types';
import { breakAcross, insetCorner, joinSides, sewnFlat, type JoinDef, type JoinOverlap, type JoinSide, type Joins } from '../joins';
import { flipJoinSide, flipPoint, mirrorCrossingEdges, mirrorJoinSides } from '../pieces';
import { JACKET_SEAM_ALLOWANCE } from '../jacketMeasures';
import { VINCENT_LOUNGE_EXAMPLE_MEASURES, type VincentLoungeMeasures } from './loungeMeasures';
import { draftVincentJacketPieces } from './loungeJacketPieces';
import type { VincentJacketPoints } from './loungeJacket';

export type VincentJacketJoinName = 'shoulderSeam' | 'sideSeam' | 'centreBackSeam';

export interface VincentJacketJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  readonly toward: Point;
  readonly lap: { readonly by: number; readonly ontoAllowance: number };
}

const A = JACKET_SEAM_ALLOWANCE;

/** Every seam here carries ¼in on both sides, the centre back included. */
const SEAMED = { by: 2 * A, ontoAllowance: A };

export function vincentJacketJoinSet(
  p: VincentJacketPoints,
  edges: Readonly<Record<string, Path>>,
): Record<VincentJacketJoinName, VincentJacketJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`vincentJacketJoinSet: no edge called ${name}`);
    return found;
  };
  const backScye = edge('back scye');
  const frontScye = edge('front scye');
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['9'] });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['20.5'] });
  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  // Both shoulder edges walked from the scye end; the back is drafted `shoulderEase` longer.
  const shoulder = joinSides({ onto: reverseRun(edge('back shoulder')), moving: reverseRun(edge('forepart shoulder')) });
  // Both side seams start at SS, where both scyes end.
  const side = joinSides({ onto: edge('back side seam'), moving: edge('forepart side seam') });
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));

  return {
    shoulderSeam: {
      sides: {
        onto: cornerOf(inTheBack(shoulder.onto), backScye, A, A),
        moving: cornerOf(inTheForepart(shoulder.moving), frontScye, A, A),
      },
      crossing: { arriving: reverseRun(backScye), leaving: frontScye },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['9'],
      lap: SEAMED,
    },
    sideSeam: {
      sides: {
        onto: cornerOf(inTheBack(side.onto), reverseRun(backScye), A, A),
        moving: cornerOf(inTheForepart(side.moving), reverseRun(frontScye), A, A),
      },
      crossing: { arriving: backScye, leaving: reverseRun(frontScye) },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['9'],
      lap: SEAMED,
    },
    centreBackSeam: {
      sides: (() => {
        const withCorner = cornerOf({ ...spine.onto, body: p['7.5'] }, edge('back neck'), A, 0);
        return { onto: withCorner, moving: withCorner };
      })(),
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      toward: p['7.5'],
      lap: SEAMED,
    },
  };
}

/** The transform that lays this join's moving piece against the staying one, in drafting space. */
export function sewnAlong(join: VincentJacketJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/** The corner left in the crossing edge at each join, in degrees. */
export function vincentJacketBreaks(m: VincentLoungeMeasures = VINCENT_LOUNGE_EXAMPLE_MEASURES): Record<VincentJacketJoinName, number> {
  const { points, edges } = draftVincentJacketPieces(m);
  const set = vincentJacketJoinSet(points, edges);
  const out = {} as Record<VincentJacketJoinName, number>;
  for (const [name, join] of Object.entries(set) as [VincentJacketJoinName, VincentJacketJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/**
 * The joins in the space the finished pieces are handed back in — y down.
 *
 * **The side seam is not handed over**, as First Course's and MTOC's are not. The armhole
 * crosses it at SS on one direction, and that puts the forepart's corner there at about 25°
 * against the back's 155°: the forepart's sewing corner — its side-seam stitching meeting
 * its armhole stitching — falls 1.1in down the seam from SS, the back's 0.02in. Laid on each
 * other, the forepart slides 1.1in up the seam, which `test/draft/allowances.test.ts` reads
 * as lapping away from the back, and its nearest-vertex probe finds the wrong mitre. The
 * join stays in `vincentJacketJoinSet`, where `coatCatalog.ts` measures the armhole across
 * it, and `draft:table` prints it.
 */
export function vincentJacketJoins(m: VincentLoungeMeasures = VINCENT_LOUNGE_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftVincentJacketPieces(m);
  const set = vincentJacketJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [VincentJacketJoinName, VincentJacketJoin][]) {
    if (name === 'sideSeam') continue;
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: VincentJacketJoin): JoinDef {
  const overlap: JoinOverlap = { by: join.lap.by, ontoAllowance: join.lap.ontoAllowance, toward: flipPoint(join.toward) };
  return {
    onto: { pieceLabel: join.onto, side: flipJoinSide(join.sides.onto) },
    moving: { pieceLabel: join.moving, side: flipJoinSide(join.sides.moving) },
    crossingEdge: join.crossingEdge,
    breakDeg: breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join)),
    overlap,
  };
}
