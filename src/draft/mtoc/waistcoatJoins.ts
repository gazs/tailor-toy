/**
 * How the waistcoat is put together: the **shoulder seam**, the **side seam** and
 * the **centre back seam**, and the corner each one leaves in the edge that
 * crosses it.
 *
 * ---------------------------------------------------------------------------
 * WHY THE SCYE IS THE WHOLE POINT OF THIS FILE
 * ---------------------------------------------------------------------------
 * Every trouser edge crosses at most one join. The scye crosses **two**: it leaves
 * the back at 11, runs down to 24, crosses into the forepart there and runs back
 * up to 18, which is sewn to 11. So the armhole is a closed curve made of two
 * drafted edges and two seams, and it is smooth only if *both* seams are crossed
 * smoothly. A corner at either one is a corner in the finished armhole — and an
 * armhole with a corner in it will not take a sleeve, which is the reason the
 * tailor wants this right before the coat drafts borrow the shape.
 *
 * So the two joins here are not scenery for the viewer. They are the instrument
 * that says whether the scye is one curve or three pieces of one.
 *
 * ---------------------------------------------------------------------------
 * WHICH END OF THE SHOULDER SEAM THE JOIN IS TAKEN AT
 * ---------------------------------------------------------------------------
 * The shoulder seam has a landmark at each end — 6 and 16 at the neck, 11 and 18 at
 * the scye — and the two are **not quite the same length**: 4.947in on the back
 * against 4.830in on the forepart, the back longer by 0.117in. Two ends and one
 * alignment, so one of them has to be chosen.
 *
 * Taken at **11/18**, the scye end, because that is the end the scye crosses and the
 * scye is what this join exists to check. Aligning at the neck instead would leave the
 * two shoulder points an eighth of an inch apart and the armhole torn, which says
 * nothing about the shaping.
 *
 * The eighth of an inch is **drafted in on purpose**, by an instruction that says so:
 * *"17 from 16 is ¼″ less than from 6 to 11 on the back."* The book measures the
 * forepart's shoulder off the back's and makes it a quarter inch shorter, and then
 * dropping 18 half an inch below 17 gives most of that back. So the back comes out a
 * little the longer, which is what a shoulder seam wants — and it is the draft that
 * says so, not a note about sewing.
 *
 * ---------------------------------------------------------------------------
 * THE SIDE SEAM IS SEWN ONLY PART OF THE WAY
 * ---------------------------------------------------------------------------
 * *"Slits are often made at the bottom of the side-seams … about 1½″ up from the
 * bottom edge"* (p. 81), and the tailor: *"the back IS longer. the pieces are only
 * joined until the balance mark above."* The transform is unaffected — the pieces
 * are laid flat along the part that *is* sewn, and the alignment chord is 2in from
 * 24, at the far end from the slit — but the ghost shows the two hems overlapping
 * below the slit, and that is the garment, not an error.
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
import { WAISTCOAT_EXAMPLE_MEASURES, WAISTCOAT_SEAM_ALLOWANCE, type WaistcoatMeasures } from '../waistcoatMeasures';
import { draftWaistcoatPieces } from './waistcoatPieces';
import type { WaistcoatPoints } from './singleBreastedWaistcoat';

/** The three seams this garment is assembled by. A subset of `JoinName`. */
export type WaistcoatJoinName = 'shoulderSeam' | 'sideSeam' | 'centreBackSeam';

/**
 * One join, in **drafting space** (y up), with everything needed either to lay the
 * pieces flat or to measure the corner left in the edge that crosses.
 *
 * Kept in drafting space because that is where the edges are built, and because the
 * corner is the same number either way: the flip to world space is a reflection, and
 * a reflection preserves the angle between two directions. Only `waistcoatJoins`
 * converts, and it does it in one place.
 */
export interface WaistcoatJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  /** The edge that crosses the stitching: this piece's, running **into** the corner, and the other's running **out** of it. */
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  /** A landmark in the **onto** piece's body — the direction the moving piece laps in. */
  readonly toward: Point;
  /** The two pieces' allowances added together, and the staying piece's share of it. */
  readonly lap: { readonly by: number; readonly ontoAllowance: number };
}

const A = WAISTCOAT_SEAM_ALLOWANCE;

/** The centre back is drafted net — `waistcoatPieces.ts#CENTRE_BACK_NET`. */
const CENTRE_BACK_NET = 0;

/** Both pieces carry ¼in on the seams they are sewn by, so they lap by the two together. */
const SEAMED = { by: 2 * A, ontoAllowance: A };

/**
 * ...except the centre back, which is drafted **net** on both sides, so there is
 * nothing to lap: the two drafted lines *are* the sewing line and they coincide.
 *
 * Recorded as a zero rather than left out. An absent lap means "this draft has not
 * worked its allowances out"; a zero means "worked out, and it is none", which is a
 * different statement and the true one here. See `waistcoatPieces.ts#CENTRE_BACK_NET`.
 */
const NET = { by: 0, ontoAllowance: 0 };

/**
 * The three joins, from a drafted set of pieces.
 *
 * `edges` is `draftWaistcoatPieces`' own map, so the runs the joins are taken from
 * are the very runs the outlines were built from — not a second construction of the
 * same seams that could drift out of step with them.
 */
export function waistcoatJoinSet(
  p: WaistcoatPoints,
  edges: Readonly<Record<string, Path>>,
): Record<WaistcoatJoinName, WaistcoatJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`waistcoatJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const frontScye = edge('front scye');

  // Which side of each seam each piece's body lies on — see `joins.ts#JoinSide.body`,
  // and `sewnFlat` for why it decides the whole shape of the transform. Both are
  // landmarks on the garment's own two centre lines, as far from any of these three
  // seams as a point in that piece can be: 1 is the centre back on the chest line and
  // 15 the centre front on the same line.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['1'] });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['15'] });

  /**
   * Where a piece's two sewing lines meet at a join corner: one allowance in along the
   * seam, one in along the edge that crosses it. The two must land on each other once the
   * pieces are sewn, and `joins.ts#sewnFlat` uses them to lap by exactly that.
   *
   * `crossing` is the direction that edge leaves the corner in — read off the run rather
   * than a chord, because it is a corner and the corner is local.
   */
  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  // The forepart's side of the shoulder seam is **18 → 16, not 18 → C**, and one word does
  // it: *"Continue the run of forepart shoulder ¾″ **beyond** 16 to C."* You continue a run
  // beyond where it had got to, so the shoulder run's own end is 16 — which is also where
  // the book measures it from, placing 17 and then 18 off 16. What lies between 16 and C is
  // the top of the opening, where the neck-pieces are attached, and it is not sewn to the
  // back.
  //
  // Taking the outline's whole C→18 stretch instead changed no geometry — 18, 16 and C are
  // collinear, so the alignment chord is the same line — but it drew ¾in of forepart
  // hanging past the end of the back's seam in the ghost, and it made the two seams look
  // ⅝in different when the seams that are actually sewn differ by 0.117in.
  const shoulder = joinSides({
    onto: reverseRun(edge('back shoulder')),
    moving: { start: { ...p['18'] }, segments: [{ kind: 'line', to: { ...p['16'] } }] },
  });
  const side = joinSides({ onto: edge('back side seam'), moving: edge('forepart side seam') });
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));

  return {
    // ---- the shoulder seam, at 11 and 18 --------------------------------------
    //
    // Both edges walked FROM the shoulder point toward the neck, which is what a
    // `JoinSide` wants: `along` points away from the corner, down the seam.
    shoulderSeam: {
      sides: {
        // The scye is what crosses here, so the corner is one allowance in along the
        // shoulder seam and one in along the scye — 11 on the back, 18 on the forepart.
        onto: cornerOf(inTheBack(shoulder.onto), backScye, A, A),
        moving: cornerOf(inTheForepart(shoulder.moving), frontScye, A, A),
      },
      crossing: {
        // Round the armhole: up the back scye to 11, across the seam, and away
        // down the front scye from 18. Reversed for the first because `backScye`
        // is drafted 11 -> 24 and this arrives at 11 rather than leaving it.
        arriving: reverseRun(backScye),
        leaving: frontScye,
      },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    // ---- the side seam, at 24 on both pieces -----------------------------------
    //
    // The one corner in this draft that both pieces genuinely share: *"shape the
    // back side-seam from 24…"*, *"shape the forepart side-seam from 24…"*. No
    // trouser draft here manages that — their two side seams leave a shared corner
    // up to 7.36° apart.
    sideSeam: {
      sides: {
        // The scye again, at 24, and both halves arrive there level while both side seams
        // leave squared down — so this corner comes out square and the lap is the same
        // either way. Given anyway, because "it happens to be square here" is not a reason
        // to leave the exact form unused.
        onto: cornerOf(inTheBack(side.onto), reverseRun(backScye), A, A),
        moving: cornerOf(inTheForepart(side.moving), reverseRun(frontScye), A, A),
      },
      crossing: {
        // Continuing the same way round the armhole: down the back scye into 24,
        // then away up the front scye, which is drafted 18 -> 24 and so is walked
        // backwards here.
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
    // A mirror join, the kind the fly and seat seams are: the back is sewn to its own
    // reflection, so the crossing edge runs smoothly across only where it meets the
    // seam SQUARE. `waistcoatSeams.ts#backNeck` leaves 0 horizontally for exactly
    // this reason, and this is the check that says so.
    centreBackSeam: {
      // The seam walked from 0 downward — `centreBackSeam` is drafted 4 -> 0, the way
      // the outline ring walks it, and a join side sets off from its corner.
      //
      // Both sides are the SAME side, so both name the same body and it comes out
      // stacked, which is right: a piece and its own reflection are the two leaves of
      // a closed book however the draft is laid out. 10 rather than 1 because 1 is on
      // the centre back line, and a landmark on the seam names no side of it.
      sides: (() => {
        // The back neck crosses, and the centre back is NET — so the corner is 0 in from
        // the seam and ¼in in from the neck. Both sides are the same side, so both get the
        // same corner and the lap comes out as nothing, which is what a net seam laps by.
        const withCorner = cornerOf({ ...spine.onto, body: p['10'] }, edge('back neck'), CENTRE_BACK_NET, A);
        return { onto: withCorner, moving: withCorner };
      })(),
      // Only ONE of the two crossings the source README's join table names is shown
      // here. The back's bottom edge crosses this join at 4 exactly as the neck does
      // at 0, and it is square by construction — the tailor: "the hem should be
      // squared at 4. that will be sewn up into a continuous hemline" — pinned in
      // `waistcoatSeams.ts#backHem` and by its test, just not displayed as this
      // join's crossing, which carries one edge.
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      // Off the centre back line, or it would name no side at all. The lap is zero
      // here, so nothing moves either way — but a landmark that cannot answer the
      // question is worse than one that does not need to.
      toward: p['10'],
      lap: NET,
    },
  };
}

/**
 * The corner left in the crossing edge at each join, in degrees. Zero is a seam that
 * runs straight on across the stitching; anything else is what a tailor blends out,
 * and in an armhole it is what stops a sleeve going in.
 */
export function waistcoatBreaks(
  m: WaistcoatMeasures = WAISTCOAT_EXAMPLE_MEASURES,
): Record<WaistcoatJoinName, number> {
  const { points, edges } = draftWaistcoatPieces(m);
  const set = waistcoatJoinSet(points, edges);
  const out = {} as Record<WaistcoatJoinName, number>;
  for (const [name, join] of Object.entries(set) as [WaistcoatJoinName, WaistcoatJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/** The transform that lays this join's moving piece flat against the staying one, in drafting space. */
export function sewnAlong(join: WaistcoatJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/**
 * The three joins in the space the finished pieces are handed back in — y down, the
 * flip `pieces.ts#FLIP` applies to the outlines.
 *
 * The same one-place conversion `trouserModule.ts#trouserJoins` does for the trouser
 * drafts, and for the same reason: doing it at each call site was three identical
 * incantations that could each be got wrong on its own.
 */
export function waistcoatJoins(m: WaistcoatMeasures = WAISTCOAT_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftWaistcoatPieces(m);
  const set = waistcoatJoinSet(points, edges);

  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [WaistcoatJoinName, WaistcoatJoin][]) {
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: WaistcoatJoin): JoinDef {
  // Handed over rather than left to `waistcoatBreaks`, so the number reaches anything
  // reading the registry. Without it `draft:table` printed "corner not worked out"
  // against all three of this draft's joins — the three the source README argues are
  // square by construction, and the whole reason `waistcoatJoins.ts` exists.
  const corner = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  const overlap: JoinOverlap = {
    by: join.lap.by,
    ontoAllowance: join.lap.ontoAllowance,
    toward: flipPoint(join.toward),
  };
  return {
    onto: { pieceLabel: join.onto, side: flipJoinSide(join.sides.onto) },
    moving: { pieceLabel: join.moving, side: flipJoinSide(join.sides.moving) },
    crossingEdge: join.crossingEdge,
    breakDeg: corner,
    overlap,
  };
}
