/**
 * The SRJM jacket's joins: shoulder, side seam (back to sidebody), side panel seam
 * (sidebody to forepart) and the centre back, which is a fold on the tailor's reading
 * of *"back seam"* as net and is registered for the neck's squareness at 0.
 *
 * The pattern is LAB's (`lab/loungeJacketJoins.ts`), with two differences worth stating:
 * at 18 the two side seams share their top corner outright — the back's armhole arrives
 * there and the sidebody's leaves from the far end of a single ⅜in step — so the
 * crossing edge at the side seam is the armhole on one side and the net step on the
 * other. The armhole's direction is
 * carried across the shoulder and the side panel seam in `jacketSeams.ts`, so those two
 * corners are zero by construction; at the side seam the ink draws a corner and it is
 * reported, not hidden.
 */

import { reverseRun, startTangent } from '../../geom/path';
import { halfway } from '../bookGeometry';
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
import { SRJM_JACKET_EXAMPLE_MEASURES, SRJM_SEAM_ALLOWANCE, type SrjmJacketMeasures } from './srjmMeasures';
import { draftSrjmJacketPieces } from './jacketPieces';
import type { SrjmJacketPoints } from './jacket';

export type SrjmJacketJoinName = 'shoulderSeam' | 'sideSeam' | 'sidePanelSeam' | 'centreBackSeam';

export interface SrjmJacketJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  readonly toward: Point;
  readonly lap: { readonly by: number; readonly ontoAllowance: number };
}

const A = SRJM_SEAM_ALLOWANCE;
const SEAMED = { by: 2 * A, ontoAllowance: A };
const NET = { by: 0, ontoAllowance: 0 };

export function srjmJacketJoinSet(
  p: SrjmJacketPoints,
  edges: Readonly<Record<string, Path>>,
): Record<SrjmJacketJoinName, SrjmJacketJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`srjmJacketJoinSet: no edge called ${name}`);
    return found;
  };
  const backScye = edge('back scye');
  const sidebodyScye = edge('sidebody scye');
  const frontScye = edge('front scye');

  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['1'] });
  const inTheSidebody = (side: JoinSide): JoinSide => ({ ...side, body: halfway(p['20'], p['38']) });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['31'] });
  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  // Taken at the scye end: 16 on the back, 34 on the forepart.
  const shoulder = joinSides({ onto: reverseRun(edge('back shoulder')), moving: reverseRun(edge('forepart shoulder')) });
  // Both taken at 18, the top.
  const side = joinSides({ onto: edge('back side seam'), moving: reverseRun(edge('sidebody back')) });
  // Taken at the chest line: 37 on the sidebody, 43 on the forepart.
  const sidePanel = joinSides({ onto: edge('sidebody front'), moving: edge('forepart side seam') });
  // Taken at 0, the end the neck crosses — the run is built 9 → 0.
  const spine = mirrorJoinSides(edge('centre back seam'));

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
      toward: p['1'],
      lap: SEAMED,
    },
    sideSeam: {
      sides: {
        // The back's crossing edge at 18 is its armhole arriving; the sidebody's is its
        // net step, 18 → 18S, the underarm curve leaving from the step's end.
        onto: cornerOf(inTheBack(side.onto), reverseRun(backScye), A, A),
        moving: cornerOf(inTheSidebody(side.moving), edge('sidebody step'), A, 0),
      },
      crossing: { arriving: backScye, leaving: sidebodyScye },
      onto: 'back',
      moving: 'sidebody',
      crossingEdge: 'the armhole crosses here',
      toward: p['1'],
      lap: SEAMED,
    },
    sidePanelSeam: {
      sides: {
        onto: cornerOf(inTheSidebody(sidePanel.onto), reverseRun(sidebodyScye), A, A),
        // The forepart's crossing edge at 43 is its stub, 43 → 37 along the chest line —
        // the top of the seam allowance, ⅜in inside which the scye's own sewing line runs.
        moving: cornerOf(inTheForepart(sidePanel.moving), reverseRun(edge('forepart step')), A, A),
      },
      // The underarm arrives level and the front scye's arrival is carried across from it.
      crossing: { arriving: sidebodyScye, leaving: reverseRun(frontScye) },
      onto: 'sidebody',
      moving: 'forepart',
      crossingEdge: 'the armhole crosses here',
      toward: halfway(p['20'], p['38']),
      lap: SEAMED,
    },
    centreBackSeam: {
      sides: (() => {
        const withCorner = cornerOf({ ...spine.onto, body: p['12'] }, edge('back neck'), 0, 0);
        return { onto: withCorner, moving: withCorner };
      })(),
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      toward: p['12'],
      lap: NET,
    },
  };
}

export function srjmJacketBreaks(m: SrjmJacketMeasures = SRJM_JACKET_EXAMPLE_MEASURES): Record<SrjmJacketJoinName, number> {
  const { points, edges } = draftSrjmJacketPieces(m);
  const set = srjmJacketJoinSet(points, edges);
  const out = {} as Record<SrjmJacketJoinName, number>;
  for (const [name, join] of Object.entries(set) as [SrjmJacketJoinName, SrjmJacketJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

export function sewnAlong(join: SrjmJacketJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

export function srjmJacketJoins(m: SrjmJacketMeasures = SRJM_JACKET_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftSrjmJacketPieces(m);
  const set = srjmJacketJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [SrjmJacketJoinName, SrjmJacketJoin][]) {
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: SrjmJacketJoin): JoinDef {
  const breakDeg = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  const overlap: JoinOverlap = { by: join.lap.by, ontoAllowance: join.lap.ontoAllowance, toward: flipPoint(join.toward) };
  return {
    onto: { pieceLabel: join.onto, side: flipJoinSide(join.sides.onto) },
    moving: { pieceLabel: join.moving, side: flipJoinSide(join.sides.moving) },
    crossingEdge: join.crossingEdge,
    breakDeg,
    overlap,
  };
}
