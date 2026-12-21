/**
 * Every trouser draft in the repo, as one list — and the two ways of putting them all
 * through one figure.
 *
 * Each draft has its own point ids, its own measures type and its own module. Anything that wants to say something about *all* of them —
 * `scripts/anatomy.ts`'s tables, the compare view's seat seams — needs the same list,
 * so it is written once here rather than twice.
 *
 * The type erasure is deliberate and is the price of the list existing at all: every
 * draft's `Id` is its own union of numbered points, so together they have no common
 * type parameter. `modules.ts` handles the same problem one rung up the same way. What
 * matters is that the erasure names the **real** upstream types, so a rename in
 * `TrouserJoinGeometry` turns up here in a search.
 */

import { applyToPath, fromScale, fromTranslate, multiply } from '../geom/mat';
import { rayMeetsPolyline } from '../geom/intersect';
import { flatten } from '../geom/path';
import { add, dist, dir, normalize } from '../geom/vec';
import type { Path, Point } from '../geom/types';
import type { DraftedPieces } from './pieces';
import type { JoinEdges } from './joins';
import type { SeamFigure, SeamTuning, SeatSeam } from './seatSeam';
import { wholeSeatSeam } from './seatSeam';
import type { TrouserJoinGeometry } from './trouserPieces';

import { EXAMPLE_MEASURES, derive } from './measures';
import { NORMAL_SEAT_SEAM_FIGURES, buildNormalSeatSeam } from './cpg/normalSeatSeam';
import * as normal from './cpg/normalTrouserPieces';
import { PLEATED_EXAMPLE_MEASURES } from './cpg/pleatedTrousers';
import { PLEATED_SEAT_SEAM_FIGURES, buildPleatedSeatSeam } from './cpg/pleatedSeatSeam';
import * as pleated from './cpg/pleatedTrouserPieces';
import { CPG18_NORMAL_TROUSER_POINTS } from './cpg18/normalTrousers';
import { CPG18_CORPULENT_TROUSER_POINTS } from './cpg18/corpulentTrousers';
import { CPG18_PLEATED_TROUSER_POINTS } from './cpg18/pleatedTrousers';
import { CPG19_NORMAL_EXAMPLE_MEASURES } from './cpg19/normalTrousers';
import { CPG19_NORMAL_SEAT_SEAM_FIGURES, buildCpg19NormalSeatSeam } from './cpg19/normalSeatSeam';
import * as cpg19Normal from './cpg19/normalTrouserPieces';
import { CPG19_PLEATED_EXAMPLE_MEASURES } from './cpg19/pleatedTrousers';
import { CPG19_PLEATED_SEAT_SEAM_FIGURES, buildCpg19PleatedSeatSeam } from './cpg19/pleatedSeatSeam';
import * as cpg19Pleated from './cpg19/pleatedTrouserPieces';
import { CPG19_CORPULENT_EXAMPLE_MEASURES } from './cpg19/corpulentTrousers';
import { CPG19_CORPULENT_SEAT_SEAM_FIGURES, buildCpg19CorpulentSeatSeam } from './cpg19/corpulentSeatSeam';
import * as cpg19Corpulent from './cpg19/corpulentTrouserPieces';
import { CORPULENT_EXAMPLE_MEASURES } from './cpg/corpulentTrousers';
import { CORPULENT_SEAT_SEAM_FIGURES, buildCorpulentSeatSeam } from './cpg/corpulentSeatSeam';
import * as corpulent from './cpg/corpulentTrouserPieces';
import { PLAIN_TOP_EXAMPLE_MEASURES } from './mtoc/plainTopTrousers';
import { PLAIN_TOP_SEAT_SEAM_FIGURES, buildPlainTopSeatSeam } from './mtoc/plainTopSeatSeam';
import * as plainTop from './mtoc/plainTopTrouserPieces';
import { PLEATED_TOP_EXAMPLE_MEASURES } from './mtoc/pleatedTopTrousers';
import { PLEATED_TOP_SEAT_SEAM_FIGURES, buildPleatedTopSeatSeam } from './mtoc/pleatedTopSeatSeam';
import * as pleatedTop from './mtoc/pleatedTopTrouserPieces';
import { WEST_END_EXAMPLE_MEASURES } from './mtoc/westEndTrousers';
import { WEST_END_SEAT_SEAM_FIGURES, buildWestEndSeatSeam } from './mtoc/westEndSeatSeam';
import * as westEnd from './mtoc/westEndTrouserPieces';
import { PLUS_FOURS_EXAMPLE_MEASURES } from './mtoc/plusFoursTrousers';
import { PLUS_FOURS_SEAT_SEAM_FIGURES, buildPlusFoursSeatSeam } from './mtoc/plusFoursSeatSeam';
import * as plusFours from './mtoc/plusFoursTrouserPieces';
import { FC_PLAIN_TOP_EXAMPLE_MEASURES } from './firstCourse/plainTopTrousers';
import { FC_PLAIN_TOP_SEAT_SEAM_FIGURES, buildFcPlainTopSeatSeam } from './firstCourse/plainTopSeatSeam';
import * as fcPlainTop from './firstCourse/plainTopTrouserPieces';
import { FC_PLEATED_EXAMPLE_MEASURES } from './firstCourse/pleatedTrousers';
import { FC_PLEATED_SEAT_SEAM_FIGURES, buildFcPleatedSeatSeam } from './firstCourse/pleatedSeatSeam';
import * as fcPleated from './firstCourse/pleatedTrouserPieces';
import { FC_PLUS_FOURS_EXAMPLE_MEASURES } from './firstCourse/plusFoursTrousers';
import { FC_PLUS_FOURS_SEAT_SEAM_FIGURES, buildFcPlusFoursSeatSeam } from './firstCourse/plusFoursSeatSeam';
import * as fcPlusFours from './firstCourse/plusFoursTrouserPieces';
import { VINCENT_EXAMPLE_MEASURES } from './vincent/flyFrontTrousers';
import { VINCENT_SEAT_SEAM_FIGURES, buildVincentSeatSeam } from './vincent/flyFrontSeatSeam';
import * as vincent from './vincent/flyFrontTrouserPieces';
import { ONE_PLEAT_EXAMPLE_MEASURES } from './muller/onePleatTrousers';
import { ONE_PLEAT_SEAT_SEAM_FIGURES, buildOnePleatSeatSeam } from './muller/onePleatSeatSeam';
import * as onePleat from './muller/onePleatTrouserPieces';
import { TWO_PLEAT_EXAMPLE_MEASURES } from './muller/twoPleatTrousers';
import * as twoPleat from './muller/twoPleatTrouserPieces';
import { DART_EXAMPLE_MEASURES } from './muller/dartTrousers';
import * as dart from './muller/dartTrouserPieces';
import { NO_DART_EXAMPLE_MEASURES } from './muller/noDartTrousers';
import * as noDart from './muller/noDartTrouserPieces';
import { CM_PER_IN } from '../units';

/**
 * What a draft hands back, and where its joins are — the real types, erased over the
 * point ids.
 */
export type Built = DraftedPieces<string>;
export type Joins = Pick<TrouserJoinGeometry<string>, 'inseamEdges' | 'seatSeamEdge' | 'flySeamEdge'>;

type Family = 'trouser' | 'breeches' | 'muller';

export interface Entry {
  readonly name: string;
  /** The draft's registry key, so per-draft tools (`draft:table`) can find its row here. */
  readonly key: string;
  readonly family: Family;
  readonly unit: 'in' | 'cm';
  /** The draft's own worked example, the measures every table defaults to. */
  readonly example: any;
  /**
   * Whether the draft is cut for a **proportionate** figure. The corpulent draft is
   * not, so it is left out of the like-for-like runs: putting a proportionate figure's
   * measures through it makes its disproportion zero and drafts a garment for nobody.
   */
  readonly proportionate: boolean;
  /** The finished width of a separate waistband, or 0 where the top is grown on. */
  readonly band: number;
  /**
   * The draft's own assembly, and its own join accessors — its module's exports as
   * they stand. Typed loosely here and narrowed once by each consumer, so that the
   * rows below carry data and not casts.
   */
  build(m: any): any;
  readonly joins: any;
  /**
   * The draft's seat-seam builder, which `trouserJoinGeometry` takes in and does not
   * hand back: it exposes the two halves but never the transform between them, and the
   * whole curve needs both. `seatSeamOf` is what puts it together.
   */
  seatSeam(p: any, inseams: JoinEdges, tuning?: SeamTuning): SeatSeam;
  /**
   * The figures this draft's seat seam hangs off that are the *draft's* and not the
   * book's — sliders in the compare view. Empty for a draft whose seat-seam shape is
   * entirely its point table's, which is a fact about them and not an
   * omission here.
   */
  readonly figures: readonly SeamFigure[];
  /**
   * The crotch corner in the draft's own lettering: the frame corner the crotch curve
   * wraps, with one point up the fly edge and one out the fork line, whose bisector is
   * the diagonal the tailor measures depth on. All three in **topside draft space**,
   * which is sewn space — the tailor measures on the superimposed pieces.
   *
   * This is the role map over the letters: CPG's O, MTOC's 4, the West End's 5 and
   * Müller's ftwCrotch are the same anatomical corner, and naming them here is what
   * lets one check reach every draft. `crotchDiagonals` reads it.
   */
  corner(p: any): { corner: Point; up: Point; alongFork: Point };
}

/**
 * The three quantities the anatomy tables need, out of whichever measures type the
 * draft takes.
 *
 * Only Müller differs: it names the girth `hip` rather than `seat` and the waist
 * `waistband`, and CLAUDE.md's rule is that those words do **not** mean the same
 * thing — this function is a mapping for the tables' sake and not a claim that they
 * do. The two English families share `measures.ts`'s own `derive`, which is where
 * "the bodyrise is side-seam less leg" is defined; Müller's is `block.ts`'s
 * `bodyRise`, restated rather than imported because `deriveMullerBlock` wants a
 * chapter's ease constants to give it.
 */
export function figure(family: Family, m: any): { seat: number; waist: number; bodyrise: number } {
  return family === 'muller'
    ? { seat: m.hip, waist: m.waistband, bodyrise: m.sideLength - m.inseam }
    : { seat: m.seat, waist: m.waist, bodyrise: m.rise ?? derive(m).bodyrise };
}

/**
 * One set of measures per family, each book's own worked example.
 *
 * Every draft in a family takes the same measures type, so they can all be put
 * through the same figure — which is the only way the anatomy girths are comparable
 * at all. Left to their own worked examples the drafts differ by a whole inch of
 * body rise and two inches of seat, and every difference in the table is then
 * partly the figure and partly the draft.
 */
export const COMMON: Record<Family, any> = {
  trouser: EXAMPLE_MEASURES,
  // MTOC's own Diagram 8 figures; A First Course's differ by a half inch of length
  // and take the identical five.
  breeches: PLUS_FOURS_EXAMPLE_MEASURES,
  muller: ONE_PLEAT_EXAMPLE_MEASURES,
};

/**
 * Every trouser draft on **one man**, each in the measures type its own book takes.
 *
 * The English drafts take `EXAMPLE_MEASURES` outright — the two plus-fours' type is the
 * same five plus the *small*, so they keep MTOC's small and take this body's lengths.
 *
 * Müller's are the same body converted at 2.54, name for name. **The names do not
 * transfer and this is not a claim that they do** — Müller's hip girth is taken over
 * the widest part of the hip and CPG's seat is not, and Müller's side length is
 * measured *"from the bottom of the waistband"* (p. 8) where the English books measure
 * to the waist itself. `figure()` above already makes the same mapping in the other
 * direction, for the same reason and with the same caveat.
 *
 * So the body rise **comes out longer than Müller's own chart's** (its size 50 has
 * 103 − 81 = 22 cm; this figure gives 33 cm), and that difference is the reading, not
 * a fault: per the tailor, Müller is a contemporary fit that sits below the anatomical
 * waist, while the English drafts put the trouser waist at the anatomical waist. It is
 * why anything comparing the two systems' drafts should register them on the **crotch
 * line**, which they do agree about, and read the difference upward from there.
 */
export const ONE_BODY: Record<Family, any> = {
  trouser: EXAMPLE_MEASURES,
  breeches: { ...PLUS_FOURS_EXAMPLE_MEASURES, sideseam: EXAMPLE_MEASURES.sideseam, leg: EXAMPLE_MEASURES.leg },
  muller: {
    waistband: EXAMPLE_MEASURES.waist * CM_PER_IN,
    hip: EXAMPLE_MEASURES.seat * CM_PER_IN,
    hem: EXAMPLE_MEASURES.bottom * CM_PER_IN,
    sideLength: EXAMPLE_MEASURES.sideseam * CM_PER_IN,
    inseam: EXAMPLE_MEASURES.leg * CM_PER_IN,
  },
};

/**
 * A corner definition by point id — corner, then the point up the fly edge, then the
 * point out the fork line. The ids are each draft's own; what they name is the same
 * corner in every draft.
 */
const cornerAt = (corner: string, up: string, alongFork: string) => (p: any) => ({
  corner: p[corner] as Point,
  up: p[up] as Point,
  alongFork: p[alongFork] as Point,
});

import { sportsEntry } from './cpg/sportsSeams';
import { PLUS_FOURS } from './cpg/sports';
import { BREECHES, JODHPURS } from './cpg/riding';
import { SKI } from './cpg/ski';

export const ENTRIES: readonly Entry[] = [
  sportsEntry(4, PLUS_FOURS),
  sportsEntry(5, BREECHES),
  sportsEntry(6, JODHPURS),
  sportsEntry(7, SKI),
  { name: 'CPG normal', key: 'cpg-normal-trousers', family: 'trouser', unit: 'in', example: EXAMPLE_MEASURES, proportionate: true, band: 0,
    build: (m) => normal.draftNormalTrouserPieces(m), joins: normal, seatSeam: buildNormalSeatSeam, figures: NORMAL_SEAT_SEAM_FIGURES,
    corner: cornerAt('O', '3', '9') },
  { name: 'CPG pleated', key: 'cpg-pleated-trousers', family: 'trouser', unit: 'in', example: PLEATED_EXAMPLE_MEASURES, proportionate: true, band: 1.75,
    build: (m) => pleated.draftPleatedTrouserPieces(m), joins: pleated, seatSeam: buildPleatedSeatSeam, figures: PLEATED_SEAT_SEAM_FIGURES,
    corner: cornerAt('O', '2', '13') },
  { name: 'CPG corpulent', key: 'cpg-corpulent-trousers', family: 'trouser', unit: 'in', example: CORPULENT_EXAMPLE_MEASURES, proportionate: false, band: 0,
    build: (m) => corpulent.draftCorpulentTrouserPieces(m), joins: corpulent, seatSeam: buildCorpulentSeatSeam, figures: CORPULENT_SEAT_SEAM_FIGURES,
    corner: cornerAt('O', '3', '12') },
  { name: 'CPG 18th normal', key: 'cpg18-normal-trousers', family: 'trouser', unit: 'in', example: EXAMPLE_MEASURES, proportionate: true, band: 0,
    build: (m) => normal.draftNormalTrouserPieces(m, {}, CPG18_NORMAL_TROUSER_POINTS), joins: normal, seatSeam: buildNormalSeatSeam, figures: NORMAL_SEAT_SEAM_FIGURES,
    corner: cornerAt('O', '3', '9') },
  { name: 'CPG 18th corpulent', key: 'cpg18-corpulent-trousers', family: 'trouser', unit: 'in', example: CORPULENT_EXAMPLE_MEASURES, proportionate: false, band: 0,
    build: (m) => corpulent.draftCorpulentTrouserPieces(m, {}, CPG18_CORPULENT_TROUSER_POINTS), joins: corpulent, seatSeam: buildCorpulentSeatSeam, figures: CORPULENT_SEAT_SEAM_FIGURES,
    corner: cornerAt('O', '3', '12') },
  { name: 'CPG 18th pleated', key: 'cpg18-pleated-trousers', family: 'trouser', unit: 'in', example: PLEATED_EXAMPLE_MEASURES, proportionate: true, band: 1.75,
    build: (m) => pleated.draftPleatedTrouserPieces(m, {}, CPG18_PLEATED_TROUSER_POINTS), joins: pleated, seatSeam: buildPleatedSeatSeam, figures: PLEATED_SEAT_SEAM_FIGURES,
    corner: cornerAt('O', '2', '13') },
  { name: 'CPG 19th normal', key: 'cpg19-normal-trousers', family: 'trouser', unit: 'in', example: CPG19_NORMAL_EXAMPLE_MEASURES, proportionate: true, band: 0,
    build: (m) => cpg19Normal.draftCpg19NormalTrouserPieces(m), joins: cpg19Normal, seatSeam: buildCpg19NormalSeatSeam, figures: CPG19_NORMAL_SEAT_SEAM_FIGURES,
    corner: cornerAt('O', '3', '9') },
  { name: 'CPG 19th corpulent', key: 'cpg19-corpulent-trousers', family: 'trouser', unit: 'in', example: CPG19_CORPULENT_EXAMPLE_MEASURES, proportionate: false, band: 0,
    build: (m) => cpg19Corpulent.draftCpg19CorpulentPieces(m), joins: cpg19Corpulent, seatSeam: buildCpg19CorpulentSeatSeam, figures: CPG19_CORPULENT_SEAT_SEAM_FIGURES,
    corner: cornerAt('O', '3', '12') },
  { name: 'CPG 19th pleated', key: 'cpg19-pleated-trousers', family: 'trouser', unit: 'in', example: CPG19_PLEATED_EXAMPLE_MEASURES, proportionate: true, band: 1.5,
    build: (m) => cpg19Pleated.draftCpg19PleatedPieces(m), joins: cpg19Pleated, seatSeam: buildCpg19PleatedSeatSeam, figures: CPG19_PLEATED_SEAT_SEAM_FIGURES,
    corner: cornerAt('O', '2', '13') },
  { name: 'MTOC plain top', key: 'mtoc-plain-top-trousers', family: 'trouser', unit: 'in', example: PLAIN_TOP_EXAMPLE_MEASURES, proportionate: true, band: 0,
    build: (m) => plainTop.draftPlainTopTrouserPieces(m), joins: plainTop, seatSeam: buildPlainTopSeatSeam, figures: PLAIN_TOP_SEAT_SEAM_FIGURES,
    corner: cornerAt('4', '7', '5') },
  { name: 'MTOC pleated top', key: 'mtoc-pleated-top-trousers', family: 'trouser', unit: 'in', example: PLEATED_TOP_EXAMPLE_MEASURES, proportionate: true, band: 1.75,
    build: (m) => pleatedTop.draftPleatedTopTrouserPieces(m), joins: pleatedTop, seatSeam: buildPleatedTopSeatSeam, figures: PLEATED_TOP_SEAT_SEAM_FIGURES,
    corner: cornerAt('4', '7', '5') },
  // The West End Models' trouser takes `Measures` less the knee, so the family's
  // common six-measure figure passes through with its knee simply unread.
  { name: 'MTOC West End', key: 'mtoc-west-end-trousers', family: 'trouser', unit: 'in', example: WEST_END_EXAMPLE_MEASURES, proportionate: true, band: 1.75,
    build: (m) => westEnd.draftWestEndTrouserPieces(m), joins: westEnd, seatSeam: buildWestEndSeatSeam, figures: WEST_END_SEAT_SEAM_FIGURES,
    corner: cornerAt('5', '9', '6') },
  { name: 'FC plain top', key: 'first-course-plain-top-trousers', family: 'trouser', unit: 'in', example: FC_PLAIN_TOP_EXAMPLE_MEASURES, proportionate: true, band: 0,
    build: (m) => fcPlainTop.draftFcPlainTopPieces(m), joins: fcPlainTop, seatSeam: buildFcPlainTopSeatSeam, figures: FC_PLAIN_TOP_SEAT_SEAM_FIGURES,
    corner: cornerAt('4', '8', '5') },
  { name: 'FC pleated', key: 'first-course-pleated-trousers', family: 'trouser', unit: 'in', example: FC_PLEATED_EXAMPLE_MEASURES, proportionate: true, band: 1.5,
    build: (m) => fcPleated.draftFcPleatedPieces(m), joins: fcPleated, seatSeam: buildFcPleatedSeatSeam, figures: FC_PLEATED_SEAT_SEAM_FIGURES,
    corner: cornerAt('4', '7', '5') },
  // E is the fly line on the seat line; up the fly line, out to the fork F.
  { name: 'Vincent fly front', key: 'vincent-fly-front-trousers', family: 'trouser', unit: 'in', example: VINCENT_EXAMPLE_MEASURES, proportionate: true, band: 0,
    build: (m) => vincent.draftVincentPieces(m), joins: vincent, seatSeam: buildVincentSeatSeam, figures: VINCENT_SEAT_SEAM_FIGURES,
    corner: cornerAt('E', 'front', 'F') },
  { name: 'MTOC plus fours', key: 'mtoc-plus-fours-trousers', family: 'breeches', unit: 'in', example: PLUS_FOURS_EXAMPLE_MEASURES, proportionate: true, band: 1.75,
    build: (m) => plusFours.draftPlusFoursPieces(m), joins: plusFours, seatSeam: buildPlusFoursSeatSeam, figures: PLUS_FOURS_SEAT_SEAM_FIGURES,
    corner: cornerAt('2', '6', '3') },
  { name: 'FC plus fours', key: 'first-course-plus-fours-trousers', family: 'breeches', unit: 'in', example: FC_PLUS_FOURS_EXAMPLE_MEASURES, proportionate: true, band: 1.5,
    build: (m) => fcPlusFours.draftFcPlusFoursPieces(m), joins: fcPlusFours, seatSeam: buildFcPlusFoursSeatSeam, figures: FC_PLUS_FOURS_SEAT_SEAM_FIGURES,
    corner: cornerAt('2', '5', '3') },
  // Müller's side length is taken *"from the bottom of the waistband"* (p. 8), so the
  // band stands above the measure and the drafted top edge is the waist itself: nothing
  // to add, where the English banded drafts subtract their band from the rise.
  //
  // All four chapters share one seat-seam builder, which is `blockPieces.ts`'s default;
  // three re-export it under their own name and the one-pleat chapter, where it was
  // argued, does not. They share the block's frame too, so the corner is the same
  // three named points in all four: the front-trouser-width line at the crotch line,
  // straight up that line, and out along the crotch line to the fork.
  { name: 'Müller 1 pleat', key: 'muller-one-pleat-trousers', family: 'muller', unit: 'cm', example: ONE_PLEAT_EXAMPLE_MEASURES, proportionate: true, band: 0,
    build: (m) => onePleat.draftOnePleatTrouserPieces(m), joins: onePleat, seatSeam: buildOnePleatSeatSeam, figures: ONE_PLEAT_SEAT_SEAM_FIGURES,
    corner: cornerAt('ftwCrotch', 'ftw', 'fork') },
  { name: 'Müller 2 pleat', key: 'muller-two-pleat-trousers', family: 'muller', unit: 'cm', example: TWO_PLEAT_EXAMPLE_MEASURES, proportionate: true, band: 0,
    build: (m) => twoPleat.draftTwoPleatTrouserPieces(m), joins: twoPleat, seatSeam: twoPleat.buildTwoPleatSeatSeam, figures: ONE_PLEAT_SEAT_SEAM_FIGURES,
    corner: cornerAt('ftwCrotch', 'ftw', 'fork') },
  { name: 'Müller dart', key: 'muller-dart-trousers', family: 'muller', unit: 'cm', example: DART_EXAMPLE_MEASURES, proportionate: true, band: 0,
    build: (m) => dart.draftDartTrouserPieces(m), joins: dart, seatSeam: dart.buildDartSeatSeam, figures: ONE_PLEAT_SEAT_SEAM_FIGURES,
    corner: cornerAt('ftwCrotch', 'ftw', 'fork') },
  { name: 'Müller no dart', key: 'muller-no-dart-trousers', family: 'muller', unit: 'cm', example: NO_DART_EXAMPLE_MEASURES, proportionate: true, band: 0,
    build: (m) => noDart.draftNoDartTrouserPieces(m), joins: noDart, seatSeam: noDart.buildNoDartSeatSeam, figures: ONE_PLEAT_SEAT_SEAM_FIGURES,
    corner: cornerAt('ftwCrotch', 'ftw', 'fork') },
];

const LAST_SEAT_SEAM = new WeakMap<Entry, { m: unknown; tuning: unknown; built: Built; seam: SeatSeam }>();

/**
 * A draft built and its seat seam drawn, for the measures and tuning in hand.
 *
 * The Compare page asks for this three times per draft per redraw — the seam, then the
 * fly knots and the crotch runs cut off it — and a plain top's seam solves its hump from
 * the book's hollow by bisection each time, so the last answer per draft is kept, keyed on
 * the measures and tuning objects themselves.
 */
export function seatSeamBuilt(e: Entry, m: any, tuning: SeamTuning = {}): { built: Built; seam: SeatSeam } {
  const last = LAST_SEAT_SEAM.get(e);
  if (last !== undefined && last.m === m && last.tuning === tuning) return last;
  const built = e.build(m) as Built;
  const seam = e.seatSeam(built.points, (e.joins as Joins).inseamEdges(built.points, built.seams), tuning);
  const next = { m, tuning, built, seam };
  LAST_SEAT_SEAM.set(e, next);
  return next;
}

/**
 * One draft's whole seat seam on one set of measures, **in inches**, in drafting space
 * (y up), with the fork at the origin and the fly waist on the +x side.
 *
 * Three things are normalized, and only these three:
 *
 * - **The fork goes to the origin.** It is the fixed point of the sewn transform — the
 *   topside's fork point and the underside's are the same stitch — so this registers
 *   every curve on the crotch line without deciding anything else about them.
 * - **Centimeters become inches**, once here instead of at every call site. A
 *   comparison needs one ruler and Müller's drafts are metric.
 * - **The run is mirrored if it comes out left-handed.** The German block is laid out
 *   the other way round from the English ones — its fork stands to the *right* of the
 *   front piece where CPG's stands to the left — so its seat seam runs fly-waist
 *   negative where the English drafts run it positive. A piece and its mirror image are
 *   the same piece to a tailor (both legs get cut), so the two layouts are turned to
 *   face the same way. Decided from the run's own end rather than from a per-book flag:
 *   a draft that changed its layout would follow, and a draft whose seat seam genuinely
 *   ran the other way would be a finding rather than a silent flip.
 */
export function seatSeamOf(e: Entry, m: any, tuning: SeamTuning = {}): Path {
  const { seam } = seatSeamBuilt(e, m, tuning);
  const k = e.unit === 'cm' ? 1 / CM_PER_IN : 1;
  // The seam is in sewn space, which is the topside's, so its fork is `topside.start`.
  const fork = seam.topside.start;
  const flyWaist = seam.topside.segments[seam.topside.segments.length - 1]?.to ?? fork;
  const hand = flyWaist.x < fork.x ? -1 : 1;
  return applyToPath(multiply(fromScale(hand * k, k), fromTranslate(-fork.x, -fork.y)), wholeSeatSeam(seam));
}

/**
 * The trade's depth check, run on one draft: from the crotch corner, along the
 * diagonal that halves it, to where each half of the seat seam crosses. Both are
 * measured in **draft space**, where the underside is drawn over the topside's frame —
 * the superimposed pieces the tailor measures on. In the draft's own units.
 *
 * The check exists because the drafts' crotch curves kept coming out shallow and the
 * tailor caught every one by making exactly this measurement (*"diagonally from 5 it
 * is currently [2½] but it should be 1 3/8"*). A run that satisfies its stated points
 * and both end bearings can still stand far off the corner; this is the number that
 * says so at draft time. `null` for a half the diagonal never meets.
 */
export function crotchDiagonals(
  e: Entry,
  m: any,
  tuning: SeamTuning = {},
): { fly: number | null; seat: number | null } {
  const { built, seam } = seatSeamBuilt(e, m, tuning);
  const { corner, up, alongFork } = e.corner(built.points);
  const bis = normalize(add(normalize(dir(corner, up)), normalize(dir(corner, alongFork))));
  const depthOn = (path: Path): number | null => {
    const hit = rayMeetsPolyline(corner, bis, flatten(path));
    return hit === null ? null : dist(corner, hit);
  };
  // The topside is in sewn space, which is its own draft space; the underside comes
  // back from the builder already returned to draft space, which is where it overlays
  // the topside. So both halves are measured as the book draws them, no transform.
  return {
    fly: depthOn(seam.topside),
    seat: depthOn(seam.underside),
  };
}
