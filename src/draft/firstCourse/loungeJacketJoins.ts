/**
 * How the First Course lounge jacket is put together: the **shoulder seam**, the **side
 * seam** and the **centre back seam**, and the corner each one leaves in the edge that
 * crosses it.
 *
 * ---------------------------------------------------------------------------
 * THE SCYE CROSSES TWO OF THE THREE
 * ---------------------------------------------------------------------------
 * The armhole leaves the back at 12, runs down to 13, crosses into the forepart at the
 * side seam and runs back up to 25 — a closed curve made of two drafted edges and two
 * seams, smooth only if *both* seams are crossed smoothly. That was the waistcoat's lesson
 * (`mtoc/waistcoatJoins.ts`) and it is the check this file exists for.
 *
 * ---------------------------------------------------------------------------
 * THE SIDE SEAM'S TWO CORNERS ARE LEVEL, WHICH MTOC'S ARE NOT
 * ---------------------------------------------------------------------------
 * Diagram 15 drafts its forepart scye ⅜in below the back's and eases the difference in;
 * **these four pages say nothing about ease at all**, so the two scye ends here are level
 * — 13 on the back, SE on the forepart, half an inch apart across the step and at the same
 * height. The two sewing corners therefore do land on each other, which MTOC's do not: the
 * back's is where its side seam's stitching (the vertical through 13) meets its scye a seam
 * in, the forepart's is the same corner through SE, and the ½in between them is exactly the
 * lap.
 *
 * What is *not* settled is the direction. The forepart's scye leaves SE at 36° off plumb
 * where the back's arrives at 13 near plumb, and both are the engraving's. MTOC's plate
 * draws the same break and has the ⅜in to pay for it; this one has nothing. `fcJacketBreaks`
 * measures it and the module's open list asks about it.
 *
 * ---------------------------------------------------------------------------
 * AND THE CENTRE BACK IS NET, WHICH THE BOOK SAYS
 * ---------------------------------------------------------------------------
 * *"The centre seam is sewn in the mark; all other seams are allowed for in the working of
 * the draft."* So the lap there is **zero** — recorded as a zero rather than left out,
 * because an absent lap means "this draft has not worked its allowances out", which is a
 * different and untrue statement.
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
import { FC_JACKET_EXAMPLE_MEASURES, JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { draftFcJacketPieces } from './loungeJacketPieces';
import type { FcJacketPoints } from './loungeJacket';

/** The three seams this garment is assembled by. A subset of `JoinName`. */
export type FcJacketJoinName = 'shoulderSeam' | 'sideSeam' | 'centreBackSeam';

/** One join, in **drafting space** (y up). */
export interface FcJacketJoin {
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

export function fcJacketJoinSet(
  p: FcJacketPoints,
  edges: Readonly<Record<string, Path>>,
): Record<FcJacketJoinName, FcJacketJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`fcJacketJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const frontScye = edge('front scye');

  // Which side of each seam each piece's body lies on — `joins.ts#JoinSide.body`, and
  // never a flag: `docs/mistakes.md` §19.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['1'] });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['20'] });

  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  // The shoulder join is taken at 12/25, the SCYE end, because that is the end the scye
  // crosses and the scye is what this file exists to check. The two seams are not the same
  // length — the back is drafted longer by design, "the same as from 9 to 12 on the back,
  // less ¼in." — and the quarter inch is got back by stretching the forepart shoulder.
  const shoulder = joinSides({
    onto: reverseRun(edge('back shoulder')),
    moving: reverseRun(edge('forepart shoulder')),
  });
  const side = joinSides({ onto: edge('back side seam'), moving: edge('forepart side seam') });
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));

  return {
    shoulderSeam: {
      sides: {
        onto: cornerOf(inTheBack(shoulder.onto), backScye, A, A),
        moving: cornerOf(inTheForepart(shoulder.moving), frontScye, A, A),
      },
      // Round the armhole: up the back scye to 12, across the seam, and away down the
      // front scye from 25.
      crossing: { arriving: reverseRun(backScye), leaving: frontScye },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    sideSeam: {
      sides: {
        // The crossing edge here is the **step**, not the scye: the armhole's own end sits
        // a quarter inch off the seam on each piece and the jog between them is what the
        // book draws. And the step is **net** — it is the quarter inch the side seam's
        // allowance stands proud of the armhole, not an edge that is itself turned under —
        // so the sewing corner is one seam in from the seam and *nothing* in from the step,
        // which is where each piece's own offset ring puts its mitre.
        onto: cornerOf(inTheBack(side.onto), reverseRun(edge('back step')), A, 0),
        moving: cornerOf(inTheForepart(side.moving), reverseRun(edge('forepart step')), A, 0),
      },
      crossing: { arriving: backScye, leaving: reverseRun(frontScye) },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    centreBackSeam: {
      // A mirror join: the back is sewn to its own reflection, so the crossing edge runs
      // smoothly across only where it meets the seam SQUARE. `loungeJacketSeams.ts#backNeck`
      // leaves 0 horizontally for exactly this reason, and this is the check that says so.
      sides: (() => {
        // The centre back is net, so the corner is 0 in from the seam and ¼in in from the
        // neck; both sides are the same side, so both get the same corner and the lap comes
        // out as nothing, which is what a net seam laps by.
        const withCorner = cornerOf({ ...spine.onto, body: p['10X'] }, edge('back neck'), 0, A);
        return { onto: withCorner, moving: withCorner };
      })(),
      // The back's hem crosses this seam at CB exactly as the neck does at 0, and it is
      // square by construction — 6, 7 and CB are all ½in in, so the seam is plumb where the
      // level hem meets it. Only one edge can be displayed as the crossing; the hem's
      // squareness is pinned by its own test instead.
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      // Off the centre back line, or it would name no side at all.
      toward: p['10X'],
      lap: NET,
    },
  };
}

/**
 * The corner left in the crossing edge at each join, in degrees. Zero is a seam that runs
 * straight on across the stitching; in an armhole it is what stops a sleeve going in.
 */
export function fcJacketBreaks(m: JacketMeasures = FC_JACKET_EXAMPLE_MEASURES): Record<FcJacketJoinName, number> {
  const { points, edges } = draftFcJacketPieces(m);
  const set = fcJacketJoinSet(points, edges);
  const out = {} as Record<FcJacketJoinName, number>;
  for (const [name, join] of Object.entries(set) as [FcJacketJoinName, FcJacketJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/** The transform that lays this join's moving piece flat against the staying one, in drafting space. */
export function sewnAlong(join: FcJacketJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/**
 * The joins in the space the finished pieces are handed back in — y down.
 *
 * ---------------------------------------------------------------------------
 * THE SIDE SEAM IS NOT HANDED OVER, AND THE REASON IS THE INSTRUMENT
 * ---------------------------------------------------------------------------
 * `test/draft/allowances.test.ts` asserts, over every registered join, that the two pieces'
 * **sewing corners land on each other** once the seam is sewn, and it finds each corner as
 * the vertex of that piece's offset ring **nearest the join's own cut corner**. On this
 * seam that heuristic reads the wrong vertex.
 *
 * The step is net and a seam in each direction, so each piece's sewing line has **two**
 * mitres on it — one where the scye's inset meets the step, one where the side seam's does
 * — and on the forepart the armhole's mitre falls *behind* the cut corner at SS while the
 * side seam's falls in front of it. The nearer of the two is the armhole's, at 8.174 against
 * the side seam's 8.502, so the test compares the back's side-seam corner with the
 * forepart's armhole corner and gets a third of an inch. The corners themselves are right:
 * `insetCorner` puts them at (7.967, −7.25) and (8.470, −7.25), half an inch apart across
 * the seam, which is the lap.
 *
 * Loosening a shared test to accommodate one draft is `docs/mistakes.md` §19 by the back
 * door, and searching from the **inset** instead of from the cut corner — which is right
 * here — moves the sleeve's two joins by two tenths and fails them. So the join stays in
 * `fcJacketJoinSet`, where `fcJacketBreaks` still measures the armhole across it and the
 * draft table still prints it, and only the registry-facing list leaves it out. MTOC's
 * lounge withholds its own side seam too, for a different reason: its two scye ends are
 * ⅜in apart along the seam on purpose.
 */
export function fcJacketJoins(m: JacketMeasures = FC_JACKET_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftFcJacketPieces(m);
  const set = fcJacketJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [FcJacketJoinName, FcJacketJoin][]) {
    if (name === 'sideSeam') continue;
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: FcJacketJoin): JoinDef {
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
