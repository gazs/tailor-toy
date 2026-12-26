/**
 * Assembling the Pleated Trousers draft's points into finished pattern pieces.
 *
 * Same approach as `normalTrouserPieces.ts` — see that file's header. Three pieces
 * here, not two: topside, underside, and the waistband (a simple cut strip, not a
 * pointwise draft, per the book's own construction of it).
 *
 * The seat seam is not built here — it comes from `pleatedSeatSeam.ts`, which
 * builds it as one curve across the fork and splits it between the two pieces, so
 * the crotch line cannot have a corner where they are sewn together. That is the
 * general trouser concern rather than a quirk of this draft; `joins.ts` explains
 * it. It replaces this file's first pass, which built each piece's back curve
 * independently and left them free to disagree at the fork.
 */

import { englishSeams } from '../englishSeams';
import { bbox, reverseRun } from '../../geom/path';
import { fitThrough } from '../../geom/fit';
import { applyToPath } from '../../geom/mat';
import type { Path, Point } from '../../geom/types';
import type { Annotation } from '../../model/types';
import { straightBand } from '../waistband';
import { cross, dist, dot, normalize, rotate, scale, sub } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import { draftCpg19PleatedAnnotations } from './pleatedTrouserAnnotations';
import { buildCpg19PleatedSeatSeam, frontEdge } from './pleatedSeatSeam';
import { faired, type SeamFigure, type SeamTuning } from '../seatSeam';
import { placeStick, type StickId } from '../curveStick';
import { SEAM_ALLOWANCE, type Measures } from '../measures';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import type { OffsetStretch } from '../../geom/offset';
import { runFrom } from '../seams';
import { joinSides, sewnFlat, squareAcross, type JoinEdges } from '../joins';
import { crossingDirections } from '../waistline';
import {
  copy,
  dartMouth as mouthOf,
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
import { draftCpg19PleatedTrousers, CPG19_PLEATED_EXAMPLE_MEASURES, type Cpg19PleatedPointId, type Cpg19PleatedPoints } from './pleatedTrousers';

/**
 * The whole width taken out by the underside's single waist dart, at its mouth —
 * this edition's "½in. out", read as the full mouth the way the 17th edition's
 * "1in. out" is. `mouthOf` spreads half of it to each side of 24. Diagram 1's and
 * Diagram 2's darts are both ½in here and in the 17th, so it is that edition's inch
 * that is the odd one in the chapter.
 *
 * **The waist arithmetic does not itemise.** "Plus 2ins. for seams and waist dart"
 * is unchanged from the 17th, where it came apart as 1in of dart and four ¼in seams;
 * take ½in of dart out of the same 2ins and 1½in is left for four ¼in seams, which is
 * half an inch over. Either this edition's 2ins is carried from the last one, or the
 * seams here are not all quarters. It is on the module's open list rather than
 * resolved by changing a figure.
 */
const DART_WIDTH = 0.5;

/**
 * The leg seams are drawn with the tailor's long curve sticks — *"you can use
 * long curve 1 and long curve 2"* — placed between the drafted knee and fork
 * (`curveStick.ts`), as on the 17th edition's Diagram 3. This page's plate can
 * only judge one of them: its frame is proved on the TOPSIDE figure's own rows,
 * and the underside is drawn as a separate figure the frame does not reach.
 *
 * - **The topside** takes Long Curve 2 face up from just past its cap, walked
 *   forward from the knee — and unlike every other CPG topside it KEEPS the
 *   shaper: this edition's fly is not the 17th Diagram 3's one-continuous-sweep
 *   (its front edge stands plumb, shaped to the stated tangent point A), and the
 *   shaper bends nothing that is straight and breaks none of the fly's own
 *   rulings. The drawn dashed 11–13 hollow is on this frame, and the shaper sits
 *   on it to 0.023in rms at scale 1.05, against 0.15 for the chord.
 * - **The underside** has no ink to be judged on, so its lay is SEEDED from the
 *   settled siblings and declared a guess: the same-edition Diagram 1's lay —
 *   Long Curve 2 face up, this edition's shallower hollow — rather than the 17th
 *   Diagram 3's, because the edition carries the leg. On the tailor's list.
 */
export const TOPSIDE_STICK: { shaper: StickId; flip: boolean } = { shaper: 'long-curve-2', flip: false };
export const UNDERSIDE_STICK: { shaper: StickId; flip: boolean } = { shaper: 'long-curve-2', flip: false };

export const TOPSIDE_STICK_FROM: SeamFigure = {
  key: 'topsideStickFrom',
  label: 'topside inseam: where on long curve 2 the knee end sits',
  value: 2.0,
  min: 1.75,
  max: 6,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Long Curve 2 face up from just past its cap, walked forward from the knee: leaves the knee within 3° of the continued below-knee rule. Read with the drawn seam registered on its own knee and fork before scoring (scripts/side-seam-sweep.ts; the trace and stretch table are beside the plate): 0.023in rms at scale 1.05, against 0.15 for the chord. The Long Curve 1 lay chosen against the raw ink sat 0.22 off it, its hollow 9° too deep at the fork.',
};
export const TOPSIDE_STICK_TO: SeamFigure = {
  key: 'topsideStickTo',
  label: 'topside inseam: where on long curve 2 the fork end sits',
  value: 14.5,
  min: 11,
  max: 18,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The fork end of the same lay.',
};
export const UNDERSIDE_STICK_FROM: SeamFigure = {
  key: 'undersideStickFrom',
  label: 'underside inseam: where on long curve 2 the knee end sits',
  value: 3.5,
  min: 1.75,
  max: 7,
  step: 0.25,
  unit: 'in',
  basis: 'guessed',
  why: 'No ink to judge against — the plate\'s frame is proved on the topside figure and the underside is drawn outside it. Seeded from the same-edition normal underside\'s registered lay (cpg19/normalTrouserPieces.ts), the nearest leg with a plate that reads.',
};
export const UNDERSIDE_STICK_TO: SeamFigure = {
  key: 'undersideStickTo',
  label: 'underside inseam: where on long curve 2 the fork end sits',
  value: 18.25,
  min: 14,
  max: 22,
  step: 0.25,
  unit: 'in',
  basis: 'guessed',
  why: 'The fork end of the same seeded lay.',
};

export const CPG19_PLEATED_LEG_FIGURES: readonly SeamFigure[] = [
  TOPSIDE_STICK_FROM,
  TOPSIDE_STICK_TO,
  UNDERSIDE_STICK_FROM,
  UNDERSIDE_STICK_TO,
];

export type DraftedSeams = DraftedSeamsOf<Cpg19PleatedPointId>;
export type SideSeamRuns = SideSeamRunsOf<Cpg19PleatedPointId>;

/**
 * Three pieces here, not two: topside, underside, and the **waistband** — a simple
 * cut strip rather than a pointwise draft, per the book's own construction of it.
 * The book does not say what its edges carry, so it follows the usual English rule.
 */
export type DraftedPieces = DraftedPiecesOf<Cpg19PleatedPointId>;

/**
 * Draft a pair of pleated trousers, plus the waistband.
 */
export function draftCpg19PleatedPieces(m: Measures = CPG19_PLEATED_EXAMPLE_MEASURES, tuning: SeamTuning = {}): DraftedPieces {
  const p = draftCpg19PleatedTrousers(m).points;
  const outward = outwardFrom(p, '2', '4');

  // Every shaped run, built once and named. Both inseams have to exist before the
  // seat seam: sewn up they are the line it crosses at the fork, so it needs to
  // know which way each is really travelling when it gets there.
  const seams: DraftedSeams = {
    'topside side seam': sideSeamRun(p, { waist: '5', seat: '4', fork: '3', knee: '12', bottom: '10' }, outward),
    // Both inseams are the tailor's shaper placed between the drafted knee and
    // fork — see `CPG19_PLEATED_LEG_FIGURES` above.
    'topside inseam': inseamRun(p, '9', '11', '13',
      placeStick(
        TOPSIDE_STICK.shaper,
        tuning['topsideStickFrom'] ?? TOPSIDE_STICK_FROM.value,
        tuning['topsideStickTo'] ?? TOPSIDE_STICK_TO.value,
        p['11'], p['13'], TOPSIDE_STICK.flip,
      ).segments),
    // The underside's side seam starts at 23, its own waist corner — the dart is
    // cut into the waist edge inboard of it, not into the top of this seam.
    'underside side seam': sideSeamRun(p, { waist: '23', seat: '22', knee: '12', bottom: '10' }, outward),
    'underside inseam': inseamRun(p, '28', '27', '26',
      placeStick(
        UNDERSIDE_STICK.shaper,
        tuning['undersideStickFrom'] ?? UNDERSIDE_STICK_FROM.value,
        tuning['undersideStickTo'] ?? UNDERSIDE_STICK_TO.value,
        p['27'], p['26'], UNDERSIDE_STICK.flip,
      ).segments),
  };

  const seat = buildCpg19PleatedSeatSeam(p, inseamEdges(p, seams), tuning);

  // Each piece folds its own two leg edges. They are not the same shape: both
  // pieces share the bottom corner at 10, but the topside's inseam ends at 9 and
  // the underside's at 28, an inch further out.
  const turnUps = {
    topside: turnUp(runFrom(p, seams['topside side seam']!, '10'), runFrom(p, seams['topside inseam']!, '9')),
    underside: turnUp(runFrom(p, seams['underside side seam']!, '10'), runFrom(p, seams['underside inseam']!, '28')),
  };

  const topsideRing = buildTopsideOutline(p, seams, seat.topside, turnUps.topside.stretches);
  const undersideRing = buildUndersideOutline(p, seams, seat.underside, turnUps.underside.stretches);
  const topsideOutline = cutLine(topsideRing);
  const undersideOutline = cutLine(undersideRing);
  const waistband = buildWaistband(m, [topsideOutline, undersideOutline]);

  return {
    pieces: [
      makePiece(flipOutline(topsideOutline), { label: 'topside' }),
      makePiece(flipOutline(undersideOutline), { label: 'underside' }),
      makePiece(waistband.path, { label: 'waistband' }),
    ],
    annotations: [...draftCpg19PleatedAnnotations(p, [...turnUps.topside.creases, ...turnUps.underside.creases]), ...waistband.annotations],
    points: p,
    seams,
    rings: {
      topside: flipRing(topsideRing), underside: flipRing(undersideRing),
      // Guess: the book gives the seam only at one end, so the inlay's end is taken as net.
      waistband: englishSeams(waistband.path, 'seam:5 back'),
    },
  };
}

function buildTopsideOutline(
  p: Cpg19PleatedPoints,
  seams: DraftedSeams,
  seatSeam: Path,
  turnUp: readonly OffsetStretch[],
): AllowedRing {
  return {
    start: copy(p['1']),
    stretches: [
      { segments: topsideTopEdge(p, seams).segments, by: TROUSER_ALLOWANCES.waist },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      ...turnUp,
      { segments: seams['topside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 13 -> 14 -> 2 -> 1: the topside's half of the seat seam, which is half of
      // one curve shared with the underside. See `pleatedSeatSeam.ts`.
      { segments: seatSeam.segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

function buildUndersideOutline(
  p: Cpg19PleatedPoints,
  seams: DraftedSeams,
  seatSeam: Path,
  turnUp: readonly OffsetStretch[],
): AllowedRing {
  const waist = undersideWaistEdge(p, seams).segments;
  return {
    start: copy(p['21']),
    stretches: [
      // The waist edge, with the dart's mouth cut into it. The two sides of the
      // mouth are net — a dart is sewn on the lines drawn, not inside them — and
      // splitting the edge here is what lets them say so.
      { segments: [waist[0]!], by: TROUSER_ALLOWANCES.waist },
      { segments: [waist[1]!, waist[2]!], by: 0 },
      { segments: waist.slice(3), by: TROUSER_ALLOWANCES.waist },
      { segments: seams['underside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      ...turnUp,
      { segments: seams['underside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 26 -> 20 -> 21: the hollow up to the seat line, then the straight seat angle
      // line home — the underside's half of the shared seat seam, taken the way this
      // ring runs (it is built from the waist down, so it is reversed here).
      { segments: reverseRun(seatSeam).segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The topside's top edge, 1 to 5, with the two pleats' fold points on it.
 *
 * It **leaves 1 square to the fly seam** and fairs back to the book's rule by 15.
 * The two topsides are sewn to each other down the fly, and the waistline crosses
 * that join smoothly only where this edge meets the seam square — Diagram 2's
 * problem exactly, resolved with the opposite edge giving way: there the top edge
 * was the book's rule through 8 and 9 and the *seam* was squared to it; here the
 * front edge is the engraving's straight up from beside 2 (`pleatedSeatSeam.ts#frontEdge`)
 * and the *top edge* gives. The seam leans under 1.5°, so the fairing is a scoop
 * of a few hundredths of an inch over the 3½in to 15 — invisible on the piece,
 * but the corner it protects is doubled by the mirror join and was a 2° break in
 * the waistline.
 *
 * From 15 on it is straight: the pleats are folds, not notches, so 15 to 18 sit
 * *on* this edge and take nothing out of it.
 */
function topsideTopEdge(p: Cpg19PleatedPoints, seams: DraftedSeams): Path {
  const squareToTheFly = squareAcross(frontEdge(p).upToTheWaist, sub(p['15'], p['1']));
  const { arriving } = waistCrossing(p, seams);
  const span = dist(p['18'], p['5']);
  return {
    start: copy(p['1']),
    segments: [
      ...faired([p['1'], p['15']], { start: squareToTheFly, end: sub(p['16'], p['15']) }),
      { kind: 'line', to: copy(p['16']) },
      { kind: 'line', to: copy(p['17']) },
      { kind: 'line', to: copy(p['18']) },
      // The last stretch spends the topside's give: it leaves 18 on the drawn rule
      // and arrives at 5 swung `CPG19_PLEATED_TOPSIDE_WAIST_GIVE_DEG` toward the
      // underside's rise — the "slightest curve" the tailor allows, spent here
      // because this draft's low back rise is too big for the underside to absorb
      // alone. Past 18, so the pleat folds stay on the straight and untilted.
      ...fitThrough([copy(p['18']), copy(p['5'])], {
        startTangent: scale(normalize(sub(p['18'], p['17'])), span),
        endTangent: scale(arriving, span),
      }),
    ],
  };
}

/**
 * How far the topside's top edge swings off its drawn rule at 5 to meet the underside
 * part way — this draft's spend of `waistline.ts`'s "slightest curve" allowance.
 *
 * **Zero, and that is a difference from the 17th edition, not an oversight.** There the
 * same construction on a 2in back rise makes the side-seam waist corner 23.6°, far the
 * biggest of the trousers, and the tailor's ruling was to keep the waistline smooth,
 * spread the correction over the whole 21–23 run, and let the topside take five degrees
 * of it. This edition's back rise is 1¼ins, and the corner it leaves is **4.4°** — small
 * enough for the underside to spread on its own, so the topside keeps its drawn rule
 * and the give goes back to the 0 every other draft in the repo uses.
 */
const CPG19_PLEATED_TOPSIDE_WAIST_GIVE_DEG = 0;

/**
 * The shared crossing at the side-seam waist corner, computed once for both
 * edges: the direction the topside arrives at 5 travelling, and the one the
 * underside leaves 23 on. Both edges must be built from the same call, or the
 * give would be spent on one side and not honoured by the other.
 */
function waistCrossing(p: Cpg19PleatedPoints, seams: DraftedSeams): { arriving: Point; leaving: Point } {
  const join = joinSides(sideSeamEdgesFrom(p, sideSeamRuns(seams)));
  return crossingDirections(
    sewnFlat(join.onto, join.moving),
    // The topside's top edge, arriving at 5. Its rule's direction: 15 through 18
    // and 5 are collinear (1 now leaves square to the fly, which ends by 15).
    sub(p['5'], p['18']),
    // Only a landmark naming which way any give would be spent — the chord to 21.
    sub(p['21'], p['23']),
    CPG19_PLEATED_TOPSIDE_WAIST_GIVE_DEG,
  );
}

/**
 * The underside's waist edge, 21 to 23, with the dart taken out of it in passing.
 *
 * A single dart, not Normal Trousers' double-ended fish dart (see point 25's
 * reading): it is open at the edge, so the boundary turns down one side of it to
 * the point at 25 and back up the other, then carries on to 23. The mouth is 1in
 * wide, centred on 24, and lies along this edge — 24 itself is the centre of the
 * mouth, not a corner of the cut.
 */
function undersideWaistEdge(p: Cpg19PleatedPoints, seams: DraftedSeams): Path {
  const [near, far] = dartMouth(p);

  // The run is bent so the waistline carries straight on into the topside's top
  // edge once the side seam is closed — see `waistline.ts`. The book draws 21 to
  // 23 dead straight; the bend is that requirement's cost, and how it is spread
  // is the comment below.
  const { leaving } = waistCrossing(p, seams);
  const lineDir = normalize(sub(p['23'], p['21']));
  // Negated: `leaving` is how the edge sets off from 23 travelling round the
  // garment, and this run reaches 23 from the other side.
  const arriveAt23 = scale(leaving, -1);

  // The underside's share of the corner, spread over the WHOLE run rather than
  // spent in the last 3in — the tailor's ruling, after the concentrated version
  // put a visible dip between the dart and 23: "that should be much more
  // straight". The edge still leaves 21 dead on the drawn line (which is what
  // keeps the waistline square across the seat seam at 21), still arrives at 23
  // on the blended direction, and turns at a constant rate in between: the
  // tangent at any point along it is the line's own direction swung by the
  // run-fraction of the total bend. The dart's two mouth corners take the
  // tangent at 24 — the same one, so the sewn-up dart closes without a corner.
  const bend = Math.atan2(cross(lineDir, arriveAt23), dot(lineDir, arriveAt23));
  const whole = dist(p['21'], p['23']);
  const at24 = rotate(lineDir, bend * (dist(p['21'], p['24']) / whole));
  const toFar = dist(p['21'], far);
  const toNear = dist(near, p['23']);

  return {
    start: copy(p['21']),
    segments: [
      ...fitThrough([copy(p['21']), copy(far)], {
        startTangent: scale(lineDir, toFar),
        endTangent: scale(at24, toFar),
      }),
      { kind: 'line', to: copy(p['25']) },
      { kind: 'line', to: copy(near) },
      ...fitThrough([copy(near), copy(p['23'])], {
        startTangent: scale(at24, toNear),
        endTangent: scale(arriveAt23, toNear),
      }),
    ],
  };
}

/**
 * Each piece's side seam, from its own waist corner down the leg. Both runs are
 * drafted from the corner already — this draft has no equivalent of Diagram 1's
 * separate 8-to-7 stretch above the seam. A named function rather than an inline
 * spec entry because `undersideWaistEdge` needs this join while the seams record
 * is still being built.
 */
function sideSeamEdgesFrom(p: Cpg19PleatedPoints, runs: SideSeamRuns): JoinEdges {
  return {
    onto: runFrom(p, runs.topside, '5'),
    moving: runFrom(p, runs.underside, '23'),
  };
}

/**
 * The four joins, derived from what Diagram 3 decides —
 * `trouserPieces.ts#trouserJoinGeometry` holds the formula, and everything reads
 * `(points, seams)` so the table, the tests and the blend cannot drift apart.
 * What this draft's figures mean:
 *
 * - **The seat seam is sewn right up to 21**, per the tailor: "on the pleated
 *   draft, it goes until 21." No fishtail forks above it, so the waistline
 *   genuinely crosses the centre-back join — and on THIS edition's figures it comes
 *   out **10.0° off square**, where the 17th's comes out square to 1.3°. Neither edge
 *   is free: the back waist runs 21 to 23 dead straight and the seat angle line is
 *   the line the book draws through 19 and 20. What moved is 21, from 2ins above the
 *   1-to-5 line to 1¼ins, and a straight run off a lower 21 meets that line at a
 *   different angle. Left alone and put on the open list rather than blended away.
 * - **The side-seam sides take the tangent at the corner, not down the seam.**
 *   `tangentArrivingAt(…, '4')` reads a tangent honestly off the curve, but a
 *   whole hip curve below the corner it describes, so it under-reports this
 *   waistline's corner — which on this edition's figures is 4.4°.
 * - **The fly crossing is square without being asked**: 1 to 5 is horizontal and the
 *   seat seam runs dead plumb from A up to 1 — which is A's doing. The 17th edition,
 *   with no A on its page, reads the handover off its engraving and gets a front edge
 *   leaning 1.5°, so its top edge has to be squared to the lean instead.
 * - The forks are **13 and 26**; the side-seam corners **5 and 23**.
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
} = trouserJoinGeometry<Cpg19PleatedPointId>({
  topEdge: (p, seams) => topsideTopEdge(p, seams),
  waistEdge: (p, seams) => undersideWaistEdge(p, seams),
  inseamForks: { topside: '13', underside: '26' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildCpg19PleatedSeatSeam,
});

/**
 * The waist dart's mouth: half `DART_WIDTH` either side of 24, **perpendicular
 * to the dart's own axis** (24 -> 25) — the same technique Normal Trousers'
 * `dartWidest` uses for its own dart, and the standard one: a dart's mouth
 * spreads across its own length axis.
 *
 * Here that also puts both corners exactly on the waist edge, which is how
 * Diagram 3 draws them, because point 25 makes the axis square to that edge.
 * The two readings have to agree: perpendicular-to-the-axis and along-the-edge
 * are the same line only for a square dart, and if they part company the top
 * edge acquires a jog at the mouth.
 */
function dartMouth(p: Cpg19PleatedPoints): [near: Point, far: Point] {
  return mouthOf({ from: p['24'], to: p['25'] }, p['24'], DART_WIDTH, p['23']);
}

/**
 * The waistband: a straight cut strip, not drafted point by point. 2¼in wide, half the
 * waist measure plus a seam plus an extension in length — "adding 2¾ to 3ins. for
 * extension band finish", drafted at **2¾**, the close end, for the same reason the
 * seat's range is (see `pleatedTrousers.ts#SEAT_EASE`). The 17th edition asks for 3 to
 * 4ins on the same band width. The plate draws an inlay past the back end, dashed and
 * lettered "INLAY" with no figure; drafted at 1in, the figure the 17th's plate writes
 * on the same part, and a guess here. The extension end is drawn with both corners
 * rounded; ¼in is read by eye off the plate, a guess. `waistband.ts#straightBand` lays
 * it out.
 *
 * Placed to the right of the two shaped pieces so it doesn't overlap them.
 */
function buildWaistband(m: Measures, shaped: readonly Path[]): { path: Path; annotations: Annotation[] } {
  let maxX = 0;
  for (const path of shaped) {
    const box = bbox(applyToPath(FLIP, path));
    maxX = Math.max(maxX, box.max.x);
  }
  const gap = 2;
  return straightBand({ x: maxX + gap, y: 0 }, {
    width: 2.25,
    inlay: 1,
    body: m.waist / 2 + SEAM_ALLOWANCE,
    extension: 2.75,
    endRadius: 0.25,
  });
}
