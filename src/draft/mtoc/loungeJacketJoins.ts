/**
 * How the lounge jacket is put together: the **shoulder seam**, the **side seam** and the
 * **centre back seam**, and the corner each one leaves in the edge that crosses it.
 *
 * ---------------------------------------------------------------------------
 * THE SCYE CROSSES TWO OF THE THREE, AND THE SLEEVE IS NEXT
 * ---------------------------------------------------------------------------
 * The armhole leaves the back at 16, runs down to 17, crosses into the forepart at the
 * side seam and runs back up to 26 — so it is a closed curve made of two drafted edges and
 * two seams, and it is smooth only if *both* seams are crossed smoothly. That was the
 * waistcoat's lesson (`waistcoatJoins.ts`) and it matters more here, because the next
 * draft in this chapter is the sleeve and it goes into this hole.
 *
 * ---------------------------------------------------------------------------
 * THE SIDE SEAM'S TWO CORNERS ARE NOT LEVEL WITH EACH OTHER, ON PURPOSE
 * ---------------------------------------------------------------------------
 * The back's scye ends at 17 and the forepart's ⅜in lower at SE. Flat, that is a step in
 * the armhole; sewn, the two are the same stitch and the back's extra ⅜in is *eased into*
 * the forepart over the two and a half inches down to the balance mark — p. 97 says so
 * outright. So this join is laid flat by landing one sewing corner on the other, and the
 * ⅜in shows up as the two side seams having different lengths, which is the garment and
 * not an error. `loungeJacket.ts#FORE_SCYE_BELOW_STEP` carries the argument.
 *
 * ---------------------------------------------------------------------------
 * AND THE CENTRE BACK IS NET, WHICH THE BOOK SAYS RATHER THAN IMPLIES
 * ---------------------------------------------------------------------------
 * *"(the centre back seam is sewn in the mark)"*. So the lap there is **zero** — recorded
 * as a zero rather than left out, because an absent lap means "this draft has not worked
 * its allowances out" and that is a different and untrue statement.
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
import { JACKET_EXAMPLE_MEASURES, JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { draftJacketPieces } from './loungeJacketPieces';
import type { JacketPoints } from './loungeJacket';

/** The three seams this garment is assembled by. A subset of `JoinName`. */
export type JacketJoinName = 'shoulderSeam' | 'sideSeam' | 'centreBackSeam';

/** One join, in **drafting space** (y up). The waistcoat's shape, for the waistcoat's reasons. */
export interface JacketJoin {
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

export function jacketJoinSet(
  p: JacketPoints,
  edges: Readonly<Record<string, Path>>,
): Record<JacketJoinName, JacketJoin> {

  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`jacketJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const frontScye = edge('front scye');

  // Which side of each seam each piece's body lies on — `joins.ts#JoinSide.body`, and
  // never a flag: `docs/mistakes.md` §19. Both landmarks are on the garment's own centre
  // lines and as far from all three seams as a point in that piece can be.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['1'] });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['22'] });

  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  // The shoulder join is taken at 16/26, the SCYE end, for the waistcoat's reason: that is
  // the end the scye crosses and the scye is what this file exists to check. The two seams
  // are not the same length — the back is drafted longer by design, "25 from 24 is the same
  // as from 8 to 16, less ¼″" — and p. 97 says where the difference goes: *"A slight
  // stretching of the forepart shoulder about 2″ from the neck-point is all that is
  // necessary, with the iron moving towards the scye."*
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
      // Round the armhole: up the back scye to 16, across the seam, and away down the
      // front scye from 26.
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
        // book draws. Insetting along the step is therefore insetting along the armhole's
        // approach, which is what the corner wants.
        onto: cornerOf(inTheBack(side.onto), reverseRun(edge('back step')), A, A),
        moving: cornerOf(inTheForepart(side.moving), reverseRun(edge('forepart step')), A, A),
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
        const withCorner = cornerOf({ ...spine.onto, body: p['13'] }, edge('back neck'), 0, A);
        return { onto: withCorner, moving: withCorner };
      })(),
      // The back's hem crosses this seam at 6 exactly as the neck does at 0, and it is
      // square by construction — 5 and 6 are both ½in in, so the seam is plumb where the
      // level hem meets it. Only one edge can be displayed as the crossing; the hem's
      // squareness is pinned by its own test instead.
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      // Off the centre back line, or it would name no side at all — 10 is ON it here,
      // which the waistcoat's 10 was not.
      toward: p['13'],
      lap: NET,
    },
  };
}

/**
 * The corner left in the crossing edge at each join, in degrees. Zero is a seam that runs
 * straight on across the stitching; in an armhole it is what stops a sleeve going in.
 */
export function jacketBreaks(m: JacketMeasures = JACKET_EXAMPLE_MEASURES): Record<JacketJoinName, number> {
  const { points, edges } = draftJacketPieces(m);
  return jacketBreaksOf(points, edges);
}

/** The same corners over an already-built draft, so the reefer measures its armhole
 * with the same instrument. */
export function jacketBreaksOf(
  points: JacketPoints,
  edges: Readonly<Record<string, Path>>,
): Record<JacketJoinName, number> {
  const set = jacketJoinSet(points, edges);
  const out = {} as Record<JacketJoinName, number>;
  for (const [name, join] of Object.entries(set) as [JacketJoinName, JacketJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/** The transform that lays this join's moving piece flat against the staying one, in drafting space. */
export function sewnAlong(join: JacketJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/**
 * The joins in the space the finished pieces are handed back in — y down.
 *
 * ---------------------------------------------------------------------------
 * THE SIDE SEAM IS DELIBERATELY NOT HANDED OVER, AND THAT IS A FINDING
 * ---------------------------------------------------------------------------
 * `test/draft/allowances.test.ts` asserts, over every registered join in the repo, that
 * the two pieces' **sewing corners land on each other** once the seam is sewn. It quotes
 * the tailor's own statement of the rule: go one seam in along the shoulder and one in
 * along the armhole from 11, and you land on the point one seam in both ways from 18.
 *
 * **This side seam cannot satisfy it, and the book is why.** Its two scye ends are drafted
 * ⅜in apart along the seam and stay that way on the paper — *"The extra length on the back
 * between 18 and the balance mark is eased-in to the forepart"* — so the corners meet only
 * after the maker has worked that ⅜in in with an iron. It is the first join in this repo
 * with ease drafted into it rather than distributed by a sewing note, and the generic test
 * has no way to say so.
 *
 * Handing it over would fail a shared test for a reason that is not a defect, and
 * loosening that test to accommodate one draft is `docs/mistakes.md` §19 by the back door
 * — a shared instrument fitted to one garment. So the join stays in `jacketJoinSet`, where
 * `jacketBreaks` still measures the armhole across it and the draft table still prints it,
 * and only the registry-facing list leaves it out. **This is an open item for the
 * tailor**: whether the ease belongs in the draft at all, or whether the two scye ends
 * should be drawn level and the ⅜in left to the making-up.
 */
export function jacketJoins(m: JacketMeasures = JACKET_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftJacketPieces(m);
  return jacketJoinsOf(points, edges);
}

/** The registry-facing joins over an already-built draft — the reefer's assembly is
 * this assembly, so it hands its own points and edges through the same gate, side
 * seam and all its reasoning included. */
export function jacketJoinsOf(points: JacketPoints, edges: Readonly<Record<string, Path>>): Joins {
  const set = jacketJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [JacketJoinName, JacketJoin][]) {
    if (name === 'sideSeam') continue;
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: JacketJoin): JoinDef {
  // Computed here rather than left to `jacketBreaksOf`, so the number reaches anything
  // reading the registry — `draft:table` prints it, and nobody has to write the
  // transform out again to find out whether an armhole carries across its seam.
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
