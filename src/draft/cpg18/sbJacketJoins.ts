/**
 * Diagram 14's joins: the shoulder seam, the side seam and the centre back seam, each
 * checked where the armhole or the neck crosses it. At the side seam both pieces step
 * level into 30, so the armhole crosses it level; at the shoulder the corner the two
 * scyes make is reported, not pinned.
 */

import { reverseRun, startTangent } from '../../geom/path';
import type { Mat, Path, Point } from '../../geom/types';
import {
  breakAcross,
  insetCorner,
  joinSides,
  sewnFlat,
  type JoinDef,
  type JoinOverlap,
  type JoinSide,
  type Joins,
} from '../joins';
import { flipJoinSide, flipPoint, mirrorCrossingEdges, mirrorJoinSides } from '../pieces';
import { JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { SB_JACKET_EXAMPLE_MEASURES, type SbJacketPoints } from './sbJacket';
import { draftSbJacketPieces } from './sbJacketPieces';

export type SbJacketJoinName = 'shoulderSeam' | 'sideSeam' | 'centreBackSeam';

export interface SbJacketJoin {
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

export function sbJacketJoinSet(
  p: SbJacketPoints,
  edges: Readonly<Record<string, Path>>,
): Record<SbJacketJoinName, SbJacketJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`sbJacketJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const frontScye = edge('front scye');
  const forepartStep = edge('forepart step');
  const backStep = edge('back step');

  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['1'] });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['14'] });

  const cornerOf = (side: JoinSide, crossing: Point, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, crossing, seamBy, crossingBy),
  });
  const leavingDir = (path: Path): Point => startTangent(path.start, path.segments);

  // Taken at the scye end — 26 on the back, 28 on the forepart — because the scye is what
  // crosses there. The back is the longer by the page's ⅜in: "27 from 20 equals 10 to 26
  // less ⅜in."
  const shoulder = joinSides({
    onto: reverseRun(edge('back shoulder')),
    moving: reverseRun(edge('forepart shoulder')),
  });
  const side = joinSides({ onto: edge('back side seam'), moving: edge('forepart side seam') });
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));

  return {
    shoulderSeam: {
      sides: {
        onto: cornerOf(inTheBack(shoulder.onto), leavingDir(backScye), A, A),
        moving: cornerOf(inTheForepart(shoulder.moving), leavingDir(frontScye), A, A),
      },
      crossing: { arriving: reverseRun(backScye), leaving: frontScye },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    sideSeam: {
      sides: {
        // Each piece's armhole arrives at 30 along its own net step, level.
        onto: cornerOf(inTheBack(side.onto), leavingDir(reverseRun(backStep)), A, 0),
        // The forepart's armhole leaves 30 along its step, which is net.
        moving: cornerOf(inTheForepart(side.moving), leavingDir(reverseRun(forepartStep)), A, 0),
      },
      // Round the armhole: along the back's step to 30, across the seam, and away along
      // the forepart's.
      crossing: { arriving: backStep, leaving: reverseRun(forepartStep) },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    centreBackSeam: {
      sides: (() => {
        // Net, so the corner is 0 in from the seam and ¼in in from the neck.
        const withCorner = cornerOf({ ...spine.onto, body: p['21'] }, leavingDir(edge('back neck')), 0, A);
        return { onto: withCorner, moving: withCorner };
      })(),
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      toward: p['21'],
      lap: NET,
    },
  };
}

export function sewnAlong(join: SbJacketJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

export function sbJacketBreaks(m: JacketMeasures = SB_JACKET_EXAMPLE_MEASURES): Record<SbJacketJoinName, number> {
  const { points, edges } = draftSbJacketPieces(m);
  const set = sbJacketJoinSet(points, edges);
  const out = {} as Record<SbJacketJoinName, number>;
  for (const [name, join] of Object.entries(set) as [SbJacketJoinName, SbJacketJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

export function sbJacketJoins(m: JacketMeasures = SB_JACKET_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftSbJacketPieces(m);
  const set = sbJacketJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [SbJacketJoinName, SbJacketJoin][]) {
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: SbJacketJoin): JoinDef {
  const breakDeg = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  const overlap: JoinOverlap = {
    by: join.lap.by,
    ontoAllowance: join.lap.ontoAllowance,
    toward: flipPoint(join.toward),
  };
  return {
    onto: { pieceLabel: join.onto, side: flipJoinSide(join.sides.onto) },
    moving: { pieceLabel: join.moving, side: flipJoinSide(join.sides.moving) },
    crossingEdge: join.crossingEdge,
    breakDeg,
    overlap,
  };
}
