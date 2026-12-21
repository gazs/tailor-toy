import { describe, expect, it } from 'vitest';
import { EXAMPLE_MEASURES } from '../../src/draft/measures';
import {
  draftNormalTrouserPieces,
  backCrossingEdges as normalBackEdges,
  flyCrossingEdges as normalFlyEdges,
  flySeamJoinSides as normalFlySeam,
  seatSeamJoinSides as normalSeatSeam,
  sideSeamJoinSides as normalSideSeam,
  waistCrossingEdges as normalWaistEdges,
} from '../../src/draft/cpg/normalTrouserPieces';
import { CPG19_NORMAL_EXAMPLE_MEASURES } from '../../src/draft/cpg19/normalTrousers';
import {
  draftCpg19NormalTrouserPieces,
  backCrossingEdges as cpg19NormalBackEdges,
  flyCrossingEdges as cpg19NormalFlyEdges,
  flySeamJoinSides as cpg19NormalFlySeam,
  seatSeamJoinSides as cpg19NormalSeatSeam,
  sideSeamJoinSides as cpg19NormalSideSeam,
  waistCrossingEdges as cpg19NormalWaistEdges,
} from '../../src/draft/cpg19/normalTrouserPieces';
import { CPG19_CORPULENT_EXAMPLE_MEASURES } from '../../src/draft/cpg19/corpulentTrousers';
import {
  draftCpg19CorpulentPieces,
  backCrossingEdges as cpg19CorpulentBackEdges,
  flyCrossingEdges as cpg19CorpulentFlyEdges,
  flySeamJoinSides as cpg19CorpulentFlySeam,
  seatSeamJoinSides as cpg19CorpulentSeatSeam,
  sideSeamJoinSides as cpg19CorpulentSideSeam,
  waistCrossingEdges as cpg19CorpulentWaistEdges,
} from '../../src/draft/cpg19/corpulentTrouserPieces';
import { WEST_END_EXAMPLE_MEASURES } from '../../src/draft/mtoc/westEndTrousers';
import {
  draftWestEndTrouserPieces,
  backCrossingEdges as westEndBackEdges,
  flyCrossingEdges as westEndFlyEdges,
  flySeamJoinSides as westEndFlySeam,
  seatSeamJoinSides as westEndSeatSeam,
  sideSeamJoinSides as westEndSideSeam,
  waistCrossingEdges as westEndWaistEdges,
} from '../../src/draft/mtoc/westEndTrouserPieces';
import { CPG19_PLEATED_EXAMPLE_MEASURES } from '../../src/draft/cpg19/pleatedTrousers';
import {
  draftCpg19PleatedPieces,
  backCrossingEdges as cpg19PleatedBackEdges,
  flyCrossingEdges as cpg19PleatedFlyEdges,
  flySeamJoinSides as cpg19PleatedFlySeam,
  seatSeamJoinSides as cpg19PleatedSeatSeam,
  sideSeamJoinSides as cpg19PleatedSideSeam,
  waistCrossingEdges as cpg19PleatedWaistEdges,
} from '../../src/draft/cpg19/pleatedTrouserPieces';
import { PLEATED_EXAMPLE_MEASURES } from '../../src/draft/cpg/pleatedTrousers';
import {
  draftPleatedTrouserPieces,
  backCrossingEdges as pleatedBackEdges,
  flyCrossingEdges as pleatedFlyEdges,
  flySeamJoinSides as pleatedFlySeam,
  seatSeamJoinSides as pleatedSeatSeam,
  sideSeamJoinSides as pleatedSideSeam,
  waistCrossingEdges as pleatedWaistEdges,
} from '../../src/draft/cpg/pleatedTrouserPieces';
import { CORPULENT_EXAMPLE_MEASURES } from '../../src/draft/cpg/corpulentTrousers';
import {
  draftCorpulentTrouserPieces,
  backCrossingEdges as corpulentBackEdges,
  flyCrossingEdges as corpulentFlyEdges,
  flySeamJoinSides as corpulentFlySeam,
  seatSeamJoinSides as corpulentSeatSeam,
  sideSeamJoinSides as corpulentSideSeam,
  waistCrossingEdges as corpulentWaistEdges,
} from '../../src/draft/cpg/corpulentTrouserPieces';
import { CPG18_NORMAL_TROUSER_POINTS } from '../../src/draft/cpg18/normalTrousers';
import { CPG18_CORPULENT_TROUSER_POINTS } from '../../src/draft/cpg18/corpulentTrousers';
import { CPG18_PLEATED_TROUSER_POINTS } from '../../src/draft/cpg18/pleatedTrousers';
import { PLAIN_TOP_EXAMPLE_MEASURES } from '../../src/draft/mtoc/plainTopTrousers';
import {
  draftPlainTopTrouserPieces,
  backCrossingEdges as plainTopBackEdges,
  flyCrossingEdges as plainTopFlyEdges,
  flySeamJoinSides as plainTopFlySeam,
  seatSeamJoinSides as plainTopSeatSeam,
  sideSeamJoinSides as plainTopSideSeam,
  waistCrossingEdges as plainTopWaistEdges,
} from '../../src/draft/mtoc/plainTopTrouserPieces';
import { PLEATED_TOP_EXAMPLE_MEASURES } from '../../src/draft/mtoc/pleatedTopTrousers';
import {
  draftPleatedTopTrouserPieces,
  backCrossingEdges as pleatedTopBackEdges,
  flyCrossingEdges as pleatedTopFlyEdges,
  flySeamJoinSides as pleatedTopFlySeam,
  seatSeamJoinSides as pleatedTopSeatSeam,
  sideSeamJoinSides as pleatedTopSideSeam,
  waistCrossingEdges as pleatedTopWaistEdges,
} from '../../src/draft/mtoc/pleatedTopTrouserPieces';
import { FC_PLAIN_TOP_EXAMPLE_MEASURES } from '../../src/draft/firstCourse/plainTopTrousers';
import {
  draftFcPlainTopPieces,
  backCrossingEdges as fcPlainTopBackEdges,
  flyCrossingEdges as fcPlainTopFlyEdges,
  flySeamJoinSides as fcPlainTopFlySeam,
  seatSeamJoinSides as fcPlainTopSeatSeam,
  sideSeamJoinSides as fcPlainTopSideSeam,
  waistCrossingEdges as fcPlainTopWaistEdges,
} from '../../src/draft/firstCourse/plainTopTrouserPieces';
import { FC_PLEATED_EXAMPLE_MEASURES } from '../../src/draft/firstCourse/pleatedTrousers';
import {
  draftFcPleatedPieces,
  backCrossingEdges as fcPleatedBackEdges,
  flyCrossingEdges as fcPleatedFlyEdges,
  flySeamJoinSides as fcPleatedFlySeam,
  seatSeamJoinSides as fcPleatedSeatSeam,
  sideSeamJoinSides as fcPleatedSideSeam,
  waistCrossingEdges as fcPleatedWaistEdges,
} from '../../src/draft/firstCourse/pleatedTrouserPieces';
import { FC_PLUS_FOURS_EXAMPLE_MEASURES } from '../../src/draft/firstCourse/plusFoursTrousers';
import {
  draftFcPlusFoursPieces,
  backCrossingEdges as fcPlusFoursBackEdges,
  flyCrossingEdges as fcPlusFoursFlyEdges,
  flySeamJoinSides as fcPlusFoursFlySeam,
  seatSeamJoinSides as fcPlusFoursSeatSeam,
  sideSeamJoinSides as fcPlusFoursSideSeam,
  waistCrossingEdges as fcPlusFoursWaistEdges,
} from '../../src/draft/firstCourse/plusFoursTrouserPieces';
import { PLUS_FOURS_EXAMPLE_MEASURES } from '../../src/draft/mtoc/plusFoursTrousers';
import {
  draftPlusFoursPieces,
  backCrossingEdges as plusFoursBackEdges,
  flyCrossingEdges as plusFoursFlyEdges,
  flySeamJoinSides as plusFoursFlySeam,
  seatSeamJoinSides as plusFoursSeatSeam,
  sideSeamJoinSides as plusFoursSideSeam,
  waistCrossingEdges as plusFoursWaistEdges,
} from '../../src/draft/mtoc/plusFoursTrouserPieces';
import { ONE_PLEAT_EXAMPLE_MEASURES } from '../../src/draft/muller/onePleatTrousers';
import {
  draftOnePleatTrouserPieces,
  backCrossingEdges as onePleatBackEdges,
  flyCrossingEdges as onePleatFlyEdges,
  flySeamJoinSides as onePleatFlySeam,
  seatSeamJoinSides as onePleatSeatSeam,
  sideSeamJoinSides as onePleatSideSeam,
  waistCrossingEdges as onePleatWaistEdges,
} from '../../src/draft/muller/onePleatTrouserPieces';
import { TWO_PLEAT_EXAMPLE_MEASURES } from '../../src/draft/muller/twoPleatTrousers';
import {
  draftTwoPleatTrouserPieces,
  backCrossingEdges as twoPleatBackEdges,
  flyCrossingEdges as twoPleatFlyEdges,
  flySeamJoinSides as twoPleatFlySeam,
  seatSeamJoinSides as twoPleatSeatSeam,
  sideSeamJoinSides as twoPleatSideSeam,
  waistCrossingEdges as twoPleatWaistEdges,
} from '../../src/draft/muller/twoPleatTrouserPieces';
import { DART_EXAMPLE_MEASURES } from '../../src/draft/muller/dartTrousers';
import {
  draftDartTrouserPieces,
  backCrossingEdges as dartBackEdges,
  flyCrossingEdges as dartFlyEdges,
  flySeamJoinSides as dartFlySeam,
  seatSeamJoinSides as dartSeatSeam,
  sideSeamJoinSides as dartSideSeam,
  waistCrossingEdges as dartWaistEdges,
} from '../../src/draft/muller/dartTrouserPieces';
import { NO_DART_EXAMPLE_MEASURES } from '../../src/draft/muller/noDartTrousers';
import {
  draftNoDartTrouserPieces,
  backCrossingEdges as noDartBackEdges,
  flyCrossingEdges as noDartFlyEdges,
  flySeamJoinSides as noDartFlySeam,
  seatSeamJoinSides as noDartSeatSeam,
  sideSeamJoinSides as noDartSideSeam,
  waistCrossingEdges as noDartWaistEdges,
} from '../../src/draft/muller/noDartTrouserPieces';
import { VINCENT_EXAMPLE_MEASURES } from '../../src/draft/vincent/flyFrontTrousers';
import {
  draftVincentPieces,
  backCrossingEdges as vincentBackEdges,
  flyCrossingEdges as vincentFlyEdges,
  flySeamJoinSides as vincentFlySeam,
  seatSeamJoinSides as vincentSeatSeam,
  sideSeamJoinSides as vincentSideSeam,
  waistCrossingEdges as vincentWaistEdges,
} from '../../src/draft/vincent/flyFrontTrouserPieces';
import { breakAcross, breakDeg, sewnFlat, squareAcross } from '../../src/draft/joins';
import { startTangent } from '../../src/geom/path';
import { crossingDirections, sewingCorner } from '../../src/draft/waistline';
import { seamOverlap } from '../../src/draft/allowances';
import { SEAM_ALLOWANCE } from '../../src/draft/measures';
import { apply, applyToVector, determinant } from '../../src/geom/mat';
import { dist, sub } from '../../src/geom/vec';
import type { JoinSide } from '../../src/draft/joins';
import { DRAFT_MODULES } from '../../src/draft/modules';
import type { Path, Point } from '../../src/geom/types';

/**
 * The waistline crosses the side-seam join, so on the finished garment it is one
 * line even though it is drafted as two — see `draft/joins.ts` for why that
 * follows from the assembly order, and `draft/waistline.ts` for the tailor's
 * instruction that it must therefore be smooth.
 *
 * Generic over the draft, like `inseams.test.ts`: every trouser draft is expected
 * to pass all of this, and a third one should have to say nothing new.
 */
const DRAFTS = [
  (() => {
    const { points, seams } = draftNormalTrouserPieces(EXAMPLE_MEASURES);
    const join = normalSideSeam(points, seams);
    return {
      name: 'Normal Trousers',
      key: 'cpg-normal-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: normalWaistEdges(points, seams),
      /** The topside's own waist corner, and the landmark its top edge runs back toward. */
      topsideCorner: '8',
      topsideInto: '1',
      undersideCorner: '25',
      straightBackCornerDeg: 0.69,
      topEdgeStraight: true,
      fly: normalFlySeam(points, seams),
      flyEdges: normalFlyEdges(points, seams),
      back: normalSeatSeam(points, seams),
      backEdges: normalBackEdges(points, seams),
      // A fishtail: the seat seam is sewn only up to 22 and the tails fork above it.
      backForkDeg: 67.7,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftCpg19NormalTrouserPieces(CPG19_NORMAL_EXAMPLE_MEASURES);
    const join = cpg19NormalSideSeam(points, seams);
    return {
      // The 19th edition's Diagram 1. Same four joins as the 17th's, and the figures
      // that moved are all widths — so the two corners below should come out where
      // its do.
      name: 'Normal Trousers (19th ed.)',
      key: 'cpg19-normal-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: cpg19NormalWaistEdges(points, seams),
      topsideCorner: '8',
      topsideInto: '1',
      undersideCorner: '25',
      straightBackCornerDeg: 0.69,
      topEdgeStraight: true,
      fly: cpg19NormalFlySeam(points, seams),
      flyEdges: cpg19NormalFlyEdges(points, seams),
      back: cpg19NormalSeatSeam(points, seams),
      backEdges: cpg19NormalBackEdges(points, seams),
      backForkDeg: 67.7,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftCpg19CorpulentPieces(CPG19_CORPULENT_EXAMPLE_MEASURES);
    const join = cpg19CorpulentSideSeam(points, seams);
    return {
      // The 19th edition's Diagram 2. Both corners below are records of what comes
      // out rather than readings, as the 17th's are — and they are NOT the 17th's
      // numbers, because this edition lowers 20 by half an inch and brings 22 down
      // half an inch, which flattens the seat angle line the whole back is set out
      // from.
      name: 'Corpulent Trousers (19th ed.)',
      key: 'cpg19-corpulent-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: cpg19CorpulentWaistEdges(points, seams),
      topsideCorner: '11',
      topsideInto: '8',
      undersideCorner: '25',
      straightBackCornerDeg: 9.29,
      topEdgeStraight: false,
      fly: cpg19CorpulentFlySeam(points, seams),
      flyEdges: cpg19CorpulentFlyEdges(points, seams),
      back: cpg19CorpulentSeatSeam(points, seams),
      backEdges: cpg19CorpulentBackEdges(points, seams),
      // 45.2° where the 17th's fishtail forks at 39.3° — the flatter seat angle line
      // meets the waist run at a wider angle, and 22 coming down half an inch shortens
      // the tail it forks off.
      backForkDeg: 45.16,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftPleatedTrouserPieces(PLEATED_EXAMPLE_MEASURES);
    const join = pleatedSideSeam(points, seams);
    return {
      name: 'Pleated Trousers',
      key: 'cpg-pleated-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: pleatedWaistEdges(points, seams),
      topsideCorner: '5',
      topsideInto: '18',
      undersideCorner: '23',
      // The low back rise's own corner is 23.57°; the arriving edge measured here
      // carries the topside's 5° of give (`PLEATED_TOPSIDE_WAIST_GIVE_DEG`), so the
      // straight chord stands the remaining 18.57° out.
      straightBackCornerDeg: 18.57,
      // Curved at BOTH ends, by the other two joins rather than this one: it leaves 1
      // square to the front edge (which clears 2 on the fly side) and arrives at 5
      // swung 5° toward the underside's rise. The pleat folds 15 to 18 sit on the
      // straight middle, past one fairing and before the other.
      topEdgeStraight: false,
      fly: pleatedFlySeam(points, seams),
      flyEdges: pleatedFlyEdges(points, seams),
      back: pleatedSeatSeam(points, seams),
      backEdges: pleatedBackEdges(points, seams),
      // Sewn right up to 21, so the waistline really crosses — and comes out square.
      backForkDeg: null,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftCpg19PleatedPieces(CPG19_PLEATED_EXAMPLE_MEASURES);
    const join = cpg19PleatedSideSeam(points, seams);
    return {
      // The 19th edition's Diagram 3. Its front edge is PLUMB, because A states where
      // the fork curve hands over and both A and 1 are on the fly line — where the
      // 17th's draft reads the handover off its engraving and leaves the edge leaning
      // 1.5°. So the top edge leaves 1 square for nothing, and the corner below is
      // smaller than the 17th's for the same reason.
      name: 'Pleated Trousers (19th ed.)',
      key: 'cpg19-pleated-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: cpg19PleatedWaistEdges(points, seams),
      topsideCorner: '5',
      topsideInto: '18',
      undersideCorner: '23',
      // 4.4°, where the 17th's is 23.6° — and small enough that the underside takes
      // all of it, so this draft spends NO give on the topside where the 17th spends
      // 5°. The lower back rise again.
      straightBackCornerDeg: 4.36,
      topEdgeStraight: false,
      fly: cpg19PleatedFlySeam(points, seams),
      flyEdges: cpg19PleatedFlyEdges(points, seams),
      back: cpg19PleatedSeatSeam(points, seams),
      backEdges: cpg19PleatedBackEdges(points, seams),
      // Not a fork — this draft is sewn right up to 21. 10.0° of corner in the
      // waistline at the centre back, where the 17th's comes out square to 1.3°: the
      // lower back rise is the whole of the difference. See the assertion's comment.
      backForkDeg: 10.01,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftCorpulentTrouserPieces(CORPULENT_EXAMPLE_MEASURES);
    const join = corpulentSideSeam(points, seams);
    return {
      name: 'Corpulent Trousers',
      key: 'cpg-corpulent-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: corpulentWaistEdges(points, seams),
      // 11 is the corner and 8 the point its top edge runs back toward — this
      // draft's top edge is not level, so `topsideInto` is not simply the piece's
      // other top corner the way Diagram 1's 1 is.
      topsideCorner: '11',
      topsideInto: '8',
      undersideCorner: '25',
      straightBackCornerDeg: 11.46,
      // The one draft whose top edge is a curve — it is squared to the fly seam at
      // 9, which the raised front makes a real constraint rather than a right angle.
      topEdgeStraight: false,
      fly: corpulentFlySeam(points, seams),
      flyEdges: corpulentFlyEdges(points, seams),
      back: corpulentSeatSeam(points, seams),
      backEdges: corpulentBackEdges(points, seams),
      // What this measures is the bearing at 22, which Diagram 2's back seam leaves free:
      // the ruler asks for the book's own "Hollow ⅜in. at 23" as a depth off the chord and
      // spends the bearing on it. Pinning the bearing instead gives a ruled bow of 1/8in
      // hollow passing a quarter inch from 23, where the book asks for ⅜in — the two cannot
      // both be had. So this is a record of what comes out, not a reading.
      backForkDeg: 39.3,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  // The 18th edition's three: the 17th's pieces over the 18th's points.
  (() => {
    const { points, seams } = draftNormalTrouserPieces(EXAMPLE_MEASURES, {}, CPG18_NORMAL_TROUSER_POINTS);
    const join = normalSideSeam(points, seams);
    return {
      // The 17th's geometry exactly, so the 17th's two corners.
      name: 'Normal Trousers (18th ed.)',
      key: 'cpg18-normal-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: normalWaistEdges(points, seams),
      topsideCorner: '8',
      topsideInto: '1',
      undersideCorner: '25',
      straightBackCornerDeg: 0.69,
      topEdgeStraight: true,
      fly: normalFlySeam(points, seams),
      flyEdges: normalFlyEdges(points, seams),
      back: normalSeatSeam(points, seams),
      backEdges: normalBackEdges(points, seams),
      backForkDeg: 67.7,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftCorpulentTrouserPieces(CORPULENT_EXAMPLE_MEASURES, {}, CPG18_CORPULENT_TROUSER_POINTS);
    const join = corpulentSideSeam(points, seams);
    return {
      name: 'Corpulent Trousers (18th ed.)',
      key: 'cpg18-corpulent-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: corpulentWaistEdges(points, seams),
      topsideCorner: '11',
      topsideInto: '8',
      undersideCorner: '25',
      // The 19th's 9.29 to within a twentieth: 22 coming down half an inch is the whole
      // of that edition's change at this corner.
      straightBackCornerDeg: 9.25,
      topEdgeStraight: false,
      fly: corpulentFlySeam(points, seams),
      flyEdges: corpulentFlyEdges(points, seams),
      back: corpulentSeatSeam(points, seams),
      backEdges: corpulentBackEdges(points, seams),
      // Wider than the 17th's 39.3°: the lower 22 shortens the tail it forks off.
      backForkDeg: 41.67,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftPleatedTrouserPieces(PLEATED_EXAMPLE_MEASURES, {}, CPG18_PLEATED_TROUSER_POINTS);
    const join = pleatedSideSeam(points, seams);
    return {
      name: 'Pleated Trousers (18th ed.)',
      key: 'cpg18-pleated-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: pleatedWaistEdges(points, seams),
      topsideCorner: '5',
      topsideInto: '18',
      undersideCorner: '23',
      // Half the 17th's 18.57°: 23 half an inch further out and 22 half an inch in lean
      // the underside's side seam out at the top, and sewn to the topside that turns
      // its waist edge nearer to line.
      straightBackCornerDeg: 9.85,
      topEdgeStraight: false,
      fly: pleatedFlySeam(points, seams),
      flyEdges: pleatedFlyEdges(points, seams),
      back: pleatedSeatSeam(points, seams),
      backEdges: pleatedBackEdges(points, seams),
      // Sewn up to 21 as the 17th's is, but the waistline crosses 2.4° off square where
      // the 17th's comes out at 1.3°: the extra half inch at 23 tilts the 21–23 run.
      backForkDeg: 2.41,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftPlainTopTrouserPieces(PLAIN_TOP_EXAMPLE_MEASURES);
    const join = plainTopSideSeam(points, seams);
    return {
      name: 'Plain-Top Trousers',
      key: 'mtoc-plain-top-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: plainTopWaistEdges(points, seams),
      topsideCorner: '11',
      topsideInto: '6',
      undersideCorner: '28',
      // 3.4° — the second-best of the four, and by a long way the most interesting.
      // See the note on this figure in the test below.
      straightBackCornerDeg: 3.37,
      // 6 to 11 is level, both ends standing on the line squared from 2.
      topEdgeStraight: true,
      fly: plainTopFlySeam(points, seams),
      flyEdges: plainTopFlyEdges(points, seams),
      back: plainTopSeatSeam(points, seams),
      backEdges: plainTopBackEdges(points, seams),
      // A fishtail, as Diagrams 1 and 2 are: the seat seam is sewn only up to C and
      // the two tails fork above it. 63° sits between their 68° and 56°.
      backForkDeg: 62.9,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftPleatedTopTrouserPieces(PLEATED_TOP_EXAMPLE_MEASURES);
    const join = pleatedTopSideSeam(points, seams);
    return {
      name: 'Pleated-Top Trousers',
      key: 'mtoc-pleated-top-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: pleatedTopWaistEdges(points, seams),
      topsideCorner: '17',
      topsideInto: '6',
      undersideCorner: '22',
      // The largest but one of the five, and the same cause as CPG Diagram 3's
      // 23.6°: a banded draft with a real back rise (2¾in at 19) over a straight
      // drawn top, meeting side seams that flare with the pleat allowance. The
      // blend spends all of it in the H-to-22 hollow, as that draft's does.
      // 16.71 while the topside side seam was the constructed straight-to-seat
      // run, 21.44 while a shaper chosen against the raw ink drew a hip bulge the
      // registered plate does not have (mistakes.md §58); with the hip on the
      // shaper the plate does draw (`PLEATED_TOP_SIDE_FIGURES`) the pair aligns
      // over `JOIN_ALIGNMENT_CHORD` much as the construction did. The corner is
      // defined relative to how the pieces are held together.
      straightBackCornerDeg: 16.34,
      // 6 to 17 is level, every vertex standing on the line squared from 2 — and
      // the pleat folds C, D and the rear pair sit on it, so it has to stay as
      // drawn, exactly as CPG Diagram 3's does.
      topEdgeStraight: true,
      fly: pleatedTopFlySeam(points, seams),
      flyEdges: pleatedTopFlyEdges(points, seams),
      back: pleatedTopSeatSeam(points, seams),
      backEdges: pleatedTopBackEdges(points, seams),
      // Sewn right up to 20 — no fishtail on a banded draft — so the braces top
      // genuinely crosses, as on CPG's own pleated draft.
      backForkDeg: null,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftWestEndTrouserPieces(WEST_END_EXAMPLE_MEASURES);
    const join = westEndSideSeam(points, seams);
    return {
      name: 'West End Trousers',
      key: 'mtoc-west-end-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: westEndWaistEdges(points, seams),
      topsideCorner: '8',
      topsideInto: '7',
      undersideCorner: '15',
      // Half its sibling pleated-top's 16.7°, and the decomposition says why: the
      // same banded-draft back rise over a straight-drawn top, but this draft's
      // underside waist is the square's own arm off a 15°-slanted seat seam where
      // the Chapter drafts run theirs off steeper seat angle lines, so the plain
      // chord arrives closer to true. The blend spends all of it in the
      // vee-to-15 hollow.
      straightBackCornerDeg: 7.83,
      // 7 to 8 is squared from the 5-7 line, and the pleat folds P1-P2, R1-R2
      // sit on it — straight end to end.
      topEdgeStraight: true,
      fly: westEndFlySeam(points, seams),
      flyEdges: westEndFlyEdges(points, seams),
      back: westEndSeatSeam(points, seams),
      backEdges: westEndBackEdges(points, seams),
      // A banded draft, no fishtail: sewn right up to 14, and the waist edge
      // crosses square by the square's own construction — "place one arm of
      // square on the seat-seam, and let its angle fall on 14, the other arm
      // locating 15".
      backForkDeg: null,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftPlusFoursPieces(PLUS_FOURS_EXAMPLE_MEASURES);
    const join = plusFoursSideSeam(points, seams);
    return {
      name: 'Plus Fours',
      key: 'mtoc-plus-fours-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: plusFoursWaistEdges(points, seams),
      topsideCorner: '5',
      topsideInto: '4',
      undersideCorner: '24',
      // The largest of the six, and it belongs with CPG Diagram 3's 23.6° and the
      // pleated-top's 16.7° rather than with Diagram 1's 0.7°: all three are banded
      // drafts whose underside carries a real back rise over a straight drawn top,
      // and the bigger the rise the further out that straight line arrives. This
      // one's is the biggest — 23 stands ⅙ scale (3⅙in) up the seat line above the
      // waist, and the edge falls the whole of it over the 10in out to 24, so the
      // plain chord slopes 18.3° where the topside's top edge is dead level. The
      // remaining 6° is the side seams' own 2.8° disagreement, doubled across the
      // join. The blend spends all of it in the last stretch, G to 24, which is the
      // only part of that edge the book does not measure.
      straightBackCornerDeg: 24.56,
      // 4 to 5 is dead level, and it has to stay that way: F1, F2, S1 and S2 are
      // the two pleats' mouths marked along it, and bending it would tilt them.
      topEdgeStraight: true,
      fly: plusFoursFlySeam(points, seams),
      flyEdges: plusFoursFlyEdges(points, seams),
      back: plusFoursSeatSeam(points, seams),
      backEdges: plusFoursBackEdges(points, seams),
      // Sewn right up to 23s — no fishtail on a banded draft — so the top edge
      // genuinely crosses, and it is square because `plusFoursSeatSeam.ts` pins it
      // there. Left free the seam leaves 23s 11.6° off square.
      backForkDeg: null,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftOnePleatTrouserPieces(ONE_PLEAT_EXAMPLE_MEASURES);
    const join = onePleatSideSeam(points, seams);
    return {
      // Müller's one-pleat, and another system corroborating the
      // reading again — see the straight-line note below. Everything here is in
      // centimeters and net, hence `stitchInset: 0`: the stitching runs on the
      // drafted line itself.
      name: 'One-Pleat Trousers (Müller)',
      key: 'muller-one-pleat-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: onePleatWaistEdges(points, seams),
      topsideCorner: 'waistSideRaised',
      topsideInto: 'cfWaist',
      undersideCorner: 'bWaistMark',
      // 14.7° — the same cause as CPG Diagram 3's 23.6° and MTOC's pleated-top
      // 16.7°: a real back rise (the centre back stands 5.5 above the front's
      // waist) over a straight-drawn back waist. The blend spends it in the
      // mouth-to-corner sweep, the one stretch the book leaves unquantified.
      straightBackCornerDeg: 12.3,
      // The one draft whose top edge is a curve *by instruction*: "draw the
      // waistline curve perpendicular to the centre front", on a C.F. that
      // leans — Müller ordering outright what Diagram 2 had to be shaped for.
      topEdgeStraight: false,
      fly: onePleatFlySeam(points, seams),
      flyEdges: onePleatFlyEdges(points, seams),
      back: onePleatSeatSeam(points, seams),
      backEdges: onePleatBackEdges(points, seams),
      // Sewn right up to the top of the centre back — no fishtail — and the
      // waist edge is pinned square to the CB, so the crossing is exact.
      backForkDeg: null,
      stitchInset: 0,
    };
  })(),
  (() => {
    const { points, seams } = draftTwoPleatTrouserPieces(TWO_PLEAT_EXAMPLE_MEASURES);
    const join = twoPleatSideSeam(points, seams);
    return {
      // The one-pleat's variation, and it says nothing new here: the same
      // corners, the same instructed square crossings, still net.
      name: 'Two-Pleat Trousers (Müller)',
      key: 'muller-two-pleat-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: twoPleatWaistEdges(points, seams),
      topsideCorner: 'waistSideRaised',
      topsideInto: 'cfWaist',
      undersideCorner: 'bWaistMark',
      // Same cause as the one-pleat's 12.3°, a shade gentler: a real back rise
      // over a straight-drawn back waist, spent in the mouth-to-corner sweep.
      straightBackCornerDeg: 10.77,
      // "Draw the waistline curve perpendicular to the centre front", on a
      // leaning C.F. — a curve by instruction, as on the one-pleat.
      topEdgeStraight: false,
      fly: twoPleatFlySeam(points, seams),
      flyEdges: twoPleatFlyEdges(points, seams),
      back: twoPleatSeatSeam(points, seams),
      backEdges: twoPleatBackEdges(points, seams),
      // Sewn right up to the top of the centre back — no fishtail — and the
      // waist edge is pinned square to the CB, so the crossing is exact.
      backForkDeg: null,
      stitchInset: 0,
    };
  })(),
  (() => {
    const { points, seams } = draftDartTrouserPieces(DART_EXAMPLE_MEASURES);
    const join = dartSideSeam(points, seams);
    return {
      // The block's slim variation, and the first Müller topside whose top
      // edge carries a cut-in dart — the crossings say nothing new: the same
      // corners, the same instructed square pinnings, still net.
      name: 'Dart Trousers (Müller)',
      key: 'muller-dart-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: dartWaistEdges(points, seams),
      topsideCorner: 'waistSideRaised',
      topsideInto: 'cfWaist',
      undersideCorner: 'bWaistMark',
      // Same cause as the one-pleat's 12.3° and the two-pleat's 10.77°: a real
      // back rise over a straight-drawn back waist, spent in the
      // mouth-to-corner sweep.
      straightBackCornerDeg: 10.4,
      // "Draw the waistline curve perpendicular to the centre front", on a
      // C.F. leaning twice the siblings' — a curve by instruction, as there.
      topEdgeStraight: false,
      fly: dartFlySeam(points, seams),
      flyEdges: dartFlyEdges(points, seams),
      back: dartSeatSeam(points, seams),
      backEdges: dartBackEdges(points, seams),
      // Sewn right up to the top of the centre back — no fishtail — and the
      // waist edge is pinned square to the CB, so the crossing is exact.
      backForkDeg: null,
      stitchInset: 0,
    };
  })(),
  (() => {
    const { points, seams } = draftNoDartTrouserPieces(NO_DART_EXAMPLE_MEASURES);
    const join = noDartSideSeam(points, seams);
    return {
      // The end of the block's slimming progression — the first Müller
      // topside whose top edge is unbroken again, nothing cut into it. The
      // crossings say nothing new: the same corners, the same instructed
      // square pinnings, still net.
      name: 'No-Dart Trousers (Müller)',
      key: 'muller-no-dart-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: noDartWaistEdges(points, seams),
      topsideCorner: 'waistSideRaised',
      topsideInto: 'cfWaist',
      undersideCorner: 'bWaistMark',
      // Same cause as its siblings' 12.3°/10.77°/10.4°: a real back rise over
      // a straight-drawn back waist, spent in the mouth-to-corner sweep — the
      // gentlest of the four, the shortened rise flattening the back waist.
      straightBackCornerDeg: 9.79,
      // "Finally draw the waistline curve perpendicular to the centre front",
      // on the steepest C.F. of the four — a curve by instruction, as there.
      topEdgeStraight: false,
      fly: noDartFlySeam(points, seams),
      flyEdges: noDartFlyEdges(points, seams),
      back: noDartSeatSeam(points, seams),
      backEdges: noDartBackEdges(points, seams),
      // Sewn right up to the top of the centre back — no fishtail — and the
      // waist edge is pinned square to the CB, so the crossing is exact.
      backForkDeg: null,
      stitchInset: 0,
    };
  })(),
  (() => {
    const { points, seams } = draftFcPlainTopPieces(FC_PLAIN_TOP_EXAMPLE_MEASURES);
    const join = fcPlainTopSideSeam(points, seams);
    return {
      // First Course's plain top, and more evidence for the
      // near-miss. See the note on `straightBackCornerDeg` in the test below.
      name: 'First Course Plain-Top Trousers',
      key: 'first-course-plain-top-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: fcPlainTopWaistEdges(points, seams),
      topsideCorner: '11',
      topsideInto: '6',
      undersideCorner: '26',
      // 4.2°, and it belongs with CPG Diagram 1's 0.7° and MTOC's 3.4° rather than
      // with the banded drafts' 16–23°. Same reason: a grown-on top with a fishtail
      // back, whose straight-drawn back waist happens to arrive very nearly along
      // the direction the topside's level top edge asks for. Nothing arranged it.
      straightBackCornerDeg: 4.24,
      // 6 to 11 is level, both ends standing on the line squared from 2.
      topEdgeStraight: true,
      fly: fcPlainTopFlySeam(points, seams),
      flyEdges: fcPlainTopFlyEdges(points, seams),
      back: fcPlainTopSeatSeam(points, seams),
      backEdges: fcPlainTopBackEdges(points, seams),
      // A fishtail, as CPG Diagrams 1 and 2 and MTOC's plain-top are: the seat seam
      // is sewn only up to B and the two tails fork above it. 65° sits inside the
      // 56°–68° the other three span.
      backForkDeg: 64.9,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftVincentPieces(VINCENT_EXAMPLE_MEASURES);
    const join = vincentSideSeam(points, seams);
    return {
      // Vincent and Iley's: a grown-on top with a fishtail back, like CPG Diagram 1 and
      // both plain tops.
      name: 'Vincent Fly-Front Trousers',
      key: 'vincent-fly-front-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: vincentWaistEdges(points, seams),
      topsideCorner: 'M',
      topsideInto: 'K',
      undersideCorner: 'sideTop',
      // 6.2°, with CPG Diagram 1's 0.7°, MTOC's 3.4° and First Course's 4.2°: a grown-on
      // top whose fishtail back arrives near the direction the level top edge asks for.
      straightBackCornerDeg: 6.21,
      // K to M is level, both ends on the top line.
      topEdgeStraight: true,
      fly: vincentFlySeam(points, seams),
      flyEdges: vincentFlyEdges(points, seams),
      back: vincentSeatSeam(points, seams),
      backEdges: vincentBackEdges(points, seams),
      // Sewn to seamTop; the tails fork above it. 53°, a little under the 56°–68° the
      // other fishtails span: Z stands 2in across and 1½ up from X, and the seam runs on
      // ½in past X (`seamTopAboveX`).
      backForkDeg: 53.1,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftFcPleatedPieces(FC_PLEATED_EXAMPLE_MEASURES);
    const join = fcPleatedSideSeam(points, seams);
    return {
      // The banded variation, and it lands with the other banded drafts rather than
      // with its own sibling — which is the point: what decides this figure is how
      // the garment is held up, not which book it came from.
      name: 'First Course Pleated Trousers',
      key: 'first-course-pleated-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: fcPleatedWaistEdges(points, seams),
      topsideCorner: '16',
      topsideInto: '6',
      undersideCorner: '24',
      // 16.5°, all but identical to MTOC's pleated-top 16.7°, and a long way from its
      // own sibling's 4.2°. Same cause as CPG Diagram 3's 23.6°: a banded draft with a
      // real back rise (3in at 19) over a straight-drawn top, meeting side seams that
      // flare with the pleat allowance. The blend spends all of it in the H-to-24
      // hollow, as those drafts' do. Two books' banded drafts landing within a fifth
      // of a degree of each other is worth noticing — it says the figure is the
      // *style's*, not the book's.
      straightBackCornerDeg: 16.49,
      // 6 to 16 is level, and every pleat fold on it stands on the line squared from
      // 2 — so it has to stay as drawn, exactly as CPG Diagram 3's does.
      topEdgeStraight: true,
      fly: fcPleatedFlySeam(points, seams),
      flyEdges: fcPleatedFlyEdges(points, seams),
      back: fcPleatedSeatSeam(points, seams),
      backEdges: fcPleatedBackEdges(points, seams),
      // No fishtail on a banded draft — the seat seam is sewn right up to 20, so the
      // top edge genuinely crosses this join, and it crosses square because the
      // seam's start tangent is pinned to make it so (`pleatedSeatSeam.ts`).
      backForkDeg: null,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
  (() => {
    const { points, seams } = draftFcPlusFoursPieces(FC_PLUS_FOURS_EXAMPLE_MEASURES);
    const join = fcPlusFoursSideSeam(points, seams);
    return {
      // First Course's breech, and like MTOC's it says nothing new at this join.
      name: 'First Course Plus Fours',
      key: 'first-course-plus-fours-trousers',
      points,
      join,
      sewn: sewnFlat(join.onto, join.moving),
      edges: fcPlusFoursWaistEdges(points, seams),
      topsideCorner: '7',
      topsideInto: '4',
      undersideCorner: '19',
      // 26.1°, the largest of the eleven and by a clear margin, over CPG Diagram 3's
      // 23.6°. Same cause as every banded draft's and more of it: the
      // back rise here is 3in on a top edge that is already 11in above the fork, and
      // the plain chord from 18 down to 19 falls 19° across a level top edge. A breech
      // sits higher at the back than a trouser does, so this is the garment showing in
      // the number rather than a reading going wrong — and the blend still spends all
      // of it in the 23-to-19 hollow, leaving the top edge and its pleat folds alone.
      straightBackCornerDeg: 26.15,
      // 4 to 7 is level, and the two pleat folds on it stand on the same line.
      topEdgeStraight: true,
      fly: fcPlusFoursFlySeam(points, seams),
      flyEdges: fcPlusFoursFlyEdges(points, seams),
      back: fcPlusFoursSeatSeam(points, seams),
      backEdges: fcPlusFoursBackEdges(points, seams),
      // No fishtail on a banded draft — the seat seam is sewn right up to 18, and it
      // crosses square because the seam's start tangent is pinned to make it so.
      backForkDeg: null,
      stitchInset: SEAM_ALLOWANCE,
    };
  })(),
] as const;

/**
 * The fixture above is hand-built, and a new trouser draft would pass this whole
 * suite by being absent from it — the registry-driven suites cover every draft
 * automatically, but this one cannot, because each row carries the draft's own
 * role-equivalent point ids. So the enrollment itself is asserted: every registered
 * trouser module must have a row here, by key, and registering a new draft turns
 * this red until its row is written.
 */
// The sports drafts still have the straight waist runs of the engraving.
// Record the raw corners until the seam pairs are trued for cutting.
const sportsWaists = [
  { key: 'cpg-plus-fours-trousers', side: 30.4415, fly: 0, seat: 3.7698 },
  { key: 'cpg-breeches-trousers', side: 9.6544, fly: 6.541, seat: 66.101 },
  { key: 'cpg-jodhpurs-trousers', side: 8.0934, fly: 6.541, seat: 56.6258 },
  { key: 'cpg-ski-trousers', side: 26.6892, fly: 5.4526, seat: 6.1113 },
];
it.each(sportsWaists)('$key records the three unblended waist crossings', ({key,side,fly,seat}) => {
  const mod = DRAFT_MODULES.find(m => m.key===key)!;
  const joins = mod.joins!(mod.exampleMeasures);
  expect(joins.sideSeam!.breakDeg).toBeCloseTo(side,3);
  expect(joins.flySeam!.breakDeg).toBeCloseTo(fly,3);
  expect(joins.seatSeam!.breakDeg).toBeCloseTo(seat,3);
});

describe('the fixture itself', () => {
  it('enrolls every registered trouser draft', () => {
    const registered = DRAFT_MODULES.filter((m) => m.key.endsWith('-trousers')).map((m) => m.key);
    expect(new Set([...DRAFTS, ...sportsWaists].map((d) => d.key))).toEqual(new Set(registered));
  });
});


describe.each(DRAFTS)('$name waistline, across the side seam', (d) => {
  const p = d.points as Record<string, Point>;

  it('runs straight on across the join, with no corner at all', () => {
    // The tailor's requirement, and the whole point of the exercise. Exact by
    // construction rather than faired afterwards, so this is 9 decimals and not a
    // tolerance someone can quietly widen.
    expect(breakAcross(d.edges.arriving, d.edges.leaving, d.sewn)).toBeCloseTo(0, 9);
  });

  it('is still smooth once the pieces are lapped by their seam allowances', () => {
    // "…at a seam allowance". The side seam carries ¼in on both pieces, so they
    // lap ½in to bring the two sewing lines together. A lap is a translation and a
    // translation rotates nothing, so this must come out identical — the assertion
    // is that nothing in the blend secretly depended on the butted positions.
    const lapped = sewnFlat(d.join.onto, d.join.moving, seamOverlap(p[d.topsideInto]!));
    expect(breakAcross(d.edges.arriving, d.edges.leaving, lapped)).toBeCloseTo(0, 9);
  });

  it('is how far out the plain straight line from the back corner would be', () => {
    // Run the underside's waist dead straight from its back corner to the side
    // seam — the line each book actually draws — and see how far out of true it
    // meets the topside. The three drafts answer very differently, and the contrast
    // is the interesting part, so all three figures are pinned rather than bounded.
    //
    // Diagram 1: 0.7°. Its 22-25 line is already, to within three quarters of a
    // degree, the direction the blend asks for. Nothing arranged that — the
    // direction is derived purely from "continue the topside's top edge across the
    // stitching" — so it is the strongest evidence available that this reading is
    // the book's intent. What its blend redistributes is *where along the run* the
    // shape sits, not where the edge sets off.
    //
    // Diagram 3: 23.6° of corner, and no such luck. Its back waist has a 2in low
    // back rise over a straight 21-23 line and its side seams flare out below the
    // waist, and those add instead of cancelling. It is the one draft whose corner
    // is too big for the underside alone: the topside spends 5° of give
    // (`PLEATED_TOPSIDE_WAIST_GIVE_DEG`), so the figure measured here — against
    // the arriving edge as built — is the remaining 18.57°, and the underside
    // spreads that over its whole run rather than the last 3in, per the tailor.
    //
    // A corner across a join is only defined relative to how the two pieces are
    // held together: here, aligned over `JOIN_ALIGNMENT_CHORD` of seam.
    //
    // Diagram 2: 11.5°, and the way it decomposes is the interesting part. Its top
    // edge arrives at 11 falling 10.47°, and with a *level* edge in its place the same
    // underside meets it 0.99° out — Diagram 1's figure, near enough. The two add up.
    // So the underside of the corpulent draft is laid out exactly as the proportional
    // one's is, and the book puts the whole of the corpulent adjustment into the
    // topside; the blend has the raised front's own fall to absorb and nothing else.
    // Pinned in `corpulentTrousers.test.ts` from the other side.
    //
    // MTOC Diagram 2: 3.4°, and it is evidence that the near-miss on
    // CPG Diagram 1 was not luck. A *different book*, a different construction — the
    // underside swept bodily about the knee rather than drafted on shared lines —
    // and its plain straight back waist still arrives within three and a half degrees
    // of the direction the topside's top edge asks for. Nothing was arranged: the
    // direction comes only from continuing that edge across the stitching, and every
    // point of the underside's waist is placed by the book's own measurements. Two
    // books agreeing to a few degrees on a figure neither of them states is much
    // stronger than one book doing it once, and it is what makes 23.6° on Diagram 3
    // look like that draft's low back rise rather than like the reading being wrong.
    const chord: Path = {
      start: p[d.undersideCorner]!,
      segments: [{ kind: 'line', to: d.edges.leaving.segments[d.edges.leaving.segments.length - 1]!.to }],
    };
    expect(breakAcross(d.edges.arriving, chord, d.sewn)).toBeCloseTo(d.straightBackCornerDeg, 1);
  });

  it('puts the whole correction into the underside, leaving the top edge as drawn', () => {
    // `TOPSIDE_WAIST_GIVE_DEG` is 0 on all three drafts. The tailor allows the
    // topside "the *slightest* curve" if it is ever needed, but none of them needs
    // it: Diagram 1's fishtail is cosmetic, Diagram 3's back waist has room, and
    // Diagram 2's fishtail is Diagram 1's, so this join spends nothing on the top
    // edge.
    //
    // Where a top edge *is* a curve, it is shaped by the fly join at its other end
    // and not by this one: Diagram 2's leaves 9 level and arches to 11; Diagram 3's
    // leaves 1 square to a front edge that clears 2 on the fly side, and its pleat
    // folds 15 to 18 sit on the straight part past where that fairing ends, so they
    // stay untilted. The assertion is per-draft, and the one that matters for all
    // three is the corner test above.
    if (d.topEdgeStraight) {
      for (const seg of d.edges.arriving.segments) expect(seg.kind).toBe('line');
    } else {
      expect(d.edges.arriving.segments.some((seg) => seg.kind === 'cubic')).toBe(true);
    }
  });

  it('leaves the drafted corners coinciding, so the two side seams still sew together', () => {
    // The blend changes the shape of the edges, never where the corners sit. If it
    // moved one, the side seams would no longer start at the same place.
    const landed = apply(d.sewn, p[d.undersideCorner]!);
    expect(dist(landed, p[d.topsideCorner]!)).toBeCloseTo(0, 9);
  });

  it('crosses the stitching its own allowance inboard of the drafted corner', () => {
    // Where the finished waistline actually starts and stops: on the English
    // drafts the last ¼in out to the drafted corner is allowance and gets
    // folded away; on a net draft the inset is a zero recorded as a zero, and
    // the stitching crosses at the corner itself.
    const into = sub(p[d.topsideInto]!, p[d.topsideCorner]!);
    const cross = sewingCorner(d.join.onto as JoinSide, into, d.stitchInset);
    const offSeam =
      Math.abs(
        (cross.x - d.join.onto.at.x) * squareAcross(d.join.onto.along, into).x +
          (cross.y - d.join.onto.at.y) * squareAcross(d.join.onto.along, into).y,
      );
    expect(offSeam).toBeCloseTo(d.stitchInset, 9);
  });
});

describe.each(DRAFTS)('$name waistline, across the fly seam', (d) => {
  const sewn = sewnFlat(d.fly.onto, d.fly.moving);

  it('is the same piece sewn to its own mirror image', () => {
    // Both sides of the join are the same side, so `sewnFlat` is a pure reflection:
    // orientation-reversing, and it puts every point of the seam back on itself.
    expect(determinant(sewn)).toBeCloseTo(-1, 9);
    expect(dist(apply(sewn, d.fly.onto.at), d.fly.onto.at)).toBeCloseTo(0, 9);
  });

  it('runs the waistline straight on across the fly, with no corner at all', () => {
    // The tailor's requirement, and the reason Diagram 2's top edge is a curve:
    // "we also want to be able to make the top line continuous if two topsides are
    // sewn together, the same way we did with the topside+underside before."
    expect(breakAcross(d.flyEdges.arriving, d.flyEdges.leaving, sewn)).toBeCloseTo(0, 9);
  });

  it('does that by meeting the fly seam square, which is the only way a mirror join can', () => {
    // A piece and its reflection leave the corner at equal and opposite angles to
    // the seam, so they line up only when that angle is a right one. Diagrams 1 and
    // 3 get it from a vertical front edge under a level top edge — "this was not a
    // problem until now because that was a right angled corner" — and Diagram 2 has
    // to be built to it.
    const alongTopEdge = startTangent(d.flyEdges.leaving.start, d.flyEdges.leaving.segments);
    expect(breakDeg(d.fly.onto.along, alongTopEdge)).toBeCloseTo(90, 6);
  });
});

describe.each(DRAFTS)('$name waistline, across the seat seam at the centre back', (d) => {
  const sewn = sewnFlat(d.back.onto, d.back.moving);
  const corner = breakAcross(d.backEdges.arriving, d.backEdges.leaving, sewn);

  it('is the same piece sewn to its own mirror image, as the fly is', () => {
    expect(determinant(sewn)).toBeCloseTo(-1, 9);
    expect(dist(apply(sewn, d.back.onto.at), d.back.onto.at)).toBeCloseTo(0, 9);
  });

  it(d.backForkDeg === null ? 'runs the waistline on across it, square already' : 'does not run on: the tails fork above it, or the waist crosses off square', () => {
    // The tailor drew the distinction: "for a fishtail back we join up until 22
    // (using corpulent's numbers), where it forks out is sewn separately. on the
    // pleated draft, it goes until 21."
    //
    // So Diagram 3, sewn right to the waist, is the only one where the waistline
    // crosses this join — and it comes out square to within a degree and a third
    // with nothing done to it, which is worth more than a blend would be: its back
    // waist is a straight measured run and the seat angle line is what it is, so
    // neither edge was free to be shaped.
    //
    // Diagrams 1 and 2 stop at 22 and their tails stand apart above it. The angle
    // is the fork, and forcing it to zero would flatten the fishtail away.
    //
    // The 19th edition's Diagram 3 is sewn to the waist like the 17th's and does NOT
    // come out square: 10.0° against 1.3°. Nothing in the construction moved — the
    // seat angle line is the same line — except that this edition drops 21 from 2ins
    // above the 1-to-5 line to 1¼ins, and a straight 21-to-23 run off a lower 21 meets
    // that line at a different angle. So the waistline has a corner at the centre back,
    // and both edges are drawn by the book: the run is straight and measured, the seat
    // seam is the seat angle line. Recorded rather than blended away, and on the
    // module's open list.
    if (d.backForkDeg === null) expect(corner).toBeLessThan(2);
    else expect(corner).toBeCloseTo(d.backForkDeg, 0);
  });
});

describe('crossingDirections', () => {
  const d = DRAFTS[0];
  const p = d.points as Record<string, Point>;

  it('gives back a direction the sewn transform carries onto the arriving one', () => {
    // The one idea the module rests on: continuity across a join *is* the sewn
    // transform carrying one direction onto the other.
    const { arriving, leaving } = crossingDirections(d.sewn, sub(p['8']!, p['1']!), sub(p['28']!, p['25']!), 0);
    expect(breakDeg(applyToVector(d.sewn, leaving), arriving)).toBeCloseTo(0, 9);
  });

  it('leaves the arriving direction alone when there is no give to spend', () => {
    const asDrawn = sub(p['8']!, p['1']!);
    const { arriving } = crossingDirections(d.sewn, asDrawn, sub(p['28']!, p['25']!), 0);
    expect(breakDeg(arriving, asDrawn)).toBeCloseTo(0, 9);
  });

  it('spends give toward the other edge, and never past it', () => {
    const asDrawn = sub(p['8']!, p['1']!);
    const other = sub(p['28']!, p['25']!);
    const small = crossingDirections(d.sewn, asDrawn, other, 2);
    expect(breakDeg(small.arriving, asDrawn)).toBeCloseTo(2, 6);

    // Asked for far more give than there is corner, it stops at the other edge
    // rather than swinging past and making the corner worse the other way.
    const huge = crossingDirections(d.sewn, asDrawn, other, 400);
    expect(breakDeg(applyToVector(d.sewn, huge.leaving), huge.arriving)).toBeCloseTo(0, 9);
    expect(breakDeg(huge.arriving, applyToVector(d.sewn, other))).toBeCloseTo(0, 6);
  });

  it('refuses an edge with no direction', () => {
    expect(() => crossingDirections(d.sewn, { x: 0, y: 0 }, { x: 1, y: 0 }, 0)).toThrow(/no direction/);
  });
});

describe('sewingCorner', () => {
  const d = DRAFTS[0];
  const p = d.points as Record<string, Point>;

  it('steps square to the seam, not back along the edge', () => {
    // The two differ whenever the edge does not meet the seam square, which is
    // the usual case — Diagram 1's waistline crosses 7.1° off it.
    const into = sub(p['1']!, p['8']!);
    const cross = sewingCorner(d.join.onto as JoinSide, into, 0.25);
    expect(dist(cross, p['8']!)).toBeGreaterThan(0.25);
    expect(dist(cross, p['8']!)).toBeLessThan(0.26);
  });

  it('refuses an edge that runs along the seam it is supposed to cross', () => {
    expect(() => sewingCorner(d.join.onto as JoinSide, d.join.onto.along)).toThrow(/never cross/);
  });
});
