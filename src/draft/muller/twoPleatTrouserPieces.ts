/**
 * The Müller two-pleat draft's assembly, annotations and module — everything
 * that is not the point table, as one `mullerBlockAssembly` config.
 *
 * The construction is the block's (`blockPieces.ts`). What this chapter
 * decides: the deepened back darts (2 and 2.8 — the wider front hands the
 * back more waist to suppress), the second pleat's marking beside the
 * first's, and the naming. Both pleats are folds, not notches: their 6.5 cm
 * lives inside the waist measure, and "fold the pleats and blend the
 * waistline" (p. 24) is a making-up check on the folded waist, not a drafted
 * reshaping — the drawn edge is what is cut.
 */

import { describePoints } from '../engine';
import { mullerBlockAssembly } from './blockPieces';
import {
  DART_LARGE,
  DART_SMALL,
  TWO_PLEAT_EXAMPLE_MEASURES,
  TWO_PLEAT_TROUSER_POINTS,
  draftTwoPleatTrousers,
} from './twoPleatTrousers';

/**
 * How far down from the waist the pleat markings' three lines run: read off
 * this draft's fig. 2 raster, where the drawn lines reach ≈9 cm (the
 * draughtsman's hand varies them and 200 dpi is ±0.2; no text states a
 * length — the one-pleat's vector-drawn marks ran 5.8–7.0). One depth for
 * both mouths, as the figure roughly draws.
 */
export const PLEAT_MARK_DEPTH = 9.0;

const block = mullerBlockAssembly({
  key: 'muller-two-pleat-trousers',
  name: 'Two-Pleat Trousers',
  at: 'Basic Block: Trousers with 2 Pleats, pp. 23–28',
  plate: 'docs/sources/muller/two-pleat-trousers/figure-p26.png',
  note: 'The block redrawn for two front pleats — the intake grows to 6.5 cm and the front width with it',
  exampleMeasures: TWO_PLEAT_EXAMPLE_MEASURES,
  draft: draftTwoPleatTrousers,
  describe: (m) => describePoints(TWO_PLEAT_TROUSER_POINTS, draftTwoPleatTrousers(m).points),
  darts: { smallIntake: DART_SMALL.intake, largeIntake: DART_LARGE.intake },
  annotations: {
    // The C.F. ends at the front width line's top, so that corner is cfWaist.
    waistTopCorner: 'cfWaist',
    extraLabelled: ['pleat1Cf', 'pleat1Side', 'pleat2Cf', 'pleat2Side'],
    // The two pleats, each mouth folding on its drawn halfway line; the
    // `from` end is the sideseam-side edge, as on the one-pleat.
    folds: [
      { kind: 'pleat', from: 'pleat1Side', to: 'pleat1Cf', depth: PLEAT_MARK_DEPTH },
      { kind: 'pleat', from: 'pleat2Side', to: 'pleat2Cf', depth: PLEAT_MARK_DEPTH },
    ],
  },
});

/** Draft a pair of Müller two-pleat trousers. */
export const draftTwoPleatTrouserPieces = block.draftPieces;
export const TWO_PLEAT_TROUSERS_MODULE = block.module;
/** The block's seat seam — this chapter's own artwork never earned a divergence. */
export const buildTwoPleatSeatSeam = block.seatSeam;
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
