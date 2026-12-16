/**
 * How the sleeve is put together: the **forearm seam** and the **hindarm seam**, and the
 * armhole that crosses both of them.
 *
 * ---------------------------------------------------------------------------
 * WHY THESE TWO JOINS ARE WORTH REGISTERING
 * ---------------------------------------------------------------------------
 * The sleevehead is not one edge. It is the top-half's head from 2 round to 7, the
 * under-half's from the notch at 16 round to the notch at 19, and **two seams** — so it is
 * only one curve if both seams are crossed smoothly, which is the waistcoat's lesson and the
 * jacket's before it. The tailor asked for exactly that check: *"it should be a continous
 * shape when sewn up"*, and then *"can you add the joins to the viewer so i can verify
 * shape?"*
 *
 * Registered, the viewer lays the under-half against the top-half along either seam and the
 * armhole can be looked at as it will be sewn — an oval, going into the coat's scye.
 *
 * ---------------------------------------------------------------------------
 * WHICH POINT LANDS ON WHICH, WHICH IS THE TAILOR'S OWN STATEMENT
 * ---------------------------------------------------------------------------
 * The top-half's head runs to 2 and to 7 — the drafted corners. The under-half's runs
 * between the **notches**, S16 and S19, a quarter inch inside 16 and 19. So the two halves
 * write their head to different lines, and what settles the join is which end meets which:
 *
 * > point 7 and point 19 are on top of each other. they are sewn at the usual 1/4"
 * > distance. this means that when you are visualising this being pressed open, the curve
 * > continues on the underarm from S19, not 19. Meaning when you flip the underarm shape
 * > over, 7 and S19 are going to be overlapping. […] similarly, when you are checking the
 * > curve at the forearm seam, point 2 and S16 (with the shape mirrored) would be
 * > overlapping.
 *
 * So the two heads are one curve at **7 → S19** and at **2 → S16**, and that pair of
 * landings is what the join asserts — `JoinSide.inset` on both sides of both joins, which
 * `sewnFlat` lays one exactly onto the other.
 *
 * It also fixes the lap at **one** allowance rather than two. Two is what a pair of cut
 * edges lap by, and the under-half's head is not a cut edge: drawn notch to notch, it is
 * already the **stitching** line, where the top-half's is drawn out to the corners. The
 * quarter inch between them is therefore the top-half's own allowance and nothing of the
 * under-half's — `ontoAllowance` is the whole of `by`.
 *
 * ---------------------------------------------------------------------------
 * THE TWO SEAMS ARE NOT THE SAME LENGTH, AND ONE OF THEM SHOULD NOT BE
 * ---------------------------------------------------------------------------
 * The forearm pair differs by 0.20in, the under-half the longer, and the book asks for it
 * outright: *"the under-half is represented as being eased in slightly between the marks."*
 * The hindarm pair agrees to 0.10in on a 23.9in seam, which nothing in the draft aims at — see
 * `test/draft/sleeve.test.ts`. Both are laid flat by landing one landmark on the other, so a
 * difference in length shows up along the seam rather than at the corner.
 *
 * ---------------------------------------------------------------------------
 * AND WHAT THE HINDARM LAY SHOWS
 * ---------------------------------------------------------------------------
 * *"19–15 and 7–15 are the exact same almost-straight line […] both the forearm seam and the
 * hindarm seam is copied exactly from topside to underside."* Below the elbow they are the same
 * line here — the under-half's 15–12 is the top-half's own segment, copied — and above it they
 * are not, because MTOC does not put 19 where a copy would: it is 1.71in from 7, on the line
 * 3–2 at the under scye run applied straight (`sleeveHead.ts#hindarmEnd`). The plate draws them
 * 1.16in apart, so the book agrees with itself and not with the copy.
 *
 * The two edges still measure within 0.10in of each other on a 23.9in seam, which nothing in
 * the draft aims at. The lay is where that shows: the seams part slowly rather than at the
 * corner, and the armhole crosses **with no break at all** — the under-half's head takes its
 * end directions through the same frames this join aligns on, so the two heads read as one
 * curve rather than nearly one. `sleeveHead.ts#leavesAlong` is that, and it was worth 4.5°.
 */

import { reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { joinSides, type JoinDef, type JoinSide, type Joins } from '../joins';
import { JACKET_SEAM_ALLOWANCE, JACKET_EXAMPLE_MEASURES, type JacketMeasures } from '../jacketMeasures';
import { flipJoinSide, flipPoint } from '../pieces';
import { draftSleevePieces } from './sleevePieces';

const A = JACKET_SEAM_ALLOWANCE;

/**
 * One allowance, all of it the top-half's: the under-half's head is drafted notch to notch,
 * which is already its stitching line. The header has the tailor's statement it comes from.
 */
const SEAMED = { by: A, ontoAllowance: A };

export function sleeveJoins(m: JacketMeasures = JACKET_EXAMPLE_MEASURES): Joins {
  const { points: p, edges } = draftSleevePieces(m);
  const edge = (name: string): Path => {
    const found = edges[name];
    if (found === undefined) throw new Error(`sleeveJoins: no edge called ${name}`);
    return found;
  };

  // A landmark inside each half, off both seams — `joins.ts#JoinSide.body`, and never a sign
  // (`docs/mistakes.md` §11). Halfway across each piece at the elbow is as far from the
  // seams as a point in it gets.
  const inTheTop: Point = { x: (p['14'].x + p['15'].x) / 2, y: (p['14'].y + p['15'].y) / 2 };
  const inTheUnder: Point = { x: (p['17'].x + p['15'].x) / 2, y: (p['17'].y + p['15'].y) / 2 };

  const withBody = (side: JoinSide, body: Point, inset: Point): JoinSide => ({ ...side, body, inset });

  // Walked FROM the corner each join is taken at: 2 and 16 at the forearm, 7 and 19 at the
  // hindarm.
  const forearm = joinSides({ onto: reverseRun(edge('top forearm')), moving: reverseRun(edge('under forearm')) });
  const hindarm = joinSides({ onto: edge('top hindarm'), moving: edge('under hindarm') });

  // Where the two heads become one curve, per the tailor: the top-half's end onto the
  // under-half's NOTCH, not onto its corner. See the header.
  const meeting = {
    forearm: { onto: p['2'], moving: p['S16'] },
    hindarm: { onto: p['7'], moving: p['S19'] },
  };

  const def = (
    sides: { onto: JoinSide; moving: JoinSide },
    lands: { onto: Point; moving: Point },
  ): JoinDef => ({
    onto: { pieceLabel: 'topsleeve', side: flipJoinSide(withBody(sides.onto, inTheTop, lands.onto)) },
    moving: { pieceLabel: 'undersleeve', side: flipJoinSide(withBody(sides.moving, inTheUnder, lands.moving)) },
    crossingEdge: 'the sleevehead crosses here',
    overlap: { ...SEAMED, toward: flipPoint(inTheTop) },
  });

  return { forearmSeam: def(forearm, meeting.forearm), hindarmSeam: def(hindarm, meeting.hindarm) };
}
