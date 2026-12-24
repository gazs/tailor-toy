/**
 * How the overcoat is put together: the **shoulder seam**, the **side seam** and the
 * **centre back seam**, and the corner each one leaves in the edge that crosses it.
 *
 * ---------------------------------------------------------------------------
 * THE SCYE CROSSES TWO OF THE THREE
 * ---------------------------------------------------------------------------
 * The armhole leaves the back at 15, runs down to BS, crosses into the forepart at the side
 * seam and runs back up to 25 — so it is a closed curve made of two drafted edges and two
 * seams, and it is smooth only if *both* seams are crossed smoothly. It has to be checked
 * **joined, not flat**: flat, the two ¼in steps facing each other look like a jog in the
 * outline and nothing more.
 *
 * ---------------------------------------------------------------------------
 * THE SIDE SEAM'S TWO CORNERS ARE NOT LEVEL WITH EACH OTHER, ON PURPOSE
 * ---------------------------------------------------------------------------
 * The back's scye ends at BS and the forepart's ¼in lower at SE — *"Form a 'step' at the top
 * of forepart side-seam here, as on the back, but ¼″ lower"* — and p. 143 says what happens
 * to the quarter inch: *"The little extra length on the back is eased in to the forepart
 * side-seam, as indicated by the wavy line at that part."* So flat that is a step in the
 * armhole; sewn, the two are the same stitch and the back's extra quarter is worked in over
 * the four inches down to the balance mark.
 *
 * That is the lounge's ⅜in with a smaller number on it, and it has the same consequence:
 * this join **cannot** satisfy the generic sewing-corner assertion in
 * `test/draft/allowances.test.ts`, because the corners only meet after the maker has worked
 * the ease in with an iron. It stays in `overcoatJoinSet`, where `overcoatBreaks` measures
 * the armhole across it and `draft:table` prints it, and only the registry-facing list
 * leaves it out. `loungeJacketJoins.ts` carries the full argument.
 *
 * ---------------------------------------------------------------------------
 * AND THE HEM CROSSES THE CENTRE BACK OFF SQUARE, WHICH IS THE VENT
 * ---------------------------------------------------------------------------
 * On the lounge the back's hem meets its centre back seam dead square for nothing — 5 and 6
 * are both ½in in, so the seam is plumb where the level hem reaches it. **Here it is not**:
 * 6 is ½in in and 5 is on the construction line, so the seam arrives at the hem leaning
 * about 1.5°, and p. 144 asks for exactly that — *"the run of the back seam from 6 to 5 is
 * slightly outward in tendency. This will allow a certain amount of 'spring' for the vent,
 * an essential feature."* A mirror join carries a direction onto its own reflection only
 * where the crossing edge meets it square, so the finished hem has a shallow V at the centre
 * back. That V is the vent's spring, and it is the book's.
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
import { draftOvercoatPieces, OVERCOAT_EXAMPLE_MEASURES } from './overcoatPieces';
import type { OvercoatPoints } from './overcoat';

/** The three seams this garment is assembled by. A subset of `JoinName`. */
export type OvercoatJoinName = 'shoulderSeam' | 'sideSeam' | 'centreBackSeam';

/** One join, in **drafting space** (y up). */
export interface OvercoatJoin {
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

export function overcoatJoinSet(
  p: OvercoatPoints,
  edges: Readonly<Record<string, Path>>,
): Record<OvercoatJoinName, OvercoatJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`overcoatJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const frontScye = edge('front scye');

  // Which side of each seam each piece's body lies on — `joins.ts#JoinSide.body`, and never
  // a flag: `docs/mistakes.md` §19. Both landmarks are on the garment's own centre lines.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['2'] });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['22'] });

  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  // Taken at 15/25, the SCYE end, because that is the end the scye crosses and the scye is
  // what this file exists to check. The two seams are not the same length: the back is
  // drafted longer by design, "the same as that between 8 and 15 on the back, less ⅜″".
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
      crossing: { arriving: reverseRun(backScye), leaving: frontScye },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['2'],
      lap: SEAMED,
    },

    sideSeam: {
      sides: {
        // The crossing edge here is the **step**, not the scye: the armhole's own end sits a
        // quarter inch off the seam on each piece and the jog between them is what the book
        // draws twice, once on each side and a quarter inch apart.
        onto: cornerOf(inTheBack(side.onto), reverseRun(edge('back step')), A, A),
        moving: cornerOf(inTheForepart(side.moving), reverseRun(edge('forepart step')), A, A),
      },
      crossing: { arriving: backScye, leaving: reverseRun(frontScye) },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['2'],
      lap: SEAMED,
    },

    centreBackSeam: {
      // A mirror join: the back is sewn to its own reflection, so the crossing edge runs
      // smoothly across only where it meets the seam SQUARE. `overcoatSeams.ts#backNeck`
      // leaves 0 horizontally for exactly that reason, and this is the check that says so.
      sides: (() => {
        const withCorner = cornerOf({ ...spine.onto, body: p['13'] }, edge('back neck'), 0, 0);
        return { onto: withCorner, moving: withCorner };
      })(),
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
export function overcoatBreaks(m: JacketMeasures = OVERCOAT_EXAMPLE_MEASURES): Record<OvercoatJoinName, number> {
  const { points, edges } = draftOvercoatPieces(m);
  return overcoatBreaksOf(points, edges);
}

export function overcoatBreaksOf(
  points: OvercoatPoints,
  edges: Readonly<Record<string, Path>>,
): Record<OvercoatJoinName, number> {
  const set = overcoatJoinSet(points, edges);
  const out = {} as Record<OvercoatJoinName, number>;
  for (const [name, join] of Object.entries(set) as [OvercoatJoinName, OvercoatJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/** The transform that lays this join's moving piece flat against the staying one, in drafting space. */
export function sewnAlong(join: OvercoatJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/**
 * The joins in the space the finished pieces are handed back in — y down. The **side seam is
 * deliberately not handed over**, for the reason this file's header gives.
 */
export function overcoatJoins(m: JacketMeasures = OVERCOAT_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftOvercoatPieces(m);
  return overcoatJoinsOf(points, edges);
}

export function overcoatJoinsOf(points: OvercoatPoints, edges: Readonly<Record<string, Path>>): Joins {
  const set = overcoatJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [OvercoatJoinName, OvercoatJoin][]) {
    if (name === 'sideSeam') continue;
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: OvercoatJoin): JoinDef {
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
