/**
 * How the morning coat is put together: the **shoulder seam**, the **blade seam**, the
 * **sidebody seam**, the **centre back seam** and the **waist seam** — five, where the
 * lounge has three.
 *
 * ---------------------------------------------------------------------------
 * THE SCYE CROSSES THREE OF THEM
 * ---------------------------------------------------------------------------
 * The armhole leaves the back at 15, runs down to N, crosses the blade seam into the
 * sidebody, runs down to the step at 17, crosses the sidebody seam into the forepart and
 * runs back up through 19 and 26 to 25 — where it crosses the shoulder seam. So it is a
 * closed curve made of three drafted edges and three seams, and it is smooth only if all
 * three are crossed smoothly. That was the waistcoat's lesson and the lounge's after it.
 *
 * **Two of the three cannot be laid corner-on-corner, and the book is why.** The armhole
 * is drafted with a gap at each of the two vertical seams — ⅝in at the blade seam (N to
 * NX) and ½in at the sidebody seam (SB to SF, two ¼in steps facing each other). Half of
 * each gap is the two turnings; what is left over is ease the maker works in with an iron.
 * `test/draft/allowances.test.ts` asserts over every registered join that the two pieces'
 * sewing corners land on each other, and these two cannot satisfy it for a reason that is
 * not a defect — the same standing as Diagram 15's own side seam, whose ⅜in of drafted
 * ease keeps it out of the registry-facing list for the same reason. So they stay in
 * `morningCoatJoinSet`, where `morningCoatBreaks` still measures the armhole across them
 * and the draft table still prints them, and only the registry-facing list leaves them
 * out. **This is an open item for the tailor.**
 *
 * ---------------------------------------------------------------------------
 * AND THE WAIST SEAM IS THE ONE NO OTHER DRAFT HERE HAS
 * ---------------------------------------------------------------------------
 * It joins the skirt to *two* pieces — the sidebody's bottom and the forepart's — so it
 * is not one join in this file's sense at all. It is reported as the join between the
 * **forepart** and the skirt, which is the stretch the cut-away front edge crosses, and
 * p. 136's own check on the pair (the skirt's edge being *"slightly longer"*) is measured
 * separately in `morningCoatPieces.ts#waistSeamLengths`.
 */

import { reverseRun, startTangent } from '../../geom/path';
import type { Mat, Path, Point } from '../../geom/types';
import {
  breakAcross,
  insetCorner,
  squareAcross,
  joinSides,
  sewnFlat,
  type JoinDef,
  type JoinOverlap,
  type JoinSide,
  type Joins,
} from '../joins';
import { flipJoinSide, flipPoint, mirrorCrossingEdges, mirrorJoinSides } from '../pieces';
import { JACKET_SEAM_ALLOWANCE, type JacketMeasures } from '../jacketMeasures';
import { draftMorningCoatPieces } from './morningCoatPieces';
import { MORNING_COAT_EXAMPLE_MEASURES, type MorningPoints } from './morningCoat';

/** The five seams this garment is assembled by. */
export type MorningJoinName =
  | 'shoulderSeam'
  | 'bladeSeam'
  | 'sidebodySeam'
  | 'centreBackSeam'
  | 'waistSeam';

/** One join, in **drafting space** (y up). The waistcoat's shape, for the waistcoat's reasons. */
export interface MorningJoin {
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

export function morningCoatJoinSet(
  p: MorningPoints,
  edges: Readonly<Record<string, Path>>,
): Record<MorningJoinName, MorningJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`morningCoatJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const sidebodyScye = edge('sidebody scye');
  const frontScye = edge('front scye');

  // Which side of each seam each piece's body lies on — `joins.ts#JoinSide.body`, and
  // never a flag: `docs/mistakes.md` §19. Each landmark is as far from all of that
  // piece's seams as a point in it can be.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['1'] });
  const inTheSidebody = (side: JoinSide): JoinSide => ({ ...side, body: p['B'] });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['22'] });
  const inTheSkirt = (side: JoinSide): JoinSide => ({ ...side, body: p['33'] });

  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  // Taken at 15/25, the SCYE end, for the waistcoat's reason: that is the end the scye
  // crosses and the scye is what this file exists to check. The two seams are not the
  // same length by design — "24 from 23 is the same as from 8 to 15 on the back, less ¼″"
  // — and the difference is eased on to the forepart.
  const shoulder = joinSides({
    onto: reverseRun(edge('back shoulder')),
    moving: reverseRun(edge('forepart shoulder')),
  });
  const blade = joinSides({ onto: edge('blade seam'), moving: edge('sidebody rear') });
  const side = joinSides({ onto: edge('sidebody front'), moving: edge('forepart back') });
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));
  // Diagram 28 leaves the last six inches free. Walk back from S on that coat.
  const crossing = edges['free front'] ?? edge('cutaway');
  const bottom = edge('forepart bottom');
  const waist = joinSides({
    onto: edges['free front'] ? reverseRun(bottom) : bottom,
    moving: reverseRun(edge('skirt waist')),
  });
  // At J the seam ends on a straight edge. Step square into the forepart
  // by one seam allowance, with no mitre against the free continuation.
  const waistOnto = inTheForepart(waist.onto);
  const inward = squareAcross(waistOnto.along, { x: 0, y: 1 });
  const waistSide = edges['free front']
    ? { ...waistOnto, inset: insetCorner(waistOnto.at, waistOnto.along, inward, A, 0) }
    : cornerOf(waistOnto, crossing, A, A);

  return {
    shoulderSeam: {
      sides: {
        onto: cornerOf(inTheBack(shoulder.onto), backScye, A, A),
        moving: cornerOf(inTheForepart(shoulder.moving), frontScye, A, A),
      },
      // Round the armhole: up the back scye to 15, across the seam, and away down the
      // front scye from 25.
      crossing: { arriving: reverseRun(backScye), leaving: frontScye },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    bladeSeam: {
      sides: {
        onto: cornerOf(inTheBack(blade.onto), reverseRun(backScye), A, A),
        moving: cornerOf(inTheSidebody(blade.moving), sidebodyScye, A, A),
      },
      crossing: { arriving: backScye, leaving: sidebodyScye },
      onto: 'back',
      moving: 'sidebody',
      crossingEdge: 'the scye crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    sidebodySeam: {
      sides: {
        // The crossing edge is the **step**, not the scye: each piece's armhole ends a
        // quarter inch off the seam and the jog between them is what the book draws.
        onto: cornerOf(inTheSidebody(side.onto), reverseRun(edge('sidebody step')), A, A),
        moving: cornerOf(inTheForepart(side.moving), edge('forepart step'), A, A),
      },
      crossing: { arriving: reverseRun(sidebodyScye), leaving: reverseRun(frontScye) },
      onto: 'sidebody',
      moving: 'forepart',
      crossingEdge: 'the scye crosses here',
      toward: p['B'],
      lap: SEAMED,
    },

    centreBackSeam: {
      // A mirror join: the back is sewn to its own reflection, so the crossing edge runs
      // smoothly across only where it meets the seam SQUARE. `morningCoatSeams.ts#backNeck`
      // leaves 0 horizontally for exactly this reason, and this is the check that says so.
      sides: (() => {
        const withCorner = cornerOf({ ...spine.onto, body: p['12'] }, edge('back neck'), 0, 0);
        return { onto: withCorner, moving: withCorner };
      })(),
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      // Off the centre back line, or it would name no side at all.
      toward: p['12'],
      lap: NET,
    },

    waistSeam: {
      sides: {
        onto: waistSide,
        moving: cornerOf(inTheSkirt(waist.moving), edge('skirt front'), A, A),
      },
      // The FRONT EDGE crosses this one, not the scye: the cut-away comes down to 37 on
      // the forepart and the skirt's contour leaves 38 half an inch below it. It is the
      // one join in this draft where the crossing edge is an outside edge of the coat, so
      // a corner in it is a corner a customer sees.
      crossing: { arriving: reverseRun(crossing), leaving: edge('skirt front') },
      onto: 'forepart',
      moving: 'skirt',
      crossingEdge: 'the cut-away front edge crosses here',
      toward: p['22'],
      lap: SEAMED,
    },
  };
}

/**
 * The corner left in the crossing edge at each join, in degrees. Zero is a seam that runs
 * straight on across the stitching; in an armhole it is what stops a sleeve going in.
 */
export function morningCoatBreaks(m: JacketMeasures = MORNING_COAT_EXAMPLE_MEASURES): Record<MorningJoinName, number> {
  const { points, edges } = draftMorningCoatPieces(m);
  return morningCoatBreaksOf(points, edges);
}

export function morningCoatBreaksOf(
  points: MorningPoints,
  edges: Readonly<Record<string, Path>>,
): Record<MorningJoinName, number> {
  const set = morningCoatJoinSet(points, edges);
  const out = {} as Record<MorningJoinName, number>;
  for (const [name, join] of Object.entries(set) as [MorningJoinName, MorningJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/** The transform that lays this join's moving piece flat against the staying one, in drafting space. */
export function sewnAlong(join: MorningJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/**
 * The joins in the space the finished pieces are handed back in — y down.
 *
 * **Three of the five are deliberately not handed over.** The blade seam and the sidebody
 * seam are out for the reason this file's header gives — the armhole is drafted with a gap
 * at each of them, and the generic corners-coincide invariant has no way to say so.
 *
 * **The waist seam is out for a different and simpler reason**: the skirt is drafted ½in
 * low at both ends of its waist edge, *"for the two seams taken when the skirt section is
 * sewn at the waist"*, so 38 sits half an inch below 37 on the paper and the two front
 * corners are half an inch apart by construction. They land on each other when the seam
 * is sewn and not before. All three stay in `morningCoatJoinSet`, where `morningCoatBreaks`
 * measures them and the draft table prints them.
 */
export function morningCoatJoins(m: JacketMeasures = MORNING_COAT_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftMorningCoatPieces(m);
  return morningCoatJoinsOf(points, edges);
}

export function morningCoatJoinsOf(points: MorningPoints, edges: Readonly<Record<string, Path>>): Joins {
  const set = morningCoatJoinSet(points, edges);
  return {
    shoulderSeam: toWorld(set.shoulderSeam),
    centreBackSeam: toWorld(set.centreBackSeam),
  };
}

function toWorld(join: MorningJoin): JoinDef {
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
