/**
 * How Diagram 71 is put together: the **shoulder seam**, the **side seam** and the
 * **centre back seam**, and the corner each leaves in the edge that crosses it.
 *
 * ---------------------------------------------------------------------------
 * THE SIDE SEAM CARRIES AN INCH OF DRAPE, AND IS NOT HANDED TO THE GENERIC TEST
 * ---------------------------------------------------------------------------
 * `test/draft/allowances.test.ts` asserts over every registered join that the two
 * pieces' **sewing corners land on each other** once the seam is sewn. Diagram 15's side
 * seam already fails that for a reason the book states (⅜in of ease drafted in), and
 * this one fails it harder and more deliberately: the forepart's side seam starts a
 * whole inch behind the back's — the two pieces overlap on the paper — and the page
 * says why —
 *
 * > The top of the forepart side-seam will overlap that of the back to the extent of
 * > nearly 1″, thus providing the back "drape" allowance.
 *
 * That inch is the garment. Handing the join over would fail a shared test for something
 * that is not a defect, and loosening the shared test to fit one draft is
 * `docs/mistakes.md` §19 by the back door. So the side seam stays in `westEndJoinSet` —
 * where `westEndBreaks` measures the armhole across it and `draft:table` prints it — and
 * only the registry-facing list leaves it out.
 *
 * ---------------------------------------------------------------------------
 * THE SCYE CROSSES TWO OF THE THREE
 * ---------------------------------------------------------------------------
 * The armhole leaves the back at 12, runs down to A, steps the last ¼in to the back's
 * side-seam top, crosses into the forepart at the side seam — where the forepart's own
 * ¼in step walks from 13 out to SE, its scye's end — and runs back up to 20. So it is a
 * closed curve made of four drafted edges and two seams, and it is smooth only if both
 * seams are crossed smoothly. At the side seam it is a *step* that arrives on each
 * piece's side, exactly as on Diagram 15.
 *
 * ---------------------------------------------------------------------------
 * AND THE CENTRE BACK IS NET, WHICH THE PAGE SAYS IN FOUR WORDS
 * ---------------------------------------------------------------------------
 * *"it is seamed in the mark."* So the lap there is **zero** — recorded as a zero rather
 * than left out, because an absent lap means "this draft has not worked its allowances
 * out" and that is a different and untrue statement.
 *
 * **And the seam is not plumb at the neck.** It leans forward from 0 through 2x — below
 * the waist it turns and runs plumb, as Diagram 15's does — so at 0 "square to the
 * centre back" is not "level", which is what `westEndLoungeSeams.ts#backNeck` builds
 * against and what this file's break at the neck checks.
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
import { WEST_END_EXAMPLE_MEASURES } from './westEndLounge';
import { draftWestEndPieces } from './westEndLoungePieces';
import type { WestEndPoints } from './westEndLounge';

/** The three seams this garment is assembled by. A subset of `JoinName`. */
export type WestEndJoinName = 'shoulderSeam' | 'sideSeam' | 'centreBackSeam';

/** One join, in **drafting space** (y up). */
export interface WestEndJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  readonly toward: Point;
  readonly lap: { readonly by: number; readonly ontoAllowance: number };
}

const A = JACKET_SEAM_ALLOWANCE;

/** Both pieces carry ¼in on the seams they are sewn by, so they lap by the two together. */
const SEAMED = { by: 2 * A, ontoAllowance: A };

/** ...except the centre back, drafted net on both sides, so the two drafted lines coincide. */
const NET = { by: 0, ontoAllowance: 0 };

export function westEndJoinSet(
  p: WestEndPoints,
  edges: Readonly<Record<string, Path>>,
): Record<WestEndJoinName, WestEndJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`westEndJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const frontScye = edge('front scye');
  const step = edge('back step');
  const forepartStep = edge('forepart step');

  // Which side of each seam each piece's body lies on — `joins.ts#JoinSide.body`, and
  // never a flag: `docs/mistakes.md` §19.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['1'] });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['22'] });

  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  // The shoulder join is taken at the SCYE end — 12 on the back, 20 on the forepart —
  // because that is the end the scye crosses and the scye is what this file exists to
  // check. The two seams are not the same length by half an inch, and the page says so
  // outright: "make the width of forepart shoulder ½″ less than that of the back."
  const shoulder = joinSides({
    onto: reverseRun(edge('back shoulder')),
    moving: reverseRun(edge('forepart shoulder')),
  });
  const side = joinSides({ onto: edge('back side seam'), moving: edge('forepart side seam') });
  // Reversed so the mirror's corner and axis are taken at 0, where the neck crosses —
  // the seam now turns at the waist, so its tangent at the hem end is not its tangent
  // at the neck end.
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));

  return {
    shoulderSeam: {
      sides: {
        onto: cornerOf(inTheBack(shoulder.onto), backScye, A, A),
        moving: cornerOf(inTheForepart(shoulder.moving), frontScye, A, A),
      },
      // Round the armhole: up the back scye to 12, across the seam, and away down the
      // front scye from 20.
      crossing: { arriving: reverseRun(backScye), leaving: frontScye },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    sideSeam: {
      sides: {
        // What arrives at each side-seam top is a STEP, not the scye's curve: the back's
        // armhole ends ¼in behind its seam top at A and the step walks out; the
        // forepart's ends ¼in beyond its own at SE and the step walks back to 13. So
        // each corner is inset along its own step, which is the armhole's approach on
        // both pieces — Diagram 15's own construction.
        onto: cornerOf(inTheBack(side.onto), reverseRun(step), A, 0),
        moving: cornerOf(inTheForepart(side.moving), reverseRun(forepartStep), A, 0),
      },
      crossing: { arriving: step, leaving: reverseRun(forepartStep) },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    centreBackSeam: {
      // A mirror join: the back is sewn to its own reflection, so the crossing edge runs
      // smoothly across only where it meets the seam SQUARE — and this seam is NOT plumb,
      // so square to it is not level. `westEndLoungeSeams.ts#backNeck` leaves 0 square to
      // the seam for exactly this reason, and this is the check that says so.
      sides: (() => {
        // Net, so the corner is 0 in from the seam and ¼in in from the neck; both sides
        // are the same side, so both get the same corner and the lap is nothing.
        const withCorner = cornerOf({ ...spine.onto, body: p['13'] }, edge('back neck'), 0, A);
        return { onto: withCorner, moving: withCorner };
      })(),
      // The back's hem crosses this seam at its bottom exactly as the neck does at 0.
      // Only one edge can be displayed as the crossing; at the bottom the seam runs
      // plumb, so the level hem meets it square and carries across its own reflection
      // with nothing to check.
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      // Off the centre back line, or it would name no side at all.
      toward: p['13'],
      lap: NET,
    },
  };
}

/**
 * The corner left in the crossing edge at each join, in degrees. Zero is a seam that runs
 * straight on across the stitching; in an armhole it is what stops a sleeve going in.
 */
export function westEndBreaks(m: JacketMeasures = WEST_END_EXAMPLE_MEASURES): Record<WestEndJoinName, number> {
  const { points, edges } = draftWestEndPieces(m);
  const set = westEndJoinSet(points, edges);
  const out = {} as Record<WestEndJoinName, number>;
  for (const [name, join] of Object.entries(set) as [WestEndJoinName, WestEndJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/** The transform that lays this join's moving piece flat against the staying one, in drafting space. */
export function sewnAlong(join: WestEndJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/** The joins in the space the finished pieces are handed back in — y down. The side seam is
 * held back; the header says why. */
export function westEndJoins(m: JacketMeasures = WEST_END_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftWestEndPieces(m);
  const set = westEndJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [WestEndJoinName, WestEndJoin][]) {
    if (name === 'sideSeam') continue;
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: WestEndJoin): JoinDef {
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
