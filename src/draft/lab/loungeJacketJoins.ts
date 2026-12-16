/**
 * How the LAB lounge jacket is put together: the **shoulder seam**, the **side seam**, the
 * **side panel seam** and the **centre back seam**, and the corner each one leaves in the
 * edge that crosses it.
 *
 * ---------------------------------------------------------------------------
 * FOUR JOINS, BECAUSE THERE ARE THREE BODY PIECES
 * ---------------------------------------------------------------------------
 * The two Tailor and Cutter lounges have three joins between two pieces. This one cuts a
 * sidebody, so there are two vertical body seams instead of one, and they take the names
 * Müller's suit jacket already minted for the same situation (`joins.ts#JoinName`):
 *
 *   `shoulderSeam`    back to forepart; the **armhole** crosses it, at 13 / 29
 *   `sideSeam`        back to **sidebody**; the armhole again, at S / 9
 *   `sidePanelSeam`   sidebody to forepart; the armhole a third time, at 39
 *   `centreBackSeam`  back to its own reflection — a mirror join, and NOT stitching: the
 *                     back is cut whole. Kept because the **back neck** crosses it
 *
 * **So the armhole crosses three of the four.** On the waistcoat it crossed two and that
 * was already the thing that file existed to check; a coat with a sidebody has one more.
 *
 * ---------------------------------------------------------------------------
 * AND S IS THE SEAM LINE, WHICH IS WHAT MAKES THE SIDE SEAM MEET
 * ---------------------------------------------------------------------------
 * `sideSeam` was the open question on this draft: the back's armhole appeared to end two
 * and a half inches above where the sidebody's began, the two seam edges came out 2.5in
 * different in length, and the armhole turned 66° crossing the stitching. The tailor
 * settled it, and the answer is in the halving of 14 → 15 that the notes already print:
 *
 * > *"S-39 is the underarm curve. A step (seam) left from S is the top corner of the
 * > sidebody, which connects to 9."*
 *
 * **S is the sewing line.** The back's quarter inch laps forward past it to 15 and the
 * sidebody's laps back past it to 14, so the two cut edges stand half an inch apart at the
 * top while their sewing lines start at the same point — which is what *"split in half"*
 * is for. `insetCorner` puts the two corners at (8.495, −6.500) and (8.500, −6.500).
 *
 * What is left is a **10.8° turn in the armhole** at the stitching, and it is a shape
 * difference rather than a reading: the back's side seam is hollowed and leaves 15 running
 * 10.7° off plumb, the sidebody's back edge is ruled and leaves 14 plumb, so sewing them
 * rotates the sidebody by that much. The committed hollow is the floor of what the back's
 * own two ends allow, so this is the least it can be without moving a drafted point. It is
 * printed rather than tuned away.
 */

import { reverseRun, startTangent } from '../../geom/path';
import { halfway } from '../bookGeometry';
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
import { LAB_JACKET_EXAMPLE_MEASURES, LAB_SEAM_ALLOWANCE, type LabJacketMeasures } from './labMeasures';
import { draftLabJacketPieces } from './loungeJacketPieces';
import type { LabJacketPoints } from './loungeJacket';

/** The four seams this garment is assembled by. A subset of `JoinName`. */
export type LabJacketJoinName = 'shoulderSeam' | 'sideSeam' | 'sidePanelSeam' | 'centreBackSeam';

/** One join, in **drafting space** (y up). */
export interface LabJacketJoin {
  readonly sides: { readonly onto: JoinSide; readonly moving: JoinSide };
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly onto: string;
  readonly moving: string;
  readonly crossingEdge: string;
  readonly toward: Point;
  readonly lap: { readonly by: number; readonly ontoAllowance: number };
}

const A = LAB_SEAM_ALLOWANCE;

/** Both pieces carry ¼in on every seam — *"the usual places"* — so they lap by the two together. */
const SEAMED = { by: 2 * A, ontoAllowance: A };

/**
 * ...except the centre back, which is **not a seam at all** — tailor's reading, and the
 * same as MTOC's lounge. The back is cut whole; the ½in in at the waist and the ¼ out
 * again at the seat and the hem are shaping, and they press open. So no turning there.
 */
const NET = { by: 0, ontoAllowance: 0 };

export function labJacketJoinSet(
  p: LabJacketPoints,
  edges: Readonly<Record<string, Path>>,
): Record<LabJacketJoinName, LabJacketJoin> {
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`labJacketJoinSet: no edge called ${name}`);
    return found;
  };

  const backScye = edge('back scye');
  const sidebodyScye = edge('sidebody scye');
  const frontScye = edge('front scye');

  // Which side of each seam each piece's body lies on — `joins.ts#JoinSide.body`, and
  // never a flag: `docs/mistakes.md` §19.
  const inTheBack = (side: JoinSide): JoinSide => ({ ...side, body: p['1'] });
  // The sidebody is the one piece here with no drafted point in its middle: 41 sits on the
  // under-arm cut's own line, and 31 and 18 are on its back edge, so none of them names a
  // side of the seam they bound. Halfway between 18 and 44 does — it stands two and a half
  // inches inside the back edge and three inside the front one.
  const inTheSidebody = (side: JoinSide): JoinSide => ({ ...side, body: halfway(p['18'], p['44']) });
  const inTheForepart = (side: JoinSide): JoinSide => ({ ...side, body: p['22'] });

  const cornerOf = (side: JoinSide, crossing: Path, seamBy: number, crossingBy: number): JoinSide => ({
    ...side,
    inset: insetCorner(side.at, side.along, startTangent(crossing.start, crossing.segments), seamBy, crossingBy),
  });

  // The shoulder join is taken at 13 / 29 — the SCYE end, because that is the end the scye
  // crosses. The two seams are not the same length by design: "measure 8-13, take ¼" off",
  // and the quarter inch is got back by stretching the forepart onto the back.
  const shoulder = joinSides({
    onto: reverseRun(edge('back shoulder')),
    moving: reverseRun(edge('forepart shoulder')),
  });
  const side = joinSides({ onto: edge('back side seam'), moving: reverseRun(edge('sidebody back')) });
  const sidePanel = joinSides({ onto: edge('sidebody front'), moving: edge('forepart side seam') });
  // Taken at 0, the END the back neck crosses — the run is built from 4X upward, so it is
  // reversed to put the corner at the neck rather than at the hem.
  const spine = mirrorJoinSides(reverseRun(edge('centre back seam')));

  return {
    shoulderSeam: {
      sides: {
        onto: cornerOf(inTheBack(shoulder.onto), backScye, A, A),
        moving: cornerOf(inTheForepart(shoulder.moving), frontScye, A, A),
      },
      // Round the armhole: up the back scye to 13, across the seam, and away down the front
      // scye from 29.
      crossing: { arriving: reverseRun(backScye), leaving: frontScye },
      onto: 'back',
      moving: 'forepart',
      crossingEdge: 'the armhole crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    sideSeam: {
      sides: {
        // The crossing edge at BOTH corners is the ¼in flat, not the armhole. S is the
        // sewing line and each piece's allowance laps past it toward the other — forward
        // to 15 on the back, back to 14 on the sidebody — so what leaves each cut corner
        // is that piece's own step. Both flats are NET, so the sewing corner is one seam
        // in along the seam and nothing in along the step, which is what puts the two
        // corners on each other at S.
        onto: cornerOf(inTheBack(side.onto), reverseRun(edge('back step')), A, 0),
        moving: cornerOf(inTheSidebody(side.moving), edge('sidebody step'), A, 0),
      },
      crossing: { arriving: backScye, leaving: sidebodyScye },
      onto: 'back',
      moving: 'sidebody',
      crossingEdge: 'the armhole crosses here',
      toward: p['1'],
      lap: SEAMED,
    },

    sidePanelSeam: {
      sides: {
        onto: cornerOf(inTheSidebody(sidePanel.onto), reverseRun(sidebodyScye), A, A),
        moving: cornerOf(inTheForepart(sidePanel.moving), reverseRun(frontScye), A, A),
      },
      // Both edges leave 39, so the armhole arrives along the sidebody's level underarm and
      // leaves along the forepart's — which is drafted to arrive at 39 level for exactly
      // this reason. This is the one armhole crossing on the draft that is settled by
      // construction rather than left to a figure.
      crossing: { arriving: sidebodyScye, leaving: reverseRun(frontScye) },
      onto: 'sidebody',
      moving: 'forepart',
      crossingEdge: 'the armhole crosses here',
      toward: halfway(p['18'], p['44']),
      lap: SEAMED,
    },

    centreBackSeam: {
      // **Not a seam, and registered anyway** — the tailor's reading, and MTOC's lounge is
      // the same: the back is cut whole and the shaping at the waist presses open. What the
      // join is for is the BACK NECK: laid against its own reflection, the neckline runs on
      // across the centre back only where it meets it SQUARE, which is why
      // `loungeJacketSeams.ts#backNeck` leaves 0 horizontally. That check is worth keeping
      // whether or not there is any stitching.
      sides: (() => {
        // Net, so the corner is 0 in from the centre back and ¼in in from the neck.
        const withCorner = cornerOf({ ...spine.onto, body: p['9'] }, edge('back neck'), 0, A);
        return { onto: withCorner, moving: withCorner };
      })(),
      // The back's hem crosses this seam at 4X exactly as the neck does at 0, and it is
      // square by construction — the hem is level and the seam is plumb between 3X and 4X.
      // Only one edge can be displayed as the crossing; the hem's squareness is its own
      // check.
      crossing: mirrorCrossingEdges(edge('back neck')),
      onto: 'back',
      moving: 'back',
      crossingEdge: 'the back neck crosses here',
      // Off the centre back line, or it would name no side at all.
      toward: p['9'],
      lap: NET,
    },
  };
}

/**
 * The corner left in the crossing edge at each join, in degrees. Zero is a seam that runs
 * straight on across the stitching; in an armhole it is what stops a sleeve going in.
 */
export function labJacketBreaks(
  m: LabJacketMeasures = LAB_JACKET_EXAMPLE_MEASURES,
): Record<LabJacketJoinName, number> {
  const { points, edges } = draftLabJacketPieces(m);
  const set = labJacketJoinSet(points, edges);
  const out = {} as Record<LabJacketJoinName, number>;
  for (const [name, join] of Object.entries(set) as [LabJacketJoinName, LabJacketJoin][]) {
    out[name] = breakAcross(join.crossing.arriving, join.crossing.leaving, sewnAlong(join));
  }
  return out;
}

/** The transform that lays this join's moving piece flat against the staying one, in drafting space. */
export function sewnAlong(join: LabJacketJoin): Mat {
  return sewnFlat(join.sides.onto, join.sides.moving);
}

/**
 * The joins in the space the finished pieces are handed back in — y down.
 *
 * **The side seam is not handed over, and the reason is now the instrument rather than the
 * draft.** `test/draft/allowances.test.ts` asserts, over every registered join, that the
 * two pieces' sewing corners land on each other once the seam is sewn, and it finds each
 * corner as the vertex of that piece's offset ring **nearest the join's own cut corner**.
 *
 * The corners themselves land: `insetCorner` puts the back's at (8.495, −6.500) and the
 * sidebody's at (8.500, −6.500), five thousandths apart, both of them S. But each piece's
 * step is net and a seam runs off each end of it, so each sewing line carries **two**
 * mitres near the corner — and on the sidebody the nearer to the cut corner at 14 is the
 * step's own start, not the seam's, so the test compares the back's seam mitre with the
 * sidebody's step mitre and gets the quarter inch between them. First Course's lounge is
 * withheld for exactly this, at exactly this seam, and says so at length; loosening a
 * shared test to accommodate one draft is `docs/mistakes.md` §19 by the back door.
 *
 * So the join stays in `labJacketJoinSet`, where `labJacketBreaks` measures the armhole
 * across it and the draft table prints it, and only the registry-facing list leaves it out.
 */
export function labJacketJoins(m: LabJacketMeasures = LAB_JACKET_EXAMPLE_MEASURES): Joins {
  const { points, edges } = draftLabJacketPieces(m);
  const set = labJacketJoinSet(points, edges);
  const out: Joins = {};
  for (const [name, join] of Object.entries(set) as [LabJacketJoinName, LabJacketJoin][]) {
    if (name === 'sideSeam') continue;
    out[name] = toWorld(join);
  }
  return out;
}

function toWorld(join: LabJacketJoin): JoinDef {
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
