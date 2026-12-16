/**
 * The Müller no-dart draft's assembly, annotations and module — everything
 * that is not the point table, as one `mullerBlockAssembly` config.
 *
 * The construction is the block's (`blockPieces.ts`), and this chapter is the
 * block at its plainest: no front suppression at all, so the top edge is the
 * block's unbroken sweep — over the steepest C.F. of the four (1.5 lean over
 * the rise), which is exactly why that sweep allows its tiny S — and the
 * annotations mark nothing on the front waist, which is the point of this
 * variation. What the chapter decides: the shrunken back darts (1.8 and 2.5)
 * and the naming.
 */

import { describePoints } from '../engine';
import { mullerBlockAssembly } from './blockPieces';
import {
  DART_LARGE,
  DART_SMALL,
  NO_DART_EXAMPLE_MEASURES,
  NO_DART_TROUSER_POINTS,
  draftNoDartTrousers,
} from './noDartTrousers';

const block = mullerBlockAssembly({
  key: 'muller-no-dart-trousers',
  name: 'No-Dart Trousers',
  at: 'Basic Block: Trousers Without Dart, pp. 34–39',
  plate: 'docs/sources/muller/no-dart-trousers/figure-p37.png',
  note: 'The slimmest block — no front suppression at all: the fit is cut away at the edges, the rise shortens to 20, and the front width dips below ¼ hip',
  hints: {
    hem: 'Hw — the finished hem, by style and preference. This block\'s chart narrows it to 40',
    sideLength: 'Sl — bottom of the waistband to the top of the sole. Less the inseam, this gives the body rise; this chart shortens it to 101',
  },
  exampleMeasures: NO_DART_EXAMPLE_MEASURES,
  draft: draftNoDartTrousers,
  describe: (m) => describePoints(NO_DART_TROUSER_POINTS, draftNoDartTrousers(m).points),
  darts: { smallIntake: DART_SMALL.intake, largeIntake: DART_LARGE.intake },
  annotations: {
    // The C.F. is tapered 1.5 inside the front width line, so the waistline's
    // construction corner is its own point, ftwWaist.
    waistTopCorner: 'ftwWaist',
  },
});

/** Draft a pair of Müller no-dart trousers. */
export const draftNoDartTrouserPieces = block.draftPieces;
export const NO_DART_TROUSERS_MODULE = block.module;
/** The block's seat seam — this chapter's own artwork never earned a divergence. */
export const buildNoDartSeatSeam = block.seatSeam;
export const {
  waistCrossingEdges,
  seatSeamEdge,
  seatSeamJoinSides,
  backCrossingEdges,
  flySeamEdge,
  flySeamJoinSides,
  flyCrossingEdges,
  inseamEdges,
  sideSeamEdges,
  sideSeamJoinSides,
} = block;
