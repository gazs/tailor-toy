/**
 * Assembling a Müller block draft's points into two finished pattern pieces,
 * its annotations, and its `DraftModule` — the shared half; `block.ts` has
 * the split's argument.
 *
 * Written once for all four drafts because it *was* four near-verbatim
 * copies: every seam here is the block's, argued on the one-pleat draft —
 * the net-zero allowances, the pinned crossings, the derived fork bearing —
 * and re-earned by each sibling saying the same words. What a chapter can
 * change comes in through `MullerBlockConfig`:
 *
 * - **the dart intakes** the back waist edge opens (every chapter restates
 *   them);
 * - **the front top edge**, only when the diagram cuts something into it —
 *   the dart draft's mouth; everyone else gets the block's unbroken sweep,
 *   pinned square to the C.F. ("finally draw the waistline curve
 *   perpendicular to the centre front" — every chapter's own instruction)
 *   and dying out flat at the side corner;
 * - **the seat seam builder**, should a chapter's artwork ever earn a
 *   correction of its own — until then `onePleatSeatSeam.ts` is the block's,
 *   its constants read from the book's only exactly-drawn curve evidence;
 * - **the annotation extras** — pleat markings, a front dart's centre line —
 *   over the block's shared construction lines.
 *
 * Everything is computed in drafting space (y up, **cm**) and flipped once at
 * the end. Everything is **net**: Müller drafts carry no seam allowance, so
 * every stretch is `by: 0` — a zero recorded as a zero, not an omission.
 */

import { fitThrough } from '../../geom/fit';
import { reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { dist, normalize, scale, sub } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import type { Annotation } from '../../model/types';
import type { MullerMeasures } from '../mullerMeasures';
import { validateMuller } from '../mullerMeasures';
import { cutLine, sewingLinesOf, type AllowedRing } from '../allowances';
import { buildAnnotations, type FoldSpec } from '../annotations';
import { buildRun, endTangent, runFrom, type SeamRun } from '../seams';
import { joinSides, sewnFlat, squareAcross, type JoinEdges, type Joins } from '../joins';
import { crossingDirections, TOPSIDE_WAIST_GIVE_DEG } from '../waistline';
import {
  copy,
  dartMouth as mouthOf,
  flipOutline,
  flipRing,
  type DraftedPieces as DraftedPiecesOf,
  type DraftedSeams as DraftedSeamsOf,
} from '../pieces';
import { trouserJoinGeometry, type SideSeamRuns as SideSeamRunsOf, type TrouserJoinGeometry } from '../trouserPieces';
import { trouserJoins } from '../trouserModule';
import type { DraftModule } from '../registry';
import type { SeamTuning, SeatSeam } from '../seatSeam';
import { buildOnePleatSeatSeam, type MullerSeatSeamPoints } from './onePleatSeatSeam';
import type { MullerBlockPointId, MullerBlockPoints } from './block';

export type MullerBlockSeams = DraftedSeamsOf<MullerBlockPointId>;
export type MullerBlockPieces = DraftedPiecesOf<MullerBlockPointId>;
export type MullerBlockSideSeamRuns = SideSeamRunsOf<MullerBlockPointId>;

/** Net, everywhere — the one figure the whole assembly needs. */
const NET = 0;

/** What a chapter decides; everything else is the block's. */
export interface MullerBlockConfig<P extends MullerBlockPoints> {
  /** Registry key, `muller-<draft>-trousers`. */
  readonly key: string;
  /** The picker name, e.g. 'One-Pleat Trousers'. */
  readonly name: string;
  /** Where in the book, e.g. 'Basic Block: Trousers with 1 Pleat, pp. 13–20'. */
  readonly at: string;
  /** The chapter's completed-block figure page, for `DraftSource.plate`. */
  readonly plate: string;
  /** The one-line note under the picker entry. */
  readonly note: string;
  /** Chapter-specific hint overrides for the measures panel. */
  readonly hints?: { readonly hem?: string; readonly sideLength?: string };
  /** The chapter's size-50 chart. */
  readonly exampleMeasures: MullerMeasures;
  /** The chapter's point table, resolved. */
  readonly draft: (m: MullerMeasures) => { points: P };
  /** The printed table's descriptions — `describePoints` over the chapter's defs. */
  readonly describe: (m: MullerMeasures) => ReturnType<DraftModule<MullerMeasures>['points']>;
  /** The two back darts' intakes (the tips are the table's points). */
  readonly darts: { readonly smallIntake: number; readonly largeIntake: number };
  /** The chapter's annotation extras over the block's shared lists. */
  readonly annotations: MullerBlockAnnotationSpec<keyof P & string>;
  /** Override only when the diagram cuts something into the front waist edge. */
  readonly topEdge?: (p: P) => Path;
  /** Override only when a chapter's artwork earns a seat-seam correction of its own. */
  readonly seatSeam?: (p: MullerSeatSeamPoints, inseams: JoinEdges, tuning?: SeamTuning) => SeatSeam;
}

/** Everything a draft's pieces file exports, built from the config. */
export interface MullerBlockAssembly<P extends MullerBlockPoints> extends TrouserJoinGeometry<MullerBlockPointId> {
  readonly draftPieces: (m?: MullerMeasures) => MullerBlockPieces;
  readonly annotations: (p: P) => Annotation[];
  readonly seatSeam: (p: MullerSeatSeamPoints, inseams: JoinEdges, tuning?: SeamTuning) => SeatSeam;
  readonly module: DraftModule<MullerMeasures>;
}

export function mullerBlockAssembly<P extends MullerBlockPoints>(cfg: MullerBlockConfig<P>): MullerBlockAssembly<P> {
  const seatSeam = cfg.seatSeam ?? buildOnePleatSeatSeam;
  const topEdge: (p: P) => Path = cfg.topEdge ?? unbrokenTopEdge;
  const annotations = mullerBlockAnnotations<P>(cfg.annotations);

  function draftPieces(m: MullerMeasures = cfg.exampleMeasures): MullerBlockPieces {
    const p = cfg.draft(m).points;

    // Side seams first, because the back's waist edge is pinned to the direction
    // the waistline crosses the side-seam join; then the inseams, because the
    // seat seam crosses them square at the forks.
    const sides: MullerBlockSideSeamRuns = {
      topside: frontSideSeam(p),
      underside: backSideSeam(p),
    };

    const seams: MullerBlockSeams = {
      'topside side seam': sides.topside,
      'topside inseam': frontInseam(p),
      'underside side seam': sides.underside,
      'underside inseam': backInseam(p),
    };

    const seat = seatSeam(p, joins.inseamEdges(p, seams));
    const topside = topsideOutline(p, seams, seat.topside);
    const underside = undersideOutline(p, seams, sides, seat.underside);

    return {
      pieces: [
        makePiece(flipOutline(cutLine(topside)), { label: 'topside' }),
        makePiece(flipOutline(cutLine(underside)), { label: 'underside' }),
      ],
      rings: { topside: flipRing(topside), underside: flipRing(underside) },
      annotations: annotations(p),
      points: p,
      seams,
    };
  }

  /**
   * The front (topside): waist edge from the C.F. to the raised side corner,
   * side seam down, hem across, inseam up to the fork, then the fly home.
   */
  function topsideOutline(p: P, seams: MullerBlockSeams, seatRun: Path): AllowedRing {
    return {
      start: copy(p['cfWaist']),
      stretches: [
        { segments: topEdge(p).segments, by: NET },
        { segments: seams['topside side seam']!.segments, by: NET },
        { segments: [{ kind: 'line', to: copy(p['hemInseam']) }], by: NET },
        { segments: seams['topside inseam']!.segments, by: NET },
        // fork -> cfCrotch -> cfWaist: the front rise, half of the master curve.
        { segments: seatRun.segments, by: NET },
      ],
    };
  }

  /**
   * The back (underside): waist edge from the centre back to the side corner
   * with both darts cut into it, side seam down, hem, inseam up to the back
   * fork, then the seat seam home.
   */
  function undersideOutline(p: P, seams: MullerBlockSeams, sides: MullerBlockSideSeamRuns, seatRun: Path): AllowedRing {
    return {
      start: copy(p['bCbTop']),
      stretches: [
        { segments: undersideWaistEdge(p, sides).segments, by: NET },
        { segments: sides.underside.segments, by: NET },
        { segments: [{ kind: 'line', to: copy(p['bHemInseam']) }], by: NET },
        { segments: seams['underside inseam']!.segments, by: NET },
        // bFork -> bBcw -> bCbTop: the seat seam, walked the way this ring runs.
        { segments: reverseRun(seatRun).segments, by: NET },
      ],
    };
  }

  /**
   * The back waist edge, centre back to the side corner, with both darts cut
   * in — pinned square to the C.B. at one end (every chapter's "check if the
   * angle at the centre back is almost perpendicular", closed here by
   * construction, the seat seam being a mirror join), dart mouths on the
   * straight construction line, and pinned at the side corner to carry the
   * waistline continuously across the side seam into the front's top edge.
   */
  function undersideWaistEdge(p: P, sides: MullerBlockSideSeamRuns): Path {
    const [bigCb, bigSide] = mouthOf(
      { from: p['dartBigCentre'], to: p['dartBigTip'] },
      p['dartBigCentre'],
      cfg.darts.largeIntake,
      p['bCbTop'],
    );
    const [smallCb, smallSide] = mouthOf(
      { from: p['dartSmallCentre'], to: p['dartSmallTip'] },
      p['dartSmallCentre'],
      cfg.darts.smallIntake,
      p['bCbTop'],
    );

    const alongWaist = normalize(sub(p['bWaistMark'], p['bCbTop']));

    // Square off the centre back, on the side the waist runs.
    const offCb = squareAcross(sub(p['bBcw'], p['bCbTop']), sub(p['bWaistMark'], p['bCbTop']));
    const cbSweep = fitThrough([copy(p['bCbTop']), copy(bigCb)], {
      startTangent: scale(offCb, dist(p['bCbTop'], bigCb)),
      endTangent: scale(alongWaist, dist(p['bCbTop'], bigCb)),
    });

    // The crossing direction at the side seam, so the waistline is continuous
    // into the front's top edge once the side seam is closed.
    const join = joinSides(sideSeamEdgesFrom(p, sides));
    const { leaving } = crossingDirections(
      sewnFlat(join.onto, join.moving),
      endTangent(p['cfWaist'], topEdge(p).segments),
      sub(p['bCbTop'], p['bWaistMark']),
      TOPSIDE_WAIST_GIVE_DEG,
    );
    const span = dist(smallSide, p['bWaistMark']);
    const sideSweep = fitThrough([copy(smallSide), copy(p['bWaistMark'])], {
      startTangent: scale(alongWaist, span),
      // Negated: `leaving` is how the edge sets off from the corner travelling
      // round the garment, and this run reaches the corner from the other side.
      endTangent: scale(leaving, -span),
    });

    return {
      start: copy(p['bCbTop']),
      segments: [
        ...cbSweep,
        // The larger dart, open at the edge: down one side to the tip, back up.
        { kind: 'line', to: copy(p['dartBigTip']) },
        { kind: 'line', to: copy(bigSide) },
        // Straight along the construction line to the smaller dart.
        { kind: 'line', to: copy(smallCb) },
        { kind: 'line', to: copy(p['dartSmallTip']) },
        { kind: 'line', to: copy(smallSide) },
        ...sideSweep,
      ],
    };
  }

  /**
   * Each piece's side seam, walked from its waist corner down the leg. Named
   * because `undersideWaistEdge` needs this join while the seams record is
   * still being built.
   */
  function sideSeamEdgesFrom(p: MullerBlockPoints, runs: MullerBlockSideSeamRuns): JoinEdges {
    return {
      onto: runFrom(p, runs.topside, 'waistSideRaised'),
      moving: runFrom(p, runs.underside, 'bWaistMark'),
    };
  }

  /**
   * The four joins, derived from what the draft decides — the same shape on
   * all four: seat seam sewn right up to bCbTop (no fishtail) and crossed
   * square, fly crossed square because the book orders it, forks at
   * fork/bFork, side corners at waistSideRaised/bWaistMark. The joins'
   * points records always descend from `cfg.draft`, so the narrowing to P
   * inside the spec is truthful.
   */
  const joins = trouserJoinGeometry<MullerBlockPointId>({
    topEdge: (p) => topEdge(p as P),
    waistEdge: (p, seams) =>
      undersideWaistEdge(p as P, { topside: seams['topside side seam']!, underside: seams['underside side seam']! }),
    inseamForks: { topside: 'fork', underside: 'bFork' },
    sideSeamEdges: sideSeamEdgesFrom,
    seatSeam,
  });

  const module: DraftModule<MullerMeasures> = {
    key: cfg.key,
    name: cfg.name,
    source: {
      book: 'muller',
      bookTitle: 'M. Müller & Sohn, Fundamentals Menswear',
      at: cfg.at,
      plate: cfg.plate,
    },
    note: cfg.note,
    units: 'cm',
    // Müller's own field set — the same five body measures on every chart,
    // in the order the chart lists them.
    fields: [
      { key: 'waistband', label: 'Waistband girth', hint: 'Wbg — around 3 cm above the hipbone, or the finished waistband. Not the waist girth' },
      { key: 'hip', label: 'Hip girth', hint: 'Hg — horizontally over the widest part of the hip. The auxiliary widths derive from a quarter of this' },
      { key: 'hem', label: 'Hem width', hint: cfg.hints?.hem ?? 'Hw — the finished hem, by style and preference' },
      { key: 'sideLength', label: 'Side length', hint: cfg.hints?.sideLength ?? 'Sl — bottom of the waistband to the top of the sole. Less the inseam, this gives the body rise' },
      { key: 'inseam', label: 'Inseam', hint: 'Is — crotch to the top of the sole' },
    ],
    exampleMeasures: cfg.exampleMeasures,
    validate: validateMuller,
    draft: (m) => {
      const { pieces, annotations: marks, rings } = draftPieces(m);
      return { pieces, annotations: marks, sewingLines: sewingLinesOf(rings) };
    },
    skeleton: (m) => annotations(cfg.draft(m).points),
    points: cfg.describe,
    joins: (m): Joins => {
      const { points, seams } = draftPieces(m);
      return trouserJoins(
        {
          inseam: {
            sides: joinSides(joins.inseamEdges(points, seams)),
            toward: points['waistSideRaised'],
          },
          sideSeam: {
            sides: joins.sideSeamJoinSides(points, seams),
            toward: points['cfWaist'],
            crossing: joins.waistCrossingEdges(points, seams),
          },
          // The waistline crosses the fly square because the book orders it so:
          // "draw the waistline curve perpendicular to the centre front".
          flySeam: { sides: joins.flySeamJoinSides(points, seams), toward: points['waistSideRaised'] },
          // No fishtail: the seat seam is sewn to the top of the centre back and
          // the waistline crosses it, pinned square in the waist edge.
          seatSeam: { sides: joins.seatSeamJoinSides(points, seams), toward: points['bWaistMark'] },
        },
        NET,
      );
    },
  };

  return { draftPieces, annotations, seatSeam, module, ...joins };
}

// ---------------------------------------------------------------------------
// The block's seams — each the same drawn run in every chapter.
// ---------------------------------------------------------------------------

/**
 * The block's front waist edge, C.F. corner to the raised side corner — one
 * unbroken sweep, pinned square to a C.F. that leans (which is why the sweep
 * needs its tiny S), dying out flat at the side corner. Pleats are folds
 * marked on this edge, not cuts into it; only the dart draft overrides.
 */
function unbrokenTopEdge(p: MullerBlockPoints): Path {
  const run = buildRun(p, 'cfWaist', [
    {
      kind: 'curve',
      to: 'waistSideRaised',
      shape: [
        { kind: 'tangent', end: 'start', dir: squareAcross(sub(p['cfHip'], p['cfWaist']), sub(p['waistSideRaised'], p['cfWaist'])) },
        { kind: 'flat', end: 'end' },
      ],
      opts: { allowInflection: true },
    },
  ]);
  return { start: copy(p['cfWaist']), segments: run.segments };
}

/**
 * The front side seam, raised waist corner to the hem: hip curve to the
 * midpoint ("draw the hip curve from the midpoint between crotch line and
 * hipline to the raised waistline"), on down past the knee taper, settling
 * onto the vertical cuff stand for the last ~4 cm.
 */
function frontSideSeam(p: MullerBlockPoints): SeamRun<MullerBlockPointId> {
  return buildRun(p, 'waistSideRaised', [
    {
      kind: 'curve',
      to: 'hipMid',
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: sub(p['kneeSide'], p['hipMid']) }],
    },
    {
      kind: 'curve',
      to: 'kneeSide',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: sub(p['cuffSide'], p['kneeSide']) }],
      opts: { allowInflection: true },
    },
    {
      kind: 'curve',
      to: 'cuffSide',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } }],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'hemSide' },
  ]);
}

/**
 * The back side seam, waist corner to hem — "starting from the knee line,
 * draw the sideseam first slightly hollow and then curved over the hipline
 * upwards to the marked point at the waistline", walked from the top down,
 * through the ½ Tbtw point on the hipline (the one-pleat's reading of the
 * same drawn run, corroborated there by the book's own verification line).
 */
function backSideSeam(p: MullerBlockPoints): SeamRun<MullerBlockPointId> {
  return buildRun(p, 'bWaistMark', [
    {
      kind: 'curve',
      to: 'bTbtwSide',
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: sub(p['bKneeSide'], p['bTbtwSide']) }],
    },
    {
      kind: 'curve',
      to: 'bKneeSide',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: sub(p['bCuffSide'], p['bKneeSide']) }],
      opts: { allowInflection: true },
    },
    {
      kind: 'curve',
      to: 'bCuffSide',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: { x: 0, y: -1 } }],
      opts: { allowInflection: true },
    },
    { kind: 'line', to: 'bHemSide' },
  ]);
}

/**
 * The front inseam, hem corner up to the fork: vertical up the cuff stand, up
 * to the knee, then "slightly hollow from the crotch to the knee line" —
 * arriving flat at the fork so the seat seam can cross it square.
 */
function frontInseam(p: MullerBlockPoints): SeamRun<MullerBlockPointId> {
  return buildRun(p, 'hemInseam', [
    { kind: 'line', to: 'cuffInseam' },
    {
      kind: 'curve',
      to: 'kneeInseam',
      shape: [{ kind: 'tangent', end: 'start', dir: { x: 0, y: 1 } }, { kind: 'flat', end: 'end' }],
    },
    {
      kind: 'curve',
      to: 'fork',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }],
    },
  ]);
}

/** The back inseam — "draw the inseam in a gentle curve from the knee line to the marked crotch point". */
function backInseam(p: MullerBlockPoints): SeamRun<MullerBlockPointId> {
  return buildRun(p, 'bHemInseam', [
    { kind: 'line', to: 'bCuffInseam' },
    {
      kind: 'curve',
      to: 'bKneeInseam',
      shape: [{ kind: 'tangent', end: 'start', dir: { x: 0, y: 1 } }, { kind: 'flat', end: 'end' }],
    },
    {
      kind: 'curve',
      to: 'bFork',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }],
    },
  ]);
}

// ---------------------------------------------------------------------------
// Annotations — the block's construction lines once, the chapter's extras in.
// ---------------------------------------------------------------------------

/** A chapter's annotation extras over the block's shared lists. */
export interface MullerBlockAnnotationSpec<Id extends string> {
  /**
   * The waistline's and front-width-line's top corner: 'cfWaist' where the
   * chapter's C.F. ends at the perpendicular's top (the pleat drafts),
   * 'ftwWaist' where it is tapered inside it (the dart and no-dart drafts).
   */
  readonly waistTopCorner: Id;
  /** The chapter's own labelled points beyond the block's (pleat edges, a front dart tip). */
  readonly extraLabelled?: readonly Id[];
  /** The chapter's own sweep lines (a front dart's centre line). */
  readonly extraSweeps?: readonly (readonly [Id, Id])[];
  /** Pleat markings, `FoldSpec`'s `pleat` kind — mouth ids and the drawn mark depth. */
  readonly folds?: readonly FoldSpec<Id>[];
}

/** The block's labelled points — every load-bearing one all four drafts share. */
const BLOCK_LABELLED: readonly MullerBlockPointId[] = [
  'A', 'hipMid', 'ftw', 'cfWaist', 'fcw', 'fork',
  'creaseWaist', 'hemSide', 'hemInseam', 'kneeSide', 'kneeInseam',
  'fcwHalf', 'cfHip', 'cfCrotch',
  'waistSideRaised',
  'bCreaseHip', 'bKneeSide', 'bKneeInseam', 'bHemSide', 'bHemInseam',
  'bCbRaised', 'bTbtwSide', 'bTbtwCrotch', 'bBcw',
  'Pp', 'bWaistSide', 'bFork', 'bCbTop', 'bWaistMark',
  'dartSmallTip', 'dartBigTip',
];

function mullerBlockAnnotations<P extends MullerBlockPoints>(
  spec: MullerBlockAnnotationSpec<keyof P & string>,
): (points: P) => Annotation[] {
  type Id = keyof P & string;
  // The shared lists are block ids; a draft's Id is always a superset of the
  // block's union (its record extends MullerBlockPoints), so the widening is
  // truthful — TypeScript just cannot state a superset constraint.
  const shared = (ids: readonly MullerBlockPointId[]) => ids as readonly Id[];
  const top = spec.waistTopCorner;

  const labelled: readonly Id[] = [...shared(BLOCK_LABELLED), ...(spec.extraLabelled ?? [])];

  // Construction lines: the squared horizontals (extended to the back
  // pattern's widths, the back being drafted on the traced front), the
  // verticals, and the creaselines.
  const guides: readonly (readonly [Id, Id])[] = [
    // Horizontals, top to bottom.
    [shared(['waist'])[0]!, top], // the waistline
    ...shared2([
      ['bTbtwSide', 'bTbtwCrotch'], // the hipline, extended across the back span
      ['hip', 'fcw'], // …and the front's own stretch of it
      ['crotch', 'fork'], // the crotch line
      ['knee', 'bKneeInseam'], // the knee line
      ['A', 'bHemInseam'], // the hemline
      // Verticals.
      ['A', 'waist'], // the main construction line, at the side seam
    ]),
    [shared(['ftwCrotch'])[0]!, top], // the front width line, squared through Ftw
    ...shared2([
      ['creaseHem', 'creaseWaist'], // the front creaseline = grainline
      ['Pp', 'bCreaseHip'], // the back creaseline, relocated right
    ]),
  ];

  // Working lines drawn with role 'sweep': the guidelines the seams are drawn
  // against, the transfers, the centre back, and the darts.
  const sweeps: readonly (readonly [Id, Id])[] = [
    ...shared2([
      ['hemSideGuide', 'hipMid'], // the front sideseam guideline
      ['hemInseamGuide', 'fork'], // the front inseam guideline
      ['fcwHalf', 'fork'], // the crotch mitre: ½ Fcw up the perpendicular, slanted to the fork
      ['cfWaist', 'cfCrotch'], // the centre front, leaning over the rise by the chapter's taper
      ['bCbRaised', 'bBcw'], // the back slant guideline — Müller's seat angle line
      ['bBcw', 'bCbTop'], // the centre back, squared up from it
      ['bKneeSide', 'bTbtwSide'], // the back sideseam guideline…
      ['bKneeInseam', 'bTbtwCrotch'], // …and the back inseam guideline, which carries the fork transfer
      ['Pp', 'bWaistSide'], // the radius the centre-back height is measured from…
      ['Pp', 'bCbTop'], // …and where the height transfer lands it on the centre back
      ['dartSmallCentre', 'dartSmallTip'], // the two back waist darts
      ['dartBigCentre', 'dartBigTip'],
    ]),
    ...(spec.extraSweeps ?? []),
  ];

  function shared2(pairs: readonly (readonly [MullerBlockPointId, MullerBlockPointId])[]): readonly (readonly [Id, Id])[] {
    return pairs as readonly (readonly [Id, Id])[];
  }

  return (points) =>
    // P's extra keys beyond the block's are still Points in every draft; the
    // record cast is the same superset widening as `shared` above.
    buildAnnotations<Id>(points as unknown as Record<Id, Point>, {
      labelled,
      guides,
      sweeps,
      ...(spec.folds === undefined ? {} : { folds: spec.folds }),
    });
}
