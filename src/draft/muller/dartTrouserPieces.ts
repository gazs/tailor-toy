/**
 * The Müller dart draft's assembly, annotations and module — everything that
 * is not the point table, as one `mullerBlockAssembly` config.
 *
 * The construction is the block's (`blockPieces.ts`). What this chapter
 * decides — and it is the only chapter that overrides the block's front top
 * edge: **the front dart is cut into the waist edge**. Sewn suppression, not
 * a folded pleat, so unlike the siblings' unbroken sweep this edge opens a
 * 2 cm mouth astride the creaseline and runs straight legs to the tip,
 * exactly as every back dart here is drawn. The back darts return to the
 * one-pleat's 2/7.5 and 2.5/9.5.
 */

import { shapeBetween } from '../../geom/shaper';
import type { Path } from '../../geom/types';
import { normalize, sub } from '../../geom/vec';
import { describePoints } from '../engine';
import { squareAcross } from '../joins';
import { copy, dartMouth as mouthOf } from '../pieces';
import { mullerBlockAssembly } from './blockPieces';
import {
  DART_LARGE,
  DART_SMALL,
  FRONT_DART,
  DART_EXAMPLE_MEASURES,
  DART_TROUSER_POINTS,
  draftDartTrousers,
  type DartTrouserPoints,
} from './dartTrousers';

/**
 * The front waist edge, C.F. corner to the raised side corner, **with the
 * dart cut in** — pinned square to the C.F. at the fly end, the book's own
 * instruction ("Finally draw the waistline curve perpendicular to the centre
 * front"), dying out flat at the side corner as the block's sweep does.
 *
 * The mouth's two corners sit on the construction waistline, half the intake
 * either side of the creaseline, square to the dart's plumb axis
 * (`dartMouth`) — fig. 2 draws the dart there before the waist curve exists,
 * and fig. 3's finished edge passes through them. Both fair stretches meet
 * the mouth **level** (along the construction waistline): the axis is
 * vertical, so the two directions mirror onto each other when the dart is
 * sewn shut and the closed edge is continuous across it — the same argument
 * that lets the back darts sit on their straight waistline.
 */
function topsideTopEdge(p: DartTrouserPoints): Path {
  const [mouthCf, mouthSide] = mouthOf(
    { from: p['creaseWaist'], to: p['dartFrontTip'] },
    p['creaseWaist'],
    FRONT_DART.intake,
    p['cfWaist'],
  );
  const alongWaist = normalize(sub(mouthSide, mouthCf));

  // Off the C.F., square to it — the perpendicular the book orders.
  const offCf = squareAcross(sub(p['cfHip'], p['cfWaist']), sub(p['waistSideRaised'], p['cfWaist']));
  const cfSweep = shapeBetween(
    copy(p['cfWaist']), copy(mouthCf),
    [
      { kind: 'tangent', end: 'start', dir: offCf },
      { kind: 'tangent', end: 'end', dir: alongWaist },
    ],
    // Leaving square to a C.F. that leans 1.0 over the rise and arriving level
    // at a mouth on the same waistline height means a genuine, tiny S — the
    // block sweep's argument, sharpened by the doubled lean.
    { allowInflection: true },
  );

  // Mouth to the raised side corner: level away from the mouth, flat (bearing
  // free) into the corner, as the block's single sweep ends.
  const sideSweep = shapeBetween(copy(mouthSide), copy(p['waistSideRaised']), [
    { kind: 'tangent', end: 'start', dir: alongWaist },
    { kind: 'flat', end: 'end' },
  ]);

  return {
    start: copy(p['cfWaist']),
    segments: [
      ...cfSweep.segments,
      // The dart, open at the edge: down one leg to the tip, back up the other.
      { kind: 'line', to: copy(p['dartFrontTip']) },
      { kind: 'line', to: copy(mouthSide) },
      ...sideSweep.segments,
    ],
  };
}

const block = mullerBlockAssembly({
  key: 'muller-dart-trousers',
  name: 'Dart Trousers',
  at: 'Basic Block: Trousers with Dart, pp. 29–33',
  plate: 'docs/sources/muller/dart-trousers/figure-p32.png',
  note: 'The block redrawn slim — a sewn 2 cm front dart in place of the pleat, and no ease in the front width',
  hints: {
    hem: 'Hw — the finished hem, by style and preference. This block\'s chart narrows it to 42',
  },
  exampleMeasures: DART_EXAMPLE_MEASURES,
  draft: draftDartTrousers,
  describe: (m) => describePoints(DART_TROUSER_POINTS, draftDartTrousers(m).points),
  darts: { smallIntake: DART_SMALL.intake, largeIntake: DART_LARGE.intake },
  topEdge: topsideTopEdge,
  annotations: {
    // The C.F. is tapered 0.5 inside the front width line, so the waistline's
    // construction corner is its own point, ftwWaist.
    waistTopCorner: 'ftwWaist',
    extraLabelled: ['dartFrontTip'],
    // The front dart, plumb down the creaseline — where the siblings drew
    // pleat folds.
    extraSweeps: [['creaseWaist', 'dartFrontTip']],
  },
});

/** Draft a pair of Müller dart trousers. */
export const draftDartTrouserPieces = block.draftPieces;
export const DART_TROUSERS_MODULE = block.module;
/** The block's seat seam — this chapter's own artwork never earned a divergence. */
export const buildDartSeatSeam = block.seatSeam;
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
