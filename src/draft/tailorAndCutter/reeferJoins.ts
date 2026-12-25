/**
 * The 1938 reefer joins at the shoulder and side seam. BU meets SB at
 * the underarm, with the back eased onto the forepart down to BM and FB.
 * The centre back is a mirror join for checking the neckline.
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
import type { ReeferPoints } from './reefer';
import { draftReeferPieces } from './reeferPieces';
import { REEFER_EXAMPLE_MEASURES, REEFER_SEAM_ALLOWANCE, type ReeferMeasures } from './reeferMeasures';

export type ReeferJoinName = 'shoulderSeam' | 'sideSeam' | 'centreBackSeam';

/** One join, in drafting space (y up). */
export interface ReeferJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  readonly toward: Point;
  readonly lap: { readonly by: number; readonly ontoAllowance: number };
}

const A = REEFER_SEAM_ALLOWANCE;
const SEAMED = { by: 2 * A, ontoAllowance: A };

/**
 * ...except the centre back, which is **not a seam at all** — tailor's reading, and the
 * same as MTOC's lounge. The back is cut whole; the half inch the page marks in at the
 * waist is shaping, and it presses open. So there is no turning there, the drafted line is
 * the line, and the two halves lap by nothing.
 */
const NET = { by: 0, ontoAllowance: 0 };

export function reeferJoinSet(
  p: ReeferPoints,
  edges: Readonly<Record<string, Path>>,
): Record<ReeferJoinName, ReeferJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`reeferJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const frontScye = edge('front scye');

  // Which side of each seam each piece's body lies on — a landmark, never a flag.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['BC'] });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['CF'] });

  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  // Taken at the SCYE end of the shoulder — `SP` on the back, `FS` on the forepart —
  // because that is the end the armhole crosses. The two seams differ by the page's own
  // quarter inch, which the forepart is stretched onto the back to get back.
  const shoulder = joinSides({ onto: reverseRun(edge('back shoulder')), moving: edge('forepart shoulder') });
  // The side seam is taken at the armhole end of each: the back's run starts at `BU` and
  // the forepart's, walked from the hem, ends at `SB`, so the forepart's is reversed.
  const side = joinSides({ onto: edge('back side seam'), moving: reverseRun(edge('forepart side seam')) });
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));

  return {
    shoulderSeam: {
      sides: {
        onto: cornerOf(inTheBack(shoulder.onto), backScye, A, A),
        moving: cornerOf(inTheForepart(shoulder.moving), reverseRun(frontScye), A, A),
      },
      // Round the armhole: down the back scye from SP, across the stitching, and away up
      // the front scye from FS.
      crossing: { arriving: reverseRun(backScye), leaving: reverseRun(frontScye) },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the armhole crosses here',
      toward: p['BC'],
      lap: SEAMED,
    },

    sideSeam: {
      sides: {
        // Reversed, because the back's side seam starts at `BU` and it is the armhole's
        // tangent THERE the corner is mitred against — `backScye` walked forward starts at
        // the shoulder.
        onto: cornerOf(inTheBack(side.onto), reverseRun(backScye), A, A),
        moving: cornerOf(inTheForepart(side.moving), frontScye, A, A),
      },
      crossing: { arriving: backScye, leaving: frontScye },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the armhole crosses here',
      toward: p['BC'],
      lap: SEAMED,
    },

    centreBackSeam: {
      // **Not a seam, and registered anyway** — the tailor's reading, and MTOC's lounge is
      // the same: the back is cut whole and the half inch marked in at the waist presses
      // open. What the join is for is the BACK NECK: laid against its own reflection, the
      // neckline runs on across the centre back only where it meets it SQUARE, which is why
      // `reeferSeams.ts#backNeck` leaves O horizontally. That check is worth keeping whether
      // or not there is any stitching.
      sides: (() => {
        // Both lines meet at the nape without an inset.
        const withCorner = cornerOf({ ...spine.onto, body: p['SL'] }, edge('back neck'), 0, 0);
        return { onto: withCorner, moving: withCorner };
      })(),
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      toward: p['SL'],
      lap: NET,
    },
  };
}

/** The corner left in the crossing edge at each join, in degrees. */
export function reeferBreaks(m: ReeferMeasures = REEFER_EXAMPLE_MEASURES): Record<ReeferJoinName, number> {
  const { points, edges } = draftReeferPieces(m);
  const set = reeferJoinSet(points, edges);
  const out = {} as Record<ReeferJoinName, number>;
  for (const [name, join] of Object.entries(set) as [ReeferJoinName, ReeferJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/** The transform that lays this join's moving piece flat against the staying one. */
export function sewnAlong(join: ReeferJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

export function reeferJoins(m: ReeferMeasures = REEFER_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftReeferPieces(m);
  const set = reeferJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [ReeferJoinName, ReeferJoin][]) {
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: ReeferJoin): JoinDef {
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
