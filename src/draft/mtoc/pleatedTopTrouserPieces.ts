/**
 * Assembling MTOC Diagram 3's points into finished pattern pieces.
 *
 * Same approach as `plainTopTrouserPieces.ts` — see that file's header, and
 * `trouserPieces.ts`'s for where the line falls between what is true of every
 * trouser and what is this diagram's. Three pieces here, not two: topside,
 * underside, and the **waistband**, which this book drafts pointwise (its own
 * 0–5) where CPG Diagram 3's is a plain strip.
 *
 * What is this draft's own, against the plain-top it varies:
 *
 * - **Permanent turn-ups.** Both leg edges fold back below the bottom line —
 *   `trouserPieces.ts#turnUp`, the same 1¾ + 1¾ + 1in as CPG's two turn-up
 *   drafts. No military hem: the plain-top's hollowed/rounded bottom has no
 *   counterpart here, and the bottom edge of each piece is the fold itself.
 * - **The pleats are folds, not cuts.** C, D and the rear pleat's edges sit *on*
 *   the topside's top edge and take nothing out of it — exactly CPG Diagram 3's
 *   treatment of its 15–18.
 * - **The dart is open at the edge**, mouth ½in at H, closing toward 3 — see
 *   `dartMouth` for the reading, which is on the tailor's question list.
 *
 * The seat seam is not built here: `pleatedTopSeatSeam.ts` builds it as one curve
 * across both pieces so it stays continuous when they are sewn.
 */

import { englishSeams } from '../englishSeams';
import { bbox, reverseRun } from '../../geom/path';
import { BAND_BEND_HANDLES } from '../waistband';
import { fitThrough } from '../../geom/fit';
import { applyToPath, fromTranslate } from '../../geom/mat';
import type { Path, Point } from '../../geom/types';
import { dist, normalize, scale, sub } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import type { OffsetStretch } from '../../geom/offset';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import { runFrom } from '../seams';
import type { SeamFigure, SeamTuning } from '../seatSeam';
import { placeStick, type StickId } from '../curveStick';
import { joinSides, sewnFlat, type JoinEdges } from '../joins';
import { crossingDirections, TOPSIDE_WAIST_GIVE_DEG } from '../waistline';
import type { Measures } from '../measures';
import {
  copy,
  FLIP,
  flipOutline,
  flipRing,
  type DraftedPieces as DraftedPiecesOf,
  type DraftedSeams as DraftedSeamsOf,
} from '../pieces';
import {
  inseamRun,
  outwardFrom,
  sideSeamRun,
  sideSeamRuns,
  trouserJoinGeometry,
  turnUp,
  type SideSeamRuns as SideSeamRunsOf,
} from '../trouserPieces';
import { buildPleatedTopSeatSeam } from './pleatedTopSeatSeam';
import { draftPleatedTopTrouserAnnotations } from './pleatedTopTrouserAnnotations';
import {
  bandEndGeometry,
  DART_LENGTH,
  DART_WIDTH,
  PLEATED_TOP_EXAMPLE_MEASURES,
  REAR_PLEAT,
  draftPleatedTopTrousers,
  type PleatedTopTrouserPointId,
  type PleatedTopTrouserPoints,
} from './pleatedTopTrousers';

export type DraftedSeams = DraftedSeamsOf<PleatedTopTrouserPointId>;
export type DraftedPieces = DraftedPiecesOf<PleatedTopTrouserPointId>;
export type SideSeamRuns = SideSeamRunsOf<PleatedTopTrouserPointId>;

/** Draft a pair of pleated-top trousers, plus the waistband. */
/**
 * The leg seams are drawn with the tailor's long curve sticks — *"you can use
 * long curve 1 and long curve 2"* — placed between the drafted knee and fork
 * (`curveStick.ts`), as on the plain top this draft varies. Both stretches here
 * lie on **Long Curve 1 turned over**: the topside on its flattening inside
 * edge walked backward (the CPG undersides' lay), the underside on a stretch
 * nearer the foot hook. The underside fits to 0.006in rms, the shaper lying on the
 * engraved seam for its whole run.
 */
export const TOPSIDE_STICK: { shaper: StickId; flip: boolean } = { shaper: 'long-curve-1', flip: true };
export const UNDERSIDE_STICK: { shaper: StickId; flip: boolean } = { shaper: 'long-curve-1', flip: true };

export const TOPSIDE_STICK_FROM: SeamFigure = {
  key: 'topsideStickFrom',
  label: 'topside inseam: where on long curve 1 the knee end sits',
  value: 55,
  min: 51,
  max: 55.5,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Long Curve 1 turned over, its flattening inside edge at the knee, walked backward — the CPG undersides\' old lay: leaves the knee on the continued below-knee rule. Read with the drawn seam registered on its own knee and fork before scoring (scripts/side-seam-sweep.ts; the trace and stretch table are beside the plate): 0.026in rms at scale 0.96, against 0.15 for the chord; the registered sweep\'s best (54.65→41.5) is 0.014 and not worth moving a read figure for.',
};
export const TOPSIDE_STICK_TO: SeamFigure = {
  key: 'topsideStickTo',
  label: 'topside inseam: where on long curve 1 the fork end sits',
  value: 42,
  min: 38,
  max: 46,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The fork end of the same lay.',
};
export const UNDERSIDE_STICK_FROM: SeamFigure = {
  key: 'undersideStickFrom',
  label: 'underside inseam: where on long curve 1 the knee end sits',
  value: 6.5,
  min: 3,
  max: 10,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Long Curve 1 turned over, its outside (hip-curve) edge, walked toward the foot hook from the knee: leaves the knee within 4° of the continued below-knee rule. Read with the drawn seam registered on its own knee and fork before scoring (scripts/side-seam-sweep.ts; the trace and stretch table are beside the plate): 0.027in rms at scale 1.05, against 0.10 for the chord. The lay chosen against the raw ink and filed at 0.006 rms sat 0.16 off the registered seam.',
};
export const UNDERSIDE_STICK_TO: SeamFigure = {
  key: 'undersideStickTo',
  label: 'underside inseam: where on long curve 1 the fork end sits',
  value: 18.25,
  min: 14,
  max: 22,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The fork end of the same lay.',
};

export const PLEATED_TOP_LEG_FIGURES: readonly SeamFigure[] = [
  TOPSIDE_STICK_FROM,
  TOPSIDE_STICK_TO,
  UNDERSIDE_STICK_FROM,
  UNDERSIDE_STICK_TO,
];

/**
 * The topside SIDE seam's HIP — 17 down to 18 — is a placed portion of Long
 * Curve 2; the leg below it and the whole underside seam are the constructed
 * run. Read with each drawn stretch traced (`scripts/trace-side-seam.py`) and
 * registered on its OWN two ends before scoring (`scripts/side-seam-sweep.ts`;
 * traces and stretch table beside the plate): the drawn topside hip bows 0.059in
 * off its chord and the shaper sits on it at 0.013; the drawn 18→15, 22→24 and
 * 24→15 are straight to 0.01–0.03in and no lay of either shaper beats the chord.
 * The constructed legs bow off those straights (0.10 and 0.11in rms) because the
 * plate bends at the knee and the below-knee rule outranks it — open list.
 *
 * The leg lay this replaced was chosen against the raw ink with the run pinned to
 * the drafted points, and sat 0.17in off the registered drawn seam with a 3.1°
 * join at 18. `docs/mistakes.md` §58.
 */
export const TOPSIDE_SIDE_STICKS: { hip: { shaper: StickId; flip: boolean } } = {
  hip: { shaper: 'long-curve-2', flip: false },
};

export const TOPSIDE_SIDE_HIP_FROM: SeamFigure = {
  key: 'topsideSideHipFrom',
  label: 'topside side seam: where on long curve 2 the waist end sits',
  value: 44.75,
  min: 40,
  max: 48,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Long Curve 2 face up, walked forward from 17: sits on the drawn 17→18, registered on its own ends, at 0.013in rms at scale 1.00, against 0.059 for the straight chord and 0.033 for the constructed hip.',
};
export const TOPSIDE_SIDE_HIP_TO: SeamFigure = {
  key: 'topsideSideHipTo',
  label: 'topside side seam: where on long curve 2 the seat end sits',
  value: 52.5,
  min: 48,
  max: 53,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The seat end of the same lay; 53 is where the shaper\'s cap starts.',
};

export const PLEATED_TOP_SIDE_FIGURES: readonly SeamFigure[] = [TOPSIDE_SIDE_HIP_FROM, TOPSIDE_SIDE_HIP_TO];

export function draftPleatedTopTrouserPieces(m: Measures = PLEATED_TOP_EXAMPLE_MEASURES, tuning: SeamTuning = {}): DraftedPieces {
  const p = draftPleatedTopTrousers(m).points;

  // The seat line runs from the fly vertical out to the side, so carrying it on
  // past A names "outward" without writing down a sign. See `outwardFrom`.
  const outward = outwardFrom(p, '7', 'A');

  // 17-18-15-13 and 22-24-15-13: "draw the side-seam from 22 through 24 to a
  // point about 4″ above 15, and continue to the bottom in line with the topside"
  // — below the merge the two are the same run through the same two points. The
  // shared machinery merges them at 15, the knee, where the plain-top's merge
  // sits ("to 19, and then continue in line"); the drawn merge a few inches
  // higher is within the two runs' own convergence there.
  const seams: DraftedSeams = {
    // The topside side seam is chained from placed shaper portions — see
    // `PLEATED_TOP_SIDE_FIGURES` above; the underside keeps the constructed run.
    'topside side seam': sideSeamRun(p, { waist: '17', seat: '18', knee: '15', bottom: '13' }, outward, {
      hip: placeStick(
        TOPSIDE_SIDE_STICKS.hip.shaper,
        tuning['topsideSideHipFrom'] ?? TOPSIDE_SIDE_HIP_FROM.value,
        tuning['topsideSideHipTo'] ?? TOPSIDE_SIDE_HIP_TO.value,
        p['17'], p['18'], TOPSIDE_SIDE_STICKS.hip.flip,
      ).segments,
    }),
    // Both inseams are the tailor's shaper placed between the drafted knee and
    // fork — see `PLEATED_TOP_LEG_FIGURES` above.
    'topside inseam': inseamRun(p, '12', '14', '5',
      placeStick(
        TOPSIDE_STICK.shaper,
        tuning['topsideStickFrom'] ?? TOPSIDE_STICK_FROM.value,
        tuning['topsideStickTo'] ?? TOPSIDE_STICK_TO.value,
        p['14'], p['5'], TOPSIDE_STICK.flip,
      ).segments),
    'underside side seam': sideSeamRun(p, { waist: '22', seat: '24', knee: '15', bottom: '13' }, outward),
    'underside inseam': inseamRun(p, '26', '25', '21',
      placeStick(
        UNDERSIDE_STICK.shaper,
        tuning['undersideStickFrom'] ?? UNDERSIDE_STICK_FROM.value,
        tuning['undersideStickTo'] ?? UNDERSIDE_STICK_TO.value,
        p['25'], p['21'], UNDERSIDE_STICK.flip,
      ).segments),
  };

  const seat = buildPleatedTopSeatSeam(p, inseamEdges(p, seams), tuning);

  // Each piece folds its own two leg edges below the bottom line. They are not the
  // same shape: both pieces share the side-seam bottom corner at 13, but the
  // topside's inseam ends at 12 and the underside's at 26, an inch further out.
  const turnUps = {
    topside: turnUp(runFrom(p, seams['topside side seam']!, '13'), runFrom(p, seams['topside inseam']!, '12')),
    underside: turnUp(runFrom(p, seams['underside side seam']!, '13'), runFrom(p, seams['underside inseam']!, '26')),
  };

  const topsideRing = topsideOutline(p, seams, seat.topside, turnUps.topside.stretches);
  const undersideRing = undersideOutline(p, seams, seat.underside, turnUps.underside.stretches);
  const waistband = buildWaistband(p, [cutLine(topsideRing), cutLine(undersideRing)]);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(topsideRing)), { label: 'topside' }),
      makePiece(flipOutline(cutLine(undersideRing)), { label: 'underside' }),
      makePiece(waistband, { label: 'waistband' }),
    ],
    rings: {
      topside: flipRing(topsideRing), underside: flipRing(undersideRing),
      // The band's depth and length both include two seams.
      waistband: englishSeams(waistband, 'seam*'),
    },
    annotations: draftPleatedTopTrouserAnnotations(p, [...turnUps.topside.creases, ...turnUps.underside.creases]),
    points: p,
    seams,
  };
}

/**
 * The topside, running: top edge 6–17 with the pleat folds on it, side seam to 13,
 * the turn-up, inseam up to the fork at 5, then the fly home to 6.
 */
function topsideOutline(
  p: PleatedTopTrouserPoints,
  seams: DraftedSeams,
  seatSeam: Path,
  turnUpStretches: readonly OffsetStretch[],
): AllowedRing {
  return {
    start: copy(p['6']),
    stretches: [
      { segments: topsideTopEdge(p).segments, by: TROUSER_ALLOWANCES.waist },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      ...turnUpStretches,
      { segments: seams['topside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 5 -> 9 -> 8 -> 6: the fly, half of the master seat-seam curve.
      { segments: seatSeam.segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The underside, running: braces top 20–22 with the dart cut into it at H, side
 * seam to 13, the turn-up, inseam up to 21, then the seat seam home to 20.
 */
function undersideOutline(
  p: PleatedTopTrouserPoints,
  seams: DraftedSeams,
  seatSeam: Path,
  turnUpStretches: readonly OffsetStretch[],
): AllowedRing {
  const waist = undersideWaistEdge(p, sideSeamRuns(seams)).segments;
  return {
    start: copy(p['20']),
    stretches: [
      // The waist edge with the dart's mouth cut into it. The two sides of the
      // mouth are net — a dart is sewn on the lines drawn, not inside them — and
      // splitting the edge here is what lets them say so.
      { segments: [waist[0]!], by: TROUSER_ALLOWANCES.waist },
      { segments: [waist[1]!, waist[2]!], by: 0 },
      { segments: waist.slice(3), by: TROUSER_ALLOWANCES.waist },
      { segments: seams['underside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      ...turnUpStretches,
      { segments: seams['underside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 21 -> L -> 20: the seat seam, the other half of the master curve.
      { segments: reverseRun(seatSeam).segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The topside's top edge, 6 to 17, with the pleats' fold points on it.
 *
 * Straight the whole way — every vertex stands on the line squared from 2 — and
 * the pleats are folds, not notches, so C, D and the rear pleat's two edges sit
 * *on* this edge and take nothing out of it. Exactly CPG Diagram 3's treatment of
 * its own 15–18. The rear pleat's edges are computed (⅝in either side of E, which
 * the book gives as the pleat's centre — "dividing the amount of the rear pleat
 * (1¼″) at point E"); 16, the waist-tape point, falls between them and is not an
 * edge vertex.
 */
function topsideTopEdge(p: PleatedTopTrouserPoints): Path {
  const [rearNear, rearFar] = rearPleatEdges(p);
  return {
    start: copy(p['6']),
    segments: [
      { kind: 'line', to: copy(p['C']) },
      { kind: 'line', to: copy(p['D']) },
      { kind: 'line', to: copy(rearNear) },
      { kind: 'line', to: copy(rearFar) },
      { kind: 'line', to: copy(p['17']) },
    ],
  };
}

/** The rear pleat's two fold points: ⅝in either side of E along the top edge. */
export function rearPleatEdges(p: PleatedTopTrouserPoints): [Point, Point] {
  const alongEdge = normalize(sub(p['17'], p['6']));
  const half = REAR_PLEAT / 2;
  return [
    { x: p['E'].x - alongEdge.x * half, y: p['E'].y - alongEdge.y * half },
    { x: p['E'].x + alongEdge.x * half, y: p['E'].y + alongEdge.y * half },
  ];
}

/**
 * The underside's waist edge — the braces top, 20 to 22 — with the dart's mouth
 * cut into it at H.
 *
 * Drawn straight from 20 ("Shape the top … the construction of the underside top
 * from 22 to 20") as far as the dart, and hollowed over the last stretch, H to
 * 22, so the waistline carries straight on into the topside's top edge once the
 * side seam is closed — see `waistline.ts`. Same treatment as CPG Diagram 3's
 * last 3in into its 23.
 *
 * **The hollow is one bow, not a wave — the tailor's instruction — and the dart's
 * truing is what buys it.** H sits on the 20–22 line, so a hollow that also
 * *departed* H along that line would set off along its own chord and end 16° off
 * it, which forces an S (the §4b case). But an open dart wants truing anyway:
 * closing it rotates everything past the mouth about the apex by the mouth's own
 * angle, so for the *sewn* edge to run smooth, the flat edge should kink at the
 * mouth by exactly that angle — the standard truing bump. That kink is the
 * off-chord departure the single bend needs: the flat H→22 stretch starts
 * rotated by the dart angle, bows once up to `leaving`, and closing the dart
 * takes the kink back out.
 */
function undersideWaistEdge(p: PleatedTopTrouserPoints, runs: SideSeamRuns): Path {
  const [far, near] = dartMouth(p);
  const apex = dartApex(p);
  const span = dist(near, p['22']);

  const join = joinSides(sideSeamEdgesFrom(p, runs));
  const { leaving } = crossingDirections(
    sewnFlat(join.onto, join.moving),
    // The topside's top edge, arriving at 17. Straight and level end to end, so
    // its chord is its direction anywhere along it.
    sub(p['17'], p['6']),
    // Only a landmark naming which way any give would be spent — the chord to 20.
    sub(p['20'], p['22']),
    TOPSIDE_WAIST_GIVE_DEG,
  );

  // The truing angle: what closing the dart rotates the 22-side by — the angle
  // at the apex from the near corner to the far one. The flat edge departs H
  // counter-rotated by it, so the sewn edge continues the 20–22 line exactly.
  const truing = Math.atan2(far.y - apex.y, far.x - apex.x) - Math.atan2(near.y - apex.y, near.x - apex.x);
  const straightOn = normalize(sub(p['22'], p['20']));
  const cosT = Math.cos(-truing);
  const sinT = Math.sin(-truing);
  const departure = { x: straightOn.x * cosT - straightOn.y * sinT, y: straightOn.x * sinT + straightOn.y * cosT };

  // Half-span handles, not the fitter's usual full span: with the start only
  // the truing angle off the chord and the end a dozen degrees off it, full
  // handles push the control polygon into an S. Short ones keep it convex,
  // which is what makes the bow provably single — "just don't make it wavy",
  // and `pleatedTopTrousers.test.ts` holds it to that.
  const hollow = fitThrough([near, copy(p['22'])], {
    startTangent: scale(departure, span / 2),
    // Negated: `leaving` is how the edge sets off from 22 travelling round the
    // garment, and this run reaches 22 from the other side.
    endTangent: scale(leaving, -span / 2),
  });

  return {
    start: copy(p['20']),
    segments: [
      { kind: 'line', to: copy(far) },
      { kind: 'line', to: copy(apex) },
      { kind: 'line', to: copy(near) },
      ...hollow,
    ],
  };
}

/**
 * The dart's mouth: ½in wide, on the braces top edge, with H its corner nearer 22.
 *
 * **An open V dart, tailor-confirmed** — *"this has a waistband! so it is just a
 * V dart."* The fish darts belong to the drafts whose piece runs on past the
 * waist: *"plain tops had fish darts because they have a grown on waistband with
 * the fishtail back. the narrowest point of the body is the waist, so that is
 * where the dart must take in the most (the same way the dart will always point
 * in the direction of the prominence)."* With a separate band the top edge *is*
 * the waist, so the mouth sits on it and the dart closes downward — CPG's
 * pleated draft, the same style, cuts the same open dart. The rule generalises
 * and is worth keeping: **widest at the waist, pointing at the prominence** — a
 * fish only when the piece continues above the waist.
 *
 * The instruction's odd "draw a line ½″ from H to 3" is read as the second side
 * starting ½in from H along the edge; the mouth width and the "½″ dart" of the
 * same sentence then agree by construction.
 *
 * Returned far-corner-first (nearer 20), the order the edge meets them.
 */
function dartMouth(p: PleatedTopTrouserPoints): [far: Point, near: Point] {
  const toward20 = normalize(sub(p['20'], p['H']));
  return [
    { x: p['H'].x + toward20.x * DART_WIDTH, y: p['H'].y + toward20.y * DART_WIDTH },
    copy(p['H']),
  ];
}

/**
 * The dart's lower point: `DART_LENGTH` from the mouth's centre toward 3 — the
 * direction the book's own line names, the length reused from CPG's pleated
 * draft's stated 4½in per the tailor's rule (see the constant), and agreeing
 * with the drawn wedge to within the plate's slop.
 */
function dartApex(p: PleatedTopTrouserPoints): Point {
  const [far, near] = dartMouth(p);
  const centre = { x: (far.x + near.x) / 2, y: (far.y + near.y) / 2 };
  const axis = normalize(sub(p['3'], centre));
  return { x: centre.x + axis.x * DART_LENGTH, y: centre.y + axis.y * DART_LENGTH };
}

/**
 * Each piece's side seam, walked from its own waist corner down the leg. Both are
 * drafted from the corner already — no sprung stub above the seam on this draft:
 * the topside's corner is 17 and the underside's 22, and the stitching starts at
 * both. A named function rather than an inline spec entry because
 * `undersideWaistEdge` needs this join while the seams record is still being
 * built.
 */
function sideSeamEdgesFrom(p: PleatedTopTrouserPoints, runs: SideSeamRuns): JoinEdges {
  return {
    onto: runFrom(p, runs.topside, '17'),
    moving: runFrom(p, runs.underside, '22'),
  };
}

/**
 * The four joins, derived from what MTOC's Diagram 3 decides —
 * `trouserPieces.ts#trouserJoinGeometry` holds the formula. What this draft's
 * figures mean:
 *
 * - **The seat seam is sewn right up to 20** — no fishtail on a banded draft, so
 *   the braces top genuinely crosses the centre-back join, as CPG's own pleated
 *   draft's does.
 * - **The fly crossing is square without being asked**, as on every draft here
 *   whose top edge is level: 6–17 stands on the line squared from 2 and the front
 *   edge runs dead vertical up 8-to-6.
 * - The forks are **5 and 21**; the side-seam corners **17 and 22**.
 */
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
} = trouserJoinGeometry<PleatedTopTrouserPointId>({
  topEdge: (p) => topsideTopEdge(p),
  waistEdge: (p, seams) => undersideWaistEdge(p, sideSeamRuns(seams)),
  inseamForks: { topside: '5', underside: '21' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildPleatedTopSeatSeam,
});

/**
 * The waistband, from its own drafted points — wb0 to wb5, the book's 0–5 —
 * rather than CPG Diagram 3's plain strip: this book drafts the band, so the
 * piece follows the drafting.
 *
 * The shape is the tailor's, given as a correction and followed to the letter:
 * *"the two long sides start out parallel at 4-O. the side at 3 turns gently
 * but keeps going straight after that. the other side bends smoothly into 5.
 * when it reaches 5 it is a right angle to the 5-2 line."* So the ring runs:
 * the end 0→4; the far edge 4→5 as **one fair curve** pinned parallel to the
 * band at 4 and square to the end at 5 (`bandEndGeometry` — the fitter keeps
 * it near-straight early and bends it late, which is exactly "starts out
 * parallel … bends smoothly into 5"); the end 5→2 straight; then the near edge
 * home as **two straights with the gentle turn at 3**. No allowances: the 2¼in
 * depth *is* band-plus-two-seams, the book folding its allowance into the
 * draft.
 *
 * Placed to the right of the two shaped pieces so it doesn't overlap them.
 */
function buildWaistband(p: PleatedTopTrouserPoints, shaped: readonly Path[]): Path {
  const { arrivalAt5 } = bandEndGeometry(p['wb0'], p['wb1']);
  const span = dist(p['wb4'], p['wb5']);
  // Short handles (`waistband.ts#BAND_BEND_HANDLES`) keep the curve hugging the parallel
  // out of 4 and put the whole bend late, into 5: the tailor's *"the waistband is at no
  // point thicker than at the start as it curves."* Full-span handles bow it 3/16in
  // outside the parallel with both ends still in place; `test/draft/waistbands.test.ts`
  // measures the depth along the run.
  const farEdge = fitThrough([copy(p['wb4']), copy(p['wb5'])], {
    startTangent: scale(normalize(sub(p['wb1'], p['wb0'])), span / BAND_BEND_HANDLES),
    endTangent: scale(arrivalAt5, span / BAND_BEND_HANDLES),
  });

  const local: Path = {
    start: copy(p['wb0']),
    segments: [
      { kind: 'line', to: copy(p['wb4']) },
      ...farEdge,
      { kind: 'line', to: copy(p['wb2']) },
      { kind: 'line', to: copy(p['wb3']) },
      { kind: 'line', to: copy(p['wb0']) },
    ],
  };
  const flipped = applyToPath(FLIP, local);

  let maxX = 0;
  for (const path of shaped) {
    const box = bbox(applyToPath(FLIP, path));
    maxX = Math.max(maxX, box.max.x);
  }
  const gap = 2;
  const box = bbox(flipped);
  return applyToPath(fromTranslate(maxX + gap - box.min.x, -box.min.y), flipped);
}
