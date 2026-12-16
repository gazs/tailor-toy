/**
 * How the Müller waistcoat is put together: the **shoulder seam**, the **side
 * seam** and the **centre back seam**, and the corner each one leaves in the edge
 * that crosses it.
 *
 * The instrument is the two English waistcoats', and it exists for the same
 * reason: the armhole crosses two of the three joins, so whether it is one curve
 * or three pieces of one is a question only the joins can answer, and an armhole
 * with a corner in it will not take a sleeve.
 *
 * ---------------------------------------------------------------------------
 * WHAT THIS BOOK ADDS: THE JOIN HAS 4 CM OF PAPER TO SWALLOW
 * ---------------------------------------------------------------------------
 * MTOC brings both side seams to one point and the First Course puts them ¾in
 * apart by construction. Müller puts them **4 cm apart on purpose** — *"This
 * amount corresponds to the separation of the front and back pattern"* — so the
 * side-seam join here is a real translation of four centimetres, and the front
 * armhole's direction at its underarm is *derived* from the back's through it
 * (`waistcoatSeams.ts#scyeArrivingAtFrontUnderarm`) rather than chosen.
 *
 * That is also the check that the separation is only paper: if it were garment,
 * the two seams would be different lengths and the corners would not land.
 *
 * ---------------------------------------------------------------------------
 * AND THE BOOK ASKS FOR THIS CHECK ITSELF
 * ---------------------------------------------------------------------------
 * Page 67 is *"Check the Seam Transitions"*: *"Cut out the pattern pieces, join
 * them at the seams and check the seam transitions. Adjust and blend the seam
 * transitions if necessary."* It then names five, with a figure for each —
 * hemline at the side seam, armhole at the side seam, armhole at the shoulder,
 * neckline at the shoulder, and the hemline with the front dart closed. Three of
 * the five are joins and are computed here; the fifth is a dart and is checked in
 * `test/draft/mullerWaistcoat.test.ts`.
 *
 * Its **fourth** — the neckline at the shoulder — is this same shoulder seam taken
 * at its other end, where the back neck runs into the **front edge** rather than
 * into a front neckline (the front has none below the shoulder: see
 * `waistcoatSeams.ts#frontEdge`). `mullerWaistcoatNeckBreak` computes it, and it
 * is reported rather than driven to zero — the book's own figure draws a corner
 * there with `blend` beside it.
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
import { draftMullerWaistcoatPieces } from './waistcoatPieces';
import {
  MULLER_WAISTCOAT_EXAMPLE_MEASURES,
  type MullerWaistcoatMeasures,
  type MullerWaistcoatPoints,
} from './basicWaistcoat';

/** The three seams this garment is assembled by. A subset of `JoinName`. */
export type MullerWaistcoatJoinName = 'shoulderSeam' | 'sideSeam' | 'centreBackSeam';

export interface MullerWaistcoatJoin {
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
 * Nothing laps anywhere, because the draft is net on every edge.
 *
 * A zero rather than an absence: "worked out, and it is none" is a different
 * statement from "this draft has not worked its allowances out", and on a Müller
 * draft the first one is true everywhere.
 */
const NET = { by: 0, ontoAllowance: 0 };

export function mullerWaistcoatJoinSet(
  p: MullerWaistcoatPoints,
  edges: Readonly<Record<string, Path>>,
): Record<MullerWaistcoatJoinName, MullerWaistcoatJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`mullerWaistcoatJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const frontScye = edge('front scye');

  // Which side of each seam each piece's body lies on. The chest line's two ends
  // are as far from any of these three seams as a point in their piece can be.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p.chestCB });
  const inTheFront = (side: JoinSide): JoinSide => ({ ...side, body: p.chestCF });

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
  const side = joinSides({ onto: edge('back side seam'), moving: edge('front side seam') });
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));

  return {
    // ---- the shoulder seam, at the two shoulder points -------------------------
    //
    // Taken at the armhole end, because that is the end the armhole crosses. The
    // two seams differ in length by design — step 7 transfers the back's *"minus 0
    // cm to 0.3 cm"* — and then step 8 raises the back's whole seam 0.5 cm while
    // raising only the front's neck end, which gives a little of that back. The
    // draft table prints both lengths.
    shoulderSeam: {
      sides: {
        onto: cornerOf(inTheBack(shoulder.onto), backScye),
        moving: cornerOf(inTheFront(shoulder.moving), frontScye),
      },
      crossing: {
        // Round the armhole: up the back scye to the shoulder point, across the seam,
        // and away down the front scye. Reversed for the first, because `backScye` is
        // drafted shoulder -> underarm and this arrives at the shoulder.
        arriving: reverseRun(backScye),
        leaving: frontScye,
      },
      onto: 'back',
      moving: 'front',
      crossingEdge: 'the armhole',
      toward: p.chestCB,
      lap: NET,
    },

    // ---- the side seam, at the two underarms ------------------------------------
    //
    // The join with work to do. The two underarms sit 4 cm apart on the paper, both
    // seams leave them squared down, and the front armhole's arrival is built from
    // the back's through this very transform — which is what makes the armhole cross
    // without a corner rather than merely happen to.
    sideSeam: {
      sides: {
        onto: cornerOf(inTheBack(side.onto), reverseRun(backScye)),
        moving: cornerOf(inTheFront(side.moving), reverseRun(frontScye)),
      },
      crossing: {
        arriving: backScye,
        leaving: reverseRun(frontScye),
      },
      onto: 'back',
      moving: 'front',
      crossingEdge: 'the armhole',
      toward: p.chestCB,
      lap: NET,
    },

    // ---- the centre back, at the nape --------------------------------------------
    //
    // A mirror join: the back is sewn to its own reflection, so the crossing edge
    // runs smoothly across only where it meets the seam SQUARE. `waistcoatSeams.ts`
    // leaves the nape level for exactly that reason, and this is the check that says
    // so. The book prints a right-angle mark at N in figs. 2, 4, 7 and 8.
    centreBackSeam: {
      sides: (() => {
        // Off the centre back line — `chestCB` is ON it, so it names no side of it.
        const withCorner = cornerOf({ ...spine.onto, body: p.bwChest }, edge('back neck'));
        return { onto: withCorner, moving: withCorner };
      })(),
      // One of the two crossings. The back's hem crosses this join at the centre back
      // hem exactly as the neck does at the nape, and it is square by construction
      // (`waistcoatSeams.ts#backHem`, on the book's own "at right angles to the centre
      // back"), just not displayed as this join's crossing, which carries one edge.
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      // Off the centre back line, or it would name no side of it at all.
      toward: p.bwChest,
      lap: NET,
    },
  };
}

/**
 * The corner left in the crossing edge at each join, in degrees. Zero is a seam
 * that runs straight on across the stitching; anything else is what the book's own
 * p. 67 means by *"Adjust and blend the seam transitions if necessary"*.
 */
export function mullerWaistcoatBreaks(
  m: MullerWaistcoatMeasures = MULLER_WAISTCOAT_EXAMPLE_MEASURES,
): Record<MullerWaistcoatJoinName, number> {
  const { points, edges } = draftMullerWaistcoatPieces(m);
  const set = mullerWaistcoatJoinSet(points, edges);
  const out = {} as Record<MullerWaistcoatJoinName, number>;
  for (const [name, join] of Object.entries(set) as [MullerWaistcoatJoinName, MullerWaistcoatJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/**
 * The corner the back neck leaves in the run that carries on into the front edge,
 * across the **neck end** of the shoulder seam — p. 67's fourth check.
 *
 * Reported rather than driven to zero. The armhole end of this seam is where the
 * two halves of one curve meet and has to be smooth; the neck end is where two
 * different edges meet, and the book's own figure 4 on that page draws a corner
 * there with `blend` beside it.
 */
export function mullerWaistcoatNeckBreak(
  m: MullerWaistcoatMeasures = MULLER_WAISTCOAT_EXAMPLE_MEASURES,
): number {
  const { points: p, edges } = draftMullerWaistcoatPieces(m);
  const sides = joinSides({ onto: edges['back shoulder']!, moving: edges['front shoulder']! });
  return breakAcross(
    edges['back neck']!,
    edges['front edge']!,
    sewnFlat({ ...sides.onto, body: p.chestCB }, { ...sides.moving, body: p.chestCF }),
  );
}

/** The transform that lays this join's moving piece flat against the staying one, in drafting space. */
export function sewnAlong(join: MullerWaistcoatJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/** The three joins in the space the finished pieces are handed back in — y down. */
export function mullerWaistcoatJoins(
  m: MullerWaistcoatMeasures = MULLER_WAISTCOAT_EXAMPLE_MEASURES,
): Joins {
  const { points, edges } = draftMullerWaistcoatPieces(m);
  const set = mullerWaistcoatJoinSet(points, edges);

  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [MullerWaistcoatJoinName, MullerWaistcoatJoin][]) {
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: MullerWaistcoatJoin): JoinDef {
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
