/**
 * The Müller one-pleat draft's assembly, annotations and module — everything
 * that is not the point table, as one `mullerBlockAssembly` config.
 *
 * The construction is the block's (`blockPieces.ts`, argued here first and
 * shared once its siblings said the same words). What this chapter decides:
 * the back darts' intakes, the pleat marking on the unbroken waist edge, and
 * the naming. The pleat is a **fold, not a notch** — its 3.5 cm lives inside
 * the waist measure and its fold lines are annotations; the waist edge runs
 * through unbroken, exactly CPG Diagram 3's pleats.
 */

import { describePoints } from '../engine';
import { mullerBlockAssembly } from './blockPieces';
import {
  DART_LARGE,
  DART_SMALL,
  ONE_PLEAT_EXAMPLE_MEASURES,
  ONE_PLEAT_TROUSER_POINTS,
  draftOnePleatTrousers,
} from './onePleatTrousers';

/**
 * How far down from the waist the pleat marking's three lines run: read off
 * the vector front figure, whose drawn lines are 5.8–7.0 (the draughtsman's
 * hand varies them; no text states a length). The marking notation itself —
 * beginning, end, halfway fold line, chevrons — is `FoldSpec`'s `pleat` kind.
 */
export const PLEAT_MARK_DEPTH = 6.5;

const block = mullerBlockAssembly({
  key: 'muller-one-pleat-trousers',
  name: 'One-Pleat Trousers',
  at: 'Basic Block: Trousers with 1 Pleat, pp. 13–20',
  plate: 'docs/sources/muller/one-pleat-trousers/figure-p18.png',
  note: 'The German system’s block trouser — metric, net, size 50 in the chart',
  exampleMeasures: ONE_PLEAT_EXAMPLE_MEASURES,
  draft: draftOnePleatTrousers,
  describe: (m) => describePoints(ONE_PLEAT_TROUSER_POINTS, draftOnePleatTrousers(m).points),
  darts: { smallIntake: DART_SMALL.intake, largeIntake: DART_LARGE.intake },
  annotations: {
    // The C.F. ends at the front width line's top, so that corner is cfWaist.
    waistTopCorner: 'cfWaist',
    extraLabelled: ['pleat'],
    // The pleat, mouth from `pleat` to the creaseline, folding on the drawn
    // halfway line.
    folds: [{ kind: 'pleat', from: 'pleat', to: 'creaseWaist', depth: PLEAT_MARK_DEPTH }],
  },
});

/** Draft a pair of Müller one-pleat trousers. */
export const draftOnePleatTrouserPieces = block.draftPieces;
export const ONE_PLEAT_TROUSERS_MODULE = block.module;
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
