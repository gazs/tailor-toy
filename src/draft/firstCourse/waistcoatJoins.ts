/**
 * How the First Course waistcoat is put together: the **shoulder seam**, the **side
 * seam** and the **centre back seam**, and the corner each one leaves in the edge that
 * crosses it.
 *
 * The instrument is the same as MTOC's waistcoat's and exists for the same reason — the
 * scye crosses two of the three joins, so whether the armhole is one curve or three
 * pieces of one is a question only the joins can answer, and an armhole with a corner in
 * it will not take a sleeve.
 *
 * ---------------------------------------------------------------------------
 * THE SIDE SEAM IS WHERE THE TWO BOOKS DIFFER, AND IT IS WHY THIS FILE EXISTS
 * ---------------------------------------------------------------------------
 * MTOC brings both side seams to one point 24 and both scyes into it level, so its
 * underarm is smooth for nothing and the join only has to confirm it. This book puts the
 * back's underarm at P and the forepart's at 11, **¾in apart on the paper**, and sews
 * them to each other — so the join here is a real translation and the armhole's shape on
 * one side of it is *derived* from the other (`waistcoatSeams.ts#scyeArrivingAt11`).
 *
 * What settles the ¾in is not a reading of the text at all. It is the two arrows on the
 * plate: they sit at different heights, and measured from their own seams' tops they are
 * 2.02in and 2.10in — equal distances along two edges that get matched when sewn. A
 * balance mark is a statement about assembly, and this one says P goes to 11.
 *
 * ---------------------------------------------------------------------------
 * WHICH END OF THE SHOULDER SEAM THE JOIN IS TAKEN AT
 * ---------------------------------------------------------------------------
 * At **10 and 22**, the scye end, because that is the end the scye crosses. The two
 * seams differ in length — the back's 6→10 against the forepart's 22→19 — and this book
 * makes the difference bigger than MTOC's: it takes ⅜in off the back's length to place
 * 21 and gives ⅜in back by dropping 22, where MTOC takes ¼in and gives ½in back. The
 * figures are printed in `test/draft/fcWaistcoat.test.ts` rather than restated here.
 */

import { startTangent } from '../../geom/path';
import { reverseRun } from '../../geom/path';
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
import { WAISTCOAT_SEAM_ALLOWANCE } from '../waistcoatMeasures';
import { draftFcWaistcoatPieces } from './waistcoatPieces';
import {
  FC_WAISTCOAT_EXAMPLE_MEASURES,
  type FcWaistcoatMeasures,
  type FcWaistcoatPoints,
} from './singleBreastedWaistcoat';

/** The three seams this garment is assembled by. A subset of `JoinName`. */
export type FcWaistcoatJoinName = 'shoulderSeam' | 'sideSeam' | 'centreBackSeam';

export interface FcWaistcoatJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  /** The edge that crosses the stitching: this piece's, running **into** the corner, and the other's running **out** of it. */
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  /** A landmark in the **onto** piece's body — the direction the moving piece laps in. */
  readonly toward: Point;
  readonly lap: { readonly by: number; readonly ontoAllowance: number };
}

const A = WAISTCOAT_SEAM_ALLOWANCE;

/** Both pieces carry ¼in on the seams they are sewn by, so they lap by the two together. */
const SEAMED = { by: 2 * A, ontoAllowance: A };

/**
 * ...except the centre back, which is drafted **net** on both sides, so there is nothing
 * to lap. A zero rather than an absence: "worked out, and it is none" is a different
 * statement from "this draft has not worked its allowances out", and it is the true one.
 */
const NET = { by: 0, ontoAllowance: 0 };

/** The back neck is net too, so the corner at 0 insets by nothing in either direction. */
const NECK_NET = 0;

export function fcWaistcoatJoinSet(
  p: FcWaistcoatPoints,
  edges: Readonly<Record<string, Path>>,
): Record<FcWaistcoatJoinName, FcWaistcoatJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`fcWaistcoatJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const frontScye = edge('front scye');

  // Which side of each seam each piece's body lies on — 1 is the centre back on the
  // chest line, 17 the centre front on the same line, and both are as far from any of
  // these three seams as a point in their piece can be.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['1'] });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['17'] });

  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  // The forepart's side of the shoulder seam is **22 → 19, not 22 → 20**: *"the dash
  // line projection above 19-20"* is where the neck's ¼in *"is turned in to the
  // neck-piece"*, so 19→20 is the neck-piece's ground and is not sewn to the back. The
  // three points are collinear, so this changes no geometry — it stops the ghost drawing
  // ¾in of forepart hanging past the end of the back's seam — on MTOC's waistcoat, the
  // same mistake reads as a ⅝in shoulder discrepancy that is not there.
  const shoulder = joinSides({
    onto: reverseRun(edge('back shoulder')),
    moving: { start: { ...p['22'] }, segments: [{ kind: 'line', to: { ...p['19'] } }] },
  });
  const side = joinSides({ onto: edge('back side seam'), moving: edge('forepart side seam') });
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));

  return {
    // ---- the shoulder seam, at 10 and 22 --------------------------------------
    shoulderSeam: {
      sides: {
        onto: cornerOf(inTheBack(shoulder.onto), backScye, A, A),
        moving: cornerOf(inTheForepart(shoulder.moving), frontScye, A, A),
      },
      crossing: {
        // Round the armhole: up the back scye to 10, across the seam, and away down the
        // front scye from 22. Reversed for the first, because `backScye` is drafted
        // 10 -> P and this arrives at 10 rather than leaving it.
        arriving: reverseRun(backScye),
        leaving: frontScye,
      },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    // ---- the side seam, at P on the back and 11 on the forepart ----------------
    //
    // The join that has work to do here. Both seams leave their corners squared down, so
    // the transform is a pure translation of ¾in — and the front scye's arrival at 11 is
    // built from the back scye's at P through this very transform, which is what makes
    // the armhole cross without a corner.
    sideSeam: {
      sides: {
        onto: cornerOf(inTheBack(side.onto), reverseRun(backScye), A, A),
        moving: cornerOf(inTheForepart(side.moving), reverseRun(frontScye), A, A),
      },
      crossing: {
        arriving: backScye,
        leaving: reverseRun(frontScye),
      },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    // ---- the centre back, at 0 --------------------------------------------------
    //
    // A mirror join: the back is sewn to its own reflection, so the crossing edge runs
    // smoothly across only where it meets the seam SQUARE. `waistcoatSeams.ts#backNeck`
    // leaves 0 horizontally for exactly this reason, and this is the check that says so.
    centreBackSeam: {
      sides: (() => {
        // Both the seam and the neck are net here, so the corner insets by nothing at
        // all — which is what a seam drafted on a body landmark should do.
        const withCorner = cornerOf({ ...spine.onto, body: p['8'] }, edge('back neck'), NET.by, NECK_NET);
        return { onto: withCorner, moving: withCorner };
      })(),
      // One of the two crossings. The back's hem crosses this join at H exactly as the
      // neck does at 0, and it is square by construction (`waistcoatSeams.ts#backHem`),
      // just not displayed as this join's crossing, which carries one edge.
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      // Off the centre back line, or it would name no side of it at all.
      toward: p['8'],
      lap: NET,
    },
  };
}

/**
 * The corner left in the crossing edge at each join, in degrees. Zero is a seam that runs
 * straight on across the stitching; anything else is what a tailor blends out, and in an
 * armhole it is what stops a sleeve going in.
 */
export function fcWaistcoatBreaks(
  m: FcWaistcoatMeasures = FC_WAISTCOAT_EXAMPLE_MEASURES,
): Record<FcWaistcoatJoinName, number> {
  const { points, edges } = draftFcWaistcoatPieces(m);
  const set = fcWaistcoatJoinSet(points, edges);
  const out = {} as Record<FcWaistcoatJoinName, number>;
  for (const [name, join] of Object.entries(set) as [FcWaistcoatJoinName, FcWaistcoatJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/** The transform that lays this join's moving piece flat against the staying one, in drafting space. */
export function sewnAlong(join: FcWaistcoatJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/** The three joins in the space the finished pieces are handed back in — y down. */
export function fcWaistcoatJoins(m: FcWaistcoatMeasures = FC_WAISTCOAT_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftFcWaistcoatPieces(m);
  const set = fcWaistcoatJoinSet(points, edges);

  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [FcWaistcoatJoinName, FcWaistcoatJoin][]) {
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: FcWaistcoatJoin): JoinDef {
  const overlap: JoinOverlap = {
    by: join.lap.by,
    ontoAllowance: join.lap.ontoAllowance,
    toward: flipPoint(join.toward),
  };
  return {
    onto: { pieceLabel: join.onto, side: flipJoinSide(join.sides.onto) },
    moving: { pieceLabel: join.moving, side: flipJoinSide(join.sides.moving) },
    crossingEdge: join.crossingEdge,
    overlap,
  };
}
