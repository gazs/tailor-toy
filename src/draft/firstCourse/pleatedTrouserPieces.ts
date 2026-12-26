/**
 * Assembling the First Course pleated draft's points into finished pattern pieces.
 *
 * Same approach as `plainTopTrouserPieces.ts` next door — see that file's header,
 * and `trouserPieces.ts`'s for where the line falls between what is true of every
 * trouser and what is this diagram's. **Three pieces here, not two**: topside,
 * underside, and the **waistband**, which this book drafts pointwise (its own 1–8).
 *
 * What is this draft's own, against the plain top it varies:
 *
 * - **Plain bottoms, and plain in a way the plain top is not.** "Connect 14-15 and
 *   complete the topside" — a straight bottom, with no military hem hollowed into
 *   it, and the underside's is straight too. Nor is there a turn-up: the book takes
 *   the p.t.u. deduction off the *measure* before drafting (p. 15), so a turn-up
 *   changes the leg measure passed in and nothing in the geometry.
 * - **The pleats are folds, not cuts.** B, C, D and E sit *on* the top edge and take
 *   nothing out of it; folding B onto C removes width from the waist without
 *   removing anything from the outline. Exactly CPG Diagram 3's and MTOC's
 *   treatment, and the reason they are annotations rather than geometry.
 * - **The dart is an open V**, mouth ½in at H, closing toward 3. With a separate
 *   band the top edge *is* the waist, so the dart's widest point sits on it —
 *   tailor-confirmed for the sibling drafts: *"this has a waistband! so it is just a
 *   V dart."*
 * - **The side seam has no fork-line station**, where the plain top's runs through
 *   its 1. It runs 16 → 17 → 13 → 15, and 17 stands an inch outside the
 *   construction line for the pleats' fullness in the thigh.
 *
 * The seat seam is not built here: `pleatedSeatSeam.ts` builds it as one curve
 * across both pieces so it stays continuous when they are sewn.
 */

import { englishSeams } from '../englishSeams';
import { bbox, reverseRun } from '../../geom/path';
import { fitThrough } from '../../geom/fit';
import { applyToPath, fromTranslate } from '../../geom/mat';
import type { Path, Point, Segment } from '../../geom/types';
import { dist, normalize, scale, sub } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import { SEAM_ALLOWANCE, type Measures } from '../measures';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import { runFrom } from '../seams';
import { joinSides, sewnFlat, type JoinEdges } from '../joins';
import { crossingDirections, TOPSIDE_WAIST_GIVE_DEG } from '../waistline';
import { BAND_BEND_HANDLES, bandEndSquare } from '../waistband';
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
  type SideSeamRuns as SideSeamRunsOf,
} from '../trouserPieces';
import { buildFcPleatedSeatSeam } from './pleatedSeatSeam';
import { draftFcPleatedAnnotations } from './pleatedTrouserAnnotations';
import {
  DART_LENGTH,
  DART_WIDTH,
  FC_PLEATED_EXAMPLE_MEASURES,
  draftFcPleatedTrousers,
  type FcPleatedPointId,
  type FcPleatedPoints,
} from './pleatedTrousers';

export type DraftedSeams = DraftedSeamsOf<FcPleatedPointId>;
export type DraftedPieces = DraftedPiecesOf<FcPleatedPointId>;
export type SideSeamRuns = SideSeamRunsOf<FcPleatedPointId>;

/**
 * What the bottom carries. The book drafts the bottom line ¼in below the finished
 * length — "1 from 0 is the leg length, plus ¼in." — so that ¼in is turned up.
 */
const HEM = SEAM_ALLOWANCE;

/** Draft a pair of First Course pleated trousers, plus the waistband. */
export function draftFcPleatedPieces(m: Measures = FC_PLEATED_EXAMPLE_MEASURES): DraftedPieces {
  const p = draftFcPleatedTrousers(m).points;

  // The seat line runs from the fly vertical out to the side, so carrying it on past
  // 17 names "outward" without writing down a sign. See `outwardFrom`.
  const outward = outwardFrom(p, '7', '17');

  const sides: SideSeamRuns = {
    // "Draw the side-seam from 16 through 17 and 13 to 15."
    topside: sideSeamRun(p, { waist: '16', seat: '17', knee: '13', bottom: '15' }, outward),
    // "Shape the side-seam from 24 through 25 to a position a little above 13, then
    // continue in line with the topside, as indicated." Below the merge the two runs
    // are the same run through the same points, 13 and 15 — which is what being sewn
    // together wants. The shared machinery merges them at the knee; the drawn merge
    // "a little above 13" is inside the two runs' own convergence there.
    underside: sideSeamRun(p, { waist: '24', seat: '25', knee: '13', bottom: '15' }, outward),
  };

  const seams: DraftedSeams = {
    'topside side seam': sides.topside,
    'topside inseam': inseamRun(p, '14', '12', '5'),
    'underside side seam': sides.underside,
    'underside inseam': inseamRun(p, '23', '22', '21'),
  };

  const seat = buildFcPleatedSeatSeam(p, inseamEdges(p, seams));
  const topsideRing = topsideOutline(p, seams, seat.topside);
  const undersideRing = undersideOutline(p, seams, sides, seat.underside);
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
    annotations: draftFcPleatedAnnotations(p),
    points: p,
    seams,
  };
}

/**
 * The topside, running: top edge 6–16 with the pleat folds on it, side seam to 15,
 * the bottom across to 14, inseam up to the fork at 5, then the fall home to 6.
 */
function topsideOutline(p: FcPleatedPoints, seams: DraftedSeams, seatSeam: Path): AllowedRing {
  return {
    start: copy(p['6']),
    stretches: [
      { segments: topsideTopEdge(p).segments, by: TROUSER_ALLOWANCES.waist },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // "Connect 14-15": a straight bottom, no military hem.
      { segments: [{ kind: 'line', to: copy(p['14']) }], by: HEM },
      { segments: seams['topside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 5 -> 9 -> 8 -> 6: the front fall, half of the master seat-seam curve.
      { segments: seatSeam.segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The underside, running: the top edge 20–19–24 with the dart cut into it at H,
 * side seam to 15, the bottom to 23, inseam up to 21, then the seat seam home to 20.
 */
function undersideOutline(
  p: FcPleatedPoints,
  seams: DraftedSeams,
  sides: SideSeamRuns,
  seatSeam: Path,
): AllowedRing {
  const w = undersideWaistEdge(p, sides).segments;
  return {
    start: copy(p['20']),
    stretches: [
      // 20 -> 19 -> the dart's far corner. 19 is a corner and meant to be one: it is
      // the peak of the top edge, the point "connect 24-19-20" turns at.
      { segments: w.slice(0, 2), by: TROUSER_ALLOWANCES.waist },
      // The dart's two sides. NET — the two sides of a dart ARE the sewing lines, so
      // insetting them would draw a stitching line round a shape that is already one.
      { segments: w.slice(2, 4), by: 0 },
      // ... and the hollow home to the side-seam corner at 24.
      { segments: w.slice(4), by: TROUSER_ALLOWANCES.waist },
      { segments: seams['underside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: [{ kind: 'line', to: copy(p['23']) }], by: HEM },
      { segments: seams['underside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 21 -> 18 -> 20: the seat seam, the other half of the master curve.
      { segments: reverseRun(seatSeam).segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The topside's top edge, 6 to 16, with the pleats' fold points on it.
 *
 * Straight the whole way — every vertex stands on the line squared from 2 — and the
 * pleats are folds, not notches, so B, C, D and E sit *on* this edge and take nothing
 * out of it. Exactly CPG Diagram 3's and MTOC's treatment of their own.
 *
 * They are still vertices rather than points passed through, because the outline has
 * to carry them: `annotations.ts` draws the pleat notation from the point ids, and a
 * fold line that did not start on a vertex of the edge would be marking a place the
 * cloth does not fold.
 */
function topsideTopEdge(p: FcPleatedPoints): Path {
  return {
    start: copy(p['6']),
    segments: [
      { kind: 'line', to: copy(p['B']) },
      { kind: 'line', to: copy(p['C']) },
      { kind: 'line', to: copy(p['D']) },
      { kind: 'line', to: copy(p['E']) },
      { kind: 'line', to: copy(p['16']) },
    ],
  };
}

/**
 * The underside's waist edge — 20 to 24 — with the dart's mouth cut into it at H.
 *
 * Drawn straight from 20 through the peak at 19 ("Connect 24-19-20") as far as the
 * dart, and hollowed over the last stretch, H to 24, so the waistline carries
 * straight on into the topside's top edge once the side seam is closed — see
 * `waistline.ts`. `TOPSIDE_WAIST_GIVE_DEG` is 0, so the whole correction lands here
 * and the top edge stays as drawn, which this draft depends on more than most: B, C,
 * D and E are pleat folds marked along that edge and bending it would tilt them.
 *
 * **The hollow is one bow, not a wave, and the dart's truing is what buys it.** H
 * sits on the 24–19 line, so a hollow that also *departed* H along that line would
 * set off along its own chord and end a dozen degrees off it, which forces an S. But
 * an open dart wants truing anyway: closing it rotates everything past the mouth
 * about the apex by the mouth's own angle, so for the *sewn* edge to run smooth the
 * flat edge should kink at the mouth by exactly that angle. That kink is the
 * off-chord departure the single bend needs. Same construction and the same reason as
 * `mtoc/pleatedTopTrouserPieces.ts`.
 */
function undersideWaistEdge(p: FcPleatedPoints, runs: SideSeamRuns): Path {
  const [far, near] = dartMouth(p);
  const apex = dartApex(p);
  const span = dist(near, p['24']);

  const join = joinSides(sideSeamEdgesFrom(p, runs));
  const { leaving } = crossingDirections(
    sewnFlat(join.onto, join.moving),
    // The topside's top edge arriving at 16. Straight and level end to end, so its
    // chord is its direction anywhere along it.
    sub(p['16'], p['6']),
    // Only a landmark naming which way any give would be spent — the chord to 19.
    sub(p['19'], p['24']),
    TOPSIDE_WAIST_GIVE_DEG,
  );

  // The truing angle: what closing the dart rotates the 24-side by — the angle at the
  // apex from the near corner to the far one. The flat edge departs H counter-rotated
  // by it, so the sewn edge continues the 19–24 line exactly.
  const truing = Math.atan2(far.y - apex.y, far.x - apex.x) - Math.atan2(near.y - apex.y, near.x - apex.x);
  const straightOn = normalize(sub(p['24'], p['19']));
  const cosT = Math.cos(-truing);
  const sinT = Math.sin(-truing);
  const departure = { x: straightOn.x * cosT - straightOn.y * sinT, y: straightOn.x * sinT + straightOn.y * cosT };

  // Half-span handles, not the fitter's usual full ones: with the start only the
  // truing angle off the chord and the end a dozen degrees off it, full handles push
  // the control polygon into an S. Short ones keep it convex, which is what makes the
  // bow provably single.
  const hollow = fitThrough([copy(near), copy(p['24'])], {
    startTangent: scale(departure, span / 2),
    // Negated: `leaving` is how the edge sets off from 24 travelling round the
    // garment, and this run reaches 24 from the other side.
    endTangent: scale(leaving, -span / 2),
  });

  return {
    start: copy(p['20']),
    segments: [
      { kind: 'line', to: copy(p['19']) },
      { kind: 'line', to: copy(far) },
      { kind: 'line', to: copy(apex) },
      { kind: 'line', to: copy(near) },
      ...hollow,
    ],
  };
}

/**
 * The dart's mouth: `DART_WIDTH` wide on the top edge, **centred on H**.
 *
 * "Draw a line from H to 3 and on this line take out a ½in. dart" — the line H→3 is
 * the dart's axis and the ½in is taken out across it, so the mouth straddles H. That
 * is a different reading from MTOC's pleated-top, whose wording ("draw a line ½″
 * from H to 3") makes H one corner of the mouth rather than its centre; the two books
 * word it differently and are read differently, which is the precedence rule working
 * rather than an inconsistency.
 *
 * Returned far-corner-first — the one nearer 19 — because that is the order the edge
 * meets them travelling 20 → 19 → 24.
 */
function dartMouth(p: FcPleatedPoints): [far: Point, near: Point] {
  const [near, far] = mouthOf({ from: p['H'], to: p['3'] }, p['H'], DART_WIDTH, p['24']);
  return [far, near];
}

/** The dart's lower point: `DART_LENGTH` from H toward 3, the direction the book's own line names. */
function dartApex(p: FcPleatedPoints): Point {
  const axis = normalize(sub(p['3'], p['H']));
  return { x: p['H'].x + axis.x * DART_LENGTH, y: p['H'].y + axis.y * DART_LENGTH };
}

/**
 * Each piece's side seam, walked from its own waist corner down the leg. Both are
 * drafted from the corner already — no sprung stub above the seam on this draft,
 * unlike the plain top's 11→10 and 26→25. A named function rather than an inline spec
 * entry because `undersideWaistEdge` needs this join while the seams record is still
 * being built.
 */
function sideSeamEdgesFrom(p: FcPleatedPoints, runs: SideSeamRuns): JoinEdges {
  return {
    onto: runFrom(p, runs.topside, '16'),
    moving: runFrom(p, runs.underside, '24'),
  };
}

/**
 * The four joins, derived from what this diagram decides —
 * `trouserPieces.ts#trouserJoinGeometry` holds the formula.
 *
 * - **The seat seam is sewn right up to 20** — no fishtail on a banded draft, so the
 *   top edge genuinely crosses the centre-back join, as CPG Diagram 3's and MTOC's
 *   pleated-top do.
 * - **The fly crossing is square without being asked**: 6 to 16 stands on the line
 *   squared from 2 and the front edge runs dead vertical up 8-to-6.
 * - The forks are **5 and 21**; the side-seam corners **16 and 24**.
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
} = trouserJoinGeometry<FcPleatedPointId>({
  topEdge: (p) => topsideTopEdge(p),
  waistEdge: (p, seams) => undersideWaistEdge(p, sideSeamRuns(seams)),
  inseamForks: { topside: '5', underside: '21' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildFcPleatedSeatSeam,
});

/**
 * The waistband, from its own drafted points — wb1 to wb8, the book's 1–8.
 *
 * **A curved band**, which is what it took two corrections to arrive at. The ring runs
 * `7 → 8` (the rear end), `8 → 6 → 4` (the far edge), `4 → 2` (the front end),
 * `2 → 5 → 7` (the near edge) — and the book names exactly the three runs that are
 * shaped:
 *
 * > "Shape the rear part of the band from **7 to 5**, **7 to 8** and **8 to 6**."
 *
 * So both long edges bend, over the last 5in, and 5 and 6 are what say how far back the
 * bend reaches — their whole job. **The two edges bend the same way**: 7 stands ½in
 * across as well as ½in beyond the end, and 8 follows it, so the band's back swings
 * sideways without the band getting any deeper. That is a curved band, and it is the
 * shape MTOC's has too — the tailor: *"first course's waistband describes the same shape
 * for plus fours and the regular trousers with waistbands, and it is the same sort of
 * curve as MTOC's waistband."*
 *
 * The two corrections, both the tailor's and both worth keeping:
 *
 * 1. The band came out **½in too deep at the back**, 7 having been read as ½in straight
 *    out along the near edge's own line while 8 stood ½in past 3 on the slant.
 * 2. Fixing that by flattening the end into a straight parallelogram lost the curve
 *    altogether — *"none of the waistbands look like they should."*
 *
 * Reading the half inch as a **diagonal** answers both at once: the depth stays 2in
 * because both corners move together, and the band bends because they move sideways.
 *
 * **No allowances**: the 2in depth *is* band-plus-two-seams, the book folding its
 * allowance into the draft and saying so.
 *
 * Placed to the right of the two shaped pieces so it does not overlap them.
 */
function buildWaistband(p: FcPleatedPoints, shaped: readonly Path[]): Path {
  const alongBand = normalize(sub(p['wb2'], p['wb1']));
  // Each shaped edge leaves its straight part along the band and finds its own corner.
  // Nothing is asked for in between: the bend is whatever settling from straight onto
  // the corner costs, which is the same constraint the leg seams take at the knee.
  // The far edge arrives at the rear corner SQUARE to the end edge — the centre back is
  // a mirror join, so an edge meeting it off square puts a corner in the band there. The
  // near edge arrives at whatever bearing its own bend gives. `waistband.ts`.
  const square = bandEndSquare(p['wb7'], p['wb8'], alongBand);
  const bend = (from: 'wb5' | 'wb6', to: 'wb7' | 'wb8'): Segment[] => {
    const span = dist(p[from], p[to]);
    return fitThrough([copy(p[from]), copy(p[to])], {
      startTangent: scale(alongBand, -span / BAND_BEND_HANDLES),
      endTangent: scale(to === 'wb8' ? { x: -square.x, y: -square.y } : { x: -alongBand.x, y: -alongBand.y }, span / BAND_BEND_HANDLES),
    });
  };

  const local: Path = {
    start: copy(p['wb7']),
    segments: [
      { kind: 'line', to: copy(p['wb8']) },
      ...reverseRun({ start: copy(p['wb6']), segments: bend('wb6', 'wb8') }).segments,
      { kind: 'line', to: copy(p['wb4']) },
      { kind: 'line', to: copy(p['wb2']) },
      { kind: 'line', to: copy(p['wb5']) },
      ...bend('wb5', 'wb7'),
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
