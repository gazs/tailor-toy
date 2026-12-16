/**
 * Diagram 2's seat seam — the Corpulent Trousers draft's instance of `seatSeam.ts`,
 * which has the argument for why this is one curve and not two.
 *
 * ---------------------------------------------------------------------------
 * THE RUN
 * ---------------------------------------------------------------------------
 * Opened out flat along the inseam, the whole seam runs from the underside's
 * waist corner, down through the crotch, and up the topside's front:
 *
 *     22 → 23 → 20 → (31 ≡ 12) → (the ball, onto the C–O line) → 7 → 9
 *
 * with two stretches drawn against a rule rather than faired, both of which the
 * book names:
 *
 *   20 → 22   the seat angle line — "draw the seat angle line from 19 through 20"
 *   the front line → 7   the topside's front edge below the fly's turn
 *
 * ---------------------------------------------------------------------------
 * THE FLY SEAM IS ONE CONTINUOUS LINE
 * ---------------------------------------------------------------------------
 * **Confirmed by the tailor**: the topside's front edge, from the fork up to 9,
 * "should be a continuous line." So there is no corner anywhere on it, and in
 * particular none at C: a straight up the C–O line to C and a second straight
 * stepping out ¼in to 9 meet at 14°.
 *
 * It is built as three stretches that hand over tangentially, and touches neither F
 * nor C — both are points the edge bows toward:
 *
 *   12 → the C–O line   the fork curve, one ball, arriving **along the C–O line**
 *   → 7                 dead straight up that line
 *   7 → 9               the turn into the fly's top corner
 *
 * "Shape the fork seam into the line from O" is what pins the first. Where the fork
 * curve hands over to the rule is not stated; it falls out of the ball
 * (`ballIntoTheFront`), 4.71in above the fork line on the book's measures — 0.71in
 * above the seat line. The engraving draws the curve meeting the front line nearer
 * the seat line: measured there, the topside's front edge is 0.33in in front of O and
 * the C–O line 0.31in in front of it.
 *
 * ---------------------------------------------------------------------------
 * C IS A CONSTRUCTION POINT, AND THE EDGE BOWS OUT TOWARD IT
 * ---------------------------------------------------------------------------
 * The turn runs **7 to 9 and does not touch C**, which is what the book's own
 * wording says C is for: "Join C to O **to locate 7**". Measured off the scan, the
 * drawn edge passes 0.27in inside C, on a line from 9 down to 7.
 *
 * That is not a detail. Fitted *through* C the turn cannot help being **hollow over
 * its top stretch** — the tailor caught it: "at C-9 it should be bowing out, not
 * hollow." C sits 0.21in forward of the 7–9 chord, so a curve made to touch it has
 * to come back 0.21in in the last inch and a half, and it can only do that by
 * scooping in. Worse, the top edge has to leave 9 square to this seam (below), so the
 * arrival at 9 is vertical — and a stretch that leaves C vertical and arrives at 9
 * vertical while moving ¼in sideways is an S whatever else is done to it.
 *
 * Dropped from the run, the whole turn bows **out** — forward over the belly, up to
 * 0.048in proud of its chord, which is the same order as the 0.02in the engraving
 * draws. C is where it bows toward rather than a point it passes through.
 *
 * ---------------------------------------------------------------------------
 * AND THE TOP EDGE CROSSES IT — SO THIS SEAM IS THE ONE THAT GIVES
 * ---------------------------------------------------------------------------
 * The two topsides are sewn to each other **along this seam**, so the waistline
 * crosses that join exactly as it crosses the side seam — see `joins.ts`. A piece
 * sewn to its own mirror image is smooth across the join only where the crossing
 * edge meets the seam **square**. Diagrams 1 and 3 get that for nothing: their front
 * edge is vertical at the top and their top edge level, so the corner is already a
 * right angle. Here it is not, and one of the two edges has to move.
 *
 * **It is this one.** The top edge is given: the book runs it through 9, 8 and 11,
 * and 8 and 9 are level, so it leaves 9 level and the tailor's "it should be
 * touching 8" fixes it. What the book never gives is the *shape* of the fly seam
 * between 7 and 9, so that is the free edge, and it is pinned to arrive at 9 square
 * to the top one.
 *
 * The other way round — the top edge squared to a fly seam faired without a
 * constraint — puts the top edge 9.5° below horizontal leaving 9, misses 8 by an
 * eighth of an inch and, worse, draws it **hollow**: scooped in over a belly, where
 * it should stand round.
 */

import { apply, applyToPath, applyToVector } from '../../geom/mat';
import { endTangent } from '../../geom/path';
import { copy, normalize, sub } from '../../geom/vec';
import { squareAcross, type JoinEdges } from '../joins';
import type { Point, Segment } from '../../geom/types';
import { shapeBetween } from '../../geom/shaper';
import { diagonalUpLeft } from '../bookGeometry';
import { SEAT_RULER_FIGURES, hump } from '../seatRuler';
import { DIAGONAL_CROSSING_DEG, faired, forkTangent, openedFlat, ruledBetween, type SeamFigure, type SeamTuning, type SeatSeam } from '../seatSeam';
import type { CorpulentTrouserPoints } from './corpulentTrousers';

/**
 * The topside's fork point: the left end of the fork line.
 *
 * 12 and nothing else — this page marks no "D for dress" narrowing to choose
 * between, which Diagram 1 does (`TOPSIDE_FORK` there has to say why it is 9 and
 * not D).
 */
const TOPSIDE_FORK = '12' as const;

/**
 * "Hollow ⅜in. at 23" — the book's own figure, and the amount the back seam stands off
 * its chord rather than a point to be threaded. `shapeBetween`'s `depth` constraint takes
 * it as stated; 23 names the side it bows toward, and the ruled bow passes within 0.007in
 * of that point, which is the check that reading the words has not loosened the reading.
 */
const SEAT_HOLLOW = 0.375;


/**
 * Where the diagonal up from 19 meets the seat seam, in inches from 19.
 *
 * The tailor's reading of Diagram 2's engraving, and the same reading as Diagram 3's
 * (`pleatedSeatSeam.ts#BACK_DIAGONAL_FIGURE`): the 20 → 31 run passes a waypoint
 * about 1¼in from 19 along the literal 45° diagonal. Not in the text, so it stays
 * on a slider.
 *
 * The check it is held against is the engraving's own depth, **read off Diagram 2 as
 * a ratio** — the plate is not evidence for absolute distances (CLAUDE.md's rule) but
 * is evidence for a ratio along one construction line, and a bow off a chord is one.
 * Traced, the drawn underside seam stands **17.8% of the 20–31 chord** off it at its
 * fullest, 0.61 of the way along. Built through this waypoint the run stands 20.8%
 * off, fullest at 0.58 — the fullness where the trace puts it, the depth a couple of
 * points fuller (the plate's own ink crosses the diagonal nearer 1.6in from the
 * drawn 19 dot; the slider covers both readings). The two pinned tangents alone gave
 * 15.2% and a seat the tailor refused three ways; asking for the engraving's depth
 * as a `depth` constraint instead was also tried, and costs the tangent at 20 — a
 * 10.6° corner the tailor spotted on sight. The waypoint buys the depth with a knot,
 * and both bearings stay pinned.
 */
export const BACK_DIAGONAL_FIGURE: SeamFigure = {
  key: 'backDiagonal',
  label: 'seat: waypoint out from 19 on the diagonal',
  value: 1.25,
  min: 0.5,
  max: 2,
  step: 0.0625,
  unit: 'in',
  basis: 'read',
  why: 'The tailor read the engraving: a line diagonally up from 19 meets the seat seam about 1¼in out — the same reading as Diagram 3’s. The 20 → 31 run is shaped through that waypoint; the two pinned tangents alone left it crossing the diagonal at 1.95in, a seat the tailor called far too shallow, and the bow it draws now stands within a slider step of the ratio traced off the plate.',
};

/** Corpulent's own declared figures — the ones this draft decided, for the Compare page. */
export const CORPULENT_SEAT_SEAM_FIGURES: readonly SeamFigure[] = [
  // The seat only: this draft's fly is the single ball the tailor asked for, drawn with a
  // circle rather than with the shaper, so it has no hump to take.
  SEAT_RULER_FIGURES[0]!,
  BACK_DIAGONAL_FIGURE,
];

/**
 * Where a circle leaving `from` on `along` runs tangent into the line through `onLine`
 * in direction `lineDir` — the point the ball touches the front line at.
 *
 * One radius satisfies it: the centre sits on the normal at `from` at distance r, and
 * tangency puts it r from the line as well, which is linear in r. Solving it rather than
 * choosing a handover height is the point — the height falls out of the construction
 * instead of being a figure someone has to defend.
 *
 * Throws rather than guessing if the two are arranged so no such circle exists (the
 * departure pointing away from the line), because that would mean the fork crossing or
 * the front line has been misread, and a fallback would hide it.
 */
function ballIntoTheFront(from: Point, along: Point, onLine: Point, lineDir: Point): Point {
  const across = normalize({ x: -along.y, y: along.x });
  const offLine = (q: Point): number => (q.x - onLine.x) * lineDir.y - (q.y - onLine.y) * lineDir.x;
  const at0 = offLine(from);
  const per = offLine({ x: from.x + across.x, y: from.y + across.y }) - at0;

  for (const side of [1, -1] as const) {
    const r = -at0 / (per - side);
    if (!Number.isFinite(r) || r <= 0) continue;
    const centre = { x: from.x + across.x * r, y: from.y + across.y * r };
    const t = (centre.x - onLine.x) * lineDir.x + (centre.y - onLine.y) * lineDir.y;
    return { x: onLine.x + lineDir.x * t, y: onLine.y + lineDir.y * t };
  }
  throw new Error('ballIntoTheFront: no circle leaves that fork and meets that front line');
}

export interface CorpulentSeatSeam extends SeatSeam {
  /** The direction the seam crosses the fork in, in sewn space. Square to the inseam. */
  readonly forkTangent: Point;
  /**
   * The direction the fly seam is travelling as it **arrives at 9**, in draft
   * space — the top corner of the front edge, and the top of the seam the two
   * topsides are sewn to each other along.
   *
   * Square to the top edge by construction, which is what makes the waistline run
   * on into the other leg's topside. Published so a test can measure the thing
   * rather than trust the construction.
   */
  readonly flyTangent: Point;
}

/**
 * Build both halves of Diagram 2's seat seam.
 *
 * `faired` gives one segment per span, so the fork lands exactly on a segment
 * boundary and the split needs no subdivision.
 */
export function buildCorpulentSeatSeam(
  p: CorpulentTrouserPoints,
  inseams: JoinEdges,
  tuning: SeamTuning = {},
): CorpulentSeatSeam {
  const { sewn, unsewn } = openedFlat(inseams);

  const fork = p[TOPSIDE_FORK]; // === apply(sewn, p['31']), by construction

  // 5 is the far end of the fork line, straight out from 12: it names the topside's
  // side of the inseam without a bare sign.
  const acrossTheFork = forkTangent(inseams.onto, fork, p['5']);

  // Underside: the hollow off the seat angle line, arriving at 20 along that line,
  // then the fork curve leaving 20 along it — so the two are smooth at 20 and the
  // seam hugs the line for the first inch or so below it, which is what the
  // engraving draws.
  //
  // **Both stretches are drawn with the ruler, not fitted through knots**, and the tailor
  // is the reason: a shaper is how a cutter draws this seam, and `geom/shaper.ts` is that
  // shaper.
  //
  // The hollow is asked for the way the book asks for it. "Hollow ⅜in. at 23" states an
  // **amount off the line**, so it goes in as a `depth` constraint rather than as a knot
  // to be threaded, and 23 names the side it bows toward. The check that this is the same
  // reading and not a looser one: the ruled bow passes **0.007in from the drafted 23**.
  //
  // The run is **single-signed**, and nothing forces an inflection on it. Both ends lie on
  // the 19–20 line, so a bump off it would have to bend back only if the seam also left
  // *22* along the line. Nothing says it does: 22 is where the waist edge takes over, and
  // the bearing there is free.
  const p22 = apply(sewn, p['22']);
  const p23 = apply(sewn, p['23']);
  const p20 = apply(sewn, p['20']);
  // The seat angle line's own direction, taken from the two points that lie on it
  // rather than from the chord down to the fork — the fork is well off the line,
  // and a chord to it would tilt both tangents by several degrees.
  const downTheLine = normalize(sub(p20, p22));

  const waypoint = apply(sewn, diagonalUpLeft(p['19'], tuning['backDiagonal'] ?? BACK_DIAGONAL_FIGURE.value));
  // The crossing bearing, stated in draft space and carried through the sewn transform's
  // rotation — directions do not survive a frame change on their own, only points do.
  const rad = (DIAGONAL_CROSSING_DEG * Math.PI) / 180;
  const throughTheWaypoint = normalize(applyToVector(sewn, { x: -Math.cos(rad), y: -Math.sin(rad) }));

  const undersideSegments: Segment[] = [
    ...shapeBetween(p22, p20, [
      { kind: 'depth', by: SEAT_HOLLOW, toward: p23 },
      { kind: 'tangent', end: 'end', dir: downTheLine },
    ]).segments,
    // Both ends stay pinned — along the seat angle line at 20, square across the inseam
    // at the fork — and between them the run is shaped **through the waypoint on the
    // diagonal from 19**, the tailor's reading of the engraving and the same one Diagram 3
    // takes. Two strokes, handing over at the waypoint on the shared crossing bearing:
    // the upper carries the seat's bow down to the crossing, the lower runs out into the
    // fork. The bearing is the book family's — `seatSeam.ts#DIAGONAL_CROSSING_DEG`. `BACK_DIAGONAL_FIGURE` has the depth check against the plate's own traced
    // ratio.
    ...ruledBetween(
      p20,
      waypoint,
      [
        { kind: 'tangent', end: 'start', dir: downTheLine },
        { kind: 'tangent', end: 'end', dir: throughTheWaypoint },
      ],
      hump(tuning).back,
    ),
    ...ruledBetween(
      waypoint,
      fork,
      [
        { kind: 'tangent', end: 'start', dir: throughTheWaypoint },
        { kind: 'tangent', end: 'end', dir: acrossTheFork },
      ],
      hump(tuning).back,
    ),
  ];

  // Topside: out of the fork on the shared tangent, one ball onto the front line,
  // arriving **along that line**; then straight up the line to 7; then the turn to
  // the corner at 9, bowing toward C, leaving 7 along the line so that stretch takes
  // over without a corner either.
  const upTheFront = normalize(sub(p['C'], p['O']));

  // Square to the top edge, pointing up the seam — 8 is level with 9, so this is
  // vertical, and saying it as "square to 9→8" records *why* rather than leaving a
  // bare direction someone would have to reverse-engineer.
  const squareToTopEdge = squareAcross(sub(p['8'], p['9']), { x: 0, y: 1 });
  const flyTurn = faired([p['7'], p['9']], { start: upTheFront, end: squareToTopEdge });

  // The fly's fork curve is **one ball** — a single circle, leaving the fork on the
  // shared crossing and running *tangent* into the front line.
  //
  // The tailor, of a fly faired through F: *"a very flat fly, ending with a 45 degree
  // angle"*, and *"still a very blocky fly. can you just make it a ball"*. Both faults
  // are the same one. A curve made to pass **through F** has to spend its bend getting
  // to F and then getting off it again, so it leaves the fork nearly level and turns
  // hardest at the top; the run reads as a ramp with corners softened rather than as a
  // belly. The only way to draw a belly is to stop threading the point and let one
  // radius do the whole of it.
  //
  // So F joins C: *a point the edge bows toward, not one it passes through*. This file
  // already makes that argument for C on the tailor's word — "at C-9 it should be bowing
  // out, not hollow" — and F is the same kind of point on the same edge of the same
  // draft. The ball passes **0.30in in front of F** on the book's measures, which on a
  // corpulent figure is the right side to miss on: forward, over the belly.
  //
  // **The circle is not fitted, it is constructed**, so nothing here is a figure to defend.
  // Leaving the fork square across the inseam and being tangent to the C–O line determines
  // the radius outright — 4.44in on the book's measures — and with it the height where
  // the straight run takes over, 4.71in above the fork line. Both are outputs.
  //
  // The fork crossing stays **square across the inseam** and is not taken from the back
  // curve's own fair arrival, as `muller/onePleatSeatSeam.ts` does: here that arrives
  // pointing 29° *below* the fork line, the failure `normalSeatSeam.ts` records ("the
  // fitter chose about −20° here, which tipped the topside seam below the fork line").
  const ball = ballIntoTheFront(fork, acrossTheFork, p['O'], upTheFront);

  const topsideSegments: Segment[] = [
    ...shapeBetween(fork, ball, [
      { kind: 'tangent', end: 'start', dir: acrossTheFork },
      { kind: 'tangent', end: 'end', dir: upTheFront },
    ]).segments,
    { kind: 'line', to: copy(p['7']) },
    ...flyTurn,
  ];

  return {
    topside: { start: copy(fork), segments: topsideSegments },
    // Back to draft space: this runs 22 → 23 → 20 → 31.
    underside: applyToPath(unsewn, { start: copy(p22), segments: undersideSegments }),
    sewn,
    forkTangent: acrossTheFork,
    flyTangent: endTangent(p['7'], flyTurn),
  };
}
