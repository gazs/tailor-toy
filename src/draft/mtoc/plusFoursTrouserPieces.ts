/**
 * Assembling MTOC Diagram 8's points into four finished pattern pieces.
 *
 * Same approach as `plainTopTrouserPieces.ts` — see that file's header, and
 * `trouserPieces.ts`'s for where the line falls between what is true of every
 * trouser and what is this diagram's. The seat seam is not built here either:
 * `plusFoursSeatSeam.ts` builds it as one curve across both pieces so it stays
 * continuous when they are sewn.
 *
 * ---------------------------------------------------------------------------
 * THE ONE THING THIS DRAFT CANNOT TAKE FROM `trouserPieces.ts`
 * ---------------------------------------------------------------------------
 * **The leg.** `sideSeamRun` rules the seam straight from the knee to the bottom,
 * which is the straight-legged drafts' reading rather than a fact about trousers.
 *
 * Here it does not hold. Below the small the plus-four
 * is a **bag**: both seams run very nearly plumb for most of the drop and then
 * turn in hard over the last two or three inches to reach the hem, which is
 * gathered into the garter. The engraving holds the topside's inseam within 0.2in
 * of plumb for seven inches and then swings it 1.7in across in three. A straight
 * segment there would draw a tapered trouser leg with a plus-four's hem on it.
 *
 * So this draft builds its own two leg runs, and the shape is **derived, not
 * guessed** — no depth figure is invented anywhere in it. Every stretch is pinned
 * by two things the book actually decides:
 *
 * - **Plumb at the small.** "Square down from 15 to 16" and "square down from 0
 *   to 17; 18 from 17 is 2in" put 16, 17, 18 and 19 on plumb lines the cutter
 *   rules, and the seams run along them there — the engraving agrees to 0.03in
 *   over the four inches either side of 16.
 * - **The ruler lifts there.** Curvature runs out to nothing at the small, so the
 *   bag below it starts as a continuation of the straight leg above and finds the
 *   hem on its own. That is one constraint, not a figure, and it is what leaves
 *   the bend where the drawing puts it — late, and all in one direction.
 *
 * Two other things are this draft's own and worth naming up front:
 *
 * - **The bottom is a seam, not a hem.** It is set into the garter (Section B),
 *   so `BOTTOM` carries the section's ¼in rather than `TROUSER_ALLOWANCES.hem`'s
 *   nothing. The book does not say; see the source README's question list.
 * - **Four pieces.** The waistband and the garter are drafted, because the book
 *   drafts them — Sections A and B — exactly as Diagram 3's band is.
 *
 * Everything is computed in drafting space (y up) and flipped once at the end.
 */

import { fitThrough } from '../../geom/fit';
import { applyToPath, fromTranslate } from '../../geom/mat';
import { bbox, reverseRun } from '../../geom/path';
import type { Path, Point, Segment } from '../../geom/types';
import { dist, normalize, scale, sub } from '../../geom/vec';
import { makePiece } from '../../model/scene';
import { SEAM_ALLOWANCE } from '../measures';
import { cutLine, TROUSER_ALLOWANCES, type AllowedRing } from '../allowances';
import { buildRun, runFrom, type SeamRun } from '../seams';
import { joinSides, sewnFlat, type JoinEdges } from '../joins';
import { crossingDirections, TOPSIDE_WAIST_GIVE_DEG } from '../waistline';
import {
  copy,
  withCuts,
  FLIP,
  flipOutline,
  flipRing,
  type DraftedPieces as DraftedPiecesOf,
  type DraftedSeams as DraftedSeamsOf,
} from '../pieces';
import {
  HIP_FULLNESS,
  outwardFrom,
  sideSeamRuns,
  trouserJoinGeometry,
  type SideSeamRuns as SideSeamRunsOf,
} from '../trouserPieces';
import { buildPlusFoursSeatSeam } from './plusFoursSeatSeam';
import { draftPlusFoursAnnotations } from './plusFoursTrouserAnnotations';
import { bandEndGeometry } from './pleatedTopTrousers';
import {
  PLUS_FOURS_EXAMPLE_MEASURES,
  draftPlusFours,
  plusFoursDartMouth,
  type PlusFoursMeasures,
  type PlusFoursPointId,
  type PlusFoursPoints,
} from './plusFoursTrousers';

export type DraftedSeams = DraftedSeamsOf<PlusFoursPointId>;
export type DraftedPieces = DraftedPiecesOf<PlusFoursPointId>;
export type SideSeamRuns = SideSeamRunsOf<PlusFoursPointId>;

/**
 * What the bottom carries.
 *
 * **A seam, because the bottom is a seam.** The leg is gathered into the garter,
 * so this edge is stitched to another piece rather than turned under — which is
 * why `TROUSER_ALLOWANCES.hem`'s nothing is the wrong default here. Diagram 8
 * states no figure; the ¼in is the one Diagram 2 states for its whole draft
 * ("allowance has been made for ¼″ seams throughout this draft") and the tailor's
 * own rule of thumb for a seam. **A judgement call**, listed in the source README.
 */
const BOTTOM = SEAM_ALLOWANCE;

/**
 * Plumb — straight down. The direction both seams run at the small, off the two
 * lines the book squares down there. Magnitude is ignored by `tangent`.
 */
const PLUMB: Point = { x: 0, y: -1 };

/**
 * The three cuts, and what they take out.
 *
 * > "The bottoms are usually **reduced to the size of the small band** by taking out
 * > two or three cuts, as illustrated here." … "Take out three small cuts at both
 * > topside and underside, and complete the draft."
 *
 * **The tailor**, on the drawing and on why they are there: *"the illustration shows
 * 3 small darts on the line of 11-9-12, split evenly"*, and *"this is because the
 * plus fours will be tight at (+4″ from) the knee."* So the bottom is a **fitted**
 * line, not a gathered one: the whole reduction is darted out, which is what the
 * book's own "reduced to the size of the small band" says and what rules out the
 * alternative it names in the next sentence (cut nearer the band and ease the excess
 * in).
 *
 * **The width falls out of the book's arithmetic and is not a figure of ours.** The
 * bottom is drafted `¼ small plus 1″` each side of the leg centre, so each side
 * carries exactly **1in over** a quarter of the small — and the cuts take that inch
 * back. Two inches a piece, three cuts, ⅔in each. It adds up on both pieces at once:
 *
 * | | drafted | cuts out | left | |
 * | --- | --- | --- | --- | --- |
 * | topside 11–12 | 8¼ | 2 | 6¼ | = ½ small |
 * | underside 26–28 | 9¼ | 2 | 7¼ | = ½ small + 1in |
 *
 * — and 6¼ + 7¼ is 13½, which is the small plus four ¼in turnings, the same closing
 * sum `test/draft/inseams.test.ts` pins at the knee on every English draft. The
 * underside's surviving inch is the seam device, not fullness, so it is not cut away.
 *
 * **Where they sit is read from the engraving, as a ratio along one line** — the one
 * currency a reduced plate keeps honest. Measured through the plate fit, the three
 * drawn mouths sit at 0.210, 0.561 and 0.874 of the bottom. Against **1/6, 1/2, 5/6**
 * — a cut centred in each of three equal thirds — the residuals are +0.043, +0.061,
 * +0.041: a constant offset, which is what a plate whose 11 is its worst landmark
 * (0.615in) produces. Against the quarter points 1/4, 1/2, 3/4 they are −0.040,
 * +0.061, +0.124, fanning out threefold. So: thirds, and the middle cut lands exactly
 * on 9 — which is why the tailor named the line "11-9-12" rather than "11-12".
 */
export const CUTS = 3;
export const CUT_EXCESS_A_SIDE = 1;

/**
 * How far each cut reaches up the piece. **A guess**, and the only figure in the
 * three cuts that is one: the book gives neither a length nor a hint, calling them
 * only "small". Off the engraving, whose three drawn V's stand 1.8in, 1.5in and 1.5in
 * above the hem. Listed for the tailor with the rest.
 */
const CUT_REACH = 1.6;

/** Draft a pair of plus fours, plus the waistband and the garter. */
export function draftPlusFoursPieces(m: PlusFoursMeasures = PLUS_FOURS_EXAMPLE_MEASURES): DraftedPieces {
  const p = draftPlusFours(m).points;

  // The small's line runs from the leg centre out to the side seam, so carrying
  // it on past 18 names "outward" without writing down a sign. See `outwardFrom`.
  const outward = outwardFrom(p, '8', '18');

  const topsideSide = topsideSideSeam(p, outward);
  const sides: SideSeamRuns = {
    topside: topsideSide,
    underside: undersideSideSeam(p),
  };

  const seams: DraftedSeams = {
    'topside side seam': sides.topside,
    'topside bottom': bottomEdge(p, '13', '14', '11'),
    'topside inseam': inseam(p, '11', '16', '3'),
    'underside side seam': sides.underside,
    'underside bottom': bottomEdge(p, '28', '9', '26'),
    'underside inseam': inseam(p, '26', '25', '3x'),
  };

  const seat = buildPlusFoursSeatSeam(p, inseamEdges(p, seams));
  const topside = topsideOutline(p, seams, seat.topside);
  const underside = undersideOutline(p, seams, sides, seat.underside);
  const flat = [cutLine(topside), cutLine(underside)];

  return {
    pieces: [
      makePiece(flipOutline(cutLine(topside)), { label: 'topside' }),
      makePiece(flipOutline(cutLine(underside)), { label: 'underside' }),
      makePiece(besideThePieces(waistband(p), flat, 0), { label: 'waistband' }),
      makePiece(besideThePieces(garter(p), flat, 1), { label: 'garter' }),
    ],
    rings: { topside: flipRing(topside), underside: flipRing(underside) },
    annotations: draftPlusFoursAnnotations(p),
    points: p,
    seams,
  };
}

// ---------------------------------------------------------------------------
// THE LEG
// ---------------------------------------------------------------------------

/**
 * The topside's side seam, walked from the waist corner down: 5 → 19 → 18 → 13.
 *
 * Three stretches, and the book names all four points — "shape the side-seam from
 * 5 through 19 and 18 to 13":
 *
 * 1. **The hip**, 5 to the fork line at 19, standing `HIP_FULLNESS` off the chord
 *    toward the outside. The shared figure, because no draft states one.
 * 2. **The thigh**, 19 to the small at 18. 19 and 18 are both exactly 2in outside
 *    the main construction line, so they sit on **one plumb line** — the seam
 *    arrives plumb at 18 and carries whatever bow it needs on the way, which is
 *    the fullness over the thigh. Nothing is asked for: the bow is whatever
 *    settling from the hip's bearing onto plumb costs, and the engraving draws
 *    about ¼in of it.
 * 3. **The bag**, 18 down to the bottom corner at 13, leaving plumb with the
 *    ruler lifted. See the file header — this is the stretch that is not a
 *    straight leg.
 */
function topsideSideSeam(p: PlusFoursPoints, outward: Point): SeamRun<PlusFoursPointId> {
  return buildRun(p, '5', [
    {
      kind: 'curve',
      to: '19',
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'depth', by: HIP_FULLNESS, toward: outward }],
    },
    {
      kind: 'curve',
      to: '18',
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }],
      // 19 and 18 are on one plumb line, so this stretch's chord *is* plumb — and
      // arriving plumb therefore means arriving along its own chord. A curve that
      // sets off a fraction off the chord and lands on it has to bow away and come
      // back: the documented inflection case (§4b), and the same shape of argument
      // the plain-top's last waist stretch makes. It buys 0.03in of S over fifteen
      // inches, which is a thirty-second, against inventing a bearing at 18 that
      // the two squared-down lines already give.
      opts: { allowInflection: true },
    },
    bag('13'),
  ]);
}

/**
 * The underside's side seam, walked from the waist corner down: 24 → 27 → 28.
 *
 * Two stretches, because the book gives it only three points — "shape the
 * side-seam from 24 through 27 to 28" — where the topside has four. It has no
 * fork-line point, so there is nowhere on it to put a hip depth and the top
 * stretch spans waist to small in one. Both its ends are therefore pinned rather
 * than measured, and neither figure is invented:
 *
 * - **It leaves 24 flat**, the way the topside leaves 5 — the seam sets off
 *   straight off the waist rather than turning out of it.
 * - **It arrives plumb at 27**, where the topside is plumb at 18, so the two run
 *   parallel through the small.
 *
 * Then the same `bag` as the topside's, down to 28.
 *
 * **The two seams still leave their corners 2.8° apart**, which the draft table
 * prints and this does not try to hide. It is the same open question the two
 * sibling MTOC drafts carry (7.36° on the plain-top, 2.52° on the pleated-top) and
 * it has the same cause: the book fixes the underside's side seam by different
 * devices from the topside's, and the two do not have to agree at the corner. It
 * *can* be closed by pinning this departure to the topside's bearing at 5, but the
 * price is a quarter-inch S over the twenty-five inches to the
 * small, which is a shape nobody asked for on the piece's longest edge. A reported
 * 2.8° is better than an invented wave; the tailor gets asked instead.
 */
function undersideSideSeam(p: PlusFoursPoints): SeamRun<PlusFoursPointId> {
  return buildRun(p, '24', [
    {
      kind: 'curve',
      to: '27',
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: PLUMB }],
    },
    bag('28'),
  ]);
}

/**
 * The bag: from the small down to a bottom corner, leaving **plumb** with the
 * **ruler lifted**.
 *
 * Two constraints, both at the same end and both the book's — the seam runs along
 * the plumb line squared down from 0 or from 15, and the curvature runs out to
 * nothing there so the straight leg above carries on into it with no corner and
 * no bow. Everything after that is the curve finding the corner, which is what
 * puts the whole bend in the last third of the drop and leaves the top of the run
 * parallel-sided. No figure is invented; see the file header.
 */
function bag(to: PlusFoursPointId): {
  kind: 'curve';
  to: PlusFoursPointId;
  shape: [{ kind: 'tangent'; end: 'start'; dir: Point }, { kind: 'flat'; end: 'start' }];
} {
  return {
    kind: 'curve',
    to,
    shape: [
      { kind: 'tangent', end: 'start', dir: PLUMB },
      { kind: 'flat', end: 'start' },
    ],
  };
}

/**
 * An inseam, walked from the bottom corner up through the small to the fork.
 *
 * The same two-stretch shape as `trouserPieces.ts#inseamRun`, with the ruled lower
 * leg replaced by `bag` run the other way about — plumb and flat at the small,
 * free at the hem. The fork stretch is unchanged and arrives **flat**, which is
 * the bargain `seatSeam.ts` needs to cross it square.
 *
 * The book, for the topside: *"Square down from 15 to 16 and shape the leg-seam to
 * 11, running its upper part into point 3."* And for the underside: *"Shape the
 * leg-seam from 3x through 25 to 26."* Three points each, and 16 and 25 are the
 * middle one in both.
 */
function inseam(
  p: PlusFoursPoints,
  bottom: PlusFoursPointId,
  small: PlusFoursPointId,
  fork: PlusFoursPointId,
): SeamRun<PlusFoursPointId> {
  return buildRun(p, bottom, [
    {
      kind: 'curve',
      to: small,
      shape: [{ kind: 'tangent', end: 'end', dir: PLUMB }, { kind: 'flat', end: 'end' }],
    },
    {
      kind: 'curve',
      to: fork,
      shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }],
    },
  ]);
}

/**
 * The bottom, from the side-seam corner across to the inseam corner through its
 * named middle point.
 *
 * Flat at both ends so it meets each seam without a corner in the *curve* — the
 * corners at 13/11 and 28/26 are real ones and belong to the ring, not to this
 * run. The topside's middle point is 14 and the edge bows **out** ("adding about
 * ⅜″ round"); the underside's is 9 and the edge is **hollowed** to pass through
 * it. Together they are the same device the plain-top uses at 22 and 29, turned
 * round: there the topside is hollowed for a plain bottom that falls on the
 * instep, here it is rounded for a bottom that is gathered into a band.
 */
function bottomEdge(
  p: PlusFoursPoints,
  from: PlusFoursPointId,
  centre: PlusFoursPointId,
  to: PlusFoursPointId,
): SeamRun<PlusFoursPointId> {
  return buildRun(p, from, [
    {
      kind: 'curve',
      to: centre,
      shape: [{ kind: 'flat', end: 'start' }, { kind: 'tangent', end: 'end', dir: sub(p[to], p[from]) }],
    },
    { kind: 'curve', to, shape: [{ kind: 'smooth', end: 'start' }, { kind: 'flat', end: 'end' }] },
  ]);
}

// ---------------------------------------------------------------------------
// THE TWO SHAPED PIECES
// ---------------------------------------------------------------------------

/**
 * A piece's bottom, with its three cuts taken out.
 *
 * The width of each is the piece's own excess divided by `CUTS` — and the excess is
 * the two inches the book adds at 11 and 12, which the underside carries unchanged
 * (its extra half inch a side at 26 and 28 is the seam device and survives the
 * cutting). `into` names which way the V's point: up the leg, toward the small.
 */
function cutBottom(p: PlusFoursPoints, bottom: SeamRun<PlusFoursPointId>, from: PlusFoursPointId): Path {
  const edge: Path = { start: copy(p[from]), segments: bottom.segments };
  // Up the leg, toward the small — a landmark rather than a sign, as everywhere here.
  return withCuts(edge, { count: CUTS, width: (2 * CUT_EXCESS_A_SIDE) / CUTS, reach: CUT_REACH }, p['8']);
}


/**
 * The topside, running: top edge 4–5 (the two pleats folded into it), side seam to
 * 13, bottom back to 11, inseam up to the fork at 3, then the front home to 4.
 *
 * **No sprung stub at the waist corner.** Diagram 2 marks 10 and springs ¼in up to
 * 11; Diagram 8 sets 5 on the waist line and the side seam starts there, exactly
 * as Diagram 3's does, because a separate band takes the top.
 */
function topsideOutline(p: PlusFoursPoints, seams: DraftedSeams, seatSeam: Path): AllowedRing {
  return {
    start: copy(p['4']),
    stretches: [
      { segments: topsideTopEdge(p).segments, by: TROUSER_ALLOWANCES.waist },
      { segments: seams['topside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // The bottom, with the three cuts taken out of it. NET where the V's go: a
      // cut is not an edge of the piece, it is cloth taken out of the middle of
      // one, so insetting it would draw a sewing line round the sewing line.
      { segments: cutBottom(p, seams['topside bottom']!, '13').segments, by: BOTTOM },
      { segments: seams['topside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 3 -> 7 -> 6 -> 4: the front, half of the master seat-seam curve.
      { segments: seatSeam.segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The underside, running: the top edge from the sprung corner at 23s out to 24
 * with the dart's notch cut into it, side seam to 28, bottom back to 26, inseam up
 * to 3x, then the seat seam home.
 */
function undersideOutline(
  p: PlusFoursPoints,
  seams: DraftedSeams,
  sides: SideSeamRuns,
  seatSeam: Path,
): AllowedRing {
  return {
    start: copy(p['23s']),
    stretches: [
      // The dart is NET, and not because a dart is sewn net: it is not an edge of
      // the piece at all. Insetting it would draw a sewing line round a shape that
      // is already the sewing line. Same treatment as Diagram 3's.
      { segments: undersideWaistEdge(p, sides).segments, by: TROUSER_ALLOWANCES.waist },
      { segments: seams['underside side seam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      { segments: cutBottom(p, seams['underside bottom']!, '28').segments, by: BOTTOM },
      { segments: seams['underside inseam']!.segments, by: TROUSER_ALLOWANCES.longSeam },
      // 3x -> 20 -> 22 -> 23s: the seat seam, the other half of the master curve.
      { segments: reverseRun(seatSeam).segments, by: TROUSER_ALLOWANCES.rise },
    ],
  };
}

/**
 * The topside's finished top edge, 4 to 5, dead level — both ends on the waist
 * line. The 3in of pleat is inside it and folded away, not cut out, so the edge
 * runs straight through both mouths.
 */
function topsideTopEdge(p: PlusFoursPoints): Path {
  return { start: copy(p['4']), segments: [{ kind: 'line', to: copy(p['5']) }] };
}

/**
 * The underside's top edge: straight from the sprung corner at 23s as far as the
 * dart, the dart's notch, then a shaped last stretch into 24.
 *
 * **Straight to the dart, and the draft's own arithmetic says so.** 23 lies on the
 * line from 23s to 24 to within 0.023in — the spring is measured square off the
 * seat line and 24 is measured along the waist line, two different rules — so the
 * engraving's single unbroken edge through 23 is what the reading predicts rather
 * than what it was fitted to. See the source README, "the check that closes".
 *
 * **Pinned at 24**, to whatever makes the waistline carry straight on across the
 * side seam into the topside's top edge — the tailor's requirement rather than the
 * book's drawing, worked out by `waistline.ts`. All of that correction falls in the
 * last stretch, G to 24, because it is the one part of this edge the book does not
 * measure.
 *
 * **The hollow is one bow, not a wave, and the dart's truing is what buys it** —
 * the same argument as Diagram 3's, which has the same open V dart on the same
 * kind of banded top. Closing an open dart rotates everything past the mouth about
 * the apex by the mouth's own angle, so the flat edge should leave the mouth
 * counter-rotated by exactly that; that kink is the off-chord departure the single
 * bend needs.
 */
function undersideWaistEdge(p: PlusFoursPoints, sides: SideSeamRuns): Path {
  const [far, near] = plusFoursDartMouth(p['G'], p['23s']);
  const apex = p['H'];
  const span = dist(near, p['24']);

  const join = joinSides(sideSeamEdgesFrom(p, sides));
  const { leaving } = crossingDirections(
    sewnFlat(join.onto, join.moving),
    // The topside's top edge arriving at 5. Dead straight, so its chord is its
    // direction anywhere along it.
    sub(p['5'], p['4']),
    // Only a landmark naming which way any give would be spent — the chord back
    // up the edge toward the seat seam.
    sub(p['23s'], p['24']),
    TOPSIDE_WAIST_GIVE_DEG,
  );

  const truing = Math.atan2(far.y - apex.y, far.x - apex.x) - Math.atan2(near.y - apex.y, near.x - apex.x);
  const straightOn = normalize(sub(p['24'], p['23s']));
  const cosT = Math.cos(-truing);
  const sinT = Math.sin(-truing);
  const departure = { x: straightOn.x * cosT - straightOn.y * sinT, y: straightOn.x * sinT + straightOn.y * cosT };

  // Half-span handles, as Diagram 3's needs: with the start only the truing angle
  // off the chord and the end a few degrees off it, full handles push the control
  // polygon into an S.
  const blend = fitThrough([copy(near), copy(p['24'])], {
    startTangent: scale(departure, span / 2),
    // Negated: `leaving` is how the edge sets off from 24 travelling round the
    // garment, and this run reaches 24 from the other side.
    endTangent: scale(leaving, -span / 2),
  });

  return {
    start: copy(p['23s']),
    segments: [
      { kind: 'line', to: copy(far) },
      { kind: 'line', to: copy(apex) },
      { kind: 'line', to: copy(near) },
      ...blend,
    ],
  };
}

/**
 * Each piece's side seam, walked from its own waist corner down the leg. Both are
 * drafted from the corner already — no sprung stub above the seam on this draft,
 * as on Diagram 3 and for the same reason: a separate band takes the top. A named
 * function rather than an inline spec entry because `undersideWaistEdge` needs
 * this join while the seams record is still being built.
 */
function sideSeamEdgesFrom(p: PlusFoursPoints, runs: SideSeamRuns): JoinEdges {
  return {
    onto: runFrom(p, runs.topside, '5'),
    moving: runFrom(p, runs.underside, '24'),
  };
}

/**
 * The four joins, derived from what MTOC's Diagram 8 decides —
 * `trouserPieces.ts#trouserJoinGeometry` holds the formula. What this draft's
 * figures mean:
 *
 * - **The seat seam is sewn right up to 23s** — no fishtail on a banded draft, so
 *   the top edge genuinely crosses the centre-back join, as Diagram 3's does. The
 *   seam leaves 23s square to that edge; `plusFoursSeatSeam.ts` pins it there.
 * - **The fly crossing is square without being asked**: 4 to 5 is level and the
 *   front edge runs dead vertical up the 2–6–4 line, which is the case the tailor
 *   described as "a right angled corner".
 * - The forks are **3 and 3x**; the side-seam corners **5 and 24**.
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
} = trouserJoinGeometry<PlusFoursPointId>({
  topEdge: (p) => topsideTopEdge(p),
  waistEdge: (p, seams) => undersideWaistEdge(p, sideSeamRuns(seams)),
  inseamForks: { topside: '3', underside: '3x' },
  sideSeamEdges: sideSeamEdgesFrom,
  seatSeam: buildPlusFoursSeatSeam,
});

// ---------------------------------------------------------------------------
// SECTIONS A AND B
// ---------------------------------------------------------------------------

/**
 * The waistband, from its own drafted points wb0–wb5 — the book's 0–5.
 *
 * **Diagram 3's band, instruction for instruction**, so the shape is that draft's
 * and the tailor's correction to it applies here unchanged: *"the two long sides
 * start out parallel at 4-O. the side at 3 turns gently but keeps going straight
 * after that. the other side bends smoothly into 5. when it reaches 5 it is a right
 * angle to the 5-2 line."* The ring runs: the end 0→4; the far edge 4→5 as one fair
 * curve, parallel to the band at 4 and square to the end at 5; the end 5→2
 * straight; then the near edge home as two straights with the gentle turn at 3.
 *
 * No allowances: the 2¼in depth *is* band-plus-two-seams and the length *is* half
 * waist plus two seams, the book folding its allowance into the draft both ways.
 *
 * The optional front extension — *"an extension of 2¼″ is shown by the dash lines:
 * this is sometimes adopted"* — is left off, being the book's own option.
 */
function waistband(p: PlusFoursPoints): Path {
  const { arrivalAt5 } = bandEndGeometry(p['wb0'], p['wb1']);
  const span = dist(p['wb4'], p['wb5']);
  const farEdge = fitThrough([copy(p['wb4']), copy(p['wb5'])], {
    startTangent: scale(normalize(sub(p['wb1'], p['wb0'])), span),
    endTangent: scale(arrivalAt5, span),
  });

  return {
    start: copy(p['wb0']),
    segments: [
      { kind: 'line', to: copy(p['wb4']) },
      ...farEdge,
      { kind: 'line', to: copy(p['wb2']) },
      { kind: 'line', to: copy(p['wb3']) },
      { kind: 'line', to: copy(p['wb0']) },
    ],
  };
}

/**
 * The garter, Section B: a strip `small + ½in` long and 2½in wide, with a tapered
 * end beyond 1.
 *
 * The band that buttons at the small, which is the whole reason that measure is
 * taken. The straight part is the book's outright; the end is *"taper off, **as
 * indicated**"*, so the engraving is the instruction and the shape is replicated
 * from it rather than simplified. It has three parts, and `GARTER_TAPER` in
 * `plusFoursTrousers.ts` has the measurements:
 *
 * 1. an **S-shaped sweep in** over 2in, from the full 2½in to a 1¼in tab — half the
 *    width, a quarter off each side. Both ends of it run *along* the strip, which is
 *    what makes it an S and not a chamfer;
 * 2. the **tab**, 1½in of parallel;
 * 3. a **gable**, ½in to a point on the centre line.
 */
function garter(p: PlusFoursPoints): Path {
  const along = normalize(sub(p['g1'], p['g2']));

  // ONE edge is drawn, and the other is its exact mirror in the strip's centre line
  // — the tailor: *"this piece should be horizontally symmetrical."* Built as two
  // separate curves they stop being each other's reflection: fitted from the tab
  // back toward the full width, the far one puts its hook at the wrong end. A
  // mirror cannot drift.
  //
  // The near edge is one **swoop** from the full width at g1, through the tongue's
  // waist at g6, to the gable's shoulder at g7, arriving along the strip — *"its ok
  // if the line only straightens out to a right angle about 1/2in away from the end
  // of the line."* So it is asked to be parallel only where the gable begins, and
  // everything before that is curve. It also passes through a waist that is NARROWER
  // than the shoulder it ends on, which is the tailor's *"it's ok if the curve
  // slightly narrows the piece to be narrower than at the end"* — a J with a belly.
  //
  // Two readings of this edge the trace of the engraving rules out. A symmetric
  // **S**, both ends pinned along the strip, puts the bend in the middle and leaves
  // no corner at the full width; it is what sampling the drawn edge at 20px suggests,
  // where noise makes the rate look as if it peaks mid-run. A clothoid **flat at the
  // tab end** goes to the other extreme,
  // spending 33% of the inset in the first tenth of the run against the drawing's 3%
  // and departing at 50.8° against ~21°. Sampled at 10px the drawn rate is a slant
  // that eases off — which is neither.
  // Two stretches, and what they share is the whole point: at the **narrowest** of a
  // tongue the edge runs parallel to the axis, so `along` is pinned at g6 from both
  // sides. That is what puts the waist at 1¾in from the tip instead of wherever a
  // fair curve through three points happens to dip — fitted as one run it came out at
  // 1¼in, which is not what was asked for.
  //
  // The flare beyond it is ¹⁄₁₆in over 1¼in, parallel at both ends, so the shoulder is
  // a local maximum and the edge is square to the end when it reaches the gable.
  const swoop = fitThrough([copy(p['g1']), copy(p['g6'])], {
    endTangent: scale(along, dist(p['g1'], p['g6'])),
  });
  const flare = fitThrough([copy(p['g6']), copy(p['g7'])], {
    startTangent: scale(along, dist(p['g6'], p['g7'])),
    endTangent: scale(along, dist(p['g6'], p['g7'])),
  });
  const edge = [...swoop, ...flare];

  const centre = (p['g1'].y + p['g4'].y) / 2;
  const mirror = (q: Point): Point => ({ x: q.x, y: 2 * centre - q.y });
  const mirrored = [...edge]
    .reverse()
    .map((seg, i, all): Segment => {
      const to = i === all.length - 1 ? p['g1'] : segStart(p['g1'], edge, all.length - 1 - i);
      return seg.kind === 'line'
        ? { kind: 'line', to: mirror(to) }
        : { kind: 'cubic', c1: mirror(seg.c2), c2: mirror(seg.c1), to: mirror(to) };
    });

  return {
    start: copy(p['g1']),
    segments: [
      // Round the tapered end first, then down the far side and back — the same
      // sense the waistband's ring is walked in, which is what keeps both pieces'
      // winding the way `outlines.test.ts` requires.
      ...edge,
      { kind: 'line', to: copy(p['g5']) },
      { kind: 'line', to: copy(p['g8']) },
      ...mirrored,
      { kind: 'line', to: copy(p['g3']) },
      { kind: 'line', to: copy(p['g2']) },
      { kind: 'line', to: copy(p['g1']) },
    ],
  };
}

/** Where segment `i` of a run begins — the previous segment's end, or the run's start. */
function segStart(start: Point, segments: readonly Segment[], i: number): Point {
  return i === 0 ? start : segments[i - 1]!.to;
}

/**
 * Put a flat piece to the right of the two shaped ones so it does not overlap
 * them, `index` slots along. Sections A and B are drafted in their own little
 * frames below the leg, which is a filing convenience rather than geometry; the
 * book draws them beside it.
 */
function besideThePieces(local: Path, shaped: readonly Path[], index: number): Path {
  const flipped = applyToPath(FLIP, local);
  let maxX = 0;
  for (const path of shaped) maxX = Math.max(maxX, bbox(applyToPath(FLIP, path)).max.x);
  const gap = 2;
  const box = bbox(flipped);
  return applyToPath(fromTranslate(maxX + gap - box.min.x + index * (box.max.x - box.min.x + gap), -box.min.y), flipped);
}

