/**
 * How the Vincent vest is put together: shoulder seam, side seam, centre back seam, and the
 * corner each leaves in the edge that crosses it. The scye crosses the first two; the back
 * neck crosses the third at O.
 *
 * The shoulder seam is taken at J and I′, the scye end. The side seam at H and O′: both
 * pieces start their side seams on the scye line, so the join is nearly a translation.
 * The back's side seam is ½in the longer below the waist by the brief's own instruction.
 */

import { reverseRun, startTangent } from '../../geom/path';
import type { Mat, Path, Point } from '../../geom/types';
import {
  breakAcross,
  insetCorner,
  joinSides,
  sewnFlat,
  type JoinDef,
  type JoinSide,
  type Joins,
} from '../joins';
import { flipJoinSide, flipPoint, mirrorCrossingEdges, mirrorJoinSides } from '../pieces';
import { WAISTCOAT_SEAM_ALLOWANCE } from '../waistcoatMeasures';
import {
  VINCENT_WAISTCOAT_EXAMPLE_MEASURES,
  type VincentWaistcoatMeasures,
  type VincentWaistcoatPoints,
} from './singleBreastedWaistcoat';
import { draftVincentWaistcoatPieces } from './waistcoatPieces';

export type VincentWaistcoatJoinName = 'shoulderSeam' | 'sideSeam' | 'centreBackSeam';

export interface VincentWaistcoatJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  readonly toward: Point;
  readonly lap: { readonly by: number; readonly ontoAllowance: number };
}

const A = WAISTCOAT_SEAM_ALLOWANCE;
const SEAMED = { by: 2 * A, ontoAllowance: A };
const NET = { by: 0, ontoAllowance: 0 };

export function vincentWaistcoatJoinSet(
  p: VincentWaistcoatPoints,
  edges: Readonly<Record<string, Path>>,
): Record<VincentWaistcoatJoinName, VincentWaistcoatJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`vincentWaistcoatJoinSet: no edge called ${name}`);
    return found;
  };
  const backScye = edge('back scye');
  const frontScye = edge('front scye');

  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['C'] });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['D′'] });
  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  const shoulder = joinSides({ onto: reverseRun(edge('back shoulder')), moving: reverseRun(edge('forepart shoulder')) });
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
      toward: p['C'],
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
      toward: p['C'],
      lap: SEAMED,
    },
    centreBackSeam: {
      sides: (() => {
        const withCorner = cornerOf({ ...spine.onto, body: p['I'] }, edge('back neck'), NET.by, 0);
        return { onto: withCorner, moving: withCorner };
      })(),
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      toward: p['I'],
      lap: NET,
    },
  };
}

export function sewnAlong(join: VincentWaistcoatJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/** The corner left in the crossing edge at each join, in degrees. */
export function vincentWaistcoatBreaks(
  m: VincentWaistcoatMeasures = VINCENT_WAISTCOAT_EXAMPLE_MEASURES,
): Record<VincentWaistcoatJoinName, number> {
  const { points, edges } = draftVincentWaistcoatPieces(m);
  const set = vincentWaistcoatJoinSet(points, edges);
  const out = {} as Record<VincentWaistcoatJoinName, number>;
  for (const [name, join] of Object.entries(set) as [VincentWaistcoatJoinName, VincentWaistcoatJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

export function vincentWaistcoatJoins(m: VincentWaistcoatMeasures = VINCENT_WAISTCOAT_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftVincentWaistcoatPieces(m);
  const set = vincentWaistcoatJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [VincentWaistcoatJoinName, VincentWaistcoatJoin][]) {
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: VincentWaistcoatJoin): JoinDef {
  return {
    onto: { pieceLabel: join.onto, side: flipJoinSide(join.sides.onto) },
    moving: { pieceLabel: join.moving, side: flipJoinSide(join.sides.moving) },
    crossingEdge: join.crossingEdge,
    breakDeg: breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join)),
    overlap: { by: join.lap.by, ontoAllowance: join.lap.ontoAllowance, toward: flipPoint(join.toward) },
  };
}
