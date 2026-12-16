/**
 * How the Müller suit jacket is put together: the **shoulder seam**, the **back
 * side seam**, the **front side seam** and the **centre back seam**, and the
 * corner each one leaves in the edge that crosses it.
 *
 * The instrument is the waistcoats', and it exists for the same reason:
 * the armhole crosses three of the four joins, so whether it is one curve or
 * four pieces of one is a question only the joins can answer.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS DRAFT ADDS: THE BOOK EXPECTS THE CORNERS
 * ---------------------------------------------------------------------------
 * The waistcoat chapter's joins were built to come out at zero — the front
 * armhole's two ends are *derived* from the back's through the very transforms
 * below. This chapter does the opposite, and says so. Page 90 is *"Check the
 * Seam Transitions"*, and its first figure is this armhole:
 *
 *   *"Armhole: Place the front, side and back patterns together at the upper
 *   part of the sideseam. In the example, the armhole on the front side seam
 *   will be lowered and slightly blended at the side panel. Blend the back side
 *   seam."*
 *
 * — and its third: *"Shoulder at the armhole: The transition is correct and
 * needs no adjustment."* So the book is telling you which of these corners it
 * expects to be zero and which it expects you to blend, which makes
 * `mullerJacketBreaks` a check with a published answer rather than a number to
 * drive down. The fourth is the neckline at the shoulder, again *"Blend the back
 * neckline for a better seam transition."*
 *
 * The page's closing line covers the two seams this file does not check:
 * *"The front side seam and the side panel were drafted perpendicular to the hem
 * and do not need to be checked."*
 *
 * ---------------------------------------------------------------------------
 * TWO PAPER GAPS FOR THE JOINS TO SWALLOW
 * ---------------------------------------------------------------------------
 * 8 cm between the back and the side panel and 2 cm between the side panel and
 * the front (`basicJacket.ts`'s header), so both side-seam joins are real
 * translations and not near-identities. That is also the check that the gaps are
 * only paper: if either were garment, the pair of seams would be different
 * lengths and the corners would not land.
 */

import { startTangent, reverseRun } from '../../geom/path';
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
import { draftMullerJacketPieces } from './jacketPieces';
import {
  MULLER_JACKET_EXAMPLE_MEASURES,
  type MullerJacketMeasures,
  type MullerJacketPoints,
} from './basicJacket';

/** The four seams this garment is assembled by. */
export type MullerJacketJoinName = 'shoulderSeam' | 'sideSeam' | 'sidePanelSeam' | 'centreBackSeam';

export interface MullerJacketJoin {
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

/**
 * Nothing laps anywhere, because the draft is net on every edge. A zero rather
 * than an absence: "worked out, and it is none" is a different statement from
 * "this draft has not worked its allowances out".
 */
const NET = { by: 0, ontoAllowance: 0 };

export function mullerJacketJoinSet(
  p: MullerJacketPoints,
  edges: Readonly<Record<string, Path>>,
): Record<MullerJacketJoinName, MullerJacketJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`mullerJacketJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const sideScye = edge('side panel scye');
  const frontScye = edge('front scye');

  // Which side of each seam each piece's body lies on. The chest line's three
  // stations are as far from these seams as a point in their piece can be; the side
  // panel's own is the middle of its chest-line span.
  const backBody = p.chestCB;
  const sideBody = { x: (p.sidePanelBackChest.x + p.sidePanelFrontChest.x) / 2, y: p.chestCB.y };
  const frontBody = p.chestCF;

  const cornerOf = (side: JoinSide, crossing: Path): JoinSide => ({
    ...side,
    // Net on both the seam and the edge that crosses it, so the sewing corner is the
    // drafted corner. Computed rather than assumed, so it follows if that changes.
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), NET.by, NET.by),
  });

  const shoulder = joinSides({
    onto: reverseRun(edge('back shoulder')),
    moving: reverseRun(edge('front shoulder')),
  });
  const backSide = joinSides({ onto: edge('back side seam'), moving: edge('side panel back seam') });
  const frontSide = joinSides({
    onto: reverseRun(edge('side panel front seam')),
    moving: edge('front side seam, chest to pocket'),
  });
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));

  return {
    // ---- the shoulder seam, at the two shoulder points --------------------------
    //
    // Taken at the armhole end, because that is the end the armhole crosses, and it
    // is the one p. 90 says should already be right: *"Shoulder at the armhole: The
    // transition is correct and needs no adjustment."*
    shoulderSeam: {
      sides: {
        onto: cornerOf({ ...shoulder.onto, body: backBody }, backScye),
        moving: cornerOf({ ...shoulder.moving, body: frontBody }, frontScye),
      },
      crossing: {
        // Round the armhole: up the back scye to the shoulder point, across the seam,
        // and away down the front scye.
        arriving: reverseRun(backScye),
        leaving: frontScye,
      },
      onto: 'back',
      moving: 'front',
      crossingEdge: 'the armhole',
      toward: backBody,
      lap: NET,
    },

    // ---- the back's side seam, at the two underarms -----------------------------
    //
    // The 8 cm gap closes here. The back's armhole arrives plumb and the side panel's
    // leaves on its declared bearing, so this is the corner p. 90 asks you to blend.
    sideSeam: {
      sides: {
        onto: cornerOf({ ...backSide.onto, body: backBody }, reverseRun(backScye)),
        moving: cornerOf({ ...backSide.moving, body: sideBody }, reverseRun(sideScye)),
      },
      crossing: {
        arriving: backScye,
        leaving: reverseRun(sideScye),
      },
      onto: 'back',
      moving: 'side panel',
      crossingEdge: 'the armhole',
      toward: backBody,
      lap: NET,
    },

    // ---- the front's side seam, at the chest line -------------------------------
    //
    // The 2 cm separation closes here, and this is the transition the book names
    // outright: *"In the example, the armhole on the front side seam will be lowered
    // and slightly blended at the side panel."* **In the example.** This draft's two
    // armholes meet at 0.23°, and nothing was aimed at that — it fell out of the
    // front armhole's arrival bearing being read off fig. 4 (mistakes.md §40), which
    // was 12.6° before.
    sidePanelSeam: {
      sides: {
        onto: cornerOf({ ...frontSide.onto, body: sideBody }, sideScye),
        moving: cornerOf({ ...frontSide.moving, body: frontBody }, reverseRun(frontScye)),
      },
      crossing: {
        arriving: frontScye,
        leaving: sideScye,
      },
      onto: 'side panel',
      moving: 'front',
      crossingEdge: 'the armhole',
      toward: sideBody,
      lap: NET,
    },

    // ---- the centre back, at the nape --------------------------------------------
    //
    // A mirror join: the back is sewn to its own reflection, so the crossing edge runs
    // smoothly across only where it meets the seam SQUARE. `jacketSeams.ts` leaves the
    // neck level at N for exactly that reason, and this is the check that says so.
    centreBackSeam: {
      sides: (() => {
        // Off the centre back line — `chestCB` is ON it, so it names no side of it.
        const withCorner = cornerOf({ ...spine.onto, body: p.bwChest }, edge('back neck'));
        return { onto: withCorner, moving: withCorner };
      })(),
      // One of the two crossings. The back's hem crosses this join at `cbHem` exactly
      // as the neck does at N, and there it is square by construction — the hem is
      // drawn *"perpendicular to the tapered centre back"*.
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      toward: p.bwChest,
      lap: NET,
    },
  };
}

/**
 * The corner left in the crossing edge at each join, in degrees. Zero is a seam
 * that runs straight on across the stitching; anything else is what p. 90 means
 * by *"Adjust and blend the seam transitions if necessary"* — and for three of
 * these four the book has already said which answer it expects.
 */
export function mullerJacketBreaks(
  m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES,
): Record<MullerJacketJoinName, number> {
  const { points, edges } = draftMullerJacketPieces(m);
  const set = mullerJacketJoinSet(points, edges);
  const out = {} as Record<MullerJacketJoinName, number>;
  for (const [name, join] of Object.entries(set) as [MullerJacketJoinName, MullerJacketJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/**
 * The corner the back neck leaves in the run that carries on into the front
 * neckline, across the **neck end** of the shoulder seam — p. 90's second check.
 *
 * Reported rather than driven to zero: the book's own figure there says *"Blend
 * the back neckline for a better seam transition."*
 */
export function mullerJacketNeckBreak(m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES): number {
  const { points: p, edges } = draftMullerJacketPieces(m);
  const sides = joinSides({ onto: edges['back shoulder']!, moving: edges['front shoulder']! });
  return breakAcross(
    edges['back neck']!,
    reverseRun(edges['front neck']!),
    sewnFlat({ ...sides.onto, body: p.chestCB }, { ...sides.moving, body: p.chestCF }),
  );
}

/** The transform that lays this join's moving piece flat against the staying one, in drafting space. */
export function sewnAlong(join: MullerJacketJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/** The four joins in the space the finished pieces are handed back in — y down. */
export function mullerJacketJoins(m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftMullerJacketPieces(m);
  const set = mullerJacketJoinSet(points, edges);

  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [MullerJacketJoinName, MullerJacketJoin][]) {
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: MullerJacketJoin): JoinDef {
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
