/**
 * The Müller two-piece sleeve's two pieces — the **upper sleeve** and the **under
 * sleeve** — and the edges they are cut on.
 *
 * ---------------------------------------------------------------------------
 * DRAFTED ONE OVER THE OTHER, ON SHARED LINES
 * ---------------------------------------------------------------------------
 * As this book draws every two-piece sleeve and as MTOC draws its own: the two
 * halves sit on the same frame, sharing the **back sleeve fold** below the elbow
 * and the **hem**, and differing everywhere above it —
 *
 * - the **forearm seam**, which is the front sleeve fold displaced 2 cm outward
 *   for the upper and 2 cm inward for the under (*"measure 2 cm from the front
 *   sleeve fold to the outside and inside"*), so the under sleeve is 4 cm the
 *   narrower;
 * - the **cap**: the upper's runs over the shoulder point, the under's is the
 *   shallow *"lower sleeve line"*;
 * - the **hindarm above the elbow**, which starts at a different corner on each
 *   half — `capBack` for the upper, `underCapBack` for the under, 6.4 cm apart
 *   here against fig. 6's 6.2 — and carries its own bow. The two come out within
 *   1.4 mm of each other over 60 cm, which is what lets the seam close, and is the
 *   check worth making when either bow moves. Neither bow can pull that gap about:
 *   it is the two chords', and so the coat's armhole's.
 *
 * Step 6 is the one instruction that ties the two caps: *"Copy the lower sleeve
 * line, mirror it and transfer it outward to the front sleeve seam."* — the upper
 * sleeve's cap picks up the under's shape below the notch, which is why both caps
 * reach down to the biceps line and end 4 cm apart.
 *
 * ---------------------------------------------------------------------------
 * NET, AND THE CAP IS "AS SHOWN"
 * ---------------------------------------------------------------------------
 * Every edge carries `by: NET`, like every Müller draft. And every curve below is
 * argued rather than printed — the three that could not be argued are declared as
 * figures in `twoPieceSleeve.ts` and swept against the plate.
 */

import { edgeLength } from '../../geom/arclen';
import type { Path, Point, Segment } from '../../geom/types';
import { makePiece } from '../../model/scene';
import type { Annotation, Piece } from '../../model/types';
import { cutLine, type AllowedRing } from '../allowances';
import { tuned, type SeamTuning } from '../figures';
import { copy, flipOutline, flipRing } from '../pieces';
import { buildRun, type SeamRun } from '../seams';
import { draftMullerSleeveAnnotations } from './twoPieceSleeveAnnotations';
import { lowerSleeveLineFromFigure, upperCapFromFigure } from './twoPieceSleeveCap';
import { MULLER_JACKET_EXAMPLE_MEASURES, type MullerJacketMeasures } from './basicJacket';
import {
  HINDARM_BOW,
  UNDER_HINDARM_BOW,
  draftMullerSleeve,
  type MullerSleeveDerived,
  type MullerSleevePointId,
  type MullerSleevePoints,
} from './twoPieceSleeve';

type Id = MullerSleevePointId;

/** Every edge, both halves. Müller drafts net. */
const NET = 0;

/**
 * The **upper sleeve's cap**, forearm corner → notch → over S → back corner —
 * **the drawing's own line**, deformed onto this draft's points.
 *
 * Step 5 says only *"Draw the sleeve cap line … as shown in the illustration"*, and
 * the illustration is vector: `twoPieceSleeveCap.ts` has what came off it and what
 * that settled. Four things it settles that ink could only be guessed at — the cap
 * passes *through* S rather than over it, its crown is back of S, it runs 0.22 below
 * the first third rather than through it, and it is hollow below the notch rather
 * than straight.
 *
 * FAN and slantHalf stay what they were: the cap is a mark *on* the cap and the run
 * is dead straight from it up to the halfway point of the slanted front guideline —
 * fig. 5's *"along line up to 1/2"*. Both are anchors, so both are still exact.
 */
export function upperCap(p: MullerSleevePoints): Path {
  return upperCapFromFigure((id) => p[id]);
}

/**
 * The **under sleeve's cap** — the book's *"lower sleeve line"*, forearm corner →
 * its own back corner — **the drawing's own line**, like the upper cap above it.
 *
 * It ends at `underCapBack` and **not** at the upper sleeve's `capBack`: fig. 6
 * draws the under sleeve's back corner on the squared horizontal's left-hand end,
 * 6.4 cm forward of the upper's here, with its own hindarm running down from
 * there.
 *
 * A clothoid between the same two corners came out symmetric where the drawing is
 * deepest at 36 % of the run, and the two were 0.65 cm apart at the worst of it.
 * `twoPieceSleeveCap.ts` has the run and the one distortion it carries.
 */
export function lowerSleeveLine(p: MullerSleevePoints): Path {
  return lowerSleeveLineFromFigure((id) => p[id]);
}

/**
 * A **hindarm seam**, back corner → elbow → hem.
 *
 * *"Draw the back sleeve fold from this point to the hem"* is the straight run
 * below the elbow, where the two halves share one line, and *"Draw guidelines for
 * the upper sleeve seam from the elbow line to the sleeve cap"* plus *"Draw the
 * upper sleeve seams slightly curved as shown"* is the stretch above it. Above
 * the elbow the halves are separate edges, off separate corners and with separate
 * bows, both guessed.
 */
export function hindarm(p: MullerSleevePoints, half: 'upper' | 'under', t?: SeamTuning): SeamRun<Id> {
  const from = half === 'upper' ? 'capBack' : 'underCapBack';
  const bow = tuned(half === 'upper' ? HINDARM_BOW : UNDER_HINDARM_BOW, t);
  return buildRun(p, from, [
    bow === 0
      ? { kind: 'line', to: 'backFoldElbow' }
      : {
          kind: 'curve',
          to: 'backFoldElbow',
          // Bowed away from the sleeve's own middle — the elbow's round, which is what
          // the hollow on the forearm side is paid for with.
          shape: [{ kind: 'depth', by: bow, toward: awayFromFold(p) }, { kind: 'flat', end: 'end' }],
        },
    { kind: 'line', to: 'backFoldHem' },
  ]);
}

/** A landmark well behind the sleeve, so the hindarm's bow is named by a side rather than by a sign. */
function awayFromFold(p: MullerSleevePoints): Point {
  return { x: p.backFoldElbow.x * 2, y: p.backFoldElbow.y };
}

/**
 * The hem, hindarm corner → forearm corner. *"Draw the sleeve hem slightly curved
 * to the sleeve seam."*
 *
 * Drawn straight. The book asks for a slight curve and gives no figure, and the
 * two ends are 3 cm apart in height by construction — the front and back sleeve
 * lengths — so the slope is the book's and only the curve is not. Listed.
 */
export function hem(p: MullerSleevePoints, to: 'upperFrontHem' | 'underFrontHem'): SeamRun<Id> {
  return buildRun(p, 'backFoldHem', [{ kind: 'line', to }]);
}

/** A forearm seam, hem → elbow → cap. The front sleeve fold's own bend, carried 2 cm out or in. */
export function forearm(p: MullerSleevePoints, half: 'upper' | 'under'): SeamRun<Id> {
  return half === 'upper'
    ? buildRun(p, 'upperFrontHem', [{ kind: 'line', to: 'upperFrontElbow' }, { kind: 'line', to: 'upperFrontTop' }])
    : buildRun(p, 'underFrontHem', [{ kind: 'line', to: 'underFrontElbow' }, { kind: 'line', to: 'underFrontTop' }]);
}

export interface DraftedMullerSleevePieces {
  readonly pieces: Piece[];
  readonly annotations: Annotation[];
  readonly points: MullerSleevePoints;
  readonly d: MullerSleeveDerived;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly edges: Readonly<Record<string, Path>>;
}

export function draftMullerSleevePieces(
  m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES,
  tuning?: SeamTuning,
): DraftedMullerSleevePieces {
  const { points: p, d } = draftMullerSleeve(m, tuning);

  const edges: Record<string, Path> = {
    'upper sleeve cap': upperCap(p),
    'lower sleeve line': lowerSleeveLine(p),
    'upper sleeve hindarm': asPath(hindarm(p, 'upper', tuning), p.capBack),
    'under sleeve hindarm': asPath(hindarm(p, 'under', tuning), p.underCapBack),
    'upper sleeve hem': asPath(hem(p, 'upperFrontHem'), p.backFoldHem),
    'under sleeve hem': asPath(hem(p, 'underFrontHem'), p.backFoldHem),
    'upper sleeve forearm': asPath(forearm(p, 'upper'), p.upperFrontHem),
    'under sleeve forearm': asPath(forearm(p, 'under'), p.underFrontHem),
  };

  const upper: AllowedRing = {
    start: copy(p.upperFrontTop),
    stretches: [
      { segments: edges['upper sleeve cap']!.segments, by: NET },
      { segments: edges['upper sleeve hindarm']!.segments, by: NET },
      { segments: edges['upper sleeve hem']!.segments, by: NET },
      { segments: edges['upper sleeve forearm']!.segments, by: NET },
    ],
  };
  const under: AllowedRing = {
    start: copy(p.underFrontTop),
    stretches: [
      { segments: edges['lower sleeve line']!.segments, by: NET },
      { segments: edges['under sleeve hindarm']!.segments, by: NET },
      { segments: edges['under sleeve hem']!.segments, by: NET },
      { segments: edges['under sleeve forearm']!.segments, by: NET },
    ],
  };

  return {
    pieces: [
      makePiece(flipOutline(cutLine(upper)), { label: 'topsleeve' }),
      makePiece(flipOutline(cutLine(under)), { label: 'undersleeve' }),
    ],
    rings: { 'topsleeve': flipRing(upper), 'undersleeve': flipRing(under) },
    annotations: draftMullerSleeveAnnotations(p),
    points: p,
    d,
    edges,
  };
}

/**
 * The cap's ease over the armhole it goes into — the book's own final check on
 * the next page: *"Verify the sleeve cap ease. It should amount to 5 - 8 % for
 * industrial manufacturing"* (p. 95).
 *
 * Measured as the two cap lines together against the coat's armhole circumference.
 */
export function mullerSleeveCapEase(
  m: MullerJacketMeasures = MULLER_JACKET_EXAMPLE_MEASURES,
): { cap: number; armhole: number; easePercent: number } {
  const { edges, d } = draftMullerSleevePieces(m);
  const cap = edgeLength(edges['upper sleeve cap']!) + edgeLength(edges['lower sleeve line']!);
  return {
    cap,
    armhole: d.armholeCircumference,
    easePercent: ((cap - d.armholeCircumference) / d.armholeCircumference) * 100,
  };
}

/** A `SeamRun`'s segments, with the start point it was built from, as a `Path`. */
export function asPath(run: { segments: Segment[] }, start: Point): Path {
  return { start: { ...start }, segments: [...run.segments] };
}
