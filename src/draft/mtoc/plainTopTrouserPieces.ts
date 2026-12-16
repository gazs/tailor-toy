/**
 * Assembling MTOC Diagram 2's points into two finished pattern pieces.
 *
 * Same approach as `cpg/normalTrouserPieces.ts` — see that file's header, and
 * `trouserPieces.ts`'s for where the line falls between what is true of every
 * trouser and what is this diagram's. The seat seam is not built here either:
 * `plainTopSeatSeam.ts` builds it as one curve across both pieces so it stays
 * continuous when they are sewn.
 *
 * Two things are this draft's own and worth naming up front:
 *
 * - **Plain bottoms.** No turn-up. The whole point of the style ("All dress
 *   trousers should have plain bottoms"), so `turnUp` is not reached for, and the
 *   hem carries the ¼in the book drafts below the finished length at point 1.
 * - **The underside is swept around the cut-out topside**, so 19 and 16 are
 *   *shared* points: the book says the underside's side seam runs "from 27 through
 *   26 to 19, and then continue in line with the topside". Below the seat line the
 *   two side seams are not merely alike, they are the same run through the same
 *   two points — which is what being sewn together wants, and which CPG's drafts
 *   have to arrive at rather than being told.
 *
 * Everything is computed in drafting space (y up) and flipped once at the end.
 */

import { reverseRun } from '../../geom/path';
import type { Path, Point } from '../../geom/types';
import { dist, scale, sub } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import { rayMeetsLine } from '../bookGeometry';
import { SEAM_ALLOWANCE, type Measures } from '../measures';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import { buildRun, type SeamRun } from '../seams';
import type { SeamFigure, SeamTuning } from '../seatSeam';
import { placeStick, type StickId } from '../curveStick';
import { joinSides, sewnFlat, type JoinEdges } from '../joins';
import { crossingDirections, TOPSIDE_WAIST_GIVE_DEG } from '../waistline';
import {
  copy,
  dartMouth as mouthOf,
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
import { buildPlainTopSeatSeam } from './plainTopSeatSeam';
import { draftPlainTopTrouserAnnotations } from './plainTopTrouserAnnotations';
import {
  DART_WIDTH,
  PLAIN_TOP_EXAMPLE_MEASURES,
  draftPlainTopTrousers,
  type PlainTopTrouserPointId,
  type PlainTopTrouserPoints,
} from './plainTopTrousers';

export type DraftedSeams = DraftedSeamsOf<PlainTopTrouserPointId>;
export type DraftedPieces = DraftedPiecesOf<PlainTopTrouserPointId>;
export type SideSeamRuns = SideSeamRunsOf<PlainTopTrouserPointId>;

/**
 * What the bottom carries. A hem is net by default; this book drafts the bottom
 * line ¼in below the finished length instead — "1 from 0 is the leg length plus
 * ¼″" — so that ¼in is turned up rather than sewn. The same statement CPG
 * Diagram 1 makes as "leg length plus a seam".
 */
const HEM = SEAM_ALLOWANCE;

/**
 * The leg seams are drawn with the tailor's long curve sticks — *"you can use
 * long curve 1 and long curve 2"* — placed between the drafted knee and fork
 * (`curveStick.ts`: two points, an arc interval of the shaper, one similarity, no
 * solve), as on the CPG trousers. The plate draws both knee-to-fork stretches
 * hollowed toward the crease with no figure in the text.
 *
 * - **The underside** takes **Long Curve 2 turned over** — the gentler stick —
 *   walked backward toward its start: on the drawn 24–23 seam to 0.05in rms at
 *   scale 0.99 against 0.19 for the plain run, the clearest single fit among
 *   the English drafts so far.
 * - **The topside** takes **Long Curve 1 turned over, its outside (hip-curve)
 *   edge, walked toward the foot hook**: on the drawn dashed 18–5 hollow to
 *   0.11in rms at scale 1.00 against 0.16 plain.
 */
export const TOPSIDE_STICK: { shaper: StickId; flip: boolean } = { shaper: 'long-curve-1', flip: false };
export const UNDERSIDE_STICK: { shaper: StickId; flip: boolean } = { shaper: 'long-curve-2', flip: true };

export const TOPSIDE_STICK_FROM: SeamFigure = {
  key: 'topsideStickFrom',
  label: 'topside inseam: where on long curve 1 the knee end sits',
  value: 16.0,
  min: 12,
  max: 20,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Long Curve 1 face up, its outside edge walked backward from the knee: leaves the knee within 2° of the continued below-knee rule. Read with the drawn seam registered on its own knee and fork before scoring (scripts/side-seam-sweep.ts; the trace and stretch table are beside the plate): 0.053in rms at scale 1.05, against 0.086 for the straight chord — the drawn 18–5 is nearly straight, and this is the least a shaper gains on any leg here. The turned-over lay chosen against the raw ink sat 0.14 off it, worse than the chord.',
};
export const TOPSIDE_STICK_TO: SeamFigure = {
  key: 'topsideStickTo',
  label: 'topside inseam: where on long curve 1 the fork end sits',
  value: 3.5,
  min: 2.5,
  max: 7,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The fork end of the same lay.',
};
export const UNDERSIDE_STICK_FROM: SeamFigure = {
  key: 'undersideStickFrom',
  label: 'underside inseam: where on long curve 2 the knee end sits',
  value: 33.25,
  min: 29,
  max: 37,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'Long Curve 2 turned over, walked forward from the knee: leaves the knee within 3° of the continued below-knee rule. Read with the drawn seam registered on its own knee and fork before scoring (scripts/side-seam-sweep.ts; the trace and stretch table are beside the plate): 0.022in rms at scale 1.05, against 0.27 for the chord. The lay chosen against the raw ink sat 0.074 off it.',
};
export const UNDERSIDE_STICK_TO: SeamFigure = {
  key: 'undersideStickTo',
  label: 'underside inseam: where on long curve 2 the fork end sits',
  value: 45.5,
  min: 41,
  max: 49,
  step: 0.25,
  unit: 'in',
  basis: 'read',
  why: 'The fork end of the same lay.',
};

export const PLAIN_TOP_LEG_FIGURES: readonly SeamFigure[] = [
  TOPSIDE_STICK_FROM,
  TOPSIDE_STICK_TO,
  UNDERSIDE_STICK_FROM,
  UNDERSIDE_STICK_TO,
];

/** Draft a pair of plain-top trousers. */
export function draftPlainTopTrouserPieces(m: Measures = PLAIN_TOP_EXAMPLE_MEASURES, tuning: SeamTuning = {}): DraftedPieces {
  const p = draftPlainTopTrousers(m).points;

  // The seat line runs from the fly vertical out to the side seam, so carrying it
  // on past 8 names "outward" without writing down a sign. See `outwardFrom`.
  const outward = outwardFrom(p, '7', '8');

  // Side seams first, because the underside's waist edge is pinned to the
  // direction the waistline crosses the side-seam join; then the inseams, because
  // the seat seam crosses them square at the fork.
  const sides: SideSeamRuns = {
    // 10-8-19-16 and 27-26-19-16: the same run below the seat line, through the
    // very same points, because the book says so. Neither carries a point on the
    // fork line — "draw the side-seam from 10 through 8 to 19 (**ignoring point
    // 1**)" is the book telling us in as many words that 1 is not on this seam.
    topside: sideSeamRun(p, { waist: '10', seat: '8', knee: '19', bottom: '16' }, outward),
    underside: sideSeamRun(p, { waist: '27', seat: '26', knee: '19', bottom: '16' }, outward),
  };

  const seams: DraftedSeams = {
    'topside side seam': sides.topside,
    'topside hem': hem(p, '22', '15'),
    // Both inseams are the tailor's shaper placed between the drafted knee and
    // fork — see `PLAIN_TOP_LEG_FIGURES` above.
    'topside inseam': inseamRun(p, '15', '18', '5',
      placeStick(
        TOPSIDE_STICK.shaper,
        tuning['topsideStickFrom'] ?? TOPSIDE_STICK_FROM.value,
        tuning['topsideStickTo'] ?? TOPSIDE_STICK_TO.value,
        p['18'], p['5'], TOPSIDE_STICK.flip,
      ).segments),
    'underside side seam': sides.underside,
    'underside hem': hem(p, '29', '25'),
    'underside inseam': inseamRun(p, '25', '24', '23',
      placeStick(
        UNDERSIDE_STICK.shaper,
        tuning['undersideStickFrom'] ?? UNDERSIDE_STICK_FROM.value,
        tuning['undersideStickTo'] ?? UNDERSIDE_STICK_TO.value,
        p['24'], p['23'], UNDERSIDE_STICK.flip,
      ).segments),
  };

  const seat = buildPlainTopSeatSeam(p, inseamEdges(p, seams), tuning);
  const topside = topsideOutline(p, seams, seat.topside);
  const underside = undersideOutline(p, seams, sides, seat.underside);

  return {
    pieces: [
      makePiece(flipOutline(cutLine(topside)), { label: 'topside' }),
      makePiece(flipOutline(cutLine(underside)), { label: 'underside' }),
    ],
    rings: { topside: flipRing(topside), underside: flipRing(underside) },
    annotations: draftPlainTopTrouserAnnotations(p),
    points: p,
    seams,
  };
}

/**
 * The topside, running: top edge 6–11, the ¼in spring down to 10, side seam to
 * 16, bottom back to 15, inseam up to the fork at 5, then the fly home to 6.
 */
function topsideOutline(p: PlainTopTrouserPoints, seams: DraftedSeams, seatSeam: Path): AllowedRing {
  return {
    start: copy(p['6']),
    stretches: [
      { segments: topsideTopEdge(p).segments, by: TROUSER_ALLOWANCES.waist },
      // 11 -> 10: the ¼in sprung out at the corner. Straight, and deliberately the
      // same shape as the underside's 28 -> 27, which it is sewn to — the book
      // asks for that outright ("make the contour of the spring from 27 to 28
      // correspond with that on the topside from 10 to 11"), and building 28 as
      // the same swing that made 27 is what delivers it.
      { segments: [{ kind: 'line', to: copy(p['10']) }], by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['topside hem']!.segments, by: HEM },
      { segments: seams['topside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 5 -> 13 -> 12 -> 6: the fly, half of the master seat-seam curve.
      { segments: seatSeam.segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The underside, running: the fishtail's back C–F, the top edge on to 28 with the
 * fish dart hanging off it at G, the spring to 27, side seam to 16, bottom to 25,
 * inseam up to 23, then the seat seam home to C.
 */
function undersideOutline(
  p: PlainTopTrouserPoints,
  seams: DraftedSeams,
  sides: SideSeamRuns,
  seatSeam: Path,
): AllowedRing {
  const w = undersideWaistEdge(p, sides).segments;
  const [wideF, wide28] = dartWidest(p);

  return {
    start: copy(p['C']),
    stretches: [
      // C -> F is dead straight — the back of the **fishtail**. F is a corner and
      // meant to be one: it is the point of the tail, exactly as 27 is on CPG
      // Diagram 1. Then the top edge on to G, straight.
      { segments: w.slice(0, 2), by: TROUSER_ALLOWANCES.waist },
      // The dart, taken out. **Double-ended**, so it closes to nothing at G as well
      // as at H: the ring runs down one side to the lower point and back up the
      // other, returning to G. The waist run itself is not interrupted — G is a
      // pinch in the ring, not a gap in the edge.
      //
      // NET, and not because a dart is sewn net: a dart is not an edge of the piece
      // at all, it is a lens taken out of the middle of it. Insetting it would draw
      // a sewing line round a shape that is already the sewing line.
      {
        segments: [
          { kind: 'line', to: copy(wideF) },
          { kind: 'line', to: copy(p['H']) },
          { kind: 'line', to: copy(wide28) },
          { kind: 'line', to: copy(p['G']) },
        ],
        by: 0,
      },
      // ... and on along the last 3½in to the side-seam corner at 28.
      { segments: w.slice(2), by: TROUSER_ALLOWANCES.waist },
      // 28 -> 27: the spring, sewn to the topside's 11 -> 10.
      { segments: [{ kind: 'line', to: copy(p['27']) }], by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['underside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: seams['underside hem']!.segments, by: HEM },
      { segments: seams['underside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 23 -> L -> S -> C: the seat seam, the other half of the master curve.
      { segments: reverseRun(seatSeam).segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * A hem, from 16 across to the inseam, through its named centre point.
 *
 * Flat at both ends so it meets each seam without a corner. The topside hollows
 * ½in **up** to 22 and the underside rounds ¼in **down** to 29; together that is
 * the military hem, the same feature CPG Diagram 1 carries at A and B with 1in and
 * ½in. MTOC states the reason for the topside half outright — "the slight
 * hollowing of the topside, a feature in plain-bottom trousers" — which the other
 * book never does.
 */
function hem(p: PlainTopTrouserPoints, centre: '22' | '29', to: '15' | '25'): SeamRun<PlainTopTrouserPointId> {
  return buildRun(p, '16', [
    {
      kind: 'curve',
      to: centre,
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: sub(p[to], p['16']) }],
    },
    { kind: 'curve', to, shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

/** The topside's finished top edge, 6 to 11, dead level — both ends on the 2 line. */
function topsideTopEdge(p: PlainTopTrouserPoints): Path {
  return { start: copy(p['6']), segments: [{ kind: 'line', to: copy(p['11']) }] };
}

/**
 * The underside's waist edge: the fishtail's straight back C–F, then the top edge
 * "28–F–C" walked the other way, **unbroken**, with G a knot on it.
 *
 * The dart takes nothing out of this edge. It is a **fish** — tailor-confirmed,
 * correcting a first reading that made it Diagram 3's kind, open at the waist — so
 * it closes to nothing at G as well as at H, and sewing it up moves this edge not at
 * all. That is why there is no mouth to pin here and no pair of cut corners that have
 * to become one stitch: `undersideOutline` routes the lens in and back out at G, and
 * the edge itself runs straight through. Diagram 1 does the same at its own 28.
 *
 * **Pinned at 28**, to whatever makes the waistline carry straight on across the
 * side seam into the topside's top edge. That is the tailor's requirement rather
 * than either book's drawing, and `waistline.ts` works the direction out. The whole
 * correction goes here, into the F→28 sweep, because that stretch is the one thing
 * on this edge the book never quantifies — C, F and the dart are all measured, and
 * `TOPSIDE_WAIST_GIVE_DEG` is 0, so the level top edge 6–11 stays exactly as drawn.
 *
 * **Free at F**, deliberately: the tip of a fishtail is a corner in the book, not
 * something to smooth away.
 *
 * **Straight from F to G, and it is the construction that makes it so.** G is placed
 * 3½in from 28 *toward F*, so F, G and 28 are collinear by definition; a run that has
 * to pass through all three and is asked for no bow between them is a straight edge,
 * and the engraving draws that stretch straight. It also removes what would otherwise
 * be a circularity — "G from 28 is about 3½in" is measured along the top edge, and if
 * that edge were curved between them the chord would not be the measurement. It is
 * straight, so it is.
 *
 * The bend the blend asks for therefore all falls in the last 3½in, G to 28, which is
 * where the book's own drawing puts what shaping there is.
 */
function undersideWaistEdge(p: PlainTopTrouserPoints, sides: SideSeamRuns): Path {
  const join = joinSides(sideSeamEdgesFrom(p, sides));
  const { leaving } = crossingDirections(
    sewnFlat(join.onto, join.moving),
    // The topside's top edge arriving at 11. Dead straight, so its chord is its
    // direction anywhere along it.
    sub(p['11'], p['6']),
    // Only a landmark naming which way any give would be spent, and there is none
    // to spend. The chord back up the sweep will do.
    sub(p['F'], p['28']),
    TOPSIDE_WAIST_GIVE_DEG,
  );

  // Three stretches, so both C→F and F→G land on segment boundaries: the ring splices
  // the fish's lens in at G, and needs nothing subdivided to do it.
  const run = buildRun(p, 'C', [
    { kind: 'line', to: 'F' },
    { kind: 'line', to: 'G' },
    {
      kind: 'curve',
      to: '28',
      shape: [
        { kind: 'smooth', end: 'start' },
        // Negated: `leaving` is how the edge sets off from 28 travelling round the
        // garment, and this run reaches 28 from the other side.
        { kind: 'tangent', end: 'end', dir: scale(leaving, -dist(p['G'], p['28'])) },
      ],
      // This stretch has to inflect, and it is the documented kind that has to
      // (§4b) — the same shape of argument as Diagram 1's own last waist stretch.
      // G is placed 3½in from 28 **toward F**, so all three are on one line; the run
      // arrives at G along that line, because F to G is straight; and the blend
      // requires it to leave 28 turned 4.517° off it. A curve that sets off along its
      // own chord and ends at an angle to it has to bow away and come back, and no
      // curve of one sign of bend does that.
      //
      // The shaper refused it first, which is how the geometry got looked at at all
      // (§6 method 8). It is worth writing down what the alternative was, because the
      // free-tangent test (§4b) does find one: bow F→G as well, so the tangent at G
      // straddles the chord, and the inflection goes. That was rejected because the
      // tangent at G is then a figure nobody gives — the book places G on a line and
      // draws that stretch straight — and it would have to be filed as a guess. The
      // inflection it buys back is **0.035in over 3½in**, a thirty-second, against an
      // invented tangent on a measured edge. Cheaper to keep the line and say so.
      opts: { allowInflection: true },
    },
  ]);
  return { start: copy(p['C']), segments: run.segments };
}

/**
 * The dart's two widest points: half `DART_WIDTH` either side of its widest station,
 * square to the dart's own axis G→H.
 *
 * A **fish** — widest in the middle and closing to nothing at *both* ends, at G up on
 * the waist edge and at H down in the body of the piece. Tailor-confirmed: "dart is a
 * fish the same as the other." So it is a lens taken out of the cloth and not a notch
 * cut into the waist, which is why the waist run passes through G with no gap in it.
 *
 * Returned nearer-F first, so the ring — which travels C → F → G → 28 — meets that
 * side of the lens first and traverses it against the outline's own direction, which
 * is what makes its area subtract.
 */
function dartWidest(p: PlainTopTrouserPoints): [Point, Point] {
  return mouthOf({ from: p['G'], to: p['H'] }, fishWidest(p), DART_WIDTH, p['F']);
}

/**
 * Where along the dart the fish is at its widest: **where it crosses the waistline**.
 *
 * The tailor: *"fish dart is going to be widest at waist."* That is a construction, not
 * a figure, and MTOC gives the line to use — D→27 is where the book applies the waist
 * measure (*"place this amount at D and continue to 27… making the total amount ½ waist
 * plus 2″"*), so D→27 **is** the underside's waistline. The waist edge above it, 28–F–C,
 * is the top of the piece and not the waist.
 *
 * That is the same construction as CPG Diagram 1, where the fish runs 28 → 29 → 30 and
 * 29 is the crossing of the underside waistline. The two books agree on the feature and
 * on how to place it.
 *
 * **It is a construction and not a borrowed fraction.** Diagram 1's crossing lands
 * 0.4289 of the way along its own dart, and transplanting that fraction here — MTOC
 * names no such point, and a fish has to have a belly somewhere — comes within 0.17in
 * of this crossing's own **0.400** on a 6in dart. Close, and still the wrong instrument:
 * a construction that follows this draft's own lines beats a number carried over from
 * another draft, however well the two agree.
 */
function fishWidest(p: PlainTopTrouserPoints): Point {
  return rayMeetsLine(p['G'], sub(p['H'], p['G']), p['D'], p['27']);
}

/**
 * Each piece's side seam, walked from its waist corner down the leg.
 *
 * The corners are 11 and 28, not 10 and 27: the 11-to-10 and 28-to-27 stretches are
 * the ¼in sprung out at the top of the seam, they are sewn to each other, and so the
 * stitching starts above them. A named function rather than an inline spec entry
 * because `undersideWaistEdge` needs this join while the seams record is still
 * being built.
 */
function sideSeamEdgesFrom(p: PlainTopTrouserPoints, runs: SideSeamRuns): JoinEdges {
  return {
    onto: { start: copy(p['11']), segments: [{ kind: 'line', to: copy(p['10']) }, ...runs.topside.segments] },
    moving: { start: copy(p['28']), segments: [{ kind: 'line', to: copy(p['27']) }, ...runs.underside.segments] },
  };
}

/**
 * The four joins, derived from what MTOC's Diagram 2 decides —
 * `trouserPieces.ts#trouserJoinGeometry` holds the formula, and everything reads
 * `(points, seams)` so the table, the tests and the blend cannot drift apart.
 * What this draft's figures mean:
 *
 * - **The seat seam is sewn up to C**, the corner the fishtail forks from — so, by
 *   the tailor's rule for a fishtail back, the two tails above it are sewn
 *   separately and `backCrossingEdges`' angle is the fork, not a corner.
 * - **The fly crossing is square without being asked**, as CPG Diagrams 1 and 3
 *   are: 6 to 11 is level and the fly seam runs dead vertical up the 12–9–6 line —
 *   the case the tailor described as "a right angled corner". MTOC gets it for
 *   free by the same construction, in a book that never mentions the requirement.
 * - The forks are **5 and 23**; the side-seam corners **11 and 28**.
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
} = trouserJoinGeometry<PlainTopTrouserPointId>({
  topEdge: (p) => topsideTopEdge(p),
  waistEdge: (p, seams) => undersideWaistEdge(p, sideSeamRuns(seams)),
  inseamForks: { topside: '5', underside: '23' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildPlainTopSeatSeam,
});
